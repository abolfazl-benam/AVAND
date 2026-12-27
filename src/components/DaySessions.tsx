"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { formatTime, addMinutes, toFaDigits } from "@/lib/date";
import {
  createSessionAction,
  updateSessionAction,
  setSessionStatusAction,
  deleteSessionAction,
} from "@/actions/sessions";
import type { SessionConflict } from "@/actions/sessions";
import { useToast } from "@/components/ui/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";

export type SessionRow = {
  id: string;
  student_id: string;
  full_name: string;
  starts_at: string; // ISO
  duration_minutes: number;
  location: string | null;
  status: string;
  topics_covered: string | null;
};

type StudentOpt = { id: string; full_name: string };
type LocationKey = keyof typeof fa.sessions.locations;

const DURATIONS = [45, 60, 90, 120] as const;
const LOCATIONS: readonly LocationKey[] = ["home", "student_home", "online"];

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

const EMPTY_FORM = {
  studentId: "",
  time: "17:00",
  duration: 60,
  location: "home" as LocationKey,
  topics: "",
};

function locationLabel(loc: string | null): string | null {
  if (!loc) return null;
  if (loc in fa.sessions.locations) {
    return fa.sessions.locations[loc as LocationKey];
  }
  return loc;
}

export default function DaySessions({
  date,
  sessions,
  students,
}: {
  date: string; // YYYY-MM-DD
  sessions: SessionRow[];
  students: StudentOpt[];
}) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();

  const [modal, setModal] = useState<{ open: boolean; edit?: SessionRow }>({
    open: false,
  });
  const [form, setForm] = useState(EMPTY_FORM);
  const [pending, setPending] = useState(false);
  const [conflict, setConflict] = useState<SessionConflict | null>(null);

  function openAdd() {
    setForm({
      ...EMPTY_FORM,
      studentId: students[0]?.id ?? "",
    });
    setConflict(null);
    setModal({ open: true });
  }

  function openEdit(s: SessionRow) {
    const d = new Date(s.starts_at);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    setForm({
      studentId: s.student_id,
      time: `${hh}:${mm}`,
      duration: s.duration_minutes,
      location:
        s.location && s.location in fa.sessions.locations
          ? (s.location as LocationKey)
          : "home",
      topics: s.topics_covered ?? "",
    });
    setConflict(null);
    setModal({ open: true, edit: s });
  }

  function close() {
    setModal({ open: false });
    setConflict(null);
  }

  async function save(override = false) {
    if (!form.studentId) return;
    setPending(true);

    const res = modal.edit
      ? await updateSessionAction({
          id: modal.edit.id,
          studentId: form.studentId,
          time: form.time,
          durationMinutes: form.duration,
          location: form.location,
          topics: form.topics.trim() || null,
          overrideConflict: override,
        })
      : await createSessionAction({
          studentId: form.studentId,
          date,
          time: form.time,
          durationMinutes: form.duration,
          location: form.location,
          topics: form.topics.trim() || null,
          overrideConflict: override,
        });

    setPending(false);

    if (!res.ok) {
      if (res.error === "conflict" && res.conflict) {
        setConflict(res.conflict);
        return;
      }
      toast(fa.error, "error");
      return;
    }

    close();
    toast(fa.sessions.saved, "success");
    router.refresh();
  }

  async function setStatus(id: string, status: string) {
    const res = await setSessionStatusAction(id, status);
    if (!res.ok) {
      toast(fa.error, "error");
      return;
    }
    toast(fa.sessions.statusUpdated, "success");
    router.refresh();
  }

  async function remove(id: string) {
    if (!(await confirm(fa.sessions.deleteSessionConfirm))) return;
    const res = await deleteSessionAction(id);
    if (!res.ok) {
      toast(fa.error, "error");
      return;
    }
    toast(fa.sessions.deleted, "success");
    router.refresh();
  }

  if (students.length === 0) {
    return (
      <div className="rounded-2xl border bg-white p-5 text-center text-sm text-stone-600">
        <p>{fa.sessions.addStudentFirst}</p>
        <Link
          href="/students"
          className="mt-2 inline-block text-emerald-700 underline"
        >
          {fa.students.title}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={openAdd}
        className="mb-4 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white"
      >
        + {fa.calendar.addOnDay}
      </button>

      {sessions.length === 0 ? (
        <p className="mt-8 text-center text-sm text-gray-500">
          {fa.sessions.noOnDay}
        </p>
      ) : (
        sessions.map((s) => {
          const start = new Date(s.starts_at);
          const end = addMinutes(start, s.duration_minutes);
          const st = STATUS_STYLE[s.status] ?? STATUS_STYLE.scheduled;

          return (
            <div
              key={s.id}
              className="mb-3 rounded-2xl border bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold" dir="ltr">
                  {formatTime(start)}
                </span>
                <p className="font-bold">{s.full_name}</p>
                <span className="flex-1" />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs ${st.cls}`}
                >
                  {st.label}
                </span>
              </div>

              <p className="mt-1 text-xs text-gray-500">
                {[
                  `${formatTime(start)} تا ${formatTime(end)}`,
                  locationLabel(s.location),
                  s.topics_covered,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              {s.status === "scheduled" && (
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setStatus(s.id, "done")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white"
                  >
                    {fa.dashboard.markDone}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(s.id, "no_show")}
                    className="rounded-lg border border-amber-500 px-3 py-1.5 text-amber-700"
                  >
                    {fa.sessions.markNoShow}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(s.id, "canceled")}
                    className="rounded-lg border px-3 py-1.5 text-gray-600"
                  >
                    {fa.sessions.cancelSession}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="text-emerald-700"
                  >
                    {fa.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(s.id)}
                    className="text-red-600"
                  >
                    {fa.delete}
                  </button>
                </div>
              )}

              {s.status !== "scheduled" && (
                <div className="mt-3 flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setStatus(s.id, "scheduled")}
                    className="text-emerald-700"
                  >
                    {fa.sessions.restoreScheduled}
                  </button>
                  {s.status === "canceled" && (
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      className="text-red-600"
                    >
                      {fa.delete}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}

      {modal.open && (
        <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/40" onClick={close} />

          <div className="animate-slide-up relative z-10 w-full max-w-md rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:rounded-2xl sm:pb-5">
            <h2 className="mb-4 font-bold">
              {modal.edit ? fa.edit : fa.sessions.new}
            </h2>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs text-gray-500">
                  {fa.sessions.student}
                </span>
                <select
                  value={form.studentId}
                  onChange={(e) =>
                    setForm({ ...form, studentId: e.target.value })
                  }
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  <option value="">{fa.sessions.chooseStudent}</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex gap-3">
                <label className="flex-1">
                  <span className="mb-1 block text-xs text-gray-500">
                    {fa.sessions.startTime}
                  </span>
                  <input
                    type="time"
                    dir="ltr"
                    value={form.time}
                    onChange={(e) =>
                      setForm({ ...form, time: e.target.value })
                    }
                    className="w-full rounded-xl border px-3 py-2 text-sm text-left"
                  />
                </label>

                <label className="flex-1">
                  <span className="mb-1 block text-xs text-gray-500">
                    {fa.sessions.duration}
                  </span>
                  <select
                    value={form.duration}
                    onChange={(e) =>
                      setForm({ ...form, duration: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                  >
                    {DURATIONS.map((d) => (
                      <option key={d} value={d}>
                        {toFaDigits(d)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs text-gray-500">
                  {fa.sessions.location}
                </span>
                <select
                  value={form.location}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      location: e.target.value as LocationKey,
                    })
                  }
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>
                      {fa.sessions.locations[l]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-gray-500">
                  {fa.sessions.topics}
                </span>
                <textarea
                  value={form.topics}
                  rows={2}
                  onChange={(e) =>
                    setForm({ ...form, topics: e.target.value })
                  }
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </label>

              {conflict && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  <p>
                    {fa.sessions.conflictDetected
                      .replace("{name}", conflict.name)
                      .replace("{time}", conflict.time)}
                  </p>
                  <button
                    type="button"
                    onClick={() => save(true)}
                    disabled={pending}
                    className="mt-2 rounded-lg bg-amber-600 px-3 py-1.5 text-white disabled:opacity-50"
                  >
                    {fa.sessions.conflictProceed}
                  </button>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => save(false)}
                  disabled={pending || !form.studentId}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {pending ? fa.loading : fa.save}
                </button>
                <button
                  type="button"
                  onClick={close}
                  className="flex-1 rounded-xl border py-2.5 text-sm"
                >
                  {fa.cancel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}