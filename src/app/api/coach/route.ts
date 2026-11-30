import Anthropic from "@anthropic-ai/sdk";
import { currentPack } from "@/lib/pack";
import { overLimit } from "@/lib/limit";

// AI 코치: 2~4번 대화 → 영상 형식 추천(JSON). 대화는 Haiku(저렴).
export async function POST(req: Request) {
  if (await overLimit(req, "coach", 80)) return Response.json({ error: "rate" }, { status: 429 });
  const body = await req.json();
  const locale = body.locale || "ko";
  const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-14).map((m: { role: string; content: string }) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content ?? "").slice(0, 2000) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") return Response.json({ error: "bad" }, { status: 400 });
  const { pack, formats } = currentPack();
  const client = new Anthropic();
  const userTurns = messages.filter((m: { role: string }) => m.role === "user").length;
  const formatList = formats.map((f) => `- ${f.id}: ${f.name[locale as "ko"]} — ${f.summary[locale as "ko"]} (${f.durationSec[0]}~${f.durationSec[1]}초)`).join("\n");
  const res = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 2000,
    system:
      `${pack.coach.systemPrompt}\n사용 언어: ${locale}. 한 번에 질문은 하나만, 2~3문장으로 짧고 따뜻하게. 번호 목록 쓰지 말 것.\n` +
      `사용자가 말하지 않은 사실을 지어내지 말 것.\n가능한 영상 형식:\n${formatList}\n` +
      `메시지·말씀·상황 중 두 가지가 나오면 더 캐묻지 말고 바로 추천해라. 답변 맨 끝에 한 줄로 정확히 다음 형식을 붙여라:\n` +
      `RECOMMEND:{"formatId":"형식id","title":"영상 제목 한 줄","verse":"관련 성경 장절 또는 빈 문자열","durationSec":45,"outline":["흐름1","흐름2","흐름3"],"message":"사용자가 전하려는 메시지 한 문장 요약"}`,
    messages: userTurns >= 2 ? [...messages.slice(0, -1), { role: "user", content: messages[messages.length - 1].content + "\n\n(시스템: 이번 답변은 1~2문장으로 공감하고 \"오른쪽 추천을 확인해 보세요\"로 끝낸 뒤 RECOMMEND 줄을 붙여라. 더 묻지 마라)" }] : messages,
  });
  const text = res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
  const i = text.indexOf("RECOMMEND:");
  let recommendation = null;
  if (i >= 0) { try { recommendation = JSON.parse(text.slice(i + 10).trim()); } catch { recommendation = null; } }
  return Response.json({ reply: (i >= 0 ? text.slice(0, i) : text).trim(), recommendation });
}
