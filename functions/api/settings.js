import { json } from "../../lib/json.js";
// App 設定（例如自訂的心情／身體標籤），整包存一筆
export async function onRequestGet({ env }) {
  const row = await env.DB.prepare("SELECT body FROM settings WHERE key = 'app'").first();
  return json(row ? JSON.parse(row.body) : {});
}
export async function onRequestPut({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "bad_body" }, 400);
  const text = JSON.stringify(body);
  if (text.length > 200000) return json({ error: "too_large" }, 413);
  await env.DB.prepare(
    "INSERT INTO settings (key, body, updated_at) VALUES ('app', ?1, ?2) " +
    "ON CONFLICT(key) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at"
  ).bind(text, Date.now()).run();
  return json({ ok: true });
}
