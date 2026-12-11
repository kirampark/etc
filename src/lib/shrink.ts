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

// 버튼을 누른 그 순간(사용자 제스처 안에서) 영상·오디오를 미리 열어 둬야
// 아이폰 사파리 등에서 소리 있는 재생이 막히지 않음. await 전에 동기로 부를 것.
export type Primed = { v: HTMLVideoElement; ac: AudioContext; src: MediaElementAudioSourceNode; url: string };
export function primeShrink(file: File): Primed {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.src = url; v.playsInline = true; v.preload = "auto";
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ac = new AC();
  const src = ac.createMediaElementSource(v); // 소리는 스피커로 안 나감
  ac.resume().catch(() => {});
  v.play().then(() => v.pause()).catch(() => {});
  return { v, ac, src, url };
}

export async function shrinkVideo(file: File, onProgress: (p: number) => void, primed?: Primed): Promise<File> {
  const mime = pickMime();
  const { v, ac, src, url } = primed ?? primeShrink(file);
  if (v.readyState < 1) await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error("load")); });
  v.pause(); v.currentTime = 0;
  const duration = isFinite(v.duration) && v.duration > 0 ? v.duration : await videoDuration(file);
  const long = 1280;
  const scale = Math.min(1, long / Math.max(v.videoWidth, v.videoHeight));
  const w = Math.round((v.videoWidth * scale) / 2) * 2, h = Math.round((v.videoHeight * scale) / 2) * 2;
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const dest = ac.createMediaStreamDestination();
  src.connect(dest);

  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const audioBps = 128_000;
  const videoBps = Math.max(1_200_000, Math.min(4_000_000, Math.floor(((UPLOAD_LIMIT * 0.9 * 8) / Math.max(duration, 1)) - audioBps)));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: videoBps, audioBitsPerSecond: audioBps });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((r) => { rec.onstop = () => r(); });

  // 화면 그리기: 탭이 가려져도 멈추지 않게 타이머로 (rAF는 백그라운드에서 멈춤)
  const draw = () => { ctx.drawImage(v, 0, 0, w, h); if (duration) onProgress(Math.min(99, Math.round((v.currentTime / duration) * 100))); };
  const timer = setInterval(draw, 33);
  await ac.resume().catch(() => {});
  rec.start(1000);
  draw();
  try {
    await v.play();
    // 15초 동안 재생 위치가 안 움직이면 실패로 처리 (재생이 막힌 경우)
    await new Promise<void>((res, rej) => {
      let last = -1, still = 0;
      const watch = setInterval(() => {
        if (v.ended) { clearInterval(watch); res(); return; }
        if (v.currentTime === last) { if (++still >= 15) { clearInterval(watch); rej(new Error("stalled")); } } else { still = 0; last = v.currentTime; }
      }, 1000);
      v.onended = () => { clearInterval(watch); res(); };
    });
  } finally {
    clearInterval(timer);
    if (rec.state !== "inactive") rec.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    ac.close().catch(() => {}); URL.revokeObjectURL(url);
  }
  onProgress(100);
  const type = mime.split(";")[0];
  return new File(chunks, `shrunk.${type.includes("mp4") ? "mp4" : "webm"}`, { type });
}
