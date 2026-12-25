"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

function normalizePhone(raw: string): string {
  const en = raw.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const digits = en.replace(/\D/g, "");
  return digits.startsWith("0") ? digits : "0" + digits;
}

export async function signUpAction(formData: FormData): Promise<{ error: string } | void> {
  const phoneLocal = normalizePhone(String(formData.get("phone") || ""));
  const password = String(formData.get("password") || "");
  const fullName = String(formData.get("full_name") || "").trim();

  if (!/^09\d{9}$/.test(phoneLocal)) return { error: "شماره موبایل نامعتبر است" };
  if (password.length < 6) return { error: "رمز باید حداقل ۶ کاراکتر باشد" };
  if (!fullName) return { error: "نام خود را وارد کنید" };

  const cookieStore = await cookies();
  cookieStore.set("moallem_demo_session", fullName, { path: "/" });
  redirect("/");
}

export async function signInAction(formData: FormData): Promise<{ error: string } | void> {
  const phoneLocal = normalizePhone(String(formData.get("phone") || ""));
  const password = String(formData.get("password") || "");

  if (!/^09\d{9}$/.test(phoneLocal)) return { error: "شماره موبایل نامعتبر است" };
  if (password.length < 6) return { error: "رمز باید حداقل ۶ کاراکتر باشد" };

  const cookieStore = await cookies();
  cookieStore.set("moallem_demo_session", phoneLocal, { path: "/" });
  redirect("/");
}

export async function signOutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("moallem_demo_session");
  redirect("/login");
}