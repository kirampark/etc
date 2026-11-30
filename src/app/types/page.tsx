"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Shell, Head, Btn } from "@/components/Flow";
import { currentPack } from "@/lib/pack";
import { getFlow, setFlow } from "@/lib/flow";
import { track } from "@/lib/track";

const SOON = [["함께 기도해요", "보는 사람을 위한 짧은 기도"], ["찬양", "한 소절과 그 고백의 의미"], ["AI 애니메이션 말씀 이야기", "성경 장면을 짧은 애니메이션으로"]];
const TINT = ["#E4D9FF", "#C8F1E4", "#FFE3B8", "#B9C8FF"];

export default function Types() {
  const { formats } = currentPack();
  const router = useRouter();
  const [sel, setSel] = useState<string>(formats[0].id);
  useEffect(() => { track("types_view"); const f = getFlow(); if (f.formatId || f.rec?.formatId) setSel((f.formatId || f.rec?.formatId)!); }, []);
  return (
    <Shell step={1}>
      <Head kicker="2단계" title="어떤 영상으로 만들까요?" sub="유튜브에서 반응이 검증된 유형들이에요" />
      <div role="radiogroup" aria-label="영상 유형" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {formats.map((f, i) => {
          const on = sel === f.id;
          return (
            <button key={f.id} role="radio" aria-checked={on} onClick={() => setSel(f.id)}
              className={`glass text-left rounded-[22px] p-3.5 flex flex-col gap-2.5 transition-all duration-300 fade-up hover:-translate-y-1 ${on ? "outline-[3px] outline outline-[#5B4BD6] shadow-xl" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
              <div aria-hidden className="aspect-[9/11] rounded-[14px] flex flex-col justify-end p-3 gap-1" style={{ background: `linear-gradient(160deg,#DCE2F2,${TINT[i % 4]})` }}>
                <span className="text-[11px] bg-black/40 text-white rounded-md px-2 py-1 self-start">{f.durationSec[0]}~{f.durationSec[1]}초</span>
                <span className="font-serif-kr text-[15px] text-[#11172A]/70 leading-snug">{f.scriptSkeleton[0]}</span>
              </div>
              <b className="text-base">{f.name.ko}</b>
              <span className="text-[13px] text-[#3A425C] leading-snug">{f.summary.ko}</span>
            </button>
          );
        })}
        {SOON.map(([n, d]) => (
          <div key={n} aria-disabled className="rounded-[22px] p-3.5 flex flex-col gap-2.5 bg-white/30 border border-dashed border-[#C9CEDC] text-[#5A6378]">
            <div className="aspect-[9/11] rounded-[14px] bg-white/40 flex items-center justify-center text-sm">곧 열려요</div>
            <b className="text-base">{n}</b><span className="text-[13px] leading-snug">{d}</span>
          </div>
        ))}
      </div>
      <div className="sticky bottom-4 flex justify-end">
        <Btn onClick={() => { track("type_pick", { format: sel }); setFlow({ formatId: sel, script: undefined }); router.push("/make"); }} className="shadow-xl">이 유형으로 대본 만들기 →</Btn>
      </div>
    </Shell>
  );
}
