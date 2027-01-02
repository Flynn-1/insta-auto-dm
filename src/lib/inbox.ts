import { prisma } from "./prisma";
import { decryptToken } from "./crypto";
import { sendSocialCarousel, sendSocialDm } from "./social";
import { fetchInstagramUserProfile, type IgUserProfile } from "./instagram";
import {
  interpolateMessage,
  pickDmVariant,
  resolveTrackedUrls,
} from "./automation";
import { startFlowExecution } from "./flows";
import {
  demoQueryContacts,
  demoUpdateContact,
  isWithin24HourWindow,
  normalizeTags,
  parseCustomFieldsJson,
  parseTagsJson,
} from "./contacts";
import {
  demoGetLogs,
  demoGetRuleSteps,
  demoListAccounts,
  demoListRules,
} from "./demoStore";

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export interface InboxMessageItem {
  id: string;
  direction: "INBOUND" | "BOT" | "AI" | "AGENT";
  text: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  triggerType?: string;
  ruleName?: string | null;
  status?: string;
  createdAt: string;
}

export interface InboxThread {
  contactId: string;
  accountId: string;
  accountUsername: string;
  igUserId: string;
  username: string | null;
  name: string | null;
  avatarUrl?: string | null;
  email: string | null;
  phone: string | null;
  tags: string[];
  within24h: boolean;
  windowExpiresAt: string | null;
  lastInteractionAt: string;
  unread: boolean;
  resolved: boolean;
  botPaused: boolean;
  botPausedUntil: string | null;
  note: string;
  lastPreview: string;
  lastMessageAt: string;
  messages: InboxMessageItem[];
}

interface DemoExtraMsg {
  id: string;
  accountId: string;
  recipientId: string;
  direction: "INBOUND" | "AGENT" | "BOT";
  text: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  triggerType?: string;
  ruleName?: string | null;
  createdAt: string;
}

const globalForInboxDemo = globalThis as unknown as {
  __autodmDemoInboxMsgs?: DemoExtraMsg[];
  __autodmDemoInboxSeeded?: boolean;
};

function getDemoExtraMessages(): DemoExtraMsg[] {
  if (!globalForInboxDemo.__autodmDemoInboxMsgs) {
    const now = Date.now();
    const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
    globalForInboxDemo.__autodmDemoInboxMsgs = [
      {
        id: "demo_inb_1",
        accountId: "demo_acc_1",
        recipientId: "ig_user_101",
        direction: "INBOUND",
        text: "Quick question — does the Creator Kit include the 30 Reel hook templates too?",
        createdAt: iso(-4 * 60 * 1000),
      },
      {
        id: "demo_inb_2",
        accountId: "demo_acc_1",
        recipientId: "ig_user_102",
        direction: "INBOUND",
        text: "Hey! Code SAVE20 worked 🙌 Do you also offer a multi-brand agency bundle?",
        createdAt: iso(-18 * 60 * 1000),
      },
      {
        id: "demo_inb_3",
        accountId: "demo_acc_1",
        recipientId: "ig_user_104",
        direction: "INBOUND",
        text: "Booked Thursday 2pm! Looking forward to chatting.",
        createdAt: iso(-47 * 60 * 60 * 1000),
      },
      {
        id: "demo_inb_4",
        accountId: "demo_acc_1",
        recipientId: "ig_user_104",
        direction: "AGENT",
        text: "Awesome Liam — calendar invite sent! See you Thursday.",
        createdAt: iso(-46.8 * 60 * 60 * 1000),
      },
    ];
  }

  if (!globalForInboxDemo.__autodmDemoInboxSeeded) {
    globalForInboxDemo.__autodmDemoInboxSeeded = true;
    const { contacts } = demoQueryContacts({});
    const maya = contacts.find((c) => c.igUserId === "ig_user_101");
    if (maya && maya.customFields._inboxUnread === undefined) {
      demoUpdateContact(maya.id, {
        customFields: { ...maya.customFields, _inboxUnread: true },
      });
    }
    const karthik = contacts.find((c) => c.igUserId === "ig_user_102");
    if (karthik && karthik.customFields._inboxUnread === undefined) {
      demoUpdateContact(karthik.id, {
        customFields: { ...karthik.customFields, _inboxUnread: true },
      });
    }
    const liam = contacts.find((c) => c.igUserId === "ig_user_104");
    if (liam && liam.customFields._inboxResolved === undefined) {
      demoUpdateContact(liam.id, {
        customFields: { ...liam.customFields, _inboxResolved: true },
      });
    }
  }

  return globalForInboxDemo.__autodmDemoInboxMsgs;
}

function readThreadMeta(fields: Record<string, unknown>) {
  const unread = Boolean(fields._inboxUnread);
  const resolved = Boolean(fields._inboxResolved);
  const pausedRaw =
    typeof fields._botPausedUntil === "string" ? fields._botPausedUntil : null;
  const pausedTs = pausedRaw ? new Date(pausedRaw).getTime() : 0;
  const botPaused = Boolean(pausedTs && pausedTs > Date.now());
  const note = typeof fields._inboxNote === "string" ? fields._inboxNote : "";
  return {
    unread,
    resolved,
    botPaused,
    botPausedUntil: botPaused ? pausedRaw : null,
    note,
  };
}

function expandJobToMessages(job: {
  id: string;
  triggerType: string;
  triggerText: string | null;
  dmMessage: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  status: string;
  createdAt: Date | string;
  rule?: { name: string } | null;
}): InboxMessageItem[] {
  const iso =
    job.createdAt instanceof Date
      ? job.createdAt.toISOString()
      : String(job.createdAt);

  if (job.triggerType === "INBOX_INBOUND") {
    return [
      {
        id: `${job.id}:in`,
        direction: "INBOUND",
        text: job.triggerText || job.dmMessage || "",
        triggerType: "DM",
        createdAt: iso,
      },
    ];
  }

  if (job.triggerType === "MANUAL_REPLY") {
    return [
      {
        id: `${job.id}:agent`,
        direction: "AGENT",
        text: job.dmMessage,
        buttonTitle: job.buttonTitle,
        buttonUrl: job.buttonUrl,
        status: job.status,
        createdAt: iso,
      },
    ];
  }

  const out: InboxMessageItem[] = [];
  if (job.triggerText && job.triggerType !== "FOLLOW_UP_NUDGE") {
    const inboundTs = new Date(new Date(iso).getTime() - 1000).toISOString();
    out.push({
      id: `${job.id}:in`,
      direction: "INBOUND",
      text: job.triggerText,
      triggerType: job.triggerType,
      createdAt: inboundTs,
    });
  }

  if (job.dmMessage) {
    out.push({
      id: `${job.id}:bot`,
      direction: job.triggerType === "AI_AGENT" ? "AI" : "BOT",
      text: job.dmMessage,
      buttonTitle: job.buttonTitle,
      buttonUrl: job.buttonUrl,
      triggerType: job.triggerType,
      ruleName: job.rule?.name || null,
      status: job.status,
      createdAt: iso,
    });
  }
  return out;
}

export function listDemoInboxThreads(accountId?: string | null): InboxThread[] {
  const extraMsgs = getDemoExtraMessages();
  const { contacts } = demoQueryContacts({ accountId });
  const logs = demoGetLogs();
  const accounts = demoListAccounts();

  return contacts
    .map((c) => {
      const acc = accounts.find((a) => a.id === c.accountId);
      const contactJobs = logs.jobs.filter(
        (j) => j.accountId === c.accountId && j.recipientId === c.igUserId
      );
      const fromJobs = contactJobs.flatMap((j) => expandJobToMessages(j));
      const fromExtras: InboxMessageItem[] = extraMsgs
        .filter(
          (m) => m.accountId === c.accountId && m.recipientId === c.igUserId
        )
        .map((m) => ({
          id: m.id,
          direction: m.direction,
          text: m.text,
          buttonTitle: m.buttonTitle,
          buttonUrl: m.buttonUrl,
          triggerType:
            m.triggerType ||
            (m.direction === "INBOUND" ? "DM" : "MANUAL_REPLY"),
          ruleName: m.ruleName,
          createdAt: m.createdAt,
        }));

      const messages = [...fromJobs, ...fromExtras].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

      const lastMsg = messages[messages.length - 1];
      const meta = readThreadMeta(c.customFields);
      const within24h = isWithin24HourWindow(c.lastInteractionAt);
      const expiresTs =
        new Date(c.lastInteractionAt).getTime() + TWENTY_FOUR_HOURS_MS;

      return {
        contactId: c.id,
        accountId: c.accountId,
        accountUsername: acc?.username || "alex.creates",
        igUserId: c.igUserId,
        username: c.username,
        name: c.name,
        email: c.email,
        phone: c.phone,
        tags: c.tags,
        within24h,
        windowExpiresAt: within24h ? new Date(expiresTs).toISOString() : null,
        lastInteractionAt: c.lastInteractionAt,
        ...meta,
        lastPreview: lastMsg?.text || "Started a conversation",
        lastMessageAt: lastMsg?.createdAt || c.lastInteractionAt,
        messages,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() -
        new Date(a.lastMessageAt).getTime()
    );
}

export async function listRealInboxThreads(
  accountId?: string | null,
  userId?: string
): Promise<InboxThread[]> {
  const contacts = await prisma.contact.findMany({
    where: { 
      ...(accountId ? { accountId } : {}),
      ...(userId ? { account: { userId } } : {})
    },
    include: {
      account: {
        select: {
          id: true,
          username: true,
          profilePictureUrl: true,
          accessTokenEnc: true,
          platform: true,
        },
      },
    },
    orderBy: { lastInteractionAt: "desc" },
    take: 250,
  });

  if (contacts.length === 0) return [];

  const accountIds = Array.from(new Set(contacts.map((c) => c.accountId)));
  const recipientIds = contacts.map((c) => c.igUserId);

  const jobs = await prisma.dmJob.findMany({
    where: {
      accountId: { in: accountIds },
      recipientId: { in: recipientIds },
    },
    include: {
      rule: { select: { name: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 2000,
  });

  const jobsByKey = new Map<string, typeof jobs>();
  for (const job of jobs) {
    const key = `${job.accountId}:${job.recipientId}`;
    const arr = jobsByKey.get(key) || [];
    arr.push(job);
    jobsByKey.set(key, arr);
  }

  const tokenByAccountId = new Map<string, string>();
  for (const c of contacts) {
    if (!tokenByAccountId.has(c.accountId) && c.account.platform !== "FACEBOOK") {
      try {
        tokenByAccountId.set(c.accountId, decryptToken(c.account.accessTokenEnc));
      } catch {
        tokenByAccountId.set(c.accountId, "");
      }
    }
  }

  const profileEntries = await Promise.all(
    contacts.slice(0, 60).map(async (c): Promise<[string, IgUserProfile]> => {
      const ownAccountMatch =
        c.username &&
        c.account.username &&
        c.username.replace(/^@/, "").toLowerCase() ===
          c.account.username.replace(/^@/, "").toLowerCase();
      if (ownAccountMatch && c.account.profilePictureUrl) {
        return [
          c.id,
          {
            username: c.username,
            name: c.name,
            profilePic: c.account.profilePictureUrl,
          },
        ];
      }
      const token = tokenByAccountId.get(c.accountId);
      if (!token) {
        return [c.id, { username: null, name: null, profilePic: null }];
      }
      const profile = await fetchInstagramUserProfile(token, c.igUserId);
      if (
        (!c.username && profile.username) ||
        (!c.name && profile.name)
      ) {
        void prisma.contact
          .update({
            where: { id: c.id },
            data: {
              ...(!c.username && profile.username
                ? { username: profile.username }
                : {}),
              ...(!c.name && profile.name ? { name: profile.name } : {}),
            },
          })
          .catch(() => null);
      }
      return [c.id, profile];
    })
  );
  const profileByContactId = new Map<string, IgUserProfile>(profileEntries);

  return contacts
    .map((c) => {
      const key = `${c.accountId}:${c.igUserId}`;
      const contactJobs = jobsByKey.get(key) || [];
      const customFields = parseCustomFieldsJson(c.customFieldsJson);
      const deletedSet = new Set(
        Array.isArray(customFields._deletedMessageIds)
          ? (customFields._deletedMessageIds as string[])
          : []
      );
      const messages = contactJobs
        .flatMap((j) => expandJobToMessages(j))
        .filter((m) => !deletedSet.has(m.id));
      const meta = readThreadMeta(customFields);
      const within24h = isWithin24HourWindow(c.lastInteractionAt);
      const lastIso = c.lastInteractionAt.toISOString();
      const expiresTs = c.lastInteractionAt.getTime() + TWENTY_FOUR_HOURS_MS;
      const lastMsg = messages[messages.length - 1];

      const resolvedProfile = profileByContactId.get(c.id);
      return {
        contactId: c.id,
        accountId: c.accountId,
        accountUsername: c.account.username,
        igUserId: c.igUserId,
        username: c.username || resolvedProfile?.username || null,
        name: c.name || resolvedProfile?.name || null,
        avatarUrl: resolvedProfile?.profilePic || null,
        email: c.email,
        phone: c.phone,
        tags: parseTagsJson(c.tagsJson),
        within24h,
        windowExpiresAt: within24h ? new Date(expiresTs).toISOString() : null,
        lastInteractionAt: lastIso,
        ...meta,
        lastPreview: lastMsg?.text || "Interaction recorded",
        lastMessageAt: lastMsg?.createdAt || lastIso,
        messages,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() -
        new Date(a.lastMessageAt).getTime()
    );
}

export async function sendManualInboxReply(opts: {
  isDemo: boolean;
  contactId: string;
  text: string;
  pauseBotMinutes?: number;
  userId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const trimmed = opts.text.trim();
  if (!trimmed) return { ok: false, error: "Message cannot be empty." };

  const pauseUntilIso =
    opts.pauseBotMinutes && opts.pauseBotMinutes > 0
      ? new Date(Date.now() + opts.pauseBotMinutes * 60_000).toISOString()
      : undefined;

  if (opts.isDemo) {
    const { contacts } = demoQueryContacts({});
    const target = contacts.find((c) => c.id === opts.contactId);
    if (!target) return { ok: false, error: "Contact not found." };
    if (!isWithin24HourWindow(target.lastInteractionAt)) {
      return {
        ok: false,
        error:
          "Meta's 24-hour messaging window has closed. Wait for this person to comment, reply to a Story, or DM you again.",
      };
    }

    const extras = getDemoExtraMessages();
    extras.push({
      id: `demo_agent_${Date.now()}`,
      accountId: target.accountId,
      recipientId: target.igUserId,
      direction: "AGENT",
      text: trimmed,
      createdAt: new Date().toISOString(),
    });

    demoUpdateContact(target.id, {
      customFields: {
        ...target.customFields,
        _inboxUnread: false,
        _inboxResolved: false,
        ...(pauseUntilIso ? { _botPausedUntil: pauseUntilIso } : {}),
      },
    });
    return { ok: true };
  }

  const contact = await prisma.contact.findFirst({
    where: { 
      id: opts.contactId,
      ...(opts.userId ? { account: { userId: opts.userId } } : {})
    },
    include: { account: true },
  });
  if (!contact) return { ok: false, error: "Contact not found." };

  if (!isWithin24HourWindow(contact.lastInteractionAt)) {
    return {
      ok: false,
      error:
        "Meta's 24-hour messaging window has closed. Wait for this person to comment, reply to a Story, or DM you again.",
    };
  }

  const accessToken = decryptToken(contact.account.accessTokenEnc);
  await sendSocialDm(contact.account, {
    accessToken,
    recipientId: contact.igUserId,
    message: trimmed,
  });

  await prisma.dmJob.create({
    data: {
      accountId: contact.accountId,
      ruleId: null,
      eventKey: `manual:${contact.id}:${Date.now()}`,
      triggerType: "MANUAL_REPLY",
      recipientId: contact.igUserId,
      recipientUsername: contact.username,
      dmMessage: trimmed,
      status: "SENT",
      attempts: 1,
      sentAt: new Date(),
    },
  });

  const existingFields = parseCustomFieldsJson(contact.customFieldsJson);
  const nextFields = {
    ...existingFields,
    _inboxUnread: false,
    _inboxResolved: false,
    ...(pauseUntilIso ? { _botPausedUntil: pauseUntilIso } : {}),
  };

  await prisma.contact.update({
    where: { id: contact.id },
    data: {
      customFieldsJson: JSON.stringify(nextFields),
    },
  });

  return { ok: true };
}

export async function updateInboxThreadState(opts: {
  isDemo: boolean;
  contactId: string;
  unread?: boolean;
  resolved?: boolean;
  pauseBotMinutes?: number | null;
  note?: string;
  tags?: string[];
  userId?: string;
}): Promise<{ ok: boolean }> {
  if (opts.isDemo) {
    const { contacts } = demoQueryContacts({});
    const target = contacts.find((c) => c.id === opts.contactId);
    if (!target) return { ok: false };

    const nextFields: Record<string, unknown> = { ...target.customFields };
    if (opts.unread !== undefined) nextFields._inboxUnread = opts.unread;
    if (opts.resolved !== undefined) nextFields._inboxResolved = opts.resolved;
    if (opts.note !== undefined) nextFields._inboxNote = opts.note.slice(0, 1000);
    if (opts.pauseBotMinutes !== undefined) {
      nextFields._botPausedUntil =
        opts.pauseBotMinutes && opts.pauseBotMinutes > 0
          ? new Date(Date.now() + opts.pauseBotMinutes * 60_000).toISOString()
          : null;
    }

    demoUpdateContact(target.id, {
      ...(opts.tags !== undefined ? { tags: normalizeTags(opts.tags) } : {}),
      customFields: nextFields,
    });
    return { ok: true };
  }

  const contact = await prisma.contact.findFirst({
    where: { 
      id: opts.contactId,
      ...(opts.userId ? { account: { userId: opts.userId } } : {})
    },
  });
  if (!contact) return { ok: false };

  const nextFields = parseCustomFieldsJson(contact.customFieldsJson);
  if (opts.unread !== undefined) nextFields._inboxUnread = opts.unread;
  if (opts.resolved !== undefined) nextFields._inboxResolved = opts.resolved;
  if (opts.note !== undefined) nextFields._inboxNote = opts.note.slice(0, 1000);
  if (opts.pauseBotMinutes !== undefined) {
    nextFields._botPausedUntil =
      opts.pauseBotMinutes && opts.pauseBotMinutes > 0
        ? new Date(Date.now() + opts.pauseBotMinutes * 60_000).toISOString()
        : null;
  }

  await prisma.contact.update({
    where: { id: contact.id },
    data: {
      ...(opts.tags !== undefined
        ? { tagsJson: JSON.stringify(normalizeTags(opts.tags)) }
        : {}),
      customFieldsJson: JSON.stringify(nextFields),
    },
  });

  return { ok: true };
}

export async function triggerAutomationForContact(opts: {
  isDemo: boolean;
  userId: string;
  contactId: string;
  ruleId: string;
}): Promise<{
  ok: boolean;
  ruleName?: string;
  message?: string;
  flowStarted?: boolean;
  error?: string;
}> {
  if (opts.isDemo) {
    const { contacts } = demoQueryContacts({});
    const target = contacts.find((c) => c.id === opts.contactId);
    if (!target) return { ok: false, error: "Contact not found." };

    const rule = demoListRules().find(
      (r) => r.id === opts.ruleId && r.accountId === target.accountId
    );
    if (!rule) {
      return { ok: false, error: "Automation rule not found for this account." };
    }

    if (!isWithin24HourWindow(target.lastInteractionAt)) {
      return {
        ok: false,
        error:
          "Meta's 24-hour messaging window has closed. Wait for this person to comment, reply to a Story, or DM you again.",
      };
    }

    demoUpdateContact(target.id, {
      customFields: {
        ...target.customFields,
        _botPausedUntil: null,
        _inboxUnread: false,
        _inboxResolved: false,
      },
    });

    const personalized = interpolateMessage(
      pickDmVariant(rule.dmMessage),
      target.username
    );
    const now = Date.now();
    const extras = getDemoExtraMessages();
    extras.push({
      id: `demo_auto_${now}`,
      accountId: target.accountId,
      recipientId: target.igUserId,
      direction: "BOT",
      text: personalized,
      buttonTitle: rule.buttonTitle,
      buttonUrl: rule.buttonUrl,
      triggerType: "MANUAL_AUTOMATION",
      ruleName: rule.name,
      createdAt: new Date(now).toISOString(),
    });

    const steps = demoGetRuleSteps(rule.id);
    if (steps.length > 0 && steps[0].stepType === "WAIT_FOR_INPUT") {
      const rawPrompt =
        typeof steps[0].config?.prompt === "string"
          ? steps[0].config.prompt.trim()
          : "";
      if (rawPrompt) {
        extras.push({
          id: `demo_auto_step_${now}`,
          accountId: target.accountId,
          recipientId: target.igUserId,
          direction: "BOT",
          text: interpolateMessage(rawPrompt, target.username),
          triggerType: "MANUAL_AUTOMATION",
          ruleName: rule.name,
          createdAt: new Date(now + 500).toISOString(),
        });
      }
    }

    return {
      ok: true,
      ruleName: rule.name,
      message: personalized,
      flowStarted: steps.length > 0,
    };
  }

  const contact = await prisma.contact.findFirst({
    where: {
      id: opts.contactId,
      account: { userId: opts.userId },
    },
    include: { account: true },
  });
  if (!contact) return { ok: false, error: "Contact not found." };

  const rule = await prisma.automationRule.findFirst({
    where: {
      id: opts.ruleId,
      accountId: contact.accountId,
      account: { userId: opts.userId },
    },
  });
  if (!rule) {
    return { ok: false, error: "Automation rule not found for this account." };
  }

  if (!isWithin24HourWindow(contact.lastInteractionAt)) {
    return {
      ok: false,
      error:
        "Meta's 24-hour messaging window has closed. Wait for this person to comment, reply to a Story, or DM you again.",
    };
  }

  const existingFields = parseCustomFieldsJson(contact.customFieldsJson);
  await prisma.contact.update({
    where: { id: contact.id },
    data: {
      customFieldsJson: JSON.stringify({
        ...existingFields,
        _botPausedUntil: null,
        _inboxUnread: false,
        _inboxResolved: false,
      }),
    },
  });

  const trackedUrls = await resolveTrackedUrls(rule, contact.igUserId);
  const personalized = interpolateMessage(
    pickDmVariant(rule.dmMessage),
    contact.username
  );
  const accessToken = decryptToken(contact.account.accessTokenEnc);

  let sentCarousel = false;
  if (rule.carouselJson) {
    try {
      const cards = JSON.parse(rule.carouselJson) as Array<{
        title?: string;
        subtitle?: string;
        imageUrl?: string;
        buttonTitle?: string;
        buttonUrl?: string;
      }>;
      const validCards = cards.filter((c) => c.title?.trim());
      if (validCards.length > 0) {
        await sendSocialCarousel(contact.account, {
          accessToken,
          recipientId: contact.igUserId,
          elements: validCards.slice(0, 3).map((c) => ({
            title: c.title!.trim(),
            subtitle: c.subtitle?.trim() || undefined,
            imageUrl: c.imageUrl?.trim() || undefined,
            buttons:
              c.buttonTitle?.trim() && c.buttonUrl?.trim()
                ? [{ title: c.buttonTitle.trim(), url: c.buttonUrl.trim() }]
                : undefined,
          })),
        });
        sentCarousel = true;
      }
    } catch (carouselErr) {
      console.warn("Manual automation carousel fallback:", carouselErr);
    }
  }

  if (!sentCarousel) {
    await sendSocialDm(contact.account, {
      accessToken,
      recipientId: contact.igUserId,
      message: personalized,
      buttonTitle: rule.buttonTitle,
      buttonUrl: trackedUrls.buttonUrl,
      button2Title: rule.button2Title,
      button2Url: trackedUrls.button2Url,
    });
  }

  await prisma.dmJob.create({
    data: {
      accountId: contact.accountId,
      ruleId: rule.id,
      eventKey: `manual_auto:${contact.id}:${rule.id}:${Date.now()}`,
      triggerType: "MANUAL_AUTOMATION",
      recipientId: contact.igUserId,
      recipientUsername: contact.username,
      dmMessage: personalized,
      buttonTitle: rule.buttonTitle,
      buttonUrl: trackedUrls.buttonUrl,
      button2Title: rule.button2Title,
      button2Url: trackedUrls.button2Url,
      carouselJson: rule.carouselJson,
      status: "SENT",
      attempts: 1,
      sentAt: new Date(),
    },
  });

  await prisma.automationRule.update({
    where: { id: rule.id },
    data: { triggerCount: { increment: 1 } },
  });

  let flowStarted = false;
  try {
    const flowRes = await startFlowExecution({
      account: contact.account,
      rule,
      recipientId: contact.igUserId,
      recipientUsername: contact.username,
    });
    flowStarted = flowRes.started;
  } catch (flowErr) {
    console.warn("Manual automation flow start warning:", flowErr);
  }

  return {
    ok: true,
    ruleName: rule.name,
    message: personalized,
    flowStarted,
  };
}

export async function isContactBotPaused(
  accountId: string,
  igUserId: string
): Promise<boolean> {
  const contact = await prisma.contact.findUnique({
    where: { accountId_igUserId: { accountId, igUserId } },
    select: { customFieldsJson: true },
  });
  if (!contact) return false;
  const fields = parseCustomFieldsJson(contact.customFieldsJson);
  return readThreadMeta(fields).botPaused;
}

export async function recordInboundInboxMessage(opts: {
  accountId: string;
  recipientId: string;
  eventKey: string;
  text: string;
}): Promise<void> {
  await prisma.dmJob
    .create({
      data: {
        accountId: opts.accountId,
        ruleId: null,
        eventKey: `inbox:${opts.eventKey}`,
        triggerType: "INBOX_INBOUND",
        recipientId: opts.recipientId,
        triggerText: opts.text.slice(0, 1000),
        dmMessage: "",
        status: "RECEIVED",
        attempts: 0,
      },
    })
    .catch(() => undefined);

  const contact = await prisma.contact.findUnique({
    where: {
      accountId_igUserId: {
        accountId: opts.accountId,
        igUserId: opts.recipientId,
      },
    },
    select: { id: true, customFieldsJson: true },
  });

  if (contact) {
    const fields = parseCustomFieldsJson(contact.customFieldsJson);
    await prisma.contact
      .update({
        where: { id: contact.id },
        data: {
          customFieldsJson: JSON.stringify({
            ...fields,
            _inboxUnread: true,
            _inboxResolved: false,
          }),
        },
      })
      .catch(() => undefined);
  }
}
