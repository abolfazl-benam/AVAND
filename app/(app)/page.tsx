import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import DaySessions, { type SessionRow } from "@/components/DaySessions";
import { startOfDay, endOfDay, isoDate, toFaDigits } from "@/lib/date";

interface RawTodaySession {
  id: string;
  student_id: string;
  starts_at: string | Date;
  duration_minutes: number;
  location: string | null;
  status: string;
  topics_covered: string | null;
  full_name: string;
}

interface StatsRow {
  active_count: number;
  debtors_count: number;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const todaySessions = await query<RawTodaySession>(
    `select s.id, s.student_id, s.starts_at, s.duration_minutes, s.location,
            s.status, s.topics_covered, st.full_name
     from public.sessions s
     join public.students st on st.id = s.student_id
     where s.teacher_id = $1
       and s.starts_at >= $2
       and s.starts_at <= $3
     order by s.starts_at`,
    [user.id, todayStart, todayEnd]
  );

  const activeStudents = await query<{ id: string; full_name: string }>(
    `select id, full_name
     from public.students
     where teacher_id = $1 and is_active
     order by full_name`,
    [user.id]
  );

  const statsRows = await query<StatsRow>(
    `select
       (select count(*) from public.students
        where teacher_id = $1 and is_active)::int as active_count,
       (select count(*) from public.students s
        where s.teacher_id = $1 and s.is_active
          and public.student_balance(s.id) < 0)::int as debtors_count`,
    [user.id]
  );

  const stats = statsRows[0] ?? { active_count: 0, debtors_count: 0 };

  const sessionsForClient: SessionRow[] = todaySessions.map((r) => ({
    id: r.id,
    student_id: r.student_id,
    full_name: r.full_name,
    starts_at: new Date(r.starts_at).toISOString(),
    duration_minutes: r.duration_minutes,
    location: r.location,
    status: r.status,
    topics_covered: r.topics_covered,
  }));

  return (
    <div className="mx-auto max-w-md px-4 pb-24 pt-6">
      <h1 className="mb-1 text-xl font-bold">{fa.dashboard.title}</h1>
      <p className="mb-5 text-xs text-gray-500">
        {fa.dashboard.todaysSessions}
      </p>

      <div className="mb-6 grid grid-cols-3 gap-2 text-center">
        <Stat num={todaySessions.length} label={fa.dashboard.todayCount} />
        <Stat num={stats.active_count} label={fa.dashboard.activeStudents} />
        <Stat
          num={stats.debtors_count}
          label={fa.dashboard.debtorsCount}
          warn={stats.debtors_count > 0}
        />
      </div>

      <DaySessions
        date={isoDate(now)}
        sessions={sessionsForClient}
        students={activeStudents}
      />
    </div>
  );
}

function Stat({
  num,
  label,
  warn,
}: {
  num: number;
  label: string;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border bg-white p-3 shadow-sm ${
        warn ? "border-red-300 bg-red-50" : ""
      }`}
    >
      <p className={`text-lg font-bold ${warn ? "text-red-700" : ""}`}>
        {toFaDigits(num)}
      </p>
      <p className="mt-0.5 text-[11px] text-gray-500">{label}</p>
    </div>
  );
}