import Link from "next/link";
import MarketingShell from "@/components/marketing/MarketingShell";
import {
  buildBreadcrumbNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
  buildWebSiteNode,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "User Data Deletion Instructions",
  description:
    "How to disconnect your Instagram account or Facebook Page and permanently delete all permissions, automations, contacts, and message history from cylrcDM Studio.",
  path: "/data-deletion",
});

export default function DataDeletionPage() {
  const path = "/data-deletion";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildWebPageNode({
      path,
      name: "User Data Deletion Instructions — cylrcDM Studio",
      description:
        "Step-by-step instructions to remove connected Instagram and Facebook permissions and user data.",
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Data Deletion", path },
    ]),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <article className="mx-auto max-w-[920px] px-5 pb-16 pt-24 sm:pt-28 md:px-8 md:pb-22 md:pt-32">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#007257]">
          Privacy &amp; Compliance · Updated January 2027
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#0f0f0f]">
          User Data Deletion Instructions
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#333333]">
          You can permanently remove all connected Instagram and Facebook Page permissions, automations, contacts, BYOK credentials, and activity logs from cylrcDM Studio at any time using any option below:
        </p>

        <ol className="mt-8 space-y-5 text-sm leading-relaxed text-[#333333]">
          <li className="rounded-[24px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-6">
            <h2 className="font-display text-lg font-bold text-[#0f0f0f]">
              Option 1: One-Click Removal Inside cylrcDM Studio
            </h2>
            <p className="mt-2">
              Log in at{" "}
              <Link href="/login" className="font-bold text-[#0f0f0f] underline">
                /login
              </Link>
              , open <strong>Settings → Instagram</strong> or{" "}
              <strong>Settings → Facebook</strong>, and click{" "}
              <strong>Disconnect</strong> next to the connected account or Page. Confirm in the dialog — its encrypted token, automations, contacts, BYOK AI/SMTP settings, and message logs are permanently deleted immediately.
            </p>
          </li>

          <li className="rounded-[24px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-6">
            <h2 className="font-display text-lg font-bold text-[#0f0f0f]">
              Option 2: Revoke Access Directly Inside Instagram
            </h2>
            <p className="mt-2">
              Open the Instagram app → <strong>Settings and activity</strong> →{" "}
              <strong>Website permissions</strong> → <strong>Apps and websites</strong> → choose{" "}
              <strong>cylrcDM Studio</strong> and tap <strong>Remove</strong>.
            </p>
          </li>

          <li className="rounded-[24px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-6">
            <h2 className="font-display text-lg font-bold text-[#0f0f0f]">
              Option 3: Revoke Access Directly Inside Facebook
            </h2>
            <p className="mt-2">
              Open Facebook → <strong>Settings &amp; privacy</strong> →{" "}
              <strong>Settings</strong> → <strong>Security and login</strong> (or{" "}
              <strong>Business integrations</strong>) → select{" "}
              <strong>cylrcDM Studio</strong> and click <strong>Remove</strong>.
            </p>
          </li>

          <li className="rounded-[24px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-6">
            <h2 className="font-display text-lg font-bold text-[#0f0f0f]">
              Option 4: Delete Your Full cylrcDM Account
            </h2>
            <p className="mt-2">
              To permanently delete your cylrcDM Studio login account itself (name, email, password hash, and all connected channels/data) immediately, log in and go to{" "}
              <strong>Settings → General → Delete Account</strong> and confirm with your password. You may also email{" "}
              <a
                href="mailto:support@cylrc.in"
                className="font-bold text-[#0f0f0f] underline"
              >
                support@cylrc.in
              </a>{" "}
              from your registered email with the subject{" "}
              <strong>&ldquo;Delete my cylrcDM account&rdquo;</strong> (processed within 7 business days).
            </p>
          </li>
        </ol>
      </article>
    </MarketingShell>
  );
}
