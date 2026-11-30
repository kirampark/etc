import Anthropic from "@anthropic-ai/sdk";
import { connection } from "next/server";
import { admin, userFrom } from "@/lib/server";
import { overLimit } from "@/lib/limit";

const LANG_COUNTRY: Record<string, string> = { ja: "jp" };

export async function GET(req: Request) {
  await connection();
  const db = admin();
  const me = await userFrom(req);
  const [{ data: vids }, { count: users }, { data: posts, error: pErr }] = await Promise.all([
    db.from("videos").select("target_lang, owner_id, profiles!inner(visibility)").in("status", ["ready", "review", "published"]),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("posts").select("id, author_id, kind, body, country, pray_count, created_at, profiles!posts_author_id_fkey(visibility, display_name)").eq("hidden", false).order("created_at", { ascending: false }).limit(40),
  ]);
  if (pErr) console.error("together posts", pErr);
  const lights: Record<string, number> = {};
  for (const v of (vids ?? []) as unknown as { target_lang: string | null; profiles: { visibility: string } }[]) {
    if (v.profiles?.visibility === "private") continue;
    const c = LANG_COUNTRY[v.target_lang || "ja"] || "jp"; lights[c] = (lights[c] || 0) + 1;
  }
  let prayed = new Set<string>();
  if (me && posts?.length) {
    const { data: pp } = await db.from("post_prayers").select("post_id").eq("user_id", me.id).in("post_id", posts.map((p) => p.id));
    prayed = new Set((pp ?? []).map((x) => x.post_id));
  }
  const out = ((posts ?? []) as unknown as { id: string; author_id: string; kind: string; body: string; country: string | null; pray_count: number; created_at: string; profiles: { visibility: string; display_name: string | null } }[]).map((p) => ({
    id: p.id, kind: p.kind, body: p.body, country: p.country, pray: p.pray_count, at: p.created_at,
    who: p.profiles?.visibility === "public" && p.profiles.display_name ? p.profiles.display_name : "익명의 빛",
    mine: me?.id === p.author_id, prayed: prayed.has(p.id),
  }));
  let profile = null;
  if (me) { const { data } = await db.from("profiles").select("visibility, display_name").eq("id", me.id).maybeSingle(); profile = data; }
  return Response.json({ lights, users: users ?? 0, posts: out, profile });
}

export async function POST(req: Request) {
  const me = await userFrom(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  if (await overLimit(req, "post", 10)) return Response.json({ error: "rate" }, { status: 429 });
  const b = await req.json();
  const kind = b.kind === "tip" ? "tip" : "prayer";
  const body = String(b.body ?? "").trim().slice(0, 300);
  if (body.length < 2) return Response.json({ error: "short" }, { status: 400 });
  // 공개 게시판이라 AI가 한 번 확인 (욕설·광고·개인정보·혐오)
  try {
    const r = await new Anthropic().messages.create({ model: "claude-haiku-5-5", max_tokens: 20, messages: [{ role: "user", content:
      `기독교인들이 기도 제목과 영상 노하우를 나누는 공개 게시판 글이다. 욕설, 광고·홍보 링크, 전화번호·주소 같은 개인정보, 다른 사람·종교 비하가 있으면 NO, 아니면 OK 한 단어만.\n글: ${body}` }] });
    const t = r.content.map((c) => (c.type === "text" ? c.text : "")).join("").trim().toUpperCase();
    if (t.startsWith("NO")) return Response.json({ error: "blocked" }, { status: 400 });
  } catch {}
  const { data, error } = await admin().from("posts").insert({ author_id: me.id, kind, body, country: b.country === "jp" ? "jp" : null }).select("id").single();
  if (error) return Response.json({ error: "save" }, { status: 500 });
  return Response.json({ id: data.id });
}

export async function DELETE(req: Request) {
  const me = await userFrom(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  const { id } = await req.json();
  await admin().from("posts").delete().eq("id", id).eq("author_id", me.id);
  return Response.json({ ok: true });
}
