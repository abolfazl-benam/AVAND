"use server";

import { revalidatePath } from "next/cache";
import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { toEnDigits, validIsoDate } from "@/lib/date";
import { parseMoney } from "@/lib/money";
import { validGroupPayment } from "@/lib/group-rules";

type Res = { ok: true } | { ok: false; error: string };

function parseCovers(raw: string | null): number | null {
  const clean = toEnDigits(String(raw || "")).trim();
  if (!/^\d+$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isSafeInteger(n) && n >= 1 && n <= 2147483647 ? n : null;
}

export async function createPaymentAction(input: {
  studentId: string;
  classId?: string;
  amount: string;
  paidAt: string; // YYYY-MM-DD
  coversSessions: string;
  method: string;
  note?: string | null;
}): Promise<Res> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };

  if (!validIsoDate(input.paidAt)) {
    return { ok: false, error: "invalid_date" };
  }

  const amount = parseMoney(input.amount);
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
  if (input.classId) {
    const account = await pool.query(
      `select session_rate from public.student_class_accounts
       where teacher_id=$1 and student_id=$2 and class_id=$3`,
      [user.id,input.studentId,input.classId]
    );
    if (!account.rowCount) return {ok:false,error:"invalid_account"};
    if (!validGroupPayment(Number(account.rows[0].session_rate),covers,amount)) {
      return {ok:false,error:"group_amount_mismatch"};
    }
  }

  await pool.query(
    `insert into public.payments
       (teacher_id, student_id, amount, paid_at, covers_sessions, method, note, class_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      user.id,
      input.studentId,
      amount,
      input.paidAt,
      covers,
      method,
      input.note?.trim() || null,
      input.classId || null,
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