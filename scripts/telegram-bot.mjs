import { readFileSync } from "node:fs";
import { Pool } from "pg";

const env = {};
for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
}

const token = env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("TELEGRAM_BOT_TOKEN در .env.local نیست");
  process.exit(1);
}

const pool = new Pool({ connectionString: env.DATABASE_URL });

const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => r.json());

let offset = 0;
console.log("بات منتظر پیام است… (Ctrl+C برای توقف)");

for (;;) {
  try {
    const res = await api("getUpdates", { offset, timeout: 25 });
    for (const u of res.result ?? []) {
      offset = u.update_id + 1;
      const msg = u.message;
      if (!msg?.text) continue;
      const chatId = msg.chat.id;

      const m = msg.text.match(/^\/start\s+(\d{6})$/);
      if (m) {
        const { rowCount } = await pool.query(
          `update public.profiles
             set telegram_chat_id = $1,
                 telegram_link_code = null,
                 telegram_code_expires = null
           where telegram_link_code = $2
             and telegram_code_expires > now()`,
          [String(chatId), m[1]]
        );
        await api("sendMessage", {
          chat_id: chatId,
          text: rowCount
            ? "به معلم‌یار متصل شدی. از این پس یادآوری جلسه‌ها همین‌جا می‌آید."
            : "کد نامعتبر یا منقضی است. از تنظیمات معلم‌یار کد تازه بگیر.",
        });
      } else if (msg.text.startsWith("/start")) {
        await api("sendMessage", {
          chat_id: chatId,
          text: "در معلم‌یار، تنظیمات ← «اتصال بات تلگرام» را بزن و کد ۶ رقمی را همین‌جا بفرست.",
        });
      }
    }
  } catch (e) {
    console.error("خطا:", e.message);
    await new Promise((r) => setTimeout(r, 3000));
  }
}