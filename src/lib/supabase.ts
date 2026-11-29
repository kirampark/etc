import { createBrowserClient } from "@supabase/ssr";
// URL은 공개값. anon 키는 Vercel 환경변수 NEXT_PUBLIC_SUPABASE_ANON_KEY (토니가 입력)
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://jvzwjevnhebghpzspjlx.supabase.co";
export function supabaseBrowser() {
  return createBrowserClient(SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "");
}
