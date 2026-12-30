import LogoutButton from "@/components/LogoutButton";
import { UserRound, CreditCard } from "lucide-react";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";
import { fa } from "@/lib/fa";
import ProfileNameForm from "@/components/ProfileNameForm";
import { formatJalaliDate, parseIsoDate } from "@/lib/date";
import TelegramConnect from "@/components/TelegramConnect";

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
const prof = await query<{ telegram_chat_id: string | null }>(
  `select telegram_chat_id from public.profiles where id = $1`,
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
    <div className="mm-page">
      <header className="mm-page-heading"><h1>{fa.settings.title}</h1></header>

      <div className="mm-settings-grid">
      <section id="profile" className="mm-surface mm-settings-card">
        <div className="mm-settings-title"><span><UserRound size={21} aria-hidden="true" /></span><h2>{fa.settings.profileSection}</h2></div>

        <ProfileNameForm initialName={user.full_name} />

        <div className="mt-4 border-t pt-3">
          <div className="text-xs text-gray-500">
            {fa.settings.phoneLabel}
          </div>
          <div className="mt-1 font-bold text-right" dir="ltr">
            {user.phone}
          </div>
          <div className="mt-0.5 text-[11px] text-gray-400">
            {fa.settings.phoneHint}
          </div>
        </div>
        <div className="mm-settings-logout"><LogoutButton /></div>
      </section>

      <section id="subscription" className="mm-surface mm-settings-card">
        <div className="mm-settings-title"><span><CreditCard size={21} aria-hidden="true" /></span><h2>{fa.settings.subscriptionSection}</h2></div>

        {activeSub ? (
          <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            <div className="font-bold">{fa.settings.premiumPlan}</div>
            {expiresText && (
              <div className="mt-1 text-xs">{expiresText}</div>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-mm-soft p-4 text-sm text-mm-primary">
            <div className="font-bold">{fa.settings.freePlan}</div>
            <div className="mt-1 text-xs text-stone-500">
              {fa.settings.upgradeHint}
            </div>
          </div>
        )}
      </section>
      <TelegramConnect
        connected={Boolean(prof[0]?.telegram_chat_id)}
        botUsername={process.env.TELEGRAM_BOT_USERNAME ?? ""}
       />

      </div>
    </div>
  );
}