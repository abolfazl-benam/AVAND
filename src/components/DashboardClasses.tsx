import Link from "next/link";
import { GraduationCap, ChevronLeft, Users, Plus } from "lucide-react";
import { fa } from "@/lib/fa";
import { formatToman, formatTehranJalaliDate, formatTimeTehran, toFaDigits } from "@/lib/date";
import type { ClassSummary } from "@/lib/classes";

export default function DashboardClasses({classes}:{classes:ClassSummary[]}) {
  const active=classes.filter(c=>c.is_active);
  return (
    <section className="mm-surface mm-dashboard-classes">
      <div className="mm-session-toolbar">
        <h2 className="mm-section-title flex items-center gap-2"><GraduationCap size={22} className="text-mm-primary"/>{fa.classes.mine}</h2>
        <Link href="/classes" className="mm-secondary-button">{fa.classes.viewAll}<ChevronLeft size={16}/></Link>
      </div>
      {active.length===0 ? <div className="mm-class-empty">
        <p className="font-bold">{classes.length?fa.classes.noActiveClasses:fa.classes.empty}</p>
        <p className="text-sm text-mm-muted">{fa.classes.createHint}</p>
        <Link href="/classes" className="mm-primary-button"><Plus size={17}/>{fa.classes.new}</Link>
      </div> : <div className="mm-dashboard-class-grid">
        {active.map(c=><Link className="mm-dashboard-class" key={c.id} href={`/classes/${c.id}`}>
          <div className="flex items-center gap-2"><span className="mm-avatar"><GraduationCap size={21}/></span><strong className="break-words">{c.name}</strong></div>
          <div className="mm-class-meta"><Users size={15}/>{toFaDigits(c.member_count)} {fa.classes.memberCount} · {formatToman(Number(c.session_rate))}</div>
          <p className="text-xs text-mm-muted">{c.next_at ? `${formatTehranJalaliDate(new Date(c.next_at))} · ${formatTimeTehran(new Date(c.next_at))}` : fa.classes.noUpcoming}</p>
          <span className="mm-profile-link">{fa.classes.manage}<ChevronLeft size={16}/></span>
        </Link>)}
      </div>}
    </section>
  );
}
