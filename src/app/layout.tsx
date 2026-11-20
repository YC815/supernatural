import type { Metadata } from "next";
import { Chiron_Sung_HK, Geist, Geist_Mono } from "next/font/google";
import { SiteNav } from "@/components/site-nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// 標題明體。中文字形靠 Google 的 unicode-range 切片按需載入，不預載。
const chironSung = Chiron_Sung_HK({
  variable: "--font-chiron-sung",
  weight: ["600"],
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Supernatural", template: "%s｜Supernatural" },
  description: "中西術數整合占卜",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${geistSans.variable} ${geistMono.variable} ${chironSung.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-2 focus:outline-offset-2 focus:outline-ring"
        >
          跳到主內容
        </a>
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
