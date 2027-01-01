import SetupView from "@/components/workspace/SetupView";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const user = await getCurrentUser();
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const showOperatorInfra = Boolean(
    user &&
      !isDemoUser(user) &&
      (user.role === "SUPER_ADMIN" ||
        process.env.SHOW_OPERATOR_SETUP === "true" ||
        adminEmails.includes(user.email.toLowerCase()))
  );

  return (
    <SetupView
      currentUser={
        user
          ? {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
              isDemo: isDemoUser(user),
            }
          : null
      }
      operatorAppUrl={
        showOperatorInfra
          ? process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
          : null
      }
    />
  );
}
