import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const TOKEN_V2_PREFIX = "v2";
const HKDF_INFO = "autodm-token-v2";

function isHexOfLength(value: string, expectedChars: number): boolean {
  return value.length === expectedChars && /^[0-9a-fA-F]+$/.test(value);
}

function isEvenHex(value: string): boolean {
  return value.length % 2 === 0 && /^[0-9a-fA-F]*$/.test(value);
}

function getKey(): Buffer {
  const raw = process.env.ENC_K1 || process.env.TOKEN_ENCRYPTION_KEY || "";
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("ENC_K1 must be a 64-character hex string in production");
  }
  // Fallback deterministic 32-byte key derived from env string (never use default in production)
  return crypto
    .createHash("sha256")
    .update(raw || "dev-fallback-key-change-me")
    .digest();
}

function deriveV2Key(salt: Buffer): Buffer {
  return Buffer.from(
    crypto.hkdfSync("sha256", getKey(), salt, HKDF_INFO, 32)
  );
}

export function encryptToken(plaintext: string): string {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveV2Key(salt);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${TOKEN_V2_PREFIX}:${salt.toString("hex")}:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptToken(payload: string): string {
  const parts = payload.split(":");

  if (parts.length === 5 && parts[0] === TOKEN_V2_PREFIX) {
    const [, saltHex, ivHex, tagHex, dataHex] = parts;
    if (
      !isHexOfLength(saltHex, 32) ||
      !isHexOfLength(ivHex, 24) ||
      !isHexOfLength(tagHex, 32) ||
      !isEvenHex(dataHex)
    ) {
      throw new Error("Invalid encrypted token format");
    }
    const key = deriveV2Key(Buffer.from(saltHex, "hex"));
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      key,
      Buffer.from(ivHex, "hex"),
      { authTagLength: 16 }
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  }

  if (parts.length !== 3) {
    throw new Error("Invalid encrypted token format");
  }
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash("sha256").update(a, "utf8").digest();
  const bHash = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secrets = [
    process.env.IG_S1 || process.env.INSTAGRAM_APP_SECRET,
    process.env.FB_S1 || process.env.FACEBOOK_APP_SECRET,
  ]
    .map((s) => s?.trim())
    .filter((s): s is string => Boolean(s));

  if (secrets.length === 0) {
    // Allow local dev testing when neither secret is configured yet
    return process.env.NODE_ENV !== "production";
  }
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const actualBuf = Buffer.from(signatureHeader, "utf8");
  for (const secret of secrets) {
    const expected =
      "sha256=" +
      crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return true;
    }
  }
  return false;
}
