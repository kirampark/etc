# ETC 구조

- 공통 엔진: `src/engine/` — 코치 대화, 형식 실행, 편집 파이프라인, 유튜브, 결제
- 서비스별 세팅 묶음: `src/packs/<id>.ts` — 브랜드, 코치 성격, 검수 규칙, 기능 켜기/끄기
- 영상 형식은 DB `formats` 테이블의 데이터 (공식/공개/비공개). 사용자가 직접 만들 수 있게.
- 편집 파이프라인 (`jobs`): transcribe(Scribe) → cut(LLM이 자를 곳 판단) → translate → dub(ElevenLabs 목소리 복제) → render(ffmpeg) → review(Sonnet 말씀 검수) → upload(YouTube API)
- 무거운 렌더링은 Vercel 함수가 아닌 별도 워커에서 실행 (ffmpeg).
- 새 서비스 = `src/packs/`에 파일 하나 + 형식 데이터.

## 워커 실행
ffmpeg가 있는 컴퓨터에서: `SUPABASE_SERVICE_ROLE_KEY=… ANTHROPIC_API_KEY=… ELEVENLABS_API_KEY=… node worker/run.mjs`
흐름: 받아쓰기(Scribe) → 자를 곳(Haiku) → 번역(Sonnet) → 내 목소리 복제·더빙(ElevenLabs, 끝나면 목소리 삭제) → 렌더(ffmpeg) → 말씀 검수(Sonnet)
