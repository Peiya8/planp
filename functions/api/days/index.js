import { json } from "../../../lib/json.js";
import { isMulti } from "../../../lib/multi.js";
// GET /api/days → 所有 day 物件的陣列（multi 模式：[{date, c: 密文}]，在手機上解開）
export async function onRequestGet({ env, data }) {
  if (isMulti(env)) {
    const { results } = await env.DB.prepare("SELECT date, body FROM udays WHERE user_id = ?1 ORDER BY date").bind(data.uid).all();
    return json(results.map(r => ({ date: r.date, c: r.body })));
  }
  const { results } = await env.DB.prepare("SELECT body FROM days ORDER BY date").all();
  return json(results.map(r => JSON.parse(r.body)));
}
