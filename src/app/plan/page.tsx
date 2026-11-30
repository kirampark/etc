"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell, Btn, Orb } from "@/components/Flow";
import { supabaseBrowser } from "@/lib/supabase";
import { track } from "@/lib/track";
import { currentPack } from "@/lib/pack";

export default function Plan() {
  const free = currentPack().pack.freeVideos;
  const [email, setEmail] = useState("");
  const [credits, setCredits] = useState<number | null>(null);
  const [joined, setJoined] = useState(false);
  useEffect(() => {
    track("plan_view");
    const sb = supabaseBrowser();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      const { data: p } = await sb.from("profiles").select("credits").eq("id", data.user.id).maybeSingle();
      setCredits(p?.credits ?? null);
    }).catch(() => {});
    try { setJoined(localStorage.getItem("etc-waitlist") === "1"); } catch {}
  }, []);
  const ok = /\S+@\S+\.\S+/.test(email);
  return (
    <Shell>
      <div className="flex flex-col gap-1.5 fade-up"><span className="text-[13px] font-bold text-[#5B4BD6]">요금</span>
        <h1 className="m-0 font-serif-kr font-bold text-[28px] sm:text-[32px]">먼저 무료로 만들어 보세요</h1>
        {credits !== null && <span className="text-sm text-[#3A425C]">지금 남은 영상 <b>{credits}편</b></span>}</div>
      <div className="grid md:grid-cols-2 gap-4 max-w-[900px]">
        <section className="glass rounded-[26px] p-6 flex flex-col gap-3 outline-[3px] outline outline-[#5B4BD6] fade-up">
          <div className="flex justify-between items-center"><b className="text-xl">무료</b><span className="text-xs px-2.5 py-1 rounded-full bg-[#11172A] text-white">지금 이용 중</span></div>
          <b className="font-serif-kr text-[32px]">0원</b>
          <ul className="m-0 pl-5 text-[15px] text-[#2E3550] flex flex-col gap-1.5"><li>영상 {free}편</li><li>AI 코치 · 대본 · 1분 기도</li><li>더듬은 곳 자르기 · 일본어 자막</li><li>내 목소리 일본어 더빙</li><li>말씀 인용 확인</li></ul>
          <Link href="/start" className="mt-auto"><Btn className="w-full">무료로 시작</Btn></Link>
        </section>
        <section className="glass rounded-[26px] p-6 flex flex-col gap-3 fade-up" style={{ animationDelay: "80ms" }}>
          <div className="flex justify-between items-center"><b className="text-xl">함께 전하기</b><span className="text-xs px-2.5 py-1 rounded-full bg-white/90">곧 열려요</span></div>
          <b className="font-serif-kr text-[22px] leading-snug">매달 꾸준히 전하고 싶은 분께</b>
          <ul className="m-0 pl-5 text-[15px] text-[#2E3550] flex flex-col gap-1.5"><li>매달 더 많은 영상</li><li>유튜브 자동 업로드</li><li>아바타 · AI 애니메이션</li><li>일본 외 다른 나라 언어</li><li>수익 일부는 현지 선교사님께</li></ul>
          {joined ? <div role="status" className="mt-auto flex items-center gap-2 rounded-[14px] bg-white/80 p-3.5 text-sm"><Orb size={16} />열리면 가장 먼저 알려드릴게요.</div> : (
            <div className="mt-auto flex flex-col gap-2">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="알림 받을 이메일" className="h-12 rounded-[14px] border border-[#D7DCEA] bg-white px-4 text-[15px]" />
              <Btn primary={false} disabled={!ok} onClick={() => { track("plan_waitlist", { email }); try { localStorage.setItem("etc-waitlist", "1"); } catch {} setJoined(true); }}>열리면 알려 주세요</Btn>
            </div>)}
        </section>
      </div>
    </Shell>
  );
}
