// ETC 편집 워커 — ffmpeg가 있는 아무 컴퓨터(토니 맥, 작은 서버)에서 실행.
//   node worker/run.mjs        (30초마다 대기 중인 영상 처리)
// 필요 환경변수: SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY ANTHROPIC_API_KEY ELEVENLABS_API_KEY
import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
// .env 파일이 있으면 읽기 (윈도우에서 쉽게 실행)
try { for (const l of fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".env"), "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } } catch {}

const sb = createClient(process.env.SUPABASE_URL || "https://jvzwjevnhebghpzspjlx.supabase.co", process.env.SUPABASE_SERVICE_ROLE_KEY);
const ai = new Anthropic();
const XI = process.env.ELEVENLABS_API_KEY;
const ff = (args, cwd) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], cwd ? { cwd } : {});
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

async function setJob(videoId, step, status, extra = {}) {
  await sb.from("jobs").update({ status, ...extra, ...(status === "done" ? { finished_at: new Date().toISOString() } : {}) }).eq("video_id", videoId).eq("step", step);
}
function json(text) { return JSON.parse(text.slice(text.search(/[\[{]/), Math.max(text.lastIndexOf("}"), text.lastIndexOf("]")) + 1)); }
async function ask(model, prompt, max = 12000) {
  const r = await ai.messages.create({ model, max_tokens: max, messages: [{ role: "user", content: prompt }] });
  return r.content.map((c) => (c.type === "text" ? c.text : "")).join("");
}

async function transcribe(file) {
  const fd = new FormData();
  fd.append("file", new Blob([fs.readFileSync(file)]), "a.wav");
  fd.append("model_id", process.env.XI_STT_MODEL || "scribe_v2");
  fd.append("timestamps_granularity", "word");
  const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": XI }, body: fd });
  if (!r.ok) throw new Error("stt " + r.status + " " + (await r.text()));
  const j = await r.json();
  return { lang: j.language_code, words: j.words.filter((w) => w.type === "word").map((w) => ({ t: w.text, s: w.start, e: w.end })) };
}

async function process1(video) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "etc-"));
  const { data: fmt } = await sb.from("formats").select("spec").eq("id", video.format_id).single();
  const rules = fmt?.spec?.editRules ?? { speed: 1.05, cropHideHands: true };
  const ext = (video.raw_path.split(".").pop() || "mp4").toLowerCase();
  let raw = path.join(dir, "raw." + ext);
  const dl = await sb.storage.from("raw").download(video.raw_path);
  if (dl.error || !dl.data) throw new Error("raw download " + (dl.error?.message || ""));
  fs.writeFileSync(raw, Buffer.from(await dl.data.arrayBuffer()));
  // 브라우저에서 줄여 올린 영상(webm 등)은 길이 정보가 없을 수 있어 먼저 mp4로 정리
  let d0 = NaN; try { d0 = dur(raw); } catch {}
  if (ext === "webm" || !isFinite(d0)) {
    const fixed = path.join(dir, "raw_fixed.mp4");
    ff(["-i", raw, "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k", fixed]);
    raw = fixed;
  }
  ff(["-i", raw, "-ac", "1", "-ar", "16000", path.join(dir, "a.wav")]);

  // 1. 받아쓰기
  await setJob(video.id, "transcribe", "running");
  const tr = await transcribe(path.join(dir, "a.wav"));
  await setJob(video.id, "transcribe", "done", { log: { words: tr.words.length, lang: tr.lang } });

  // 2. 자를 곳 (더듬음·반복·긴 멈춤) — Haiku
  await setJob(video.id, "cut", "running");
  const wordsTxt = tr.words.map((w, i) => `${i}|${w.s.toFixed(2)}-${w.e.toFixed(2)}|${w.t}`).join("\n");
  const seg = json(await ask("claude-haiku-5-5",
    `아래는 셀프 촬영 영상의 단어별 타임스탬프다. 말을 더듬거나, 같은 말을 다시 한 부분(앞의 실패한 시도), 0.6초 넘는 멈춤을 빼고 ` +
    `남길 구간만 문장 단위로 나눠 JSON 배열로: [{"s":시작초,"e":끝초,"text":"그 구간 원문"}]. 다시 찍은 곳은 마지막 시도만 남겨라.\n${wordsTxt}`));
  await setJob(video.id, "cut", "done", { log: { segments: seg.length } });

  // 3. 번역 — Sonnet (말씀 인용은 해당 언어 표준 성경으로)
  await setJob(video.id, "translate", "running");
  const tl = video.target_lang || "ja";
  const trans = json(await ask("claude-sonnet-5-5",
    `다음 문장들을 ${tl}로 자연스럽게 번역해라. 말하는 길이는 원문과 비슷하게. 성경 인용은 ${tl === "ja" ? "口語訳" : "표준"} 성경 본문을 써라. ` +
    `원문의 뜻을 바꾸거나 순화하지 마라. JSON 문자열 배열로만.\n${JSON.stringify(seg.map((x) => x.text))}`));
  await setJob(video.id, "translate", "done");

  if (video.dub === false) { await setJob(video.id, "dub", "done", { log: { skipped: true } }); }
  // 4. 내 목소리로 더빙 — 원본 음성으로 즉석 복제 후 문장별 합성, 원래 길이에 맞춤
  const parts = [];
  if (video.dub !== false) {
  await setJob(video.id, "dub", "running");
  const sample = path.join(dir, "sample.mp3");
  ff(["-i", raw, "-t", "90", "-vn", "-ac", "1", sample]);
  const vf = new FormData();
  vf.append("name", `etc-${video.owner_id}`); vf.append("files", new Blob([fs.readFileSync(sample)]), "s.mp3");
  const vr = await fetch("https://api.elevenlabs.io/v1/voices/add", { method: "POST", headers: { "xi-api-key": XI }, body: vf });
  if (!vr.ok) throw new Error("clone " + vr.status);
  const { voice_id } = await vr.json();
  for (let i = 0; i < seg.length; i++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice_id}?output_format=mp3_44100_128`, {
      method: "POST", headers: { "xi-api-key": XI, "content-type": "application/json" },
      body: JSON.stringify({ text: trans[i], model_id: "eleven_multilingual_v2" }) });
    if (!r.ok) throw new Error("tts " + r.status);
    const p = path.join(dir, `d${i}.mp3`); fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()));
    const target = (seg[i].e - seg[i].s) / rules.speed;
    const ratio = Math.min(1.35, Math.max(0.8, dur(p) / target));
    const fit = path.join(dir, `f${i}.wav`);
    ff(["-i", p, "-af", `atempo=${ratio.toFixed(3)},apad=whole_dur=${target.toFixed(3)}`, "-t", target.toFixed(3), "-ar", "44100", "-ac", "1", fit]);
    parts.push(fit);
  }
  await fetch(`https://api.elevenlabs.io/v1/voices/${voice_id}`, { method: "DELETE", headers: { "xi-api-key": XI } });
  await setJob(video.id, "dub", "done");
  }

  // 5. 렌더 — 구간 잘라 붙이기, 배속, 손 가리는 확대, 일본어 자막
  await setJob(video.id, "render", "running");
  const crop = rules.cropHideHands ? "crop=iw*0.72:ih*0.72:(iw-iw*0.72)/2:0," : "";
  const clips = seg.map((s, i) => {
    const c = path.join(dir, `c${i}.mp4`);
    const audio = parts[i] ? ["-i", parts[i], "-map", "0:v", "-map", "1:a"] : ["-map", "0:v", "-map", "0:a", "-af", `atempo=${rules.speed}`];
    ff(["-ss", String(s.s), "-to", String(s.e), "-i", raw, ...audio,
      "-vf", `setpts=PTS/${rules.speed},${crop}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30`,
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-c:a", "aac", "-shortest", c]);
    return c;
  });
  fs.writeFileSync(path.join(dir, "list.txt"), clips.map((c) => `file '${path.basename(c)}'`).join("\n"));
  const joined = path.join(dir, "joined.mp4");
  ff(["-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "joined.mp4"], dir);
  let t = 0; const srt = seg.map((s, i) => { const d = (s.e - s.s) / rules.speed; const a = t; t += d;
    const f = (x) => new Date(x * 1000).toISOString().slice(11, 23).replace(".", ",");
    return `${i + 1}\n${f(a)} --> ${f(t)}\n${trans[i]}\n`; }).join("\n");
  fs.writeFileSync(path.join(dir, "s.srt"), srt);
  const out = path.join(dir, "out.mp4");
  const font = process.platform === "win32" ? "Yu Gothic UI" : process.platform === "darwin" ? "Hiragino Sans" : "Noto Sans CJK JP";
  ff(["-i", "joined.mp4", "-vf", `subtitles=s.srt:force_style='FontName=${font},FontSize=13,Bold=1,Outline=2,MarginV=60'`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-c:a", "copy", "out.mp4"], dir);
  const outPath = `${video.owner_id}/${video.id}.mp4`;
  await sb.storage.from("out").upload(outPath, fs.readFileSync(out), { contentType: "video/mp4", upsert: true });
  await setJob(video.id, "render", "done");

  // 6. 말씀 검수 — Sonnet
  await setJob(video.id, "review", "running");
  const notes = json(await ask("claude-sonnet-5-5",
    `다음 기독교 쇼츠 자막을 검수해라. 실제로 고쳐야 하는 문제만 골라라: 성경 본문과 다른 인용, 이단·신비주의 표현, 다른 종교 비하, 사실 오류. ` +
    `문제가 아닌 것(정확함, 괜찮음, 선택적 제안)은 절대 넣지 마라. 각 이유는 한국어 한 문장. 없으면 빈 배열. ` +
    `JSON: {"ok":true/false,"issues":[{"text":"자막 원문","why":"한 문장"}]}\n${JSON.stringify(trans)}`));
  await setJob(video.id, "review", "done", { log: notes });
  await sb.from("videos").update({ status: notes.ok ? "ready" : "review", output_path: outPath, review_notes: notes, subs: { src: seg.map((x) => x.text), ja: trans } }).eq("id", video.id);
  fs.rmSync(dir, { recursive: true, force: true });
  // 원본은 다 쓰면 지움 (저장 공간 아끼기)
  await sb.storage.from("raw").remove([video.raw_path]).catch(() => {});
}

// 사이트에 "편집기 켜져 있음"을 알리는 신호 (1분마다)
const WID = os.hostname();
async function beat(state) { try { await sb.from("worker_status").upsert({ id: WID, seen_at: new Date().toISOString(), state }); } catch {} }

// 새 코드가 올라오면 스스로 종료 → start-windows.bat가 받아서 다시 켬
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let lastCheck = 0;
function hasUpdate() {
  if (Date.now() - lastCheck < 10 * 60 * 1000) return false;
  lastCheck = Date.now();
  try {
    execFileSync("git", ["fetch", "-q"], { cwd: ROOT, timeout: 60000 });
    const a = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT }).toString().trim();
    const b = execFileSync("git", ["rev-parse", "@{u}"], { cwd: ROOT }).toString().trim();
    return a !== b;
  } catch { return false; }
}

async function loop() {
  const { data: vids } = await sb.from("videos").select("*").eq("status", "uploaded_raw").order("created_at").limit(1);
  for (const v of vids ?? []) {
    // 다른 워커와 겹치지 않게: 아직 uploaded_raw일 때만 가져감
    const { data: got } = await sb.from("videos").update({ status: "processing" }).eq("id", v.id).eq("status", "uploaded_raw").select("id");
    if (!got?.length) continue;
    await beat("busy");
    try { await process1(v); } catch (e) {
      console.error(v.id, e);
      await sb.from("videos").update({ status: "failed" }).eq("id", v.id);
      await sb.from("jobs").update({ status: "failed", log: { error: String(e).slice(0, 500) } }).eq("video_id", v.id).neq("status", "done");
      // 실패하면 크레딧 돌려주기
      const { data: p } = await sb.from("profiles").select("credits").eq("id", v.owner_id).maybeSingle();
      if (p) await sb.from("profiles").update({ credits: (p.credits ?? 0) + 1 }).eq("id", v.owner_id);
    }
  }
}
console.log("ETC 워커 시작 — 30초마다 새 영상을 확인해요");
for (;;) {
  try { await loop(); } catch (e) { console.error(e); }
  await beat("idle");
  if (hasUpdate()) { console.log("새 버전이 있어서 다시 시작해요"); process.exit(0); }
  await new Promise((r) => setTimeout(r, 30000));
}
