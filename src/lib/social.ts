import {
  checkInstagramUserFollows,
  fetchInstagramMedia,
  hideInstagramComment,
  replyToInstagramComment,
  sendInstagramCarousel,
  sendInstagramDm,
  sendInstagramPostbackButton,
  sendInstagramQuickReplies,
  type IgMediaItem,
} from "./instagram";
import {
  fetchFacebookMedia,
  hideFacebookComment,
  replyToFacebookComment,
  sendFacebookCarousel,
  sendFacebookDm,
  sendFacebookPostbackButton,
  sendFacebookQuickReplies,
} from "./facebook";

export type SocialPlatform = "INSTAGRAM" | "FACEBOOK";

export interface SocialAccountLike {
  igUserId: string;
  platform?: string | null;
}

export function getAccountPlatform(account: SocialAccountLike): SocialPlatform {
  return account.platform === "FACEBOOK" ? "FACEBOOK" : "INSTAGRAM";
}

export function sendSocialDm(
  account: SocialAccountLike,
  opts: {
    accessToken: string;
    recipientId?: string;
    commentId?: string;
    message: string;
    buttonTitle?: string | null;
    buttonUrl?: string | null;
    button2Title?: string | null;
    button2Url?: string | null;
  }
): Promise<unknown> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return sendFacebookDm({ pageId: account.igUserId, ...opts });
  }
  return sendInstagramDm(opts);
}

export function sendSocialPostbackButton(
  account: SocialAccountLike,
  opts: {
    accessToken: string;
    recipientId?: string;
    commentId?: string;
    message: string;
    buttonTitle: string;
    payload: string;
  }
): Promise<unknown> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return sendFacebookPostbackButton({ pageId: account.igUserId, ...opts });
  }
  return sendInstagramPostbackButton(opts);
}

export function sendSocialQuickReplies(
  account: SocialAccountLike,
  opts: {
    accessToken: string;
    recipientId: string;
    message: string;
    quickReplies: Array<{ title: string; payload: string }>;
  }
): Promise<unknown> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return sendFacebookQuickReplies({ pageId: account.igUserId, ...opts });
  }
  return sendInstagramQuickReplies(opts);
}

export function sendSocialCarousel(
  account: SocialAccountLike,
  opts: {
    accessToken: string;
    recipientId: string;
    elements: Array<{
      title: string;
      subtitle?: string;
      imageUrl?: string;
      buttons?: Array<{ title: string; url: string }>;
    }>;
  }
): Promise<unknown> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return sendFacebookCarousel({ pageId: account.igUserId, ...opts });
  }
  return sendInstagramCarousel(opts);
}

export function replyToSocialComment(
  account: SocialAccountLike,
  opts: {
    accessToken: string;
    commentId: string;
    message: string;
  }
): Promise<unknown> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return replyToFacebookComment(opts);
  }
  return replyToInstagramComment(opts);
}

export function hideSocialComment(
  account: SocialAccountLike,
  opts: {
    accessToken: string;
    commentId: string;
    hide?: boolean;
  }
): Promise<unknown> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return hideFacebookComment(opts);
  }
  return hideInstagramComment(opts);
}

export function fetchSocialMedia(
  account: SocialAccountLike,
  accessToken: string,
  limit?: number
): Promise<IgMediaItem[]> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return fetchFacebookMedia(account.igUserId, accessToken, limit);
  }
  return fetchInstagramMedia(accessToken, limit);
}

export async function checkSocialUserFollows(
  account: SocialAccountLike,
  opts: {
    accessToken: string;
    userId: string;
  }
): Promise<boolean | null> {
  if (getAccountPlatform(account) === "FACEBOOK") {
    return null;
  }
  return checkInstagramUserFollows(opts);
}
