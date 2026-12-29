export const EDUCATION_STAGES = [
  { id: "primary", label: "ابتدایی", grades: ["اول", "دوم", "سوم", "چهارم", "پنجم", "ششم"] },
  { id: "middle", label: "متوسطه اول", grades: ["هفتم", "هشتم", "نهم"] },
  { id: "high", label: "متوسطه دوم", grades: ["دهم", "یازدهم", "دوازدهم"] },
] as const;

export function initialGrade(raw?: string): { stage: string; grade: string } {
  const value = raw?.trim() ?? "";
  if (!value) return { stage: "", grade: "" };
  const clean = value.replace(/^پایه\s*/, "");
  const allGrades: readonly string[] = EDUCATION_STAGES.flatMap<string>(s => [...s.grades]);
  const normalizedNumber = clean.replace(/[۰-۹٠-٩]/g, ch => {
    const n = "۰۱۲۳۴۵۶۷۸۹".indexOf(ch);
    return String(n >= 0 ? n : "٠١٢٣٤٥٦٧٨٩".indexOf(ch));
  });
  const grade = /^([1-9]|1[0-2])$/.test(normalizedNumber) ? allGrades[Number(normalizedNumber) - 1] : clean;
  const stage = EDUCATION_STAGES.find(s => (s.grades as readonly string[]).includes(grade));
  return stage ? { stage: stage.id, grade } : { stage: "legacy", grade: value };
}
