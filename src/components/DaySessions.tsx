"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Plus, Clock, Users } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { formatTimeTehran, formatTehranJalaliDate, addMinutes, toFaDigits, tehranIsoDate, tehranTimeInput } from "@/lib/date";
import JalaliDateInput from "@/components/JalaliDateInput";
import {
  createSessionAction,
  updateSessionAction,
  setSessionStatusAction,
  deleteSessionAction,
  finishClassSessionAction,
} from "@/actions/sessions";
import type { SessionConflict } from "@/actions/sessions";
import { useToast } from "@/components/ui/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";

import type { SessionRow } from "@/lib/session-rows";
import type { ClassOption } from "@/lib/classes";
import { type AttendanceStatus } from "@/lib/group-rules";
export type { SessionRow } from "@/lib/session-rows";

type StudentOpt = { id: string; full_name: string };
type LocationKey = keyof typeof fa.sessions.locations;

const DURATIONS = [45, 60, 90, 120] as const;
const LOCATIONS: readonly LocationKey[] = ["home", "student_home", "online"];

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  scheduled: {
    label: fa.sessions.status.scheduled,
    cls: "bg-mm-soft text-mm-primary",
  },
  done: {
    label: fa.sessions.status.done,
    cls: "bg-emerald-50 text-emerald-800",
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
  classId: "",
  date: "",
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
  classes = [],
  classOnly = false,
  title,
}: {
  date: string; // YYYY-MM-DD
  sessions: SessionRow[];
  students: StudentOpt[];
  classes?: ClassOption[];
  classOnly?: boolean;
  title?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const confirm = useConfirm();

  const [modal, setModal] = useState<{ open: boolean; edit?: SessionRow }>({
    open: false,
  });
  const [form, setForm] = useState(EMPTY_FORM);
  const [pending, setPending] = useState(false);
  const [conflict, setConflict] = useState<SessionConflict | null>(null);
  const [attendanceSession,setAttendanceSession]=useState<SessionRow|null>(null);
  const [attendance,setAttendance]=useState<Record<string,AttendanceStatus>>({});
  const canCreate=students.length>0 || classes.length>0;
  function openAttendance(s:SessionRow) {
    setAttendance(Object.fromEntries(s.members.map(m=>[m.student_id,"present" as AttendanceStatus])));
    setAttendanceSession(s);
  }
  async function finishAttendance() {
    if (!attendanceSession || pending) return;
    setPending(true);
    try {
      const result=await finishClassSessionAction(attendanceSession.id,attendanceSession.members.map(m=>({
        studentId:m.student_id, attendance:attendance[m.student_id] ?? "present"
      })));
      if (!result.ok) { toast(fa.error,"error");return; }
      setAttendanceSession(null);
      toast(fa.sessions.statusUpdated,"success");
      router.refresh();
    } catch { toast(fa.error,"error"); }
    finally { setPending(false); }
  }

  function openAdd() {
    setForm({
      ...EMPTY_FORM,
      date,
      studentId: students[0]?.id ?? "",
      classId: students.length ? "" : (classes[0]?.id ?? ""),
    });
    setConflict(null);
    setModal({ open: true });
  }

  function openEdit(s: SessionRow) {
    const d = new Date(s.starts_at);
    setForm({
      studentId: s.student_id ?? "",
      classId: s.class_id ?? "",
      date: tehranIsoDate(d),
      time: tehranTimeInput(d),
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
    if (!form.studentId && !form.classId) return;
    setPending(true);

    try {
      const res = modal.edit
        ? await updateSessionAction({
            id: modal.edit.id,
            studentId: form.studentId || undefined,
            date: form.date,
            time: form.time,
            durationMinutes: form.duration,
            location: form.location,
            topics: form.topics.trim() || null,
            overrideConflict: override,
          })
        : await createSessionAction({
            studentId: form.studentId || undefined,
            classId: form.classId || undefined,
            date: form.date,
            time: form.time,
            durationMinutes: form.duration,
            location: form.location,
            topics: form.topics.trim() || null,
            overrideConflict: override,
          });

      if (!res.ok) {
        if (res.error === "conflict" && res.conflict) {
          setConflict(res.conflict);
          return;
        }
        toast(res.error === "class_members_required" ? fa.classes.membersRequired : fa.error, "error");
        return;
      }

      close();
      toast(fa.sessions.saved, "success");
      if (pathname === "/calendar" && form.date !== date) {
        router.push(`/calendar?day=${form.date}`);
      }
      router.refresh();
    } catch {toast(fa.error,"error");}
    finally {setPending(false);}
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

  if (!canCreate && sessions.length === 0 && !classOnly) {
    return (
      <div className="mm-surface mm-empty">
        <span className="mm-empty-icon"><Users size={26} aria-hidden="true" /></span>
        <p className="mm-empty-title">{fa.sessions.addStudentFirst}</p>
        <Link href="/students" className="mm-primary-button">
          <Plus size={18} aria-hidden="true" />
          {fa.students.addTitle}
        </Link>
      </div>
    );
  }

  return (
    <section className="mm-session-section">
      <div className="mm-session-toolbar">
        <h2 className="mm-section-title">{title ?? fa.sessions.dailyTitle}</h2>
        <button type="button" onClick={openAdd} disabled={!canCreate} className="mm-primary-button">
          <Plus size={18} aria-hidden="true" />
          {fa.calendar.addOnDay}
        </button>
      </div>

      {classOnly && !canCreate && <p className="text-xs text-mm-muted">{fa.classes.membersRequired}</p>}
      {sessions.length === 0 ? (
        <div className="mm-surface mm-empty">
          <span className="mm-empty-icon"><CalendarDays size={27} strokeWidth={1.6} aria-hidden="true" /></span>
          <p className="mm-empty-title">{classOnly ? fa.classes.noSessions : fa.sessions.noOnDay}</p>
        </div>
      ) : (
        <div className="mm-session-grid">
          {sessions.map((s) => {
          const start = new Date(s.starts_at);
          const end = addMinutes(start, s.duration_minutes);
          const st = STATUS_STYLE[s.status] ?? STATUS_STYLE.scheduled;

          return (
            <div
              key={s.id}
              className="mm-surface mm-session-card"
            >
              <div className="mm-session-head">
                <span className="mm-avatar" aria-hidden="true">{s.class_id ? <Users size={20} /> : s.full_name.trim().charAt(0) || "م"}</span>
                <div className="flex-1 min-w-0">
                  <Link href={s.class_id ? `/classes/${s.class_id}` : `/students/${s.student_id}`} className="mm-session-name hover:underline">{s.full_name}</Link>
                  <p className="mt-1 text-xs text-mm-muted">{s.class_id ? `${fa.classes.group} · ${toFaDigits(s.members.length)} ${fa.classes.memberCount}${s.location ? " · " : ""}` : ""}{locationLabel(s.location)}</p>
                </div>
                <span className="mm-session-time" dir="ltr">{formatTimeTehran(start)}</span>
                <span className={`rounded-full px-3 py-1 text-xs ${st.cls}`}>{st.label}</span>
              </div>

              <p className="mm-session-details">
                <Clock size={15} aria-hidden="true" />
                <span>{[
                  classOnly ? formatTehranJalaliDate(start) : null,
                  `${formatTimeTehran(start)} تا ${formatTimeTehran(end)}`,
                  s.topics_covered,
                ].filter(Boolean).join(" · ")}</span>
              </p>

              {s.class_id && s.status === "done" && (
                <div className="mm-attendance-list">
                  {s.members.map(m=><div key={m.student_id}><span>{m.full_name}</span>
                    <span className={m.attendance==="present"?"text-mm-primary":"text-mm-muted"}>
                      {m.attendance==="present"?fa.classes.present:m.attendance==="absent"?fa.classes.absent:m.attendance==="excused"?fa.classes.excused:fa.classes.attendancePending}
                    </span></div>)}
                </div>
              )}
              {s.status === "scheduled" && (
                <div className="mm-session-actions flex flex-wrap items-center gap-2 text-sm">
                  {s.class_id ? (
                    <button type="button" onClick={()=>openAttendance(s)} disabled={!s.members.length} className="mm-primary-button">{fa.classes.finish}</button>
                  ) : <>
                    <button type="button" onClick={()=>setStatus(s.id,"done")} className="mm-primary-button">{fa.dashboard.markDone}</button>
                    <button type="button" onClick={()=>setStatus(s.id,"no_show")} className="mm-secondary-button mm-warning-button">{fa.sessions.markNoShow}</button>
                  </>}
                  <button
                    type="button"
                    onClick={() => setStatus(s.id, "canceled")}
                    className="mm-secondary-button"
                  >
                    {fa.sessions.cancelSession}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="mm-secondary-button"
                  >
                    {fa.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(s.id)}
                    className="mm-secondary-button mm-danger-button"
                  >
                    {fa.delete}
                  </button>
                </div>
              )}

              {s.status !== "scheduled" && (
                <div className="mm-session-actions flex flex-wrap items-center gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => setStatus(s.id, "scheduled")}
                    className="mm-secondary-button"
                  >
                    {fa.sessions.restoreScheduled}
                  </button>
                  {s.status === "canceled" && (
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      className="mm-secondary-button mm-danger-button"
                    >
                      {fa.delete}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
          })}
        </div>
      )}

      {attendanceSession && (
        <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/40" onClick={()=>!pending && setAttendanceSession(null)} />
          <div className="mm-modal-panel relative z-10 w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
            <h2 className="font-bold mb-1">{fa.classes.attendance} · {attendanceSession.full_name}</h2>
            <p className="text-sm text-mm-muted mb-4">{fa.classes.attendanceHint}</p>
            <div className="grid gap-3">
              {attendanceSession.members.map(m=><label key={m.student_id} className="mm-attendance-field">
                <span>{m.full_name}</span>
                <select className="mm-input" value={attendance[m.student_id]??"present"}
                  onChange={e=>setAttendance(a=>({...a,[m.student_id]:e.target.value as AttendanceStatus}))}>
                  <option value="present">{fa.classes.present}</option>
                  <option value="absent">{fa.classes.absent}</option>
                  <option value="excused">{fa.classes.excused}</option>
                </select>
              </label>)}
            </div>
            <div className="flex gap-2 mt-4">
              <button type="button" disabled={pending} onClick={finishAttendance} className="mm-primary-button flex-1">{pending?fa.loading:fa.save}</button>
              <button type="button" disabled={pending} onClick={()=>setAttendanceSession(null)} className="mm-secondary-button">{fa.cancel}</button>
            </div>
          </div>
        </div>
      )}

      {modal.open && (
        <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/40" onClick={close} />

          <div className="mm-modal-panel animate-slide-up relative z-10 w-full max-w-md rounded-t-2xl bg-white p-5 pb-8 shadow-xl sm:rounded-2xl sm:pb-5">
            <h2 className="mb-4 font-bold">
              {modal.edit ? fa.edit : fa.sessions.new}
            </h2>

            <div className="space-y-3">
              <JalaliDateInput label={fa.sessions.date} value={form.date} onChange={(value) => { setForm({ ...form, date: value }); setConflict(null); }} />
              {modal.edit?.class_id ? (
                <div className="mm-input">{fa.classes.group} · {modal.edit.full_name}</div>
              ) : (
                <label className="block">
                  <span className="mb-1 block text-xs text-gray-500">{fa.classes.sessionTarget}</span>
                  <select value={form.classId ? "class:"+form.classId : form.studentId ? "student:"+form.studentId : ""}
                    onChange={e=>{
                      const [type,id]=e.target.value.split(":");
                      setForm({...form,studentId:type==="student"?id:"",classId:type==="class"?id:""});
                      setConflict(null);
                    }} className="mm-input">
                    <option value="">{fa.classes.chooseTarget}</option>
                    {(students.length>0 || modal.edit?.student_id) && <optgroup label={fa.classes.private}>
                      {modal.edit?.student_id && !students.some(st=>st.id===modal.edit?.student_id) &&
                        <option value={"student:"+modal.edit.student_id}>{modal.edit.full_name}</option>}
                      {students.map(st=><option key={st.id} value={"student:"+st.id}>{st.full_name}</option>)}
                    </optgroup>}
                    {!modal.edit && classes.length>0 && <optgroup label={fa.classes.group}>
                      {classes.map(c=><option key={c.id} value={"class:"+c.id}>{c.name} ({toFaDigits(c.member_count)} {fa.classes.memberCount})</option>)}
                    </optgroup>}
                  </select>
                </label>
              )}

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
                      { setForm({ ...form, time: e.target.value }); setConflict(null); }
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
                      { setForm({ ...form, duration: Number(e.target.value) }); setConflict(null); }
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
                  disabled={pending || (!form.studentId && !form.classId) || !form.time}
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
    </section>
  );
}
