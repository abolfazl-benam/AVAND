import Link from "next/link";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import DaySessions, { type SessionRow } from "@/components/DaySessions";
import {
  startOfJalaliWeek,
  addDays,
  isoDate,
  parseIsoDate,
  sameDay,
  toJalali,
  toFaDigits,
} from "@/lib/date";

const SHORT_WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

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
  searchParams: Promise<{ week?: string; day?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const sp = await searchParams;

  const saturday = startOfJalaliWeek(
    sp.week ? parseIsoDate(sp.week) : new Date()
  );
  const days = Array.from({ length: 7 }, (_, i) => addDays(saturday, i));
  const today = new Date();

  const selected =
    sp.day && days.some((d) => isoDate(d) === sp.day)
      ? parseIsoDate(sp.day)
      : days.find((d) => sameDay(d, today)) ?? saturday;

  const selectedIso = isoDate(selected);
  const weekParam = isoDate(saturday);

  const weekSessions = await query<RawSessionRow>(
    `select s.id, s.student_id, s.starts_at, s.duration_minutes, s.location,
            s.status, s.topics_covered, st.full_name
     from public.sessions s
     join public.students st on st.id = s.student_id
     where s.teacher_id = $1
       and s.starts_at >= $2
       and s.starts_at < $3
     order by s.starts_at`,
    [user.id, saturday, addDays(saturday, 7)]
  );

  const students = await query<{ id: string; full_name: string }>(
    `select id, full_name
     from public.students
     where teacher_id = $1 and is_active
     order by full_name`,
    [user.id]
  );

  const daySessions: SessionRow[] = weekSessions
    .filter((r) => isoDate(new Date(r.starts_at)) === selectedIso)
    .map((r) => ({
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
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-bold">{fa.calendar.title}</h1>
        <Link href="/calendar" className="text-xs text-emerald-700 underline">
          {fa.calendar.thisWeek}
        </Link>
      </div>

      <div className="mb-4 flex items-center justify-between text-sm">
        <Link
          href={`/calendar?week=${isoDate(addDays(saturday, -7))}`}
          className="text-stone-600 hover:text-emerald-700"
        >
          ‹ {fa.calendar.prevWeek}
        </Link>
        <Link
          href={`/calendar?week=${isoDate(addDays(saturday, 7))}`}
          className="text-stone-600 hover:text-emerald-700"
        >
          {fa.calendar.nextWeek} ›
        </Link>
      </div>

      {/* نوار ۷ روز هفته — شنبه تا جمعه */}
      <div className="mb-5 grid grid-cols-7 gap-1">
        {days.map((d, i) => {
          const iso = isoDate(d);
          const isSelected = iso === selectedIso;
          const isToday = sameDay(d, today);
          const count = weekSessions.filter(
            (r) => isoDate(new Date(r.starts_at)) === iso
          ).length;

          return (
            <Link
              key={iso}
              href={`/calendar?week=${weekParam}&day=${iso}`}
              className={`flex flex-col items-center rounded-xl py-2 text-xs transition ${
                isSelected
                  ? "bg-emerald-600 text-white shadow-sm"
                  : isToday
                  ? "border border-emerald-600 text-emerald-800"
                  : "hover:bg-stone-100"
              }`}
            >
              <span>{SHORT_WEEKDAYS[i]}</span>
              <span className="text-sm font-bold">
                {toFaDigits(toJalali(d).jd)}
              </span>
              {count > 0 && (
                <span
                  className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                    isSelected ? "bg-white" : "bg-emerald-600"
                  }`}
                />
              )}
            </Link>
          );
        })}
      </div>

      <DaySessions
        date={selectedIso}
        sessions={daySessions}
        students={students}
      />
    </div>
  );
}