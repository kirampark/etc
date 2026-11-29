"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  async function go(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email, options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(new URLSearchParams(location.search).get("next") || "/start")}` },
    });
    if (error) setErr("메일을 보내지 못했어요. 잠시 후 다시 해주세요."); else setSent(true);
  }
  return (
    <main className="min-h-screen bg-[#F3F5FA] text-[#11172A] flex items-center justify-center px-4">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl bg-white/70 p-6 flex flex-col gap-3 shadow-lg">
        <h1 className="text-xl font-bold">시작하기</h1>
        {sent ? <p>메일함에서 로그인 링크를 눌러 주세요.</p> : <>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일" className="h-12 rounded-xl border border-[#D7DCEA] px-4 bg-white" />
          <button className="h-12 rounded-xl bg-[#11172A] text-white font-bold">로그인 링크 받기</button>
          {err && <p className="text-sm text-red-600">{err}</p>}
        </>}
      </form>
    </main>
  );
}
