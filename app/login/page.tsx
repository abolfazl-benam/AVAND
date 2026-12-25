import LoginForm from "@/components/LoginForm";
import { fa } from "@/lib/fa";

export const metadata = { title: fa.login.title };

export default function LoginPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-6">
      <div className="mb-8 flex flex-col items-center gap-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-2xl text-white">م</div>
        <h1 className="text-xl font-bold">{fa.login.title}</h1>
      </div>
      <LoginForm />
    </main>
  );
}