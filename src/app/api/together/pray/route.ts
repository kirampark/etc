import { admin, userFrom } from "@/lib/server";
// "함께 기도" — 한 사람당 글 하나에 한 번
export async function POST(req: Request) {
  const me = await userFrom(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  const { id } = await req.json();
  const db = admin();
  const { error } = await db.from("post_prayers").insert({ post_id: id, user_id: me.id });
  if (!error) {
    const { data: p } = await db.from("posts").select("pray_count").eq("id", id).single();
    if (p) await db.from("posts").update({ pray_count: p.pray_count + 1 }).eq("id", id);
  }
  return Response.json({ ok: true });
}
