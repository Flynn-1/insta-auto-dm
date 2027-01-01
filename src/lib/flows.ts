import { z } from "zod";
import type {
  AutomationRule,
  AutomationStep,
  FlowExecution,
  InstagramAccount,
} from "@prisma/client";
import { prisma } from "./prisma";
import { decryptToken } from "./crypto";
import { interpolateMessage } from "./automation";
import { runAiFlowTurn } from "./aiAgent";
import {
  checkSocialUserFollows,
  sendSocialDm,
  sendSocialMediaAttachment,
  sendSocialQuickReplies,
} from "./social";
import { sendByokSmtpEmail } from "./smtp";
import { verifyEmailAddress } from "./emailVerify";
import {
  dispatchOutboundWebhook,
  extractLeadData,
  isWithin24HourWindow,
  upsertContact,
} from "./contacts";

export const stepTypeSchema = z.enum([
  "MESSAGE",
  "QUICK_REPLY",
  "DELAY",
  "WAIT_FOR_INPUT",
  "AI_AGENT",
  "CONDITION",
  "WEBHOOK",
  "FOLLOW_UP_NUDGE",
  "SEND_EMAIL",
  "RULE_SETTINGS",
  "ACTION",
  "SPLIT_TEST",
  "MEDIA",
]);

export type StepType = z.infer<typeof stepTypeSchema>;

export const messageStepConfigSchema = z.object({
  text: z.string().min(1).max(1000),
  buttonTitle: z.string().max(20).optional().nullable(),
  buttonUrl: z.string().url().regex(/^https?:/).optional().or(z.literal("")).nullable(),
});

export const quickReplyStepConfigSchema = z.object({
  text: z.string().min(1).max(1000),
  quickReplies: z
    .array(
      z.object({
        title: z.string().min(1).max(20),
        payload: z.string().min(1).max(1000),
      })
    )
    .min(1)
    .max(13),
});

export const delayStepConfigSchema = z.object({
  delayMinutes: z.number().int().min(0).max(1440),
  quietStartHour: z.number().int().min(0).max(23).optional().nullable(),
  quietEndHour: z.number().int().min(0).max(23).optional().nullable(),
});

export const waitForInputStepConfigSchema = z.object({
  field: z.enum(["email", "phone", "name", "text", "custom"]),
  customFieldKey: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,40}$/)
    .optional()
    .nullable(),
  prompt: z.string().min(1).max(1000),
  invalidPrompt: z.string().min(1).max(1000).optional(),
});

export const aiAgentStepConfigSchema = z.object({
  mode: z
    .enum([
      "SINGLE_REPLY",
      "QA_SUPPORT",
      "QUALIFY_COLLECT",
      "SALES_CLOSER",
      "CUSTOM",
    ])
    .optional()
    .default("QUALIFY_COLLECT"),
  openingMessage: z.string().max(1000).optional().nullable(),
  goalPrompt: z.string().min(1).max(1500),
  collectField: z
    .enum(["NONE", "EMAIL", "PHONE", "NAME", "CUSTOM"])
    .default("NONE"),
  customFieldKey: z.string().trim().max(40).optional().nullable(),
  maxTurns: z.number().int().min(1).max(10).default(3),
  useGlobalVoice: z.boolean().optional().default(true),
  toneOverride: z.string().max(400).optional().nullable(),
  stepKnowledge: z.string().max(4000).optional().nullable(),
  handoffOnEscalation: z.boolean().optional().default(true),
});

export const conditionStepConfigSchema = z.object({
  field: z.string().min(1).max(100),
  operator: z
    .enum([
      "equals",
      "contains",
      "has_tag",
      "missing_tag",
      "has_email",
      "has_phone",
      "field_exists",
      "clicked_link",
      "is_follower",
    ])
    .default("equals"),
  equals: z.string().max(500).default(""),
  skipIfFalse: z.boolean().default(true),
});

export const webhookStepConfigSchema = z.object({
  url: z.string().url().regex(/^https?:/),
  secret: z.string().max(200).optional().nullable(),
});

export const followUpNudgeStepConfigSchema = z.object({
  delayMinutes: z.number().int().min(0).max(1440),
  message: z.string().min(1).max(1000),
  buttonTitle: z.string().max(20).optional().nullable(),
  buttonUrl: z.string().url().regex(/^https?:/).optional().or(z.literal("")).nullable(),
});

export const sendEmailStepConfigSchema = z.object({
  emailMode: z.enum(["TEMPLATE", "HTML"]).default("TEMPLATE"),
  templateStyle: z
    .enum(["creator-drop", "editorial-newsletter", "offer-hero", "vip-booking"])
    .optional()
    .nullable(),
  toField: z.string().trim().min(1).max(60).default("email"),
  subject: z.string().trim().min(1).max(200),
  body: z.string().max(10000).default(""),
  htmlBody: z.string().max(50000).optional().nullable(),
  headerTitle: z.string().max(120).optional().nullable(),
  brandColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .nullable(),
  ctaLabel: z.string().max(60).optional().nullable(),
  ctaUrl: z
    .string()
    .url()
    .regex(/^https:\/\//i)
    .optional()
    .or(z.literal(""))
    .nullable(),
  footerText: z.string().max(300).optional().nullable(),
  fallbackDmMessage: z.string().max(1000).optional().nullable(),
});

export type MessageStepConfig = z.infer<typeof messageStepConfigSchema>;
export type QuickReplyStepConfig = z.infer<typeof quickReplyStepConfigSchema>;
export type DelayStepConfig = z.infer<typeof delayStepConfigSchema>;
export type WaitForInputStepConfig = z.infer<typeof waitForInputStepConfigSchema>;
export type AiAgentStepConfig = z.infer<typeof aiAgentStepConfigSchema>;
export type ConditionStepConfig = z.infer<typeof conditionStepConfigSchema>;
export type WebhookStepConfig = z.infer<typeof webhookStepConfigSchema>;
export type FollowUpNudgeStepConfig = z.infer<typeof followUpNudgeStepConfigSchema>;
export type SendEmailStepConfig = z.infer<typeof sendEmailStepConfigSchema>;

export const ruleSettingsStepConfigSchema = z.object({
  excludeKeywords: z.string().max(1000).optional().default(""),
  autoTags: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  startsAt: z.string().max(64).optional().default(""),
  endsAt: z.string().max(64).optional().default(""),
  maxDmsPerMinute: z.number().int().min(0).max(500).optional().default(0),
  mediaAttachmentType: z.enum(["NONE", "AUDIO", "IMAGE", "VIDEO"]).optional().default("NONE"),
  mediaAttachmentUrl: z.string().max(1000).optional().default(""),
  builderMode: z.enum(["quick", "flow"]).optional().default("quick"),
  flowGraphJson: z.string().max(100000).optional().default(""),
});

export const actionStepConfigSchema = z.object({
  addTags: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  removeTags: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  setCustomFieldKey: z.string().max(40).optional().nullable(),
  setCustomFieldValue: z.string().max(500).optional().nullable(),
  pauseBotMinutes: z.number().int().min(0).max(10080).optional().default(0),
  notifyLiveChat: z.boolean().optional().default(false),
  preset: z.enum(["NONE", "GOOGLE_SHEETS", "KLAVIYO"]).optional().default("NONE"),
  destinationUrl: z.string().max(1000).optional().nullable(),
  apiKey: z.string().max(300).optional().nullable(),
});

export const splitTestStepConfigSchema = z.object({
  variants: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(12),
        label: z.string().trim().min(1).max(40),
        weight: z.number().int().min(1).max(100),
        message: z.string().min(1).max(1000),
        buttonTitle: z.string().max(20).optional().nullable(),
        buttonUrl: z.string().max(1000).optional().nullable(),
      })
    )
    .min(2)
    .max(6),
});

export const mediaStepConfigSchema = z.object({
  mediaType: z.enum(["audio", "image", "video"]),
  url: z.string().url().regex(/^https:\/\//i),
  caption: z.string().max(640).optional().nullable(),
});

export type RuleSettingsStepConfig = z.infer<typeof ruleSettingsStepConfigSchema>;
export type ActionStepConfig = z.infer<typeof actionStepConfigSchema>;
export type SplitTestStepConfig = z.infer<typeof splitTestStepConfigSchema>;
export type MediaStepConfig = z.infer<typeof mediaStepConfigSchema>;

export {
  DEFAULT_RULE_ADVANCED_SETTINGS,
  extractRuleAdvancedSettings,
} from "./ruleSettings";

export const automationStepInputSchema = z.discriminatedUnion("stepType", [
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("MESSAGE"),
    config: messageStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("QUICK_REPLY"),
    config: quickReplyStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("DELAY"),
    config: delayStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("WAIT_FOR_INPUT"),
    config: waitForInputStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("AI_AGENT"),
    config: aiAgentStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("CONDITION"),
    config: conditionStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("WEBHOOK"),
    config: webhookStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("FOLLOW_UP_NUDGE"),
    config: followUpNudgeStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("SEND_EMAIL"),
    config: sendEmailStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("RULE_SETTINGS"),
    config: ruleSettingsStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("ACTION"),
    config: actionStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("SPLIT_TEST"),
    config: splitTestStepConfigSchema,
  }),
  z.object({
    order: z.number().int().min(0).optional(),
    stepType: z.literal("MEDIA"),
    config: mediaStepConfigSchema,
  }),
]);

export type AutomationStepInput = z.infer<typeof automationStepInputSchema>;

type FlowContext = Record<string, unknown>;

const DEFAULT_INVALID_PROMPTS: Record<
  "email" | "phone" | "name" | "text" | "custom",
  string
> = {
  email: "That doesn't look like a valid email address. Please reply with your email.",
  phone: "Please reply with a valid phone number.",
  name: "Please reply with your name so we can continue.",
  text: "Please send a short reply so we can continue.",
  custom: "Please send a short reply so we can continue.",
};

function parseJsonObject(raw: string | null | undefined): FlowContext {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as FlowContext)
      : {};
  } catch {
    return {};
  }
}

function parseJsonStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((v) => String(v)) : [];
  } catch {
    return [];
  }
}

function renderTemplate(
  template: string,
  username: string | null | undefined,
  context: FlowContext
): string {
  let out = interpolateMessage(template, username);
  out = out.replace(/\{([a-zA-Z0-9_-]+)\}/g, (match, key: string) => {
    const value = context[key];
    return value === undefined || value === null ? match : String(value);
  });
  return out;
}

function isSimulatedRecipient(recipientId: string): boolean {
  return recipientId.startsWith("sim_user_") || recipientId.startsWith("sim:");
}

function getAccessToken(account: InstagramAccount): string {
  return decryptToken(account.accessTokenEnc);
}

function shiftOutOfQuietHours(
  baseDate: Date,
  quietStartHour?: number | null,
  quietEndHour?: number | null
): Date {
  if (
    typeof quietStartHour !== "number" ||
    typeof quietEndHour !== "number" ||
    quietStartHour === quietEndHour
  ) {
    return baseDate;
  }
  const d = new Date(baseDate.getTime());
  const h = d.getHours();
  const inQuiet =
    quietStartHour < quietEndHour
      ? h >= quietStartHour && h < quietEndHour
      : h >= quietStartHour || h < quietEndHour;
  if (!inQuiet) return d;
  if (quietStartHour > quietEndHour && h >= quietStartHour) {
    d.setDate(d.getDate() + 1);
  }
  d.setHours(quietEndHour, 0, 0, 0);
  return d;
}

async function evaluateCondition(params: {
  account: InstagramAccount;
  accountId: string;
  ruleId: string;
  recipientId: string;
  config: ConditionStepConfig;
  context: FlowContext;
}): Promise<boolean> {
  const { field, equals, operator = "equals" } = params.config;
  const expected = equals.trim().toLowerCase();

  if (operator === "clicked_link") {
    const click = await prisma.trackedLinkClick.findFirst({
      where: {
        recipientId: params.recipientId,
        trackedLink: { ruleId: params.ruleId },
      },
      select: { id: true },
    });
    return Boolean(click);
  }

  if (operator === "is_follower") {
    try {
      const status = await checkSocialUserFollows(params.account, {
        accessToken: getAccessToken(params.account),
        userId: params.recipientId,
      });
      return status === true;
    } catch {
      return false;
    }
  }

  const contact = await prisma.contact.findUnique({
    where: {
      accountId_igUserId: {
        accountId: params.accountId,
        igUserId: params.recipientId,
      },
    },
  });

  if (operator === "has_email") {
    return Boolean(contact?.email?.trim() || params.context.email);
  }
  if (operator === "has_phone") {
    return Boolean(contact?.phone?.trim() || params.context.phone);
  }
  if (operator === "has_tag" || operator === "missing_tag") {
    const tags = parseJsonStringArray(contact?.tagsJson).map((t) =>
      t.trim().toLowerCase()
    );
    const has = tags.includes(expected);
    return operator === "has_tag" ? has : !has;
  }

  let candidate: unknown;
  if (field in params.context && params.context[field] !== undefined) {
    candidate = params.context[field];
  } else if (contact) {
    if (field === "tags" || field === "tag") {
      candidate = parseJsonStringArray(contact.tagsJson);
    } else if (
      field === "email" ||
      field === "phone" ||
      field === "name" ||
      field === "username"
    ) {
      candidate = contact[field];
    } else {
      const customFields = parseJsonObject(contact.customFieldsJson);
      candidate = customFields[field];
    }
  }

  if (operator === "field_exists") {
    if (Array.isArray(candidate)) return candidate.length > 0;
    return candidate !== undefined && candidate !== null && String(candidate).trim().length > 0;
  }
  if (operator === "contains") {
    if (Array.isArray(candidate)) {
      return candidate.some((e) => String(e).toLowerCase().includes(expected));
    }
    return String(candidate ?? "").toLowerCase().includes(expected);
  }

  if (Array.isArray(candidate)) {
    return candidate.some((entry) => String(entry).trim().toLowerCase() === expected);
  }
  return String(candidate ?? "").trim().toLowerCase() === expected;
}

async function runStepsFrom(params: {
  execution: FlowExecution;
  account: InstagramAccount;
  rule: AutomationRule;
  steps: AutomationStep[];
  startIndex: number;
  context: FlowContext;
  skipDelayForCurrent?: boolean;
}): Promise<"DELAYED" | "WAITING_INPUT" | "COMPLETED"> {
  const { execution, account, rule, steps } = params;
  const context: FlowContext = { ...params.context };
  const isSimulated = isSimulatedRecipient(execution.recipientId);
  let cachedToken: string | null = null;
  const token = () => {
    if (!cachedToken) cachedToken = getAccessToken(account);
    return cachedToken;
  };

  for (let i = params.startIndex; i < steps.length; i += 1) {
    const step = steps[i];
    const skipDelay = Boolean(params.skipDelayForCurrent && i === params.startIndex);
    const rawConfig = parseJsonObject(step.configJson);

    switch (step.stepType) {
      case "MESSAGE": {
        const config = messageStepConfigSchema.parse(rawConfig);
        if (!isSimulated) {
          await sendSocialDm(account, {
            accessToken: token(),
            recipientId: execution.recipientId,
            message: renderTemplate(
              config.text,
              execution.recipientUsername,
              context
            ),
            buttonTitle: config.buttonTitle?.trim() || null,
            buttonUrl: config.buttonUrl?.trim() || null,
          });
        }
        break;
      }

      case "QUICK_REPLY": {
        const config = quickReplyStepConfigSchema.parse(rawConfig);
        if (!isSimulated) {
          await sendSocialQuickReplies(account, {
            accessToken: token(),
            recipientId: execution.recipientId,
            message: renderTemplate(
              config.text,
              execution.recipientUsername,
              context
            ),
            quickReplies: config.quickReplies,
          });
        }
        break;
      }

      case "DELAY": {
        const config = delayStepConfigSchema.parse(rawConfig);
        if (!skipDelay && config.delayMinutes > 0) {
          const targetResume = shiftOutOfQuietHours(
            new Date(Date.now() + config.delayMinutes * 60_000),
            config.quietStartHour,
            config.quietEndHour
          );
          await prisma.flowExecution.update({
            where: { id: execution.id },
            data: {
              currentStepOrder: step.order,
              status: "DELAYED",
              awaitingField: null,
              contextJson: JSON.stringify(context),
              resumeAt: targetResume,
            },
          });
          return "DELAYED";
        }
        break;
      }

      case "WAIT_FOR_INPUT": {
        const config = waitForInputStepConfigSchema.parse(rawConfig);
        if (!isSimulated) {
          await sendSocialDm(account, {
            accessToken: token(),
            recipientId: execution.recipientId,
            message: renderTemplate(
              config.prompt,
              execution.recipientUsername,
              context
            ),
          });
        }
        await prisma.flowExecution.update({
          where: { id: execution.id },
          data: {
            currentStepOrder: step.order,
            status: "WAITING_INPUT",
            awaitingField: config.field,
            contextJson: JSON.stringify(context),
            resumeAt: null,
          },
        });
        return "WAITING_INPUT";
      }

      case "AI_AGENT": {
        const config = aiAgentStepConfigSchema.parse(rawConfig);
        if (config.mode === "SINGLE_REPLY") {
          const triggerPrompt = String(
            context.triggerText ||
              context.lastResponse ||
              "Say hello warmly and respond to the follower's message."
          );
          const aiRes = await runAiFlowTurn({
            account,
            recipientId: execution.recipientId,
            userMessage: triggerPrompt,
            mode: "SINGLE_REPLY",
            goalPrompt: config.goalPrompt,
            collectField: config.collectField,
            customFieldKey: config.customFieldKey,
            useGlobalVoice: config.useGlobalVoice,
            toneOverride: config.toneOverride,
            stepKnowledge: config.stepKnowledge,
            handoffOnEscalation: config.handoffOnEscalation,
          });
          if (aiRes.ok && aiRes.reply) {
            if (!isSimulated) {
              await sendSocialDm(account, {
                accessToken: token(),
                recipientId: execution.recipientId,
                message: aiRes.reply,
              });
            }
            await prisma.dmJob
              .create({
                data: {
                  accountId: account.id,
                  ruleId: rule.id,
                  eventKey: `flow_ai_single:${execution.id}:${step.order}`,
                  triggerType: "AI_AGENT",
                  recipientId: execution.recipientId,
                  recipientUsername: execution.recipientUsername,
                  triggerText: triggerPrompt.slice(0, 1000),
                  dmMessage: aiRes.reply,
                  status: "SENT",
                  attempts: 1,
                  sentAt: new Date(),
                },
              })
              .catch(() => undefined);
            context.lastAiReply = aiRes.reply;
          }
          break;
        }
        if (config.openingMessage?.trim() && !isSimulated) {
          await sendSocialDm(account, {
            accessToken: token(),
            recipientId: execution.recipientId,
            message: renderTemplate(
              config.openingMessage,
              execution.recipientUsername,
              context
            ),
          });
        }
        const nextContext = { ...context, _aiStepTurns: 0 };
        await prisma.flowExecution.update({
          where: { id: execution.id },
          data: {
            currentStepOrder: step.order,
            status: "WAITING_INPUT",
            awaitingField: "ai_agent",
            contextJson: JSON.stringify(nextContext),
            resumeAt: null,
          },
        });
        return "WAITING_INPUT";
      }

      case "CONDITION": {
        const config = conditionStepConfigSchema.parse(rawConfig);
        const matched = await evaluateCondition({
          account,
          accountId: account.id,
          ruleId: rule.id,
          recipientId: execution.recipientId,
          config,
          context,
        });
        if (!matched) {
          if (config.skipIfFalse) {
            i += 1;
          } else {
            await prisma.flowExecution.update({
              where: { id: execution.id },
              data: {
                currentStepOrder: step.order + 1,
                status: "COMPLETED",
                awaitingField: null,
                contextJson: JSON.stringify(context),
                resumeAt: null,
              },
            });
            return "COMPLETED";
          }
        }
        break;
      }

      case "WEBHOOK": {
        const config = webhookStepConfigSchema.parse(rawConfig);
        await dispatchOutboundWebhook({
          url: config.url,
          secret: config.secret || undefined,
          payload: {
            event: "flow.webhook",
            ruleId: rule.id,
            accountId: account.id,
            executionId: execution.id,
            recipientId: execution.recipientId,
            recipientUsername: execution.recipientUsername,
            stepOrder: step.order,
            context,
            timestamp: new Date().toISOString(),
          },
        });
        break;
      }

      case "FOLLOW_UP_NUDGE": {
        const config = followUpNudgeStepConfigSchema.parse(rawConfig);
        if (!skipDelay && config.delayMinutes > 0) {
          await prisma.flowExecution.update({
            where: { id: execution.id },
            data: {
              currentStepOrder: step.order,
              status: "DELAYED",
              awaitingField: null,
              contextJson: JSON.stringify(context),
              resumeAt: new Date(Date.now() + config.delayMinutes * 60_000),
            },
          });
          return "DELAYED";
        }

        const existingClick = await prisma.trackedLinkClick.findFirst({
          where: {
            recipientId: execution.recipientId,
            trackedLink: { ruleId: rule.id },
          },
          select: { id: true },
        });

        if (!existingClick && !isSimulated) {
          await sendSocialDm(account, {
            accessToken: token(),
            recipientId: execution.recipientId,
            message: renderTemplate(
              config.message,
              execution.recipientUsername,
              context
            ),
            buttonTitle: config.buttonTitle?.trim() || null,
            buttonUrl: config.buttonUrl?.trim() || null,
          });
        }
        break;
      }

      case "SEND_EMAIL": {
        const config = sendEmailStepConfigSchema.parse(rawConfig);
        const contact = await prisma.contact.findUnique({
          where: {
            accountId_igUserId: {
              accountId: account.id,
              igUserId: execution.recipientId,
            },
          },
        });

        const contactCustomFields = parseJsonObject(contact?.customFieldsJson);
        const fromContext =
          typeof context[config.toField] === "string"
            ? String(context[config.toField]).trim()
            : "";
        const fromCustom =
          typeof contactCustomFields[config.toField] === "string"
            ? String(contactCustomFields[config.toField]).trim()
            : "";
        const rawCandidate =
          fromContext || fromCustom || contact?.email?.trim() || "";

        const validTo = z.string().email().safeParse(rawCandidate);
        const to = validTo.success ? validTo.data : null;

        const variables: Record<string, string | null | undefined> = {
          username: contact?.username || execution.recipientUsername || undefined,
          name: contact?.name || undefined,
          email: contact?.email || to || undefined,
          phone: contact?.phone || undefined,
        };
        for (const [k, v] of Object.entries(contactCustomFields)) {
          if (v !== null && v !== undefined && typeof v !== "object") {
            variables[k] = String(v);
          }
        }
        for (const [k, v] of Object.entries(context)) {
          if (v !== null && v !== undefined && typeof v !== "object") {
            variables[k] = String(v);
          }
        }

        let emailSucceeded = false;
        if (to) {
          const res = await sendByokSmtpEmail({
            accountId: account.id,
            to,
            subject: config.subject,
            emailMode: config.emailMode,
            templateStyle: config.templateStyle,
            body: config.body,
            htmlBody: config.htmlBody,
            headerTitle: config.headerTitle,
            brandColor: config.brandColor,
            ctaLabel: config.ctaLabel,
            ctaUrl: config.ctaUrl,
            footerText: config.footerText,
            variables,
            isSimulated,
          });
          emailSucceeded = res.ok;

          await prisma.dmJob
            .create({
              data: {
                accountId: account.id,
                ruleId: rule.id,
                eventKey: `email:${execution.id}:${step.order}`,
                triggerType: "EMAIL_SENT",
                recipientId: execution.recipientId,
                recipientUsername: execution.recipientUsername,
                dmMessage: `[Email] ${config.subject}`,
                status: res.ok ? "SENT" : "FAILED",
                attempts: 1,
                sentAt: res.ok ? new Date() : null,
                errorMessage: res.error || null,
              },
            })
            .catch(() => undefined);
        }

        if (!emailSucceeded && config.fallbackDmMessage?.trim() && !isSimulated) {
          try {
            await sendSocialDm(account, {
              accessToken: token(),
              recipientId: execution.recipientId,
              message: renderTemplate(
                config.fallbackDmMessage.trim(),
                execution.recipientUsername,
                context
              ),
            });
          } catch (err) {
            console.warn("Flow email fallback DM warning:", err);
          }
        }
        break;
      }

      case "RULE_SETTINGS":
        break;

      case "ACTION": {
        const config = actionStepConfigSchema.parse(rawConfig);
        const existingContact = await prisma.contact.findUnique({
          where: {
            accountId_igUserId: {
              accountId: account.id,
              igUserId: execution.recipientId,
            },
          },
        });
        const existingTags = parseJsonStringArray(existingContact?.tagsJson);
        const removeSet = new Set(
          (config.removeTags || []).map((t) => t.trim().toLowerCase())
        );
        const mergedTags = Array.from(
          new Set([
            ...existingTags.filter((t) => !removeSet.has(t.trim().toLowerCase())),
            ...(config.addTags || []).map((t) => t.trim()).filter(Boolean),
            ...(config.notifyLiveChat ? ["needs-human"] : []),
          ])
        );
        const existingCustom = parseJsonObject(existingContact?.customFieldsJson);
        if (config.setCustomFieldKey?.trim()) {
          const val = renderTemplate(
            config.setCustomFieldValue || "",
            execution.recipientUsername,
            context
          );
          existingCustom[config.setCustomFieldKey.trim()] = val;
          context[config.setCustomFieldKey.trim()] = val;
        }
        if (config.pauseBotMinutes && config.pauseBotMinutes > 0) {
          existingCustom._botPausedUntil = new Date(
            Date.now() + config.pauseBotMinutes * 60_000
          ).toISOString();
        }
        if (config.notifyLiveChat) {
          existingCustom._inboxUnread = true;
        }
        await prisma.contact.upsert({
          where: {
            accountId_igUserId: {
              accountId: account.id,
              igUserId: execution.recipientId,
            },
          },
          update: {
            tagsJson: JSON.stringify(mergedTags),
            customFieldsJson: JSON.stringify(existingCustom),
            lastInteractionAt: new Date(),
          },
          create: {
            accountId: account.id,
            igUserId: execution.recipientId,
            username: execution.recipientUsername || null,
            tagsJson: JSON.stringify(mergedTags),
            customFieldsJson: JSON.stringify(existingCustom),
          },
        });

        if (!isSimulated && config.preset === "GOOGLE_SHEETS" && config.destinationUrl?.trim()) {
          await dispatchOutboundWebhook({
            url: config.destinationUrl.trim(),
            payload: {
              source: "autodm-studio",
              preset: "GOOGLE_SHEETS",
              ruleId: rule.id,
              username: execution.recipientUsername || "",
              email: existingContact?.email || String(context.email || ""),
              phone: existingContact?.phone || String(context.phone || ""),
              name: existingContact?.name || String(context.name || ""),
              tags: mergedTags.join(", "),
              variant: String(context.splitVariant || ""),
              timestamp: new Date().toISOString(),
            },
          }).catch((err) => console.warn("Google Sheets preset warning:", err));
        } else if (!isSimulated && config.preset === "KLAVIYO" && config.apiKey?.trim()) {
          const email = (
            existingContact?.email || String(context.email || "")
          ).trim();
          const rawPhone = (
            existingContact?.phone || String(context.phone || "")
          ).trim();
          const phoneNumber = /^\+\d{7,15}$/.test(rawPhone)
            ? rawPhone
            : undefined;
          if (email || phoneNumber) {
            const attributes: Record<string, unknown> = {
              first_name: existingContact?.name || undefined,
              properties: {
                instagram_handle: execution.recipientUsername || undefined,
                autodm_tags: mergedTags,
                autodm_variant: context.splitVariant || undefined,
              },
            };
            if (email) attributes.email = email;
            if (phoneNumber) attributes.phone_number = phoneNumber;

            try {
              const res = await fetch(
                "https://a.klaviyo.com/api/profile-import/",
                {
                  method: "POST",
                  headers: {
                    Authorization: `Klaviyo-API-Key ${config.apiKey.trim()}`,
                    revision: "2024-10-15",
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    data: {
                      type: "profile",
                      attributes,
                    },
                  }),
                  signal: AbortSignal.timeout(10_000),
                }
              );
              if (!res.ok) {
                console.warn(`Klaviyo profile-import HTTP ${res.status}`);
              }
            } catch (err) {
              console.warn("Klaviyo sync warning:", err);
            }
          }
        }
        break;
      }

      case "SPLIT_TEST": {
        const config = splitTestStepConfigSchema.parse(rawConfig);
        const totalWeight = config.variants.reduce((sum, v) => sum + v.weight, 0);
        let roll = Math.random() * Math.max(1, totalWeight);
        let chosen = config.variants[0];
        for (const variant of config.variants) {
          roll -= variant.weight;
          if (roll <= 0) {
            chosen = variant;
            break;
          }
        }
        context.splitVariant = chosen.key;
        const msgText = renderTemplate(
          chosen.message,
          execution.recipientUsername,
          context
        );
        if (!isSimulated) {
          await sendSocialDm(account, {
            accessToken: token(),
            recipientId: execution.recipientId,
            message: msgText,
            buttonTitle: chosen.buttonTitle?.trim() || null,
            buttonUrl: chosen.buttonUrl?.trim() || null,
          });
        }
        await prisma.dmJob
          .create({
            data: {
              accountId: account.id,
              ruleId: rule.id,
              eventKey: `split:${execution.id}:${step.order}:${chosen.key}`,
              triggerType: "SPLIT_TEST",
              recipientId: execution.recipientId,
              recipientUsername: execution.recipientUsername,
              triggerText: `SPLIT:${chosen.key}`,
              dmMessage: msgText,
              buttonTitle: chosen.buttonTitle?.trim() || null,
              buttonUrl: chosen.buttonUrl?.trim() || null,
              status: "SENT",
              attempts: 1,
              sentAt: new Date(),
            },
          })
          .catch(() => undefined);
        break;
      }

      case "MEDIA": {
        const config = mediaStepConfigSchema.parse(rawConfig);
        if (!isSimulated) {
          await sendSocialMediaAttachment(account, {
            accessToken: token(),
            recipientId: execution.recipientId,
            mediaType: config.mediaType,
            url: config.url,
          });
          if (config.caption?.trim()) {
            await sendSocialDm(account, {
              accessToken: token(),
              recipientId: execution.recipientId,
              message: renderTemplate(
                config.caption.trim(),
                execution.recipientUsername,
                context
              ),
            });
          }
        }
        break;
      }

      default:
        break;
    }
  }

  const lastOrder = steps.length > 0 ? steps[steps.length - 1].order + 1 : 0;
  await prisma.flowExecution.update({
    where: { id: execution.id },
    data: {
      currentStepOrder: lastOrder,
      status: "COMPLETED",
      awaitingField: null,
      contextJson: JSON.stringify(context),
      resumeAt: null,
    },
  });
  return "COMPLETED";
}

export async function startFlowExecution(params: {
  account: InstagramAccount;
  rule: AutomationRule;
  recipientId: string;
  recipientUsername?: string | null;
}): Promise<{
  started: boolean;
  executionId?: string;
  status?: "DELAYED" | "WAITING_INPUT" | "COMPLETED" | "FAILED";
  error?: string;
}> {
  const steps = await prisma.automationStep.findMany({
    where: { ruleId: params.rule.id },
    orderBy: { order: "asc" },
  });

  if (steps.length === 0) {
    return { started: false };
  }

  const existingActive = await prisma.flowExecution.findFirst({
    where: {
      accountId: params.account.id,
      ruleId: params.rule.id,
      recipientId: params.recipientId,
      status: { in: ["ACTIVE", "WAITING_INPUT", "DELAYED"] }
    }
  });
  if (existingActive) return { started: false };

  const execution = await prisma.flowExecution.create({
    data: {
      accountId: params.account.id,
      ruleId: params.rule.id,
      recipientId: params.recipientId,
      recipientUsername: params.recipientUsername || null,
      currentStepOrder: steps[0].order,
      status: "ACTIVE",
      contextJson: "{}",
    },
  });

  try {
    const status = await runStepsFrom({
      execution,
      account: params.account,
      rule: params.rule,
      steps,
      startIndex: 0,
      context: {},
    });
    return { started: true, executionId: execution.id, status };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await prisma.flowExecution.update({
      where: { id: execution.id },
      data: { status: "FAILED", resumeAt: null, awaitingField: null },
    });
    return {
      started: true,
      executionId: execution.id,
      status: "FAILED",
      error: msg,
    };
  }
}

export async function handleFlowReply(params: {
  account: InstagramAccount;
  recipientId: string;
  text: string;
}): Promise<boolean> {
  const execution = await prisma.flowExecution.findFirst({
    where: {
      accountId: params.account.id,
      recipientId: params.recipientId,
      status: "WAITING_INPUT",
    },
    orderBy: { updatedAt: "desc" },
    include: { rule: true },
  });

  if (!execution) {
    return false;
  }

  const steps = await prisma.automationStep.findMany({
    where: { ruleId: execution.ruleId },
    orderBy: { order: "asc" },
  });

  const currentIndex = steps.findIndex(
    (step) => step.order === execution.currentStepOrder
  );
  if (currentIndex === -1) {
    await prisma.flowExecution.update({
      where: { id: execution.id },
      data: { status: "FAILED", awaitingField: null },
    });
    return false;
  }

  const currentStep = steps[currentIndex];
  if (currentStep.stepType === "AI_AGENT") {
    const config = aiAgentStepConfigSchema.parse(
      parseJsonObject(currentStep.configJson)
    );
    const context = parseJsonObject(execution.contextJson);
    const turnsDone = Number(context._aiStepTurns || 0) + 1;
    context._aiStepTurns = turnsDone;
    context.lastResponse = params.text.trim();

    const aiRes = await runAiFlowTurn({
      account: params.account,
      recipientId: params.recipientId,
      userMessage: params.text,
      mode: config.mode,
      goalPrompt: config.goalPrompt,
      collectField: config.collectField,
      customFieldKey: config.customFieldKey,
      useGlobalVoice: config.useGlobalVoice,
      toneOverride: config.toneOverride,
      stepKnowledge: config.stepKnowledge,
      handoffOnEscalation: config.handoffOnEscalation,
    });
    if (aiRes.capturedValue) {
      const storeKey =
        config.collectField === "CUSTOM" && config.customFieldKey
          ? config.customFieldKey
          : config.collectField.toLowerCase();
      context[storeKey] = aiRes.capturedValue;
    }

    if (aiRes.ok && aiRes.reply) {
      if (!isSimulatedRecipient(params.recipientId)) {
        try {
          await sendSocialDm(params.account, {
            accessToken: getAccessToken(params.account),
            recipientId: params.recipientId,
            message: aiRes.reply,
          });
        } catch (err) {
          console.warn("Flow AI reply send warning:", err);
        }
      }
      await prisma.dmJob
        .create({
          data: {
            accountId: params.account.id,
            ruleId: execution.ruleId,
            eventKey: `flow_ai:${execution.id}:${turnsDone}`,
            triggerType: "AI_AGENT",
            recipientId: params.recipientId,
            recipientUsername: execution.recipientUsername,
            triggerText: params.text.slice(0, 1000),
            dmMessage: aiRes.reply,
            status: "SENT",
            attempts: 1,
            sentAt: new Date(),
          },
        })
        .catch(() => undefined);
    }

    if (aiRes.handoff) {
      await prisma.flowExecution.update({
        where: { id: execution.id },
        data: {
          status: "COMPLETED",
          awaitingField: null,
          resumeAt: null,
          contextJson: JSON.stringify(context),
        },
      });
      return true;
    }

    const goalSatisfied =
      (config.collectField !== "NONE" && Boolean(aiRes.capturedField)) ||
      turnsDone >= config.maxTurns ||
      !aiRes.ok;

    if (!goalSatisfied) {
      await prisma.flowExecution.update({
        where: { id: execution.id },
        data: {
          contextJson: JSON.stringify(context),
          updatedAt: new Date(),
        },
      });
      return true;
    }

    try {
      await runStepsFrom({
        execution,
        account: params.account,
        rule: execution.rule,
        steps,
        startIndex: currentIndex + 1,
        context,
      });
    } catch (err) {
      console.error("Flow AI resume error:", err);
      await prisma.flowExecution.update({
        where: { id: execution.id },
        data: {
          status: "FAILED",
          awaitingField: null,
          resumeAt: null,
          contextJson: JSON.stringify(context),
        },
      });
    }
    return true;
  }

  if (currentStep.stepType !== "WAIT_FOR_INPUT") {
    await prisma.flowExecution.update({
      where: { id: execution.id },
      data: { status: "FAILED", awaitingField: null },
    });
    return false;
  }

  const config = waitForInputStepConfigSchema.parse(
    parseJsonObject(currentStep.configJson)
  );
  const field = config.field;
  const extracted = extractLeadData(params.text);

  let captured: string | undefined;
  let invalidOverrideMessage: string | undefined;
  if (field === "email") {
    if (extracted.email) {
      const check = await verifyEmailAddress(extracted.email);
      if (check.valid && check.normalized) {
        captured = check.normalized;
      } else {
        invalidOverrideMessage = check.userMessage;
      }
    }
  } else if (field === "phone") {
    captured = extracted.phone;
  } else {
    const trimmed = params.text.trim();
    captured = trimmed.length > 0 ? trimmed : undefined;
  }

  if (!captured) {
    const retryMsg =
      invalidOverrideMessage ||
      config.invalidPrompt?.trim() ||
      DEFAULT_INVALID_PROMPTS[field];

    if (!isSimulatedRecipient(params.recipientId)) {
      try {
        await sendSocialDm(params.account, {
          accessToken: getAccessToken(params.account),
          recipientId: params.recipientId,
          message: retryMsg,
        });
      } catch (err) {
        console.warn("Flow invalid prompt send warning:", err);
      }
    }

    await prisma.dmJob
      .create({
        data: {
          accountId: params.account.id,
          ruleId: execution.ruleId,
          eventKey: `flow_retry:${execution.id}:${currentStep.order}:${Date.now()}`,
          triggerType: "FLOW_RETRY",
          recipientId: params.recipientId,
          recipientUsername: execution.recipientUsername,
          triggerText: params.text.slice(0, 1000),
          dmMessage: retryMsg,
          status: "SENT",
          attempts: 1,
          sentAt: new Date(),
        },
      })
      .catch(() => undefined);

    return true;
  }

  const context = parseJsonObject(execution.contextJson);
  const customKey =
    field === "custom"
      ? config.customFieldKey?.trim() || `step_${currentStep.order}`
      : null;

  if (field === "custom" && customKey) {
    context[customKey] = captured;
  } else {
    context[field] = captured;
  }
  context.lastResponse = captured;

  await upsertContact({
    accountId: params.account.id,
    igUserId: params.recipientId,
    username: execution.recipientUsername || undefined,
    name: field === "name" ? captured : undefined,
    email: field === "email" ? captured : undefined,
    phone: field === "phone" ? captured : undefined,
    customFields:
      field === "custom" && customKey
        ? { [customKey]: captured, lastResponse: captured }
        : field === "text"
          ? { [`step_${currentStep.order}`]: captured, lastResponse: captured }
          : undefined,
  });

  try {
    await runStepsFrom({
      execution,
      account: params.account,
      rule: execution.rule,
      steps,
      startIndex: currentIndex + 1,
      context,
    });
  } catch (err) {
    console.error("Flow resume error:", err);
    await prisma.flowExecution.update({
      where: { id: execution.id },
      data: {
        status: "FAILED",
        awaitingField: null,
        resumeAt: null,
        contextJson: JSON.stringify(context),
      },
    });
  }

  return true;
}

export async function processDueFlowExecutions(limit = 25): Promise<{
  processed: number;
  completed: number;
  expired: number;
  failed: number;
}> {
  const due = await prisma.flowExecution.findMany({
    where: {
      status: "DELAYED",
      resumeAt: { lte: new Date() },
    },
    orderBy: { resumeAt: "asc" },
    take: limit,
    include: { account: true, rule: true },
  });

  let processed = 0;
  let completed = 0;
  let expired = 0;
  let failed = 0;

  for (const execution of due) {
    processed += 1;

    try {
      const claim = await prisma.flowExecution.updateMany({
        where: { id: execution.id, status: "DELAYED" },
        data: { status: "ACTIVE" },
      });
      if (claim.count === 0) continue;

      const contact = await prisma.contact.findUnique({
        where: {
          accountId_igUserId: {
            accountId: execution.accountId,
            igUserId: execution.recipientId,
          },
        },
      });

      const tags = contact ? parseJsonStringArray(contact.tagsJson) : [];
      const customFields = contact ? parseJsonObject(contact.customFieldsJson) : {};
      const isPaused = customFields._botPausedUntil && new Date(String(customFields._botPausedUntil)) > new Date();

      const windowTimestamp = contact
        ? contact.lastInteractionAt
        : execution.createdAt;
      
      if (!isWithin24HourWindow(windowTimestamp) || tags.includes("opted-out") || isPaused) {
        await prisma.flowExecution.update({
          where: { id: execution.id },
          data: { status: "EXPIRED", resumeAt: null, awaitingField: null },
        });
        expired += 1;
        continue;
      }

      const steps = await prisma.automationStep.findMany({
        where: { ruleId: execution.ruleId },
        orderBy: { order: "asc" },
      });

      const startIndex = steps.findIndex(
        (step) => step.order >= execution.currentStepOrder
      );

      if (startIndex === -1) {
        await prisma.flowExecution.update({
          where: { id: execution.id },
          data: { status: "COMPLETED", resumeAt: null, awaitingField: null },
        });
        completed += 1;
        continue;
      }

      const context = parseJsonObject(execution.contextJson);
      const status = await runStepsFrom({
        execution,
        account: execution.account,
        rule: execution.rule,
        steps,
        startIndex,
        context,
        skipDelayForCurrent: true,
      });

      if (status === "COMPLETED") {
        completed += 1;
      }
    } catch (err) {
      console.error(`Flow execution ${execution.id} failed:`, err);
      await prisma.flowExecution.update({
        where: { id: execution.id },
        data: { status: "FAILED", resumeAt: null, awaitingField: null },
      });
      failed += 1;
    }
  }

  return { processed, completed, expired, failed };
}
