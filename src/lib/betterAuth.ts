import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP, twoFactor } from "better-auth/plugins";
import { prisma } from "./prisma";
import { sendSystemTemplateEmail } from "./mailer";

function cleanEnv(raw: string | undefined): string {
  return (raw || "").trim().replace(/^["']|["']$/g, "");
}

function getBetterAuthSecret(): string {
  const secret =
    cleanEnv(process.env.BETTER_AUTH_SECRET) ||
    cleanEnv(process.env.SIG_K1) ||
    cleanEnv(process.env.SESSION_SECRET);
  if (process.env.NODE_ENV === "production" && !secret) {
    throw new Error("BETTER_AUTH_SECRET or SIG_K1 must be set in production");
  }
  return secret || "dev-better-auth-secret-please-change-in-production";
}

function getBetterAuthBaseUrl(): string {
  const url =
    cleanEnv(process.env.BETTER_AUTH_URL) ||
    cleanEnv(process.env.NEXT_PUBLIC_APP_URL) ||
    "https://cylrc.in";
  return url.replace(/\/+$/, "");
}

const isProd = process.env.NODE_ENV === "production";
const baseUrl = getBetterAuthBaseUrl();

export const auth = betterAuth({
  appName: "cylrcDM Studio",
  baseURL: baseUrl,
  secret: getBetterAuthSecret(),
  database: prismaAdapter(prisma, {
    provider: "mysql",
  }),
  trustedOrigins: [
    "https://cylrc.in",
    "https://dm.cylrc.in",
    "https://staging-admin.cylrc.in",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ],
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "OWNER",
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            twoFactorEnabled: true,
          },
        }),
      },
      update: {
        before: async (data) => {
          if (data.emailVerified === true && typeof data.id === "string") {
            try {
              const existing = await prisma.user.findUnique({
                where: { id: data.id },
                select: { email: true, name: true, emailVerified: true },
              });
              if (existing && !existing.emailVerified) {
                const normalizedEmail = existing.email.trim().toLowerCase();
                await prisma.newsletterSubscriber
                  .upsert({
                    where: { email: normalizedEmail },
                    create: {
                      email: normalizedEmail,
                      name: existing.name || "",
                      source: "onboarding",
                      status: "subscribed",
                    },
                    update: {},
                  })
                  .catch(() => undefined);
                await sendSystemTemplateEmail("welcome", normalizedEmail, {
                  name: existing.name || "there",
                  url: `${baseUrl}/dashboard`,
                }).catch((err) =>
                  console.warn("[mailer] onboarding welcome email failed:", err)
                );
              }
            } catch {
              // Never block verification if onboarding email or newsletter upsert fails.
            }
          }
          return { data };
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    autoSignIn: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    async sendResetPassword({ user, url }) {
      await sendSystemTemplateEmail("reset-password", user.email, {
        name: user.name || "there",
        url,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for", "x-real-ip", "cf-connecting-ip"],
    },
    useSecureCookies: isProd,
    crossSubDomainCookies:
      isProd && baseUrl.includes("cylrc.in")
        ? {
            enabled: true,
            domain: ".cylrc.in",
          }
        : undefined,
  },
  plugins: [
    emailOTP({
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: false,
      otpLength: 6,
      expiresIn: 600,
      async sendVerificationOTP({ email, otp, type }) {
        if (type === "forget-password") {
          await sendSystemTemplateEmail("reset-password", email, {
            name: "there",
            code: otp,
            url: `${baseUrl}/login`,
          });
          return;
        }
        await sendSystemTemplateEmail("verify-email", email, {
          name: "there",
          code: otp,
          url: `${baseUrl}/login`,
        });
      },
    }),
    twoFactor({
      issuer: "cylrcDM Studio",
      otpOptions: {
        async sendOTP({ user, otp }) {
          await sendSystemTemplateEmail("verify-email", user.email, {
            name: user.name || "there",
            code: otp,
            url: `${baseUrl}/login`,
          });
        },
      },
    }),
  ],
});
