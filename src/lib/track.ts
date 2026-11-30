"use client";
// 퍼널 이벤트 기록 (Supabase events 테이블). 익명 방문자도 브라우저별 id로 추적.
export function anonId() {
  try { let a = localStorage.getItem("etc-aid"); if (!a) { a = crypto.randomUUID(); localStorage.setItem("etc-aid", a); } return a; } catch { return "na"; }
}
export function track(name: string, props: Record<string, unknown> = {}) {
  try {
    const body = JSON.stringify({ name, props: { ...props, path: location.pathname, ref: document.referrer || undefined, mobile: matchMedia("(max-width: 640px)").matches }, aid: anonId() });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, keepalive: true });
  } catch {}
}
