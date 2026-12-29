import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "معلم‌یار — دستیار معلم خصوصی",
    short_name: "معلم‌یار",
    description: "مدیریت برنامه کلاس‌ها، شهریه و یادآوری‌ها",
    start_url: "/",
    display: "standalone",
    background_color: "#F1F6F5",
    theme_color: "#197C78",
    dir: "rtl",
    lang: "fa",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}