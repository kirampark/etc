import type { Metadata, Viewport } from "next";
import "./globals.css";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";

const desc = "내 얼굴과 목소리로 찍으면, AI가 더듬은 곳을 자르고 일본어 자막과 내 목소리 더빙까지. 복음 쇼츠를 땅끝까지.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://etc-psi.vercel.app"),
  title: { default: "Every Tongue Confess — 당신의 말로, 땅끝까지", template: "%s" },
  description: desc,
  openGraph: { title: "Every Tongue Confess — 당신의 말로, 땅끝까지", description: desc, images: ["/og.png"], locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};
export const viewport: Viewport = { themeColor: "#EEF1F8", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@500;700&family=Gloock&display=swap" />
      </head>
      <body style={{ fontFamily: "'Noto Sans KR', system-ui, sans-serif" }}><TopBar />{children}<Footer /></body>
    </html>
  );
}
