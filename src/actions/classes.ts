"use server";

import { revalidatePath } from "next/cache";
import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { parseMoney } from "@/lib/money";

type Result = { ok: true; id?: string } | { ok: false; error: string };
function refreshClasses(id?: string) {
  revalidatePath("/");
  revalidatePath("/classes");
  revalidatePath("/calendar");
  revalidatePath("/finance");
  revalidatePath("/students");
  if (id) revalidatePath("/classes/" + id);
}
export async function createClassAction(form: FormData): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok:false,error:"unauthorized" };
  const name = String(form.get("name") ?? "").trim();
  const subject = String(form.get("subject") ?? "").trim();
  const rate = parseMoney(String(form.get("session_rate") ?? ""));
  if (!name || name.length>120 || subject.length>120) return { ok:false,error:"invalid_name" };
  if (rate === null) return { ok:false,error:"invalid_rate" };
  const { rows } = await pool.query(
    `insert into public.classes(teacher_id,name,subject,session_rate) values ($1,$2,$3,$4) returning id`,
    [user.id,name,subject||null,rate]
  );
  refreshClasses(rows[0].id);
  return { ok:true,id:rows[0].id };
}
export async function updateClassAction(form: FormData): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok:false,error:"unauthorized" };
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const subject = String(form.get("subject") ?? "").trim();
  if (!id || !name || name.length>120 || subject.length>120) return { ok:false,error:"invalid_name" };
  const { rowCount } = await pool.query(`update public.classes set name=$1,subject=$2 where id=$3 and teacher_id=$4`, [name,subject||null,id,user.id]);
  if (!rowCount) return { ok:false,error:"not_found" };
  refreshClasses(id);
  return { ok:true };
}
export async function setClassActiveAction(id:string, active:boolean): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok:false,error:"unauthorized" };
  const { rowCount } = await pool.query(`update public.classes set is_active=$1 where id=$2 and teacher_id=$3`,[active,id,user.id]);
  if (!rowCount) return { ok:false,error:"not_found" };
  refreshClasses(id);
  return { ok:true };
}
export async function addClassStudentAction(classId:string,studentId:string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok:false,error:"unauthorized" };
  const { rowCount } = await pool.query(
    `insert into public.class_students(class_id,student_id,teacher_id)
     select c.id,s.id,c.teacher_id from public.classes c join public.students s on s.teacher_id=c.teacher_id
     where c.id=$1 and s.id=$2 and c.teacher_id=$3 and c.is_active and s.is_active
     on conflict(class_id,student_id) do nothing`,[classId,studentId,user.id]);
  if (!rowCount) return { ok:false,error:"member_unavailable" };
  refreshClasses(classId);
  return { ok:true };
}
export async function removeClassStudentAction(classId:string,studentId:string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok:false,error:"unauthorized" };
  const { rowCount } = await pool.query(`delete from public.class_students where class_id=$1 and student_id=$2 and teacher_id=$3`,[classId,studentId,user.id]);
  if (!rowCount) return { ok:false,error:"not_found" };
  refreshClasses(classId);
  return { ok:true };
}
