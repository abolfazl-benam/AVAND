"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  CalendarDays,
  Users,
  Wallet,
  Settings,
} from "lucide-react";
import { fa } from "@/lib/fa";

const TABS = [
  { href: "/", label: fa.nav.dashboard, Icon: Home },
  { href: "/calendar", label: fa.nav.calendar, Icon: CalendarDays },
  { href: "/students", label: fa.nav.students, Icon: Users },
  { href: "/finance", label: fa.nav.finance, Icon: Wallet },
  { href: "/settings", label: fa.nav.settings, Icon: Settings },
] as const;

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-white">
      <div className="mx-auto flex max-w-md">
        {TABS.map(({ href, label, Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] transition-colors ${
                active ? "text-emerald-600" : "text-gray-400"
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}