"use client";

import { useState, useTransition } from "react";
import { createStudentAction, updateStudentAction } from "@/actions/students";
import { fa } from "@/lib/fa";

interface StudentInitial {
  id: string;
  full_name: string;
  grade: string;
  subject: string;
  parent_phone: string;
  session_rate: string;
  notes: string;
}

function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
  const target = e.target as HTMLElement;
  if (target.tagName === "BUTTON") return;

  const form = e.currentTarget;
  const fields = Array.from(
    form.querySelectorAll<HTMLElement>(
      'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])'
    )
  );
  const currentIndex = fields.indexOf(target);
  if (currentIndex === -1) return;

  const isTextarea = target.tagName === "TEXTAREA";
  const isSelect = target.tagName === "SELECT";

  // Enter
  if (e.key === "Enter") {
    if (isTextarea) {
      if (e.shiftKey) return; // خط جدید
      e.preventDefault();
      form.requestSubmit();
      return;
    }
    e.preventDefault();
    if (currentIndex < fields.length - 1) {
      fields[currentIndex + 1].focus();
    } else {
      form.requestSubmit();
    }
    return;
  }

  // ArrowUp / ArrowDown
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    // در select و textarea بدون Ctrl، رفتار عادی (تغییر گزینه / خط متن) حفظ شود
    if ((isTextarea || isSelect) && !e.ctrlKey) return;

    e.preventDefault();
    const dir = e.key === "ArrowDown" ? 1 : -1;
    const next = fields[currentIndex + dir];
    if (next) next.focus();
    return;
  }

  // ArrowLeft / ArrowRight
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    if (isTextarea || isSelect) return;

    const input = target as HTMLInputElement;
    const isTextInput =
      target.tagName === "INPUT" &&
      ["text", "tel", "number", "email", "password", "search", ""].includes(
        input.type
      );

    if (isTextInput) {
      const val = input.value || "";
      const start = input.selectionStart ?? 0;
      const end = input.selectionEnd ?? 0;
      const atStart = start === 0 && end === 0;
      const atEnd = start === val.length && end === val.length;

      // اگر متن دارد و مکان‌نما در مرز نیست، بگذار مکان‌نما حرکت کند
      if (val.length > 0 && !(e.key === "ArrowLeft" ? atStart : atEnd)) {
        return;
      }
    }

    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = fields[currentIndex + dir];
    if (next) next.focus();
  }
}

export default function StudentForm({
  mode,
  student,
}: {
  mode: "create" | "edit";
  student?: StudentInitial;
}) {
  const [open, setOpen] = useState(mode === "create");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setDone(false);
    const form = e.currentTarget;
    const fd = new FormData(form);

    startTransition(async () => {
      const res =
        mode === "create"
          ? await createStudentAction(fd)
          : await updateStudentAction(fd);

      if (res?.error) {
        setError(res.error);
        return;
      }
      setDone(true);
      if (mode === "create") form.reset();
      if (mode === "edit") setTimeout(() => setOpen(false), 400);
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border px-2 py-1 text-xs text-stone-600"
      >
        {fa.edit}
      </button>
    );
  }

  return (
    <div
      className={
        mode === "create"
          ? "rounded-2xl border bg-white p-4 shadow-sm"
          : "mt-3 w-full rounded-xl border bg-stone-50 p-3"
      }
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-bold">
          {mode === "create" ? fa.students.addTitle : fa.students.editTitle}
        </div>
        {mode === "edit" && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-xs text-stone-500"
          >
            {fa.cancel}
          </button>
        )}
      </div>

      <form 
      onSubmit={onSubmit}
      onKeyDown={handleKeyDown}
       className="grid gap-2">
        {mode === "edit" && student && (
          <input type="hidden" name="id" value={student.id} />
        )}

        <label className="grid gap-1 text-xs">
          {fa.students.fullName}
          <input
            name="full_name"
            required
            defaultValue={student?.full_name || ""}
            className="rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-xs">
            {fa.students.grade}
            <input
              name="grade"
              defaultValue={student?.grade || ""}
              className="rounded-lg border bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs">
            {fa.students.subject}
            <input
              name="subject"
              defaultValue={student?.subject || ""}
              className="rounded-lg border bg-white px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-xs">
            {fa.students.parentPhone}
            <input
              name="parent_phone"
              dir="ltr"
              inputMode="tel"
              defaultValue={student?.parent_phone || ""}
              className="rounded-lg border bg-white px-3 py-2 text-sm text-left"
            />
          </label>
          <label className="grid gap-1 text-xs">
            {fa.students.sessionRate}
            <input
              name="session_rate"
              dir="ltr"
              inputMode="numeric"
              defaultValue={student?.session_rate || ""}
              className="rounded-lg border bg-white px-3 py-2 text-sm text-left"
            />
          </label>
        </div>

        <label className="grid gap-1 text-xs">
          {fa.students.notes}
          <textarea
            name="notes"
            rows={2}
            defaultValue={student?.notes || ""}
            className="rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </label>

        {error && (
          <p className="rounded-lg bg-red-50 p-2 text-center text-xs text-red-700">
            {error}
          </p>
        )}
        {done && (
          <p className="rounded-lg bg-emerald-50 p-2 text-center text-xs text-emerald-700">
            با موفقیت ذخیره شد
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-teal-700 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {pending ? fa.loading : fa.save}
        </button>
      </form>
    </div>
  );
}