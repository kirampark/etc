"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

const LABEL: Record<string, string> = { transcribe: "받아쓰기", cut: "더듬은 곳 자르기", translate: "번역", dub: "내 목소리로 더빙", render: "자막·음악 입히기", review: "말씀 인용 확인" };

function VideoView() {
  const { id } = useParams<{ id: string }>();
  const [jobs, setJobs] = useState<{ step: string; status: string }[]>([]);
  const [video, setVideo] = useState<{ status: string; output_path: string | null; review_notes: unknown } | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const sb = supabaseBrowser();
    const tick = async () => {
      const { data: v } = await sb.from("videos").select("status,output_path,review_notes").eq("id", id).single();
      const { data: j } = await sb.from("jobs").select("step,status").eq("video_id", id).order("created_at");
      setVideo(v); setJobs(j ?? []);
      if (v?.output_path && !url) { const s = await sb.storage.from("out").createSignedUrl(v.output_path, 3600); if (s.data) setUrl(s.data.signedUrl); }
    };
    tick(); const t = setInterval(tick, 5000); return () => clearInterval(t);
  }, [id, url]);
  const done = jobs.filter((j) => j.status === "done").length;
  return (
    <main className="min-h-screen bg-[#F3F5FA] text-[#11172A] px-4 py-8">
      <div className="max-w-2xl mx-auto flex flex-col gap-4">
        <h1 className="text-2xl font-bold font-serif">{url ? "준비됐어요!" : "AI가 영상을 다듬고 있어요"}</h1>
        <div className="h-2 rounded bg-[#E3E7F2] overflow-hidden"><div className="h-full bg-[#5B4BD6]" style={{ width: `${jobs.length ? (done / jobs.length) * 100 : 5}%` }} /></div>
        <ul className="flex flex-col gap-2">{jobs.map((j) => (
          <li key={j.step} className="rounded-xl bg-white/80 px-3 py-2 flex justify-between"><span>{LABEL[j.step] ?? j.step}</span>
            <span className="text-sm">{j.status === "done" ? "완료" : j.status === "running" ? "진행 중" : j.status === "failed" ? "다시 시도 중" : "대기"}</span></li>
        ))}</ul>
        {!url && <div className="rounded-2xl bg-white/70 p-4 text-[#3A425C]">기다리는 동안, 이 영상을 볼 한 사람을 위해 기도해요.<br/><span className="text-xs">“너희 빛이 사람 앞에 비치게 하여…” 마태복음 5:16</span></div>}
        {url && <video src={url} controls className="rounded-2xl w-full max-w-sm mx-auto" />}
        {video?.status === "failed" && <p className="text-red-600">처리에 실패했어요. 잠시 후 다시 시도할게요.</p>}
      </div>
    </main>
  );
}

export default function Page() { return <Suspense><VideoView /></Suspense>; }
