import { pool } from "@/lib/db";
import { fa } from "@/lib/fa";
import { tehranDayBounds, formatTimeTehran } from "@/lib/date";

export type ReminderResult = { total: number; sent: number; failed: number };

export async function sendTomorrowReminders(
  teacherId?: string
): Promise<ReminderResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { total: 0, sent: 0, failed: 0 };

  const { start, end } = tehranDayBounds(1);
  const { rows } = await pool.query(
    `select s.id, s.starts_at, p.telegram_chat_id, coalesce(c.name,st.full_name) as full_name
     from public.sessions s
     join public.profiles p  on p.id  = s.teacher_id
     left join public.students st on st.id = s.student_id and st.teacher_id=s.teacher_id
     left join public.classes c on c.id=s.class_id and c.teacher_id=s.teacher_id
     where s.starts_at >= $1 and s.starts_at < $2
       and s.status = 'scheduled'
       and s.reminded_at is null
       and p.telegram_chat_id is not null
       and ($3::uuid is null or s.teacher_id = $3)
     order by s.starts_at`,
    [start, end, teacherId ?? null]
  );

  let sent = 0;
  let failed = 0;

  for (const r of rows) {
    const text = fa.reminder.tomorrowMsg
      .replace("{time}", formatTimeTehran(new Date(r.starts_at)))
      .replace("{name}", r.full_name);

    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: r.telegram_chat_id, text }),
        }
      );
      if (res.ok) {
        await pool.query(
          "update public.sessions set reminded_at = now() where id = $1",
          [r.id]
        );
        sent++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  return { total: rows.length, sent, failed };
}