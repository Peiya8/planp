import { json } from "../../../lib/json.js";
// GET /api/days → 所有 day 物件的陣列
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare("SELECT body FROM days ORDER BY date").all();
  return json(results.map(r => JSON.parse(r.body)));
}
