import { NextResponse } from "next/server";
// 매직링크는 클라이언트에서 세션을 처리하므로 여기서는 next로 보낸다
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = url.searchParams.get("next") || "/start";
  const code = url.searchParams.get("code");
  return NextResponse.redirect(new URL(`/auth/finish?code=${code ?? ""}&next=${encodeURIComponent(next)}`, url.origin));
}
