import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-helpers";
import BottomNav from "@/components/BottomNav";
import { fa } from "@/lib/fa";
import BrandMark from "@/components/BrandMark";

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
    <div className="mm-shell">
      <BottomNav userName={user.full_name} />
      <div className="mm-workspace">
        <header className="mm-mobile-header">
          <div className="mm-brand">
            <BrandMark />
            <span>{fa.appName}</span>
          </div>
          <span className="mm-mobile-user">{user.full_name}</span>
        </header>
        <main className="mm-main">{children}</main>
      </div>
    </div>
  );
}