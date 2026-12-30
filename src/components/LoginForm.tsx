"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signInAction, signUpAction } from "@/actions/auth";
import { fa } from "@/lib/fa";

export default function LoginForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);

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
    <div className="mm-auth-form">
      <h2>{mode === "login" ? fa.login.title : fa.login.registerSubmit}</h2>
      <div className="mm-auth-tabs">
        <button
          type="button"
          onClick={() => { setMode("login"); setError(null); setShowPassword(false); }}
          disabled={pending}
          aria-pressed={mode === "login"}
          className={`rounded-lg py-2 ${mode === "login" ? "bg-white font-bold shadow-sm" : "text-stone-500"}`}
        >
          {fa.login.signInTab}
        </button>
        <button
          type="button"
          onClick={() => { setMode("register"); setError(null); setShowPassword(false); }}
          disabled={pending}
          aria-pressed={mode === "register"}
          className={`rounded-lg py-2 ${mode === "register" ? "bg-white font-bold shadow-sm" : "text-stone-500"}`}
        >
          {fa.login.registerTab}
        </button>
      </div>

      <form onSubmit={submit(mode === "login" ? signInAction : signUpAction)} className="grid gap-3">
        {mode === "register" && (
          <label className="grid gap-1 text-sm">
            {fa.login.name}
            <input name="full_name" required autoComplete="name" className="mm-input" placeholder={fa.login.namePlaceholder} />
          </label>
        )}
        <label className="grid gap-1 text-sm">
          {fa.login.phoneLabel}
          <input
            name="phone" required inputMode="tel" dir="ltr" autoComplete="username"
            className="mm-input text-left"
            placeholder="09123456789"
          />
        </label>
        <div className="grid gap-1 text-sm">
          <label htmlFor="login-password">{fa.login.password}</label>
          <div className="mm-password-field">
            <input id="login-password" name="password" type={showPassword ? "text" : "password"} required minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="mm-input" placeholder="••••••" />
            <button type="button" className="mm-password-toggle" onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? fa.login.hidePassword : fa.login.showPassword} aria-pressed={showPassword}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>

        {error && <p className="rounded-lg bg-red-50 p-2 text-center text-sm text-red-700">{error}</p>}

        <button disabled={pending} className="mm-primary-button mt-2 w-full">
          {pending ? fa.loading : mode === "login" ? fa.login.submit : fa.login.registerSubmit}
        </button>
      </form>
    </div>
  );
}