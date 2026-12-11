// AI 편집 파이프라인 — 토니 PC 대신 Vercel 함수에서 단계별로 실행한다.
// 한 단계 = 함수 한 번(최대 5분). 단계가 끝나면 다음 단계를 부른다.
//   prep   : 받아쓰기 → 자를 곳 → 번역  (jobs: transcribe, cut, translate)
//   dub    : 내 목소리 복제 → 문장별 일본어 음성 → 길이 맞춰 이어 붙이기
//   render : 구간 자르기·배속·확대·자막을 한 번에 인코딩
//   review : 말씀 인용 확인 → 완성
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { admin } from "@/lib/server";
import { ff, duration, FONT_DIR } from "@/lib/ff";

export const STEPS = ["prep", "dub", "render", "review"] as const;
export type Step = (typeof STEPS)[number];
const JOBS: Record<Step, string[]> = { prep: ["transcribe", "cut", "translate"], dub: ["dub"], render: ["render"], review: ["review"] };
const STALE_MS = 6 * 60 * 1000;

type Seg = { s: number; e: number; text: string };
type Video = { id: string; owner_id: string; format_id: string | null; raw_path: string; target_lang: string | null; dub: boolean | null; status: string; subs: { src?: string[]; ja?: string[]; seg?: Seg[]; dubPath?: string; samplePath?: string } | null };

export function internalKey() {
  return crypto.createHash("sha256").update("etc-internal:" + (process.env.SUPABASE_SERVICE_ROLE_KEY || "")).digest("hex");
}

const XI = () => process.env.ELEVENLABS_API_KEY || "";
function json<T>(text: string): T { return JSON.parse(text.slice(text.search(/[\[{]/), Math.max(text.lastIndexOf("}"), text.lastIndexOf("]")) + 1)); }
async function ask(model: string, prompt: string, max = 12000) {
  const r = await new Anthropic().messages.create({ model, max_tokens: max, messages: [{ role: "user", content: prompt }] });
  return r.content.map((c) => (c.type === "text" ? c.text : "")).join("");
}

async function setJobs(videoId: string, steps: string[], status: string, log?: object) {
  const db = admin();
  await db.from("jobs").update({ status, ...(log ? { log } : {}), ...(status === "done" ? { finished_at: new Date().toISOString() } : {}) }).eq("video_id", videoId).in("step", steps);
}

async function download(bucket: string, p: string, to: string) {
  const { data, error } = await admin().storage.from(bucket).download(p);
  if (error || !data) throw new Error(`download ${p}: ${error?.message ?? ""}`);
  fs.writeFileSync(to, Buffer.from(await data.arrayBuffer()));
}
async function upload(bucket: string, p: string, file: string, contentType: string) {
  const { error } = await admin().storage.from(bucket).upload(p, fs.readFileSync(file), { contentType, upsert: true });
  if (error) throw new Error(`upload ${p}: ${error.message}`);
}

async function editRules(formatId: string | null) {
  const { data } = await admin().from("formats").select("spec").eq("id", formatId ?? "").maybeSingle();
  return (data?.spec?.editRules ?? { speed: 1.05, cropHideHands: true }) as { speed: number; cropHideHands?: boolean };
}

// ---------- 단계 1: 받아쓰기 · 자르기 · 번역 ----------
async function prep(v: Video, dir: string) {
  const ext = (v.raw_path.split(".").pop() || "mp4").toLowerCase();
  let raw = path.join(dir, "raw." + ext);
  await download("raw", v.raw_path, raw);
  let rawPath = v.raw_path;
  // 길이 정보가 없는 영상(브라우저에서 줄인 webm 등)만 mp4로 정리해서 다시 저장. 아이폰 MOV는 그대로 씀
  if (!isFinite(await duration(raw))) {
    const fixed = path.join(dir, "norm.mp4");
    await ff(["-i", raw, "-r", "30", "-vf", "scale='min(1080,iw)':-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-c:a", "aac", "-b:a", "160k", fixed]);
    rawPath = `${v.owner_id}/${v.id}-norm.mp4`;
    await upload("raw", rawPath, fixed, "video/mp4");
    await admin().storage.from("raw").remove([v.raw_path]);
    raw = fixed;
  }
  const wav = path.join(dir, "a.wav");
  await ff(["-i", raw, "-vn", "-ac", "1", "-ar", "16000", wav]);

  await setJobs(v.id, ["transcribe"], "running");
  const fd = new FormData();
  fd.append("file", new Blob([fs.readFileSync(wav)]), "a.wav");
  fd.append("model_id", "scribe_v2");
  fd.append("timestamps_granularity", "word");
  const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": XI() }, body: fd });
  if (!r.ok) throw new Error("stt " + r.status + " " + (await r.text()).slice(0, 200));
  const j = await r.json();
  const words = (j.words as { type: string; text: string; start: number; end: number }[]).filter((w) => w.type === "word").map((w) => ({ t: w.text, s: w.start, e: w.end }));
  if (!words.length) throw new Error("no_speech");
  await setJobs(v.id, ["transcribe"], "done", { words: words.length, lang: j.language_code });

  await setJobs(v.id, ["cut"], "running");
  const wordsTxt = words.map((w, i) => `${i}|${w.s.toFixed(2)}-${w.e.toFixed(2)}|${w.t}`).join("\n");
  const seg = json<Seg[]>(await ask("claude-haiku-5-5",
    `아래는 셀프 촬영 영상의 단어별 타임스탬프다. 말을 더듬거나, 같은 말을 다시 한 부분(앞의 실패한 시도), 0.6초 넘는 멈춤을 빼고 ` +
    `남길 구간만 문장 단위로 나눠 JSON 배열로: [{"s":시작초,"e":끝초,"text":"그 구간 원문"}]. 다시 찍은 곳은 마지막 시도만 남겨라.\n${wordsTxt}`))
    .filter((x) => x.e > x.s);
  await setJobs(v.id, ["cut"], "done", { segments: seg.length });

  await setJobs(v.id, ["translate"], "running");
  const tl = v.target_lang || "ja";
  const ja = json<string[]>(await ask("claude-sonnet-5-5",
    `다음 문장들을 ${tl}로 자연스럽게 번역해라. 말하는 길이는 원문과 비슷하게. 성경 인용은 ${tl === "ja" ? "口語訳" : "표준"} 성경 본문을 써라. ` +
    `원문의 뜻을 바꾸거나 순화하지 마라. 입력과 같은 개수의 JSON 문자열 배열로만.\n${JSON.stringify(seg.map((x) => x.text))}`));
  await setJobs(v.id, ["translate"], "done");

  let samplePath: string | undefined;
  if (v.dub !== false) {
    const sample = path.join(dir, "sample.mp3");
    await ff(["-i", raw, "-t", "90", "-vn", "-ac", "1", sample]);
    samplePath = `${v.owner_id}/${v.id}-sample.mp3`;
    await upload("raw", samplePath, sample, "audio/mpeg");
  }
  await admin().from("videos").update({ raw_path: rawPath, subs: { src: seg.map((x) => x.text), ja, seg, samplePath } }).eq("id", v.id);
}

// ---------- 단계 2: 내 목소리 더빙 ----------
async function dub(v: Video, dir: string) {
  if (v.dub === false) { await setJobs(v.id, ["dub"], "done", { skipped: true }); return; }
  const { seg = [], ja = [], samplePath } = v.subs ?? {};
  if (!samplePath) throw new Error("no sample");
  const rules = await editRules(v.format_id);
  const sample = path.join(dir, "sample.mp3");
  await download("raw", samplePath, sample);
  const vf = new FormData();
  vf.append("name", `etc-${v.id.slice(0, 8)}`); vf.append("files", new Blob([fs.readFileSync(sample)]), "s.mp3");
  const vr = await fetch("https://api.elevenlabs.io/v1/voices/add", { method: "POST", headers: { "xi-api-key": XI() }, body: vf });
  if (!vr.ok) throw new Error("clone " + vr.status + " " + (await vr.text()).slice(0, 200));
  const { voice_id } = await vr.json();
  try {
    const parts: string[] = [];
    for (let i = 0; i < seg.length; i++) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice_id}?output_format=mp3_44100_128`, {
        method: "POST", headers: { "xi-api-key": XI(), "content-type": "application/json" },
        body: JSON.stringify({ text: ja[i] ?? "", model_id: "eleven_multilingual_v2" }) });
      if (!r.ok) throw new Error("tts " + r.status);
      const p = path.join(dir, `d${i}.mp3`); fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()));
      const target = (seg[i].e - seg[i].s) / rules.speed;
      const ratio = Math.min(1.35, Math.max(0.8, (await duration(p)) / target || 1));
      const fit = path.join(dir, `f${i}.wav`);
      await ff(["-i", p, "-af", `atempo=${ratio.toFixed(3)},apad=whole_dur=${target.toFixed(3)}`, "-t", target.toFixed(3), "-ar", "44100", "-ac", "1", fit]);
      parts.push(path.basename(fit));
    }
    fs.writeFileSync(path.join(dir, "dl.txt"), parts.map((p) => `file '${p}'`).join("\n"));
    await ff(["-f", "concat", "-safe", "0", "-i", "dl.txt", "-c:a", "aac", "-b:a", "160k", "dub.m4a"], dir);
  } finally {
    await fetch(`https://api.elevenlabs.io/v1/voices/${voice_id}`, { method: "DELETE", headers: { "xi-api-key": XI() } }).catch(() => {});
  }
  const dubPath = `${v.owner_id}/${v.id}-dub.m4a`;
  await upload("raw", dubPath, path.join(dir, "dub.m4a"), "audio/mp4");
  await admin().from("videos").update({ subs: { ...v.subs, dubPath } }).eq("id", v.id);
  await setJobs(v.id, ["dub"], "done");
}

// 일본어는 띄어쓰기가 없어 자막이 화면 밖으로 넘침 → 14자 안팎에서 직접 줄바꿈 (문장부호 뒤 우선)
export function wrap(text: string, max = 14) {
  const out: string[] = [];
  let rest = text.trim();
  while ([...rest].length > max) {
    const chars = [...rest];
    let cut = -1;
    for (let k = Math.min(max, chars.length - 1); k >= Math.floor(max * 0.55); k--) if ("、。」』！？!?,. ）)".includes(chars[k - 1])) { cut = k; break; }
    if (cut < 0) cut = max;
    out.push(chars.slice(0, cut).join("").trim()); rest = chars.slice(cut).join("").trim();
  }
  if (rest) out.push(rest);
  return out.join("\n");
}

// ---------- 단계 3: 화면 다듬기 + 자막 (인코딩 한 번) ----------
async function render(v: Video, dir: string) {
  const { seg = [], ja = [], dubPath } = v.subs ?? {};
  const rules = await editRules(v.format_id);
  const raw = path.join(dir, "raw.mp4"); // 확장자와 상관없이 ffmpeg가 내용을 보고 읽음
  await download("raw", v.raw_path, raw);
  const useDub = v.dub !== false && dubPath;
  if (useDub) await download("raw", dubPath!, path.join(dir, "dub.m4a"));

  const crop = rules.cropHideHands ? "crop=iw*0.72:ih*0.72:(iw-iw*0.72)/2:0," : "";
  const sp = rules.speed;
  const vChains = seg.map((s, i) => `[0:v]trim=start=${s.s}:end=${s.e},setpts=(PTS-STARTPTS)/${sp},${crop}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p[v${i}]`);
  const aChains = useDub ? [] : seg.map((s, i) => `[0:a]atrim=start=${s.s}:end=${s.e},asetpts=PTS-STARTPTS,atempo=${sp}[a${i}]`);
  const concat = useDub
    ? `${seg.map((_, i) => `[v${i}]`).join("")}concat=n=${seg.length}:v=1:a=0[vc]`
    : `${seg.map((_, i) => `[v${i}][a${i}]`).join("")}concat=n=${seg.length}:v=1:a=1[vc][ac]`;
  let t = 0;
  const f = (x: number) => new Date(x * 1000).toISOString().slice(11, 23).replace(".", ",");
  const srt = seg.map((s, i) => { const a = t; t += (s.e - s.s) / sp; return `${i + 1}\n${f(a)} --> ${f(t)}\n${wrap(ja[i] ?? "")}\n`; }).join("\n");
  fs.writeFileSync(path.join(dir, "s.srt"), srt);
  const fontsDir = FONT_DIR.replace(/:/g, "\\:");
  const subs = `[vc]subtitles=s.srt:fontsdir='${fontsDir}':force_style='FontName=Noto Sans CJK JP,FontSize=13,Bold=1,Outline=2,MarginV=60'[vo]`;
  const graph = [...vChains, ...aChains, concat, subs].join(";");
  fs.writeFileSync(path.join(dir, "graph.txt"), graph);
  await ff(["-i", "raw.mp4", ...(useDub ? ["-i", "dub.m4a"] : []), "-filter_complex_script", "graph.txt",
    "-map", "[vo]", "-map", useDub ? "1:a" : "[ac]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
    "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", "out.mp4"], dir);
  const outPath = `${v.owner_id}/${v.id}.mp4`;
  await upload("out", outPath, path.join(dir, "out.mp4"), "video/mp4");
  await admin().from("videos").update({ output_path: outPath }).eq("id", v.id);
  await setJobs(v.id, ["render"], "done");
}

// ---------- 단계 4: 말씀 확인 → 완성 ----------
async function review(v: Video) {
  const ja = v.subs?.ja ?? [];
  const notes = json<{ ok: boolean; issues: { text: string; why: string }[] }>(await ask("claude-sonnet-5-5",
    `다음 기독교 쇼츠 자막을 검수해라. 실제로 고쳐야 하는 문제만 골라라: 성경 본문과 다른 인용, 이단·신비주의 표현, 다른 종교 비하, 사실 오류. ` +
    `문제가 아닌 것(정확함, 괜찮음, 선택적 제안)은 절대 넣지 마라. 각 이유는 한국어 한 문장. 없으면 빈 배열. ` +
    `JSON: {"ok":true/false,"issues":[{"text":"자막 원문","why":"한 문장"}]}\n${JSON.stringify(ja)}`));
  await setJobs(v.id, ["review"], "done", notes);
  await admin().from("videos").update({ status: notes.ok ? "ready" : "review", review_notes: notes }).eq("id", v.id);
  // 원본·작업 파일 정리 (저장 공간 아끼기)
  const rm = [v.raw_path, v.subs?.samplePath, v.subs?.dubPath].filter(Boolean) as string[];
  await admin().storage.from("raw").remove(rm);
  await expireOld();
}

// 완성 영상은 30일 보관 후 지움 (무료 저장 공간 1GB 대응). 영상 하나 끝날 때마다 몇 개씩 정리
export const KEEP_DAYS = 30;
async function expireOld() {
  const db = admin();
  const { data: old } = await db.from("videos").select("id,output_path").not("output_path", "is", null).lt("created_at", new Date(Date.now() - KEEP_DAYS * 864e5).toISOString()).limit(20);
  if (!old?.length) return;
  await db.storage.from("out").remove(old.map((o) => o.output_path as string));
  await db.from("videos").update({ output_path: null }).in("id", old.map((o) => o.id));
}

// 실패하면 영상은 실패로, 쓴 1편은 돌려줌
async function fail(v: Video, e: unknown) {
  const db = admin();
  const { data: cur } = await db.from("videos").select("status").eq("id", v.id).single();
  if (cur?.status === "failed") return;
  await db.from("videos").update({ status: "failed" }).eq("id", v.id);
  await db.from("jobs").update({ status: "failed", log: { error: String(e).slice(0, 500) } }).eq("video_id", v.id).neq("status", "done");
  const { data: p } = await db.from("profiles").select("credits").eq("id", v.owner_id).maybeSingle();
  if (p) await db.from("profiles").update({ credits: (p.credits ?? 0) + 1 }).eq("id", v.owner_id);
}

// 지금 해야 할 단계 (없으면 null)
export async function nextStep(videoId: string): Promise<{ step: Step; stale: boolean; running: boolean } | null> {
  const { data: jobs } = await admin().from("jobs").select("step,status,log").eq("video_id", videoId);
  for (const step of STEPS) {
    const js = (jobs ?? []).filter((j) => JOBS[step].includes(j.step));
    if (!js.length || js.every((j) => j.status === "done")) continue;
    if (js.some((j) => j.status === "failed")) return null;
    // 단계를 맡은 표시는 그 단계의 마지막 job 행에 남김 (claimedAt)
    const claim = js.find((j) => j.step === JOBS[step][JOBS[step].length - 1]);
    const at = (claim?.log as { claimedAt?: number } | null)?.claimedAt ?? 0;
    return { step, running: at > 0, stale: at > 0 && Date.now() - at > STALE_MS };
  }
  return null;
}

// 한 단계 실행. 이미 다른 함수가 돌리는 중이면 아무것도 안 함.
export async function runStep(videoId: string, step: Step): Promise<Step | null> {
  const db = admin();
  const { data: v } = await db.from("videos").select("*").eq("id", videoId).single<Video>();
  if (!v || ["ready", "review", "failed"].includes(v.status)) return null;
  const ns = await nextStep(videoId);
  if (!ns || ns.step !== step || (ns.running && !ns.stale)) return null;
  // 이 단계를 맡았다고 표시 (마지막 job 행에 claimedAt). 동시에 두 번 맡지 않게 이전 값과 비교
  const last = JOBS[step][JOBS[step].length - 1];
  const { data: row } = await db.from("jobs").select("id,log").eq("video_id", videoId).eq("step", last).single();
  const prev = (row?.log as { claimedAt?: number } | null)?.claimedAt ?? null;
  let q = db.from("jobs").update({ log: { claimedAt: Date.now() } }).eq("id", row?.id ?? "");
  q = prev === null ? q.is("log", null) : q.eq("log->>claimedAt", String(prev));
  const { data: claimed } = await q.select("id");
  await setJobs(videoId, [JOBS[step][0]], "running");
  if (!claimed?.length) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "etc-"));
  try {
    if (step === "prep") await prep(v, dir);
    else if (step === "dub") await dub(v, dir);
    else if (step === "render") await render(v, dir);
    else await review(v);
  } catch (e) {
    console.error("pipeline", videoId, step, e);
    await fail(v, e);
    return null;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const i = STEPS.indexOf(step);
  return i < STEPS.length - 1 ? STEPS[i + 1] : null;
}

export async function trigger(origin: string, id: string, step: Step) {
  // 다음 함수는 받자마자 202로 답하므로 오래 기다리지 않음
  await fetch(`${origin}/api/process`, { method: "POST", headers: { "content-type": "application/json", "x-etc-key": internalKey() }, body: JSON.stringify({ id, step }) }).catch((e) => console.error("trigger", e));
}
