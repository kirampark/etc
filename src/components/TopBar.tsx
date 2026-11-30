"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

export default function TopBar() {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => { supabaseBrowser().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null)).catch(() => {}); }, []);
  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#F3F5FA]/70 border-b border-white/60">
      <nav className="max-w-5xl mx-auto h-14 px-4 flex items-center justify-between text-[#11172A]">
        <Link href="/" className="font-bold font-serif text-lg tracking-tight">ETC<span className="sr-only"> Every Tongue Confess</span></Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/start" className="hidden sm:inline">영상 만들기</Link>
          {email ? <Link href="/me">내 영상</Link> : <Link href="/login">로그인</Link>}
          <Link href="/start" className="h-9 px-4 rounded-full bg-[#11172A] text-white font-bold flex items-center">무료로 시작</Link>
        </div>
      </nav>
    </header>
  );
}
