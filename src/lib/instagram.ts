const IG_GRAPH_BASE = "https://graph.instagram.com/v22.0";
const FB_GRAPH_BASE = "https://graph.facebook.com/v22.0";

function getGraphBaseForToken(accessToken: string): string {
  return accessToken.startsWith("EAA") ? FB_GRAPH_BASE : IG_GRAPH_BASE;
}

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

export interface SocialCommentItem {
  id: string;
  text: string;
  username: string;
  fromId: string;
  timestamp: string;
}

function getOAuthCallbackBaseUrl(): string {
  const raw =
    process.env.META_REDIRECT_BASE_URL ||
    (process.env.MARKETING_HOST ? `https://${process.env.MARKETING_HOST}` : "") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  return raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "");
}

function getInstagramConfigId(): string {
  // Use Meta Unified Login whenever IG_CONFIG_ID is configured (Cylrc Studio uses Unified Login).
  if ((process.env.IG_LOGIN_MODE || "").trim().toLowerCase() === "direct") {
    return "";
  }
  return (process.env.IG_CONFIG_ID || "").trim().replace(/^["']|["']$/g, "");
}

export function getInstagramOAuthUrl(state?: string): string {
  const appId = (process.env.IG_K1 || process.env.INSTAGRAM_APP_ID || "")
    .trim()
    .replace(/^["']|["']$/g, "");
  if (!appId) {
    console.error("OAuth config error: IG_K1 is not configured");
    throw new Error("Instagram connection is temporarily unavailable. Please try again later.");
  }

  const redirectUri = `${getOAuthCallbackBaseUrl()}/api/auth/instagram/callback`;
  const configId = getInstagramConfigId();

  // Meta Unified Login (Instagram API compatible) when IG_CONFIG_ID is set.
  if (configId) {
    const params = new URLSearchParams({
      client_id: appId,
      config_id: configId,
      display: "page",
      override_default_response_type: "true",
      redirect_uri: redirectUri,
      response_type: "code",
    });
    if (state) {
      params.set("state", state);
    }
    return `https://www.facebook.com/dialog/oauth?${params.toString()}`;
  }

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
  const appId = (process.env.IG_K1 || process.env.INSTAGRAM_APP_ID || "")
    .trim()
    .replace(/^["']|["']$/g, "");
  const appSecret = (process.env.IG_S1 || process.env.INSTAGRAM_APP_SECRET || "")
    .trim()
    .replace(/^["']|["']$/g, "");
  const redirectUri = `${getOAuthCallbackBaseUrl()}/api/auth/instagram/callback`;

  if (!appId || !appSecret) {
    console.error("OAuth config error: IG_K1 or IG_S1 is missing");
    throw new Error("Instagram connection is temporarily unavailable. Please try again later.");
  }

  // Meta Unified Login exchange via Facebook Graph OAuth.
  if (getInstagramConfigId()) {
    const shortParams = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    });
    const shortRes = await fetch(
      `https://graph.facebook.com/v22.0/oauth/access_token?${shortParams.toString()}`
    );
    const shortData = await shortRes.json();
    if (!shortRes.ok || !shortData.access_token) {
      throw new Error(
        `Unified login token exchange failed: ${JSON.stringify(shortData)}`
      );
    }

    const longParams = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: shortData.access_token,
    });
    const longRes = await fetch(
      `https://graph.facebook.com/v22.0/oauth/access_token?${longParams.toString()}`
    );
    const longData = await longRes.json();
    const userToken =
      longRes.ok && longData.access_token
        ? longData.access_token
        : shortData.access_token;
    const expiresIn = Number(
      longRes.ok && longData.expires_in ? longData.expires_in : 5184000
    );

    const accountsRes = await fetch(
      `https://graph.facebook.com/v22.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,name,profile_picture_url}&access_token=${encodeURIComponent(userToken)}`
    );
    const accountsData = await accountsRes.json();
    const pageWithIg = Array.isArray(accountsData?.data)
      ? accountsData.data.find(
          (p: { instagram_business_account?: { id?: string } }) =>
            Boolean(p?.instagram_business_account?.id)
        )
      : null;

    if (pageWithIg?.instagram_business_account?.id) {
      return {
        accessToken: pageWithIg.access_token || userToken,
        expiresIn,
        igUserId: String(pageWithIg.instagram_business_account.id),
      };
    }

    // Fallback 2: Unified Login Instagram-direct token (no Facebook Page required).
    try {
      const igMeRes = await fetch(
        `${IG_GRAPH_BASE}/me?fields=id,user_id,username&access_token=${encodeURIComponent(userToken)}`
      );
      if (igMeRes.ok) {
        const igMe = (await igMeRes.json()) as { id?: string; user_id?: string };
        const directId = igMe.user_id || igMe.id;
        if (directId) {
          return { accessToken: userToken, expiresIn, igUserId: String(directId) };
        }
      }
    } catch {
      // Continue to debug_token fallback below.
    }

    // Fallback 3: Extract granted Instagram target_id from Meta debug_token granular_scopes.
    let debugScopesSummary = "none";
    try {
      const dbgRes = await fetch(
        `https://graph.facebook.com/v22.0/debug_token?input_token=${encodeURIComponent(userToken)}&access_token=${encodeURIComponent(`${appId}|${appSecret}`)}`
      );
      if (dbgRes.ok) {
        const dbgData = (await dbgRes.json()) as {
          data?: {
            granular_scopes?: Array<{ scope?: string; target_ids?: string[] }>;
          };
        };
        const scopes = Array.isArray(dbgData?.data?.granular_scopes)
          ? dbgData.data.granular_scopes
          : [];
        debugScopesSummary = scopes.map((s) => `${s.scope}:${s.target_ids?.length ?? 0}`).join(",");
        const igScope = scopes.find(
          (s) =>
            typeof s.scope === "string" &&
            s.scope.startsWith("instagram_") &&
            Array.isArray(s.target_ids) &&
            s.target_ids.length > 0
        );
        if (igScope?.target_ids?.[0]) {
          return {
            accessToken: userToken,
            expiresIn,
            igUserId: String(igScope.target_ids[0]),
          };
        }
      }
    } catch {
      // Logged below without exposing tokens.
    }

    console.error(
      `[ig-oauth] Unified login could not resolve IG account (pages=${Array.isArray(accountsData?.data) ? accountsData.data.length : -1}, scopes=${debugScopesSummary})`
    );
    throw new Error(
      "No Instagram Business/Creator account was granted in the Meta login popup. Make sure you check your Instagram account during login."
    );
  }

  // Step 1: Exchange auth code for short-lived token (classic Instagram Login)
  const form = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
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
  accessToken: string,
  igUserId?: string
): Promise<IgProfile> {
  // Unified Login / Facebook tokens start with "EAA" and must query graph.facebook.com.
  const useFbGraph = accessToken.startsWith("EAA") && Boolean(igUserId);
  const endpoint = useFbGraph
    ? `https://graph.facebook.com/v22.0/${encodeURIComponent(igUserId!)}`
    : `${IG_GRAPH_BASE}/me`;
  const params = new URLSearchParams({
    fields: useFbGraph
      ? "id,username,name,profile_picture_url"
      : "user_id,username,name,profile_picture_url",
    access_token: accessToken,
  });
  const res = await fetch(`${endpoint}?${params.toString()}`);
  const data = await res.json();
  if (!res.ok || !data.username) {
    throw new Error(`Failed to fetch IG profile: ${JSON.stringify(data)}`);
  }
  return {
    id: String(data.user_id || data.id || igUserId),
    user_id: data.user_id ? String(data.user_id) : igUserId,
    username: data.username,
    name: data.name,
    profile_picture_url: data.profile_picture_url,
  };
}

export async function fetchInstagramMedia(
  accessToken: string,
  limit = 24,
  igUserId?: string
): Promise<IgMediaItem[]> {
  const useFbGraph = accessToken.startsWith("EAA") && Boolean(igUserId);
  const base = useFbGraph
    ? `${FB_GRAPH_BASE}/${encodeURIComponent(igUserId!)}`
    : `${IG_GRAPH_BASE}/me`;

  const params = new URLSearchParams({
    fields:
      "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp",
    limit: String(limit),
    access_token: accessToken,
  });

  const [mediaRes, storiesRes] = await Promise.all([
    fetch(`${base}/media?${params.toString()}`),
    fetch(
      `${base}/stories?${new URLSearchParams({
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

  const res = await fetch(`${getGraphBaseForToken(opts.accessToken)}/me/messages`, {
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
    `${getGraphBaseForToken(opts.accessToken)}/${opts.commentId}/replies?${params.toString()}`,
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
    `${getGraphBaseForToken(opts.accessToken)}/${opts.commentId}?${params.toString()}`,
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

  const res = await fetch(`${getGraphBaseForToken(opts.accessToken)}/me/messages`, {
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
            buttons,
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

  const res = await fetch(`${getGraphBaseForToken(opts.accessToken)}/me/messages`, {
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

  const res = await fetch(`${getGraphBaseForToken(opts.accessToken)}/me/messages`, {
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
  const url = new URL(`${getGraphBaseForToken(opts.accessToken)}/${opts.userId}`);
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

export async function sendInstagramMediaAttachment(opts: {
  accessToken: string;
  recipientId: string;
  mediaType: "audio" | "image" | "video";
  url: string;
}): Promise<unknown> {
  const res = await fetch(`${getGraphBaseForToken(opts.accessToken)}/me/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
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
      `Instagram ${opts.mediaType} attachment send failed: ${JSON.stringify(data)}`
    );
  }
  return data;
}

export async function syncInstagramIceBreakers(opts: {
  accessToken: string;
  starters: Array<{ question: string; payload: string }>;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${IG_GRAPH_BASE}/me/messenger_profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${opts.accessToken}`,
      },
      body: JSON.stringify({
        platform: "instagram",
        ice_breakers: opts.starters.slice(0, 4).map((s) => ({
          question: s.question.slice(0, 80),
          payload: s.payload.slice(0, 1000),
        })),
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: JSON.stringify(data) };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function syncInstagramPersistentMenu(opts: {
  accessToken: string;
  items: Array<{
    title: string;
    type: "web_url" | "postback";
    url?: string;
    payload?: string;
  }>;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const callToActions = opts.items.slice(0, 5).map((item) =>
      item.type === "web_url"
        ? {
            type: "web_url",
            title: item.title.slice(0, 30),
            url: item.url || "https://instagram.com",
          }
        : {
            type: "postback",
            title: item.title.slice(0, 30),
            payload: (item.payload || item.title).slice(0, 1000),
          }
    );
    const res = await fetch(`${IG_GRAPH_BASE}/me/messenger_profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${opts.accessToken}`,
      },
      body: JSON.stringify({
        platform: "instagram",
        persistent_menu: [
          {
            locale: "default",
            composer_input_disabled: false,
            call_to_actions: callToActions,
          },
        ],
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: JSON.stringify(data) };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function fetchInstagramMediaComments(opts: {
  accessToken: string;
  mediaId: string;
  limit?: number;
}): Promise<SocialCommentItem[]> {
  const maxItems = Math.max(1, Math.min(200, Math.round(opts.limit ?? 100)));
  const pageLimit = Math.min(50, maxItems);
  const results: SocialCommentItem[] = [];

  const params = new URLSearchParams({
    fields: "id,text,username,from,timestamp",
    limit: String(pageLimit),
    access_token: opts.accessToken,
  });
  let nextUrl: string | null =
    `${getGraphBaseForToken(opts.accessToken)}/${encodeURIComponent(opts.mediaId)}/comments?${params.toString()}`;

  while (nextUrl && results.length < maxItems) {
    const parsedUrl: URL = new URL(nextUrl);
    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "graph.instagram.com"
    ) {
      break;
    }

    const res: Response = await fetch(nextUrl, { method: "GET" });
    const data = (await res.json().catch(() => ({}))) as {
      data?: Array<{
        id?: string;
        text?: string;
        username?: string;
        from?: { id?: string; username?: string };
        timestamp?: string;
      }>;
      paging?: { next?: string };
    };
    if (!res.ok) {
      throw new Error(
        `Failed to fetch IG media comments: ${JSON.stringify(data)}`
      );
    }

    const rows = Array.isArray(data.data) ? data.data : [];
    for (const item of rows) {
      if (!item?.id) continue;
      results.push({
        id: String(item.id),
        text: typeof item.text === "string" ? item.text : "",
        username: String(item.username || item.from?.username || ""),
        fromId: String(item.from?.id || ""),
        timestamp: typeof item.timestamp === "string" ? item.timestamp : "",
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

export interface IgUserProfile {
  username: string | null;
  name: string | null;
  profilePic: string | null;
}

const IG_AVATAR_CACHE_TTL_MS = 60 * 60 * 1000;
const igUserProfileCache = new Map<
  string,
  { profile: IgUserProfile; exp: number }
>();

export async function fetchInstagramUserProfile(
  accessToken: string,
  userId: string
): Promise<IgUserProfile> {
  const empty: IgUserProfile = { username: null, name: null, profilePic: null };
  if (!userId || userId.startsWith("demo_")) return empty;
  const cached = igUserProfileCache.get(userId);
  if (cached && cached.exp > Date.now()) {
    return cached.profile;
  }

  try {
    const base = getGraphBaseForToken(accessToken);
    const params = new URLSearchParams({
      fields: "username,name,profile_pic",
      access_token: accessToken,
    });
    const res = await fetch(`${base}/${encodeURIComponent(userId)}?${params.toString()}`);
    if (!res.ok) {
      igUserProfileCache.set(userId, {
        profile: empty,
        exp: Date.now() + 10 * 60 * 1000,
      });
      return empty;
    }
    const data = (await res.json()) as {
      username?: string;
      name?: string;
      profile_pic?: string;
    };
    const profile: IgUserProfile = {
      username: typeof data.username === "string" && data.username.trim() ? data.username.trim() : null,
      name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : null,
      profilePic:
        typeof data.profile_pic === "string" && /^https?:\/\//i.test(data.profile_pic)
          ? data.profile_pic
          : null,
    };
    igUserProfileCache.set(userId, {
      profile,
      exp: Date.now() + IG_AVATAR_CACHE_TTL_MS,
    });
    return profile;
  } catch {
    igUserProfileCache.set(userId, {
      profile: empty,
      exp: Date.now() + 5 * 60 * 1000,
    });
    return empty;
  }
}

export async function fetchInstagramUserProfilePic(
  accessToken: string,
  userId: string
): Promise<string | null> {
  const profile = await fetchInstagramUserProfile(accessToken, userId);
  return profile.profilePic;
}
