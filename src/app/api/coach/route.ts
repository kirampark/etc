import Anthropic from "@anthropic-ai/sdk";
import { currentPack } from "@/lib/pack";

// AI 코치: 대화 → 영상 형식 추천. 대화는 Haiku(저렴), 추천 결과는 JSON으로.
export async function POST(req: Request) {
  const { messages, locale = "ko" } = await req.json();
  const { pack, formats } = currentPack();
  const client = new Anthropic();
  const formatList = formats.map((f) => `- ${f.id}: ${f.name[locale as "ko"]} — ${f.summary[locale as "ko"]}`).join("\n");
  const res = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 2000,
    system:
      `${pack.coach.systemPrompt}\n사용 언어: ${locale}\n가능한 영상 형식:\n${formatList}\n` +
      `2~4번 주고받은 뒤 확신이 서면 답변 마지막 줄에 RECOMMEND:<형식id>|<한 줄 메시지 요약> 을 붙여라. 짧고 따뜻하게.`,
    messages,
  });
  const text = res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
  const m = text.match(/RECOMMEND:([\w-]+)\|(.+)$/m);
  return Response.json({
    reply: text.replace(/RECOMMEND:.*$/m, "").trim(),
    recommendation: m ? { formatId: m[1], message: m[2].trim() } : null,
  });
}
