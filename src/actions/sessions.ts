"use server";

import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { formatTimeTehran, tehranDateTime, tehranIsoDate, tehranTimeInput, toEnDigits, validIsoDate } from "@/lib/date";

export type SessionConflict = { id: string; name: string; time: string };

type Res<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; conflict?: SessionConflict };

/** تداخل = هم‌پوشانی بازه [شروع، شروع+مدت) با یک جلسه scheduled دیگر */
async function findConflict(
  teacherId: string,
  startsAt: Date,
  duration: number,
  excludeId?: string
): Promise<SessionConflict | null> {
  const { rows } = await pool.query(
    `select s.id, st.full_name, s.starts_at
     from sessions s
     join students st on st.id = s.student_id
     where s.teacher_id = $1
       and s.status = 'scheduled'
       and ($4::uuid is null or s.id <> $4)
       and s.starts_at < $2::timestamptz + make_interval(mins => $3)
       and s.starts_at + make_interval(mins => s.duration_minutes) > $2::timestamptz
     order by s.starts_at
     limit 1`,
    [teacherId, startsAt, duration, excludeId ?? null]
  );
  if (!rows.length) return null;
  return {
    id: rows[0].id,
    name: rows[0].full_name,
    time: formatTimeTehran(new Date(rows[0].starts_at)),
  };
}

function parseTime(t: string): { h: number; m: number } | null {
  const clean = toEnDigits(t ?? "");
  if (!/^\d{2}:\d{2}$/.test(clean)) return null;
  const [h, m] = clean.split(":").map(Number);
  if (
    !Number.isFinite(h) ||
    !Number.isFinite(m) ||
    h < 0 ||
    h > 23 ||
    m < 0 ||
    m > 59
  ) {
    return null;
  }
  return { h, m };
}

// ---------- ثبت جلسه ----------
export async function createSessionAction(input: {
  studentId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  durationMinutes: number;
  location?: string | null;
  topics?: string | null;
  overrideConflict?: boolean;
}): Promise<Res<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const owned = await pool.query(
    "select 1 from students where id = $1 and teacher_id = $2",
    [input.studentId, user.id]
  );
  if (!owned.rowCount) return { ok: false, error: "student_not_found" };

  const parsedTime = parseTime(input.time);
  if (!parsedTime) return { ok: false, error: "invalid_time" };

  if (![45, 60, 90, 120].includes(input.durationMinutes)) {
    return { ok: false, error: "invalid_duration" };
  }

  if (!validIsoDate(input.date)) return { ok: false, error: "invalid_date" };
  const startsAt = tehranDateTime(input.date, toEnDigits(input.time));

  if (!input.overrideConflict) {
    const conflict = await findConflict(user.id, startsAt, input.durationMinutes);
    if (conflict) return { ok: false, error: "conflict", conflict };
  }

  const { rows } = await pool.query(
    `insert into sessions
       (teacher_id, student_id, starts_at, duration_minutes, location, topics_covered)
     values ($1,$2,$3,$4,$5,$6)
     returning id`,
    [
      user.id,
      input.studentId,
      startsAt,
      input.durationMinutes,
      input.location || null,
      input.topics || null,
    ]
  );
  return { ok: true, data: { id: rows[0].id } };
}

// ---------- ویرایش جلسه ----------
export async function updateSessionAction(input: {
  id: string;
  studentId?: string;
  date?: string;
  time?: string;
  durationMinutes?: number;
  location?: string | null;
  topics?: string | null;
  overrideConflict?: boolean;
}): Promise<Res> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const cur = await pool.query(
    `select s.starts_at, s.duration_minutes, s.status
     from sessions s where s.id = $1 and s.teacher_id = $2`,
    [input.id, user.id]
  );
  if (!cur.rowCount) return { ok: false, error: "not_found" };
  if (cur.rows[0].status !== "scheduled") {
    return { ok: false, error: "not_editable" };
  }

  if (input.studentId) {
    const owned = await pool.query(
      "select 1 from students where id = $1 and teacher_id = $2",
      [input.studentId, user.id]
    );
    if (!owned.rowCount) return { ok: false, error: "student_not_found" };
  }

  const oldStart: Date = new Date(cur.rows[0].starts_at);
  const duration = input.durationMinutes ?? cur.rows[0].duration_minutes;

  if (![45, 60, 90, 120].includes(duration)) return { ok: false, error: "invalid_duration" };
  const oldDate = tehranIsoDate(oldStart);
  const nextDate = input.date ?? oldDate;
  const time = input.time ?? tehranTimeInput(oldStart);
  if (!validIsoDate(nextDate)) return { ok: false, error: "invalid_date" };
  if (!parseTime(time)) return { ok: false, error: "invalid_time" };
  const startsAt = tehranDateTime(nextDate, toEnDigits(time));
  const timeOrDurationChanged = startsAt.getTime() !== oldStart.getTime() ||
    duration !== cur.rows[0].duration_minutes;

  if (timeOrDurationChanged && !input.overrideConflict) {
    const conflict = await findConflict(user.id, startsAt, duration, input.id);
    if (conflict) return { ok: false, error: "conflict", conflict };
  }

  await pool.query(
    `update sessions set
       student_id       = coalesce($2, student_id),
       starts_at        = $3,
       duration_minutes = $4,
       location         = $5,
       topics_covered   = $6
     where id = $1 and teacher_id = $7`,
    [
      input.id,
      input.studentId ?? null,
      startsAt,
      duration,
      input.location ?? null,
      input.topics || null,
      user.id,
    ]
  );
    if (timeOrDurationChanged) {
    await pool.query(
      "update public.sessions set reminded_at = null where id = $1 and teacher_id = $2",
      [input.id, user.id]
    );
  }
  return { ok: true };
}

// ---------- تغییر وضعیت ----------
const ALLOWED: Record<string, readonly string[]> = {
  scheduled: ["done", "canceled", "no_show"],
  canceled: ["scheduled"],
  done: ["scheduled"],
  no_show: ["scheduled"],
};

export async function setSessionStatusAction(
  id: string,
  status: string
): Promise<Res> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const cur = await pool.query(
    "select status from sessions where id = $1 and teacher_id = $2",
    [id, user.id]
  );
  if (!cur.rowCount) return { ok: false, error: "not_found" };
  const from = cur.rows[0].status as string;
  if (!ALLOWED[from]?.includes(status)) {
    return { ok: false, error: "bad_transition" };
  }

  await pool.query(
    "update sessions set status = $1 where id = $2 and teacher_id = $3",
    [status, id, user.id]
  );
  return { ok: true };
}

// ---------- حذف ----------
export async function deleteSessionAction(id: string): Promise<Res> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };
  const { rowCount } = await pool.query(
    "delete from sessions where id = $1 and teacher_id = $2",
    [id, user.id]
  );
  if (!rowCount) return { ok: false, error: "not_found" };
  return { ok: true };
}