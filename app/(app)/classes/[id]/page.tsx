import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {ArrowRight,GraduationCap} from "lucide-react";
import {getCurrentUser} from "@/lib/auth-helpers";
import {query} from "@/lib/db";
import {fa} from "@/lib/fa";
import {formatToman,tehranIsoDate,toFaDigits} from "@/lib/date";
import {activeClassOptions,getGroupAccounts} from "@/lib/classes";
import {SESSION_COLUMNS,SESSION_JOINS,serializeSession,type RawSessionRow} from "@/lib/session-rows";
import ClassForm from "@/components/ClassForm";
import ClassMembers from "@/components/ClassMembers";
import DaySessions from "@/components/DaySessions";
import PaymentModal from "@/components/PaymentModal";

export default async function ClassPage({params}:{params:Promise<{id:string}>}){
  const user=await getCurrentUser();
  if(!user)redirect("/login");
  const {id}=await params;
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))notFound();
  const found=await query<{id:string;name:string;subject:string|null;session_rate:number|string;is_active:boolean}>(
    "select id,name,subject,session_rate,is_active from public.classes where id=$1 and teacher_id=$2",[id,user.id]
  );
  const c=found[0];
  if(!c)notFound();
  const [members,available,sessions,options,accounts]=await Promise.all([
    query<{id:string;full_name:string;is_active:boolean;is_member:boolean;balance:number|string}>(
      `select st.id,st.full_name,st.is_active,a.is_member,a.balance
       from public.student_class_accounts a join public.students st on st.id=a.student_id and st.teacher_id=a.teacher_id
       where a.class_id=$1 and a.teacher_id=$2 order by a.is_member desc,st.full_name`,[id,user.id]),
    query<{id:string;full_name:string}>(
      `select st.id,st.full_name from public.students st where st.teacher_id=$1 and st.is_active
       and not exists(select 1 from public.class_students m where m.class_id=$2 and m.student_id=st.id) order by st.full_name`,[user.id,id]),
    query<RawSessionRow>(`select ${SESSION_COLUMNS} ${SESSION_JOINS} where s.teacher_id=$1 and s.class_id=$2
      order by (s.status='scheduled') desc, case when s.status='scheduled' then s.starts_at end asc, s.starts_at desc limit 50`,[user.id,id]),
    activeClassOptions(user.id),
    getGroupAccounts(user.id)
  ]);
  const groupAccounts=accounts.filter(a=>a.class_id===id);
  const activeCount=members.filter(m=>m.is_member&&m.is_active).length;
  return <div className="mm-page">
    <Link href="/classes" className="mm-secondary-button mm-back-button"><ArrowRight size={17}/>{fa.classes.back}</Link>
    <section className="mm-surface mm-profile-card">
      <div className="mm-profile-heading">
        <span className="mm-avatar mm-profile-avatar"><GraduationCap size={28}/></span>
        <div className="flex-1 min-w-0"><p className="text-sm text-mm-muted">{fa.classes.group}</p><h1 className="font-bold text-2xl break-words">{c.name}</h1>{c.subject&&<p className="text-sm text-mm-muted">{c.subject}</p>}</div>
        <ClassForm initial={{id:c.id,name:c.name,subject:c.subject}}/>
      </div>
      <div className="mm-class-summary">
        <div><span>{fa.classes.rate}</span><strong>{formatToman(Number(c.session_rate))}</strong></div>
        <div><span>{fa.classes.members}</span><strong>{toFaDigits(activeCount)} {fa.classes.active}</strong></div>
        <div><span>{fa.classes.status}</span><strong>{c.is_active?fa.classes.active:fa.classes.inactive}</strong></div>
      </div>
    </section>
    <div className="mm-class-detail">
      <ClassMembers classId={id} active={c.is_active} rate={Number(c.session_rate)} members={members} available={available}/>
      <section className="mm-surface mm-class-panel">
        <h2 className="mm-section-title mb-3">{fa.classes.account}</h2>
        <div className="mm-class-summary">
          <div><span>{fa.classes.totalDebt}</span><strong className="text-red-700">{formatToman(groupAccounts.reduce((sum,a)=>sum+Math.max(0,-Number(a.balance))*Number(a.session_rate),0))}</strong></div>
        </div>
        <div className="mt-4"><PaymentModal students={members.map(m=>({id:m.id,full_name:m.full_name,session_rate:null}))} groupAccounts={groupAccounts} defaultClassId={id} groupOnly/></div>
      </section>
      <div className="mm-surface mm-agenda-panel mm-class-sessions">
        <DaySessions date={tehranIsoDate()} sessions={sessions.map(serializeSession)} students={[]} classes={options.filter(o=>o.id===id)} classOnly title={fa.classes.sessions}/>
      </div>
    </div>
  </div>;
}
