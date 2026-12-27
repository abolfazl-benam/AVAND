import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-helpers";
import { query } from "@/lib/db";
import { fa } from "@/lib/fa";
import StudentForm from "@/components/StudentForm";
import StudentCard, { type StudentListRow } from "@/components/StudentCard";

export default async function StudentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const students = await query<StudentListRow>(
    `select s.id, s.full_name, s.grade, s.subject, s.parent_phone,
            s.session_rate, s.notes, s.is_active,
            public.student_balance(s.id) as balance
     from public.students s
     where s.teacher_id = $1
     order by s.is_active desc, s.full_name asc`,
    [user.id]
  );

  const activeCount = students.filter((s) => s.is_active).length;

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{fa.students.title}</h1>
        <span className="text-xs text-stone-500">
          {activeCount.toLocaleString("fa-IR")} فعال
        </span>
      </div>

      <StudentForm mode="create" />

      {students.length === 0 ? (
        <div className="rounded-2xl border bg-white p-6 text-center text-sm text-stone-500">
          {fa.students.empty}
        </div>
      ) : (
        <div>
          {students.map((s) => (
            <StudentCard key={s.id} student={s} />
          ))}
        </div>
      )}
    </div>
  );
}