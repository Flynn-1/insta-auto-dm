import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(191),
  name: z.string().trim().max(120).optional().default(""),
  source: z.enum(["footer", "onboarding", "admin"]).optional().default("admin"),
});

const patchSchema = z.object({
  id: z.string().min(1).max(191),
  status: z.enum(["subscribed", "unsubscribed"]),
});

const deleteSchema = z.object({
  id: z.string().min(1).max(191),
});

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const subscribers = await prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: "desc" },
      take: 1000,
    });
    const subscribedCount = subscribers.filter(
      (s) => s.status === "subscribed"
    ).length;
    const footerCount = subscribers.filter((s) => s.source === "footer").length;
    const onboardingCount = subscribers.filter(
      (s) => s.source === "onboarding"
    ).length;

    return NextResponse.json({
      subscribers,
      stats: {
        total: subscribers.length,
        subscribed: subscribedCount,
        unsubscribed: subscribers.length - subscribedCount,
        footer: footerCount,
        onboarding: onboardingCount,
      },
    });
  } catch (err) {
    console.error("Admin newsletter GET error:", err);
    return NextResponse.json(
      {
        error:
          "NewsletterSubscriber table not found yet. Run the SQL migration in phpMyAdmin.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  try {
    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email },
      create: {
        email: parsed.data.email,
        name: parsed.data.name,
        source: parsed.data.source,
        status: "subscribed",
      },
      update: {
        status: "subscribed",
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
      },
    });
    return NextResponse.json({
      ok: true,
      subscriber,
      message: `Added ${subscriber.email}.`,
    });
  } catch (err) {
    console.error("Admin newsletter POST error:", err);
    return NextResponse.json(
      { error: "Unable to add subscriber." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    await prisma.newsletterSubscriber.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status },
    });
    return NextResponse.json({
      ok: true,
      message: `Updated status to ${parsed.data.status}.`,
    });
  } catch (err) {
    console.error("Admin newsletter PATCH error:", err);
    return NextResponse.json(
      { error: "Unable to update subscriber." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
  }

  try {
    await prisma.newsletterSubscriber.delete({
      where: { id: parsed.data.id },
    });
    return NextResponse.json({ ok: true, message: "Subscriber deleted." });
  } catch (err) {
    console.error("Admin newsletter DELETE error:", err);
    return NextResponse.json(
      { error: "Unable to delete subscriber." },
      { status: 500 }
    );
  }
}
