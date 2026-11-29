"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

type Msg = { role: "user" | "assistant"; content: string };

function Chat() {
  const first = useSearchParams().get("m") || "";
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [rec, setRec] = useState<{ formatId: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const sent = useRef(false);

  async function send(text: string) {
    if (!text.trim()) return;
    const next = [...msgs, { role: "user" as const, content: text }];
    setMsgs(next); setInput(""); setBusy(true);
    try {
      const r = await fetch("/api/coach", { method: "POST", body: JSON.stringify({ messages: next }) });
      const j = await r.json();
      setMsgs([...next, { role: "assistant", content: j.reply }]);
      if (j.recommendation) setRec(j.recommendation);
    } catch {
      setMsgs([...next, { role: "assistant", content: "잠시 연결이 끊겼어요. 다시 보내 주세요." }]);
    } finally { setBusy(false); }
  }
  useEffect(() => { if (first && !sent.current) { sent.current = true; send(first); } }); // eslint-disable-line

  return (
    <main className="min-h-screen bg-[#F3F5FA] text-[#11172A] px-4 py-8">
      <div className="max-w-2xl mx-auto flex flex-col gap-3">
        <h1 className="text-2xl font-bold font-serif">무엇을 전하고 싶은지 같이 찾아봐요</h1>
        {msgs.map((m, i) => (
          <div key={i} className={`rounded-2xl p-4 ${m.role === "user" ? "bg-[#11172A] text-white self-end" : "bg-white/80"}`}>{m.content}</div>
        ))}
        {busy && <div className="text-sm text-[#3A425C]">생각하는 중…</div>}
        {rec && (
          <div className="rounded-2xl border-2 border-[#5B4BD6] bg-white p-4">
            <b>추천 형식: {rec.formatId}</b><p className="text-sm">{rec.message}</p>
            <a href={`/make?format=${rec.formatId}&m=${encodeURIComponent(rec.message)}`} className="mt-3 inline-flex h-11 px-5 items-center rounded-xl bg-[#11172A] text-white font-bold">이걸로 만들기</a>
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 sticky bottom-4">
          <input value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 h-12 rounded-xl border border-[#D7DCEA] px-4 bg-white" placeholder="편하게 이야기해 주세요" />
          <button disabled={busy} className="h-12 px-5 rounded-xl bg-[#11172A] text-white font-bold">보내기</button>
        </form>
      </div>
    </main>
  );
}
export default function Start() { return <Suspense><Chat /></Suspense>; }
