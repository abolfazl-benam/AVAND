"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CalendarDays, Users, Wallet, Settings, GraduationCap } from "lucide-react";
import { fa } from "@/lib/fa";
import BrandMark from "@/components/BrandMark";
import AccountMenu from "@/components/AccountMenu";

const TABS = [
  { href: "/", label: fa.nav.dashboard, desktopLabel: fa.dashboard.title, Icon: Home },
  { href: "/calendar", label: fa.nav.calendar, desktopLabel: fa.nav.calendar, Icon: CalendarDays },
  { href: "/students", label: fa.nav.students, desktopLabel: fa.nav.students, Icon: Users },
  { href: "/classes", label: fa.nav.classes, desktopLabel: fa.nav.classes, Icon: GraduationCap },
  { href: "/finance", label: fa.nav.finance, desktopLabel: fa.nav.finance, Icon: Wallet },
  { href: "/settings", label: fa.nav.settings, desktopLabel: fa.nav.settings, Icon: Settings },
] as const;

export default function BottomNav({ userName }: { userName: string }) {
  const pathname = usePathname();

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <>
      <aside className="mm-sidebar">
        <Link href="/" className="mm-brand mm-sidebar-brand">
          <BrandMark />
          <span>{fa.appName}</span>
        </Link>
        <nav className="mm-desktop-nav" aria-label={fa.nav.mainLabel}>
          {TABS.map(({ href, desktopLabel, Icon }) => {
            const active = isActive(href);
            return (
              <Link key={href} href={href} className={`mm-nav-link ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined}>
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                <span>{desktopLabel}</span>
              </Link>
            );
          })}
        </nav>
        <AccountMenu userName={userName} />
      </aside>

      <nav className="mm-bottom-nav" aria-label={fa.nav.mainLabel}>
        <div className="mm-bottom-items">
          {TABS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <Link key={href} href={href} className={`mm-bottom-link ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined}>
                <span className="mm-bottom-icon"><Icon size={21} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" /></span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}