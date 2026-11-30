"use client";
import Blobs from "@/components/Blobs";

export const STEPS = ["대화", "유형", "대본·기도", "만들기", "전하기 준비", "올리기"];

export function Stepper({ cur }: { cur: number }) {
  return (
    <ol aria-label="진행 단계" className="flex gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
      {STEPS.map((n, i) => {
        const done = i < cur, on = i === cur;
        return (
          <li key={n} aria-current={on ? "step" : undefined}
            className={`flex items-center gap-2 shrink-0 h-9 pl-1.5 pr-3 rounded-full text-[13px] transition-all duration-500 ${on ? "bg-[#11172A] text-white shadow-lg" : done ? "bg-white/80 text-[#11172A]" : "bg-white/40 text-[#5A6378]"}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${on ? "bg-white text-[#11172A]" : done ? "bg-[#2F7A4F] text-white" : "bg-[#D7DCEA] text-[#5A6378]"}`}>{done ? "✓" : i + 1}</span>
            <span className={on ? "font-bold" : ""}>{n}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Orb({ size = 26, className = "" }: { size?: number; className?: string }) {
  return <span aria-hidden className={`orb shrink-0 ${className}`} style={{ width: size, height: size, boxShadow: `0 0 ${size * .7}px ${size / 4}px rgba(242,181,68,.4)` }} />;
}

export function Shell({ step, children }: { step?: number; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden -mt-[72px] pt-[72px] min-h-screen">
      <Blobs />
      <main className="relative max-w-[1200px] mx-auto px-4 sm:px-8 pt-6 pb-16 flex flex-col gap-5">
        {step !== undefined && <Stepper cur={step} />}
        {children}
      </main>
    </div>
  );
}

export function Head({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <div className="flex justify-between items-end gap-4 flex-wrap fade-up">
      <div className="flex flex-col gap-1.5">{kicker && <span className="text-[13px] font-bold text-[#5B4BD6]">{kicker}</span>}
        <h1 className="m-0 font-serif-kr font-bold text-[26px] sm:text-[30px] leading-tight">{title}</h1></div>
      {sub && <span className="text-sm text-[#3A425C]">{sub}</span>}
    </div>
  );
}

export function Btn({ children, primary = true, className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return <button {...p} className={`h-12 px-5 rounded-[14px] font-bold text-[15px] transition-all duration-200 active:scale-[.97] disabled:opacity-40 disabled:pointer-events-none ${primary ? "bg-[#11172A] text-white hover:bg-[#232B45] hover:shadow-lg" : "bg-white/80 text-[#11172A] border border-[#D7DCEA] hover:bg-white"} ${className}`}>{children}</button>;
}

export function Dots() {
  return <span className="inline-flex gap-1.5 items-center" aria-label="생각하는 중">{[0, .2, .4].map((d) => <span key={d} className="w-[7px] h-[7px] rounded-full bg-[#5B4BD6] typing" style={{ animationDelay: `${d}s` }} />)}</span>;
}
