import MarketingShell from "@/components/marketing/MarketingShell";
import {
  buildBreadcrumbNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
  buildWebSiteNode,
} from "@/lib/seo";

const RELEASES = [
  {
    version: "New",
    badge: "#fff100",
    date: "December 2026",
    title: "29 Plug-and-Play Templates, Product Carousels & 23h Reminders",
    highlights: [
      "Launched 29 ready-made Instagram playbooks across Reel comments, Stories, DMs, and Live broadcasts.",
      "Added automatic 23-hour friendly reminders for followers who haven't tapped your link yet.",
      "Added swipeable multi-card product carousels with photos, subtitles, and dual buttons.",
    ],
  },
  {
    version: "Update",
    badge: "#79ff72",
    date: "October 2026",
    title: "Follow to DM & Smart Comment Moderation",
    highlights: [
      "Added 1-click 'Ask to follow first' verification before unlocking freebies and links.",
      "Added automatic hiding of spam links and unwanted keywords under viral Reels.",
    ],
  },
  {
    version: "Release",
    badge: "#96dae2",
    date: "August 2026",
    title: "Visual Reel Grid & Live Phone Simulator",
    highlights: [
      "Pick any Reel visually and preview every comment and DM bubble live before publishing.",
      "Added campaign click tracking and 1-click CSV lead exports.",
    ],
  },
];

export const metadata = buildPageMetadata({
  title: "Product Updates — What's New in cylrcDM",
  description:
    "Stay updated on the latest product enhancements, templates, and Instagram growth features in cylrcDM.",
  path: "/changelog",
  keywords: ["cylrcDM product updates", "cylrcDM changelog"],
});

export default function ChangelogPage() {
  const path = "/changelog";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildWebPageNode({
      path,
      name: "Product Updates | cylrcDM Studio",
      description: "Stay updated on our latest product enhancements and improvements.",
      type: "CollectionPage",
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Product Updates", path },
    ]),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#f5f5f5] pb-16 pt-24 sm:pt-28 md:pb-22 md:pt-32">
        <div className="mc-fluid">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-[#fff100]">
            Product Updates
          </span>
          <h1 className="heading-balance mt-5 font-display text-[clamp(2.3rem,4.8vw,3.8rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#0f0f0f]">
            What&apos;s new in cylrcDM
          </h1>
          <p className="mt-3 text-base text-[#444444]">
            Fresh templates, faster workflows, and smarter ways to turn followers into fans.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[920px] space-y-6 px-5 py-16 md:px-8 md:py-22">
        {RELEASES.map((rel) => (
          <article
            key={rel.title}
            className="rounded-[28px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-7 sm:p-8"
          >
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
              <span
                className="rounded-full px-3 py-1 font-bold uppercase text-[#0f0f0f]"
                style={{ backgroundColor: rel.badge }}
              >
                {rel.version}
              </span>
              <span className="uppercase text-[#666666]">{rel.date}</span>
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-[#0f0f0f]">
              {rel.title}
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#333333]">
              {rel.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </MarketingShell>
  );
}
