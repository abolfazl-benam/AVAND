// Shared, pure validation used by server actions and unit tests.
export const ATTENDANCE_STATES = ["present", "absent", "excused"] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATES[number];
export type MemberAttendance = { student_id: string; full_name: string; attendance: AttendanceStatus | "pending" };

export function validAttendance(
  memberIds: readonly string[], entries: readonly { studentId: string; attendance: string }[]
): boolean {
  const members = new Set(memberIds);
  return members.size > 0 && entries.length === members.size &&
    new Set(entries.map(e=>e.studentId)).size === members.size &&
    entries.every(e=>members.has(e.studentId) && (ATTENDANCE_STATES as readonly string[]).includes(e.attendance));
}
export function validGroupPayment(rate: number, covers: number, amount: number): boolean {
  return Number.isSafeInteger(rate) && rate > 0 && Number.isSafeInteger(covers) && covers > 0 &&
    Number.isSafeInteger(rate*covers) && rate*covers === amount;
}
