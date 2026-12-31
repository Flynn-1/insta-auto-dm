import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import { triggerAutomationForContact } from "@/lib/inbox";

export const dynamic = "force-dynamic";

const triggerSchema = z.object({
  contactId: z.string().min(1).max(128),
  ruleId: z.string().min(1).max(128),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = triggerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid contactId and ruleId." },
      { status: 400 }
    );
  }

  try {
    const result = await triggerAutomationForContact({
      isDemo: isDemoUser(user),
      userId: user.id,
      contactId: parsed.data.contactId,
      ruleId: parsed.data.ruleId,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Could not trigger automation." },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to trigger automation.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
