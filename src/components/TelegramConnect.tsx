"use client";
import { useToast } from "@/components/ui/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useState } from "react";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { toFaDigits } from "@/lib/date";
import {
  generateLinkCodeAction,
  disconnectTelegramAction,
  sendTestReminderAction,
} from "@/actions/telegram";

export default function TelegramConnect({
  connected,
  botUsername,
}: {
  connected: boolean;
  botUsername: string;
}) {
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function connect() {
    setBusy(true);
    setMsg("");
    const r = await generateLinkCodeAction();
    setBusy(false);
    if (r.ok && r.code) setCode(r.code);
  }

  async function disconnect() {
    if (!(await confirm(fa.reminder.disconnectConfirm))) return;
    setBusy(true);
    await disconnectTelegramAction();
    setBusy(false);
    setCode(null);
    toast(fa.reminder.disconnected, "success");
    router.refresh();
  }

  async function test() {
    setBusy(true);
    setMsg("");
    const r = await sendTestReminderAction();
    setBusy(false);
    setMsg(
      r.sent > 0
        ? `${toFaDigits(r.sent)} پیام ${fa.reminder.testSent}`
        : fa.reminder.testNone
    );
  }

  return (
    <div className="mm-surface mm-settings-card">
      <div className="mm-settings-title"><span><Bell size={21} aria-hidden="true" /></span><h2>{fa.reminder.enabled}</h2></div>

      {connected ? (
        <>
          <p className="text-xs text-emerald-700">{fa.reminder.connected}</p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <button
              type="button"
              onClick={test}
              disabled={busy}
              className="mm-primary-button"
            >
              {fa.reminder.sendTest}
            </button>
            <button
              type="button"
              onClick={disconnect}
              disabled={busy}
              className="mm-secondary-button mm-danger-button disabled:opacity-50"
            >
              {fa.reminder.disconnect}
            </button>
          </div>
          {msg && <p className="mt-3 text-sm text-mm-muted" role="status">{msg}</p>}
        </>
      ) : code ? (
        <>
          <p className="text-xs text-gray-600">{fa.reminder.codeInstruction}</p>
          <p
            className="my-2 text-center text-2xl font-bold tracking-widest"
            dir="ltr"
          >
            {toFaDigits(code)}
          </p>
          <a
            href={`https://t.me/${botUsername}?start=${code}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl bg-emerald-600 py-2.5 text-center text-sm font-bold text-white"
          >
            {fa.reminder.openBot}
          </a>
        </>
      ) : (
        <>
          <p className="text-xs text-gray-500">{fa.reminder.notConnected}</p>
          <button
            type="button"
            onClick={connect}
            disabled={busy}
            className="mt-3 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {fa.reminder.linkBot}
          </button>
        </>
      )}
    </div>
  );
}