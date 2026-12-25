"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { fa } from "@/lib/fa";

const items = [
  { href: "/", label: fa.nav.dashboard, icon: "🏠" },
  { href: "/calendar", label: fa.nav.calendar, icon: "📅" },
  { href: "/students", label: fa.nav.students, icon: "👥" },
  { href: "/finance", label: fa.nav.finance, icon: "💰" },
  { href: "/settings", label: fa.nav.settings, icon: "⚙️" },
] as const;

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-white">
      <div className="mx-auto grid max-w-md grid-cols-5">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${
                active
                  ? "font-bold text-teal-700"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}