import { toNextJsHandler } from "better-auth/next-js";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/betterAuth";

export const dynamic = "force-dynamic";

const handler = toNextJsHandler(auth);

function formatErr(err: unknown): string {
  if (err instanceof Error) return err.stack || err.message;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

export async function GET(req: NextRequest) {
  try {
    return await handler.GET(req);
  } catch (err) {
    console.error(`[better-auth GET error] ${formatErr(err)}`);
    return NextResponse.json(
      { error: "Authentication service error." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    return await handler.POST(req);
  } catch (err) {
    console.error(`[better-auth POST error] ${formatErr(err)}`);
    return NextResponse.json(
      { error: "Authentication service error." },
      { status: 500 }
    );
  }
}
