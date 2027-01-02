import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/adminAuth";
import AdminPortalView from "@/components/admin/AdminPortalView";

export const dynamic = "force-dynamic";

function cleanHost(raw: string | null | undefined): string {
  return (raw || "")
    .split(",")[0]
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase()
    .split(":")[0];
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const hdrs = await headers();
  const host = cleanHost(hdrs.get("x-forwarded-host") || hdrs.get("host"));
  const adminHost = cleanHost(process.env.ADMIN_HOST);
  const blockAdminOnPublic =
    (process.env.ADMIN_BLOCK_ON_PUBLIC || "").trim().toLowerCase() === "true";
  const subdomainRouting = process.env.ENABLE_SUBDOMAIN_ROUTING === "true";
  const isAdminDeployment =
    (process.env.APP_MODE || "").trim().toLowerCase() === "admin";

  if (
    !isAdminDeployment &&
    ((blockAdminOnPublic && host !== adminHost) ||
      (subdomainRouting && adminHost && host !== adminHost))
  ) {
    notFound();
  }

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

  const sp = await searchParams;
  const rawTab = typeof sp.tab === "string" ? sp.tab : undefined;
  const initialTab =
    rawTab === "emails" ||
    rawTab === "newsletter" ||
    rawTab === "site" ||
    rawTab === "overview"
      ? rawTab
      : "emails";
  const initialFlow = typeof sp.flow === "string" ? sp.flow : undefined;
  const initialEdit = sp.edit === "1";

  return (
    <AdminPortalView
      adminEmail={user.email}
      adminName={user.name}
      initialTab={initialTab}
      initialFlow={initialFlow}
      initialEdit={initialEdit}
    />
  );
}
