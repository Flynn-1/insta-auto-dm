import { getCurrentUser, type AuthUser } from "./auth";
import { isDemoUser } from "./demoStore";

export function isAdminUser(user: AuthUser | null | undefined): boolean {
  if (!user || isDemoUser(user)) return false;
  if (user.role === "SUPER_ADMIN") return true;

  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return adminEmails.includes(user.email.toLowerCase());
}

export async function requireAdminUser(): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) return null;
  return user;
}
