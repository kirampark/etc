import Link from "next/link";
export default function Footer() {
  return (
    <footer className="relative border-t border-[#DDE2EE] bg-white/40">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-8 py-6 flex flex-col sm:flex-row gap-3 sm:gap-6 justify-between text-sm text-[#566079]">
        <span>말씀 중심. 사도신경과 성경의 권위를 믿습니다. · 성경 인용: 개역한글</span>
        <nav aria-label="하단" className="flex gap-4 flex-wrap">
          <Link href="/together">함께하기</Link><Link href="/plan">요금</Link><Link href="/terms">이용약관</Link><Link href="/privacy">개인정보 처리방침</Link><Link href="/contact">문의</Link>
        </nav>
      </div>
    </footer>
  );
}
