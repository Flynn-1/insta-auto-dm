import { notFound } from "next/navigation";
import MarketingShell from "@/components/marketing/MarketingShell";
import { HubPageView } from "@/app/features/[slug]/page";
import { getSolutionBySlug, SOLUTION_PAGES } from "@/lib/marketingData";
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
  return SOLUTION_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getSolutionBySlug(slug);
  if (!page) return {};
  return buildPageMetadata({
    title: page.seoTitle,
    description: page.metaDescription,
    path: `/solutions/${page.slug}`,
    keywords: page.keywords,
  });
}

export default async function SolutionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getSolutionBySlug(slug);
  if (!page) notFound();

  const path = `/solutions/${page.slug}`;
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
      { name: "Solutions", path },
      { name: page.eyebrow.replace("PROBLEM · ", ""), path },
    ]),
    buildFaqNode(path, page.faqs),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <HubPageView page={page} categoryLabel="Solutions" />
    </MarketingShell>
  );
}
