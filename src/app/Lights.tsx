"use client";
import { useEffect, useState } from "react";
const CITIES = [[37.6,127],[35.7,139.7],[31.2,121.5],[14.6,121],[1.35,103.8],[-6.2,106.8],[13.7,100.5],[21,105.8],[28.6,77.2],[19.1,72.9],[23.8,90.4],[35.7,51.4],[41,29],[30,31.2],[-1.3,36.8],[9,38.7],[55.8,37.6],[47.9,106.9],[-33.9,151.2],[6.5,3.4],[-26.2,28],[52.5,13.4],[48.9,2.3],[40.4,-3.7],[19.4,-99.1],[-23.5,-46.6],[4.7,-74.1],[40.7,-74],[34,-118.2],[-34.6,-58.4]];
const TH = 50;
export function useUsers() {
  const [n, setN] = useState(1);
  useEffect(() => { fetch("/api/stats").then((r) => r.json()).then((j) => setN(j.users || 1)).catch(() => {}); }, []);
  return n;
}
export function Pill() {
  const n = useUsers();
  return <>{n === 1 ? "지금 빛 1개 · 첫 번째 빛, 서울" : `지금 빛 ${n.toLocaleString()}개가 함께하고 있어요`}</>;
}
export default function Lights() {
  const n = useUsers(); const spread = n >= TH;
  const dots = Array.from({ length: Math.min(n, 400) }, (_, i) => {
    let x, y, s;
    if (!spread) { const a = i * 2.39996, r = 1.6 * Math.sqrt(i); x = 50 + r * Math.cos(a) * .5; y = 50 + r * Math.sin(a) * 1.2; s = i === 0 ? 28 : 15; }
    else { const c = CITIES[i % CITIES.length], j = Math.floor(i / CITIES.length); x = (c[1] + 180 + (j ? Math.cos(i * 3.1) * 3 : 0)) / 360 * 100; y = (83 - c[0] + (j ? Math.sin(i * 5.3) * 2.5 : 0)) / 141 * 100; s = i === 0 ? 20 : 12; }
    return { x, y, s, d: (i * .37) % 4 };
  });
  return (
    <>
      <div className="flex justify-between items-end gap-5 flex-wrap">
        <div className="flex flex-col gap-2"><span className="text-[13px] font-bold tracking-[.08em] text-[#5B4BD6]">함께하는 형제자매</span>
          <h2 className="m-0 font-serif-kr font-bold text-[28px] sm:text-[36px]">{n === 1 ? "아직은 빛 하나. 두 번째가 되어 주세요." : `빛 ${n.toLocaleString()}개가 함께하고 있어요`}</h2></div>
        <p className="m-0 text-[15px] text-[#3A425C] max-w-[420px]">{spread ? "빛 하나는 기도하는 나라에 말을 건네는 성도 한 사람이에요." : `빛이 ${TH}개 모이면, 각자 기도하는 나라를 향해 지도 위로 흩어져요.`}</p>
      </div>
      <div className="relative w-full aspect-[5/2] rounded-[22px] bg-white/50">
        {dots.map((d, i) => <div key={i} style={{ position: "absolute", left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s, margin: `-${d.s / 2}px 0 0 -${d.s / 2}px` }}>
          <span className="orb w-full h-full" style={{ boxShadow: `0 0 ${d.s}px ${d.s / 3}px rgba(242,181,68,.45)`, animationDelay: `-${d.d.toFixed(2)}s` }} /></div>)}
      </div>
    </>
  );
}
