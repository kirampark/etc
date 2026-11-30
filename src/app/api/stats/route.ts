import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase";
// 빛 개수 = 실제 가입자 수
export async function GET() {
  try {
    const admin = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || "");
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true });
    return Response.json({ users: Math.max(1, count ?? 1) });
  } catch { return Response.json({ users: 1 }); }
}
