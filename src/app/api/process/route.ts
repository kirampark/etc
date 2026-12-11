import { after } from "next/server";
import { runStep, internalKey, STEPS, trigger, type Step } from "@/lib/pipeline";

export const maxDuration = 300;

// 편집 한 단계를 돌리고, 끝나면 다음 단계를 새 함수로 부른다. (내부 전용)
export async function POST(req: Request) {
  if (req.headers.get("x-etc-key") !== internalKey()) return new Response(null, { status: 401 });
  const { id, step } = await req.json();
  if (!STEPS.includes(step)) return new Response(null, { status: 400 });
  const origin = new URL(req.url).origin;
  after(async () => {
    const next = await runStep(id, step as Step);
    if (next) await trigger(origin, id, next);
  });
  return Response.json({ ok: true }, { status: 202 });
}
