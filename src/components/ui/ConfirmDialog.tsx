"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { fa } from "@/lib/fa";

type ConfirmFn = (message: string) => Promise<boolean>;
const ConfirmCtx = createContext<ConfirmFn>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const resolveRef = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((msg) => {
    setMessage(msg);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);

  function done(ok: boolean) {
    resolveRef.current?.(ok);
    resolveRef.current = null;
    setMessage(null);
  }

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {message && (
        <>
          <div
            className="animate-fade-in fixed inset-0 z-[70] bg-black/40"
            onClick={() => done(false)}
          />
          <div className="animate-pop fixed inset-x-4 top-1/2 z-[71] mx-auto max-w-xs -translate-y-1/2 rounded-2xl bg-white p-5 text-center shadow-xl">
            <p className="text-sm leading-6">{message}</p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => done(true)}
                className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-bold text-white active:opacity-80"
              >
                {fa.confirm}
              </button>
              <button
                type="button"
                onClick={() => done(false)}
                className="flex-1 rounded-xl border py-2 text-sm active:bg-gray-50"
              >
                {fa.cancel}
              </button>
            </div>
          </div>
        </>
      )}
    </ConfirmCtx.Provider>
  );
}