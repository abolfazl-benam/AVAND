import { fa } from "@/lib/fa";
import { signOutAction } from "@/actions/auth";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-xl font-bold">{fa.nav.settings}</h1>
      <form action={signOutAction}>
        <button
          type="submit"
          className="w-full rounded-xl border border-red-200 bg-red-50 py-3 text-sm font-bold text-red-700"
        >
          خروج از حساب
        </button>
      </form>
    </div>
  );
}