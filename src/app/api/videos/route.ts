import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase";
import { currentPack } from "@/lib/pack";
import { trigger } from "@/lib/pipeline";

const STEPS = ["transcribe", "cut", "translate", "dub", "render", "review"];

// 영상 등록 + 편집 작업 큐 생성. 사용자 토큰으로 본인 확인 후 서비스 키로 기록.
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const admin = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || "");
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const { formatId, message, script, rawPath, dub = true } = await req.json();
  const { pack } = currentPack();
  // 무료 크레딧 차감 (없으면 거절) — 남이 마구 올려서 비용이 새는 것 방지
  const { data: prof } = await admin.from("profiles").select("credits").eq("id", user.id).single();
  if (!prof || prof.credits <= 0) return Response.json({ error: "no_credits" }, { status: 402 });
  const { count } = await admin.from("videos").select("id", { count: "exact", head: true }).eq("owner_id", user.id).gte("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((count ?? 0) >= 5) return Response.json({ error: "daily_limit" }, { status: 429 });
  // 전체 하루 한도 (AI 비용 안전장치). 넘으면 내일 다시
  const { count: all } = await admin.from("videos").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((all ?? 0) >= Number(process.env.ETC_DAILY_CAP || 150)) return Response.json({ error: "busy" }, { status: 503 });
  await admin.from("profiles").update({ credits: prof.credits - 1 }).eq("id", user.id);
  const { data: v, error } = await admin.from("videos").insert({
    owner_id: user.id, pack_id: pack.id, format_id: formatId, message, script, raw_path: rawPath,
    target_lang: "ja", dub, status: "processing", // 클라우드(Vercel)에서 바로 편집 시작
  }).select("id").single();
  if (error || !v) return Response.json({ error: error?.message }, { status: 500 });
  await admin.from("jobs").insert(STEPS.map((step) => ({ video_id: v.id, step })));
  await trigger(new URL(req.url).origin, v.id, "prep");
  return Response.json({ id: v.id });
}
