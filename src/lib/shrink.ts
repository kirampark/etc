// 큰 영상을 브라우저에서 줄여서 올리기 (저장소 1개 파일 50MB 제한 대응)
// 영상을 한 번 재생하면서 캔버스+오디오를 다시 녹화한다. 영상 길이만큼 시간이 걸린다.
export const UPLOAD_LIMIT = 48 * 1024 * 1024;
export const MAX_SECONDS = 180;

export async function videoDuration(file: File): Promise<number> {
  const v = document.createElement("video");
  v.preload = "metadata"; v.muted = true; v.src = URL.createObjectURL(file);
  try {
    await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error("meta")); });
    if (!isFinite(v.duration)) { // 일부 파일은 끝까지 가봐야 길이가 나옴
      v.currentTime = 1e9; await new Promise((r) => { v.ontimeupdate = r; setTimeout(r, 3000); });
    }
    return isFinite(v.duration) ? v.duration : 0;
  } finally { URL.revokeObjectURL(v.src); }
}

function pickMime() {
  const c = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return c.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) || "";
}

export function canShrink() {
  return typeof MediaRecorder !== "undefined" && !!pickMime() && typeof HTMLCanvasElement.prototype.captureStream === "function";
}

export async function shrinkVideo(file: File, onProgress: (p: number) => void): Promise<File> {
  const mime = pickMime();
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.src = url; v.playsInline = true; v.preload = "auto";
  await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error("load")); });
  const duration = isFinite(v.duration) && v.duration > 0 ? v.duration : await videoDuration(file);
  const long = 1280;
  const scale = Math.min(1, long / Math.max(v.videoWidth, v.videoHeight));
  const w = Math.round((v.videoWidth * scale) / 2) * 2, h = Math.round((v.videoHeight * scale) / 2) * 2;
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ac = new AC();
  const src = ac.createMediaElementSource(v);
  const dest = ac.createMediaStreamDestination();
  src.connect(dest); // 스피커로는 안 나감

  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const audioBps = 128_000;
  const videoBps = Math.max(1_200_000, Math.min(4_000_000, Math.floor(((UPLOAD_LIMIT * 0.9 * 8) / Math.max(duration, 1)) - audioBps)));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: videoBps, audioBitsPerSecond: audioBps });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise<void>((r) => { rec.onstop = () => r(); });

  let raf = 0;
  const draw = () => { ctx.drawImage(v, 0, 0, w, h); if (duration) onProgress(Math.min(99, Math.round((v.currentTime / duration) * 100))); raf = requestAnimationFrame(draw); };
  await ac.resume();
  rec.start(1000);
  draw();
  await v.play();
  await new Promise<void>((r) => { v.onended = () => r(); });
  cancelAnimationFrame(raf);
  rec.stop(); await stopped;
  stream.getTracks().forEach((t) => t.stop());
  ac.close(); URL.revokeObjectURL(url);
  onProgress(100);
  const type = mime.split(";")[0];
  return new File(chunks, `shrunk.${type.includes("mp4") ? "mp4" : "webm"}`, { type });
}
