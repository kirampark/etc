import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase";
const ALLOWED = new Set(["landing_view", "hero_submit", "chat_start", "chat_message", "rec_shown", "rec_accept", "types_view", "type_pick", "script_ready", "script_edit", "prayer_start", "prayer_skip", "mode_pick", "prepare_view", "file_pick", "upload_start", "upload_done", "upload_fail", "login_view", "login_sent", "video_ready_view", "download_click", "title_copy", "shrink_start", "plan_view", "plan_waitlist", "contact", "together_view", "post_create", "post_pray", "login_google", "login_fail", "signup_done", "login_done"]);
export async function POST(req: Request) {
  try {
    const { name, props, aid } = await req.json();
    if (!ALLOWED.has(name)) return new Response(null, { status: 204 });
    const admin = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || "");
    if (JSON.stringify(props ?? {}).length > 4000) return new Response(null, { status: 204 });
    await admin.from("events").insert({ name, props, anon_id: String(aid).slice(0, 64) });
  } catch {}
  return new Response(null, { status: 204 });
}
