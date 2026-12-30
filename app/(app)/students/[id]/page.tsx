import Link from "next/link";
import { ArrowRight, BookOpen, Wallet, CalendarDays, GraduationCap, Phone, CreditCard } from "lucide-react";
import { studyFieldLabel } from "@/lib/grades";
import { notFound, redirect } from "next/navigation";
import { pool, query } from "@/lib/db";
import type { GroupAccount } from "@/lib/classes";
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
  excused: {label:fa.classes.excused,cls:"bg-gray-100 text-gray-500"},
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
    `select id, full_name, grade, study_field, subject, parent_phone, session_rate,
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
  const accounts=await query<GroupAccount>(`select class_id,class_name,student_id,session_rate,balance,is_member
    from public.student_class_accounts where student_id=$1 and teacher_id=$2 order by class_name`,[id,user.id]);
  const sessionsResult = await pool.query(
    `select s.id,s.starts_at,s.duration_minutes,
       case when s.status='done' and a.attendance='absent' then 'no_show'
            when s.status='done' and a.attendance='excused' then 'excused'
            else s.status end as status,
       s.topics_covered,c.name as class_name,a.attendance
     from public.sessions s
     left join public.class_session_students a on a.session_id=s.id and a.student_id=$1 and a.teacher_id=s.teacher_id
     left join public.classes c on c.id=s.class_id and c.teacher_id=s.teacher_id
     where s.teacher_id=$2 and (s.student_id=$1 or a.student_id=$1)
     order by s.starts_at desc limit 30`,
    [id, user.id]
  );
  const paymentsResult = await pool.query(
    `select p.id, to_char(p.paid_at, 'YYYY-MM-DD') as paid_at,
            p.amount,p.covers_sessions,p.method,p.note,c.name as class_name
     from public.payments p left join public.classes c on c.id=p.class_id and c.teacher_id=p.teacher_id
     where p.student_id = $1 and p.teacher_id = $2
     order by p.paid_at desc
     limit 30`,
    [id, user.id]
  );

  const balance = Number(balanceResult.rows[0].balance ?? 0);
  const sessions = sessionsResult.rows;
  const payments = paymentsResult.rows;

  const totals = await pool.query(
    `select
       (select coalesce(sum(amount), 0) from public.payments where student_id = $1 and teacher_id = $2) as total_paid,
       (select count(*) from public.sessions s
         where s.teacher_id=$2 and s.status='done' and
          (s.student_id=$1 or exists(select 1 from public.class_session_students a where a.session_id=s.id and a.teacher_id=$2 and a.student_id=$1 and a.attendance='present'))) as done_count`,
    [id, user.id]
  );
  const totalPaid = Number(totals.rows[0]?.total_paid ?? 0);
  const doneCount = Number(totals.rows[0]?.done_count ?? 0);

  const debtSessions=Math.max(0,-balance)+accounts.reduce((sum,a)=>sum+Math.max(0,-Number(a.balance)),0);
  const creditSessions=Math.max(0,balance)+accounts.reduce((sum,a)=>sum+Math.max(0,Number(a.balance)),0);
  const displayBalance=debtSessions>0?-debtSessions:creditSessions;
  const badge =
    displayBalance > 0
      ? {
          text: `${toFaDigits(displayBalance)} ${fa.studentDetail.sessionsCount} اعتبار`,
          cls: "bg-emerald-100 text-emerald-800",
        }
      : displayBalance < 0
      ? {
          text: `${toFaDigits(-displayBalance)} ${fa.studentDetail.sessionsCount} بدهی`,
          cls: "bg-red-100 text-red-700",
        }
      : { text: fa.students.settled, cls: "bg-gray-100 text-gray-600" };

  return (
    <div className="mm-page">
      <Link href="/students" className="mm-secondary-button mm-back-button">
        <ArrowRight size={17} aria-hidden="true" />{fa.studentDetail.backToList}
      </Link>

      <section className="mm-surface mm-profile-card">
        <div className="mm-profile-heading">
          <span className="mm-avatar mm-profile-avatar" aria-hidden="true">{st.full_name.trim().charAt(0) || "م"}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-mm-muted">{fa.studentDetail.profileTitle}</p>
            <h1 className="text-2xl font-bold break-words">{st.full_name}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            { !st.is_active && <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-500">{fa.students.inactive}</span> }
            <span className={`rounded-full px-3 py-1 text-xs ${badge.cls}`}>{badge.text}</span>
          </div>
        </div>
        <div className="mm-profile-fields">
          <div><GraduationCap size={19} aria-hidden="true" /><span>{fa.students.grade}</span><strong>{st.grade || fa.studentDetail.noInfo}</strong></div>
          {studyFieldLabel(st.study_field) && <div><BookOpen size={19} aria-hidden="true" /><span>{fa.students.studyField}</span><strong>{studyFieldLabel(st.study_field)}</strong></div>}
          <div><BookOpen size={19} aria-hidden="true" /><span>{fa.students.subject}</span><strong>{st.subject || fa.studentDetail.noInfo}</strong></div>
          <div><Phone size={19} aria-hidden="true" /><span>{fa.studentDetail.contact}</span><strong dir="auto">{st.parent_phone || fa.studentDetail.noInfo}</strong></div>
          <div><CreditCard size={19} aria-hidden="true" /><span>{fa.students.feeLabel}</span><strong>{st.session_rate != null ? formatToman(Number(st.session_rate)) : fa.studentDetail.noInfo}</strong></div>
        </div>
        {st.notes && <div className="mm-profile-notes"><span className="text-sm font-bold">{fa.students.notes}</span><p className="mt-1 text-sm text-mm-muted whitespace-pre-wrap break-words">{st.notes}</p></div>}
      </section>

      <div className="mm-profile-stats">
        <div className="mm-surface mm-profile-metric">
          <CalendarDays size={23} aria-hidden="true" /><div><p>{fa.studentDetail.totalDone}</p><strong>{toFaDigits(doneCount)}</strong></div>
        </div>
        <div className="mm-surface mm-profile-metric mm-income-metric">
          <Wallet size={23} aria-hidden="true" /><div><p>{fa.studentDetail.totalPaid}</p><strong>{formatToman(totalPaid)}</strong></div>
        </div>
      </div>

      {accounts.length>0 && <section className="mm-surface mm-class-panel mb-4">
        <h2 className="mm-section-title mb-3">{fa.classes.groupAccounts}</h2>
        <div className="mm-member-row mb-2"><span>{fa.classes.privateBalance}</span><strong>{balance<0?`${toFaDigits(-balance)} جلسه بدهکار`:balance>0?`${toFaDigits(balance)} جلسه اعتبار`:fa.students.settled}</strong></div>
        <div className="grid gap-2">{accounts.map(a=><div key={a.class_id} className="mm-member-row">
          <div className="min-w-0 flex-1"><Link href={`/classes/${a.class_id}`} className="font-bold text-mm-primary">{a.class_name}</Link>
            <p className="text-xs text-mm-muted">{!a.is_member?`${fa.classes.formerMember} · `:""}{formatToman(Number(a.session_rate))}</p></div>
          <strong className={Number(a.balance)<0?"text-red-700":""}>{Number(a.balance)<0?`${toFaDigits(-Number(a.balance))} جلسه بدهکار · ${formatToman(-Number(a.balance)*Number(a.session_rate))}`:Number(a.balance)>0?`${toFaDigits(Number(a.balance))} جلسه اعتبار`:fa.students.settled}</strong>
        </div>)}</div>
      </section>}
      <div className="mm-profile-actions">
        <PaymentModal students={[{ id: st.id, full_name: st.full_name, session_rate: st.session_rate ? Number(st.session_rate) : null }]} defaultStudentId={st.id} groupAccounts={accounts} />
      </div>
      <div className="mm-profile-history">
      <section className="mm-surface mm-history-panel">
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
            class_name: string | null;
          }) => {
            const start = new Date(s.starts_at);
            const stl = STATUS_STYLE[s.status] ?? STATUS_STYLE.scheduled;
            return (
              <div
                key={s.id}
                className="mm-history-row rounded-xl border p-3 text-sm"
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
                    s.class_name ?? fa.classes.privateAccount,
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

      </section>
      <section className="mm-surface mm-history-panel">
      <h2 className="mb-3 font-bold">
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
            class_name: string | null;
          }) => (
            <div
              key={p.id}
              className="mm-history-row flex items-center gap-3 rounded-xl border p-3 text-sm"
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
                    p.class_name ?? fa.classes.privateAccount,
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
      </section>
      </div>
    </div>
  );
}