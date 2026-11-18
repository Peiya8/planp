import { json } from "../../../lib/json.js";
// PUT /api/days/:date → 整筆覆寫一天
export async function onRequestPut({ params, request, env }) {
  const date = params.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: "bad_date" }, 400);
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "bad_body" }, 400);
  body.date = date;
  const text = JSON.stringify(body);
  if (text.length > 200000) return json({ error: "too_large" }, 413);
  await env.DB.prepare(
    "INSERT INTO days (date, body, updated_at) VALUES (?1, ?2, ?3) " +
    "ON CONFLICT(date) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at"
  ).bind(date, text, Date.now()).run();
  return json({ ok: true });
}
