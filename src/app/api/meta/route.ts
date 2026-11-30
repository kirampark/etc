import Anthropic from "@anthropic-ai/sdk";
import { admin, userFrom } from "@/lib/server";
import { overLimit } from "@/lib/limit";

// 유튜브에 올릴 일본어 제목·설명·태그·첫 댓글. 영상당 한 번 만들고 저장.
export async function POST(req: Request) {
  const me = await userFrom(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  const { id, again } = await req.json();
  const db = admin();
  const { data: v } = await db.from("videos").select("owner_id, message, script, subs, meta").eq("id", id).maybeSingle();
  if (!v || v.owner_id !== me.id) return Response.json({ error: "nf" }, { status: 404 });
  if (v.meta && !again) return Response.json(v.meta);
  if (await overLimit(req, "meta", 20)) return Response.json({ error: "rate" }, { status: 429 });
  const src = v.subs?.ja?.length ? v.subs.ja.join("\n") : (v.script?.lines ?? []).map((l: { tr?: string; text?: string }) => l.tr || l.text).join("\n");
  const r = await new Anthropic().messages.create({
    model: "claude-sonnet-5-5", max_tokens: 3000,
    messages: [{ role: "user", content:
      `일본 유튜브 쇼츠에 올릴 기독교 영상이다. 아래 자막을 바탕으로 일본어 업로드 문구를 만들어라.\n` +
      `- title: 40자 이내, 궁금하게, 쉬운 가나 위주, 과장·낚시 금지\n- description: 3~5줄. 영상 요약, 관련 성경 구절(口語訳), 마지막 줄은 "コメントで祈りのリクエストをどうぞ"처럼 기도 초대\n` +
      `- tags: 10~15개 (聖書, イエス様 등 일본어)\n- comment: 첫 고정 댓글 한두 문장, 따뜻하게, 한국에서 기도한다는 내용\n` +
      `- ko: 위 title, description, comment 각각의 한국어 뜻\n없는 사실은 지어내지 마라. JSON만: {"title":"","description":"","tags":[],"comment":"","ko":{"title":"","description":"","comment":""}}\n` +
      `원래 메시지: ${v.message ?? ""}\n대본 제목: ${v.script?.title ?? ""}\n자막:\n${src}` }],
  });
  const t = r.content.map((c) => (c.type === "text" ? c.text : "")).join("");
  let meta;
  try { meta = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { return Response.json({ error: "gen" }, { status: 500 }); }
  await db.from("videos").update({ meta }).eq("id", id);
  return Response.json(meta);
}
