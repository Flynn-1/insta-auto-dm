import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/adminAuth";
import AdminPortalView from "@/components/admin/AdminPortalView";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (!isAdminUser(user)) {
    return (
      <main
        data-theme="light"
        className="lg-page flex min-h-[100dvh] flex-col items-center justify-center px-4 text-center text-[var(--lg-text-primary)]"
      >
        <div className="lg-squircle lg-surface-card max-w-md space-y-3 p-8">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--lg-negative-text)]">
            403 · Access Denied
          </p>
          <h1 className="font-display text-2xl font-bold">
            Admin access required
          </h1>
          <p className="text-sm text-[var(--lg-text-muted)]">
            Your account ({user.email}) is not authorized to open the cylrcDM
            admin portal.
          </p>
          <Link
            href="/dashboard"
            className="lg-prominent mt-2 inline-flex min-h-[40px] items-center justify-center rounded-full px-5 text-xs font-semibold"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return <AdminPortalView adminEmail={user.email} adminName={user.name} />;
}
