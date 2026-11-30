import Link from "next/link";
import { Shell, Orb } from "@/components/Flow";
export default function NotFound() {
  return (
    <Shell>
      <section className="glass rounded-[26px] p-8 sm:p-12 max-w-[560px] w-full mx-auto flex flex-col gap-3 items-center text-center">
        <Orb size={36} /><b className="font-serif-kr text-[26px]">길을 잃었어요</b>
        <span className="text-[15px] text-[#3A425C]">찾는 화면이 없어요. 주소를 다시 확인해 주세요.</span>
        <div className="flex gap-3 mt-2"><Link href="/" className="underline underline-offset-4">처음으로</Link><Link href="/me" className="underline underline-offset-4">내 영상</Link></div>
      </section>
    </Shell>
  );
}
