"use client";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";
function Finish() {
  const q = useSearchParams(); const r = useRouter();
  useEffect(() => {
    const code = q.get("code"); const next = q.get("next") || "/start";
    (async () => { if (code) await supabaseBrowser().auth.exchangeCodeForSession(code); r.replace(next); })();
  }, [q, r]);
  return <p className="p-8">로그인 중…</p>;
}
export default function Page() { return <Suspense><Finish /></Suspense>; }
