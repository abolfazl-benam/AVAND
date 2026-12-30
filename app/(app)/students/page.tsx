import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth-helpers";
import { query } from "@/lib/db";
import { fa } from "@/lib/fa";
import StudentForm from "@/components/StudentForm";
import StudentCard, { type StudentListRow } from "@/components/StudentCard";

export default async function StudentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const students = await query<StudentListRow>(
    `select s.id, s.full_name, s.grade, s.study_field, s.subject, s.parent_phone,
            s.session_rate, s.notes, s.is_active,
            f.private_balance as balance, f.debt_sessions, f.debt_amount,
            f.group_debt_sessions, f.group_credit_sessions
     from public.students s join public.student_finance_summary f on f.student_id=s.id and f.teacher_id=s.teacher_id
     where s.teacher_id = $1
     order by s.is_active desc, s.full_name asc`,
    [user.id]
  );

  const activeCount = students.filter((s) => s.is_active).length;

  return (
    <div className="mm-page">
      <header className="mm-page-heading">
        <div>
          <h1>{fa.students.title}</h1>
          <p>{activeCount.toLocaleString("fa-IR")} {fa.dashboard.activeStudents}</p>
        </div>
      </header>

      <div className="mm-students-layout">
        <StudentForm mode="create" />
        {students.length === 0 ? (
          <div className="mm-surface mm-empty">
            <span className="mm-empty-icon"><Users size={26} aria-hidden="true" /></span>
            <p className="mm-empty-title">{fa.students.empty}</p>
          </div>
        ) : (
          <div className="mm-student-grid">
            {students.map((s) => (
              <StudentCard key={s.id} student={s} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
