"use client";

import { createContext, useCallback, useContext, useState } from "react";

type Kind = "info" | "success" | "error";
type PushFn = (text: string, kind?: Kind) => void;

const ToastCtx = createContext<PushFn>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<
    { id: number; text: string; kind: Kind }[]
  >([]);

  const push = useCallback<PushFn>((text, kind = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 2600);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] mx-auto flex max-w-md flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-fade-in rounded-xl px-4 py-2 text-sm text-white shadow-lg ${
              t.kind === "error"
                ? "bg-red-600"
                : t.kind === "success"
                ? "bg-emerald-600"
                : "bg-gray-800"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}