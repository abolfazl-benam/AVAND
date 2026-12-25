import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-helpers";
import BottomNav from "@/components/BottomNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-svh flex-col bg-stone-50">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white">
            م
          </div>
          <span className="font-bold">معلم‌یار</span>
        </div>
        <span className="text-xs text-stone-500">{user.full_name}</span>
      </header>

      <main className="flex-1 pb-20">{children}</main>

      <BottomNav />
    </div>
  );
}