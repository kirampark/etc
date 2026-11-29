import type { VideoFormat } from "@/engine/types";

// 토니가 トニバイ에서 실제로 검증한 형식들을 공식 형식으로 시작
export const etcFormats: VideoFormat[] = [
  {
    id: "etc-hidden-meaning", packId: "etc", authorId: null, visibility: "official",
    name: { ko: "알고 보니 성경 말", ja: "じつは聖書のことば", en: "Secretly from the Bible" },
    summary: { ko: "일상 단어가 성경에서 왔다는 반전 (예: 달란트, 좁은 문)", ja: "日常のことばが聖書由来", en: "Everyday words from the Bible" },
    durationSec: [45, 75],
    scriptSkeleton: ["훅: 이 말, 사실 성경에서 왔어요", "원래 뜻과 구절", "오늘 나에게 주는 의미", "마무리 행동 유도"],
    shootingTips: ["정면, 상반신", "손은 화면 밖", "조용한 곳"],
    editRules: { speed: 1.08, cropHideHands: true, hookBar: true, referenceCaption: true, bgm: "calm" },
    endingCta: { ko: "성경이 한 번쯤 궁금해지지 않나요? 손해 볼 건 없어요. 구독하고 다음 이야기도 들어봐요.", ja: "聖書、ちょっと気になりませんか?損はないですよ。登録して次の話も聞いてみて。", en: "Curious? Nothing to lose. Subscribe for the next story." },
  },
  {
    id: "etc-one-verse", packId: "etc", authorId: null, visibility: "official",
    name: { ko: "오늘의 한 구절", ja: "きょうの一節", en: "One verse today" },
    summary: { ko: "말씀 한 구절 + 내 삶의 한 장면", ja: "聖句ひとつと日常", en: "A verse and a moment" },
    durationSec: [30, 60],
    scriptSkeleton: ["구절 낭독", "내가 이 구절을 붙잡은 순간", "보는 사람에게 한마디"],
    shootingTips: ["정면", "천천히 말하기"],
    editRules: { speed: 1.05, cropHideHands: true, hookBar: false, referenceCaption: true, bgm: "calm" },
    endingCta: { ko: "이 구절이 필요한 사람에게 공유해 주세요.", ja: "必要な人にシェアしてください。", en: "Share with someone who needs this." },
  },
  {
    id: "etc-testimony", packId: "etc", authorId: null, visibility: "official",
    name: { ko: "짧은 간증", ja: "みじかい証し", en: "Short testimony" },
    summary: { ko: "힘들 때 만난 하나님 이야기 1분", ja: "1分の証し", en: "A one-minute testimony" },
    durationSec: [45, 90],
    scriptSkeleton: ["그때 나는", "그 순간 일어난 일", "지금의 나", "당신에게도"],
    shootingTips: ["편한 자리", "대본은 외우지 말고 말하듯"],
    editRules: { speed: 1.05, cropHideHands: true, hookBar: true, referenceCaption: false, bgm: "calm" },
    endingCta: { ko: "당신의 이야기도 댓글로 들려주세요.", ja: "あなたの話もコメントで。", en: "Tell me your story in the comments." },
  },
  {
    id: "etc-reaction", packId: "etc", authorId: null, visibility: "official",
    name: { ko: "리액션·번역 전달", ja: "リアクション・翻訳", en: "Reaction / translation" },
    summary: { ko: "다른 언어의 좋은 신앙 영상을 그대로 번역해 전달", ja: "海外の信仰動画を忠実に翻訳", en: "Faithfully translate a source video" },
    durationSec: [60, 150],
    scriptSkeleton: ["원본 소개", "원본 내용 충실 번역", "내 한마디"],
    shootingTips: ["원본 출처 명시", "원본 내용을 바꾸지 않기"],
    editRules: { speed: 1.08, cropHideHands: true, hookBar: true, referenceCaption: true, bgm: "none" },
    endingCta: { ko: "구독하고 다음 영상도 같이 봐요.", ja: "登録して次も一緒に見よう。", en: "Subscribe and watch the next one with me." },
  },
];
