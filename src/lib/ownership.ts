import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const SECRET_MASK = "••••••••";

export async function requireOwnedAccount(accountId: string, userId: string) {
  return prisma.instagramAccount.findFirst({
    where: { id: accountId, userId },
    select: { id: true, igUserId: true, username: true },
  });
}

export const httpUrlSchema = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "URL must use http:// or https://");

export function maskSecret(s: string | null | undefined): string | null {
  return s ? SECRET_MASK : null;
}
