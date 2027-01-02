import type { MetadataRoute } from "next";
import { FEATURE_PAGES, SOLUTION_PAGES } from "@/lib/marketingData";
import { AUTOMATION_TEMPLATES } from "@/lib/templates";
import { absoluteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const corePages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: absoluteUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: absoluteUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: absoluteUrl("/pricing"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/compare/manychat-alternative"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/templates"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/creators"), lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: absoluteUrl("/agencies"), lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: absoluteUrl("/docs/setup"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/security"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/changelog"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/privacy"), lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: absoluteUrl("/terms"), lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: absoluteUrl("/data-deletion"), lastModified: now, changeFrequency: "yearly", priority: 0.5 },
  ];

  const featureEntries: MetadataRoute.Sitemap = FEATURE_PAGES.map((p) => ({
    url: absoluteUrl(`/features/${p.slug}`),
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.88,
  }));

  const solutionEntries: MetadataRoute.Sitemap = SOLUTION_PAGES.map((p) => ({
    url: absoluteUrl(`/solutions/${p.slug}`),
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  const templateEntries: MetadataRoute.Sitemap = AUTOMATION_TEMPLATES.map((t) => ({
    url: absoluteUrl(`/templates/${t.id}`),
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.78,
  }));

  return [
    ...corePages,
    ...featureEntries,
    ...solutionEntries,
    ...templateEntries,
  ];
}
