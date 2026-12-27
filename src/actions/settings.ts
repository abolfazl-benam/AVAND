"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-helpers";

export type UpdateNameResult =
  | { ok: true }
  | { ok: false; error: string };

export async function updateProfileNameAction(
  formData: FormData
): Promise<UpdateNameResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const fullName = String(formData.get("full_name") || "").trim();
  if (fullName.length < 2) {
    return { ok: false, error: "نام باید حداقل ۲ کاراکتر باشد" };
  }
  if (fullName.length > 80) {
    return { ok: false, error: "نام بیش از حد طولانی است" };
  }

  await query(
    `update public.profiles
     set full_name = $1
     where id = $2`,
    [fullName, user.id]
  );

  revalidatePath("/", "layout");
  return { ok: true };
}