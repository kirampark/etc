"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

export default function Me() {
  const [vids, setVids] = useState<{ id: string; message: string | null; status: string; created_at: string }[] | null>(null);
  useEffect(() => { supabaseBrowser().from("videos").select("id,message,status,created_at").order("created_at", { ascending: false }).then(({ data }) => setVids(data ?? [])); }, []);
  const S: Record<string, string> = { uploaded_raw: "대기", processing: "만드는 중", review: "검수 필요", ready: "준비됨", published: "올라감", failed: "실패" };
  return (
    <main className="min-h-screen bg-[#F3F5FA] text-[#11172A] px-4 py-8">
      <div className="max-w-2xl mx-auto flex flex-col gap-3">
        <h1 className="text-2xl font-bold font-serif">내 영상</h1>
        {vids === null ? <p>불러오는 중…</p> : vids.length === 0 ? <p>아직 영상이 없어요. <Link href="/start" className="underline">첫 영상 만들기</Link></p> :
          vids.map((v) => <Link key={v.id} href={`/videos/${v.id}`} className="rounded-xl bg-white/80 p-4 flex justify-between"><span>{v.message || "제목 없음"}</span><span className="text-sm">{S[v.status] ?? v.status}</span></Link>)}
      </div>
    </main>
  );
}
