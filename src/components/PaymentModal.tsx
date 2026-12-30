"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { tehranIsoDate, toEnDigits } from "@/lib/date";
import JalaliDateInput from "@/components/JalaliDateInput";
import { parseMoney } from "@/lib/money";
import type { GroupAccount } from "@/lib/classes";
import { validGroupPayment } from "@/lib/group-rules";
import { createPaymentAction } from "@/actions/payments";

type StudentOpt = { id: string; full_name: string; session_rate: number | null };

const METHODS = ["cash", "card", "transfer"] as const;
type MethodKey = (typeof METHODS)[number];

export default function PaymentModal({
  students,
  defaultStudentId,
  groupAccounts = [],
  defaultClassId,
  groupOnly = false,
}: {
  students: StudentOpt[];
  defaultStudentId?: string;
  groupAccounts?: GroupAccount[];
  defaultClassId?: string;
  groupOnly?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [studentId, setStudentId] = useState(
    defaultStudentId || students[0]?.id || ""
  );
  const [classId,setClassId]=useState(defaultClassId??"");
  const [amount, setAmount] = useState("");
  const [paidAt, setPaidAt] = useState(tehranIsoDate());
  const [covers, setCovers] = useState("1");
  const [method, setMethod] = useState<MethodKey>("cash");
  const [note, setNote] = useState("");

  const studentAccounts=groupAccounts.filter(a=>a.student_id===studentId);
  const selectedGroup=studentAccounts.find(a=>a.class_id===classId);
  const groupRate=selectedGroup?Number(selectedGroup.session_rate):null;
  const count=Number(toEnDigits(covers));
  const calculatedAmount=groupRate!==null && Number.isSafeInteger(count) && count>0 && Number.isSafeInteger(groupRate*count) ? String(groupRate*count) : "";
  const displayedAmount=classId?calculatedAmount:amount;

  function openModal(presetStudentId?: string) {
    const sid = presetStudentId || defaultStudentId || students[0]?.id || "";
    setStudentId(sid);
    setClassId(defaultClassId && groupAccounts.some(a=>a.student_id===sid&&a.class_id===defaultClassId) ? defaultClassId : "");
    const selected = students.find((s) => s.id === sid);
    setAmount(selected?.session_rate ? String(selected.session_rate) : "");
    setPaidAt(tehranIsoDate());
    setCovers("1");
    setMethod("cash");
    setNote("");
    setError(null);
    setOpen(true);
  }

  function onStudentChange(id: string) {
    setStudentId(id);
    setClassId(groupOnly ? defaultClassId??"" : "");
    const selected = students.find((s) => s.id === id);
    setAmount(selected?.session_rate ? String(selected.session_rate) : "");
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (groupOnly&&!classId) {setError(fa.error);return;}
    const parsedAmount=parseMoney(displayedAmount);
    if (parsedAmount===null) {setError(fa.finance.invalidAmount);return;}
    if (classId && (groupRate===null || !validGroupPayment(groupRate,count,parsedAmount))) {
      setError(fa.classes.groupPaymentMismatch);return;
    }
    setPending(true);

    try {
      const res = await createPaymentAction({
        studentId, amount:toEnDigits(displayedAmount), classId:classId||undefined,
        paidAt, coversSessions:toEnDigits(covers), method,note:note.trim()||null
      });
      if (!res.ok) {
        setError(res.error === "group_amount_mismatch" ? fa.classes.groupPaymentMismatch : res.error === "invalid_amount" ? fa.finance.invalidAmount : res.error === "invalid_date" ? fa.finance.invalidDate : fa.error);
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {setError(fa.error);}
    finally {setPending(false);}
  }

  if (students.length === 0) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => openModal()}
        className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white"
      >
        + {fa.finance.recordPayment}
      </button>

      {open && (
        <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />

          <form
            onSubmit={submit}
            className="mm-modal-panel animate-slide-up relative z-10 w-full max-w-md space-y-3 rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:rounded-2xl sm:pb-5"
          >
            <h2 className="font-bold">{fa.finance.recordPayment}</h2>

            <label className="block">
              <span className="mb-1 block text-xs text-gray-500">
                {fa.sessions.student}
              </span>
              <select
                value={studentId}
                onChange={(e) => onStudentChange(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                required
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
            </label>

            {(studentAccounts.length>0 || groupOnly) && <label className="block">
              <span className="mb-1 block text-xs text-gray-500">{fa.classes.account}</span>
              <select value={classId} onChange={e=>{setClassId(e.target.value);setError("");}} className="mm-input" disabled={groupOnly}>
                {!groupOnly && <option value="">{fa.classes.privateAccount}</option>}
                {studentAccounts.map(a=><option key={a.class_id} value={a.class_id}>{a.class_name}</option>)}
              </select>
            </label>}
            <div className="flex gap-3">
              <label className="flex-1">
                <span className="mb-1 block text-xs text-gray-500">
                  {fa.finance.amount}
                </span>
                <input
                  value={displayedAmount}
                  readOnly={Boolean(classId)}
                  placeholder="۳۵۰٬۰۰۰"
                  onChange={(e) => setAmount(e.target.value)}
                  dir="ltr"
                  inputMode="numeric"
                  required
                  className="w-full rounded-xl border px-3 py-2 text-sm text-left"
                />
              </label>

              <label className="flex-1">
                <span className="mb-1 block text-xs text-gray-500">
                  {fa.finance.coversSessions}
                </span>
                <input
                  value={covers}
                  onChange={(e) => setCovers(e.target.value)}
                  dir="ltr"
                  inputMode="numeric"
                  required
                  className="w-full rounded-xl border px-3 py-2 text-sm text-left"
                />
              </label>
            </div>

            <p className="text-xs text-mm-muted">{classId?fa.classes.groupPaymentInfo:fa.finance.amountHint}</p>
            <JalaliDateInput label={fa.finance.paidAt} value={paidAt} onChange={setPaidAt} />
            <div>
              <label className="block">
                <span className="mb-1 block text-xs text-gray-500">
                  {fa.finance.method}
                </span>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as MethodKey)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {fa.finance.methods[m]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs text-gray-500">
                {fa.finance.note}
              </span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </label>

            {error && (
              <p className="rounded-lg bg-red-50 p-2 text-center text-xs text-red-700">
                {error}
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="submit"
                disabled={pending}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {pending ? fa.loading : fa.save}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border py-2.5 text-sm"
              >
                {fa.cancel}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}