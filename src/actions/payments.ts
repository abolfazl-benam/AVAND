"use server";

import { revalidatePath } from "next/cache";
import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { toEnDigits } from "@/lib/date";

type Res = { ok: true } | { ok: false; error: string };

function parseAmount(raw: string | null): number | null {
  const clean = toEnDigits(String(raw || "")).replace(/[^\d]/g, "");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseCovers(raw: string | null): number | null {
  const clean = toEnDigits(String(raw || "")).replace(/[^\d]/g, "");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

export async function createPaymentAction(input: {
  studentId: string;
  amount: string;
  paidAt: string; // YYYY-MM-DD
  coversSessions: string;
  method: string;
  note?: string | null;
}): Promise<Res> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.paidAt)) {
    return { ok: false, error: "invalid_date" };
  }

  const amount = parseAmount(input.amount);
  if (!amount) return { ok: false, error: "invalid_amount" };

  const covers = parseCovers(input.coversSessions);
  if (!covers) return { ok: false, error: "invalid_covers" };

  const allowedMethods = ["cash", "card", "transfer"];
  const method = allowedMethods.includes(input.method) ? input.method : "cash";

  const owned = await pool.query(
    "select 1 from public.students where id = $1 and teacher_id = $2",
    [input.studentId, user.id]
  );
  if (!owned.rowCount) return { ok: false, error: "student_not_found" };

  await pool.query(
    `insert into public.payments
       (teacher_id, student_id, amount, paid_at, covers_sessions, method, note)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      user.id,
      input.studentId,
      amount,
      input.paidAt,
      covers,
      method,
      input.note?.trim() || null,
    ]
  );

  revalidatePath("/finance");
  revalidatePath("/students");
  revalidatePath("/");
  return { ok: true };
}

export async function deletePaymentAction(id: string): Promise<Res> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { rowCount } = await pool.query(
    "delete from public.payments where id = $1 and teacher_id = $2",
    [id, user.id]
  );
  if (!rowCount) return { ok: false, error: "not_found" };

  revalidatePath("/finance");
  revalidatePath("/students");
  return { ok: true };
}