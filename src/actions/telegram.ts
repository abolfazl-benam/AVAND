"use server";

import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { sendTomorrowReminders } from "@/lib/reminder";

export async function generateLinkCodeAction(): Promise<{
  ok: boolean;
  code?: string;
}> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };

  const code = String(Math.floor(100_000 + Math.random() * 900_000));
  await pool.query(
    `update public.profiles
     set telegram_link_code = $1,
         telegram_code_expires = now() + interval '15 minutes'
     where id = $2`,
    [code, user.id]
  );
  return { ok: true, code };
}

export async function disconnectTelegramAction(): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  await pool.query(
    "update public.profiles set telegram_chat_id = null where id = $1",
    [user.id]
  );
  return { ok: true };
}

export async function sendTestReminderAction(): Promise<{
  ok: boolean;
  sent: number;
  failed: number;
}> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, sent: 0, failed: 0 };
  const r = await sendTomorrowReminders(user.id);
  return { ok: true, sent: r.sent, failed: r.failed };
}