import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase";

// 테스트 전용 로그인: 이메일 없이 테스트 계정 하나로만 로그인 (비밀 주소를 아는 경우만)
const KEY = "q4TK_XyU39ufJI-Xj7feTWYm";
const TEST_EMAIL = "etc-tester@kirampark.dev";
export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("k") !== KEY) return new Response("not found", { status: 404 });
  const admin = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || "");
  await admin.auth.admin.createUser({ email: TEST_EMAIL, email_confirm: true }).catch(() => {});
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: TEST_EMAIL });
  if (error || !data?.properties?.hashed_token) return Response.json({ error: error?.message }, { status: 500 });
  return Response.json({ token_hash: data.properties.hashed_token });
}
