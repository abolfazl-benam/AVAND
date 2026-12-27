// تبدیل تاریخ میلادی-جلالی و ابزارهای تاریخ — تنها محل منطق تاریخ (قانون SPEC)
import { toJalaali } from "jalaali-js";

export const TEHRAN_TZ = "Asia/Tehran";

const FA_DIGITS = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];
export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** تبدیل ارقام فارسی/عربی به انگلیسی */
export function toEnDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (ch) => {
    const i = "۰۱۲۳۴۵۶۷۸۹".indexOf(ch);
    if (i >= 0) return String(i);
    const j = "٠١٢٣٤٥٦٧٨٩".indexOf(ch);
    return j >= 0 ? String(j) : ch;
  });
}

const JALALI_MONTHS = [
  "فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور",
  "مهر","آبان","آذر","دی","بهمن","اسفند",
];
const WEEKDAYS = ["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"];

/** تاریخ جلالی از یک Date میلادی */
export function toJalali(d: Date) {
  return toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** «۲۴ آبان ۱۴۰۵» */
export function formatJalaliDate(d: Date): string {
  const j = toJalali(d);
  return `${toFaDigits(j.jd)} ${JALALI_MONTHS[j.jm - 1]} ${toFaDigits(j.jy)}`;
}

/** «شنبه ۲۴ آبان» */
export function formatJalaliWeekday(d: Date): string {
  // getDay: 0=Sunday … 6=Saturday → ایندسی از شنبه
  const idx = (d.getDay() + 1) % 7;
  return `${WEEKDAYS[idx]} ${formatJalaliDate(d).split(" ").slice(0, 2).join(" ")}`;
}

/** «۱۶:۰۰» */
export function formatTime(d: Date): string {
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return toFaDigits(`${h}:${m}`);
}

/** شنبه همان هفته (هفته از شنبه شروع می‌شود — قانون SPEC) */
export function startOfJalaliWeek(d: Date): Date {
  const out = new Date(d);
  const shift = (d.getDay() + 1) % 7; // شنبه=0
  out.setDate(out.getDate() - shift);
  out.setHours(0, 0, 0, 0);
  return out;
}

/** مبلغ تومان با جداکننده و ارقام فارسی: «۱٬۲۰۰٬۰۰۰ تومان» */
export function formatToman(amount: number): string {
  const grouped = amount.toLocaleString("en-US").replace(/,/g, "٬");
  return `${toFaDigits(grouped)} تومان`;
}

// ===== افزودنی‌های مرحله ۶ =====

export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function addMinutes(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 60000);
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

export function endOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(23, 59, 59, 999);
  return out;
}

/** «YYYY-MM-DD» با ساعت محلی (برای query string) */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** برعکس isoDate — دستی، چون new Date("2026-12-26") UTC می‌سازد و روز را جابه‌جا می‌کند */
export function parseIsoDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
// ===== مرحله ۱۰: زمان به وقت تهران، مستقل از timezone سرور =====
const TEHRAN_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: TEHRAN_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const TEHRAN_TIME_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: TEHRAN_TZ,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** «YYYY-MM-DD» به تقویم تهران */
export function tehranIsoDate(d: Date = new Date()): string {
  return TEHRAN_DATE_FMT.format(d);
}

/** بازه UTC یک روز کامل تهران: offsetDays=0 امروز، ۱ فردا */
export function tehranDayBounds(offsetDays = 0): { start: Date; end: Date } {
  const ref = new Date(Date.now() + offsetDays * 86_400_000);
  const [y, m, d] = tehranIsoDate(ref).split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d) - 210 * 60_000);
  return { start, end: new Date(start.getTime() + 86_400_000) };
}

/** «۱۶:۰۰» به وقت تهران */
export function formatTimeTehran(d: Date): string {
  return toFaDigits(TEHRAN_TIME_FMT.format(d));
}