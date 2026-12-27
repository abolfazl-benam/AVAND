import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import { signOutAction } from "@/actions/auth";
import ProfileNameForm from "@/components/ProfileNameForm";
import { formatJalaliDate, parseIsoDate } from "@/lib/date";

interface SubscriptionRow {
  plan: string;
  expires_at: string;
}

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subs = await query<SubscriptionRow>(
    `select plan, to_char(expires_at, 'YYYY-MM-DD') as expires_at
     from public.subscriptions
     where teacher_id = $1
       and status = 'active'
       and expires_at >= current_date
     order by expires_at desc
     limit 1`,
    [user.id]
  );

  const activeSub = subs[0] ?? null;
  const expiresText = activeSub
    ? fa.settings.planExpires.replace(
        "{date}",
        formatJalaliDate(parseIsoDate(activeSub.expires_at))
      )
    : null;

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 pb-24 pt-6">
      <h1 className="text-xl font-bold">{fa.settings.title}</h1>

      {/* اطلاعات حساب */}
      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-bold">
          {fa.settings.profileSection}
        </h2>

        <ProfileNameForm initialName={user.full_name} />

        <div className="mt-4 border-t pt-3">
          <div className="text-xs text-gray-500">
            {fa.settings.phoneLabel}
          </div>
          <div className="mt-1 font-bold" dir="ltr">
            {user.phone}
          </div>
          <div className="mt-0.5 text-[11px] text-gray-400">
            {fa.settings.phoneHint}
          </div>
        </div>
      </section>

      {/* وضعیت اشتراک */}
      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-sm font-bold">
          {fa.settings.subscriptionSection}
        </h2>

        {activeSub ? (
          <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            <div className="font-bold">{fa.settings.premiumPlan}</div>
            {expiresText && (
              <div className="mt-1 text-xs">{expiresText}</div>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-stone-50 p-3 text-sm text-stone-700">
            <div className="font-bold">{fa.settings.freePlan}</div>
            <div className="mt-1 text-xs text-stone-500">
              {fa.settings.upgradeHint}
            </div>
          </div>
        )}
      </section>

      {/* یادآوری‌ها (placeholder تا مرحله ۱۰) */}
      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-sm font-bold">
          {fa.settings.reminderSection}
        </h2>
        <div className="rounded-xl border border-dashed p-3 text-xs text-gray-500">
          <div className="font-bold text-gray-700">{fa.reminder.enabled}</div>
          <div className="mt-1">{fa.settings.telegramSoon}</div>
        </div>
      </section>

      {/* خروج */}
      <form action={signOutAction}>
        <button
          type="submit"
          className="w-full rounded-xl border border-red-200 bg-red-50 py-3 text-sm font-bold text-red-700"
        >
          {fa.settings.logout}
        </button>
      </form>
    </div>
  );
}