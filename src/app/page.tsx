import Link from "next/link";
import { currentPack } from "@/lib/pack";

export default function Home() {
  const { pack, formats } = currentPack();
  return (
    <main className="min-h-screen bg-[#F3F5FA] text-[#11172A] relative overflow-hidden">
      <span aria-hidden className="absolute -left-40 -top-48 w-[760px] h-[560px] rounded-full bg-[#B9C8FF] blur-[90px] opacity-75" />
      <span aria-hidden className="absolute -right-40 -top-20 w-[700px] h-[560px] rounded-full bg-[#C8F1E4] blur-[90px] opacity-80" />
      <div className="relative max-w-3xl mx-auto px-6 py-20 flex flex-col gap-8">
        <p className="text-sm font-bold text-[#5B4BD6]">누구나 온라인 선교사가 될 수 있어요</p>
        <h1 className="text-4xl sm:text-5xl font-bold leading-tight font-serif">{pack.brand.tagline.ko}</h1>
        <p className="text-lg text-[#3A425C]">내 나라 말로 찍으면, AI가 다른 나라 말로 바꿔 그 나라 사람들에게 전해요.</p>
        <form action="/start" className="rounded-3xl bg-white/60 backdrop-blur-xl border border-white p-5 flex flex-col gap-3 shadow-lg">
          <label className="font-bold" htmlFor="m">{pack.coach.openingQuestion.ko}</label>
          <input id="m" name="m" placeholder="예: 힘들 때 붙잡았던 말씀" className="h-12 rounded-xl border border-[#D7DCEA] px-4 bg-white" />
          <button className="h-12 rounded-xl bg-[#11172A] text-white font-bold">무료로 시작하기</button>
        </form>
        <ul className="grid sm:grid-cols-2 gap-3">
          {formats.map((f) => (
            <li key={f.id} className="rounded-2xl bg-white/70 p-4"><b>{f.name.ko}</b><p className="text-sm text-[#3A425C]">{f.summary.ko}</p></li>
          ))}
        </ul>
        <Link href="/start" className="text-sm underline text-[#3A425C]">바로 대화 시작하기</Link>
      </div>
    </main>
  );
}
