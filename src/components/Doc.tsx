import { Shell } from "@/components/Flow";
export default function Doc({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <Shell>
      <article className="glass rounded-[26px] p-6 sm:p-10 max-w-[820px] w-full mx-auto flex flex-col gap-4 text-[15px] leading-[1.85] text-[#2E3550] [&_h2]:text-[#11172A] [&_h2]:font-bold [&_h2]:text-lg [&_h2]:mt-4 [&_h2]:mb-0 [&_p]:m-0 [&_ul]:m-0 [&_ul]:pl-5">
        <h1 className="m-0 font-serif-kr font-bold text-[28px] text-[#11172A]">{title}</h1>
        <span className="text-xs text-[#5A6378]">시행일 {updated}</span>
        {children}
      </article>
    </Shell>
  );
}
