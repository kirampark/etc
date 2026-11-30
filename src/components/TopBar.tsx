"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

export default function TopBar() {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => { supabaseBrowser().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null)).catch(() => {}); }, []);
  return (
    <header className="sticky top-0 z-50 max-w-[1200px] mx-auto px-4 sm:px-8 pt-4">
      <div className="glass rounded-[22px] pl-5 pr-3 py-2.5 flex justify-between items-center gap-4">
        <Link href="/" className="no-underline font-bold text-[17px] whitespace-nowrap flex items-center gap-2"><span aria-hidden className="orb w-[18px] h-[18px] shrink-0" /><span className="hidden sm:inline">Every Tongue Confess</span><span className="sm:hidden">ETC</span></Link>
        <nav aria-label="메인" className="flex gap-4 sm:gap-5 items-center text-[15px] font-medium whitespace-nowrap">
          <Link href="/#story" className="hidden md:inline">시작한 이유</Link>
          <Link href="/#how" className="hidden md:inline">이렇게 해요</Link>
          <Link href="/#types" className="hidden lg:inline">영상 유형</Link>
          <Link href="/together" className="hidden md:inline">함께하기</Link>
          {email ? <Link href="/me">내 영상</Link> : <Link href="/login">로그인</Link>}
          <Link href="/start" className="h-10 sm:h-11 px-4 sm:px-[18px] rounded-[14px] bg-[#11172A] !text-white flex items-center">무료로 시작</Link>
        </nav>
      </div>
    </header>
  );
}
