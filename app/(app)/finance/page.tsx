import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getGroupAccounts } from "@/lib/classes";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import PaymentModal from "@/components/PaymentModal";
import {
  formatJalaliDate,
  formatToman,
  isoDate,
  parseIsoDate,
  toFaDigits,
  tehranIsoDate,
  startOfJalaliMonth,
  shiftJalaliMonth,
  formatJalaliMonth,
} from "@/lib/date";
import DeletePaymentButton from "@/components/DeletePaymentButton";
import { Wallet, CircleDollarSign } from "lucide-react";
import Link from "next/link";

interface StudentFinanceRow {
  id: string;
  full_name: string;
  session_rate: string | number | null;
  is_active: boolean;
  debt_sessions: string | number;
  debt_amount: string | number;
}

interface PaymentRow {
  id: string;
  full_name: string;
  amount: string | number;
  paid_at: string;
  covers_sessions: number | null;
  method: string | null;
  class_name: string | null;
}

export default async function FinancePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const today = parseIsoDate(tehranIsoDate());
  const monthStart = startOfJalaliMonth(today);
  const monthNext = shiftJalaliMonth(monthStart, 1);

  const students = await query<StudentFinanceRow>(
    `select s.id, s.full_name, s.session_rate, s.is_active,
            f.debt_sessions,f.debt_amount
     from public.students s join public.student_finance_summary f on f.student_id=s.id and f.teacher_id=s.teacher_id
     where s.teacher_id = $1
     order by s.is_active desc, s.full_name asc`,
    [user.id]
  );

  const payments = await query<PaymentRow>(
    `select p.id, st.full_name, p.amount, to_char(p.paid_at, 'YYYY-MM-DD') as paid_at, p.covers_sessions, p.method, c.name as class_name
     from public.payments p
     join public.students st on st.id = p.student_id and st.teacher_id=p.teacher_id
     left join public.classes c on c.id=p.class_id and c.teacher_id=p.teacher_id
     where p.teacher_id = $1
     order by p.paid_at desc, p.id desc
     limit 30`,
    [user.id]
  );

  const monthStats = await query<{ total: string | number }>(
    `select coalesce(sum(amount), 0) as total
     from public.payments
     where teacher_id = $1
       and paid_at >= $2
       and paid_at < $3`,
    [user.id, isoDate(monthStart), isoDate(monthNext)]
  );

  const receivedThisMonth = Number(monthStats[0]?.total || 0);

  const groupAccounts=await getGroupAccounts(user.id);
  const debtors=students.filter(s=>Number(s.debt_sessions)>0);
  const totalDebtToman=debtors.reduce((sum,s)=>sum+Number(s.debt_amount),0);
  const studentOptions=students.map(s=>({id:s.id,full_name:s.full_name,session_rate:s.session_rate==null?null:Number(s.session_rate)}));

  return (
    <div className="mm-page space-y-5">
      <header className="mm-page-heading"><div><h1>{fa.finance.title}</h1><p>{formatJalaliMonth(today)}</p></div></header>

      {/* خلاصه ماه */}
      <div className="grid grid-cols-2 gap-3">
        <div className="mm-surface mm-finance-metric mm-income-metric">
          <CircleDollarSign size={23} className="text-mm-primary" />
          <p className="font-bold text-emerald-700">
            {formatToman(receivedThisMonth)}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            {fa.finance.receivedThisMonth}
          </p>
        </div>
        <div className="mm-surface mm-finance-metric mm-debt-metric">
          <Wallet size={23} className={debtors.length > 0 ? "text-red-700" : "text-mm-primary"} />
          <p className="font-bold text-red-700">
            {formatToman(totalDebtToman)}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            {fa.finance.totalDebt}
          </p>
        </div>
      </div>

      {/* ثبت پرداخت */}
      <PaymentModal students={studentOptions} groupAccounts={groupAccounts} />

      <div className="mm-finance-grid">
      {/* لیست بدهکاران */}
      <section>
        <h2 className="mb-2 text-sm font-bold">
          {fa.finance.debtors} ({toFaDigits(debtors.length)})
        </h2>

        {debtors.length === 0 ? (
          <div className="rounded-2xl border bg-white p-4 text-center text-xs text-emerald-700">
            {fa.finance.noDebtors}
          </div>
        ) : (
          <div className="space-y-2">
            {debtors.map((s) => {
              const debtSessions = Number(s.debt_sessions);
              const debtToman = Number(s.debt_amount);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-white p-3 text-sm shadow-sm"
                >
                  <div>
                    <Link href={`/students/${s.id}`} className="font-bold hover:underline">{s.full_name}</Link>
                    <div className="mt-0.5 text-xs text-red-700">
                      {toFaDigits(debtSessions)} جلسه بدهکار
                      {debtToman > 0 ? ` • ${formatToman(debtToman)}` : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* پرداخت‌های اخیر */}
      <section>
        <h2 className="mb-2 text-sm font-bold">{fa.finance.recentPayments}</h2>

        {payments.length === 0 ? (
          <div className="rounded-2xl border bg-white p-4 text-center text-xs text-gray-500">
            {fa.finance.noPayments}
          </div>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => {
              const d = parseIsoDate(p.paid_at);
              const methodLabel =
                p.method && p.method in fa.finance.methods
                  ? fa.finance.methods[p.method as keyof typeof fa.finance.methods]
                  : p.method;

              return (
                <div
                  key={p.id}
                  className="rounded-xl border bg-white p-3 text-sm shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold">{p.full_name}<p className="text-xs font-normal text-mm-muted">{p.class_name||fa.classes.privateAccount}</p></div>
                    <div className="font-bold text-emerald-700" dir="ltr">
                      {formatToman(Number(p.amount))}
                    </div>
                  </div>

                  <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
                    <span>
                      {formatJalaliDate(d)}
                      {p.covers_sessions
                        ? ` • ${toFaDigits(p.covers_sessions)} جلسه`
                        : ""}
                      {methodLabel ? ` • ${methodLabel}` : ""}
                    </span>

                    <DeletePaymentButton id={p.id} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}