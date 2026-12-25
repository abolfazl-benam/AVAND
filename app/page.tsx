import { fa } from "@/lib/fa";
import { signOutAction } from "@/actions/auth";

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <div className="flex flex-col items-center gap-2">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-700 text-3xl text-white">
          م
        </div>
        <h1 className="text-3xl font-bold">{fa.appName}</h1>
        <p className="max-w-sm text-center text-stone-600">{fa.appDescription}</p>
      </div>
      <div className="grid w-full max-w-sm gap-2 text-sm">
        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <div className="mb-1 font-bold">{fa.dashboard.todaysSessions}</div>
          <div className="text-stone-500">{fa.dashboard.noSessionsToday}</div>
        </div>
        <div className="rounded-xl border bg-white p-4 text-stone-500 shadow-sm">
          قدم‌های بعدی ساخت: ورود با شماره موبایل → دانش‌آموزان → تقویم → امور مالی
        </div>
        <form action={signOutAction}>
          <button type="submit" className="w-full rounded-xl border border-red-200 bg-red-50 py-2 text-center text-sm text-red-700">
            خروج از حساب
          </button>
        </form>
      </div>
    </main>
  );
}