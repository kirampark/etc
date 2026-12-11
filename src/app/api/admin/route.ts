import { connection } from "next/server";
import { admin } from "@/lib/server";

// 운영 현황 (비밀 주소를 아는 사람만). /admin?k=... 에서 씀
const KEY = "q4TK_XyU39ufJI-Xj7feTWYm";
const TESTER = "etc-tester@kirampark.dev";

export async function GET(req: Request) {
  await connection();
  const u = new URL(req.url);
  if (u.searchParams.get("k") !== KEY) return new Response("not found", { status: 404 });
  const db = admin();
  if (u.searchParams.get("refill") === "1") {
    const { data } = await db.auth.admin.listUsers({ perPage: 200 });
    const t = data.users.find((x) => x.email === TESTER);
    if (t) await db.from("profiles").update({ credits: 3 }).eq("id", t.id);
  }
  const day = new Date(Date.now() - 864e5).toISOString(), week = new Date(Date.now() - 7 * 864e5).toISOString();
  const [{ count: users }, { count: users1d }, { data: vids }, { data: ev }, { data: fails }, { count: posts }] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", day),
    db.from("videos").select("id,status,created_at").gte("created_at", week),
    db.from("events").select("name,anon_id,created_at").gte("created_at", week).limit(20000),
    db.from("jobs").select("video_id,step,log,created_at").eq("status", "failed").gte("created_at", week).order("created_at", { ascending: false }).limit(20),
    db.from("posts").select("id", { count: "exact", head: true }),
  ]);
  const byStatus: Record<string, number> = {};
  for (const v of vids ?? []) byStatus[v.status] = (byStatus[v.status] || 0) + 1;
  // 퍼널: 단계별로 그 이벤트를 한 번이라도 남긴 사람 수 (최근 7일)
  const FUNNEL = ["landing_view", "hero_submit", "chat_start", "rec_shown", "rec_accept", "script_ready", "file_pick", "upload_start", "upload_done", "video_ready_view", "download_click"];
  const people: Record<string, Set<string>> = {};
  const events: Record<string, number> = {};
  for (const e of ev ?? []) { (people[e.name] ??= new Set()).add(e.anon_id); events[e.name] = (events[e.name] || 0) + 1; }
  const funnel = FUNNEL.map((n) => ({ step: n, people: people[n]?.size ?? 0 }));
  const contacts = (await db.from("events").select("props,created_at").in("name", ["contact", "plan_waitlist"]).order("created_at", { ascending: false }).limit(30)).data;
  return Response.json({ users, users1d, videos7d: byStatus, funnel, events, fails, posts, contacts });
}
