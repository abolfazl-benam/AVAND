import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Users, Wallet } from "lucide-react";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import DaySessions, { type SessionRow } from "@/components/DaySessions";
import { startOfDay, endOfDay, isoDate, toFaDigits, formatJalaliWeekday } from "@/lib/date";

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
    <div className="mm-page">
      <header className="mm-page-heading">
        <div>
          <p>{fa.dashboard.title}</p>
          <h1>{fa.dashboard.greeting.replace("{name}", user.full_name)}</h1>
        </div>
        <span className="mm-date-chip">
          <CalendarDays size={18} aria-hidden="true" />
          {formatJalaliWeekday(now)}
        </span>
      </header>

      <div className="mm-kpis">
        <Stat num={todaySessions.length} label={fa.dashboard.todayCount} href="/calendar" icon="calendar" />
        <Stat num={stats.active_count} label={fa.dashboard.activeStudents} href="/students" icon="students" />
        <Stat num={stats.debtors_count} label={fa.dashboard.debtorsCount} href="/finance" icon="wallet" warn={stats.debtors_count > 0} />
      </div>

      <DaySessions
        date={isoDate(now)}
        sessions={sessionsForClient}
        students={activeStudents}
        title={fa.dashboard.todaysSessions}
      />
    </div>
  );
}

function Stat({
  num,
  label,
  href,
  icon,
  warn,
}: {
  num: number;
  label: string;
  href: string;
  icon: "calendar" | "students" | "wallet";
  warn?: boolean;
}) {
  const Icon = icon === "calendar" ? CalendarDays : icon === "students" ? Users : Wallet;
  return (
    <Link href={href} className={`mm-stat ${warn ? "is-warning" : ""}`}>
      <span className="mm-stat-icon"><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></span>
      <span className="mm-stat-value">{toFaDigits(num)}</span>
      <span className="mm-stat-label">{label}</span>
    </Link>
  );
}
