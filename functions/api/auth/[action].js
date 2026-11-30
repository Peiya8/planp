import { json } from "../../../lib/json.js";
import { isMulti, sha256hex, randToken, safeEqual, nameKey, isB64, bearer, userFromToken, newSession } from "../../../lib/multi.js";
// Plan P 測試站的帳號（POST /api/auth/<action>）
// 密語和救援碼都不會送到伺服器：手機先算出「登入用的值」(auth) 和「開鎖用的鑰匙」，
// 伺服器只存 auth 的雜湊，和「被鎖住的資料鑰匙」(wrapped)。所以伺服器（和 Peiya）解不開內容。
const LOCK_FAILS = 8, LOCK_MS = 15 * 60e3;
const bad = (code, status = 400) => json({ error: code }, status);

export async function onRequestPost({ params, request, env }) {
  if (!isMulti(env)) return bad("not_found", 404);
  let b;
  try { b = await request.json(); } catch { return bad("bad_json"); }
  if (!b || typeof b !== "object") return bad("bad_body");
  const a = params.action;

  // 登入前先拿 salt（沒有這個帳號也回一個固定的假 salt，不透露帳號存不存在）
  if (a === "start") {
    const nk = nameKey(b.name); if (!nk) return bad("bad_name");
    const u = await env.DB.prepare("SELECT salt FROM users WHERE name_key = ?1").bind(nk).first();
    if (u) return json({ salt: u.salt });
    const h = await sha256hex("fake-salt:" + nk + ":" + (env.INVITE_CODE || ""));
    return json({ salt: btoa(String.fromCharCode(...h.slice(0, 32).match(/../g).map(x => parseInt(x, 16)))) });
  }

  if (a === "signup") {
    if (!env.INVITE_CODE) return bad("server_not_configured", 500);
    const inv = typeof b.invite === "string" ? b.invite.normalize("NFKC").trim().toLowerCase() : "";
    if (!safeEqual(inv, env.INVITE_CODE.trim().toLowerCase())) return bad("bad_invite", 403);
    const nk = nameKey(b.name); if (!nk) return bad("bad_name");
    if (![b.salt, b.auth, b.wrapped, b.recAuth, b.recWrapped].every(x => isB64(x))) return bad("bad_body");
    const exists = await env.DB.prepare("SELECT 1 FROM users WHERE name_key = ?1").bind(nk).first();
    if (exists) return bad("name_taken", 409);
    const id = randToken(12);
    await env.DB.prepare(
      "INSERT INTO users (id, name, name_key, salt, auth_hash, wrapped, rec_hash, rec_wrapped, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)"
    ).bind(id, b.name.normalize("NFKC").trim(), nk, b.salt, await sha256hex(b.auth), b.wrapped, await sha256hex(b.recAuth), b.recWrapped, Date.now()).run();
    return json({ token: await newSession(env, id), name: b.name.normalize("NFKC").trim() });
  }

  // 用密語登入（auth）或用救援碼（recAuth）
  if (a === "login" || a === "recover") {
    const nk = nameKey(b.name); if (!nk) return bad("bad_login", 401);
    const val = a === "login" ? b.auth : b.recAuth;
    if (!isB64(val)) return bad("bad_body");
    const u = await env.DB.prepare("SELECT * FROM users WHERE name_key = ?1").bind(nk).first();
    if (!u) return bad("bad_login", 401);
    const now = Date.now();
    if (u.lock_until > now) return json({ error: "locked", wait: Math.ceil((u.lock_until - now) / 60000) }, 429);
    const ok = safeEqual(await sha256hex(val), a === "login" ? u.auth_hash : u.rec_hash);
    if (!ok) {
      const f = u.fails + 1;
      await env.DB.prepare("UPDATE users SET fails = ?1, lock_until = ?2 WHERE id = ?3")
        .bind(f >= LOCK_FAILS ? 0 : f, f >= LOCK_FAILS ? now + LOCK_MS : 0, u.id).run();
      return bad("bad_login", 401);
    }
    if (u.fails) await env.DB.prepare("UPDATE users SET fails = 0 WHERE id = ?1").bind(u.id).run();
    const token = await newSession(env, u.id);
    return json(a === "login" ? { token, name: u.name, wrapped: u.wrapped } : { token, name: u.name, recWrapped: u.rec_wrapped });
  }

  // 以下要先登入
  const tok = bearer(request), me = await userFromToken(env, tok);
  if (!me) return bad("unauthorized", 401);

  // 換密語（用救援碼救回之後，或在設定裡換）：其他裝置會被登出
  if (a === "repass") {
    if (![b.salt, b.auth, b.wrapped].every(x => isB64(x))) return bad("bad_body");
    await env.DB.prepare("UPDATE users SET salt = ?1, auth_hash = ?2, wrapped = ?3, fails = 0, lock_until = 0 WHERE id = ?4")
      .bind(b.salt, await sha256hex(b.auth), b.wrapped, me.uid).run();
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?1 AND token_hash != ?2").bind(me.uid, await sha256hex(tok)).run();
    return json({ ok: true });
  }
  if (a === "logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?1").bind(await sha256hex(tok)).run();
    return json({ ok: true });
  }
  // 刪除帳號：資料、設定、登入全部刪掉（回饋保留，但拿掉帳號）
  if (a === "delete") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM udays WHERE user_id = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM usettings WHERE user_id = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM sessions WHERE user_id = ?1").bind(me.uid),
      env.DB.prepare("UPDATE feedback SET user_id = NULL, name = NULL WHERE user_id = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM users WHERE id = ?1").bind(me.uid),
    ]);
    return json({ ok: true });
  }
  return bad("not_found", 404);
}
