import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Users, Wallet, Clock, ChevronLeft } from "lucide-react";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import DaySessions, { type SessionRow } from "@/components/DaySessions";
import { startOfJalaliMonth, shiftJalaliMonth, isoDate, toFaDigits, formatJalaliWeekday, formatTimeTehran, formatToman, formatJalaliMonth, tehranIsoDate, tehranDateTime, parseIsoDate, addDays } from "@/lib/date";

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
  received: number | string;
  debt: number | string;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const now = new Date();
  const todayIso = tehranIsoDate(now);
  const today = parseIsoDate(todayIso);
  const todayStart = tehranDateTime(todayIso);
  const todayEnd = tehranDateTime(isoDate(addDays(today, 1)));
  const monthStart = startOfJalaliMonth(today);
  const monthNext = shiftJalaliMonth(monthStart, 1);

  const todaySessions = await query<RawTodaySession>(
    `select s.id, s.student_id, s.starts_at, s.duration_minutes, s.location,
            s.status, s.topics_covered, st.full_name
     from public.sessions s
     join public.students st on st.id = s.student_id
     where s.teacher_id = $1
       and s.starts_at >= $2
       and s.starts_at < $3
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

  const [statsRows, upcoming] = await Promise.all([
    query<StatsRow>(
      `select
        (select count(*) from public.students where teacher_id = $1 and is_active)::int as active_count,
        (select count(*) from public.students s where s.teacher_id = $1 and s.is_active
           and public.student_balance(s.id) < 0)::int as debtors_count,
        (select coalesce(sum(amount), 0) from public.payments
           where teacher_id = $1 and paid_at >= $2 and paid_at < $3) as received,
        (select coalesce(sum(greatest(0, -public.student_balance(s.id)) * coalesce(s.session_rate, 0)), 0)
           from public.students s where s.teacher_id = $1 and s.is_active) as debt`,
      [user.id, isoDate(monthStart), isoDate(monthNext)]
    ),
    query<{ starts_at: string | Date; full_name: string; student_id: string }>(
      `select s.starts_at, st.full_name, st.id as student_id from public.sessions s
       join public.students st on st.id = s.student_id
       where s.teacher_id = $1 and s.status = 'scheduled' and s.starts_at >= $2
       order by s.starts_at limit 1`, [user.id, now]
    ),
  ]);
  const stats = statsRows[0] ?? { active_count: 0, debtors_count: 0, received: 0, debt: 0 };
  const next = upcoming[0];
  const nextDate = next ? new Date(next.starts_at) : null;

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
          {formatJalaliWeekday(today)}
        </span>
      </header>

      <div className="mm-kpis">
        <Stat num={todaySessions.filter(s => s.status !== "canceled").length} label={fa.dashboard.todayCount} href="/calendar" icon="calendar" />
        <Stat num={stats.active_count} label={fa.dashboard.activeStudents} href="/students" icon="students" />
        <Stat num={stats.debtors_count} label={fa.dashboard.debtorsCount} href="/finance" icon="wallet" warn={stats.debtors_count > 0} />
      </div>

      <div className="mm-dashboard-body">
        <DaySessions date={todayIso} sessions={sessionsForClient} students={activeStudents} title={fa.dashboard.todaysSessions} />
        <aside className="mm-dashboard-summary">
          <section className="mm-next-card">
            <h2><Clock size={19} aria-hidden="true" />{fa.dashboard.upcoming}</h2>
            {next && nextDate ? (
              <>
                <Link href={`/students/${next.student_id}`} className="mm-next-name">{next.full_name}</Link>
                <p>{formatJalaliWeekday(parseIsoDate(tehranIsoDate(nextDate)))} · {formatTimeTehran(nextDate)}</p>
              </>
            ) : <p>{fa.dashboard.noUpcoming}</p>}
            <Link className="mm-summary-link" href={nextDate ? `/calendar?day=${tehranIsoDate(nextDate)}` : "/calendar"}>
              {fa.dashboard.viewCalendar}<ChevronLeft size={16} aria-hidden="true" />
            </Link>
          </section>
          <section className="mm-finance-summary mm-surface">
            <h2><Wallet size={19} aria-hidden="true" />{fa.dashboard.financeSummary}</h2>
            <p className="text-xs text-mm-muted">{formatJalaliMonth(today)}</p>
            <div className="mm-finance-line"><span>{fa.finance.receivedThisMonth}</span><strong>{formatToman(Number(stats.received))}</strong></div>
            <div className="mm-finance-line"><span>{fa.finance.totalDebt}</span><strong className={Number(stats.debt) > 0 ? "text-red-700" : ""}>{formatToman(Number(stats.debt))}</strong></div>
            <Link className="mm-profile-link" href="/finance">{fa.dashboard.viewFinance}<ChevronLeft size={16} aria-hidden="true" /></Link>
          </section>
        </aside>
      </div>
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
    <Link href={href} className={`mm-stat mm-stat-${icon} ${warn ? "is-warning" : ""}`}>
      <span className="mm-stat-icon"><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></span>
      <span className="mm-stat-value">{toFaDigits(num)}</span>
      <span className="mm-stat-label">{label}</span>
    </Link>
  );
}
