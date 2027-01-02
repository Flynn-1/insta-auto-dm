import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendSystemTemplateEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(191),
  name: z.string().trim().max(120).optional().default(""),
  source: z.enum(["footer", "onboarding"]).optional().default("footer"),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const { email, name, source } = parsed.data;

  try {
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email },
      select: { id: true, status: true },
    });

    await prisma.newsletterSubscriber.upsert({
      where: { email },
      create: {
        email,
        name,
        source,
        status: "subscribed",
      },
      update: {
        status: "subscribed",
        ...(name ? { name } : {}),
      },
    });

    const shouldSendWelcome = !existing || existing.status !== "subscribed";
    if (shouldSendWelcome) {
      await sendSystemTemplateEmail(
        source === "onboarding" ? "welcome" : "newsletter-welcome",
        email,
        {
          name: name || "there",
          url: source === "onboarding" ? "https://dm.cylrc.in/dashboard" : "https://cylrc.in",
        }
      ).catch((err) => {
        console.warn("[newsletter] welcome email failed:", err);
      });
    }

    return NextResponse.json({
      ok: true,
      alreadySubscribed: Boolean(existing && existing.status === "subscribed"),
      message:
        existing && existing.status === "subscribed"
          ? "You're already subscribed! Watch your inbox for our next playbook."
          : "You're in! Check your inbox for our welcome email.",
    });
  } catch (err) {
    console.error("Newsletter subscribe error:", err);
    return NextResponse.json(
      { error: "Could not subscribe right now. Please try again." },
      { status: 500 }
    );
  }
}
