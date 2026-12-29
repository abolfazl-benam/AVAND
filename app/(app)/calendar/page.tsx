import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import DaySessions, { type SessionRow } from "@/components/DaySessions";
import {
  startOfJalaliWeek, startOfJalaliMonth, shiftJalaliMonth, jalaliMonthLength,
  addDays, isoDate, parseIsoDate, sameDay, toJalali, toFaDigits, validIsoDate,
  formatJalaliMonth, formatJalaliWeekday, formatJalaliDate, WEEKDAYS,
  tehranIsoDate, tehranDateTime,
} from "@/lib/date";

interface RawSessionRow {
  id: string;
  student_id: string;
  starts_at: string | Date;
  duration_minutes: number;
  location: string | null;
  status: string;
  topics_covered: string | null;
  full_name: string;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; month?: string; day?: string; view?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const todayIso = tehranIsoDate();
  const today = parseIsoDate(todayIso);
  const view = sp.view === "week" || (!sp.view && !!sp.week && !sp.month) ? "week" : "month";
  const periodParam = view === "week" ? sp.week : sp.month;
  const anchor = parseIsoDate(validIsoDate(periodParam) ? periodParam : validIsoDate(sp.day) ? sp.day : todayIso);
  const periodStart = view === "week" ? startOfJalaliWeek(anchor) : startOfJalaliMonth(anchor);
  const periodEnd = view === "week" ? addDays(periodStart, 7) : shiftJalaliMonth(periodStart, 1);
  const from = isoDate(periodStart);
  const until = isoDate(periodEnd);
  const selectedIso = validIsoDate(sp.day) && sp.day >= from && sp.day < until
    ? sp.day : todayIso >= from && todayIso < until ? todayIso : from;
  const selected = parseIsoDate(selectedIso);
  const month = toJalali(periodStart);
  const count = view === "week" ? 7 : jalaliMonthLength(month.jy, month.jm);
  const leading = view === "week" ? 0 : (periodStart.getDay() + 1) % 7;
  const totalCells = Math.ceil((leading + count) / 7) * 7;

  const [rows, students] = await Promise.all([
    query<RawSessionRow>(
      `select s.id, s.student_id, s.starts_at, s.duration_minutes, s.location,
              s.status, s.topics_covered, st.full_name
       from public.sessions s
       join public.students st on st.id = s.student_id
       where s.teacher_id = $1 and s.starts_at >= $2 and s.starts_at < $3
       order by s.starts_at`,
      [user.id, tehranDateTime(from), tehranDateTime(until)]
    ),
    query<{ id: string; full_name: string }>(
      `select id, full_name from public.students
       where teacher_id = $1 and is_active order by full_name`, [user.id]
    ),
  ]);

  const dates = rows.map((r) => ({ ...r, day: tehranIsoDate(new Date(r.starts_at)) }));
  const counts = new Map<string, number>();
  for (const r of dates) {
    if (r.status !== "canceled") counts.set(r.day, (counts.get(r.day) ?? 0) + 1);
  }
  const sessions: SessionRow[] = dates.filter(r => r.day === selectedIso)
    .map(r => ({
      id: r.id, student_id: r.student_id, full_name: r.full_name,
      starts_at: new Date(r.starts_at).toISOString(), duration_minutes: r.duration_minutes,
      location: r.location, status: r.status, topics_covered: r.topics_covered,
    }));

  const prev = view === "week" ? addDays(periodStart, -7) : shiftJalaliMonth(periodStart, -1);
  const next = view === "week" ? periodEnd : shiftJalaliMonth(periodStart, 1);
  const periodUrl = (day: Date) => `/calendar?view=${view}&${view}=${isoDate(day)}`;
  const heading = view === "month" ? formatJalaliMonth(periodStart)
    : `${formatJalaliDate(periodStart)} تا ${formatJalaliDate(addDays(periodEnd, -1))}`;

  return (
    <div className="mm-page">
      <header className="mm-page-heading">
        <div><h1>{fa.calendar.title}</h1><p>{formatJalaliWeekday(today)}</p></div>
        <div className="mm-calendar-switch">
          <Link className={view === "month" ? "is-active" : ""} href={`/calendar?view=month&day=${selectedIso}`}>{fa.calendar.month}</Link>
          <Link className={view === "week" ? "is-active" : ""} href={`/calendar?view=week&day=${selectedIso}`}>{fa.calendar.week}</Link>
        </div>
      </header>
      <section className="mm-surface mm-calendar">
        <div className="mm-calendar-toolbar">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays size={23} className="shrink-0 text-mm-primary" aria-hidden="true" />
            <h2 className="font-bold">{heading}</h2>
          </div>
          <div className="flex items-center gap-1">
            <Link href={periodUrl(prev)} className="mm-icon-button" aria-label={view === "week" ? fa.calendar.prevWeek : fa.calendar.prevMonth}><ChevronRight size={20} /></Link>
            <Link href={`/calendar?view=${view}`} className="mm-secondary-button">{fa.calendar.today}</Link>
            <Link href={periodUrl(next)} className="mm-icon-button" aria-label={view === "week" ? fa.calendar.nextWeek : fa.calendar.nextMonth}><ChevronLeft size={20} /></Link>
          </div>
        </div>
        <div className="mm-calendar-weekdays">
          {WEEKDAYS.map(day => <span key={day}>{day}</span>)}
        </div>
        <div className="mm-calendar-grid">
          {Array.from({ length: totalCells }, (_, index) => {
            const n = index - leading;
            if (n < 0 || n >= count) return <div key={index} className="mm-calendar-blank" aria-hidden="true" />;
            const d = addDays(periodStart, n);
            const day = isoDate(d);
            const total = counts.get(day) ?? 0;
            const active = day === selectedIso;
            return (
              <Link key={day}
                href={`${periodUrl(periodStart)}&day=${day}`}
                aria-current={active ? "date" : undefined}
                aria-label={`${formatJalaliWeekday(d)}، ${fa.calendar.sessionCount.replace("{count}", toFaDigits(total))}`}
                className={`mm-calendar-day ${total ? "has-sessions" : ""} ${sameDay(d, today) ? "is-today" : ""} ${active ? "is-selected" : ""}`}>
                <strong>{toFaDigits(toJalali(d).jd)}</strong>
                {total > 0 && <span className="mm-calendar-count">{fa.calendar.sessionCount.replace("{count}", toFaDigits(total))}</span>}
              </Link>
            );
          })}
        </div>
        <div className="mm-calendar-legend">
          <span><i className="mm-legend-dot" />{fa.calendar.hasSessions}</span>
          <span><i className="mm-legend-today" />{fa.calendar.today}</span>
        </div>
      </section>
      <DaySessions date={selectedIso} sessions={sessions} students={students}
        title={fa.calendar.selectedDay.replace("{date}", formatJalaliWeekday(selected))} />
    </div>
  );
}
