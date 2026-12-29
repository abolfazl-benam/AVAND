import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import DeletePaymentButton from "@/components/DeletePaymentButton";
import PaymentModal from "@/components/PaymentModal";
import {
  formatJalaliDate,
  formatTimeTehran,
  formatTehranJalaliDate,
  formatToman,
  parseIsoDate,
  addMinutes,
  toFaDigits,
} from "@/lib/date";

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  scheduled: {
    label: fa.sessions.status.scheduled,
    cls: "bg-emerald-100 text-emerald-800",
  },
  done: {
    label: fa.sessions.status.done,
    cls: "bg-gray-100 text-gray-500",
  },
  canceled: {
    label: fa.sessions.status.canceled,
    cls: "bg-gray-100 text-gray-500",
  },
  no_show: {
    label: fa.sessions.status.no_show,
    cls: "bg-amber-100 text-amber-800",
  },
};

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;

  const stResult = await pool.query(
    `select id, full_name, grade, subject, parent_phone, session_rate,
            notes, is_active
     from public.students
     where id = $1 and teacher_id = $2`,
    [id, user.id]
  );
  if (!stResult.rows.length) notFound();
  const st = stResult.rows[0];

  const balanceResult = await pool.query(
    "select public.student_balance($1) as balance",
    [id]
  );
  const sessionsResult = await pool.query(
    `select id, starts_at, duration_minutes, status, topics_covered
     from public.sessions
     where student_id = $1 and teacher_id = $2
     order by starts_at desc
     limit 30`,
    [id, user.id]
  );
  const paymentsResult = await pool.query(
    `select id, to_char(paid_at, 'YYYY-MM-DD') as paid_at,
            amount, covers_sessions, method, note
     from public.payments
     where student_id = $1 and teacher_id = $2
     order by paid_at desc
     limit 30`,
    [id, user.id]
  );

  const balance = Number(balanceResult.rows[0].balance ?? 0);
  const sessions = sessionsResult.rows;
  const payments = paymentsResult.rows;

  const totals = await pool.query(
    `select
       (select coalesce(sum(amount), 0) from public.payments where student_id = $1 and teacher_id = $2) as total_paid,
       (select count(*) from public.sessions where student_id = $1 and teacher_id = $2 and status = 'done') as done_count`,
    [id, user.id]
  );
  const totalPaid = Number(totals.rows[0]?.total_paid ?? 0);
  const doneCount = Number(totals.rows[0]?.done_count ?? 0);

  const badge =
    balance > 0
      ? {
          text: `${toFaDigits(balance)} ${fa.studentDetail.sessionsCount} اعتبار`,
          cls: "bg-emerald-100 text-emerald-800",
        }
      : balance < 0
      ? {
          text: `${toFaDigits(-balance)} ${fa.studentDetail.sessionsCount} بدهی`,
          cls: "bg-red-100 text-red-700",
        }
      : { text: fa.students.settled, cls: "bg-gray-100 text-gray-600" };

  return (
    <div className="mm-page">
      <Link href="/students" className="text-xs text-emerald-700 underline">
        ‹ {fa.studentDetail.backToList}
      </Link>

      <div className="mt-3 flex items-center gap-2">
        <h1 className="text-2xl font-bold">{st.full_name}</h1>
        {!st.is_active && (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
            {fa.students.inactive}
          </span>
        )}
        <span className="flex-1" />
        <span className={`rounded-full px-2.5 py-0.5 text-xs ${badge.cls}`}>
          {badge.text}
        </span>
      </div>

      <p className="mt-1 text-xs text-gray-500">
        {[
          st.grade,
          st.subject,
          st.parent_phone,
          st.session_rate ? formatToman(Number(st.session_rate)) : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>

      {st.notes && (
        <p className="mt-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
          {st.notes}
        </p>
      )}

      <div className="my-5 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl border bg-white p-3 shadow-sm">
          <p className="text-lg font-bold">{toFaDigits(doneCount)}</p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            {fa.studentDetail.totalDone}
          </p>
        </div>
        <div className="rounded-2xl border bg-white p-3 shadow-sm">
          <p className="text-sm font-bold">{formatToman(totalPaid)}</p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            {fa.studentDetail.totalPaid}
          </p>
        </div>
      </div>

      <div className="mb-6">
        <PaymentModal students={[{ id: st.id, full_name: st.full_name, session_rate: st.session_rate ? Number(st.session_rate) : null }]} defaultStudentId={st.id} />
      </div>

      <h2 className="mb-3 font-bold">{fa.studentDetail.sessionsTitle}</h2>
      {sessions.length === 0 ? (
        <p className="mb-6 text-sm text-gray-500">
          {fa.studentDetail.noSessions}
        </p>
      ) : (
        sessions.map(
          (s: {
            id: string;
            starts_at: string | Date;
            duration_minutes: number;
            status: string;
            topics_covered: string | null;
          }) => {
            const start = new Date(s.starts_at);
            const stl = STATUS_STYLE[s.status] ?? STATUS_STYLE.scheduled;
            return (
              <div
                key={s.id}
                className="mb-2 rounded-2xl border bg-white p-3 text-sm shadow-sm"
              >
                <div className="flex items-center">
                  <p className="font-bold">{formatTehranJalaliDate(start)}</p>
                  <span className="flex-1" />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${stl.cls}`}
                  >
                    {stl.label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {[
                    `${toFaDigits(formatTimeTehran(start))} تا ${toFaDigits(
                      formatTimeTehran(addMinutes(start, s.duration_minutes))
                    )}`,
                    s.topics_covered,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            );
          }
        )
      )}

      <h2 className="mb-3 mt-6 font-bold">
        {fa.studentDetail.paymentsTitle}
      </h2>
      {payments.length === 0 ? (
        <p className="text-sm text-gray-500">
          {fa.studentDetail.noPayments}
        </p>
      ) : (
        payments.map(
          (p: {
            id: string;
            paid_at: string;
            amount: number;
            covers_sessions: number | null;
            method: string | null;
            note: string | null;
          }) => (
            <div
              key={p.id}
              className="mb-2 flex items-center rounded-2xl border bg-white p-3 text-sm shadow-sm"
            >
              <div className="flex-1">
                <p className="font-bold">{formatToman(Number(p.amount))}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {[
                    formatJalaliDate(parseIsoDate(p.paid_at)),
                    p.covers_sessions
                      ? `${toFaDigits(p.covers_sessions)} ${fa.studentDetail.sessionsCount}`
                      : null,
                    p.method
                      ? fa.finance.methods[
                          p.method as keyof typeof fa.finance.methods
                        ]
                      : null,
                    p.note,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <DeletePaymentButton id={p.id} />
            </div>
          )
        )
      )}
    </div>
  );
}