import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase";

// IP별 시간당 호출 제한. 실패(표 없음 등)하면 막지 않고 통과.
export async function overLimit(req: Request, route: string, perHour: number) {
  try {
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
    const admin = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || "");
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin.from("api_hits").select("id", { count: "exact", head: true }).eq("key", ip).eq("route", route).gte("at", since);
    if ((count ?? 0) >= perHour) return true;
    await admin.from("api_hits").insert({ key: ip, route });
    return false;
  } catch { return false; }
}
