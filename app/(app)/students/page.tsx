import { fa } from "@/lib/fa";

export default function StudentsPage() {
  return (
    <div className="mx-auto max-w-md p-4">
      <h1 className="mb-4 text-xl font-bold">{fa.students.title}</h1>
      <div className="rounded-2xl border bg-white p-6 text-center text-sm text-stone-500">
        این بخش در مرحله بعد تکمیل می‌شود.
      </div>
    </div>
  );
}