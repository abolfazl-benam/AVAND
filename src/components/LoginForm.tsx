"use client";

import { useState, useTransition } from "react";
import { signInAction, signUpAction } from "@/actions/auth";
import { fa } from "@/lib/fa";

export default function LoginForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(action: (fd: FormData) => Promise<{ error?: string } | void>) {
    return (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      const fd = new FormData(e.currentTarget);
      startTransition(async () => {
        const res = await action(fd);
        if (res && "error" in res && res.error) {
          setError(res.error);
        }
      });
    };
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border bg-white p-5 shadow-sm">
      <div className="mb-4 grid grid-cols-2 rounded-xl bg-stone-100 p-1 text-sm">
        <button
          type="button"
          onClick={() => { setMode("login"); setError(null); }}
          className={`rounded-lg py-2 ${mode === "login" ? "bg-white font-bold shadow-sm" : "text-stone-500"}`}
        >
          {fa.login.signInTab}
        </button>
        <button
          type="button"
          onClick={() => { setMode("register"); setError(null); }}
          className={`rounded-lg py-2 ${mode === "register" ? "bg-white font-bold shadow-sm" : "text-stone-500"}`}
        >
          {fa.login.registerTab}
        </button>
      </div>

      <form onSubmit={submit(mode === "login" ? signInAction : signUpAction)} className="grid gap-3">
        {mode === "register" && (
          <label className="grid gap-1 text-sm">
            {fa.login.name}
            <input name="full_name" required className="rounded-xl border px-3 py-2.5" placeholder={fa.login.namePlaceholder} />
          </label>
        )}
        <label className="grid gap-1 text-sm">
          {fa.login.phoneLabel}
          <input
            name="phone" required inputMode="tel" dir="ltr"
            className="rounded-xl border px-3 py-2.5 text-left"
            placeholder="09123456789"
          />
        </label>
        <label className="grid gap-1 text-sm">
          {fa.login.password}
          <input name="password" type="password" required minLength={6}
            className="rounded-xl border px-3 py-2.5" placeholder="••••••" />
        </label>

        {error && <p className="rounded-lg bg-red-50 p-2 text-center text-sm text-red-700">{error}</p>}

        <button disabled={pending} className="rounded-xl bg-teal-700 py-3 font-bold text-white disabled:opacity-50">
          {pending ? fa.loading : mode === "login" ? fa.login.submit : fa.login.registerSubmit}
        </button>
      </form>
    </div>
  );
}