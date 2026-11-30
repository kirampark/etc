import Anthropic from "@anthropic-ai/sdk";
import { currentPack } from "@/lib/pack";

// 형식 + 메시지 → 대본 초안. 말씀 인용이 들어가므로 Sonnet 사용.
export async function POST(req: Request) {
  const { formatId, message, locale = "ko" } = await req.json();
  const { pack, formats } = currentPack();
  const f = formats.find((x) => x.id === formatId);
  if (!f) return Response.json({ error: "unknown format" }, { status: 400 });
  const client = new Anthropic();
  const res = await client.messages.create({
    model: "claude-sonnet-5-5",
    max_tokens: 6000,
    system: `${pack.coach.systemPrompt}\n${pack.guardrails.reviewPrompt}`,
    messages: [{
      role: "user",
      content: `형식: ${f.name[locale as "ko"]}\n뼈대: ${f.scriptSkeleton.join(" → ")}\n길이: ${f.durationSec[0]}~${f.durationSec[1]}초\n전하고 싶은 메시지: ${message}\n마무리 문구: ${f.endingCta[locale as "ko"]}\n` +
        `말하듯 자연스러운 ${locale} 대본을 뼈대 순서대로 써줘. 성경 구절은 장절과 함께 정확히. JSON으로만: {"title":"","lines":[{"part":"","text":""}],"verses":[""]}`,
    }],
  });
  const text = res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try { return Response.json(JSON.parse(json)); } catch { return Response.json({ error: "parse", raw: text, stop: res.stop_reason, types: res.content.map((c) => c.type) }, { status: 502 }); }
}
