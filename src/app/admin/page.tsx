"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Shell } from "@/components/Flow";

type D = { users: number; users1d: number; videos7d: Record<string, number>; funnel: { step: string; people: number }[]; events: Record<string, number>; fails: { video_id: string; step: string; log: { error?: string } | null; created_at: string }[]; posts: number; contacts: { props: Record<string, string>; created_at: string }[] };
const NAME: Record<string, string> = { landing_view: "첫 화면", hero_submit: "첫 입력", chat_start: "코치 대화", rec_shown: "추천 받음", rec_accept: "추천 수락", script_ready: "대본 완성", file_pick: "영상 고름", upload_start: "올리기 시작", upload_done: "올리기 완료", video_ready_view: "완성 확인", download_click: "내려받기" };

function Admin() {
  const k = useSearchParams().get("k") || "";
  const [d, setD] = useState<D | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { const load = () => fetch(`/api/admin?k=${encodeURIComponent(k)}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : Promise.reject()).then(setD).catch(() => setErr(true)); load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [k]);
  if (err) return <Shell><p>없는 화면이에요.</p></Shell>;
  if (!d) return <Shell><div className="h-40 rounded-[20px] shimmer" /></Shell>;
  const top = Math.max(1, d.funnel[0]?.people ?? 1);
  return (
    <Shell>
      <h1 className="m-0 font-serif-kr text-[26px]">운영 현황 <span className="text-sm font-normal text-[#5A6378]">30초마다 새로고침</span></h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["전체 가입", d.users], ["오늘 가입", d.users1d], ["7일 완성 영상", (d.videos7d.ready ?? 0) + (d.videos7d.review ?? 0)], ["7일 실패", d.videos7d.failed ?? 0]].map(([a, b]) => (
          <div key={a as string} className="glass rounded-[18px] p-4"><span className="text-xs text-[#5A6378]">{a}</span><div className="text-[28px] font-bold">{b}</div></div>))}
      </div>
      <section className="glass rounded-[20px] p-5 flex flex-col gap-2">
        <b>최근 7일 퍼널 (사람 수)</b>
        {d.funnel.map((f, i) => (
          <div key={f.step} className="grid grid-cols-[110px_1fr_90px] items-center gap-3 text-sm">
            <span>{NAME[f.step] ?? f.step}</span>
            <div className="h-3 rounded-full bg-[#E3E7F2] overflow-hidden"><div className="h-full bg-[#5B4BD6]" style={{ width: `${(f.people / top) * 100}%` }} /></div>
            <span className="text-right">{f.people}{i > 0 && d.funnel[i - 1].people ? ` · ${Math.round((f.people / d.funnel[i - 1].people) * 100)}%` : ""}</span>
          </div>))}
      </section>
      <section className="glass rounded-[20px] p-5 flex flex-col gap-2 text-sm">
        <b>영상 상태 (7일)</b><span>{Object.entries(d.videos7d).map(([k2, v]) => `${k2} ${v}`).join(" · ") || "없음"}</span>
        <b className="mt-2">최근 실패</b>
        {d.fails.length ? d.fails.map((f, i) => <div key={i} className="bg-white/70 rounded-[10px] p-2 break-all"><b>{f.step}</b> {new Date(f.created_at).toLocaleString("ko-KR")} · {f.video_id.slice(0, 8)}<br />{f.log?.error ?? ""}</div>) : <span>없음</span>}
      </section>
      <section className="glass rounded-[20px] p-5 flex flex-col gap-2 text-sm">
        <b>문의·구독 알림 신청</b>
        {d.contacts?.length ? d.contacts.map((c, i) => <div key={i} className="bg-white/70 rounded-[10px] p-2 break-all">{new Date(c.created_at).toLocaleString("ko-KR")} · {c.props?.email} {c.props?.text ? `— ${c.props.text}` : "(구독 알림)"}</div>) : <span>없음</span>}
        <span className="text-xs text-[#5A6378]">함께하기 글 {d.posts}개</span>
      </section>
    </Shell>
  );
}
export default function Page() { return <Suspense><Admin /></Suspense>; }
