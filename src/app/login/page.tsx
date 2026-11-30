"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Shell, Btn, Orb } from "@/components/Flow";
import { supabaseBrowser } from "@/lib/supabase";
import { useEffect } from "react";
import { track } from "@/lib/track";

function Login() {
  const next = useSearchParams().get("next") || "/start";
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { track("login_view", { next }); }, [next]);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    const sb = supabaseBrowser();
    const em = email.trim().toLowerCase();
    // 1) 이미 있는 계정이면 바로 로그인
    let { error } = await sb.auth.signInWithPassword({ email: em, password: pw });
    if (error) {
      // 2) 없으면 메일 인증 없이 바로 만들고 로그인
      const r = await fetch("/api/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: em, password: pw }) });
      const j = await r.json().catch(() => ({}));
      if (j.existed) { setErr("이미 가입된 이메일이에요. 비밀번호를 다시 확인해 주세요."); setBusy(false); track("login_fail", { why: "pw" }); return; }
      if (!j.ok) { setErr(j.error === "rate" ? "잠시 후 다시 시도해 주세요." : "가입하지 못했어요. 이메일 주소를 확인해 주세요."); setBusy(false); track("login_fail", { why: j.error }); return; }
      ({ error } = await sb.auth.signInWithPassword({ email: em, password: pw }));
      if (error) { setErr("로그인하지 못했어요. 다시 시도해 주세요."); setBusy(false); return; }
      track("signup_done");
    } else track("login_done");
    location.href = next;
  }
  return (
    <Shell>
      <div className="flex justify-center pt-6 sm:pt-14">
        <form onSubmit={go} className="glass w-full max-w-[420px] rounded-[28px] p-7 flex flex-col gap-4 pop">
          <Orb size={36} />
          <b className="font-serif-kr text-2xl">바로 시작해요</b>
          <p className="m-0 text-sm text-[#3A425C]">처음이면 이대로 가입돼요. 메일 확인 없이 바로 시작하고, 영상 3편은 무료예요.</p>
          <label htmlFor="em" className="sr-only">이메일</label>
          <input id="em" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일" className="h-12 rounded-[14px] border border-[#D7DCEA] px-4 bg-white text-[15px]" />
          <label htmlFor="pw" className="sr-only">비밀번호</label>
          <input id="pw" type="password" required minLength={6} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="비밀번호 (6자 이상)" className="h-12 rounded-[14px] border border-[#D7DCEA] px-4 bg-white text-[15px]" />
          <Btn disabled={busy || pw.length < 6 || !email}>{busy ? "들어가는 중…" : "시작하기"}</Btn>
          {err && <p role="alert" className="m-0 text-sm text-[#B4232C]">{err}</p>}
          <span className="text-xs text-[#5A6378]">비밀번호를 잊으면 <a href="/contact" className="underline">문의</a>로 알려 주세요.</span>
        </form>
      </div>
    </Shell>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
