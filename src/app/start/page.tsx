"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Shell, Orb, Btn, Dots } from "@/components/Flow";
import { currentPack } from "@/lib/pack";
import { setFlow, type Rec } from "@/lib/flow";
import { track } from "@/lib/track";

type Msg = { role: "user" | "assistant"; content: string };

function Chat() {
  const first = useSearchParams().get("m") || "";
  const router = useRouter();
  const { pack, formats } = currentPack();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [rec, setRec] = useState<Rec | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const sent = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, busy, rec]);

  async function send(text: string, base = msgs) {
    if (!text.trim() || busy) return;
    const next = [...base, { role: "user" as const, content: text.trim() }];
    setMsgs(next); setInput(""); setBusy(true); setErr(false);
    track(base.length ? "chat_message" : "chat_start", { turn: next.filter((m) => m.role === "user").length });
    try {
      const r = await fetch("/api/coach", { method: "POST", body: JSON.stringify({ messages: next }) });
      if (!r.ok) throw new Error();
      const j = await r.json();
      setMsgs([...next, { role: "assistant", content: j.reply }]);
      if (j.recommendation) { setRec(j.recommendation); track("rec_shown", { format: j.recommendation.formatId }); }
    } catch { setErr(true); setMsgs(base); setInput(text); }
    finally { setBusy(false); inputRef.current?.focus(); }
  }
  useEffect(() => { if (first && !sent.current) { sent.current = true; send(first, []); } }); // eslint-disable-line

  const fmt = rec ? formats.find((f) => f.id === rec.formatId) : null;
  function startWith() {
    if (!rec) return;
    setFlow({ rec, formatId: rec.formatId, message: rec.message, script: undefined });
    track("rec_accept", { format: rec.formatId });
    router.push("/make");
  }

  return (
    <Shell step={0}>
      <div className="grid lg:grid-cols-[1fr_420px] gap-5 items-start">
        <section aria-label="AI와 대화" className="glass rounded-[26px] p-4 sm:p-6 flex flex-col gap-4 min-h-[60vh]">
          <div className="flex flex-col gap-3.5 flex-1" aria-live="polite">
            <div className="flex gap-2.5 max-w-[85%] fade-up"><Orb /><div className="bg-white/90 rounded-[18px_18px_18px_6px] px-4 py-3 text-[15px] leading-relaxed">안녕하세요. {pack.coach.openingQuestion.ko} 떠오르는 대로 편하게 말해 주세요.</div></div>
            {msgs.map((m, i) => m.role === "user"
              ? <div key={i} className="self-end max-w-[80%] bg-[#11172A] text-white rounded-[18px_18px_6px_18px] px-4 py-3 text-[15px] leading-relaxed fade-up whitespace-pre-wrap">{m.content}</div>
              : <div key={i} className="flex gap-2.5 max-w-[85%] fade-up"><Orb /><div className="bg-white/90 rounded-[18px_18px_18px_6px] px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap">{m.content}</div></div>)}
            {busy && <div className="flex gap-2.5 items-center fade-up"><Orb /><div className="bg-white/70 rounded-2xl px-4 py-3"><Dots /></div></div>}
            {err && <p role="alert" className="text-sm text-[#B4232C] fade-up">잠시 연결이 끊겼어요. 다시 보내 주세요.</p>}
            <div ref={end} />
          </div>
          {!msgs.length && !busy && <div className="flex gap-2 flex-wrap">{["힘들 때 만난 예수님 이야기", "좋아하는 성경 구절 소개", "같이 기도하자고 말하고 싶어요"].map((c) =>
            <button key={c} onClick={() => send(c)} className="min-h-10 px-3.5 rounded-full border border-[#D7DCEA] bg-white/70 text-sm text-[#3A425C] hover:bg-white transition">{c}</button>)}</div>}
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2.5 sticky bottom-3">
            <label htmlFor="m" className="sr-only">메시지</label>
            <input ref={inputRef} id="m" autoFocus value={input} onChange={(e) => setInput(e.target.value)} placeholder="편하게 이야기해 주세요"
              className="flex-1 min-w-0 h-[52px] rounded-[14px] border border-[#D7DCEA] bg-white px-4 text-[15px] focus:outline-2 focus:outline-[#5B4BD6]" />
            <button aria-label="보내기" disabled={busy || !input.trim()} className="w-[52px] h-[52px] rounded-[14px] bg-[#11172A] text-white flex items-center justify-center disabled:opacity-40 active:scale-95 transition">
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 19V5M6 11l6-6 6 6" /></svg></button>
          </form>
        </section>

        <aside className="lg:sticky lg:top-24">
          {rec ? (
            <div className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-4 pop">
              <span className="text-[13px] font-bold text-[#5B4BD6] flex items-center gap-2"><Orb size={16} />AI 추천</span>
              <b className="font-serif-kr text-[22px] leading-snug">“{rec.title}”</b>
              <div className="grid grid-cols-2 gap-2 text-[13px]">
                <div className="bg-white/80 rounded-xl p-2.5"><div className="text-[#3A425C]">유형</div><b>{fmt?.name.ko ?? rec.formatId}</b></div>
                <div className="bg-white/80 rounded-xl p-2.5"><div className="text-[#3A425C]">길이</div><b>약 {rec.durationSec}초</b></div>
                <div className="bg-white/80 rounded-xl p-2.5"><div className="text-[#3A425C]">보낼 나라</div><b>일본 · 日本語</b></div>
                <div className="bg-white/80 rounded-xl p-2.5"><div className="text-[#3A425C]">말씀</div><b>{rec.verse || "—"}</b></div>
              </div>
              {rec.outline?.length > 0 && <ol className="text-sm leading-relaxed text-[#3A425C] bg-white/60 rounded-xl p-3 list-decimal pl-7 m-0">{rec.outline.map((o) => <li key={o}>{o}</li>)}</ol>}
              <div className="flex gap-2 flex-wrap">
                <Btn onClick={startWith}>이대로 시작</Btn>
                <Btn primary={false} onClick={() => { setFlow({ rec, message: rec.message }); router.push("/types"); }}>다른 유형 보기</Btn>
              </div>
            </div>
          ) : (
            <div className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-3 text-[#3A425C]">
              <span className="text-[13px] font-bold text-[#5B4BD6]">이렇게 진행돼요</span>
              <p className="m-0 text-[15px] leading-relaxed">두세 번 이야기를 나누면, AI가 당신의 이야기에 맞는 영상 유형과 흐름을 여기에 추천해 드려요.</p>
              <div className="flex flex-col gap-2 mt-1">{[0, 1, 2].map((i) => <div key={i} className={`h-3 rounded-full ${busy ? "shimmer" : "bg-white/70"}`} style={{ width: `${90 - i * 20}%` }} />)}</div>
              <button onClick={() => router.push("/types")} className="self-start text-sm underline underline-offset-4 mt-2">유형부터 직접 고를래요</button>
            </div>
          )}
        </aside>
      </div>
    </Shell>
  );
}
export default function Page() { return <Suspense><Chat /></Suspense>; }
