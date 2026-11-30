import { json } from "../../lib/json.js";
import { isMulti } from "../../lib/multi.js";
// POST /api/feedback {text} → 存一則回饋（只有 Plan P 測試站有；不加密，畫面上有寫清楚）
export async function onRequestPost({ request, env, data }) {
  if (!isMulti(env)) return json({ error: "not_found" }, 404);
  let b;
  try { b = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  const text = b && typeof b.text === "string" ? b.text.trim() : "";
  if (!text || text.length > 5000) return json({ error: "bad_body" }, 400);
  await env.DB.prepare("INSERT INTO feedback (user_id, name, text, created_at) VALUES (?1, ?2, ?3, ?4)")
    .bind(data.uid, data.name, text, Date.now()).run();
  return json({ ok: true });
}
