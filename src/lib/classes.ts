import { query } from "@/lib/db";

export type ClassOption = { id: string; name: string; member_count: number };

export async function activeClassOptions(teacherId: string): Promise<ClassOption[]> {
  return query<ClassOption>(
    `select c.id, c.name, count(st.id)::int as member_count
     from public.classes c
     join public.class_students m on m.class_id=c.id and m.teacher_id=c.teacher_id
     join public.students st on st.id=m.student_id and st.teacher_id=c.teacher_id and st.is_active
     where c.teacher_id=$1 and c.is_active
     group by c.id, c.name having count(st.id)>=2 order by c.name`,
    [teacherId]
  );
}

export type ClassSummary = {
  id: string;
  name: string;
  subject: string | null;
  session_rate: number | string;
  is_active: boolean;
  member_count: number;
  active_member_count: number;
  next_at: string | Date | null;
};

export async function listClasses(teacherId: string, limit?: number): Promise<ClassSummary[]> {
  return query<ClassSummary>(
    `select c.id,c.name,c.subject,c.session_rate,c.is_active,
       (select count(*)::int from public.class_students m
        where m.class_id=c.id and m.teacher_id=c.teacher_id) as member_count,
       (select count(*)::int from public.class_students m join public.students st on st.id=m.student_id
        where m.class_id=c.id and m.teacher_id=c.teacher_id and st.teacher_id=c.teacher_id and st.is_active) as active_member_count,
       (select min(s.starts_at) from public.sessions s where s.class_id=c.id and s.teacher_id=c.teacher_id
        and s.status='scheduled' and s.starts_at>=now()) as next_at
     from public.classes c where c.teacher_id=$1
     order by c.is_active desc, next_at asc nulls last, c.created_at desc
     limit $2`, [teacherId, limit ?? null]
  );
}

export type GroupAccount = {
  class_id: string;
  class_name: string;
  student_id: string;
  session_rate: number | string;
  balance: number | string;
  is_member: boolean;
};
export function getGroupAccounts(teacherId: string): Promise<GroupAccount[]> {
  return query<GroupAccount>(`select class_id,class_name,student_id,session_rate,balance,is_member
    from public.student_class_accounts where teacher_id=$1 order by class_name`, [teacherId]);
}
