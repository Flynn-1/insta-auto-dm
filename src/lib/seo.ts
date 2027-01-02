import type { Metadata } from "next";

export const SITE_NAME = "cylrcDM Studio";
export const SITE_TAGLINE = "Instagram DM Automation Made Easy";
export const CONTACT_EMAIL = "support@cylrc.in";
export const DEFAULT_DESCRIPTION =
  "Automate two-way, interactive conversations in Instagram Direct Messages, Reel comments, and Stories to grow your followers, leads, and sales on autopilot.";

export function getBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  return "https://cylrc.in";
}

export function absoluteUrl(path = "/"): string {
  const base = getBaseUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized === "/" ? base : `${base}${normalized}`;
}

export const INDEXABLE_ROBOTS: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-video-preview": -1,
    "max-image-preview": "large",
    "max-snippet": -1,
  },
};

export interface PageSeoInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  noIndex = false,
}: PageSeoInput): Metadata {
  const url = absoluteUrl(path);
  const fullTitle = path === "/" ? `${SITE_NAME} — ${title}` : `${title} | ${SITE_NAME}`;

  return {
    title: path === "/" ? { absolute: fullTitle } : title,
    description,
    keywords: keywords ?? [
      "Instagram Auto DM",
      "Comment to DM Instagram",
      "Instagram DM automation",
      "Follow to DM Instagram",
      "ManyChat alternative",
      "Instagram Story reply automation",
      "Chat marketing for creators",
    ],
    alternates: {
      canonical: url,
    },
    robots: noIndex
      ? {
          index: false,
          follow: true,
          googleBot: { index: false, follow: true },
        }
      : INDEXABLE_ROBOTS,
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: "en_US",
      type: "website",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ["/opengraph-image"],
    },
  };
}

export interface FaqEntry {
  q: string;
  a: string;
}

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

const WIKIDATA_ENTITIES = [
  {
    "@type": "DefinedTerm",
    name: "Instagram",
    description:
      "Photo and video social network owned by Meta Platforms used by creators and brands to build audiences and drive DM conversations.",
    sameAs: [
      "https://en.wikipedia.org/wiki/Instagram",
      "https://www.wikidata.org/wiki/Q209330",
    ],
  },
  {
    "@type": "DefinedTerm",
    name: "Content creator",
    description:
      "Creators, educators, and influencers publishing Reels, Stories, and Live broadcasts to grow and monetize audiences.",
    sameAs: [
      "https://en.wikipedia.org/wiki/Content_creation",
      "https://www.wikidata.org/wiki/Q109459317",
    ],
  },
  {
    "@type": "DefinedTerm",
    name: "Social media marketing",
    description:
      "Automated two-way conversational marketing across Instagram comments, Story replies, and Direct Messages.",
    sameAs: [
      "https://en.wikipedia.org/wiki/Social_media_marketing",
      "https://www.wikidata.org/wiki/Q267114",
    ],
  },
  {
    "@type": "DefinedTerm",
    name: "Influencer marketing",
    description:
      "Creator-driven social campaigns converting organic Reel engagement and comments into clicks and customers.",
    sameAs: [
      "https://en.wikipedia.org/wiki/Influencer_marketing",
      "https://www.wikidata.org/wiki/Q6030243",
    ],
  },
];

export function buildOrganizationNode() {
  const base = getBaseUrl();
  return {
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: SITE_NAME,
    url: base,
    email: CONTACT_EMAIL,
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: CONTACT_EMAIL,
        url: `${base}/contact`,
        availableLanguage: ["English"],
      },
    ],
    sameAs: [
      "https://dm.cylrc.in",
      "https://github.com/Flynn-1/insta-auto-dm",
    ],
    logo: {
      "@type": "ImageObject",
      "@id": `${base}/#logo`,
      url: `${base}/logo.png`,
      width: 512,
      height: 512,
    },
    knowsAbout: WIKIDATA_ENTITIES,
  };
}

export function buildWebSiteNode() {
  const base = getBaseUrl();
  return {
    "@type": "WebSite",
    "@id": `${base}/#website`,
    url: `${base}/`,
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    publisher: { "@id": `${base}/#organization` },
    inLanguage: "en-US",
  };
}

export function buildSoftwareAppNode() {
  const base = getBaseUrl();
  return {
    "@type": "SoftwareApplication",
    "@id": `${base}/#software`,
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: base,
    description: DEFAULT_DESCRIPTION,
    publisher: { "@id": `${base}/#organization` },
    featureList: [
      "Instagram Comment-to-DM Automation",
      "Follow to DM Follower Check",
      "Story Reply & Instagram Live Keyword Triggers",
      "Product Carousels & Link Click Tracking",
      "Automatic 23-Hour Follow-Up Reminders",
      "Audience Contacts & Lead Export",
    ],
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "USD",
        description: "Get started free with 1 Instagram account and 29 DM templates.",
      },
      {
        "@type": "Offer",
        name: "Pro",
        price: "9",
        priceCurrency: "USD",
        description:
          "Flat-rate monthly plan for up to 3 Instagram accounts with unlimited contacts, Follow to DM, and 23h reminders.",
      },
      {
        "@type": "Offer",
        name: "Agency",
        price: "24",
        priceCurrency: "USD",
        description:
          "Multi-client plan for up to 15 Instagram accounts, folders, shared templates, and CSV reporting.",
      },
    ],
  };
}

export function buildWebPageNode({
  path,
  name,
  description,
  hasFaq = false,
  type = "WebPage",
}: {
  path: string;
  name: string;
  description: string;
  hasFaq?: boolean;
  type?: "WebPage" | "CollectionPage";
}) {
  const base = getBaseUrl();
  const url = absoluteUrl(path);
  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en-US",
    isPartOf: { "@id": `${base}/#website` },
    about: { "@id": `${base}/#organization` },
    ...(hasFaq ? { mainEntity: { "@id": `${url}#faq` } } : {}),
  };
}

export function buildFaqNode(path: string, faqs: FaqEntry[]) {
  const url = absoluteUrl(path);
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    isPartOf: { "@id": `${url}#webpage` },
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };
}

export function buildBreadcrumbNode(path: string, items: BreadcrumbEntry[]) {
  const url = absoluteUrl(path);
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function serializeJsonLd(nodes: Record<string, unknown>[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  }).replace(/</g, "\\u003c");
}
