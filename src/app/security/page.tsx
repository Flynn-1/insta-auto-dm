import { KeyRound, Lock, ShieldCheck, UserCheck } from "lucide-react";
import MarketingShell from "@/components/marketing/MarketingShell";
import {
  buildBreadcrumbNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
  buildWebSiteNode,
} from "@/lib/seo";

const SECURITY_PILLARS = [
  {
    title: "Official Meta-Approved Login",
    detail:
      "Connect your Instagram Creator or Business account directly through Meta's official authorization screen — you never share your Instagram password.",
    badge: "#79ff72",
    icon: ShieldCheck,
  },
  {
    title: "Encrypted Credentials at Rest",
    detail:
      "Account authorization tokens are encrypted before storage and can be revoked in one click at any time.",
    badge: "#fff100",
    icon: Lock,
  },
  {
    title: "Built-In Account Safety Pacing",
    detail:
      "Every reply strictly follows Instagram's approved messaging windows and hourly safety limits so your account stays 100% protected.",
    badge: "#96dae2",
    icon: UserCheck,
  },
  {
    title: "You Own Your Audience Data",
    detail:
      "Your contacts, emails, and campaign metrics belong exclusively to you — we never sell, rent, or share creator data.",
    badge: "#d2b6de",
    icon: KeyRound,
  },
];

export const metadata = buildPageMetadata({
  title: "Privacy & Security at cylrcDM Studio",
  description:
    "Protection of creator accounts and customer data is our top priority. Learn how cylrcDM keeps your Instagram account 100% compliant and safe.",
  path: "/security",
  keywords: [
    "Is Instagram DM automation safe",
    "cylrcDM security",
    "Meta approved Instagram automation",
  ],
});

export default function SecurityPage() {
  const path = "/security";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildWebPageNode({
      path,
      name: "Privacy & Security at cylrcDM Studio",
      description:
        "How cylrcDM protects your Instagram account and audience data.",
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Privacy & Security", path },
    ]),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#f5f5f5] pb-16 pt-24 sm:pt-28 md:pb-22 md:pt-32">
        <div className="mc-fluid">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-[#79ff72]">
            Trust &amp; Safety
          </span>
          <h1 className="heading-balance mt-5 font-display text-[clamp(2.3rem,5vw,4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-[#0f0f0f]">
            Privacy &amp; Security at cylrcDM.
          </h1>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-[#333333] sm:text-lg">
            Protecting your Instagram account and audience relationships is our #1 priority. Every automation runs 100% inside Meta&apos;s official rules.
          </p>
        </div>
      </section>

      <section className="mc-fluid py-16 md:py-22">
        <div className="grid gap-6 sm:grid-cols-2">
          {SECURITY_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[28px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-7"
              >
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-[#0f0f0f]"
                  style={{ backgroundColor: item.badge }}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-bold text-[#0f0f0f]">
                  {item.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </MarketingShell>
  );
}
