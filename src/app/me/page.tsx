"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell, Head, Btn } from "@/components/Flow";
import { supabaseBrowser } from "@/lib/supabase";

const S: Record<string, [string, string]> = { uploaded_raw: ["대기 중", "#C9CEDC"], processing: ["만드는 중", "#5B4BD6"], review: ["확인 필요", "#F2B544"], ready: ["준비됨", "#2F7A4F"], published: ["올라감", "#2F7A4F"], failed: ["다시 시도 필요", "#B4232C"] };

export default function Me() {
  const [vids, setVids] = useState<{ id: string; message: string | null; status: string; created_at: string; script: { title?: string } | null }[] | null>(null);
  const [anon, setAnon] = useState(false);
  useEffect(() => { const sb = supabaseBrowser(); sb.auth.getUser().then(async ({ data }) => {
    if (!data.user) { setAnon(true); return; }
    const r = await sb.from("videos").select("id,message,status,created_at,script").order("created_at", { ascending: false }); setVids(r.data ?? []); }); }, []);
  return (
    <Shell>
      <Head title="내 영상" sub={vids ? `${vids.length}편` : ""} />
      {anon ? <div className="glass rounded-[22px] p-6 flex flex-col gap-3 items-start"><span>로그인하면 내가 만든 영상을 볼 수 있어요.</span><Link href="/login?next=/me"><Btn>로그인</Btn></Link></div>
        : vids === null ? <div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 rounded-[18px] shimmer" />)}</div>
        : vids.length === 0 ? <div className="glass rounded-[22px] p-6 flex flex-col gap-3 items-start"><b>아직 영상이 없어요</b><span className="text-sm text-[#3A425C]">첫 영상은 대화 한 번으로 시작해요.</span><Link href="/start"><Btn>첫 영상 만들기</Btn></Link></div>
        : <ul className="m-0 p-0 list-none flex flex-col gap-2">{vids.map((v, i) => { const [t, c] = S[v.status] ?? [v.status, "#C9CEDC"]; return (
          <li key={v.id} className="fade-up" style={{ animationDelay: `${i * 40}ms` }}><Link href={`/videos/${v.id}`} className="glass rounded-[18px] p-4 flex justify-between items-center gap-3 hover:-translate-y-0.5 transition">
            <div className="flex flex-col min-w-0"><b className="truncate">{v.script?.title || v.message || "제목 없음"}</b><span className="text-xs text-[#5A6378]">{new Date(v.created_at).toLocaleDateString("ko-KR")}</span></div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full text-white shrink-0" style={{ background: c }}>{t}</span></Link></li>); })}</ul>}
    </Shell>
  );
}
