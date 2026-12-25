"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import {
  hashPassword,
  verifyPassword,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth-helpers";

function normalizePhone(raw: string): string {
  const en = raw.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  let digits = en.replace(/\D/g, "");
  if (digits.startsWith("98") && digits.length === 12) {
    digits = "0" + digits.slice(2);
  } else if (digits.startsWith("9") && digits.length === 10) {
    digits = "0" + digits;
  } else if (!digits.startsWith("0")) {
    digits = "0" + digits;
  }
  return digits;
}

export async function signUpAction(
  formData: FormData
): Promise<{ error: string } | void> {
  const phoneLocal = normalizePhone(String(formData.get("phone") || ""));
  const password = String(formData.get("password") || "");
  const fullName = String(formData.get("full_name") || "").trim();

  if (!/^09\d{9}$/.test(phoneLocal)) {
    return { error: "شماره موبایل نامعتبر است" };
  }
  if (password.length < 6) {
    return { error: "رمز باید حداقل ۶ کاراکتر باشد" };
  }
  if (!fullName) {
    return { error: "نام خود را وارد کنید" };
  }

  const client = await pool.connect();
  try {
    const exists = await client.query(
      `select 1 from auth.users where phone = $1 limit 1`,
      [phoneLocal]
    );
    if (exists.rowCount && exists.rowCount > 0) {
      return { error: "این شماره قبلاً ثبت شده — وارد شوید" };
    }

    const userId = crypto.randomUUID();
    const passwordHash = hashPassword(password);

    await client.query("begin");
    await client.query(
      `insert into auth.users (id, phone, encrypted_password, role, raw_user_meta_data)
       values ($1, $2, $3, 'authenticated', $4::jsonb)`,
      [userId, phoneLocal, passwordHash, JSON.stringify({ full_name: fullName })]
    );
    await client.query(
      `insert into public.profiles (id, full_name, phone)
       values ($1, $2, $3)`,
      [userId, fullName, phoneLocal]
    );
    await client.query("commit");

    await setSessionCookie(userId);
    redirect("/");
    } catch (err) {
    await client.query("rollback").catch(() => {});
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      typeof (err as { digest?: unknown }).digest === "string" &&
      (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw err;
    }
    const message = err instanceof Error ? err.message : "خطای ناشناخته";
    return { error: "خطا در ثبت‌نام: " + message };
  } finally {
    client.release();
  }
}

export async function signInAction(
  formData: FormData
): Promise<{ error: string } | void> {
  const phoneLocal = normalizePhone(String(formData.get("phone") || ""));
  const password = String(formData.get("password") || "");

  if (!/^09\d{9}$/.test(phoneLocal)) {
    return { error: "شماره موبایل نامعتبر است" };
  }

  const client = await pool.connect();
  try {
    const res = await client.query<{
      id: string;
      encrypted_password: string | null;
    }>(
      `select id, encrypted_password from auth.users where phone = $1 limit 1`,
      [phoneLocal]
    );
    const user = res.rows[0];
    if (!user || !user.encrypted_password) {
      return { error: "شماره یا رمز اشتباه است" };
    }
    if (!verifyPassword(password, user.encrypted_password)) {
      return { error: "شماره یا رمز اشتباه است" };
    }

    await setSessionCookie(user.id);
    redirect("/");
  } finally {
    client.release();
  }
}

export async function signOutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}