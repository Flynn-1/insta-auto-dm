import type { IgMediaItem, SocialCommentItem } from "./instagram";

const FB_GRAPH_BASE = "https://graph.facebook.com/v22.0";

export interface FbPageCandidate {
  pageId: string;
  name: string;
  username: string;
  pictureUrl?: string;
  accessToken: string;
}

export interface FbPageProfile {
  id: string;
  name: string;
  username: string;
  pictureUrl?: string;
}

function getFacebookAppConfig(): {
  appId: string;
  appSecret: string;
  appUrl: string;
} {
  const appId = (
    process.env.FB_K1 ||
    process.env.FACEBOOK_APP_ID ||
    process.env.IG_K1 ||
    process.env.INSTAGRAM_APP_ID ||
    ""
  ).trim();
  const appSecret = (
    process.env.FB_S1 ||
    process.env.FACEBOOK_APP_SECRET ||
    process.env.IG_S1 ||
    process.env.INSTAGRAM_APP_SECRET ||
    ""
  ).trim();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  return { appId, appSecret, appUrl };
}

export function getFacebookOAuthUrl(state: string): string {
  const { appId, appUrl } = getFacebookAppConfig();
  if (!appId) {
    console.error("OAuth config error: FB_K1 (or IG_K1) is not configured");
    throw new Error("Facebook Page connection is temporarily unavailable. Please try again later.");
  }

  const redirectUri = `${appUrl}/api/auth/facebook/callback`;
  const scopes = [
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_engagement",
    "pages_messaging",
  ].join(",");

  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: scopes,
    state,
  });

  return `https://www.facebook.com/v22.0/dialog/oauth?${params.toString()}`;
}

export async function exchangeFacebookCodeForPages(
  code: string
): Promise<FbPageCandidate[]> {
  const { appId, appSecret, appUrl } = getFacebookAppConfig();
  if (!appId || !appSecret) {
    console.error("OAuth config error: FB_K1 / FB_S1 is missing");
    throw new Error("Facebook Page connection is temporarily unavailable. Please try again later.");
  }

  const redirectUri = `${appUrl}/api/auth/facebook/callback`;

  const shortParams = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    redirect_uri: redirectUri,
    code,
  });
  const shortRes = await fetch(
    `${FB_GRAPH_BASE}/oauth/access_token?${shortParams.toString()}`
  );
  const shortData = await shortRes.json();
  if (!shortRes.ok || !shortData.access_token) {
    throw new Error(
      `Facebook code exchange failed: ${JSON.stringify(shortData)}`
    );
  }

  const longParams = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: appId,
    client_secret: appSecret,
    fb_exchange_token: shortData.access_token,
  });
  const longRes = await fetch(
    `${FB_GRAPH_BASE}/oauth/access_token?${longParams.toString()}`
  );
  const longData = await longRes.json().catch(() => ({}));
  const userAccessToken: string =
    longRes.ok && longData.access_token
      ? longData.access_token
      : shortData.access_token;

  const pagesParams = new URLSearchParams({
    fields: "id,name,username,picture{url},access_token",
    limit: "100",
    access_token: userAccessToken,
  });
  const pagesRes = await fetch(
    `${FB_GRAPH_BASE}/me/accounts?${pagesParams.toString()}`
  );
  const pagesData = await pagesRes.json();
  if (!pagesRes.ok) {
    throw new Error(
      `Failed to fetch Facebook Pages: ${JSON.stringify(pagesData)}`
    );
  }

  const rawPages = Array.isArray(pagesData.data) ? pagesData.data : [];
  const results: FbPageCandidate[] = [];
  for (const page of rawPages) {
    if (!page?.id || !page?.access_token) continue;
    const name = String(page.name || page.username || page.id);
    const username = String(page.username || page.name || page.id);
    results.push({
      pageId: String(page.id),
      name,
      username,
      pictureUrl: page.picture?.data?.url || undefined,
      accessToken: String(page.access_token),
    });
  }
  return results;
}

export async function subscribeFacebookPageWebhooks(
  pageId: string,
  accessToken: string
): Promise<unknown> {
  const params = new URLSearchParams({
    subscribed_fields: "feed,messages,messaging_postbacks",
    access_token: accessToken,
  });
  const res = await fetch(
    `${FB_GRAPH_BASE}/${pageId}/subscribed_apps?${params.toString()}`,
    { method: "POST" }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Failed to subscribe Facebook Page webhooks: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function verifyFacebookPageToken(
  pageId: string,
  accessToken: string
): Promise<FbPageProfile> {
  const params = new URLSearchParams({
    fields: "id,name,username,picture{url}",
    access_token: accessToken,
  });
  const res = await fetch(
    `${FB_GRAPH_BASE}/${pageId}?${params.toString()}`
  );
  const data = await res.json();
  if (!res.ok || !data.id) {
    throw new Error(
      `Failed to verify Facebook Page token: ${JSON.stringify(data)}`
    );
  }
  const name = String(data.name || data.username || pageId);
  return {
    id: String(data.id),
    name,
    username: String(data.username || name),
    pictureUrl: data.picture?.data?.url || undefined,
  };
}

export async function fetchFacebookMedia(
  pageId: string,
  accessToken: string,
  limit = 24
): Promise<IgMediaItem[]> {
  const reelsParams = new URLSearchParams({
    fields: "id,description,permalink_url,created_time,thumbnails{uri}",
    limit: String(limit),
    access_token: accessToken,
  });
  const postsParams = new URLSearchParams({
    fields: "id,message,story,full_picture,permalink_url,created_time",
    limit: String(limit),
    access_token: accessToken,
  });

  const [reelsRes, postsRes] = await Promise.all([
    fetch(`${FB_GRAPH_BASE}/${pageId}/video_reels?${reelsParams.toString()}`).catch(
      () => null
    ),
    fetch(`${FB_GRAPH_BASE}/${pageId}/posts?${postsParams.toString()}`),
  ]);

  const postsData = await postsRes.json();
  if (!postsRes.ok) {
    throw new Error(
      `Failed to fetch Facebook Page posts: ${JSON.stringify(postsData)}`
    );
  }

  const seenIds = new Set<string>();
  const reelItems: IgMediaItem[] = [];

  if (reelsRes?.ok) {
    const reelsData = await reelsRes.json().catch(() => ({}));
    const rawReels = Array.isArray(reelsData.data) ? reelsData.data : [];
    for (const item of rawReels) {
      if (!item?.id) continue;
      const id = String(item.id);
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      const rawPermalink =
        typeof item.permalink_url === "string" ? item.permalink_url : undefined;
      const permalink = rawPermalink
        ? rawPermalink.startsWith("http")
          ? rawPermalink
          : `https://www.facebook.com${rawPermalink}`
        : undefined;
      reelItems.push({
        id,
        caption: item.description || "Facebook Reel",
        media_type: "VIDEO",
        media_product_type: "REELS",
        thumbnail_url: item.thumbnails?.data?.[0]?.uri || undefined,
        permalink,
        timestamp: item.created_time || undefined,
      });
    }
  }

  const postItems: IgMediaItem[] = [];
  const rawPosts = Array.isArray(postsData.data) ? postsData.data : [];
  for (const item of rawPosts) {
    if (!item?.id) continue;
    const id = String(item.id);
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    postItems.push({
      id,
      caption: item.message || item.story || "Facebook Post",
      media_type: "IMAGE",
      media_product_type: "FEED",
      media_url: item.full_picture || undefined,
      thumbnail_url: item.full_picture || undefined,
      permalink: item.permalink_url || undefined,
      timestamp: item.created_time || undefined,
    });
  }

  return [...reelItems, ...postItems];
}

export async function sendFacebookDm(opts: {
  pageId: string;
  accessToken: string;
  recipientId?: string;
  commentId?: string;
  message: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  button2Title?: string | null;
  button2Url?: string | null;
}): Promise<unknown> {
  const recipient = opts.commentId
    ? { comment_id: opts.commentId }
    : { id: opts.recipientId };

  const buttons: Array<{ type: "web_url"; url: string; title: string }> = [];
  if (opts.buttonTitle && opts.buttonUrl) {
    buttons.push({
      type: "web_url",
      url: opts.buttonUrl,
      title: opts.buttonTitle.slice(0, 20),
    });
  }
  if (opts.button2Title && opts.button2Url) {
    buttons.push({
      type: "web_url",
      url: opts.button2Url,
      title: opts.button2Title.slice(0, 20),
    });
  }

  const messagePayload =
    buttons.length > 0
      ? {
          attachment: {
            type: "template",
            payload: {
              template_type: "button",
              text: opts.message.slice(0, 640),
              buttons,
            },
          },
        }
      : { text: opts.message };

  const res = await fetch(`${FB_GRAPH_BASE}/${opts.pageId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      messaging_type: "RESPONSE",
      recipient,
      message: messagePayload,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Facebook DM send failed: ${JSON.stringify(data)}`);
  }
  return data;
}

export async function sendFacebookPostbackButton(opts: {
  pageId: string;
  accessToken: string;
  recipientId?: string;
  commentId?: string;
  message: string;
  buttonTitle: string;
  payload: string;
  profileButton?: { title: string; url: string } | null;
}): Promise<unknown> {
  const recipient = opts.commentId
    ? { comment_id: opts.commentId }
    : { id: opts.recipientId };

  const buttons: Array<
    | { type: "web_url"; url: string; title: string }
    | { type: "postback"; title: string; payload: string }
  > = [];

  if (opts.profileButton?.url) {
    buttons.push({
      type: "web_url",
      url: opts.profileButton.url,
      title: opts.profileButton.title.slice(0, 20),
    });
  }
  buttons.push({
    type: "postback",
    title: opts.buttonTitle.slice(0, 20),
    payload: opts.payload,
  });

  const res = await fetch(`${FB_GRAPH_BASE}/${opts.pageId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      messaging_type: "RESPONSE",
      recipient,
      message: {
        attachment: {
          type: "template",
          payload: {
            template_type: "button",
            text: opts.message.slice(0, 640),
            buttons,
          },
        },
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Facebook postback button send failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function sendFacebookQuickReplies(opts: {
  pageId: string;
  accessToken: string;
  recipientId: string;
  message: string;
  quickReplies: Array<{ title: string; payload: string }>;
}): Promise<unknown> {
  const quickReplies = opts.quickReplies.slice(0, 13).map((qr) => ({
    content_type: "text" as const,
    title: qr.title.slice(0, 20),
    payload: qr.payload.slice(0, 1000),
  }));

  const messagePayload: Record<string, unknown> = {
    text: opts.message.slice(0, 1000),
  };
  if (quickReplies.length > 0) {
    messagePayload.quick_replies = quickReplies;
  }

  const res = await fetch(`${FB_GRAPH_BASE}/${opts.pageId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      messaging_type: "RESPONSE",
      recipient: { id: opts.recipientId },
      message: messagePayload,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Facebook quick replies send failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function sendFacebookCarousel(opts: {
  pageId: string;
  accessToken: string;
  recipientId: string;
  elements: Array<{
    title: string;
    subtitle?: string;
    imageUrl?: string;
    buttons?: Array<{ title: string; url: string }>;
  }>;
}): Promise<unknown> {
  const elements = opts.elements.slice(0, 10).map((el) => {
    const item: Record<string, unknown> = {
      title: el.title.slice(0, 80),
    };
    if (el.subtitle) {
      item.subtitle = el.subtitle.slice(0, 80);
    }
    if (el.imageUrl) {
      item.image_url = el.imageUrl;
    }
    const buttons = (el.buttons || []).slice(0, 3).map((btn) => ({
      type: "web_url" as const,
      title: btn.title.slice(0, 20),
      url: btn.url,
    }));
    if (buttons.length > 0) {
      item.buttons = buttons;
    }
    return item;
  });

  const res = await fetch(`${FB_GRAPH_BASE}/${opts.pageId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      messaging_type: "RESPONSE",
      recipient: { id: opts.recipientId },
      message: {
        attachment: {
          type: "template",
          payload: {
            template_type: "generic",
            elements,
          },
        },
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Facebook carousel send failed: ${JSON.stringify(data)}`);
  }
  return data;
}

export async function replyToFacebookComment(opts: {
  accessToken: string;
  commentId: string;
  message: string;
}): Promise<unknown> {
  const params = new URLSearchParams({
    message: opts.message,
    access_token: opts.accessToken,
  });
  const res = await fetch(
    `${FB_GRAPH_BASE}/${opts.commentId}/comments?${params.toString()}`,
    { method: "POST" }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Facebook comment reply failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function hideFacebookComment(opts: {
  accessToken: string;
  commentId: string;
  hide?: boolean;
}): Promise<unknown> {
  const params = new URLSearchParams({
    is_hidden: String(opts.hide ?? true),
    access_token: opts.accessToken,
  });
  const res = await fetch(
    `${FB_GRAPH_BASE}/${opts.commentId}?${params.toString()}`,
    { method: "POST" }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Facebook comment moderation failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function sendFacebookMediaAttachment(opts: {
  pageId: string;
  accessToken: string;
  recipientId: string;
  mediaType: "audio" | "image" | "video";
  url: string;
}): Promise<unknown> {
  const res = await fetch(`${FB_GRAPH_BASE}/${opts.pageId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      messaging_type: "RESPONSE",
      recipient: { id: opts.recipientId },
      message: {
        attachment: {
          type: opts.mediaType,
          payload: {
            url: opts.url,
            is_reusable: true,
          },
        },
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Facebook ${opts.mediaType} attachment send failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function fetchFacebookMediaComments(opts: {
  accessToken: string;
  mediaId: string;
  limit?: number;
}): Promise<SocialCommentItem[]> {
  const maxItems = Math.max(1, Math.min(200, Math.round(opts.limit ?? 100)));
  const pageLimit = Math.min(50, maxItems);
  const results: SocialCommentItem[] = [];

  const params = new URLSearchParams({
    fields: "id,message,from,created_time",
    limit: String(pageLimit),
    access_token: opts.accessToken,
  });
  let nextUrl: string | null =
    `${FB_GRAPH_BASE}/${encodeURIComponent(opts.mediaId)}/comments?${params.toString()}`;

  while (nextUrl && results.length < maxItems) {
    const parsedUrl: URL = new URL(nextUrl);
    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "graph.facebook.com"
    ) {
      break;
    }

    const res: Response = await fetch(nextUrl, { method: "GET" });
    const data = (await res.json().catch(() => ({}))) as {
      data?: Array<{
        id?: string;
        message?: string;
        from?: { id?: string; name?: string };
        created_time?: string;
      }>;
      paging?: { next?: string };
    };
    if (!res.ok) {
      throw new Error(
        `Failed to fetch Facebook media comments: ${JSON.stringify(data)}`
      );
    }

    const rows = Array.isArray(data.data) ? data.data : [];
    for (const item of rows) {
      if (!item?.id) continue;
      results.push({
        id: String(item.id),
        text: typeof item.message === "string" ? item.message : "",
        username: String(item.from?.name || item.from?.id || ""),
        fromId: String(item.from?.id || ""),
        timestamp: typeof item.created_time === "string" ? item.created_time : "",
      });
      if (results.length >= maxItems) break;
    }

    nextUrl =
      typeof data.paging?.next === "string" && rows.length > 0
        ? data.paging.next
        : null;
  }

  return results;
}
