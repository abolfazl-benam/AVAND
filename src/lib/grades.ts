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

export const STUDY_FIELDS = [
  { id: "math", label: "ریاضی و فیزیک" },
  { id: "science", label: "علوم تجربی" },
  { id: "humanities", label: "علوم انسانی" },
] as const;

export type StudyField = (typeof STUDY_FIELDS)[number]["id"];

export function isStudyField(value: string): value is StudyField {
  return STUDY_FIELDS.some(field => field.id === value);
}

export function studyFieldLabel(value?: string | null): string | undefined {
  return STUDY_FIELDS.find(field => field.id === value)?.label;
}

/** Preserve old students without a field; only upper-secondary accepts one. */
export function parseStudyField(raw: string, grade: string): StudyField | null | "invalid" {
  if (initialGrade(grade).stage !== "high" || !raw.trim()) return null;
  return isStudyField(raw) ? raw : "invalid";
}
