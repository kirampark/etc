import { nextStep, trigger } from "@/lib/pipeline";
import { admin, userFrom } from "@/lib/server";

// 만드는 중 화면이 30초마다 부름: 멈춘 단계가 있으면 다시 깨움
export async function POST(req: Request) {
  const me = await userFrom(req);
  if (!me) return new Response(null, { status: 401 });
  const { id } = await req.json();
  const { data: v } = await admin().from("videos").select("owner_id,status").eq("id", id).maybeSingle();
  if (!v || v.owner_id !== me.id || v.status !== "processing") return Response.json({ ok: false });
  const ns = await nextStep(id);
  if (ns && (!ns.running || ns.stale)) { await trigger(new URL(req.url).origin, id, ns.step); return Response.json({ kicked: ns.step }); }
  return Response.json({ ok: true, step: ns?.step ?? null });
}
