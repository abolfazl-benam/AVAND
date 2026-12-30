"use client";

import { useState } from "react";
import { Ellipsis, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { formatToman } from "@/lib/date";
import { studyFieldLabel } from "@/lib/grades";
import Swipeable from "@/components/ui/Swipeable";
import StudentForm from "@/components/StudentForm";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import {
  deleteStudentAction,
  toggleStudentActiveAction,
} from "@/actions/students";

export interface StudentListRow {
  id: string;
  full_name: string;
  grade: string | null;
  study_field: string | null;
  subject: string | null;
  parent_phone: string | null;
  session_rate: string | null;
  notes: string | null;
  is_active: boolean;
  balance: number | string;
  debt_sessions: number | string;
  debt_amount: number | string;
  group_debt_sessions: number | string;
  group_credit_sessions: number | string;
}

export default function StudentCard({ student: s }: { student: StudentListRow }) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  const privateBalance = Number(s.balance || 0);
  const debtSessions = Number(s.debt_sessions || 0);
  const creditSessions = Math.max(0,privateBalance)+Number(s.group_credit_sessions||0);
  const balance = debtSessions>0 ? -debtSessions : creditSessions;
  const rate = s.session_rate ? Number(s.session_rate) : 0;

  const balanceLabel =
    balance < 0
      ? `بدهکار (${Math.abs(balance).toLocaleString("fa-IR")} جلسه)`
      : balance > 0
      ? `اعتبار (${balance.toLocaleString("fa-IR")} جلسه)`
      : fa.students.settled;

  const balanceClass =
    balance < 0
      ? "bg-red-50 text-red-700"
      : balance > 0
      ? "bg-emerald-50 text-emerald-700"
      : "bg-gray-100 text-gray-600";

  async function handleToggleActive() {
    const fd = new FormData();
    fd.set("id", s.id);
    fd.set("next_active", s.is_active ? "false" : "true");
    await toggleStudentActiveAction(fd);
    router.refresh();
  }

  async function handleDelete() {
    if (!(await confirm(fa.students.deleteConfirm))) return;
    const fd = new FormData();
    fd.set("id", s.id);
    await deleteStudentAction(fd);
    toast(fa.students.deleted, "success");
    router.refresh();
  }

  return (
    <div className="min-w-0">
      <Swipeable onEdit={() => setEditOpen(true)} onDelete={handleDelete}>
        <div
          className={`mm-surface mm-student-card ${
            !s.is_active ? "opacity-60" : ""
          }`}
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <span className="mm-avatar" aria-hidden="true">{s.full_name.trim().charAt(0) || "م"}</span>
            <div className="mm-student-info">
              <Link
                href={`/students/${s.id}`}
                className="mm-student-name"
              >
                {s.full_name}
              </Link>
              <div className="text-sm text-mm-muted mt-1">
                {[s.grade, studyFieldLabel(s.study_field), s.subject].filter(Boolean).join(" • ") ||
                  "بدون پایه/درس"}
              </div>
              {s.parent_phone && (
                <div className="mt-1 text-xs text-mm-muted text-right" dir="ltr">
                  {s.parent_phone}
                </div>
              )}
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs ${balanceClass}`}
            >
              {balanceLabel}
            </span>
          </div>

          <div className="mm-student-money">
            <div><span>{fa.students.feeLabel}</span><strong>{rate > 0 ? formatToman(rate) : "—"}</strong></div>
            <div><span>{fa.students.dueAmount}</span><strong className={debtSessions>0 ? "text-red-700" : ""}>{debtSessions>0 && Number(s.debt_amount)===0 ? "—" : formatToman(Number(s.debt_amount||0))}</strong></div>
          </div>
          {s.notes && <p className="mt-2 text-xs text-mm-muted break-words">{s.notes}</p>}
          <div className="mm-session-actions flex flex-wrap items-center justify-between gap-2">
            <Link href={`/students/${s.id}`} className="mm-profile-link">{fa.students.openProfile}<ChevronLeft size={17} /></Link>
            <button type="button" onClick={() => setActionsOpen(v => !v)} aria-label={fa.students.moreActions} aria-expanded={actionsOpen} className="mm-icon-button"><Ellipsis size={21} /></button>
          </div>
          {actionsOpen && (
            <div className="mm-card-actions flex flex-wrap gap-2">
              <button type="button" onClick={() => { setEditOpen(true); setActionsOpen(false); }} className="mm-secondary-button">{fa.edit}</button>
              <button type="button" onClick={handleToggleActive} className="mm-secondary-button">{s.is_active ? fa.students.inactive : fa.students.active}</button>
              <button type="button" onClick={handleDelete} className="mm-secondary-button mm-danger-button">{fa.delete}</button>
            </div>
          )}
        </div>
      </Swipeable>

      {editOpen && (
        <div className="mt-2">
          <StudentForm
            mode="edit"
            open={editOpen}
            onOpenChange={setEditOpen}
            student={{
              id: s.id,
              full_name: s.full_name,
              grade: s.grade || "",
              study_field: s.study_field || "",
              subject: s.subject || "",
              parent_phone: s.parent_phone || "",
              session_rate: rate ? String(rate) : "",
              notes: s.notes || "",
            }}
          />
        </div>
      )}
    </div>
  );
}