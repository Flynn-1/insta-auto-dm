const IG_GRAPH_BASE = "https://graph.instagram.com/v22.0";

export interface IgProfile {
  id: string;
  user_id?: string;
  username: string;
  name?: string;
  profile_picture_url?: string;
}

export interface IgMediaItem {
  id: string;
  caption?: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_product_type?: "REELS" | "FEED" | "STORY" | "LIVE" | "AD" | string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
}

export function getInstagramOAuthUrl(state?: string): string {
  const appId = process.env.INSTAGRAM_APP_ID;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  if (!appId) {
    throw new Error("INSTAGRAM_APP_ID is not configured in .env");
  }

  const redirectUri = `${appUrl}/api/auth/instagram/callback`;
  const scopes = [
    "instagram_business_basic",
    "instagram_business_manage_messages",
    "instagram_business_manage_comments",
  ].join(",");

  const params = new URLSearchParams({
    enable_fb_login: "0",
    force_authentication: "1",
    client_id: appId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: scopes,
  });

  if (state) {
    params.set("state", state);
  }

  return `https://www.instagram.com/oauth/authorize?${params.toString()}`;
}

export async function exchangeCodeForLongLivedToken(code: string): Promise<{
  accessToken: string;
  expiresIn: number;
  igUserId: string;
}> {
  const appId = process.env.INSTAGRAM_APP_ID;
  const appSecret = process.env.INSTAGRAM_APP_SECRET;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

  if (!appId || !appSecret) {
    throw new Error("INSTAGRAM_APP_ID or INSTAGRAM_APP_SECRET is missing");
  }

  // Step 1: Exchange auth code for short-lived token
  const form = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: "authorization_code",
    redirect_uri: `${appUrl}/api/auth/instagram/callback`,
    code,
  });

  const shortRes = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  const shortData = await shortRes.json();
  if (!shortRes.ok || !shortData.access_token) {
    throw new Error(
      `Short-lived token exchange failed: ${JSON.stringify(shortData)}`
    );
  }

  // Step 2: Exchange short-lived token for 60-day long-lived token
  const longParams = new URLSearchParams({
    grant_type: "ig_exchange_token",
    client_secret: appSecret,
    access_token: shortData.access_token,
  });

  const longRes = await fetch(
    `https://graph.instagram.com/access_token?${longParams.toString()}`
  );
  const longData = await longRes.json();

  if (!longRes.ok || !longData.access_token) {
    // Fall back to short-lived token if long-lived exchange fails
    return {
      accessToken: shortData.access_token,
      expiresIn: 3600,
      igUserId: String(shortData.user_id || ""),
    };
  }

  return {
    accessToken: longData.access_token,
    expiresIn: Number(longData.expires_in || 5184000),
    igUserId: String(shortData.user_id || ""),
  };
}

export async function refreshLongLivedToken(currentToken: string): Promise<{
  accessToken: string;
  expiresIn: number;
}> {
  const params = new URLSearchParams({
    grant_type: "ig_refresh_token",
    access_token: currentToken,
  });
  const res = await fetch(
    `https://graph.instagram.com/refresh_access_token?${params.toString()}`
  );
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Token refresh failed: ${JSON.stringify(data)}`);
  }
  return {
    accessToken: data.access_token,
    expiresIn: Number(data.expires_in || 5184000),
  };
}

export async function fetchInstagramProfile(
  accessToken: string
): Promise<IgProfile> {
  const params = new URLSearchParams({
    fields: "user_id,username,name,profile_picture_url",
    access_token: accessToken,
  });
  const res = await fetch(`${IG_GRAPH_BASE}/me?${params.toString()}`);
  const data = await res.json();
  if (!res.ok || !data.username) {
    throw new Error(`Failed to fetch IG profile: ${JSON.stringify(data)}`);
  }
  return {
    id: String(data.user_id || data.id),
    user_id: data.user_id ? String(data.user_id) : undefined,
    username: data.username,
    name: data.name,
    profile_picture_url: data.profile_picture_url,
  };
}

export async function fetchInstagramMedia(
  accessToken: string,
  limit = 24
): Promise<IgMediaItem[]> {
  const params = new URLSearchParams({
    fields:
      "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp",
    limit: String(limit),
    access_token: accessToken,
  });

  const [mediaRes, storiesRes] = await Promise.all([
    fetch(`${IG_GRAPH_BASE}/me/media?${params.toString()}`),
    fetch(
      `${IG_GRAPH_BASE}/me/stories?${new URLSearchParams({
        fields: "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp",
        access_token: accessToken,
      }).toString()}`
    ).catch(() => null),
  ]);

  const data = await mediaRes.json();
  if (!mediaRes.ok) {
    throw new Error(`Failed to fetch IG media: ${JSON.stringify(data)}`);
  }

  const feedItems = (data.data || []) as IgMediaItem[];

  let storyItems: IgMediaItem[] = [];
  if (storiesRes?.ok) {
    const storiesData = await storiesRes.json().catch(() => ({}));
    storyItems = ((storiesData.data || []) as IgMediaItem[]).map((item) => ({
      ...item,
      media_product_type: "STORY",
      caption: item.caption || "Active Instagram Story (24h)",
    }));
  }

  return [...feedItems, ...storyItems];
}

export async function sendInstagramDm(opts: {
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

  const res = await fetch(`${IG_GRAPH_BASE}/me/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      recipient,
      message: messagePayload,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Instagram DM send failed: ${JSON.stringify(data)}`);
  }
  return data;
}

export async function replyToInstagramComment(opts: {
  accessToken: string;
  commentId: string;
  message: string;
}): Promise<unknown> {
  const params = new URLSearchParams({
    message: opts.message,
    access_token: opts.accessToken,
  });
  const res = await fetch(
    `${IG_GRAPH_BASE}/${opts.commentId}/replies?${params.toString()}`,
    { method: "POST" }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Public comment reply failed: ${JSON.stringify(data)}`);
  }
  return data;
}

export async function hideInstagramComment(opts: {
  accessToken: string;
  commentId: string;
  hide?: boolean;
}): Promise<unknown> {
  const params = new URLSearchParams({
    hide: String(opts.hide ?? true),
    access_token: opts.accessToken,
  });
  const res = await fetch(
    `${IG_GRAPH_BASE}/${opts.commentId}?${params.toString()}`,
    { method: "POST" }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Comment moderation failed: ${JSON.stringify(data)}`);
  }
  return data;
}

export async function sendInstagramPostbackButton(opts: {
  accessToken: string;
  recipientId?: string;
  commentId?: string;
  message: string;
  buttonTitle: string;
  payload: string;
}): Promise<unknown> {
  const recipient = opts.commentId
    ? { comment_id: opts.commentId }
    : { id: opts.recipientId };

  const res = await fetch(`${IG_GRAPH_BASE}/me/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      recipient,
      message: {
        attachment: {
          type: "template",
          payload: {
            template_type: "button",
            text: opts.message.slice(0, 640),
            buttons: [
              {
                type: "postback",
                title: opts.buttonTitle.slice(0, 20),
                payload: opts.payload,
              },
            ],
          },
        },
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Instagram postback button send failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function sendInstagramQuickReplies(opts: {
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

  const res = await fetch(`${IG_GRAPH_BASE}/me/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      recipient: { id: opts.recipientId },
      message: messagePayload,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Instagram quick replies send failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function sendInstagramCarousel(opts: {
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

  const res = await fetch(`${IG_GRAPH_BASE}/me/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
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
    throw new Error(`Instagram carousel send failed: ${JSON.stringify(data)}`);
  }
  return data;
}

/**
 * Checks whether an Instagram user (IGSID) follows the business account.
 * Returns null if Meta does not return the field so callers can fail open safely.
 */
export async function checkInstagramUserFollows(opts: {
  accessToken: string;
  userId: string;
}): Promise<boolean | null> {
  const url = new URL(`${IG_GRAPH_BASE}/${opts.userId}`);
  url.searchParams.set("fields", "is_user_follow_business");

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Authorization: `Bearer ${opts.accessToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.is_user_follow_business === "boolean"
      ? data.is_user_follow_business
      : null;
  } catch {
    return null;
  }
}
