import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Users, Wallet, Clock, ChevronLeft } from "lucide-react";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import DaySessions from "@/components/DaySessions";
import { SESSION_COLUMNS, SESSION_JOINS, serializeSession, type RawSessionRow } from "@/lib/session-rows";
import { activeClassOptions, listClasses } from "@/lib/classes";
import DashboardClasses from "@/components/DashboardClasses";
import { startOfJalaliMonth, shiftJalaliMonth, isoDate, toFaDigits, formatJalaliWeekday, formatTimeTehran, formatToman, formatJalaliMonth, tehranIsoDate, tehranDateTime, parseIsoDate, addDays } from "@/lib/date";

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

  const todaySessions = await query<RawSessionRow>(
    `select ${SESSION_COLUMNS}
     ${SESSION_JOINS}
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
        (select count(*) from public.student_finance_summary f where f.teacher_id=$1 and f.debt_sessions>0)::int as debtors_count,
        (select coalesce(sum(amount), 0) from public.payments
           where teacher_id = $1 and paid_at >= $2 and paid_at < $3) as received,
        (select coalesce(sum(f.debt_amount),0) from public.student_finance_summary f where f.teacher_id=$1) as debt`,
      [user.id, isoDate(monthStart), isoDate(monthNext)]
    ),
    query<{ starts_at: string | Date; full_name: string; student_id: string | null; class_id: string | null }>(
      `select s.starts_at, coalesce(c.name,st.full_name) as full_name,s.student_id,s.class_id
       ${SESSION_JOINS}
       where s.teacher_id = $1 and s.status = 'scheduled' and s.starts_at >= $2
       order by s.starts_at limit 1`, [user.id, now]
    ),
  ]);
  const stats = statsRows[0] ?? { active_count: 0, debtors_count: 0, received: 0, debt: 0 };
  const next = upcoming[0];
  const nextDate = next ? new Date(next.starts_at) : null;

  const sessionsForClient = todaySessions.map(serializeSession);
  const [classOptions, classes] = await Promise.all([activeClassOptions(user.id),listClasses(user.id,3)]);

  return (
    <div className="mm-page mm-dashboard">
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
        <div className="mm-dashboard-main">
          <div className="mm-surface mm-agenda-panel">
            <DaySessions date={todayIso} sessions={sessionsForClient} students={activeStudents} classes={classOptions} title={fa.dashboard.todaysSessions} />
          </div>
          <DashboardClasses classes={classes} />
        </div>
        <aside className="mm-dashboard-summary">
          <section className="mm-next-card">
            <h2><Clock size={19} aria-hidden="true" />{fa.dashboard.upcoming}</h2>
            {next && nextDate ? (
              <>
                <Link href={next.class_id ? `/classes/${next.class_id}` : `/students/${next.student_id}`} className="mm-next-name">{next.full_name}</Link>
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
            <div className="mm-dashboard-money">
              <div><span>{fa.finance.receivedThisMonth}</span><strong>{formatToman(Number(stats.received))}</strong></div>
              <div><span>{fa.finance.totalDebt}</span><strong className={Number(stats.debt) > 0 ? "text-red-700" : ""}>{formatToman(Number(stats.debt))}</strong></div>
            </div>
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
      <div className="mm-stat-copy">
        <span className="mm-stat-label">{label}</span>
        <span className="mm-stat-value">{toFaDigits(num)}</span>
      </div>
    </Link>
  );
}
