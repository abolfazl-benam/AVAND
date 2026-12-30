"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {Plus, Pencil} from "lucide-react";
import {fa} from "@/lib/fa";
import {parseMoney} from "@/lib/money";
import {createClassAction, updateClassAction} from "@/actions/classes";
import {useToast} from "@/components/ui/Toast";

export default function ClassForm({initial}:{initial?:{id:string;name:string;subject:string|null}}) {
  const router=useRouter();
  const toast=useToast();
  const [open,setOpen]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const fd=new FormData(e.currentTarget);
    if (!initial && parseMoney(String(fd.get("session_rate")??""))===null) {setError(fa.finance.invalidRate);return;}
    if (initial) fd.set("id",initial.id);
    setPending(true);setError("");
    try {
      const result=initial ? await updateClassAction(fd) : await createClassAction(fd);
      if (!result.ok) {setError(result.error==="invalid_name"?fa.classes.invalidName:result.error==="invalid_rate"?fa.finance.invalidRate:fa.error);return;}
      toast(fa.classes.saved,"success");setOpen(false);
      if (!initial && result.id) router.push("/classes/"+result.id);
      router.refresh();
    } catch {setError(fa.error);}
    finally{setPending(false);}
  }
  return <>
    <button className={initial?"mm-secondary-button":"mm-primary-button"} type="button" onClick={()=>{setError("");setOpen(true);}}>
      {initial?<Pencil size={17}/>:<Plus size={18}/>}
      {initial?fa.edit:fa.classes.new}
    </button>
    {open && <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/40" onClick={()=>!pending&&setOpen(false)}/>
      <form className="mm-modal-panel relative z-10 w-full max-w-md rounded-t-2xl bg-white p-5 space-y-4 sm:rounded-2xl" onSubmit={submit}>
        <h2 className="font-bold">{initial?fa.edit:fa.classes.new}</h2>
        <label className="grid gap-1 text-sm">{fa.classes.name}<input className="mm-input" name="name" required maxLength={120} defaultValue={initial?.name??""} placeholder="مثلاً ریاضی دوازدهم"/></label>
        <label className="grid gap-1 text-sm">{fa.classes.subject}<input className="mm-input" name="subject" maxLength={120} defaultValue={initial?.subject??""}/></label>
        {!initial && <label className="grid gap-1 text-sm">{fa.classes.rate}<input className="mm-input text-left" dir="ltr" name="session_rate" inputMode="numeric" placeholder="۲۵۰٬۰۰۰" required/><span className="text-xs text-mm-muted">{fa.classes.rateHint}</span></label>}
        {error && <p className="text-sm text-red-700 bg-red-50 rounded-lg p-2">{error}</p>}
        <div className="flex gap-2"><button type="submit" className="mm-primary-button flex-1" disabled={pending}>{pending?fa.loading:fa.save}</button><button type="button" className="mm-secondary-button" disabled={pending} onClick={()=>setOpen(false)}>{fa.cancel}</button></div>
      </form>
    </div>}
  </>;
}
