import type { MemberAttendance } from "@/lib/group-rules";

export type SessionRow = {
  id:string;
  student_id:string|null;
  class_id:string|null;
  full_name:string;
  starts_at:string;
  duration_minutes:number;
  location:string|null;
  status:string;
  topics_covered:string|null;
  members:MemberAttendance[];
};
export type RawSessionRow = Omit<SessionRow,"starts_at"> & {starts_at:string|Date};

export const SESSION_COLUMNS = `s.id,s.student_id,s.class_id,s.starts_at,s.duration_minutes,
  s.location,s.status,s.topics_covered,coalesce(c.name,st.full_name) as full_name,
  coalesce((select jsonb_agg(jsonb_build_object('student_id',a.student_id,
    'full_name',m.full_name,'attendance',a.attendance) order by m.full_name)
    from public.class_session_students a join public.students m on m.id=a.student_id and m.teacher_id=a.teacher_id
    where a.session_id=s.id and a.teacher_id=s.teacher_id), '[]'::jsonb) as members`;
export const SESSION_JOINS = `from public.sessions s
  left join public.students st on st.id=s.student_id and st.teacher_id=s.teacher_id
  left join public.classes c on c.id=s.class_id and c.teacher_id=s.teacher_id`;

export function serializeSession(row:RawSessionRow):SessionRow {
  return {...row,starts_at:new Date(row.starts_at).toISOString()};
}
