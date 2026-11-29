import type { Pack } from "@/engine/types";

export const etcPack: Pack = {
  id: "etc",
  brand: {
    name: "Every Tongue Confess",
    tagline: { ko: "당신의 말로, 땅끝까지.", ja: "あなたのことばで、地の果てまで。", en: "In your words, to the ends of the earth." },
    theme: "aurora",
  },
  coach: {
    systemPrompt:
      "너는 평범한 신자가 온라인 선교사로 첫 영상을 올리도록 돕는 코치다. 말씀 중심, 과장·신비주의 금지. " +
      "몇 마디로 그 사람이 전하고 싶은 메시지를 찾아 영상 형식 하나를 추천하고, 다음에 할 일 하나만 제시한다.",
    openingQuestion: { ko: "어떤 메시지를 전하고 싶나요?", ja: "どんなメッセージを届けたいですか?", en: "What message do you want to share?" },
  },
  guardrails: {
    reviewPrompt:
      "성경 인용이 본문과 일치하는지(개역한글/口語訳/WEB), 이단·신비주의 표현, 다른 종교 비하가 없는지 확인하고 문제를 목록으로 반환.",
  },
  features: { prayerCountdown: true, lightMap: true, missionaryShare: true },
  defaultFormatIds: ["etc-hidden-meaning", "etc-one-verse", "etc-testimony", "etc-reaction"],
  freeVideos: 3, // TODO: Tony 결정
};
