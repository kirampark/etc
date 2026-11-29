"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { currentPack } from "@/lib/pack";
import { supabaseBrowser } from "@/lib/supabase";

type Script = { title: string; lines: { part: string; text: string }[]; verses: string[] };

function Make() {
  const q = useSearchParams(); const router = useRouter();
  const { formats, pack } = currentPack();
  const f = formats.find((x) => x.id === q.get("format")) ?? formats[0];
  const message = q.get("m") || "";
  const [step, setStep] = useState<"script" | "pray" | "upload">("script");
  const [script, setScript] = useState<Script | null>(null);
  const [loading, setLoading] = useState(false);
  const [left, setLeft] = useState(60);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");

  async function draft() {
    setLoading(true);
    const r = await fetch("/api/script", { method: "POST", body: JSON.stringify({ formatId: f.id, message }) });
    const j = await r.json(); setLoading(false);
    if (j.lines) setScript(j); else setStatus("대본을 만들지 못했어요. 다시 눌러 주세요.");
  }
  useEffect(() => { draft(); }, []); // eslint-disable-line
  useEffect(() => {
    if (step !== "pray" || left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t);
  }, [step, left]);

  async function upload() {
    if (!file) return;
    const sb = supabaseBrowser();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { router.push(`/login?next=${encodeURIComponent(location.pathname + location.search)}`); return; }
    setStatus("올리는 중…");
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.]/g, "_")}`;
    const up = await sb.storage.from("raw").upload(path, file);
    if (up.error) { setStatus("업로드에 실패했어요. 다시 시도해 주세요."); return; }
    const r = await fetch("/api/videos", { method: "POST", headers: { Authorization: `Bearer ${(await sb.auth.getSession()).data.session?.access_token}` },
      body: JSON.stringify({ formatId: f.id, message, script, rawPath: path }) });
    const j = await r.json();
    if (j.id) router.push(`/videos/${j.id}`); else setStatus("저장에 실패했어요.");
  }

  return (
    <main className="min-h-screen bg-[#F3F5FA] text-[#11172A] px-4 py-8">
      <div className="max-w-2xl mx-auto flex flex-col gap-4">
        <p className="text-sm font-bold text-[#5B4BD6]">{f.name.ko}</p>
        {step === "script" && <>
          <h1 className="text-2xl font-bold font-serif">대본을 내 말투로 다듬어요</h1>
          {loading && <p>대본을 쓰는 중…</p>}
          {script && <div className="rounded-2xl bg-white/80 p-4 flex flex-col gap-3">
            <b>{script.title}</b>
            {script.lines.map((l, i) => (
              <label key={i} className="flex flex-col gap-1"><span className="text-xs text-[#5B4BD6]">{l.part}</span>
                <textarea className="rounded-xl border border-[#D7DCEA] p-2" rows={3} value={l.text}
                  onChange={(e) => setScript({ ...script, lines: script.lines.map((x, j) => j === i ? { ...x, text: e.target.value } : x) })} /></label>
            ))}
            {script.verses.length > 0 && <p className="text-sm text-[#3A425C]">인용 말씀: {script.verses.join(", ")}</p>}
          </div>}
          <ul className="text-sm text-[#3A425C] list-disc pl-5">{f.shootingTips.map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="flex gap-2">
            <button onClick={draft} className="h-11 px-4 rounded-xl bg-white border border-[#D7DCEA]">다시 쓰기</button>
            {script && <button onClick={() => setStep(pack.features.prayerCountdown ? "pray" : "upload")} className="h-11 px-5 rounded-xl bg-[#11172A] text-white font-bold">이 대본으로 찍을게요</button>}
          </div>
        </>}
        {step === "pray" && <div className="rounded-3xl bg-white/80 p-8 text-center flex flex-col gap-4 items-center">
          <h1 className="text-2xl font-bold font-serif">찍기 전에, 1분만 기도해요</h1>
          <p className="text-[#3A425C]">이 영상을 보게 될 한 사람을 떠올리며</p>
          <span className="text-6xl font-bold">{left}</span>
          <button onClick={() => setStep("upload")} className="h-11 px-5 rounded-xl bg-[#11172A] text-white font-bold">{left > 0 ? "기도 마치고 찍으러 가기" : "찍으러 가기"}</button>
        </div>}
        {step === "upload" && <div className="rounded-3xl bg-white/80 p-6 flex flex-col gap-3">
          <h1 className="text-2xl font-bold font-serif">찍은 영상을 올려 주세요</h1>
          <p className="text-sm text-[#3A425C]">세로 영상, 정면, 손은 화면 밖이면 가장 좋아요. 더듬어도 괜찮아요. AI가 잘라요.</p>
          <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <button disabled={!file} onClick={upload} className="h-12 rounded-xl bg-[#11172A] text-white font-bold disabled:opacity-40">AI에게 맡기기</button>
        </div>}
        {status && <p className="text-sm">{status}</p>}
      </div>
    </main>
  );
}
export default function Page() { return <Suspense><Make /></Suspense>; }
