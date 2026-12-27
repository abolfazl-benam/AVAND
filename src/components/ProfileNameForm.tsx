"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { updateProfileNameAction } from "@/actions/settings";

export default function ProfileNameForm({
  initialName,
}: {
  initialName: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    const fd = new FormData();
    fd.set("full_name", name);

    startTransition(async () => {
      const res = await updateProfileNameAction(fd);
      if (!res.ok) {
        setError(res.error === "unauthorized" ? fa.error : res.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs text-gray-500">
          {fa.settings.fullNameLabel}
        </span>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
          required
          minLength={2}
          maxLength={80}
          className="w-full rounded-xl border bg-white px-3 py-2 text-sm"
        />
      </label>

      {error && (
        <p className="rounded-lg bg-red-50 p-2 text-center text-xs text-red-700">
          {error}
        </p>
      )}
      {saved && (
        <p className="rounded-lg bg-emerald-50 p-2 text-center text-xs text-emerald-700">
          {fa.settings.profileSaved}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || name.trim() === initialName.trim()}
        className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-50"
      >
        {pending ? fa.loading : fa.settings.saveProfile}
      </button>
    </form>
  );
}