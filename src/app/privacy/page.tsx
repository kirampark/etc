import Doc from "@/components/Doc";
export const metadata = { title: "개인정보 처리방침 · Every Tongue Confess" };
export default function Privacy() {
  return (
    <Doc title="개인정보 처리방침" updated="2026년 12월 1일">
      <p>Every Tongue Confess는 서비스에 꼭 필요한 정보만 모으고, 목적이 끝나면 지웁니다.</p>
      <h2>1. 모으는 정보</h2>
      <ul><li>이메일 주소 (로그인)</li><li>올린 영상과 그 안의 얼굴·목소리, 받아쓴 글</li><li>AI 코치와 나눈 대화, 대본</li><li>방문 기록(어떤 화면을 봤는지, 브라우저별 임의 번호) — 서비스 개선용</li></ul>
      <h2>2. 쓰는 곳</h2>
      <ul><li>로그인과 「내 영상」 보관</li><li>영상 편집·번역·자막·더빙·말씀 확인</li><li>오류 확인과 서비스 개선</li></ul>
      <h2>3. 처리를 맡기는 곳</h2>
      <ul><li>Supabase — 계정·데이터·영상 저장</li><li>Vercel — 웹사이트 운영</li><li>Anthropic(Claude) — 대화, 대본, 편집 판단, 번역, 말씀 확인</li><li>ElevenLabs — 받아쓰기, 목소리 더빙(임시 목소리 모델은 만든 직후 삭제)</li></ul>
      <p>이 회사들은 해외(미국 등)에 있을 수 있으며, 서비스 제공에 필요한 범위에서만 정보를 받습니다.</p>
      <h2>4. 보관 기간</h2>
      <ul><li>원본 영상: 편집이 끝나면 바로 삭제</li><li>완성 영상: 만든 날부터 30일 (그 전에 내려받아 주세요)</li><li>대본: 계정을 지울 때까지</li><li>방문 기록: 최대 1년</li></ul>
      <h2>5. 내 권리</h2>
      <p>내 정보 열람·수정·삭제, 계정 삭제를 언제든 요청할 수 있습니다. <a href="/contact" className="underline">문의 페이지</a>로 보내 주시면 빠르게 처리합니다.</p>
      <h2>6. 만 14세 미만</h2>
      <p>만 14세 미만은 보호자 동의 없이 가입할 수 없습니다.</p>
    </Doc>
  );
}
