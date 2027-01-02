import crypto from "crypto";
import dns from "dns/promises";
import { z } from "zod";
import { prisma } from "./prisma";

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const CLOCK_SKEW_TOLERANCE_MS = 60 * 1000;
const WEBHOOK_TIMEOUT_MS = 5000;

const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/;
const PHONE_PATTERN = /(?:^|[^\d])(\+?\d[\d\s().-]{6,20}\d)(?:$|[^\d])/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

const emailSchema = z.string().email().max(254);

export interface ContactDto {
  id: string;
  accountId: string;
  igUserId: string;
  username: string | null;
  name: string | null;
  avatarUrl?: string | null;
  email: string | null;
  phone: string | null;
  tags: string[];
  customFields: Record<string, unknown>;
  lastInteractionAt: string;
  within24h: boolean;
  createdAt: string;
  updatedAt: string;
  account?: { id: string; username: string };
}

export interface UpsertContactInput {
  accountId: string;
  igUserId: string;
  username?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  addTags?: string[];
  customFields?: Record<string, unknown>;
}

export interface OutboundWebhookResult {
  ok: boolean;
  status: number | null;
  error?: string;
}

export interface CsvContactInput {
  id: string;
  account?: { username: string } | null;
  accountUsername?: string | null;
  igUserId: string;
  username?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  tags?: string[];
  tagsJson?: string;
  customFields?: Record<string, unknown>;
  customFieldsJson?: string;
  lastInteractionAt: Date | string;
  createdAt: Date | string;
}

export function normalizeTags(tags: string[] | undefined | null): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim().slice(0, 40);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function parseTagsJson(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return normalizeTags(Array.isArray(parsed) ? parsed : []);
  } catch {
    return [];
  }
}

export function parseCustomFieldsJson(
  raw: string | null | undefined
): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

function cleanOptionalString(
  value: string | null | undefined
): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function isWithin24HourWindow(
  lastInteractionAt: Date | string | null | undefined
): boolean {
  if (!lastInteractionAt) return false;
  const ts =
    lastInteractionAt instanceof Date
      ? lastInteractionAt.getTime()
      : new Date(lastInteractionAt).getTime();
  if (Number.isNaN(ts)) return false;
  const ageMs = Date.now() - ts;
  return ageMs >= -CLOCK_SKEW_TOLERANCE_MS && ageMs <= TWENTY_FOUR_HOURS_MS;
}

export function extractLeadData(text: string): {
  email?: string;
  phone?: string;
} {
  if (!text) return {};
  const result: { email?: string; phone?: string } = {};

  const emailMatch = text.match(EMAIL_PATTERN);
  if (emailMatch?.[0]) {
    const candidate = emailMatch[0].trim().toLowerCase();
    const parsed = emailSchema.safeParse(candidate);
    if (parsed.success) {
      result.email = parsed.data;
    }
  }

  const phoneMatch = text.match(PHONE_PATTERN);
  if (phoneMatch?.[1]) {
    const candidate = phoneMatch[1].trim();
    if (!ISO_DATE_PATTERN.test(candidate)) {
      const digitsOnly = candidate.replace(/\D/g, "");
      if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
        result.phone = candidate;
      }
    }
  }

  return result;
}

function isBlockedIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p))) {
    return false;
  }
  const octets = parts.map((p) => Number(p));
  if (octets.some((n) => n < 0 || n > 255)) return true;

  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function isBlockedHostname(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "metadata" ||
    host === "metadata.google.internal"
  ) {
    return true;
  }
  if (host === "::1" || host === "::" || host === "0:0:0:0:0:0:0:1") {
    return true;
  }
  // Block IPv6 link-local (fe80::/10), unique-local (fc00::/7), and mapped IPv4 (dotted or URL-normalized hex).
  if (/^(fe[89ab]|fc|fd)/i.test(host) && host.includes(":")) {
    return true;
  }
  const v4Mapped = host.match(/^(?:::ffff:|0:0:0:0:0:ffff:)(.+)$/i);
  if (v4Mapped?.[1]) {
    const tail = v4Mapped[1];
    if (isBlockedIpv4(tail)) return true;
    const hexPair = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
    if (hexPair) {
      const hi = parseInt(hexPair[1], 16);
      const lo = parseInt(hexPair[2], 16);
      const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isBlockedIpv4(ipv4);
    }
    return true;
  }
  if (isBlockedIpv4(host)) return true;
  return false;
}

export function validateSafeHttpsUrl(
  rawUrl: string
): { ok: true; url: string } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "Invalid endpoint URL" };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Custom endpoint must use https://" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Endpoint URL must not include credentials" };
  }
  if (isBlockedHostname(parsed.hostname)) {
    return {
      ok: false,
      error: "Private, loopback, or internal hostnames are blocked",
    };
  }
  return { ok: true, url: parsed.toString() };
}

export async function resolveAndValidateHost(
  hostname: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const normalized = hostname.trim().replace(/^\[|\]$/g, "");
  if (isBlockedHostname(normalized)) {
    return {
      ok: false,
      error: "Private, loopback, or internal hostnames are blocked",
    };
  }
  try {
    const addresses = await dns.lookup(normalized, { all: true });
    if (!addresses.length) {
      return { ok: false, error: "Destination hostname did not resolve" };
    }
    for (const addr of addresses) {
      if (isBlockedHostname(addr.address)) {
        return {
          ok: false,
          error: "Destination resolves to a blocked IP address",
        };
      }
    }
    return { ok: true };
  } catch {
    // Fail closed when DNS resolution errors.
    return { ok: false, error: "Could not resolve destination hostname" };
  }
}

export async function validateSafeHttpsUrlAsync(
  rawUrl: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const syncResult = validateSafeHttpsUrl(rawUrl);
  if (!syncResult.ok) return syncResult;
  const parsed = new URL(syncResult.url);
  const hostResult = await resolveAndValidateHost(parsed.hostname);
  if (!hostResult.ok) return hostResult;
  return syncResult;
}

export async function dispatchOutboundWebhook({
  url,
  secret,
  payload,
}: {
  url: string;
  secret?: string | null;
  payload: unknown;
}): Promise<OutboundWebhookResult> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url.trim());
  } catch {
    return { ok: false, status: null, error: "Invalid webhook URL" };
  }

  if (process.env.NODE_ENV === "production") {
    if (parsedUrl.protocol !== "https:") {
      return {
        ok: false,
        status: null,
        error: "Webhook URL must use https:// in production",
      };
    }
  } else if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return {
      ok: false,
      status: null,
      error: "Webhook URL must use http:// or https://",
    };
  }

  const hostCheck = await resolveAndValidateHost(parsedUrl.hostname);
  if (!hostCheck.ok) {
    return {
      ok: false,
      status: null,
      error: hostCheck.error,
    };
  }

  try {
    const body = JSON.stringify(payload);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const trimmedSecret = secret?.trim();
    if (trimmedSecret) {
      headers["X-cylrcDM-Signature"] = crypto
        .createHmac("sha256", trimmedSecret)
        .update(body)
        .digest("hex");
    }

    const res = await fetch(parsedUrl.toString(), {
      method: "POST",
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });

    // Apps Script Web Apps run doPost before redirecting (302) to script.googleusercontent.com.
    if (
      res.ok ||
      (res.status === 302 && parsedUrl.hostname === "script.google.com")
    ) {
      return { ok: true, status: res.status };
    }
    return {
      ok: false,
      status: res.status,
      error: `Webhook responded with HTTP ${res.status}`,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Webhook delivery failed";
    return { ok: false, status: null, error: message };
  }
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  const guarded = FORMULA_PREFIX_PATTERN.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}

export function serializeContactsCsv(contacts: CsvContactInput[]): string {
  const headers = [
    "id",
    "account",
    "igUserId",
    "username",
    "name",
    "email",
    "phone",
    "tags",
    "window24h",
    "lastInteractionAt",
    "createdAt",
    "customFields",
  ];

  const rows = contacts.map((contact) => {
    const tags = contact.tags ?? parseTagsJson(contact.tagsJson);
    const customFields =
      contact.customFields ?? parseCustomFieldsJson(contact.customFieldsJson);
    const lastInteraction =
      contact.lastInteractionAt instanceof Date
        ? contact.lastInteractionAt.toISOString()
        : String(contact.lastInteractionAt);
    const createdAt =
      contact.createdAt instanceof Date
        ? contact.createdAt.toISOString()
        : String(contact.createdAt);
    const windowStatus = isWithin24HourWindow(contact.lastInteractionAt)
      ? "Active"
      : "Expired";

    return [
      contact.id,
      contact.account?.username ?? contact.accountUsername ?? "",
      contact.igUserId,
      contact.username ?? "",
      contact.name ?? "",
      contact.email ?? "",
      contact.phone ?? "",
      tags.join("; "),
      windowStatus,
      lastInteraction,
      createdAt,
      Object.keys(customFields).length > 0 ? JSON.stringify(customFields) : "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\r\n");
}

export function toContactDto(record: {
  id: string;
  accountId: string;
  igUserId: string;
  username: string | null;
  name: string | null;
  avatarUrl?: string | null;
  email: string | null;
  phone: string | null;
  tagsJson: string;
  customFieldsJson: string;
  lastInteractionAt: Date;
  createdAt: Date;
  updatedAt: Date;
  account?: { id: string; username: string };
}): ContactDto {
  return {
    id: record.id,
    accountId: record.accountId,
    igUserId: record.igUserId,
    username: record.username,
    name: record.name,
    email: record.email,
    phone: record.phone,
    tags: parseTagsJson(record.tagsJson),
    customFields: parseCustomFieldsJson(record.customFieldsJson),
    lastInteractionAt: record.lastInteractionAt.toISOString(),
    within24h: isWithin24HourWindow(record.lastInteractionAt),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    account: record.account,
  };
}

export async function upsertContact(input: UpsertContactInput) {
  const existing = await prisma.contact.findUnique({
    where: {
      accountId_igUserId: {
        accountId: input.accountId,
        igUserId: input.igUserId,
      },
    },
  });

  const now = new Date();
  const existingTags = parseTagsJson(existing?.tagsJson);
  const mergedTags = normalizeTags([...existingTags, ...(input.addTags ?? [])]);
  const existingFields = parseCustomFieldsJson(existing?.customFieldsJson);
  const mergedFields = input.customFields
    ? { ...existingFields, ...input.customFields }
    : existingFields;

  const username = cleanOptionalString(input.username);
  const name = cleanOptionalString(input.name);
  const email = cleanOptionalString(input.email)?.toLowerCase();
  const phone = cleanOptionalString(input.phone);

  const saved = await prisma.contact.upsert({
    where: {
      accountId_igUserId: {
        accountId: input.accountId,
        igUserId: input.igUserId,
      },
    },
    create: {
      accountId: input.accountId,
      igUserId: input.igUserId,
      username: username ?? null,
      name: name ?? null,
      email: email ?? null,
      phone: phone ?? null,
      tagsJson: JSON.stringify(normalizeTags(input.addTags)),
      customFieldsJson: JSON.stringify(input.customFields ?? {}),
      lastInteractionAt: now,
    },
    update: {
      ...(username !== undefined ? { username } : {}),
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
      ...(phone !== undefined ? { phone } : {}),
      tagsJson: JSON.stringify(mergedTags),
      customFieldsJson: JSON.stringify(mergedFields),
      lastInteractionAt: now,
    },
    include: {
      account: { select: { id: true, username: true } },
    },
  });

  return toContactDto(saved);
}

interface DemoContactRecord {
  id: string;
  accountId: string;
  igUserId: string;
  username: string | null;
  name: string | null;
  avatarUrl?: string | null;
  email: string | null;
  phone: string | null;
  tags: string[];
  customFields: Record<string, unknown>;
  lastInteractionAt: string;
  createdAt: string;
  updatedAt: string;
}

const globalForDemoContacts = globalThis as unknown as {
  __autodmDemoContacts?: DemoContactRecord[];
};

function getDemoContactsState(): DemoContactRecord[] {
  if (!globalForDemoContacts.__autodmDemoContacts) {
    const now = Date.now();
    const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
    globalForDemoContacts.__autodmDemoContacts = [
      {
        id: "demo_contact_1",
        accountId: "demo_acc_1",
        igUserId: "ig_user_101",
        username: "maya.studio",
        name: "Maya Patel",
        email: "maya@mayastudio.co",
        phone: "+1 415 555 0142",
        tags: ["lead-magnet", "vip"],
        customFields: { source: "Reel Creator Kit Drop" },
        lastInteractionAt: iso(-2 * 60 * 60 * 1000),
        createdAt: iso(-5 * 24 * 60 * 60 * 1000),
        updatedAt: iso(-2 * 60 * 60 * 1000),
      },
      {
        id: "demo_contact_2",
        accountId: "demo_acc_1",
        igUserId: "ig_user_102",
        username: "dev.karthik",
        name: "Karthik Rao",
        email: "karthik@buildlabs.io",
        phone: null,
        tags: ["story-offer", "interested"],
        customFields: { campaign: "SAVE20" },
        lastInteractionAt: iso(-11 * 60 * 60 * 1000),
        createdAt: iso(-3 * 24 * 60 * 60 * 1000),
        updatedAt: iso(-11 * 60 * 60 * 1000),
      },
      {
        id: "demo_contact_3",
        accountId: "demo_acc_1",
        igUserId: "ig_user_103",
        username: "nina.designs",
        name: "Nina Lopez",
        email: null,
        phone: "+44 20 7946 0958",
        tags: ["awaiting-follow"],
        customFields: {},
        lastInteractionAt: iso(-31 * 60 * 60 * 1000),
        createdAt: iso(-6 * 24 * 60 * 60 * 1000),
        updatedAt: iso(-31 * 60 * 60 * 1000),
      },
      {
        id: "demo_contact_4",
        accountId: "demo_acc_1",
        igUserId: "ig_user_104",
        username: "liam.visuals",
        name: "Liam Chen",
        email: "liam@visuals.studio",
        phone: "+1 312 555 0198",
        tags: ["lead-magnet", "booked-call"],
        customFields: { budget: "high" },
        lastInteractionAt: iso(-48 * 60 * 60 * 1000),
        createdAt: iso(-9 * 24 * 60 * 60 * 1000),
        updatedAt: iso(-48 * 60 * 60 * 1000),
      },
      {
        id: "demo_contact_fb_1",
        accountId: "demo_fb_1",
        igUserId: "fb_user_201",
        username: "sofia.martinez",
        name: "Sofia Martinez",
        email: "sofia@growthstudio.co",
        phone: "+1 305 555 0184",
        tags: ["facebook-reel", "lead-magnet"],
        customFields: { source: "Facebook Reel Link Drop" },
        lastInteractionAt: iso(-3 * 60 * 60 * 1000),
        createdAt: iso(-4 * 24 * 60 * 60 * 1000),
        updatedAt: iso(-3 * 60 * 60 * 1000),
      },
      {
        id: "demo_contact_fb_2",
        accountId: "demo_fb_1",
        igUserId: "fb_user_202",
        username: "marcus.reed",
        name: "Marcus Reed",
        email: "marcus@reedmedia.io",
        phone: null,
        tags: ["facebook-reel"],
        customFields: { source: "Facebook Reel Link Drop" },
        lastInteractionAt: iso(-36 * 60 * 60 * 1000),
        createdAt: iso(-7 * 24 * 60 * 60 * 1000),
        updatedAt: iso(-36 * 60 * 60 * 1000),
      },
    ];
  }
  return globalForDemoContacts.__autodmDemoContacts;
}

function demoRecordToDto(record: DemoContactRecord): ContactDto {
  return {
    ...record,
    within24h: isWithin24HourWindow(record.lastInteractionAt),
    account: { id: record.accountId, username: "alex.creates" },
  };
}

export function demoQueryContacts(filters: {
  accountId?: string | null;
  search?: string | null;
  tag?: string | null;
}): { contacts: ContactDto[]; availableTags: string[] } {
  const all = getDemoContactsState().filter(
    (c) => !filters.accountId || c.accountId === filters.accountId
  );

  const tagSet = new Set<string>();
  for (const c of all) {
    for (const t of c.tags) tagSet.add(t);
  }

  const q = filters.search?.trim().toLowerCase() ?? "";
  const tagFilter = filters.tag?.trim().toLowerCase() ?? "";

  const filtered = all
    .filter((c) => {
      if (tagFilter && !c.tags.some((t) => t.toLowerCase() === tagFilter)) {
        return false;
      }
      if (!q) return true;
      return [c.username, c.name, c.email, c.phone, c.igUserId].some((val) =>
        val?.toLowerCase().includes(q)
      );
    })
    .sort(
      (a, b) =>
        new Date(b.lastInteractionAt).getTime() -
        new Date(a.lastInteractionAt).getTime()
    )
    .map(demoRecordToDto);

  return {
    contacts: filtered,
    availableTags: Array.from(tagSet).sort((a, b) => a.localeCompare(b)),
  };
}

export function demoUpsertContact(input: UpsertContactInput): ContactDto {
  const list = getDemoContactsState();
  const nowIso = new Date().toISOString();
  const existing = list.find(
    (c) => c.accountId === input.accountId && c.igUserId === input.igUserId
  );

  const username = cleanOptionalString(input.username);
  const name = cleanOptionalString(input.name);
  const email = cleanOptionalString(input.email)?.toLowerCase();
  const phone = cleanOptionalString(input.phone);

  if (existing) {
    if (username !== undefined) existing.username = username;
    if (name !== undefined) existing.name = name;
    if (email !== undefined) existing.email = email;
    if (phone !== undefined) existing.phone = phone;
    existing.tags = normalizeTags([...existing.tags, ...(input.addTags ?? [])]);
    if (input.customFields) {
      existing.customFields = { ...existing.customFields, ...input.customFields };
    }
    existing.lastInteractionAt = nowIso;
    existing.updatedAt = nowIso;
    return demoRecordToDto(existing);
  }

  const created: DemoContactRecord = {
    id: `demo_contact_${Date.now()}`,
    accountId: input.accountId,
    igUserId: input.igUserId,
    username: username ?? null,
    name: name ?? null,
    email: email ?? null,
    phone: phone ?? null,
    tags: normalizeTags(input.addTags),
    customFields: input.customFields ? { ...input.customFields } : {},
    lastInteractionAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  list.unshift(created);
  return demoRecordToDto(created);
}

export function demoUpdateContact(
  id: string,
  patch: {
    name?: string | null;
    username?: string | null;
    email?: string | null;
    phone?: string | null;
    tags?: string[];
    customFields?: Record<string, unknown>;
  }
): ContactDto | null {
  const existing = getDemoContactsState().find((c) => c.id === id);
  if (!existing) return null;
  if (patch.name !== undefined) existing.name = patch.name;
  if (patch.username !== undefined) existing.username = patch.username;
  if (patch.email !== undefined) existing.email = patch.email;
  if (patch.phone !== undefined) existing.phone = patch.phone;
  if (patch.tags !== undefined) existing.tags = normalizeTags(patch.tags);
  if (patch.customFields !== undefined) {
    existing.customFields = { ...patch.customFields };
  }
  existing.updatedAt = new Date().toISOString();
  return demoRecordToDto(existing);
}

export function demoDeleteContact(id: string): boolean {
  const list = getDemoContactsState();
  const idx = list.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  list.splice(idx, 1);
  return true;
}
