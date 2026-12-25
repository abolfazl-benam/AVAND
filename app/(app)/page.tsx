import { fa } from "@/lib/fa";
import { getCurrentUser } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <p className="text-sm text-stone-500">خوش آمدید،</p>
        <h1 className="text-xl font-bold">{user.full_name}</h1>
        <p className="mt-1 text-xs text-stone-400" dir="ltr">
          {user.phone}
        </p>
      </div>

      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="mb-1 font-bold">{fa.dashboard.todaysSessions}</div>
        <div className="text-sm text-stone-500">
          {fa.dashboard.noSessionsToday}
        </div>
      </div>
    </div>
  );
}