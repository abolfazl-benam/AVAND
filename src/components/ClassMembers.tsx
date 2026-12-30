"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {UserPlus, UserMinus} from "lucide-react";
import {addClassStudentAction,removeClassStudentAction,setClassActiveAction} from "@/actions/classes";
import {fa} from "@/lib/fa";
import {formatToman,toFaDigits} from "@/lib/date";
import {useToast} from "@/components/ui/Toast";
import {useConfirm} from "@/components/ui/ConfirmDialog";

type Member={id:string;full_name:string;is_active:boolean;is_member:boolean;balance:number|string};
export default function ClassMembers({classId,active,rate,members,available}:{classId:string;active:boolean;rate:number;members:Member[];available:{id:string;full_name:string}[]}) {
  const router=useRouter(),toast=useToast(),confirm=useConfirm();
  const [studentId,setStudentId]=useState("");
  const [pending,setPending]=useState(false);
  async function add() {
    if (!studentId||pending)return;
    setPending(true);
    try {
      const r=await addClassStudentAction(classId,studentId);
      if (!r.ok){toast(fa.error,"error");return;}
      setStudentId("");toast(fa.classes.memberAdded,"success");router.refresh();
    }catch{toast(fa.error,"error");}finally{setPending(false);}
  }
  async function remove(id:string) {
    if (pending||!(await confirm(fa.classes.removeConfirm)))return;
    setPending(true);
    try{
      const r=await removeClassStudentAction(classId,id);
      if(!r.ok){toast(fa.error,"error");return;}
      toast(fa.classes.memberRemoved,"success");router.refresh();
    }catch{toast(fa.error,"error");}finally{setPending(false);}
  }
  async function toggle(){
    if (pending||(active&&!(await confirm(fa.classes.archiveConfirm))))return;
    setPending(true);
    try{
      const r=await setClassActiveAction(classId,!active);
      if(!r.ok){toast(fa.error,"error");return;}
      router.refresh();
    }catch{toast(fa.error,"error");}finally{setPending(false);}
  }
  return <section className="mm-surface mm-class-panel">
    <div className="mm-session-toolbar"><h2 className="mm-section-title">{fa.classes.members}</h2><button className="mm-secondary-button" type="button" disabled={pending} onClick={toggle}>{active?fa.classes.archive:fa.classes.activate}</button></div>
    {active && <div className="mm-member-add">
      {available.length ? <>
        <label className="grid gap-1 text-xs flex-1">{fa.classes.chooseMember}
          <select className="mm-input" value={studentId} onChange={e=>setStudentId(e.target.value)}>
            <option value="">{fa.classes.chooseMember}</option>
            {available.map(s=><option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </label>
        <button className="mm-primary-button" type="button" onClick={add} disabled={pending||!studentId}><UserPlus size={17}/>{fa.classes.addMember}</button>
      </> : <p className="text-sm text-mm-muted">{fa.classes.noAvailable}</p>}
      <Link href="/students" className="mm-profile-link">{fa.students.addTitle}</Link>
    </div>}
    <p className="text-xs text-mm-muted my-3">{fa.classes.fixedSnapshot}</p>
    {!members.length && <p className="text-sm text-mm-muted">{fa.classes.noMembers}</p>}
    <div className="grid gap-2">
      {members.map(s=>{
        const balance=Number(s.balance);
        return <div key={s.id} className="mm-member-row">
          <div className="min-w-0 flex-1"><Link className="font-bold break-words hover:underline" href={`/students/${s.id}`}>{s.full_name}</Link>
            {(!s.is_member||!s.is_active)&&<p className="text-xs text-mm-muted">{!s.is_member?fa.classes.formerMember:fa.classes.inactive}</p>}
            <p className={balance<0?"text-xs text-red-700":"text-xs text-mm-muted"}>
              {balance<0?`${toFaDigits(-balance)} جلسه بدهکار · ${formatToman(-balance*rate)}`:balance>0?`${toFaDigits(balance)} جلسه اعتبار`:fa.students.settled}
            </p>
          </div>
          {s.is_member && <button className="mm-secondary-button mm-danger-button" type="button" disabled={pending} onClick={()=>remove(s.id)}><UserMinus size={16}/>{fa.classes.removeMember}</button>}
        </div>;
      })}
    </div>
  </section>;
}
