import { NextRequest, NextResponse } from "next/server";
import { sendTomorrowReminders } from "@/lib/reminder";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
 if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const r = await sendTomorrowReminders();
  return NextResponse.json(r);
}