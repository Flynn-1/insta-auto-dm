import dns from "dns/promises";
import { z } from "zod";

export type EmailInvalidReason = "SYNTAX" | "DISPOSABLE" | "TYPO" | "NO_MX";

export interface EmailVerifyResult {
  valid: boolean;
  normalized?: string;
  reason?: EmailInvalidReason;
  suggestion?: string;
  userMessage?: string;
}

const emailSchema = z.string().trim().toLowerCase().email().max(254);

const DNS_TIMEOUT_MS = 2500;

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yhaoo.com": "yahoo.com",
  "icoud.com": "icloud.com",
  "iclod.com": "icloud.com",
  "icloud.con": "icloud.com",
  "protonmial.com": "protonmail.com",
  "protonmal.com": "protonmail.com",
};

const DISPOSABLE_DOMAINS = new Set<string>([
  "mailinator.com",
  "mailinator.net",
  "mailinator.org",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "temp-mail.com",
  "10minutemail.com",
  "10minutemail.net",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamail.biz",
  "guerrillamailblock.com",
  "grr.la",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "sharklasers.com",
  "spam4.me",
  "trashmail.com",
  "trashmail.net",
  "trashmail.org",
  "trashmail.me",
  "fakeinbox.com",
  "getnada.com",
  "nada.email",
  "dispostable.com",
  "mohmal.com",
  "throwawaymail.com",
  "throwaway.email",
  "maildrop.cc",
  "tempail.com",
  "burnermail.io",
  "discard.email",
  "emailondeck.com",
  "getairmail.com",
  "harakirimail.com",
  "inboxbear.com",
  "jetable.org",
  "mailcatch.com",
  "mailnesia.com",
  "mintemail.com",
  "mytemp.email",
  "spamgourmet.com",
  "tempinbox.com",
  "tempmailo.com",
  "tmpmail.net",
  "tmpmail.org",
  "wegwerfmail.de",
]);

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error("DNS_TIMEOUT") as NodeJS.ErrnoException;
      err.code = "ETIMEOUT";
      reject(err);
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function verifyEmailAddress(
  rawEmail: string
): Promise<EmailVerifyResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    return {
      valid: false,
      reason: "SYNTAX",
      userMessage:
        "Hey! That email address looks invalid. Please reply with a valid email address (e.g. you@domain.com).",
    };
  }

  const normalized = parsed.data;
  const atIdx = normalized.lastIndexOf("@");
  const localPart = normalized.slice(0, atIdx);
  const domain = normalized.slice(atIdx + 1).toLowerCase();

  const typoFix = COMMON_DOMAIN_TYPOS[domain];
  if (typoFix) {
    const suggestion = `${localPart}@${typoFix}`;
    return {
      valid: false,
      normalized,
      reason: "TYPO",
      suggestion,
      userMessage: `Hey! That email looks like a typo — did you mean ${suggestion}? Please reply with your correct email address.`,
    };
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      normalized,
      reason: "DISPOSABLE",
      userMessage:
        "Hey! Temporary or disposable emails aren't accepted — please reply with a valid personal or work email address.",
    };
  }

  try {
    const records = await withTimeout(dns.resolveMx(domain), DNS_TIMEOUT_MS);
    if (!Array.isArray(records) || records.length === 0) {
      return {
        valid: false,
        normalized,
        reason: "NO_MX",
        userMessage: `Hey! The email domain "${domain}" doesn't appear to receive emails. Please reply with a valid email address.`,
      };
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code || "";
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return {
        valid: false,
        normalized,
        reason: "NO_MX",
        userMessage: `Hey! The email domain "${domain}" doesn't appear to exist. Please reply with a valid email address.`,
      };
    }
    // Fail open on transient DNS timeouts / network blips so real followers aren't blocked.
  }

  return { valid: true, normalized };
}
