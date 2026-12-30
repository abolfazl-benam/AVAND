import Link from "next/link";
import {redirect} from "next/navigation";
import {GraduationCap,Users,ChevronLeft} from "lucide-react";
import {getCurrentUser} from "@/lib/auth-helpers";
import {listClasses} from "@/lib/classes";
import {fa} from "@/lib/fa";
import {formatToman,formatTehranJalaliDate,formatTimeTehran,toFaDigits} from "@/lib/date";
import ClassForm from "@/components/ClassForm";

export default async function ClassesPage(){
  const user=await getCurrentUser();
  if(!user)redirect("/login");
  const classes=await listClasses(user.id);
  return <div className="mm-page">
    <header className="mm-page-heading"><div><h1>{fa.classes.title}</h1><p>{toFaDigits(classes.filter(c=>c.is_active).length)} کلاس فعال</p></div><ClassForm/></header>
    {!classes.length?<section className="mm-surface mm-empty"><span className="mm-empty-icon"><GraduationCap size={28}/></span><p className="mm-empty-title">{fa.classes.empty}</p><p className="text-sm text-mm-muted">{fa.classes.createHint}</p></section>:
    <div className="mm-class-grid">{classes.map(c=><Link key={c.id} href={`/classes/${c.id}`} className="mm-surface mm-class-card">
      <div className="flex items-start gap-3"><span className="mm-avatar"><GraduationCap size={22}/></span><div className="flex-1 min-w-0"><h2 className="font-bold text-lg break-words">{c.name}</h2>{c.subject&&<p className="text-sm text-mm-muted">{c.subject}</p>}</div><span className={`rounded-full py-1 px-2 text-xs ${c.is_active?"bg-mm-soft text-mm-primary":"bg-gray-100 text-mm-muted"}`}>{c.is_active?fa.classes.active:fa.classes.inactive}</span></div>
      <div className="mm-student-money"><div><span><Users size={15} className="inline"/> {fa.classes.members}</span><strong>{toFaDigits(c.member_count)}</strong></div><div><span>{fa.classes.rate}</span><strong>{formatToman(Number(c.session_rate))}</strong></div></div>
      <p className="text-sm text-mm-muted">{c.next_at?`${fa.classes.next}: ${formatTehranJalaliDate(new Date(c.next_at))} · ${formatTimeTehran(new Date(c.next_at))}`:fa.classes.noUpcoming}</p>
      <span className="mm-profile-link">{fa.classes.manage}<ChevronLeft size={17}/></span>
    </Link>)}</div>}
  </div>;
}
