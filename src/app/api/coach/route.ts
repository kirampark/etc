import Anthropic from "@anthropic-ai/sdk";
import { currentPack } from "@/lib/pack";

// AI 코치: 2~4번 대화 → 영상 형식 추천(JSON). 대화는 Haiku(저렴).
export async function POST(req: Request) {
  const { messages, locale = "ko" } = await req.json();
  const { pack, formats } = currentPack();
  const client = new Anthropic();
  const formatList = formats.map((f) => `- ${f.id}: ${f.name[locale as "ko"]} — ${f.summary[locale as "ko"]} (${f.durationSec[0]}~${f.durationSec[1]}초)`).join("\n");
  const res = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 2000,
    system:
      `${pack.coach.systemPrompt}\n사용 언어: ${locale}. 한 번에 질문은 하나만, 2~3문장으로 짧고 따뜻하게. 번호 목록 쓰지 말 것.\n` +
      `사용자가 말하지 않은 사실을 지어내지 말 것.\n가능한 영상 형식:\n${formatList}\n` +
      `사용자의 메시지·관련 말씀·상황이 충분히 모이면(보통 2~3번 주고받은 뒤), 답변 맨 끝에 한 줄로 정확히 다음 형식을 붙여라:\n` +
      `RECOMMEND:{"formatId":"형식id","title":"영상 제목 한 줄","verse":"관련 성경 장절 또는 빈 문자열","durationSec":45,"outline":["흐름1","흐름2","흐름3"],"message":"사용자가 전하려는 메시지 한 문장 요약"}`,
    messages,
  });
  const text = res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
  const i = text.indexOf("RECOMMEND:");
  let recommendation = null;
  if (i >= 0) { try { recommendation = JSON.parse(text.slice(i + 10).trim()); } catch { recommendation = null; } }
  return Response.json({ reply: (i >= 0 ? text.slice(0, i) : text).trim(), recommendation });
}
