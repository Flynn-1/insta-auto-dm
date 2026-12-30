import type { CarouselCardItem } from "@/components/workspace/types";
import { AUTOMATION_TEMPLATES } from "@/lib/templates";

export interface ScenarioPreviewItem {
  id: string;
  tabLabel: string;
  title: string;
  description: string;
  businessValue?: string;
  mode: "quick" | "flow";
  triggerBucket: string;
  keywords: string;
  requireFollow: boolean;
  followPromptMessage?: string;
  followButtonLabel?: string;
  followUpEnabled?: boolean;
  followUpDelayHours?: number;
  dmMessage: string;
  buttonTitle: string;
  publicReplyEnabled: boolean;
  publicReplyFirst?: string;
  carouselCards?: CarouselCardItem[];
}

const FEATURED_SPECS = [
  { id: "comment-link", tabLabel: "Auto-DM Links" },
  { id: "follow-gate", tabLabel: "Follow to DM" },
  { id: "story-coupons", tabLabel: "Story Coupons" },
  { id: "affiliate-cards", tabLabel: "Product Cards" },
  { id: "run-giveaway", tabLabel: "Run Giveaways" },
] as const;

export function getFeaturedScenarios(): ScenarioPreviewItem[] {
  return FEATURED_SPECS.map((spec) => {
    const tpl =
      AUTOMATION_TEMPLATES.find((t) => t.id === spec.id) ||
      AUTOMATION_TEMPLATES[0];
    return {
      id: tpl.id,
      tabLabel: spec.tabLabel,
      title: tpl.title,
      description: tpl.description,
      businessValue: tpl.businessValue,
      mode: tpl.mode,
      triggerBucket: tpl.triggerBucket,
      keywords: tpl.keywords,
      requireFollow: tpl.requireFollow,
      followPromptMessage: tpl.followPromptMessage,
      followButtonLabel: tpl.followButtonLabel,
      followUpEnabled: tpl.followUpEnabled,
      followUpDelayHours: tpl.followUpDelayHours,
      dmMessage: tpl.dmMessage,
      buttonTitle: tpl.buttonTitle,
      publicReplyEnabled: tpl.publicReplyEnabled,
      publicReplyFirst: tpl.publicReplies?.[0],
      carouselCards: tpl.carouselCards?.slice(0, 2),
    };
  });
}
