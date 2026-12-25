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

      <form onSubmit={onSubmit} className="grid gap-2">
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