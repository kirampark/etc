"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Shell, Head, Btn, Orb, Dots } from "@/components/Flow";
import { currentPack } from "@/lib/pack";
import { supabaseBrowser } from "@/lib/supabase";
import { getFlow, setFlow, type Flow, type Script } from "@/lib/flow";
import { shrinkVideo, primeShrink, canShrink, videoDuration, UPLOAD_LIMIT, MAX_SECONDS } from "@/lib/shrink";
import { track } from "@/lib/track";

type Stage = "script" | "make" | "prepare";

export default function Make() {
  const router = useRouter();
  const { formats, pack } = currentPack();
  const [flow, setF] = useState<Flow | null>(null);
  const [stage, setStage] = useState<Stage>("script");
  const [script, setScript] = useState<Script | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { const f = getFlow(); setF(f); if (f.script) { setScript(f.script); if (f.stage === "prepare") setStage("prepare"); } else draft(f); }, []); // eslint-disable-line
  const fmt = formats.find((x) => x.id === (flow?.formatId || flow?.rec?.formatId)) ?? formats[0];

  async function draft(f = flow) {
    setLoading(true); setErr("");
    try {
      const r = await fetch("/api/script", { method: "POST", body: JSON.stringify({ formatId: f?.formatId || f?.rec?.formatId || formats[0].id, message: f?.message || f?.rec?.message || "", verse: f?.rec?.verse || "" }) });
      const j = await r.json();
      if (!j.lines) throw new Error();
      setScript(j); setFlow({ script: j }); track("script_ready", { lines: j.lines.length });
    } catch { setErr("대본을 만들지 못했어요. 다시 시도해 주세요."); }
    finally { setLoading(false); }
  }
  function edit(i: number, text: string) {
    if (!script) return;
    const s = { ...script, lines: script.lines.map((l, j) => (j === i ? { ...l, text } : l)) };
    setScript(s); setFlow({ script: s });
  }

  return (
    <Shell step={stage === "script" ? 2 : stage === "make" ? 3 : 4}>
      {stage === "script" && <ScriptStage fmtName={fmt.name.ko} script={script} loading={loading} err={err} onRetry={() => draft()} onEdit={edit}
        prayer={pack.features.prayerCountdown} onNext={() => setStage("make")} />}
      {stage === "make" && <MakeStage onBack={() => setStage("script")} onNext={(m) => { track("mode_pick", { mode: m }); setFlow({ mode: m, stage: "prepare" }); setStage("prepare"); }} />}
      {stage === "prepare" && <PrepareStage script={script} formatId={fmt.id} message={flow?.message || flow?.rec?.message || ""} onBack={() => { setFlow({ stage: undefined }); setStage("make"); }}
        onDone={(id) => router.push(`/videos/${id}`)} />}
    </Shell>
  );
}

function ScriptStage({ fmtName, script, loading, err, onRetry, onEdit, prayer, onNext }:
  { fmtName: string; script: Script | null; loading: boolean; err: string; onRetry: () => void; onEdit: (i: number, t: string) => void; prayer: boolean; onNext: () => void }) {
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="grid lg:grid-cols-[1fr_380px] gap-5 items-start">
      <section className="glass rounded-[26px] p-4 sm:p-6 flex flex-col gap-3">
        <div className="flex justify-between items-center gap-3 flex-wrap">
          <div className="flex flex-col"><span className="text-[13px] font-bold text-[#5B4BD6]">{fmtName}</span>
            <b className="font-serif-kr text-[22px]">{script ? script.title : "대본을 쓰고 있어요"}{script?.seconds ? <span className="text-sm font-normal text-[#3A425C]"> · 약 {script.seconds}초</span> : null}</b></div>
          <span className="text-[13px] text-[#3A425C]">한국어로 말하면, 일본어는 자동으로</span>
        </div>
        {loading && <div className="flex flex-col gap-2" aria-busy>{[...Array(6)].map((_, i) => <div key={i} className="h-14 rounded-[14px] shimmer" style={{ animationDelay: `${i * 80}ms` }} />)}<span className="text-sm text-[#3A425C] flex items-center gap-2"><Dots /> 당신의 이야기로 대본을 쓰는 중…</span></div>}
        {err && <div role="alert" className="rounded-xl bg-[#FDECEC] text-[#8A1C24] p-3 text-sm flex justify-between items-center">{err}<Btn primary={false} onClick={onRetry} className="h-9">다시 쓰기</Btn></div>}
        {script && script.lines.map((l, i) => (
          <label key={i} className={`grid grid-cols-[64px_1fr] gap-3 p-3 rounded-[14px] transition-all fade-up cursor-text ${active === i ? "bg-white shadow-md" : "bg-white/70 hover:bg-white/90"}`} style={{ animationDelay: `${i * 50}ms` }}>
            <span className="text-[11px] font-bold text-[#5B4BD6] pt-1 leading-tight">{l.part}</span>
            <div className="flex flex-col gap-1">
              <textarea value={l.text} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onChange={(e) => onEdit(i, e.target.value)} rows={Math.max(1, Math.ceil(l.text.length / 38))}
                className="resize-none bg-transparent text-[15px] leading-relaxed outline-none" />
              {l.tr && <span lang="ja" className="text-[13px] text-[#3A425C]" style={{ fontFamily: "'Noto Sans JP','Noto Sans KR',sans-serif" }}>{l.tr}</span>}
            </div>
          </label>
        ))}
        {script && <div className="flex gap-2.5 items-center bg-[#5B4BD6]/[.08] rounded-[14px] px-3.5 py-3 text-sm"><Orb size={18} /><span><b>AI 제안</b> · {script.verses.length ? `말씀은 개역한글 ${script.verses.join(", ")}로 표기했어요. ` : ""}{script.tip || "외우지 말고 말하듯 하면 더 좋아요."}</span></div>}
        {script && <div className="flex gap-2"><Btn primary={false} onClick={onRetry} className="h-10 text-sm">다시 쓰기</Btn></div>}
      </section>
      <aside className="lg:sticky lg:top-24">{prayer ? <Prayer ready={!!script} onDone={onNext} /> : <Btn disabled={!script} onClick={onNext}>촬영하러 가기</Btn>}</aside>
    </div>
  );
}

function Prayer({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [on, setOn] = useState(false);
  const [left, setLeft] = useState(60);
  useEffect(() => { if (!on || left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [on, left]);
  const C = 2 * Math.PI * 70;
  return (
    <div className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-4">
      <span className="text-[13px] font-bold text-[#5B4BD6]">촬영 전, 1분 기도</span>
      <div className="relative w-[200px] h-[200px] self-center">
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden>
          <circle cx="100" cy="100" r="70" fill="none" stroke="#E3E7F2" strokeWidth="10" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#5B4BD6" strokeWidth="10" strokeLinecap="round" strokeDasharray={C}
            strokeDashoffset={C * (left / 60)} transform="rotate(-90 100 100)" style={{ transition: "stroke-dashoffset 1s linear" }} />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-gloock text-[44px]" aria-live="polite">{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "아멘"}</span>
      </div>
      <b className="font-serif-kr text-xl text-center">일본을 위해 기도해요</b>
      <ul className="text-sm leading-[1.9] text-[#3A425C] bg-white/70 rounded-[14px] p-3.5 m-0 list-none">
        <li>· 지친 마음들이 쉼을 얻도록</li><li>· 이 영상을 볼 한 사람을 위해</li><li>· 제 말이 아니라 주님의 마음이 전해지도록</li></ul>
      <div className="flex gap-2 justify-center flex-wrap">
        {!on ? <Btn disabled={!ready} onClick={() => { setOn(true); track("prayer_start"); }}>기도 시작</Btn> : <Btn onClick={onDone}>{left > 0 ? "아멘, 촬영하기" : "촬영하러 가기"}</Btn>}
        <Btn primary={false} disabled={!ready} onClick={() => { track("prayer_skip"); onDone(); }}>건너뛰기</Btn>
      </div>
    </div>
  );
}

function MakeStage({ onBack, onNext }: { onBack: () => void; onNext: (m: "self") => void }) {
  const opts = [
    { id: "self", n: "직접 촬영", d: "내 얼굴과 목소리로. 더듬어도 AI가 자르고 다듬어요.", tag: "가장 진정성 있음", ok: true },
    { id: "avatar", n: "내 아바타", d: "한 번 녹화하면 아바타가 대신 말해요. 목소리는 그대로.", tag: "곧 열려요", ok: false },
    { id: "anim", n: "AI 애니메이션", d: "성경 장면·일러스트로 만들고 내 목소리만 입혀요.", tag: "곧 열려요", ok: false },
  ];
  return (
    <>
      <Head kicker="4단계" title="어떻게 만들까요?" sub="얼굴이 부담되면 아바타·애니메이션도 곧 쓸 수 있어요" />
      <div className="grid md:grid-cols-3 gap-3.5">
        {opts.map((o, i) => (
          <button key={o.id} disabled={!o.ok} onClick={() => onNext("self")}
            className={`glass text-left rounded-[22px] p-5 flex flex-col gap-2 transition-all duration-300 fade-up ${o.ok ? "hover:-translate-y-1 hover:shadow-xl outline-[3px] outline outline-[#5B4BD6]" : "opacity-55"}`} style={{ animationDelay: `${i * 70}ms` }}>
            <div className="flex justify-between items-center"><b className="text-lg">{o.n}</b><span className="text-xs px-2.5 py-1 rounded-full bg-white/90">{o.tag}</span></div>
            <span className="text-sm leading-relaxed text-[#3A425C]">{o.d}</span>
          </button>
        ))}
      </div>
      <div className="glass rounded-[22px] p-5 flex flex-col gap-2 text-sm text-[#3A425C]">
        <b className="text-[#11172A]">찍기 전에</b>
        <span>· 휴대폰을 세로로, 얼굴은 정면에 두세요 · 손은 화면 밖이면 좋아요 · 조용한 곳에서 · 대본은 외우지 말고 말하듯</span>
      </div>
      <div><Btn primary={false} onClick={onBack}>← 대본으로</Btn></div>
    </>
  );
}

function PrepareStage({ script, formatId, message, onBack, onDone }: { script: Script | null; formatId: string; message: string; onBack: () => void; onDone: (id: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [dub, setDub] = useState(true);
  const [drag, setDrag] = useState(false);
  const [phase, setPhase] = useState<"idle" | "check" | "shrink" | "upload" | "save">("idle");
  const [pct, setPct] = useState(0);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(async ({ data }) => {
      setAuthed(!!data.session);
      if (data.session) { const { data: p } = await sb.from("profiles").select("credits").eq("id", data.session.user.id).maybeSingle(); setCredits(p?.credits ?? null); }
    }).catch(() => setAuthed(false));
  }, []);

  function pick(f?: File | null) { if (!f) return; if (!f.type.startsWith("video/")) { setErr("영상 파일만 올릴 수 있어요."); return; } setErr(""); setFile(f); setUrl(URL.createObjectURL(f)); track("file_pick", { mb: Math.round(f.size / 1e6) }); }

  async function go() {
    if (!file) return;
    // 줄여야 하는 큰 영상은 버튼을 누른 이 순간에 미리 열어 둠 (아이폰에서 소리 재생이 막히지 않게)
    const limit = Number(sessionStorage.getItem("etc-test-limit")) || UPLOAD_LIMIT; // 테스트용 기준 낮추기
    const primed = file.size > limit && canShrink() ? primeShrink(file) : undefined;
    setPhase("check"); setErr("");
    const sb = supabaseBrowser();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { setErr("로그인하고 바로 이어서 올려요…"); router.push(`/login?next=${encodeURIComponent("/make")}`); return; }
    let up: File = file;
    const sec = await videoDuration(file).catch(() => 0);
    if (sec > MAX_SECONDS) { setPhase("idle"); setErr("3분 이하 영상만 올릴 수 있어요. 쇼츠는 1분 30초 안팎이 좋아요."); return; }
    if (file.size > limit) {
      if (!canShrink()) { setPhase("idle"); setErr("영상이 너무 커요(48MB 넘음). 휴대폰 카메라 설정을 1080p로 바꿔 다시 찍거나, 크롬에서 올려 주세요."); return; }
      try { setPhase("shrink"); setPct(0); track("shrink_start", { mb: Math.round(file.size / 1e6) }); up = await shrinkVideo(file, setPct, primed); }
      catch { setPhase("idle"); setErr("영상을 줄이지 못했어요. 이 화면을 켜 둔 채로 다시 눌러 주세요."); return; }
      if (up.size > UPLOAD_LIMIT) { setPhase("idle"); setErr("영상이 아직 너무 커요. 더 짧게 찍어 주세요."); return; }
    }
    setPhase("upload"); setPct(0); track("upload_start", { dub });
    const path = `${session.user.id}/${Date.now()}.${(up.name.split(".").pop() || "mp4").toLowerCase()}`;
    try {
      const s = await sb.storage.from("raw").createSignedUploadUrl(path);
      if (s.error || !s.data) throw s.error;
      await new Promise<void>((res, rej) => {
        const x = new XMLHttpRequest();
        x.open("PUT", s.data.signedUrl);
        x.setRequestHeader("content-type", up.type || "video/mp4");
        x.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
        x.onload = () => (x.status < 300 ? res() : rej(new Error(String(x.status))));
        x.onerror = () => rej(new Error("net"));
        x.send(up);
      });
      setPhase("save");
      const r = await fetch("/api/videos", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ formatId, message, script, rawPath: path, dub }) });
      const j = await r.json();
      if (j.error === "no_credits") { setPhase("idle"); setErr("무료 영상을 모두 사용했어요. 요금 화면에서 알림을 신청해 주세요."); return; }
      if (j.error === "daily_limit") { setPhase("idle"); setErr("하루에 5편까지 만들 수 있어요. 내일 다시 올려 주세요."); return; }
      if (j.error === "busy") { setPhase("idle"); setErr("오늘 만들 수 있는 영상이 모두 찼어요. 내일 다시 올려 주세요. 사용한 편수는 그대로예요."); return; }
      if (!j.id) throw new Error(j.error);
      setFlow({ script: undefined, rec: undefined, stage: undefined }); track("upload_done", { dub });
      onDone(j.id);
    } catch { track("upload_fail"); setPhase("idle"); setErr("올리지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요."); }
  }

  return (
    <>
      <Head kicker="5단계" title="전하기 준비" sub="한 번만 확인하면, 나머지는 AI가 해요" />
      <div className="grid lg:grid-cols-[1fr_360px] gap-5 items-start">
        <div className="flex flex-col gap-4">
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
            className={`glass rounded-[26px] p-5 flex flex-col gap-3 items-center justify-center text-center min-h-[300px] transition-all ${drag ? "outline-[3px] outline-dashed outline outline-[#5B4BD6] scale-[1.01]" : ""}`}>
            {authed === false ? (<>
              <span className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow"><Orb size={22} /></span>
              <b className="text-lg">영상을 올리기 전에 로그인해 주세요</b>
              <span className="text-sm text-[#3A425C] max-w-[340px]">만든 영상을 「내 영상」에 안전하게 보관하려고 해요. 메일 확인 없이 바로 돼요. 대본은 그대로 남아 있어요.</span>
              <Btn onClick={() => router.push(`/login?next=${encodeURIComponent("/make")}`)}>로그인하고 계속하기</Btn>
            </>) : url ? (<>
              <video src={url} controls playsInline className="max-h-[420px] rounded-[18px] bg-black fade-up" />
              <button onClick={() => input.current?.click()} className="text-sm underline underline-offset-4">다른 영상 고르기</button>
            </>) : (<>
              <span className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow"><svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#5B4BD6" strokeWidth="2"><path d="M12 16V4M6 10l6-6 6 6M4 20h16" /></svg></span>
              <b className="text-lg">찍은 영상을 여기에 올려 주세요</b>
              <span className="text-sm text-[#3A425C]">더듬거나 다시 말해도 괜찮아요. AI가 잘라내요.</span>
              <Btn onClick={() => input.current?.click()}>영상 고르기</Btn>
            </>)}
            <input ref={input} type="file" accept="video/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          </div>
          <div><Btn primary={false} onClick={onBack}>← 이전</Btn></div>
        </div>
        <aside className="glass rounded-[26px] p-5 flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="flex flex-col gap-1.5"><span className="text-[13px] text-[#3A425C]">보낼 나라</span>
            <div className="flex gap-2 flex-wrap"><span className="h-10 px-4 rounded-full bg-[#11172A] text-white flex items-center text-sm font-bold">일본 · 日本語</span><span className="h-10 px-4 rounded-full bg-white/50 text-[#5A6378] flex items-center text-sm">다른 나라 곧 열려요</span></div></div>
          <div className="flex flex-col gap-1.5"><span className="text-[13px] text-[#3A425C]">목소리</span>
            <div role="radiogroup" className="grid grid-cols-2 gap-2">
              {[[true, "내 목소리로 더빙", "일본어로 말하는 내 목소리"], [false, "자막만", "원래 목소리 + 일본어 자막"]].map(([v, n, d]) => (
                <button key={String(v)} role="radio" aria-checked={dub === v} onClick={() => setDub(v as boolean)} className={`text-left rounded-[14px] p-3 transition ${dub === v ? "bg-white shadow outline-2 outline outline-[#5B4BD6]" : "bg-white/60"}`}>
                  <b className="text-sm block">{n as string}</b><span className="text-xs text-[#3A425C]">{d as string}</span></button>))}
            </div></div>
          <div className="rounded-[14px] bg-white/70 p-3 text-sm flex gap-2 items-start"><span className="text-[#2F7A4F] font-bold">✓</span><span>올린 뒤 AI가 말씀 인용이 정확한지, 성경과 다른 표현은 없는지 확인해요.{script?.verses?.length ? ` (${script.verses.join(", ")})` : ""}</span></div>
          {phase !== "idle" && <div className="flex flex-col gap-1.5" aria-live="polite"><div className="h-2 rounded-full bg-[#E3E7F2] overflow-hidden"><div className="h-full bg-[#5B4BD6] transition-all" style={{ width: `${phase === "save" ? 100 : phase === "check" ? 8 : pct}%` }} /></div><span className="text-xs text-[#3A425C]">{phase === "check" ? "확인하는 중…" : phase === "shrink" ? `영상 크기 줄이는 중 ${pct}% · 이 화면을 켜 두세요` : phase === "upload" ? `올리는 중 ${pct}%` : "AI에게 넘기는 중…"}</span></div>}
          {err && <p role="alert" className="text-sm text-[#B4232C] m-0">{err}</p>}
          <Btn disabled={!file || phase !== "idle" || authed === false} onClick={go} className="h-14 text-base">{phase === "idle" ? "준비됐어요!" : <span className="inline-flex items-center gap-2"><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />보내는 중</span>}</Btn>
          <span className="text-xs text-[#5A6378] text-center">올리면 보통 2~3분 뒤 완성돼요.{credits !== null && ` 남은 영상 ${credits}편 중 1편이 쓰여요.`}</span>
        </aside>
      </div>
    </>
  );
}
