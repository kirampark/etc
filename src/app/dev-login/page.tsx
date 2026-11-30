"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";
function DevLogin() {
  const q = useSearchParams(); const r = useRouter(); const [msg, setMsg] = useState("테스트 계정으로 로그인 중…");
  useEffect(() => { (async () => {
    const res = await fetch(`/api/dev-login?k=${encodeURIComponent(q.get("k") || "")}`);
    if (!res.ok) { setMsg("주소가 올바르지 않아요."); return; }
    const { token_hash } = await res.json();
    const { error } = await supabaseBrowser().auth.verifyOtp({ token_hash, type: "magiclink" });
    if (error) setMsg("로그인 실패: " + error.message); else r.replace(q.get("next") || "/start");
  })(); }, [q, r]);
  return <p className="p-8">{msg}</p>;
}
export default function Page() { return <Suspense><DevLogin /></Suspense>; }
