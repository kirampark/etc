"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Shell, Btn, Orb } from "@/components/Flow";
import { supabaseBrowser } from "@/lib/supabase";
import { useEffect } from "react";
import { track } from "@/lib/track";
import GoogleButton from "@/components/GoogleButton";

function Login() {
  const next = useSearchParams().get("next") || "/start";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [err, setErr] = useState("");
  useEffect(() => { track("login_view", { next }); }, [next]);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) { setErr(/rate|limit|not authorized/i.test(error.message) ? "지금 로그인 메일이 많이 밀려 있어요. 구글로 계속하기를 눌러 주세요." : "메일을 보내지 못했어요. 주소를 확인하고 다시 해주세요."); track("login_fail", { why: error.message.slice(0, 80) }); setState("idle"); } else { setState("sent"); track("login_sent"); }
  }
  return (
    <Shell>
      <div className="flex justify-center pt-6 sm:pt-14">
        <form onSubmit={go} className="glass w-full max-w-[420px] rounded-[28px] p-7 flex flex-col gap-4 pop">
          <Orb size={36} />
          {state === "sent" ? (<>
            <b className="font-serif-kr text-2xl">메일함을 확인해 주세요</b>
            <p className="m-0 text-[15px] leading-relaxed text-[#3A425C]"><b>{email}</b>로 로그인 링크를 보냈어요. 링크를 누르면 하던 곳으로 바로 돌아와요.</p>
            <button type="button" onClick={() => setState("idle")} className="self-start text-sm underline underline-offset-4">다른 이메일로</button>
          </>) : (<>
            <b className="font-serif-kr text-2xl">바로 시작해요</b>
            <p className="m-0 text-sm text-[#3A425C]">비밀번호 없이 시작해요. 영상 3편은 무료예요.</p>
            <GoogleButton next={next} onError={setErr} />
            <label htmlFor="em" className="sr-only">이메일</label>
            <input id="em" type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-12 rounded-[14px] border border-[#D7DCEA] px-4 bg-white text-[15px]" />
            <Btn disabled={state === "sending"}>{state === "sending" ? "보내는 중…" : "로그인 링크 받기"}</Btn>
            {err && <p role="alert" className="m-0 text-sm text-[#B4232C]">{err}</p>}
          </>)}
        </form>
      </div>
    </Shell>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
