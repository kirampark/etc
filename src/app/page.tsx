import Link from "next/link";
import Blobs from "@/components/Blobs";
import HeroInput from "./HeroInput";
import Lights, { Pill } from "./Lights";
import { currentPack } from "@/lib/pack";

const TYPES = [
  ["간증", "내게 일어난 일을 1분으로", "얼굴 없이도 가능", "#E4D9FF"],
  ["말씀 낭독", "좋아하는 구절을 읽고 한 줄 묵상", "가장 쉬움", "#C8F1E4"],
  ["함께 기도해요", "보는 사람을 위해 짧게 기도", "따뜻한 반응", "#FFE3B8"],
  ["말씀의 유래", "“탤런트”가 성경에서 왔다고?", "토니 채널 인기", "#B9C8FF"],
  ["좋아한 영상 소개", "감동받은 신앙 영상을 자막과 함께 소개", "촬영 부담 적음", "#C8F1E4"],
  ["찬양", "한 소절과 그 고백의 의미", "얼굴 없이도 가능", "#E4D9FF"],
  ["질문에 답하기", "“신은 정말 있을까?” 같은 질문에 한 가지 답", "대화 유도", "#FFE3B8"],
];
const eyebrow = "text-[13px] font-bold tracking-[.08em] text-[#5B4BD6]";

export default function Home() {
  const { pack } = currentPack();
  return (
    <div className="relative overflow-hidden -mt-[72px] pt-[72px]">
      <Blobs />
      <section id="top" className="relative max-w-[1000px] mx-auto px-6 sm:px-8 pt-12 pb-16 flex flex-col items-center text-center gap-6">
        <div className="glass rv rounded-full px-4 py-2 text-sm text-[#3A425C] flex gap-2.5 items-center" style={{ animationDelay: ".2s" }}>
          <span className="w-2 h-2 rounded-full bg-[#F2B544] shadow-[0_0_10px_3px_rgba(242,181,68,.6)]" /><Pill />
        </div>
        <h1 className="rv m-0 font-serif-kr font-bold leading-[1.15] tracking-[-.03em] text-[clamp(40px,6vw,76px)]" style={{ animationDelay: ".5s" }}>
          나의 믿음이,<br /><span className="text-[#5B4BD6]">다른 나라의 언어로.</span></h1>
        <p className="rv m-0 text-[19px] leading-[1.65] text-[#3A425C] max-w-[600px]" style={{ animationDelay: ".8s" }}>신학 공부도, 외국어도 몰라도 괜찮아요. 전하고 싶은 마음만 있다면 누구나 디지털 선교사가 될 수 있어요.</p>
        <HeroInput />
        <figure className="rv mt-1.5 flex flex-col gap-1.5 items-center" style={{ animationDelay: "1.4s" }}>
          <blockquote className="m-0 font-serif-kr text-[19px] leading-[1.6] text-[#3A425C]">“…각각 자기의 방언으로 제자들의 말하는 것을 듣고…”</blockquote>
          <figcaption className="text-xs font-bold tracking-[.08em] text-[#5B4BD6]">사도행전 2:6 · 오순절</figcaption>
        </figure>
      </section>

      <section id="story" className="relative max-w-[1200px] mx-auto px-6 sm:px-8 pt-10 pb-20 scroll-mt-24">
        <div className="glass rounded-[32px] p-7 sm:p-11 flex flex-wrap gap-11 items-start">
          <div className="flex-[0_1_300px] min-w-0 flex flex-col gap-3.5">
            <div role="img" aria-label="Tony" className="w-full aspect-[4/5] rounded-3xl bg-gradient-to-br from-[#DCE2F2] to-[#E4D9FF] flex items-end p-4 font-gloock text-5xl text-[#5B4BD6]/40">T</div>
            <div className="flex flex-col gap-0.5"><b className="text-[17px]">박기람 (Tony)</b><span className="text-sm text-[#4A5268]">만든 사람 · 일본어 쇼츠 채널 「トニバイ」 운영</span></div>
          </div>
          <div className="flex-[1_1_520px] min-w-0 flex flex-col gap-4.5">
            <span className={eyebrow}>제가 이걸 만든 이유</span>
            <h2 className="m-0 font-serif-kr font-bold text-[28px] sm:text-[36px] leading-[1.3]">일본에서 일하다 알게 됐어요.<br />그리스도인이 1%도 안 된다는 걸요.</h2>
            <div className="flex flex-col gap-3.5 text-[17px] leading-[1.8] text-[#2E3550]">
              <p className="m-0">저는 영어로 된 신앙 영상을 보며 믿음이 많이 자랐어요. 그런데 한국어만 해도 영어보다 신앙 콘텐츠가 훨씬 적은데, 일본어는 얼마나 없을까 싶었어요.</p>
              <p className="m-0">그래서 일본어를 잘 못하지만 AI의 도움을 받아 채널을 만들고 직접 영상을 올려봤어요. 쉽진 않았지만 가능했고, 생각보다 많은 분들이 봐주셨어요.</p>
              <p className="m-0">채널을 키우는 게 목표는 아니었어요. 단 한 명이라도 예수님 이야기를 듣고, 잠시라도 예수님께 기도해 보게 된다면 충분했어요.</p>
              <p className="m-0">저는 말을 잘하는 사람도, 이야기를 재밌게 짜는 사람도 아니에요. 그래도 해냈다면, 믿음이 있는 누구라도 할 수 있어요.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 max-w-[360px]">
              <div className="rounded-[18px] bg-white/75 p-4"><div className="font-gloock text-[32px]">2주</div><div className="text-[13px] text-[#4A5268]">시작한 지</div></div>
              <div className="rounded-[18px] bg-white/75 p-4"><div className="font-gloock text-[32px]">9편</div><div className="text-[13px] text-[#4A5268]">올린 일본어 쇼츠</div></div>
            </div>
            <div className="rounded-[20px] bg-[#11172A] text-white px-6 py-[22px] flex flex-col gap-1.5">
              <span className="text-[13px] text-[#C7CCDD]">제 바람은 이거예요</span>
              <p className="m-0 font-serif-kr text-[20px] leading-[1.6]">만약 오늘 유튜브에 올라오는 영상 중 5%만이라도 예수님 이야기라면, 지금보다 훨씬 많은 사람이 예수님을 알고 기도하게 되지 않을까요?</p>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="relative max-w-[1200px] mx-auto px-6 sm:px-8 pt-8 pb-20 flex flex-col gap-7 scroll-mt-24">
        <div className="flex flex-col gap-2.5 max-w-[700px]"><span className={eyebrow}>이렇게 해요</span><h2 className="m-0 font-serif-kr font-bold text-[32px] sm:text-[40px] leading-[1.3]">대화 한 번으로 시작해서,<br />첫 영상을 올리기까지.</h2></div>
        <ol className="list-none m-0 p-0 grid grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] gap-3.5">
          <li className="glass rounded-3xl p-6 flex flex-col gap-3"><span className="text-[13px] font-bold text-[#5B4BD6]">1 · 이야기하기</span><div className="flex flex-col gap-1.5"><span className="self-end bg-[#11172A] text-white rounded-[14px_14px_4px_14px] px-3 py-2 text-[13px]">힘들 때 예수님 만난 이야기요</span><span className="self-start bg-white rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px]">좋아요. 그때 가장 기억나는 순간은요?</span></div><p className="m-0 text-[15px] leading-[1.6] text-[#3A425C]">AI와 편하게 이야기하면 영상 유형과 대본 초안을 추천해줘요.</p></li>
          <li className="glass rounded-3xl p-6 flex flex-col gap-3"><span className="text-[13px] font-bold text-[#5B4BD6]">2 · 기도하고 만들기</span><div className="flex gap-2 items-center"><span className="w-11 h-11 rounded-full border-4 border-[#5B4BD6] flex items-center justify-center text-xs font-bold">1:00</span><span className="text-[13px] text-[#3A425C]">촬영 전 1분 기도</span></div><p className="m-0 text-[15px] leading-[1.6] text-[#3A425C]">직접 찍어 올리면 더듬어도 AI가 다듬어줘요. 아바타·AI 애니메이션은 곧 열려요.</p></li>
          <li className="glass rounded-3xl p-6 flex flex-col gap-3"><span className="text-[13px] font-bold text-[#5B4BD6]">3 · 그 나라 언어로</span><div className="flex gap-1.5 flex-wrap items-center"><span className="px-2.5 py-1 rounded-full bg-white text-xs">한국어</span><span className="text-xs text-[#5A6378]">→</span><span className="px-2.5 py-1 rounded-full bg-[#5B4BD6] text-white text-xs">日本語</span><span className="px-2.5 py-1 rounded-full bg-white text-xs">✓ 말씀 검수</span></div><p className="m-0 text-[15px] leading-[1.6] text-[#3A425C]">기도하는 나라를 고르면 자막·내 목소리 더빙을 붙이고, 성경에 비추어 확인해요.</p></li>
          <li className="glass rounded-3xl p-6 flex flex-col gap-3"><span className="text-[13px] font-bold text-[#5B4BD6]">4 · 올리고 빛나기</span><div className="flex gap-2.5 items-center"><span className="orb w-[22px] h-[22px] shadow-[0_0_16px_5px_rgba(242,181,68,.45)]" /><span className="text-[13px] text-[#3A425C]">도쿄에 내 빛이 켜졌어요</span></div><p className="m-0 text-[15px] leading-[1.6] text-[#3A425C]">유튜브 계정 만들기부터 안내해요. AI가 대신 올리거나, 직접 올리거나 골라요.</p></li>
        </ol>
      </section>

      <section id="types" className="relative max-w-[1200px] mx-auto px-6 sm:px-8 pt-5 pb-20 flex flex-col gap-6 scroll-mt-24">
        <div className="flex justify-between items-end gap-5 flex-wrap"><div className="flex flex-col gap-2.5"><span className={eyebrow}>이미 검증된 쇼츠 유형</span><h2 className="m-0 font-serif-kr font-bold text-[28px] sm:text-[36px]">무엇을 말할지 몰라도 괜찮아요</h2></div><span className="text-sm text-[#4A5268]">고르기만 하면 대본 틀과 예시가 준비돼 있어요</span></div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-3">
          {TYPES.map(([n, d, t, bg]) => <div key={n} className="glass rounded-[22px] p-5 flex flex-col gap-2"><div className="flex justify-between items-center gap-2"><b className="text-[17px]">{n}</b><span className="text-xs px-2.5 py-1 rounded-full" style={{ background: bg }}>{t}</span></div><span className="text-sm leading-[1.6] text-[#3A425C]">{d}</span></div>)}
        </div>
      </section>

      <section id="together" className="relative max-w-[1200px] mx-auto px-6 sm:px-8 pt-5 pb-20 scroll-mt-24">
        <div className="glass rounded-[32px] p-7 sm:p-9 flex flex-col gap-5.5">
          <Lights />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3">
            <div className="rounded-[18px] bg-white/75 p-4 flex flex-col gap-1"><b>공개</b><span className="text-sm text-[#3A425C]">이름과 영상을 함께 보여주고 노하우를 나눠요</span></div>
            <div className="rounded-[18px] bg-white/75 p-4 flex flex-col gap-1"><b>익명</b><span className="text-sm text-[#3A425C]">빛만 보여요. 선교가 어려운 나라라면 권해요</span></div>
            <div className="rounded-[18px] bg-white/75 p-4 flex flex-col gap-1"><b>비공개</b><span className="text-sm text-[#3A425C]">나만 보는 기록으로 조용히 이어가요</span></div>
          </div>
        </div>
      </section>

      <section className="relative max-w-[1200px] mx-auto px-6 sm:px-8 pt-2.5 pb-20 grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-3.5">
        <div className="glass rounded-[26px] p-7 flex flex-col gap-2"><span className="text-[13px] font-bold text-[#5B4BD6]">무료로 시작</span><b className="font-serif-kr text-[26px]">첫 {pack.freeVideos}편은 무료예요</b><span className="text-[15px] leading-[1.6] text-[#3A425C]">그다음부터는 구독으로 마음껏 만들 수 있어요.</span></div>
        <div className="rounded-[26px] p-7 flex flex-col gap-2 bg-[#11172A] text-white"><span className="text-[13px] font-bold text-[#F2C46A]">온라인의 빛, 오프라인의 손길</span><b className="font-serif-kr text-[26px]">수익 일부는 선교사님께</b><span className="text-[15px] leading-[1.6] text-[#C7CCDD]">영상을 보고 마음이 움직인 사람이 그 나라에서 실제 믿음의 동역자를 만날 수 있도록 현장 선교사님들을 후원해요.</span></div>
      </section>

      <section className="relative max-w-[900px] mx-auto px-6 sm:px-8 pt-8 pb-28 text-center flex flex-col items-center gap-4.5">
        <p className="m-0 font-serif-kr font-bold text-[26px] sm:text-[32px] leading-[1.5]">“…땅 끝까지 이르러 내 증인이 되리라”</p>
        <span className={eyebrow}>사도행전 1:8</span>
        <Link href="/start" className="mt-1.5 h-14 px-[30px] rounded-2xl bg-[#11172A] !text-white flex items-center font-bold text-[17px]">전하고 싶은 메시지 적어보기</Link>
      </section>
      <footer className="relative border-t border-[#DDE2EE]"><div className="max-w-[1200px] mx-auto px-6 sm:px-8 py-6 flex flex-wrap gap-4 justify-between text-sm text-[#566079]"><span>말씀 중심. 사도신경과 성경의 권위를 믿습니다.</span><span>성경 인용: 개역한글</span></div></footer>
    </div>
  );
}
