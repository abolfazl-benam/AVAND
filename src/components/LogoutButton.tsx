"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { fa } from "@/lib/fa";
import { useToast } from "@/components/ui/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { signOutAction } from "@/actions/auth";

export default function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();

  return (
    <button
      type="button"
      onClick={async () => {
        if (!(await confirm(fa.settings.logoutConfirm))) return;
        toast(fa.settings.loggedOut, "success");
        await signOutAction();
        router.push("/login");
      }}
      className={className ?? "flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 text-sm font-bold text-red-700"}
    >
      <LogOut size={16} />
      {fa.settings.logout}
    </button>
  );
}