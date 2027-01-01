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
    "How to disconnect your Instagram account and permanently delete all account permissions, automations, contacts, and message history from cylrcDM Studio.",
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
        "Step-by-step instructions to remove connected Instagram permissions and user data.",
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
          Privacy &amp; Compliance
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#0f0f0f]">
          User Data Deletion Instructions
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#333333]">
          You can permanently remove all connected Instagram permissions, automations, contacts, and activity logs from cylrcDM Studio at any time using either option below:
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
              , open <strong>Settings / Setup</strong>, and click{" "}
              <strong>Disconnect Account</strong> next to your Instagram handle. Your connected token, automations, contacts, and logs are permanently deleted right away.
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
        </ol>
      </article>
    </MarketingShell>
  );
}
