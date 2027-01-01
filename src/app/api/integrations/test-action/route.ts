import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dispatchOutboundWebhook } from "@/lib/contacts";
import { demoGetRuleSteps, isDemoUser } from "@/lib/demoStore";
import { SECRET_MASK } from "@/lib/ownership";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const testActionSchema = z.object({
  preset: z.enum(["GOOGLE_SHEETS", "KLAVIYO"]),
  destinationUrl: z.string().max(1000).optional(),
  apiKey: z.string().max(300).optional(),
  ruleId: z.string().max(100).optional(),
});

function parseConfigObject(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`test-action:user:${user.id}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec);
  }
  const ipRl = checkRateLimit(`test-action:ip:${ip}`, 20, 10 * 60_000);
  if (!ipRl.allowed) {
    return rateLimitResponse(ipRl.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = testActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Invalid test request parameters." },
      { status: 400 }
    );
  }

  const { preset, destinationUrl, apiKey, ruleId } = parsed.data;

  if (preset === "GOOGLE_SHEETS") {
    const url = destinationUrl?.trim();
    if (!url) {
      return NextResponse.json(
        { ok: false, message: "Enter a Google Apps Script / Make / Zapier webhook URL first." },
        { status: 400 }
      );
    }

    const result = await dispatchOutboundWebhook({
      url,
      payload: {
        source: "autodm-studio",
        preset: "GOOGLE_SHEETS",
        test: true,
        ruleId: ruleId || "test",
        username: "test.creator",
        email: "test@example.com",
        phone: "+15550100000",
        name: "Test Lead",
        tags: "autodm-test",
        variant: "A",
        timestamp: new Date().toISOString(),
      },
    });

    if (result.ok) {
      return NextResponse.json({
        ok: true,
        status: result.status,
        message: `Test row sent successfully (HTTP ${result.status ?? 200}).`,
      });
    }

    return NextResponse.json(
      {
        ok: false,
        status: result.status,
        message: result.error || "Webhook test failed.",
      },
      { status: 400 }
    );
  }

  // KLAVIYO
  let resolvedKey = apiKey?.trim() || "";
  if (resolvedKey === SECRET_MASK) {
    if (!ruleId?.trim()) {
      return NextResponse.json(
        { ok: false, message: "Re-enter your Klaviyo private API key to test an unsaved rule." },
        { status: 400 }
      );
    }
    if (isDemoUser(user)) {
      const demoSteps = demoGetRuleSteps(ruleId.trim());
      const match = demoSteps.find(
        (s) =>
          s.stepType === "ACTION" &&
          s.config &&
          typeof s.config === "object" &&
          (s.config as Record<string, unknown>).preset === "KLAVIYO" &&
          typeof (s.config as Record<string, unknown>).apiKey === "string"
      );
      resolvedKey = String(
        ((match?.config as Record<string, unknown> | undefined)?.apiKey) || ""
      ).trim();
    } else {
      const rule = await prisma.automationRule.findFirst({
        where: { id: ruleId.trim(), account: { userId: user.id } },
        select: { id: true },
      });
      if (!rule) {
        return NextResponse.json(
          { ok: false, message: "Rule not found." },
          { status: 404 }
        );
      }
      const actionSteps = await prisma.automationStep.findMany({
        where: { ruleId: rule.id, stepType: "ACTION" },
        orderBy: { order: "asc" },
      });
      const match = actionSteps
        .map((row) => parseConfigObject(row.configJson))
        .find((cfg) => cfg.preset === "KLAVIYO" && typeof cfg.apiKey === "string" && cfg.apiKey.trim());
      resolvedKey = typeof match?.apiKey === "string" ? match.apiKey.trim() : "";
    }
  }

  if (!resolvedKey) {
    return NextResponse.json(
      { ok: false, message: "Enter your Klaviyo Private API Key (pk_...) first." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch("https://a.klaviyo.com/api/accounts/", {
      method: "GET",
      headers: {
        Authorization: `Klaviyo-API-Key ${resolvedKey}`,
        revision: "2024-10-15",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const statusText =
        res.status === 401 || res.status === 403
          ? "Invalid Klaviyo API key or missing accounts/profiles permissions."
          : `Klaviyo responded with HTTP ${res.status}.`;
      return NextResponse.json(
        { ok: false, status: res.status, message: statusText },
        { status: 400 }
      );
    }

    const data = (await res.json().catch(() => null)) as {
      data?: Array<{
        attributes?: { contact_information?: { organization_name?: string } };
      }>;
    } | null;
    const orgName =
      data?.data?.[0]?.attributes?.contact_information?.organization_name;

    return NextResponse.json({
      ok: true,
      status: res.status,
      message: orgName
        ? `Connected to Klaviyo (${orgName}).`
        : "Connected to Klaviyo successfully.",
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Could not reach Klaviyo API.";
    return NextResponse.json({ ok: false, message: msg }, { status: 502 });
  }
}
