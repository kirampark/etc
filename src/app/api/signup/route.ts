import { admin } from "@/lib/server";
import { overLimit } from "@/lib/limit";
// 메일 인증 없이 가입: 서버가 바로 "확인된" 계정을 만든다. 로그인은 브라우저에서 비밀번호로.
export async function POST(req: Request) {
  if (await overLimit(req, "signup", 10)) return Response.json({ error: "rate" }, { status: 429 });
  const { email, password } = await req.json();
  const e = String(email ?? "").trim().toLowerCase();
  const p = String(password ?? "");
  if (!/^\S+@\S+\.\S+$/.test(e) || p.length < 6 || p.length > 72) return Response.json({ error: "bad" }, { status: 400 });
  const { error } = await admin().auth.admin.createUser({ email: e, password: p, email_confirm: true });
  if (error && !/already|registered|exists/i.test(error.message)) return Response.json({ error: "fail" }, { status: 500 });
  return Response.json({ ok: true, existed: !!error });
}
