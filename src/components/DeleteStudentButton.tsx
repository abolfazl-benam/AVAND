"use client";

import { useRouter } from "next/navigation";
import { fa } from "@/lib/fa";
import { deleteStudentAction } from "@/actions/students";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

export default function DeleteStudentButton({ id }: { id: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();

  return (
    <button
      type="button"
      onClick={async () => {
        if (!(await confirm(fa.students.deleteConfirm))) return;
        const fd = new FormData();
        fd.set("id", id);
        await deleteStudentAction(fd);
        toast(fa.students.deleted, "success");
        router.refresh();
      }}
      className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600"
    >
      {fa.delete}
    </button>
  );
}