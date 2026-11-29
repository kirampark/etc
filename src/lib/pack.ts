import { etcPack } from "@/packs/etc";
import { etcFormats } from "@/packs/etc-formats";
// 배포마다 PACK_ID 환경변수로 서비스 선택 (etc, general …)
const packs = { etc: { pack: etcPack, formats: etcFormats } };
export function currentPack() {
  const id = (process.env.NEXT_PUBLIC_PACK_ID || "etc") as keyof typeof packs;
  return packs[id] ?? packs.etc;
}
