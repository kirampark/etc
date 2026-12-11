// ffmpeg 실행 도우미 (서버 전용). Vercel 함수 안에서도 돌도록 ffmpeg-static 바이너리를 씀.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import fs from "node:fs";

const run = promisify(execFile);
export function ffmpegPath() {
  const p = path.join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg");
  if (fs.existsSync(p)) return p;
  return "ffmpeg";
}
export const FONT_DIR = path.join(process.cwd(), "fonts");

export async function ff(args: string[], cwd?: string) {
  await run(ffmpegPath(), ["-y", "-loglevel", "error", "-threads", "2", ...args], { cwd, maxBuffer: 64 * 1024 * 1024, timeout: 280_000 });
}
// 길이(초). 알 수 없으면 NaN
export async function duration(file: string): Promise<number> {
  try { await run(ffmpegPath(), ["-hide_banner", "-i", file]); } catch (e) {
    const m = String((e as { stderr?: string }).stderr ?? "").match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (m) return +m[1] * 3600 + +m[2] * 60 + parseFloat(m[3]);
  }
  return NaN;
}
