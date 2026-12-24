import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fa } from "@/lib/fa";

export const metadata: Metadata = {
  title: "معلم‌یار",
  description: fa.appDescription,
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-stone-50 text-stone-900">
        {children}
      </body>
    </html>
  );
}
