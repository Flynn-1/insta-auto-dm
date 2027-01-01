import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  MessageSquareReply,
  UserPlus,
  Workflow,
  Zap,
} from "lucide-react";
import MarketingShell from "@/components/marketing/MarketingShell";
import InstagramDmPhonePreview from "@/components/marketing/InstagramDmPhonePreview";
import { AUTOMATION_TEMPLATES, type AutomationTemplate } from "@/lib/templates";
import {
  buildBreadcrumbNode,
  buildFaqNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildSoftwareAppNode,
  buildWebPageNode,
  buildWebSiteNode,
  type FaqEntry,
} from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return AUTOMATION_TEMPLATES.map((t) => ({ slug: t.id }));
}

function getTemplate(slug: string): AutomationTemplate | undefined {
  return AUTOMATION_TEMPLATES.find((t) => t.id === slug);
}

function buildTemplateFaqs(tpl: AutomationTemplate): FaqEntry[] {
  return [
    {
      q: `How does "${tpl.title}" work?`,
      a:
        tpl.howItWorks ||
        `Whenever someone engages via ${tpl.triggerBucket.replace("_", " ").toLowerCase()} with ${
          tpl.matchMode === "ANY" ? "any reply" : `your keywords (${tpl.keywords})`
        }, cylrcDM sends your customized Instagram DM conversation immediately.`,
    },
    {
      q: "Is this automation 100% safe for my Instagram account?",
      a: "Yes! Everything runs through official Meta-approved Instagram permissions — zero password sharing and zero spam risk.",
    },
    {
      q: "Can I customize the keywords, message text, and link?",
      a: "Absolutely. Everything is pre-filled for you to edit word-for-word before turning it on.",
    },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tpl = getTemplate(slug);
  if (!tpl) return {};

  return buildPageMetadata({
    title: `${tpl.title} — Free Instagram DM Template`,
    description: `${tpl.description}. ${
      tpl.businessValue
        ? tpl.businessValue.slice(0, 110)
        : "Customize and launch in 60 seconds with cylrcDM."
    }`,
    path: `/templates/${tpl.id}`,
    keywords: [
      tpl.title,
      "Instagram Auto DM template",
      `Instagram ${tpl.triggerBucket.replace("_", " ").toLowerCase()} automation`,
    ],
  });
}

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tpl = getTemplate(slug);
  if (!tpl) notFound();

  const path = `/templates/${tpl.id}`;
  const faqs = buildTemplateFaqs(tpl);
  const sampleKeyword =
    tpl.keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean)[0] || "LINK";

  const related = AUTOMATION_TEMPLATES.filter(
    (other) =>
      other.id !== tpl.id &&
      (other.triggerBucket === tpl.triggerBucket ||
        other.goals.some((g) => tpl.goals.includes(g)))
  ).slice(0, 4);

  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path,
      name: `${tpl.title} — Free Instagram DM Template`,
      description: tpl.description,
      hasFaq: true,
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Templates", path: "/templates" },
      { name: tpl.title, path },
    ]),
    buildFaqNode(path, faqs),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/12 bg-[#f5f5f5] pb-12 pt-24 sm:pt-28 md:pb-20 md:pt-32">
        <div className="mc-fluid">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 font-mono text-xs uppercase text-[#666666]"
            >
              <Link href="/" className="hover:text-[#0f0f0f]">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link href="/templates" className="hover:text-[#0f0f0f]">
                Templates
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-[#0f0f0f]">{tpl.title}</span>
            </nav>

            <Link
              href="/templates"
              className="inline-flex min-h-[40px] items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#0f0f0f] underline underline-offset-4"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All 29 Templates
            </Link>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#fff100] px-3 py-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
                  {tpl.triggerBucket.replace("_", " ")}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0f0f0f]/15 bg-white px-3 py-1 font-mono text-xs font-semibold uppercase text-[#0f0f0f]">
                  {tpl.mode === "quick" ? (
                    <>
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Quick Setup
                    </>
                  ) : (
                    <>
                      <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                      Flow Builder
                    </>
                  )}
                </span>
                {tpl.requireFollow && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#79ff72] px-3 py-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Follow Check
                  </span>
                )}
                {tpl.followUpEnabled && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#d2b6de] px-3 py-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {tpl.followUpDelayHours || 23}h Reminder
                  </span>
                )}
              </div>

              <h1 className="heading-balance mt-5 font-display text-[clamp(2.2rem,4.6vw,3.7rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#0f0f0f]">
                {tpl.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#333333] sm:text-lg">
                {tpl.description}
              </p>

              {tpl.businessValue && (
                <div className="mt-6 rounded-[24px] border border-[#0f0f0f]/10 bg-white p-6">
                  <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#007257]">
                    Why Creators Love This Playbook
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#222222]">
                    {tpl.businessValue}
                  </p>
                </div>
              )}

              <div className="mt-5 space-y-4 rounded-[24px] border border-[#0f0f0f]/10 bg-white p-6">
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
                  Pre-Built Message &amp; Trigger Settings
                </h2>

                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-2xl bg-[#f5f5f5] p-4">
                    <p className="font-mono text-[11px] uppercase text-[#666666]">
                      Trigger Match
                    </p>
                    <p className="mt-1 font-bold text-[#0f0f0f]">
                      {tpl.matchMode === "ANY" ? "Any reply" : "Keyword match"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#f5f5f5] p-4">
                    <p className="font-mono text-[11px] uppercase text-[#666666]">
                      Sample Keywords
                    </p>
                    <p className="mt-1 font-mono text-xs font-bold text-[#0f0f0f]">
                      {tpl.keywords || "Any incoming message"}
                    </p>
                  </div>
                </div>

                {tpl.publicReplyEnabled && tpl.publicReplies && (
                  <div className="rounded-2xl bg-[#f5f5f5] p-4">
                    <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#666666]">
                      <MessageSquareReply className="h-3.5 w-3.5" aria-hidden="true" />
                      Rotating Comment Replies
                    </p>
                    <ul className="mt-2 space-y-1 text-xs font-medium text-[#0f0f0f]">
                      {tpl.publicReplies.map((r) => (
                        <li key={r}>&ldquo;{r}&rdquo;</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href={`/dashboard/studio?template=${encodeURIComponent(tpl.id)}&mode=${tpl.mode}`}
                  rel="nofollow"
                  className="kinetic-cta inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#fa0cf7] px-7 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:bg-[#e108de] sm:min-h-[52px] sm:px-8"
                >
                  <span className="kinetic-roll-mask">
                    <span className="kinetic-roll-primary">
                      <span>Use This Template Free</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="kinetic-roll-clone" aria-hidden="true">
                      <span>Use This Template Free</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </span>
                </Link>

                <Link
                  href="/pricing"
                  className="kinetic-cta inline-flex min-h-[50px] items-center whitespace-nowrap rounded-full border border-[#0f0f0f]/20 bg-white px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] sm:min-h-[52px]"
                >
                  See Plans
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="sticky top-28">
                <InstagramDmPhonePreview
                  accountHandle="alex.creates"
                  followerName="alex.creates"
                  incomingText={sampleKeyword}
                  triggerType={tpl.triggerBucket}
                  publicReply={tpl.publicReplies?.[0]}
                  requireFollow={tpl.requireFollow}
                  followPromptMessage={
                    tpl.followPromptMessage ||
                    "Hey {username}! Please follow our page first so I can send you the link, then tap the button below."
                  }
                  followButtonLabel={tpl.followButtonLabel || "Yes, I followed!"}
                  dmMessage={tpl.dmMessage}
                  buttonTitle={tpl.buttonTitle}
                  button2Title={tpl.button2Title}
                  carouselCards={tpl.carouselCards}
                  ctaHref={`/dashboard/studio?template=${encodeURIComponent(tpl.id)}&mode=${tpl.mode}`}
                  ctaRel="nofollow"
                  followUpEnabled={Boolean(tpl.followUpEnabled)}
                  followUpDelayHours={tpl.followUpDelayHours || 23}
                  followUpMessage={tpl.followUpMessage}
                  avgCtrLabel="69%"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mc-fluid py-16 md:py-20">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0f0f0f] sm:text-3xl">
            More Instagram templates you&apos;ll love
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/templates/${item.id}`}
                className="group flex flex-col justify-between rounded-[24px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-5 transition hover:bg-[#fff100]/35"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#0f0f0f] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                    {item.triggerBucket.replace("_", " ")}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold leading-snug text-[#0f0f0f]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#444444]">
                    {item.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
                  Check it out
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Questions about {tpl.title}
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {faqs.map((f, idx) => (
              <details key={f.q} open={idx === 0} className="group py-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-white">
                  <span>{f.q}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 font-mono text-lg text-[#fff100] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-white/75 sm:text-base">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
