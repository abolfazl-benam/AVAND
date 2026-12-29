"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronUp, UserRound, CreditCard } from "lucide-react";
import { fa } from "@/lib/fa";
import LogoutButton from "@/components/LogoutButton";

export default function AccountMenu({ userName }: { userName: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className="mm-account-wrap" ref={root}>
      <button ref={trigger} type="button" className="mm-sidebar-account" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls={open ? id : undefined}>
        <span className="mm-avatar mm-account-avatar" aria-hidden="true">{userName.trim().charAt(0) || "م"}</span>
        <span className="min-w-0 flex-1 text-right">
          <span className="mm-account-name">{userName}</span>
          <span className="mm-account-role">{fa.nav.account}</span>
        </span>
        <ChevronUp size={17} className={open ? "rotate-180 shrink-0" : "shrink-0"} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="mm-account-menu animate-fade-in">
          <Link href="/settings#profile" onClick={() => setOpen(false)}><UserRound size={17} />{fa.nav.accountInfo}</Link>
          <Link href="/settings#subscription" onClick={() => setOpen(false)}><CreditCard size={17} />{fa.settings.subscriptionSection}</Link>
          <div className="mm-account-menu-divider" />
          <LogoutButton className="mm-account-logout" />
        </div>
      )}
    </div>
  );
}
