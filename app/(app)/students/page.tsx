import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-helpers";
import { query } from "@/lib/db";
import { fa } from "@/lib/fa";
import StudentForm from "@/components/StudentForm";
import {
  deleteStudentAction,
  toggleStudentActiveAction,
} from "@/actions/students";

interface StudentListRow {
  id: string;
  full_name: string;
  grade: string | null;
  subject: string | null;
  parent_phone: string | null;
  session_rate: string | null;
  notes: string | null;
  is_active: boolean;
  balance: number | string;
}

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
    <div className="mx-auto max-w-md space-y-4 p-4">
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
        <div className="space-y-3">
          {students.map((s) => {
            const balance = Number(s.balance || 0);
            const rate = s.session_rate ? Number(s.session_rate) : 0;

            const balanceLabel =
              balance < 0
                ? `بدهکار (${Math.abs(balance).toLocaleString("fa-IR")} جلسه)`
                : balance > 0
                ? `اعتبار (${balance.toLocaleString("fa-IR")} جلسه)`
                : "تسویه";

            const balanceClass =
              balance < 0
                ? "bg-red-50 text-red-700"
                : "bg-emerald-50 text-emerald-700";

            return (
              <div
                key={s.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm ${
                  !s.is_active ? "opacity-60" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/students/${s.id}`} className="font-bold hover:underline">{s.full_name}
                    </Link>
                    <div className="text-xs text-stone-500">
                      {[s.grade, s.subject].filter(Boolean).join(" • ") ||
                        "بدون پایه/درس"}
                    </div>
                    {s.parent_phone && (
                      <div className="mt-0.5 text-xs text-stone-400" dir="ltr">
                        {s.parent_phone}
                      </div>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${balanceClass}`}
                  >
                    {balanceLabel}
                  </span>
                </div>

                {rate > 0 && (
                  <div className="mt-2 text-xs text-stone-500">
                    شهریه هر جلسه: {rate.toLocaleString("fa-IR")} تومان
                  </div>
                )}
                {s.notes && (
                  <div className="mt-1 text-xs text-stone-600">{s.notes}</div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StudentForm
                    mode="edit"
                    student={{
                      id: s.id,
                      full_name: s.full_name,
                      grade: s.grade || "",
                      subject: s.subject || "",
                      parent_phone: s.parent_phone || "",
                      session_rate: rate ? String(rate) : "",
                      notes: s.notes || "",
                    }}
                  />

                  <form action={toggleStudentActiveAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <input
                      type="hidden"
                      name="next_active"
                      value={s.is_active ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className="rounded-lg border px-2 py-1 text-xs text-stone-600"
                    >
                      {s.is_active ? fa.students.inactive : fa.students.active}
                    </button>
                  </form>

                  <form action={deleteStudentAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button
                      type="submit"
                      className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600"
                    >
                      {fa.delete}
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}