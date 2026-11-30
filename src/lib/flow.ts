// 한 영상을 만드는 동안의 상태를 브라우저에 잠시 보관 (새로고침해도 유지)
export type Rec = { formatId: string; title: string; verse: string; durationSec: number; outline: string[]; message: string };
export type ScriptLine = { part: string; text: string; tr?: string };
export type Script = { title: string; seconds?: number; lines: ScriptLine[]; verses: string[]; tip?: string };
export type Flow = { rec?: Rec; formatId?: string; message?: string; script?: Script; mode?: "self" | "avatar" | "anim"; targetLang?: string; dub?: boolean; stage?: "prepare" };
const K = "etc-flow";
export function getFlow(): Flow { try { return JSON.parse(sessionStorage.getItem(K) || "{}"); } catch { return {}; } }
export function setFlow(p: Partial<Flow>) { try { sessionStorage.setItem(K, JSON.stringify({ ...getFlow(), ...p })); } catch {} }
