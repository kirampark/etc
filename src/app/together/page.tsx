"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Shell, Head, Btn, Orb } from "@/components/Flow";
import { supabaseBrowser } from "@/lib/supabase";
import { track } from "@/lib/track";

type Post = { id: string; kind: "prayer" | "tip"; body: string; country: string | null; pray: number; at: string; who: string; mine: boolean; prayed: boolean };
type Data = { lights: Record<string, number>; users: number; posts: Post[]; profile: { visibility: "public" | "anon" | "private"; display_name: string | null } | null };

// 지도 좌표 (위도, 경도). 지금은 일본만 열려 있고 나머지는 "곧".
const PLACES: { id: string; name: string; lat: number; lon: number; open: boolean }[] = [
  { id: "jp", name: "일본", lat: 35.7, lon: 139.7, open: true },
  { id: "cn", name: "중국", lat: 31.2, lon: 121.5, open: false },
  { id: "th", name: "태국", lat: 13.7, lon: 100.5, open: false },
  { id: "id", name: "인도네시아", lat: -6.2, lon: 106.8, open: false },
  { id: "in", name: "인도", lat: 19.1, lon: 72.9, open: false },
  { id: "ph", name: "필리핀", lat: 14.6, lon: 121, open: false },
  { id: "vn", name: "베트남", lat: 21, lon: 105.8, open: false },
  { id: "mn", name: "몽골", lat: 47.9, lon: 106.9, open: false },
];
const SEOUL = { lat: 37.6, lon: 127 };
// 아시아 중심으로 잘라서 보여줌 (경도 60~160, 위도 -15~58)
const X = (lon: number) => ((lon - 60) / 100) * 1000;
const Y = (lat: number) => ((58 - lat) / 73) * 420;

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`;
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabaseBrowser().auth.getSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export default function Together() {
  const [d, setD] = useState<Data | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [kind, setKind] = useState<"prayer" | "tip">("prayer");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [pick, setPick] = useState<string | null>("jp");

  const load = useCallback(async () => {
    const h = await authHeaders(); setAuthed(!!h.Authorization);
    const r = await fetch("/api/together", { headers: h, cache: "no-store" }); setD(await r.json());
  }, []);
  useEffect(() => { load(); track("together_view"); }, [load]);

  async function post() {
    if (text.trim().length < 2 || busy) return;
    setBusy(true); setMsg("");
    const r = await fetch("/api/together", { method: "POST", headers: { ...(await authHeaders()), "content-type": "application/json" }, body: JSON.stringify({ kind, body: text, country: kind === "prayer" ? "jp" : null }) });
    const j = await r.json(); setBusy(false);
    if (j.id) { setText(""); track("post_create", { kind }); load(); }
    else setMsg(j.error === "blocked" ? "이 글은 올릴 수 없어요. 연락처·링크·비하 표현이 있는지 확인해 주세요." : j.error === "rate" ? "잠시 후 다시 올려 주세요." : "올리지 못했어요. 다시 시도해 주세요.");
  }
  async function pray(p: Post) {
    if (!authed) { location.href = "/login?next=/together"; return; }
    if (p.prayed) return;
    setD((x) => x && { ...x, posts: x.posts.map((q) => q.id === p.id ? { ...q, prayed: true, pray: q.pray + 1 } : q) });
    track("post_pray");
    await fetch("/api/together/pray", { method: "POST", headers: { ...(await authHeaders()), "content-type": "application/json" }, body: JSON.stringify({ id: p.id }) });
  }
  async function remove(p: Post) {
    setD((x) => x && { ...x, posts: x.posts.filter((q) => q.id !== p.id) });
    await fetch("/api/together", { method: "DELETE", headers: { ...(await authHeaders()), "content-type": "application/json" }, body: JSON.stringify({ id: p.id }) });
  }
  async function setVis(v: "public" | "anon" | "private", name?: string) {
    setD((x) => x && x.profile ? { ...x, profile: { ...x.profile, visibility: v, display_name: name ?? x.profile.display_name } } : x);
    await fetch("/api/profile", { method: "PATCH", headers: { ...(await authHeaders()), "content-type": "application/json" }, body: JSON.stringify({ visibility: v, ...(name !== undefined ? { display_name: name } : {}) }) });
  }

  const total = d ? Object.values(d.lights).reduce((a, b) => a + b, 0) : 0;
  const sel = PLACES.find((p) => p.id === pick);
  const prayers = d?.posts.filter((p) => p.kind === "prayer" && (!pick || p.country === pick)) ?? [];

  return (
    <Shell>
      <Head kicker="함께하기" title="같은 마음으로 걷는 사람들" sub={d ? `지금 ${d.users}명이 함께해요 · 빛 ${total}개` : " "} />
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5 items-start">
        <div className="flex flex-col gap-5 min-w-0">
          <section className="glass rounded-[26px] p-4 sm:p-5 flex flex-col gap-3">
            <b className="text-base">지금 켜져 있는 빛</b>
            <div className="relative rounded-[18px] bg-[#141A30] overflow-hidden">
              <svg viewBox="0 0 1000 420" className="w-full h-auto block" role="img" aria-label={`세계 지도: 일본에 빛 ${d?.lights.jp ?? 0}개`}>
                <defs><radialGradient id="gl"><stop offset="0" stopColor="#FFE9B0" /><stop offset=".5" stopColor="#F5D47A" stopOpacity=".7" /><stop offset="1" stopColor="#F5D47A" stopOpacity="0" /></radialGradient>
                  <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#2A3355" /></pattern></defs>
                <rect width="1000" height="420" fill="url(#dots)" />
                {PLACES.filter((p) => p.open && (d?.lights[p.id] ?? 0) > 0).map((p) => (
                  <path key={"arc" + p.id} d={`M${X(SEOUL.lon)},${Y(SEOUL.lat)} Q${(X(SEOUL.lon) + X(p.lon)) / 2},${Math.min(Y(SEOUL.lat), Y(p.lat)) - 40} ${X(p.lon)},${Y(p.lat)}`} fill="none" stroke="#F5D47A" strokeOpacity=".5" strokeWidth="1.5" strokeDasharray="4 5" />))}
                <circle cx={X(SEOUL.lon)} cy={Y(SEOUL.lat)} r="6" fill="#B8BFD6" /><text x={X(SEOUL.lon) - 52} y={Y(SEOUL.lat) - 12} fontSize="19" fill="#B8BFD6">서울</text>
                {PLACES.map((p) => {
                  const n = d?.lights[p.id] ?? 0, on = p.open && n > 0, r = on ? Math.min(26, 10 + n * 2) : 5;
                  return (
                    <g key={p.id} onClick={() => setPick(p.id)} className="cursor-pointer" role="button" aria-label={`${p.name}${p.open ? ` 빛 ${n}개` : " 곧 열려요"}`}>
                      {on && <><circle cx={X(p.lon)} cy={Y(p.lat)} r={r * 1.6} fill="url(#gl)" /><circle cx={X(p.lon)} cy={Y(p.lat)} r={r} fill="none" stroke="#F5D47A" strokeOpacity=".6" className="halo" style={{ transformOrigin: `${X(p.lon)}px ${Y(p.lat)}px` }} /></>}
                      <circle cx={X(p.lon)} cy={Y(p.lat)} r={on ? 6 : 4} fill={on ? "#FFE9B0" : "#3A4466"} stroke={pick === p.id ? "#fff" : "none"} strokeWidth="2" />
                      <text x={X(p.lon) + 14} y={Y(p.lat) + 7} fontSize={on ? 24 : 19} fontWeight={on ? 700 : 400} fill={on ? "#F5D47A" : "#7783A8"}>{p.name}{on ? ` ${n}` : ""}</text>
                    </g>);
                })}
              </svg>
              <span className="absolute left-3 bottom-2 text-xs text-[#B8BFD6]">서울에서 보낸 빛</span>
            </div>
            <span className="text-[13px] text-[#3A425C]">{sel ? (sel.open ? `${sel.name}을 위한 기도 제목 ${prayers.length}개` : `${sel.name}은 곧 열려요. 기도로 먼저 준비해 주세요.`) : "빛을 누르면 그 나라를 위한 기도 제목이 보여요"}</span>
          </section>

          {authed && d?.profile && (
            <section className="glass rounded-[26px] p-5 flex flex-col gap-3">
              <b className="text-base">내 활동 공개 범위</b>
              <div className="grid grid-cols-3 gap-2" role="radiogroup">
                {([["public", "공개", "이름이 보여요"], ["anon", "익명", "빛만 보여요"], ["private", "비공개", "지도에도 안 보여요"]] as const).map(([v, n, s]) => (
                  <button key={v} role="radio" aria-checked={d.profile!.visibility === v} onClick={() => setVis(v)}
                    className={`text-left rounded-[14px] p-3 transition ${d.profile!.visibility === v ? "bg-white shadow outline-2 outline outline-[#5B4BD6]" : "bg-white/60"}`}><b className="text-sm block">{n}</b><span className="text-xs text-[#3A425C]">{s}</span></button>))}
              </div>
              {d.profile.visibility === "public" && <input defaultValue={d.profile.display_name ?? ""} placeholder="보여질 이름 (20자)" maxLength={20} onBlur={(e) => setVis("public", e.target.value)} className="h-11 rounded-[12px] border border-[#D7DCEA] bg-white px-3 text-sm" />}
              <span className="text-xs text-[#5A6378]">선교가 어려운 나라로 보내는 영상이라면 익명을 권해요.</span>
            </section>)}
        </div>

        <section className="glass rounded-[26px] p-5 flex flex-col gap-4 lg:sticky lg:top-24">
          <b className="text-base">함께 기도하고, 노하우 나누기</b>
          {authed === false ? (
            <div className="rounded-[14px] bg-white/80 p-4 flex flex-col gap-2 items-start text-sm"><span>기도 제목을 올리고 함께 기도하려면 로그인해 주세요.</span><Link href="/login?next=/together"><Btn className="h-10 text-sm">로그인하고 계속하기</Btn></Link></div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex gap-1.5" role="tablist">{([["prayer", "기도 제목"], ["tip", "영상 노하우"]] as const).map(([k, n]) => <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className={`h-9 px-3.5 rounded-full text-sm ${kind === k ? "bg-[#11172A] text-white" : "bg-white/70"}`}>{n}</button>)}</div>
              <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} rows={3} placeholder={kind === "prayer" ? "예) 첫 영상을 올렸어요. 이 영상을 볼 한 사람을 위해 함께 기도해 주세요." : "예) 첫 3초에 질문을 던지니 끝까지 보는 사람이 늘었어요."} className="rounded-[14px] border border-[#D7DCEA] bg-white p-3 text-[15px] resize-none" />
              <div className="flex items-center justify-between gap-2"><span className="text-xs text-[#5A6378]">{text.length}/300 · {d?.profile?.visibility === "public" && d.profile.display_name ? `${d.profile.display_name}(으)로 올려요` : "익명으로 올려요"}</span><Btn className="h-10 text-sm" disabled={text.trim().length < 2 || busy} onClick={post}>{busy ? "확인 중…" : "올리기"}</Btn></div>
              {msg && <p role="alert" className="m-0 text-sm text-[#B4232C]">{msg}</p>}
            </div>)}
          <div className="flex flex-col gap-2.5" aria-live="polite">
            {!d && [0, 1, 2].map((i) => <div key={i} className="h-20 rounded-[16px] shimmer" />)}
            {d && d.posts.length === 0 && <div className="rounded-[16px] bg-white/70 p-4 text-sm text-[#3A425C] flex gap-3 items-center"><Orb size={18} />아직 올라온 글이 없어요. 첫 기도 제목을 나눠 주세요.</div>}
            {d?.posts.map((p) => (
              <article key={p.id} className="bg-white/85 rounded-[16px] p-3.5 flex gap-3 fade-up">
                <Orb size={20} className="mt-0.5" />
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#5A6378]"><b className="text-[13px] text-[#11172A]">{p.who}</b><span>{p.kind === "tip" ? "노하우" : p.country === "jp" ? "일본을 위해" : "기도 제목"}</span><span>· {ago(p.at)}</span>
                    {p.mine && <button onClick={() => remove(p)} className="ml-auto underline">지우기</button>}</div>
                  <p className="m-0 text-[15px] leading-relaxed whitespace-pre-wrap break-words">{p.body}</p>
                  {p.kind === "prayer" && <button onClick={() => pray(p)} disabled={p.prayed} className={`self-start h-8 px-3 rounded-full text-[13px] font-bold transition ${p.prayed ? "bg-[#EDEAFB] text-[#5B4BD6]" : "bg-[#11172A] text-white hover:bg-[#232B45]"}`}>{p.prayed ? `함께 기도했어요 · ${p.pray}` : `함께 기도하기${p.pray ? ` · ${p.pray}` : ""}`}</button>}
                </div>
              </article>))}
          </div>
        </section>
      </div>
    </Shell>
  );
}
