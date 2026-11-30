import Anthropic from "@anthropic-ai/sdk";
import { currentPack } from "@/lib/pack";
import { overLimit } from "@/lib/limit";

// 형식 + 메시지 → 대본 초안. 말씀 인용이 들어가므로 Sonnet 사용.
export async function POST(req: Request) {
  if (await overLimit(req, "script", 30)) return Response.json({ error: "rate" }, { status: 429 });
  const b = await req.json();
  const formatId = String(b.formatId ?? ""), message = String(b.message ?? "").slice(0, 1000), verse = String(b.verse ?? "").slice(0, 200);
  const targetLang = "ja", locale = "ko"; // 지금은 일본어만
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
        (verse ? `관련 말씀: ${verse}\n` : "") +
        `말하듯 자연스러운 ${locale} 대본을 뼈대 순서대로, 한 줄에 한 호흡씩 6~9줄로 써줘. 사용자가 말하지 않은 구체적 사실(숫자, 사람, 사건)은 지어내지 말고 일반적으로 표현해. ` +
        `성경 구절은 개역한글 본문 그대로. 각 줄에 ${targetLang} 번역(성경은 口語訳, 쉬운 가나 위주)도 붙여. ` +
        `JSON으로만: {"title":"","seconds":45,"lines":[{"part":"뼈대 이름","text":"","tr":""}],"verses":["장절"],"tip":"촬영 팁 한 문장"}`,
    }],
  });
  const text = res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try { return Response.json(JSON.parse(json)); } catch { return Response.json({ error: "parse", raw: text, stop: res.stop_reason, types: res.content.map((c) => c.type) }, { status: 502 }); }
}
