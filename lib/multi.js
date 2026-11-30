// Plan P 測試站（MODE=multi）用的小工具
const enc = new TextEncoder();
export const isMulti = env => env.MODE === "multi";
export async function sha256hex(s) {
  const h = await crypto.subtle.digest("SHA-256", typeof s === "string" ? enc.encode(s) : s);
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export function randToken(n = 32) {
  const u = crypto.getRandomValues(new Uint8Array(n));
  return btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function safeEqual(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}
// 帳號名稱：不分大小寫、全形半形視為一樣；1–30 個字
export function nameKey(n) {
  if (typeof n !== "string") return "";
  const s = n.normalize("NFKC").trim().toLowerCase();
  return s.length >= 1 && s.length <= 30 ? s : "";
}
export const isB64 = (s, max = 2000) => typeof s === "string" && s.length > 0 && s.length <= max && /^[A-Za-z0-9+/=_-]+$/.test(s);
export const bearer = req => (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
export async function userFromToken(env, tok) {
  if (!tok || tok.length > 100) return null;
  return await env.DB.prepare(
    "SELECT s.user_id AS uid, u.name AS name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?1"
  ).bind(await sha256hex(tok)).first();
}
export async function newSession(env, uid) {
  const token = randToken(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?1, ?2, ?3)")
    .bind(await sha256hex(token), uid, Date.now()).run();
  return token;
}
