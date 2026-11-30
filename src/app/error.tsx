"use client";
import Link from "next/link";
import { Shell, Orb, Btn } from "@/components/Flow";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Shell>
      <section role="alert" className="glass rounded-[26px] p-8 sm:p-12 max-w-[560px] w-full mx-auto flex flex-col gap-3 items-center text-center">
        <Orb size={36} /><b className="font-serif-kr text-[26px]">잠깐 문제가 생겼어요</b>
        <span className="text-[15px] text-[#3A425C]">다시 시도해 주세요. 계속되면 <Link href="/contact" className="underline">알려 주세요</Link>.</span>
        <Btn onClick={reset} className="mt-2">다시 시도</Btn>
      </section>
    </Shell>
  );
}
