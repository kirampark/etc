"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/track";

const CHIPS = ["힘들 때 만난 예수님 이야기", "좋아하는 성경 구절 소개", "같이 기도하자고 말하고 싶어요", "감동받은 영상을 소개하고 싶어요"];

export default function HeroInput() {
  const [draft, setDraft] = useState("");
  const r = useRouter();
  useEffect(() => { track("landing_view"); }, []);
  const go = (m: string) => { track("hero_submit", { len: m.length }); r.push(`/start?m=${encodeURIComponent(m)}`); };
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) go(draft); }}
      className="glass rv w-full max-w-[760px] rounded-[28px] p-[22px] text-left flex flex-col gap-3.5" style={{ animationDelay: "1.1s" }}>
      <label htmlFor="msg" className="font-serif-kr font-bold text-[22px]">어떤 메시지를 전하고 싶나요?</label>
      <div className="flex gap-2.5">
        <input id="msg" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="예) 힘들었던 시기에 만난 예수님 이야기를 하고 싶어요"
          className="flex-1 min-w-0 h-14 rounded-2xl border border-[#D7DCEA] bg-white px-[18px] text-base" />
        <button aria-label="대화 시작" className="flex-[0_0_56px] h-14 rounded-2xl bg-[#11172A] text-white flex items-center justify-center">
          <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>
      <div className="flex gap-2 flex-wrap">
        {CHIPS.map((c) => <button type="button" key={c} onClick={() => go(c)} className="min-h-10 px-3.5 rounded-[20px] border border-[#D7DCEA] bg-white/70 text-sm font-medium text-[#3A425C]">{c}</button>)}
      </div>
      <span className="text-[13px] text-[#5A6378]">가입 없이 바로 이야기해 보세요. AI가 어떤 영상으로 만들면 좋을지 함께 찾아줘요.</span>
    </form>
  );
}
