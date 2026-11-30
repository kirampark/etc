import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase";
// 서버 전용: 서비스 키 클라이언트와 요청자 확인
export function admin() { return createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || ""); }
export async function userFrom(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;
  const { data } = await admin().auth.getUser(token);
  return data.user ?? null;
}
