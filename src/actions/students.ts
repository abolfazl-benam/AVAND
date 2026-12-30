"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth-helpers";
import { query } from "@/lib/db";

import { parseMoney } from "@/lib/money";
import { fa } from "@/lib/fa";
import { parseStudyField } from "@/lib/grades";

function parseRate(raw: FormDataEntryValue | null): number | null | "invalid" {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  return parseMoney(text, true) ?? "invalid";
}

export async function createStudentAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { error: "ابتدا وارد شوید" };

  const fullName = String(formData.get("full_name") || "").trim();
  if (!fullName) return { error: "نام دانش‌آموز الزامی است" };

  const rate = parseRate(formData.get("session_rate"));
  if (rate === "invalid") return { error: fa.finance.invalidRate };
  const grade = String(formData.get("grade") || "").trim();
  const field = parseStudyField(String(formData.get("study_field") || ""), grade);
  if (field === "invalid") return { error: fa.students.invalidStudyField };

  const allowed = await query<{ allowed: boolean }>(
    `select public.can_add_student($1) as allowed`,
    [user.id]
  );
  if (!allowed[0]?.allowed) {
    return { error: "محدودیت پلن رایگان: بیش از ۵ دانش‌آموز فعال مجاز نیست" };
  }

  await query(
    `insert into public.students
      (teacher_id, full_name, grade, study_field, subject, parent_phone, session_rate, notes)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      user.id,
      fullName,
      grade || null,
      field,
      String(formData.get("subject") || "").trim() || null,
      String(formData.get("parent_phone") || "").trim() || null,
      rate,
      String(formData.get("notes") || "").trim() || null,
    ]
  );

  revalidatePath("/students");
  return { success: true };
}

export async function updateStudentAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { error: "ابتدا وارد شوید" };

  const id = String(formData.get("id") || "");
  const fullName = String(formData.get("full_name") || "").trim();
  if (!id || !fullName) return { error: "اطلاعات ناقص است" };

  const rate = parseRate(formData.get("session_rate"));
  if (rate === "invalid") return { error: fa.finance.invalidRate };
  const grade = String(formData.get("grade") || "").trim();
  const field = parseStudyField(String(formData.get("study_field") || ""), grade);
  if (field === "invalid") return { error: fa.students.invalidStudyField };

  const rows = await query<{ id: string }>(
    `update public.students
     set full_name=$1, grade=$2, study_field=$3, subject=$4, parent_phone=$5, session_rate=$6, notes=$7
     where id=$8 and teacher_id=$9
     returning id`,
    [
      fullName,
      grade || null,
      field,
      String(formData.get("subject") || "").trim() || null,
      String(formData.get("parent_phone") || "").trim() || null,
      rate,
      String(formData.get("notes") || "").trim() || null,
      id,
      user.id,
    ]
  );

  if (rows.length === 0) return { error: "دانش‌آموز یافت نشد" };

  revalidatePath("/students");
  return { success: true };
}

export async function toggleStudentActiveAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const id = String(formData.get("id") || "");
  const nextActive = String(formData.get("next_active") || "") === "true";
  if (!id) return;

  if (nextActive) {
    const allowed = await query<{ allowed: boolean }>(
      `select public.can_add_student($1) as allowed`,
      [user.id]
    );
    if (!allowed[0]?.allowed) return;
  }

  await query(
    `update public.students set is_active=$1 where id=$2 and teacher_id=$3`,
    [nextActive, id, user.id]
  );

  revalidatePath("/students");
}

export async function deleteStudentAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const id = String(formData.get("id") || "");
  if (!id) return;

  await query(
    `delete from public.students where id=$1 and teacher_id=$2`,
    [id, user.id]
  );

  revalidatePath("/students");
}