"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";
import { track } from "@/lib/track";

// 구글 로그인 (메일 없이 바로). 클라이언트 ID는 공개값.
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

type GIS = { accounts: { id: { initialize: (o: object) => void; renderButton: (el: HTMLElement, o: object) => void } } };

async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export default function GoogleButton({ next, onError }: { next: string; onError: (m: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    const init = async () => {
      const g = (window as unknown as { google?: GIS }).google;
      if (!g || !box.current || cancelled) return;
      const raw = crypto.randomUUID();
      g.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID, nonce: await sha256(raw), use_fedcm_for_prompt: true,
        callback: async (r: { credential: string }) => {
          const { error } = await supabaseBrowser().auth.signInWithIdToken({ provider: "google", token: r.credential, nonce: raw });
          if (error) { onError("구글 로그인에 실패했어요. 이메일로 해 주세요."); return; }
          track("login_google"); location.href = next;
        },
      });
      g.accounts.id.renderButton(box.current, { theme: "outline", size: "large", shape: "pill", text: "continue_with", locale: "ko", width: Math.min(356, box.current.clientWidth || 356) });
      setReady(true);
    };
    if ((window as unknown as { google?: GIS }).google) init();
    else {
      const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = init; document.head.appendChild(s);
    }
    return () => { cancelled = true; };
  }, [next, onError]);
  if (!GOOGLE_CLIENT_ID) return null;
  return <div className="flex flex-col gap-3"><div ref={box} className={`min-h-[44px] flex justify-center transition-opacity ${ready ? "opacity-100" : "opacity-0"}`} /><div className="flex items-center gap-3 text-xs text-[#5A6378]"><span className="h-px flex-1 bg-[#D7DCEA]" />또는 이메일로<span className="h-px flex-1 bg-[#D7DCEA]" /></div></div>;
}
