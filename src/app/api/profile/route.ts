import { admin, userFrom } from "@/lib/server";
// 공개 범위·표시 이름만 바꿀 수 있음 (크레딧 등은 불가)
export async function PATCH(req: Request) {
  const me = await userFrom(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  const b = await req.json();
  const patch: Record<string, string | null> = {};
  if (["public", "anon", "private"].includes(b.visibility)) patch.visibility = b.visibility;
  if (typeof b.display_name === "string") patch.display_name = b.display_name.trim().slice(0, 20) || null;
  await admin().from("profiles").update(patch).eq("id", me.id);
  return Response.json({ ok: true });
}
