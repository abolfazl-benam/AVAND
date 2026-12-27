"use client";

import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { deletePaymentAction } from "@/actions/payments";

export default function DeletePaymentButton({ id }: { id: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        if (!window.confirm(fa.finance.deletePaymentConfirm)) return;
        const res = await deletePaymentAction(id);
        if (res?.ok) {
          router.refresh();
        } else {
          alert(fa.error);
        }
      }}
      className="text-xs text-red-600 hover:underline"
    >
      {fa.delete}
    </button>
  );
}