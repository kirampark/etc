"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Shell, Orb, Btn } from "@/components/Flow";
import { supabaseBrowser } from "@/lib/supabase";
import { track } from "@/lib/track";

const LABEL: Record<string, string> = { transcribe: "말 받아쓰기", cut: "더듬은 곳 자르기", translate: "일본어로 옮기기", dub: "내 목소리로 더빙", render: "자막·화면 다듬기", review: "말씀 인용 확인" };
type Job = { step: string; status: string };
type Video = { status: string; output_path: string | null; review_notes: { ok?: boolean; issues?: { text: string; why: string }[] } | null; script: { title?: string } | null; message: string | null; dub: boolean | null };

function View() {
  const { id } = useParams<{ id: string }>();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [v, setV] = useState<Video | null>(null);
  const [url, setUrl] = useState("");
  const [missing, setMissing] = useState(false);
  const got = useRef(false);

  useEffect(() => {
    const sb = supabaseBrowser();
    let t: ReturnType<typeof setTimeout>;
    let lastKick = Date.now();
    const tick = async () => {
      const { data: vv } = await sb.from("videos").select("status,output_path,review_notes,script,message,dub").eq("id", id).maybeSingle();
      if (!vv) { setMissing(true); return; }
      const { data: j } = await sb.from("jobs").select("step,status").eq("video_id", id).order("created_at");
      const ORDER = Object.keys(LABEL); setV(vv as Video); setJobs((j ?? []).sort((a, b) => ORDER.indexOf(a.step) - ORDER.indexOf(b.step)));
      if (vv.output_path && !got.current) { got.current = true; const s = await sb.storage.from("out").createSignedUrl(vv.output_path, 3600 * 6); if (s.data) setUrl(s.data.signedUrl); }
      if (!["ready", "review", "published", "failed"].includes(vv.status)) {
        // 30초마다 멈춘 단계가 있으면 다시 깨우기
        if (Date.now() - lastKick > 30000) {
          lastKick = Date.now();
          const { data: { session } } = await sb.auth.getSession();
          if (session) fetch("/api/kick", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id }) }).catch(() => {});
        }
        t = setTimeout(tick, 4000);
      }
    };
    tick(); return () => clearTimeout(t);
  }, [id]);

  if (missing) return <Shell><div className="glass rounded-[26px] p-8 text-center flex flex-col gap-3 items-center"><b className="text-lg">영상을 찾을 수 없어요</b><span className="text-sm text-[#3A425C]">로그인한 계정의 영상만 볼 수 있어요.</span><Link href="/login" className="underline">로그인</Link></div></Shell>;
  const finished = v && ["ready", "review", "published"].includes(v.status);
  if (finished && !v.output_path) return <Shell><div className="glass rounded-[26px] p-8 text-center flex flex-col gap-3 items-center"><b className="text-lg">보관 기간(30일)이 지나 영상을 지웠어요</b><span className="text-sm text-[#3A425C]">완성 영상은 30일 동안 보관해요. 같은 이야기로 다시 만들 수 있어요.</span><Link href="/start" className="underline">새로 만들기</Link></div></Shell>;
  const done = finished && url;
  return done ? <Result id={id} v={v!} url={url} /> : <Making jobs={jobs.filter((j) => !(v?.dub === false && j.step === "dub"))} failed={v?.status === "failed"} />;
}

function Making({ jobs, failed }: { jobs: Job[]; failed: boolean }) {
  const n = jobs.filter((j) => j.status === "done").length, total = jobs.length || 6;
  const running = jobs.find((j) => j.status === "running");
  const waiting = jobs.length > 0 && jobs.every((j) => j.status === "queued");
  return (
    <Shell step={5}>
      <div className="grid lg:grid-cols-[1fr_400px] gap-5 items-start">
        <section className="glass rounded-[26px] p-5 sm:p-7 flex flex-col gap-4">
          <span className="text-[13px] font-bold text-[#5B4BD6]">잠깐만요 · 보통 2~3분</span>
          <div className="flex items-center gap-3.5"><Orb size={40} /><b className="font-serif-kr text-[22px] sm:text-[24px]" aria-live="polite">{failed ? "처리 중 문제가 생겼어요" : running ? `${LABEL[running.step]} 중…` : waiting ? "곧 시작해요" : "AI가 영상을 다듬고 있어요"}</b></div>
          <div className="h-2.5 rounded-full bg-[#E3E7F2] overflow-hidden"><div className="h-full bg-gradient-to-r from-[#5B4BD6] to-[#8B7BF0] transition-all duration-700" style={{ width: `${Math.max(4, (n / total) * 100)}%` }} /></div>
          <ol className="flex flex-col gap-2 m-0 p-0 list-none">
            {jobs.map((j, i) => {
              const st = j.status;
              return (
                <li key={j.step} className={`flex gap-3 items-center rounded-[14px] p-3 transition-all ${st === "running" ? "bg-white shadow-md" : "bg-white/70"}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs text-white shrink-0 ${st === "done" ? "bg-[#2F7A4F]" : st === "running" ? "bg-[#5B4BD6]" : st === "failed" ? "bg-[#B4232C]" : "bg-[#C9CEDC]"}`}>
                    {st === "done" ? "✓" : st === "running" ? <span className="w-2.5 h-2.5 rounded-full border-2 border-white border-t-transparent animate-spin" /> : st === "failed" ? "!" : i + 1}</span>
                  <span className={`text-sm ${st === "queued" ? "text-[#5A6378]" : ""}`}>{LABEL[j.step] ?? j.step}</span>
                </li>);
            })}
          </ol>
          {failed && <div role="alert" className="flex flex-col gap-2 rounded-[14px] bg-[#FDECEC] p-3.5 text-sm text-[#8A1C23]"><span>영상을 다듬다가 멈췄어요. 사용한 1편은 돌려드렸어요.</span><Link href="/start" className="font-bold underline underline-offset-4">다시 만들기</Link></div>}

          <span className="text-xs text-[#5A6378]">이 화면을 닫아도 계속 만들어요. 나중에 「내 영상」에서 확인할 수 있어요.</span>
        </section>
        <aside className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-3 lg:sticky lg:top-24">
          <span className="text-[13px] font-bold text-[#5B4BD6]">기다리는 동안</span>
          <b className="font-serif-kr text-xl leading-snug">이 영상을 볼 한 사람을 위해 잠시 기도해요</b>
          <blockquote className="m-0 text-sm leading-[1.9] text-[#3A425C] bg-white/70 rounded-[14px] p-3.5">“너희 빛이 사람 앞에 비치게 하여 저희로 너희 착한 행실을 보고 하늘에 계신 너희 아버지께 영광을 돌리게 하라”<span className="block text-xs font-bold text-[#5B4BD6] mt-1">마태복음 5:16</span></blockquote>
        </aside>
      </div>
    </Shell>
  );
}

function Result({ id, v, url }: { id: string; v: Video; url: string }) {
  useEffect(() => { track("video_ready_view"); }, []);
  const issues = v.review_notes?.issues ?? [];
  const title = v.script?.title || v.message || "";
  return (
    <Shell step={5}>
      <div className="grid lg:grid-cols-[minmax(0,380px)_1fr] gap-5 items-start">
        <div className="flex flex-col gap-3 items-center">
          <video src={url} controls playsInline className="w-full max-w-[360px] aspect-[9/16] rounded-[26px] bg-black shadow-2xl pop" />
          <a href={`${url}&download=etc.mp4`} onClick={() => track("download_click")} className="text-sm underline underline-offset-4">영상 내려받기</a><span className="text-xs text-[#5A6378]">완성 영상은 30일 동안 보관돼요. 꼭 내려받아 두세요.</span>
        </div>
        <div className="flex flex-col gap-4">
          <section className="rounded-[26px] bg-[#11172A] text-white p-6 relative overflow-hidden pop">
            <span className="text-[13px] font-bold text-[#F2C46A]">준비됐어요!</span>
            <b className="block font-serif-kr text-[24px] sm:text-[28px] leading-snug mt-1">이 영상이 올라가면<br />도쿄에 빛 하나가 켜져요</b>
            <div className="relative h-[120px] mt-4 rounded-[18px] bg-white/5">
              <span className="absolute left-[30%] top-[45%] w-2 h-2 rounded-full bg-[#FFD98A]/60" />
              <span className="absolute left-[68%] top-[42%] w-4 h-4 -ml-2 -mt-2"><span className="absolute inset-0 rounded-full bg-[#F2B544]/50 halo" /><span className="orb absolute inset-0" style={{ boxShadow: "0 0 24px 8px rgba(255,217,138,.6)" }} /></span>
              <span className="absolute right-3 bottom-2 text-xs text-[#C9CEDC]">도쿄</span>
            </div>
          </section>
          {issues.length > 0 && <section role="alert" className="rounded-[22px] bg-[#FFF5E6] border border-[#F2C46A] p-4 flex flex-col gap-2 fade-up"><b className="text-sm">말씀 확인에서 살펴볼 곳이 있어요</b>{issues.map((x, i) => <span key={i} className="text-sm text-[#3A425C]">· “{x.text}” — {x.why}</span>)}</section>}
          <UploadKit id={id} url={url} fallbackTitle={title} />
          <div className="flex gap-2 flex-wrap"><Link href="/start"><Btn>다음 영상 만들기</Btn></Link><Link href="/together"><Btn primary={false}>함께 기도 부탁하기</Btn></Link><Link href="/me"><Btn primary={false}>내 영상</Btn></Link></div>
        </div>
      </div>
    </Shell>
  );
}
type Meta = { title: string; description: string; tags: string[]; comment: string; ko?: { title?: string; description?: string; comment?: string } };

function Copy({ text, label }: { text: string; label: string }) {
  const [ok, setOk] = useState(false);
  return <button onClick={() => { navigator.clipboard.writeText(text); track("title_copy", { what: label }); setOk(true); setTimeout(() => setOk(false), 1400); }}
    className={`shrink-0 h-8 px-3 rounded-[10px] text-[13px] font-bold transition ${ok ? "bg-[#2F7A4F] text-white" : "bg-white border border-[#D7DCEA] hover:bg-[#F4F6FB]"}`}>{ok ? "복사됨" : "복사"}</button>;
}

function UploadKit({ id, url, fallbackTitle }: { id: string; url: string; fallbackTitle: string }) {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [state, setState] = useState<"load" | "ok" | "err">("load");
  const load = async (again = false) => {
    setState("load");
    try {
      const { data: { session } } = await supabaseBrowser().auth.getSession();
      const r = await fetch("/api/meta", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ id, again }) });
      const j = await r.json(); if (!j.title) throw 0; setMeta(j); setState("ok");
    } catch { setState("err"); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line
  const rows: [string, string, string | undefined][] = meta ? [["제목", meta.title, meta.ko?.title], ["설명", meta.description, meta.ko?.description], ["태그", meta.tags.join(", "), undefined], ["첫 댓글 (고정해 주세요)", meta.comment, meta.ko?.comment]] : [];
  return (
    <section className="glass rounded-[26px] p-5 sm:p-6 flex flex-col gap-4 fade-up">
      <div className="flex justify-between items-center gap-3 flex-wrap"><b className="text-lg">유튜브에 올리기</b><a href={`${url}&download=etc.mp4`} onClick={() => track("download_click")} className="h-10 px-4 rounded-[12px] bg-[#11172A] !text-white text-sm font-bold flex items-center">영상 내려받기</a></div>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="누가 올릴까요">
        <div role="radio" aria-checked="false" aria-disabled="true" className="rounded-[14px] p-3 bg-white/50 text-[#5A6378]"><b className="text-sm block">AI가 대신 올리기</b><span className="text-xs">유튜브 승인 후 열려요</span></div>
        <div role="radio" aria-checked="true" className="rounded-[14px] p-3 bg-white outline-2 outline outline-[#5B4BD6]"><b className="text-sm block">제가 직접 올릴게요</b><span className="text-xs text-[#3A425C]">아래 문구를 복사해서</span></div>
      </div>
      <ol className="m-0 pl-5 flex flex-col gap-1.5 text-[15px] text-[#2E3550]">
        <li>영상을 내려받아요</li>
        <li>휴대폰 유튜브 앱 「＋ → 동영상 업로드」 또는 <a href="https://studio.youtube.com" target="_blank" rel="noreferrer" className="underline underline-offset-4">YouTube Studio</a></li>
        <li>아래 문구를 붙여 넣고 「아동용 아님」을 골라 공개해요</li>
      </ol>
      {state === "load" && <div className="flex flex-col gap-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-[14px] shimmer" />)}<span className="text-xs text-[#5A6378]">일본어 제목·설명·태그를 만들고 있어요…</span></div>}
      {state === "err" && <div className="flex flex-col gap-2 text-sm">{fallbackTitle && <div className="flex gap-2 items-center bg-white/80 rounded-[14px] p-3"><span className="flex-1">{fallbackTitle}</span><Copy text={fallbackTitle} label="title" /></div>}<button onClick={() => load()} className="self-start underline underline-offset-4">문구 다시 만들기</button></div>}
      {state === "ok" && <div className="flex flex-col gap-2">
        {rows.map(([k, ja, ko]) => (
          <div key={k} className="bg-white/80 rounded-[14px] p-3 flex gap-3 items-start">
            <div className="flex-1 min-w-0 flex flex-col gap-1"><span className="text-xs text-[#5A6378]">{k}</span>
              <span className="text-[14px] leading-relaxed whitespace-pre-wrap break-words" lang="ja">{ja}</span>
              {ko && <span className="text-xs text-[#5A6378] whitespace-pre-wrap">{ko}</span>}</div>
            <Copy text={ja} label={k} />
          </div>))}
        <button onClick={() => load(true)} className="self-start text-sm underline underline-offset-4 text-[#3A425C]">다른 문구로 다시 만들기</button>
      </div>}
    </section>
  );
}

export default function Page() { return <Suspense><View /></Suspense>; }
