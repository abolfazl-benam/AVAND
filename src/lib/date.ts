// تبدیل تاریخ میلادی-جلالی و ابزارهای تاریخ — تنها محل منطق تاریخ (قانون SPEC)
import { toJalaali } from "jalaali-js";

export const TEHRAN_TZ = "Asia/Tehran";

const FA_DIGITS = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];
export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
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
