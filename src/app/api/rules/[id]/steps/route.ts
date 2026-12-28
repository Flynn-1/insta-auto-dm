import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import { automationStepInputSchema } from "@/lib/flows";

export const dynamic = "force-dynamic";

const putStepsSchema = z.object({
  steps: z.array(automationStepInputSchema).max(50),
});

function parseConfig(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isDemoUser(user)) {
    return NextResponse.json({ steps: [] });
  }

  const { id } = await context.params;
  const rule = await prisma.automationRule.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!rule) {
    return NextResponse.json({ error: "Rule not found" }, { status: 404 });
  }

  const rows = await prisma.automationStep.findMany({
    where: { ruleId: id },
    orderBy: { order: "asc" },
  });

  return NextResponse.json({
    steps: rows.map((row) => ({
      id: row.id,
      ruleId: row.ruleId,
      order: row.order,
      stepType: row.stepType,
      config: parseConfig(row.configJson),
    })),
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = putStepsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const normalized = parsed.data.steps.map((step, index) => ({
    order: index,
    stepType: step.stepType,
    config: step.config,
  }));

  if (isDemoUser(user)) {
    return NextResponse.json({
      steps: normalized.map((step) => ({
        id: `demo_step_${id}_${step.order}`,
        ruleId: id,
        order: step.order,
        stepType: step.stepType,
        config: step.config,
      })),
    });
  }

  const rule = await prisma.automationRule.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!rule) {
    return NextResponse.json({ error: "Rule not found" }, { status: 404 });
  }

  const saved = await prisma.$transaction(async (tx) => {
    await tx.automationStep.deleteMany({ where: { ruleId: id } });
    if (normalized.length > 0) {
      await tx.automationStep.createMany({
        data: normalized.map((step) => ({
          ruleId: id,
          order: step.order,
          stepType: step.stepType,
          configJson: JSON.stringify(step.config),
        })),
      });
    }
    return tx.automationStep.findMany({
      where: { ruleId: id },
      orderBy: { order: "asc" },
    });
  });

  return NextResponse.json({
    steps: saved.map((row) => ({
      id: row.id,
      ruleId: row.ruleId,
      order: row.order,
      stepType: row.stepType,
      config: parseConfig(row.configJson),
    })),
  });
}
