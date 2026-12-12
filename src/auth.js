// Auth anónima: sesión de device (v3/snToken → v8/active) + trial gratuito (v2/getFree).
// No pide credenciales; cada "Ingresar" crea un device nuevo con 3 días de trial.
import { needConsts, hasConsts } from "./consts.js";
import { md5Hex, hexToBytes, bytesToHex, utf8Decode } from "./crypto.js";
import { call, PortalError } from "./portal.js";
import { newSession, sessionFromScalar } from "./session.js";
import { relayMode, setRelayMode, clearRelayMode, directRetryDue } from "./relay/mode.js";

let _cached = null;

function log(...args) {
  try { const k = globalThis.kino; if (k && typeof k.log === "function") k.log(...args); } catch (_) {}
}

function store() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}

const STORE_KEY = "tltv:session";

function loadStored() {
  const st = store();
  if (!st) return null;
  try {
    const o = JSON.parse(st.get(STORE_KEY) || "null");
    if (!o || !o.scalar || !o.userToken) return null;
    const sess = sessionFromScalar(hexToBytes(o.scalar));
    sess.userToken = o.userToken;
    sess.userId = o.userId || "";
    sess.sn = o.sn || "";
    sess.meta = o.meta || null;
    return sess;
  } catch (_) { return null; }
}

function saveStored(sess) {
  const st = store();
  if (!st) return;
  try {
    st.set(STORE_KEY, JSON.stringify({
      scalar: bytesToHex(sess.scalar), sn: sess.sn,
      userToken: sess.userToken, userId: sess.userId, meta: sess.meta || null,
    }));
  } catch (_) {}
}

function stale(sess, now = Date.now()) {
  return !sess.meta || (sess.meta.tokenExp > 0 && now >= sess.meta.tokenExp);
}

export function hasSession() {
  if (!hasConsts()) return false;
  if (_cached && !stale(_cached)) return true;
  const s = loadStored();
  return !!(s && !stale(s));
}

function jwtPayload(token) {
  const seg = String(token || "").split(".")[1] || "";
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const out = [];
  let val = 0, bits = 0;
  for (const c of seg) {
    const i = A.indexOf(c);
    if (i < 0) continue;
    val = ((val << 6) | i) & 0xffffff;
    bits += 6;
    if (bits >= 8) { bits -= 8; out.push((val >> bits) & 255); }
  }
  try { return JSON.parse(utf8Decode(Uint8Array.from(out))); } catch (_) { return null; }
}

export function accountMeta(data, now = Date.now()) {
  const jwt = jwtPayload(data.jwtToken);
  let auths = data.authInfoList;
  if (typeof auths === "string") { try { auths = JSON.parse(auths); } catch (_) { auths = []; } }
  const until = (Array.isArray(auths) ? auths : [])
    .filter((a) => a && String(a.status) === "1" && a.invalidTime)
    .map((a) => String(a.invalidTime)).sort().pop();
  const days = Number(data.remainingDays);
  return {
    loginAt: now,
    tokenExp: jwt && Number(jwt.exp) > 0 ? Number(jwt.exp) * 1000 : 0,
    remainingDays: Number.isFinite(days) ? days : null,
    memberUntil: until || "",
    getFreeAuthFlag: data.getFreeAuthFlag || "no",
    getFreeAuthDays: data.getFreeAuthDays || "",
    hasFreeAuth: data.hasFreeAuth || "0",
  };
}

export function membershipExpired(meta, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(meta?.memberUntil || ""));
  if (m) return now >= new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  const days = meta?.remainingDays;
  if (typeof days === "number" && Number.isFinite(days) && meta.loginAt) return now >= meta.loginAt + days * 86400000;
  return false;
}

export function canActivateTrial(meta) {
  return meta?.getFreeAuthFlag === "yes" && meta?.hasFreeAuth !== "1";
}

export function daysLeft(meta, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(meta?.memberUntil || ""));
  let end = null;
  if (m) end = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  else if (typeof meta?.remainingDays === "number" && Number.isFinite(meta.remainingDays) && meta.loginAt) end = meta.loginAt + meta.remainingDays * 86400000;
  return end === null ? null : Math.max(0, Math.ceil((end - now) / 86400000));
}

// ── helpers ──

function randHex(n) {
  const rb = globalThis.kino && globalThis.kino.crypto && globalThis.kino.crypto.randomBytes;
  if (typeof rb === "function") {
    const h = String(rb(n)).toLowerCase().replace(/[^0-9a-f]/g, "");
    if (h.length >= n * 2) return h.slice(0, n * 2);
  }
  let s = "";
  for (let i = 0; i < n * 2; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}
function randMac() { return randHex(6).match(/.{2}/g).join(":"); }

// ── sesión anónima ──

async function anonSession({ fetchImpl } = {}) {
  const sess = newSession();
  const fp = { sn: "", androidId: randHex(8), cpuId: randHex(8), serialNumber: randHex(8), etheMac: randMac(), wifiMac: randMac() };
  const tokData = (await call(sess, "v3/snToken", fp, { authed: false, fetchImpl })).data || {};
  const snTok = tokData.snToken;
  if (!snTok) throw Object.assign(new Error("TeleLatino no devolvió snToken"), { code: "no_token" });
  const sn = (tokData.sn || md5Hex(snTok + needConsts().salt)).toLowerCase();
  sess.sn = sn;
  const act = (await call(sess, "v8/active", {
    snToken: snTok, authVersion: "", authCode: "", preCode: "", macAddr: randMac(),
    reserve1: "", openNum: 4, channel: "default", matadata: "", signdata: "", sn,
  }, { authed: false, fetchImpl })).data || {};
  sess.userToken = act.userToken || "";
  sess.userId = act.userId || "";
  sess.meta = accountMeta(act);
  if (!sess.userToken) throw Object.assign(new Error("TeleLatino no devolvió sesión"), { code: "no_token" });
  log("anon: active ok", { userId: sess.userId, free: act.getFreeAuthFlag });
  return sess;
}

// ── modo relay ──

// Falla de red/HTML/5xx del portal: NO activa el relay (no es un bloqueo).
function isTransport(e) { return /^(http|decode|transport)/.test(String(e && e.returnCode)); }

/** La activación directa falló por el portal (portal100024/200001, sin token, getFree negado, error del portal), no por red. */
export function shouldRelay(e) {
  if (!e) return false;
  if (e.code === "no_token" || e.code === "getfree_denied") return true;
  return e instanceof PortalError && !isTransport(e);
}

/** ¿Las llamadas de contenido van por el relay? (modo guardado y sin sesión directa válida) */
export const inRelay = () => !!relayMode() && !hasSession();

/**
 * Sesión directa o relay. → { sess } | { relay: true }. Directo primero; en modo relay solo reintenta directo pasado
 * retryAt (si funciona se borra el modo), o ya con `direct` (Reintentar de la persona). Los errores de red se relanzan (no activan el relay).
 */
export async function connect({ fetchImpl, direct = false } = {}) {
  let sess = await getSession({ fetchImpl });
  if (sess && !membershipExpired(sess.meta)) { clearRelayMode(); return { sess }; }
  if (!direct && relayMode() && !directRetryDue()) return { relay: true };
  resetSession();
  try {
    sess = await activate({ fetchImpl });
    clearRelayMode();
    return { sess };
  } catch (e) {
    if (!shouldRelay(e)) throw e;
    setRelayMode();
    log("relay: activación directa falló", e && (e.code || e.returnCode));
    return { relay: true };
  }
}

// ── API pública ──

export async function getSession({ fetchImpl } = {}) {
  if (_cached && !stale(_cached)) return _cached;
  const stored = loadStored();
  if (stored && !stale(stored)) { _cached = stored; return stored; }
  if (stored) {
    try {
      const hd = (await call(stored, "v5/heartbeat", {}, { fetchImpl })).data || {};
      if (hd.userToken) {
        stored.userToken = hd.userToken;
        stored.meta = { ...(stored.meta || {}), loginAt: (stored.meta || {}).loginAt || Date.now(), tokenExp: Date.now() + (Number(hd.availableTime) || 28800) * 1000 };
        _cached = stored;
        saveStored(stored);
        return stored;
      }
    } catch (_) {}
  }
  return null;
}

export async function activate({ fetchImpl } = {}) {
  const sess = await anonSession({ fetchImpl });
  if (canActivateTrial(sess.meta)) {
    try {
      await call(sess, "v2/getFree", { portalCode: needConsts().portalCode }, { fetchImpl });
    } catch (e) {
      if (e instanceof PortalError && !isTransport(e)) e.code = "getfree_denied"; // getFree negado → relay
      throw e;
    }
    const auth = (await call(sess, "v9/getAuthInfo", { type: "1", lang: "en" }, { fetchImpl })).data || {};
    sess.meta = { ...sess.meta, ...accountMeta(auth) };
    log("activate: trial ok", { days: sess.meta.remainingDays });
  }
  _cached = sess;
  saveStored(sess);
  return sess;
}

export function resetSession() {
  _cached = null;
  const st = store();
  if (st && typeof st.remove === "function") { try { st.remove(STORE_KEY); } catch (_) {} }
}

function isExpired(e) {
  if (!(e instanceof PortalError)) return false;
  const code = String(e.returnCode == null ? "" : e.returnCode);
  const msg = String(e.message || "") + String(e.detail || "");
  return code.startsWith("aaa") || msg.includes("登录");
}

export async function withAuth(fn, { fetchImpl } = {}) {
  if (inRelay()) throw Object.assign(new Error("TeleLatino TV: no disponible en modo alterno"), { code: "unavailable", relayOnly: true });
  let sess = await getSession({ fetchImpl });
  if (!sess || membershipExpired(sess.meta)) {
    resetSession();
    sess = await activate({ fetchImpl });
  }
  try {
    return await fn(sess);
  } catch (e) {
    if (!isExpired(e)) throw e;
    resetSession();
    const fresh = await activate({ fetchImpl });
    return await fn(fresh);
  }
}
