import type { Metadata } from "next";
import "./globals.css";
import TopBar from "@/components/TopBar";

export const metadata: Metadata = { title: "Every Tongue Confess", description: "당신의 말로, 땅끝까지." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@500;700&family=Gloock&display=swap" />
      </head>
      <body style={{ fontFamily: "'Noto Sans KR', system-ui, sans-serif" }}><TopBar />{children}</body>
    </html>
  );
}
