import { json } from "../../lib/json.js";
// 每個 /api 請求都要帶 Authorization: Bearer <通行碼>
export async function onRequest({ request, env, next }) {
  // 本機測試站（.dev.vars 設 DEV_NO_AUTH=1，而且網址是 localhost）不用通行碼；正式站永遠要
  const host = new URL(request.url).hostname;
  if (env.DEV_NO_AUTH === "1" && (host === "localhost" || host === "127.0.0.1")) return next();
  const want = env.APP_PASSCODE;
  if (!want) return json({ error: "server_not_configured" }, 500);
  const got = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!safeEqual(got, want)) return json({ error: "unauthorized" }, 401);
  return next();
}
function safeEqual(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}
