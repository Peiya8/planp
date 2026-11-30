import { json } from "../../lib/json.js";
import { isMulti, safeEqual, bearer, userFromToken } from "../../lib/multi.js";
// 兩種模式（看環境變數 MODE）：
// - 一般（自己部署的那一份）：每個 /api 請求都要 Authorization: Bearer <通行碼>
// - multi（Plan P 測試站）：每個人自己的帳號；Bearer 是登入後拿到的 token，/api/auth/* 不用登入
export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);
  if (url.pathname === "/api/mode") return json({ mode: isMulti(env) ? "multi" : "single" });
  if (isMulti(env)) {
    if (url.pathname.startsWith("/api/auth/")) return next();
    const u = await userFromToken(env, bearer(request));
    if (!u) return json({ error: "unauthorized" }, 401);
    ctx.data.uid = u.uid; ctx.data.name = u.name;
    return next();
  }
  // 本機測試站（.dev.vars 設 DEV_NO_AUTH=1，而且網址是 localhost）不用通行碼；正式站永遠要
  const host = url.hostname;
  if (env.DEV_NO_AUTH === "1" && (host === "localhost" || host === "127.0.0.1")) return next();
  const want = env.APP_PASSCODE;
  if (!want) return json({ error: "server_not_configured" }, 500);
  if (!safeEqual(bearer(request), want)) return json({ error: "unauthorized" }, 401);
  return next();
}
