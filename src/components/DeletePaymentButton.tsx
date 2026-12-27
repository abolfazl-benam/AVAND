"use client";

import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { deletePaymentAction } from "@/actions/payments";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

export default function DeletePaymentButton({ id }: { id: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();

  return (
    <button
      type="button"
      onClick={async () => {
        if (!(await confirm(fa.finance.deletePaymentConfirm))) return;
        const res = await deletePaymentAction(id);
        if (res?.ok) {
          toast(fa.finance.paymentDeleted, "success");
          router.refresh();
        } else {
          toast(fa.error, "error");
        }
      }}
      className="text-xs text-red-600 hover:underline"
    >
      {fa.delete}
    </button>
  );
}