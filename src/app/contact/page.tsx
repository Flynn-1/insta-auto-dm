import Link from "next/link";
import { Mail, ShieldCheck, ArrowUpRight } from "lucide-react";
import MarketingShell from "@/components/marketing/MarketingShell";
import {
  CONTACT_EMAIL,
  SITE_NAME,
  buildBreadcrumbNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Reach the cylrcDM Studio support team for setup help, privacy questions, account deletion requests, or partnership inquiries.",
  path: "/contact",
});

export default function ContactPage() {
  const jsonLdNodes = [
    buildOrganizationNode(),
    buildWebPageNode({
      path: "/contact",
      name: `Contact | ${SITE_NAME}`,
      description:
        "Reach the cylrcDM Studio support team for setup help, privacy questions, or inquiries.",
    }),
    buildBreadcrumbNode("/contact", [
      { name: "Home", path: "/" },
      { name: "Contact", path: "/contact" },
    ]),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLdNodes}>
      <section className="mc-fluid py-20 md:py-28">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-[#0f0f0f]/65">
            Contact Support
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.25rem,5vw,3.75rem)] font-bold leading-[1.04] tracking-[-0.035em] text-[#0f0f0f]">
            We&apos;re here to help.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#333333] sm:text-lg">
            Have a question about connecting your Instagram account, setting up
            DM automations, or managing your data? Send us an email and our team
            will get back to you promptly.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <div className="rounded-[22px] border border-[#0f0f0f]/15 bg-white p-6">
              <Mail className="h-5 w-5 text-[#0f0f0f]" aria-hidden="true" />
              <h2 className="mt-4 font-display text-xl font-bold text-[#0f0f0f]">
                Email Support
              </h2>
              <p className="mt-2 text-sm text-[#444444]">
                For general support, bug reports, and creator or agency
                inquiries.
              </p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-sm font-bold text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
              >
                <span>{CONTACT_EMAIL}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="rounded-[22px] border border-[#0f0f0f]/15 bg-white p-6">
              <ShieldCheck className="h-5 w-5 text-[#007257]" aria-hidden="true" />
              <h2 className="mt-4 font-display text-xl font-bold text-[#0f0f0f]">
                Privacy &amp; Data Deletion
              </h2>
              <p className="mt-2 text-sm text-[#444444]">
                You can delete your account anytime inside Settings or review
                our data removal options.
              </p>
              <Link
                href="/data-deletion"
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-sm font-bold text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
              >
                <span>Data deletion guide</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap gap-5 border-t border-[#0f0f0f]/15 pt-8 font-mono text-xs uppercase tracking-[0.04em] text-[#444444]">
            <Link href="/privacy" className="hover:text-[#0f0f0f] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#0f0f0f] hover:underline">
              Terms of Service
            </Link>
            <Link href="/security" className="hover:text-[#0f0f0f] hover:underline">
              Security
            </Link>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
