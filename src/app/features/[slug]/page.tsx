import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, X } from "lucide-react";
import MarketingShell from "@/components/marketing/MarketingShell";
import KineticCtaButton from "@/components/marketing/KineticCtaButton";
import InstagramDmPhonePreview from "@/components/marketing/InstagramDmPhonePreview";
import {
  FEATURE_PAGES,
  getFeatureBySlug,
  type HubPageContent,
} from "@/lib/marketingData";
import { AUTOMATION_TEMPLATES } from "@/lib/templates";
import {
  buildBreadcrumbNode,
  buildFaqNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildSoftwareAppNode,
  buildWebPageNode,
  buildWebSiteNode,
} from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return FEATURE_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getFeatureBySlug(slug);
  if (!page) return {};
  return buildPageMetadata({
    title: page.seoTitle,
    description: page.metaDescription,
    path: `/features/${page.slug}`,
    keywords: page.keywords,
  });
}

export default async function FeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getFeatureBySlug(slug);
  if (!page) notFound();

  const path = `/features/${page.slug}`;
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path,
      name: page.seoTitle,
      description: page.metaDescription,
      hasFaq: true,
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Features", path },
      { name: page.seoTitle, path },
    ]),
    buildFaqNode(path, page.faqs),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <HubPageView page={page} categoryLabel="Features" />
    </MarketingShell>
  );
}

export function HubPageView({
  page,
  categoryLabel,
}: {
  page: HubPageContent;
  categoryLabel: string;
}) {
  const relatedTemplates = AUTOMATION_TEMPLATES.filter((t) =>
    page.relatedTemplateIds.includes(t.id)
  );

  return (
    <>
      {/* Vibrant Blueprint-Grid Hero + Phone Preview */}
      <section
        className="bg-blueprint-grid border-b border-[#0f0f0f]/15 pb-16 pt-24 sm:pt-28 md:pb-24 md:pt-32"
        style={{ backgroundColor: page.accentBg }}
      >
        <div className="mc-fluid">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 font-mono text-xs uppercase text-[#0f0f0f]/70"
          >
            <Link href="/" className="hover:text-[#0f0f0f]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span>{categoryLabel}</span>
          </nav>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <span className="inline-flex rounded-full bg-[#0f0f0f] px-3.5 py-1 font-mono text-xs font-bold uppercase text-white">
                {page.eyebrow}
              </span>
              <h1 className="heading-balance mt-5 font-display text-[clamp(2.4rem,5vw,4.2rem)] font-bold leading-[1.01] tracking-[-0.038em] text-[#0f0f0f]">
                {page.h1}
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#222222] sm:text-lg">
                {page.lead}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <KineticCtaButton
                  href="/login"
                  label="Get Started Free"
                  variant="obsidian"
                />
                <KineticCtaButton
                  href="/templates"
                  label="See Templates"
                  variant="obsidian-light"
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <InstagramDmPhonePreview
                accountHandle={page.sample.followerHandle}
                followerName={page.sample.followerHandle}
                incomingText={page.sample.followerMessage}
                postCaption={page.sample.triggerLabel}
                publicReply={page.sample.publicNote}
                requireFollow={page.slug === "follow-gate"}
                dmMessage={page.sample.dmReply}
                buttonTitle={page.sample.ctaButton}
                avgCtrLabel="69%"
              />
            </div>
          </div>

          {/* 3-Metric Proof Strip */}
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {page.metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-[24px] border border-[#0f0f0f]/12 bg-white p-6 shadow-xs"
              >
                <p className="font-display text-3xl font-bold tabular-nums tracking-tight text-[#0f0f0f]">
                  {m.value}
                </p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-[#525252]">
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section className="mc-fluid py-16 md:py-24">
        <h2 className="heading-balance font-display text-[clamp(1.9rem,3.6vw,3rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#0f0f0f]">
          How to set it up in 3 simple steps
        </h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {page.steps.map((s, idx) => (
            <li
              key={s.title}
              className="flex flex-col justify-between rounded-[26px] border border-[#0f0f0f]/10 bg-[#f5f5f5] p-7"
            >
              <div>
                <span className="inline-flex rounded-full bg-[#0f0f0f] px-3 py-1 font-mono text-xs font-bold text-[#fff100]">
                  STEP 0{idx + 1}
                </span>
                <h3 className="mt-4 font-display text-xl font-bold text-[#0f0f0f]">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#444444]">
                  {s.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Manychat Split Before vs After */}
      <section className="mc-fluid pb-16 md:pb-24">
        <h2 className="heading-balance mb-8 font-display text-[clamp(1.9rem,3.6vw,3rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#0f0f0f]">
          Your inbox: before &amp; after
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[28px] bg-[#f5f5f5] p-7 text-[#0f0f0f]">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
              Before cylrcDM
            </p>
            <ul className="mt-5 divide-y divide-[#0f0f0f]/12 border-y border-[#0f0f0f]/12">
              {page.beforeItems.map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between gap-3 py-3.5 font-mono text-xs uppercase text-[#0f0f0f]"
                >
                  <span>{item}</span>
                  <X className="h-4 w-4 shrink-0 text-[#c81e1e]" aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[28px] bg-[#007257] p-7 text-white">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#98e891]">
              After cylrcDM
            </p>
            <ul className="mt-5 divide-y divide-white/20 border-y border-white/20">
              {page.afterItems.map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between gap-3 py-3.5 font-mono text-xs uppercase text-white"
                >
                  <span>{item}</span>
                  <Check className="h-4 w-4 shrink-0 text-[#79ff72]" aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Related Templates */}
      {relatedTemplates.length > 0 && (
        <section className="mc-fluid pb-20 md:pb-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
                Plug &amp; Play
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0f0f0f] sm:text-3xl">
                Start with a ready-made template
              </h2>
            </div>
            <Link
              href="/templates"
              className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#0f0f0f] underline decoration-2 underline-offset-4"
            >
              <span>All 29 templates</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedTemplates.map((tpl) => (
              <Link
                key={tpl.id}
                href={`/templates/${tpl.id}`}
                className="group flex flex-col justify-between rounded-[24px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-5 transition hover:bg-[#fff100]/35"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#0f0f0f] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                    {tpl.triggerBucket.replace("_", " ")}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold leading-snug text-[#0f0f0f]">
                    {tpl.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#444444]">
                    {tpl.description}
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

      {/* Pitch-Black Obsidian FAQ */}
      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-[clamp(2rem,3.8vw,3rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {page.faqs.map((f, idx) => (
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
    </>
  );
}
