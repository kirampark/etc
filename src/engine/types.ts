// 공통 엔진 타입 — 서비스(ETC, 일반판 등)와 무관하게 쓰인다.
export type Locale = "ko" | "ja" | "en";

/** 영상 형식(템플릿). 코드가 아니라 데이터로 저장 → 사용자가 직접 만들고 공유 가능 */
export interface VideoFormat {
  id: string;
  packId: string;            // 어느 서비스 소속인지 (etc, general …)
  authorId: string | null;   // null = 공식 형식
  visibility: "official" | "public" | "private";
  name: Record<Locale, string>;
  summary: Record<Locale, string>;
  durationSec: [number, number];      // 권장 길이 범위
  scriptSkeleton: string[];           // 대본 뼈대 (훅 → 본문 → 마무리 …)
  shootingTips: string[];             // 촬영 안내
  editRules: {
    speed: number;                    // 예: 1.08
    cropHideHands: boolean;           // 손 가리는 확대
    hookBar: boolean;                 // 상단 제목 띠
    referenceCaption: boolean;        // 성경 구절 등 출처 표시
    bgm: "calm" | "upbeat" | "none";
  };
  endingCta: Record<Locale, string>;  // 마지막 행동 유도
  stats?: { uses: number; avgViews: number; avgCompletion: number };
}

/** 서비스별 세팅 묶음 — 새 서비스 = 이 파일 하나 추가 */
export interface Pack {
  id: string;
  brand: { name: string; tagline: Record<Locale, string>; theme: "aurora" | string };
  coach: {
    systemPrompt: string;    // AI 코치 성격
    openingQuestion: Record<Locale, string>;
  };
  guardrails: {
    reviewPrompt: string;    // 최종 검수 (ETC: 말씀 인용·이단 표현)
  };
  features: { prayerCountdown: boolean; lightMap: boolean; missionaryShare: boolean };
  defaultFormatIds: string[];
  freeVideos: number;        // 무료 편수 (Tony 결정 대기)
}
