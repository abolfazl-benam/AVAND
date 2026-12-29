"use client";

import { fa } from "@/lib/fa";
import { fromJalali, isoDate, JALALI_MONTHS, jalaliMonthLength, parseIsoDate, tehranIsoDate, toFaDigits, toJalali, validIsoDate } from "@/lib/date";

export default function JalaliDateInput({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const current = toJalali(parseIsoDate(validIsoDate(value) ? value : tehranIsoDate()));
  const todayYear = toJalali(parseIsoDate(tehranIsoDate())).jy;
  const minYear = Math.min(todayYear - 10, current.jy);
  const maxYear = Math.max(todayYear + 5, current.jy);
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  const days = jalaliMonthLength(current.jy, current.jm);
  function change(jy: number, jm: number, jd: number) {
    onChange(isoDate(fromJalali(jy, jm, Math.min(jd, jalaliMonthLength(jy, jm)))));
  }
  return (
    <fieldset className="mm-date-field">
      <legend>{label}</legend>
      <div className="mm-date-selects">
        <select aria-label={fa.calendar.day} value={current.jd}
          onChange={(e) => change(current.jy, current.jm, Number(e.target.value))}>
          {Array.from({ length: days }, (_, i) => i + 1).map((day) => (
            <option key={day} value={day}>{toFaDigits(day)}</option>
          ))}
        </select>
        <select aria-label={fa.calendar.month} value={current.jm}
          onChange={(e) => change(current.jy, Number(e.target.value), current.jd)}>
          {JALALI_MONTHS.map((month, i) => <option key={month} value={i + 1}>{month}</option>)}
        </select>
        <select aria-label={fa.calendar.year} value={current.jy}
          onChange={(e) => change(Number(e.target.value), current.jm, current.jd)}>
          {years.map((year) => <option key={year} value={year}>{toFaDigits(year)}</option>)}
        </select>
      </div>
    </fieldset>
  );
}
