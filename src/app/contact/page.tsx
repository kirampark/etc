"use client";
import { useEffect, useState } from "react";
import { Shell, Btn, Orb } from "@/components/Flow";
import { supabaseBrowser } from "@/lib/supabase";
import { track } from "@/lib/track";

export default function Contact() {
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => { supabaseBrowser().auth.getUser().then(({ data }) => data.user?.email && setEmail(data.user.email)).catch(() => {}); }, []);
  const ok = /\S+@\S+\.\S+/.test(email) && text.trim().length > 1;
  return (
    <Shell>
      <section className="glass rounded-[26px] p-6 sm:p-9 max-w-[620px] w-full mx-auto flex flex-col gap-4">
        <h1 className="m-0 font-serif-kr font-bold text-[28px]">문의하기</h1>
        {sent ? (
          <div className="flex flex-col gap-3 items-start fade-up" role="status"><Orb size={28} /><b className="text-lg">잘 받았어요</b><span className="text-[15px] text-[#3A425C]">적어 주신 이메일로 답장드릴게요. 보통 하루 안에 확인해요.</span></div>
        ) : (<>
          <span className="text-[15px] text-[#3A425C]">불편한 점, 영상 삭제·계정 삭제 요청, 하고 싶은 말 무엇이든 괜찮아요.</span>
          <label className="flex flex-col gap-1.5 text-sm font-bold">답장 받을 이메일
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-[14px] border border-[#D7DCEA] bg-white px-4 font-normal text-[15px]" placeholder="you@example.com" /></label>
          <label className="flex flex-col gap-1.5 text-sm font-bold">내용
            <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 2000))} rows={6} className="rounded-[14px] border border-[#D7DCEA] bg-white p-4 font-normal text-[15px] resize-y" /></label>
          <Btn disabled={!ok} onClick={() => { track("contact", { email, text }); setSent(true); }}>보내기</Btn>
        </>)}
      </section>
    </Shell>
  );
}
