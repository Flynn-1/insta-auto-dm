import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { timingSafeStringEqual } from "@/lib/crypto";
import { isDemoUser } from "@/lib/demoStore";
import { requireOwnedAccount } from "@/lib/ownership";

export const dynamic = "force-dynamic";

type ConversionType = "BOOKED_CALL" | "ORDER" | "LEAD";

interface NormalizedConversion {
  source: "GENERIC" | "STRIPE" | "CALENDLY" | "SHOPIFY";
  accountId: string | null;
  email: string | null;
  igUserId: string | null;
  amount: number | null;
  currency: string;
  type: ConversionType;
  ruleId: string | null;
  externalId: string | null;
}

const globalForDemoConversions = globalThis as unknown as {
  __autodmDemoConversions?: Array<{
    accountId: string;
    type: ConversionType;
    amount: number | null;
    currency: string;
    createdAt: string;
  }>;
};

function getString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getAmount(val: unknown): number | null {
  const num =
    typeof val === "number"
      ? val
      : typeof val === "string" && val.trim() !== ""
        ? Number(val)
        : NaN;
  if (!Number.isFinite(num) || num < 0 || num > 10_000_000) return null;
  return Math.round(num * 100) / 100;
}

function getCurrency(val: unknown): string {
  const str = getString(val)?.toUpperCase();
  return str && /^[A-Z]{3}$/.test(str) ? str : "USD";
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function parseConversionPayload(
  body: Record<string, unknown>,
  queryAccountId: string | null,
  shopifyTopic: string | null
): NormalizedConversion | { error: string } {
  // 1. Stripe checkout.session.completed
  if (body.type === "checkout.session.completed") {
    const data = asRecord(body.data);
    const obj = asRecord(data?.object);
    if (!obj) {
      return { error: "Malformed Stripe checkout.session.completed payload" };
    }
    const metadata = asRecord(obj.metadata);
    const customerDetails = asRecord(obj.customer_details);
    const rawCents = obj.amount_total;
    const cents = typeof rawCents === "number" && Number.isFinite(rawCents) ? rawCents : null;
    const email =
      getString(customerDetails?.email)?.toLowerCase() ??
      getString(obj.customer_email)?.toLowerCase() ??
      null;

    return {
      source: "STRIPE",
      accountId:
        getString(metadata?.accountId) ??
        getString(body.accountId) ??
        queryAccountId,
      email,
      igUserId: getString(metadata?.igUserId),
      amount: cents !== null ? Math.round((cents / 100) * 100) / 100 : null,
      currency: getCurrency(obj.currency),
      type: "ORDER",
      ruleId: getString(metadata?.ruleId),
      externalId: getString(obj.id) ?? getString(body.id),
    };
  }

  // 2. Calendly invitee.created
  if (body.event === "invitee.created") {
    const payload = asRecord(body.payload);
    if (!payload) {
      return { error: "Malformed Calendly invitee.created payload" };
    }
    const tracking = asRecord(payload.tracking);
    return {
      source: "CALENDLY",
      accountId:
        getString(payload.accountId) ??
        getString(body.accountId) ??
        queryAccountId,
      email: getString(payload.email)?.toLowerCase() ?? null,
      igUserId: getString(tracking?.utm_content) ?? getString(payload.igUserId),
      amount: getAmount(payload.amount),
      currency: getCurrency(payload.currency),
      type: "BOOKED_CALL",
      ruleId: getString(tracking?.utm_term) ?? getString(payload.ruleId),
      externalId: getString(payload.uri),
    };
  }

  // 3. Shopify orders/paid
  const isShopify =
    shopifyTopic?.toLowerCase() === "orders/paid" ||
    (body.total_price !== undefined &&
      (Array.isArray(body.line_items) || body.order_number !== undefined));
  if (isShopify) {
    const customer = asRecord(body.customer);
    const noteAttrs = Array.isArray(body.note_attributes)
      ? body.note_attributes
      : [];
    let attrAccountId: string | null = null;
    let attrIgUserId: string | null = null;
    let attrRuleId: string | null = null;
    for (const item of noteAttrs) {
      const rec = asRecord(item);
      const name = getString(rec?.name)?.toLowerCase();
      const val = getString(rec?.value);
      if (!name || !val) continue;
      if (name === "accountid" || name === "account_id") attrAccountId = val;
      if (name === "iguserid" || name === "ig_user_id") attrIgUserId = val;
      if (name === "ruleid" || name === "rule_id") attrRuleId = val;
    }

    const orderId =
      body.id !== undefined && body.id !== null
        ? String(body.id)
        : body.order_number !== undefined && body.order_number !== null
          ? String(body.order_number)
          : null;

    return {
      source: "SHOPIFY",
      accountId: attrAccountId ?? getString(body.accountId) ?? queryAccountId,
      email:
        getString(body.email)?.toLowerCase() ??
        getString(customer?.email)?.toLowerCase() ??
        null,
      igUserId: attrIgUserId ?? getString(body.igUserId),
      amount: getAmount(body.total_price),
      currency: getCurrency(body.currency),
      type: "ORDER",
      ruleId: attrRuleId ?? getString(body.ruleId),
      externalId: orderId,
    };
  }

  // 4. Generic conversion payload
  const rawType = getString(body.type)?.toUpperCase();
  if (rawType !== "BOOKED_CALL" && rawType !== "ORDER" && rawType !== "LEAD") {
    return {
      error:
        'Unsupported conversion payload. Provide type ("BOOKED_CALL" | "ORDER" | "LEAD"), Stripe checkout.session.completed, Calendly invitee.created, or Shopify orders/paid.',
    };
  }

  return {
    source: "GENERIC",
    accountId: getString(body.accountId) ?? queryAccountId,
    email: getString(body.email)?.toLowerCase() ?? null,
    igUserId: getString(body.igUserId),
    amount: getAmount(body.amount),
    currency: getCurrency(body.currency),
    type: rawType,
    ruleId: getString(body.ruleId),
    externalId: getString(body.externalId) ?? getString(body.id),
  };
}

function buildEventKey(normalized: NormalizedConversion, accountId: string): string {
  if (normalized.externalId) {
    const digest = crypto
      .createHash("sha256")
      .update(`${accountId}:${normalized.source}:${normalized.externalId}`)
      .digest("hex")
      .slice(0, 24);
    return `conv:${normalized.source.toLowerCase()}:${digest}`;
  }
  return `conv:${normalized.source.toLowerCase()}:${crypto.randomBytes(10).toString("hex")}`;
}

export async function POST(request: NextRequest) {
  const configuredSecret = process.env.CONVERSION_WEBHOOK_SECRET?.trim() || "";
  const providedSecret = request.headers.get("x-conversion-secret")?.trim() || "";
  const secretValid = Boolean(
    configuredSecret &&
      providedSecret &&
      timingSafeStringEqual(providedSecret, configuredSecret)
  );

  const sessionUser = secretValid ? null : await getCurrentUser();
  // Fail closed when neither a valid webhook secret nor an authenticated session is present.
  if (!secretValid && !sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const body = asRecord(rawBody);
  if (!body) {
    return NextResponse.json({ error: "JSON object required" }, { status: 400 });
  }

  const queryAccountId = getString(new URL(request.url).searchParams.get("accountId"));
  const shopifyTopic = request.headers.get("x-shopify-topic");
  const parsed = parseConversionPayload(body, queryAccountId, shopifyTopic);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (!parsed.accountId) {
    return NextResponse.json({ error: "accountId is required" }, { status: 400 });
  }

  if (sessionUser && isDemoUser(sessionUser)) {
    if (!globalForDemoConversions.__autodmDemoConversions) {
      globalForDemoConversions.__autodmDemoConversions = [];
    }
    globalForDemoConversions.__autodmDemoConversions.push({
      accountId: parsed.accountId,
      type: parsed.type,
      amount: parsed.amount,
      currency: parsed.currency,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json(
      {
        ok: true,
        eventKey: buildEventKey(parsed, parsed.accountId),
        type: parsed.type,
        amount: parsed.amount,
        currency: parsed.currency,
        matchedContact: Boolean(parsed.email || parsed.igUserId),
        demo: true,
      },
      { status: 201 }
    );
  }

  try {
    const account = secretValid
      ? await prisma.instagramAccount.findUnique({
          where: { id: parsed.accountId },
          select: { id: true },
        })
      : await requireOwnedAccount(parsed.accountId, sessionUser!.id);

    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const matchClauses: Array<{ email?: string; igUserId?: string }> = [];
    if (parsed.igUserId) matchClauses.push({ igUserId: parsed.igUserId });
    if (parsed.email) matchClauses.push({ email: parsed.email });

    const [contact, ownedRule] = await Promise.all([
      matchClauses.length > 0
        ? prisma.contact.findFirst({
            where: {
              accountId: account.id,
              OR: matchClauses,
            },
            select: { igUserId: true, username: true },
          })
        : Promise.resolve(null),
      parsed.ruleId
        ? prisma.automationRule.findFirst({
            where: { id: parsed.ruleId, accountId: account.id },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

    const eventKey = buildEventKey(parsed, account.id);
    const recipientId = (
      contact?.igUserId ||
      parsed.igUserId ||
      parsed.email ||
      "unknown"
    ).slice(0, 128);

    const payload = {
      type: parsed.type,
      amount: parsed.amount,
      currency: parsed.currency,
      source: parsed.source,
      ...(parsed.email ? { email: parsed.email } : {}),
    };

    try {
      const job = await prisma.dmJob.create({
        data: {
          accountId: account.id,
          ruleId: ownedRule?.id ?? null,
          eventKey,
          triggerType: "CONVERSION",
          recipientId,
          recipientUsername: contact?.username ?? null,
          triggerText: parsed.source,
          dmMessage: JSON.stringify(payload),
          status: "SENT",
          attempts: 1,
          sentAt: new Date(),
        },
        select: { id: true, eventKey: true },
      });

      return NextResponse.json(
        {
          ok: true,
          id: job.id,
          eventKey: job.eventKey,
          type: parsed.type,
          amount: parsed.amount,
          currency: parsed.currency,
          matchedContact: Boolean(contact),
        },
        { status: 201 }
      );
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code === "P2002") {
        return NextResponse.json(
          { ok: true, duplicate: true, eventKey },
          { status: 200 }
        );
      }
      throw err;
    }
  } catch (err) {
    console.error("POST conversion error:", err);
    return NextResponse.json(
      { error: "Failed to record conversion" },
      { status: 500 }
    );
  }
}
