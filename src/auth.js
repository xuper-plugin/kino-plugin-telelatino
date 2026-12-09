// Login de TeleLatino con la cuenta que la persona guarda desde la pantalla del plugin
// (settings email/password) + cache de sesión + re-login automático.
import { PWD_SALT } from "./constants.js";
import { md5Hex, hexToBytes, bytesToHex, utf8Decode } from "./crypto.js";
import { call, PortalError } from "./portal.js";
import { newSession, sessionFromScalar } from "./session.js";

let _cached = null;

function cfg(key) {
  const c = globalThis.kino && globalThis.kino.config;
  const v = c && typeof c.get === "function" ? c.get(key) : undefined;
  return typeof v === "string" ? v.trim() : "";
}

function authError(msg) {
  const k = globalThis.kino;
  if (k && typeof k.error === "function") return k.error("auth_required", msg);
  const e = new Error(msg);
  e.code = "auth_required";
  return e;
}

export function credentials() {
  const email = cfg("email");
  const password = cfg("password");
  // Kino ya bloquea el plugin si los settings `required` están vacíos; esto cubre
  // una llamada directa sin configurar y deja un error de auth claro.
  if (!email || !password) throw authError("Inicia sesión en la pantalla de TeleLatino");
  return { email, password };
}

export function loginBean({ email, password } = credentials()) {
  return {
    accountType: "2",
    areaCode: "",
    channel: "default",
    macAddr: "02:00:00:00:00:00",
    matadata: "", // (sic) así lo espera el portal
    password: md5Hex(password + PWD_SALT),
    signdata: "",
    type: "1",
    userName: email,
    verificationCode: "",
    verificationToken: "",
  };
}

// Payload de un JWT (base64url) sin verificar: solo leemos su `exp`.
function jwtPayload(token) {
  const seg = String(token || "").split(".")[1] || "";
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const out = [];
  let val = 0;
  let bits = 0;
  for (const c of seg) {
    const i = A.indexOf(c);
    if (i < 0) continue;
    val = ((val << 6) | i) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((val >> bits) & 255);
    }
  }
  try {
    return JSON.parse(utf8Decode(Uint8Array.from(out)));
  } catch (_) {
    return null;
  }
}

// Lo que la pantalla muestra de la cuenta: vida del token y de la membresía.
export function accountMeta(data, now = Date.now()) {
  const jwt = jwtPayload(data.jwtToken);
  let auths = data.authInfoList;
  if (typeof auths === "string") {
    try {
      auths = JSON.parse(auths);
    } catch (_) {
      auths = [];
    }
  }
  const until = (Array.isArray(auths) ? auths : [])
    .filter((a) => a && String(a.status) === "1" && a.invalidTime)
    .map((a) => String(a.invalidTime))
    .sort()
    .pop();
  const days = Number(data.remainingDays);
  return {
    loginAt: now,
    tokenExp: jwt && Number(jwt.exp) > 0 ? Number(jwt.exp) * 1000 : 0,
    remainingDays: Number.isFinite(days) ? days : null,
    memberUntil: until || "",
  };
}

export async function login(sess, { fetchImpl, creds } = {}) {
  const ans = await call(sess, "v8/login", loginBean(creds), { authed: false, fetchImpl });
  const data = ans.data || {};
  if (!data.userToken) throw new Error("login TeleLatino: el portal no devolvió userToken");
  sess.userToken = data.userToken;
  sess.userId = data.userId || "";
  sess.meta = accountMeta(data);
  return sess;
}

export async function sendEmailCode(email, { fetchImpl } = {}) {
  await call(newSession(), "v2/sendEmailVerifyCode", { email }, { authed: false, fetchImpl });
}

export async function registerByEmail(email, code, password, { fetchImpl } = {}) {
  const sess = newSession();
  const ans = await call(sess, "v2/bindEmail", {
    email,
    verifyCode: code,
    password: md5Hex(password + PWD_SALT),
  }, { authed: false, fetchImpl });
  const data = ans.data || {};
  if (!data.userToken) throw new Error("El portal no devolvió sesión tras el registro");
  sess.userToken = data.userToken;
  sess.userId = data.userId || "";
  sess.meta = accountMeta(data);
  _cached = null;
  saveStored(sess, email);
  return { email, ...sess.meta };
}

function store() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}

// Clave de sesión ligada a la cuenta: cambiar el correo en Ajustes no reutiliza
// la sesión de la cuenta anterior (los settings no borran kino.storage).
function storeKey(email = cfg("email")) {
  return email ? "tl:session:" + md5Hex(email) : null;
}

function loadStored() {
  const st = store();
  const key = storeKey();
  if (!st || !key) return null;
  try {
    const raw = st.get(key);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || typeof o.scalar !== "string" || !o.userToken) return null;
    const sess = sessionFromScalar(hexToBytes(o.scalar));
    sess.userToken = o.userToken;
    sess.userId = o.userId || "";
    sess.meta = o.meta || null;
    return sess;
  } catch (_) {
    return null;
  }
}

function saveStored(sess, email) {
  const st = store();
  const key = storeKey(email);
  if (!st || !key) return;
  try {
    st.set(
      key,
      JSON.stringify({
        scalar: bytesToHex(sess.scalar),
        userToken: sess.userToken,
        userId: sess.userId,
        meta: sess.meta || null,
      }),
    );
  } catch (_) {
    // storage no disponible: seguimos solo con _cached
  }
}

// Token vencido (o sesión guardada por una versión sin `meta`): login automático otra vez.
function stale(sess, now = Date.now()) {
  return !sess.meta || (sess.meta.tokenExp > 0 && now >= sess.meta.tokenExp);
}

export async function getSession({ fetchImpl } = {}) {
  if (_cached && !stale(_cached)) return _cached;
  const stored = loadStored();
  if (stored && !stale(stored)) {
    _cached = stored;
    return stored;
  }
  const sess = await login(newSession(), { fetchImpl });
  _cached = sess;
  saveStored(sess);
  return sess;
}

// Login desde la pantalla, con lo que la persona escribió (todavía no está en kino.config).
export async function signIn(email, password, { fetchImpl } = {}) {
  const sess = await login(newSession(), { fetchImpl, creds: { email, password } });
  _cached = null; // el siguiente getSession lee esta sesión ya con el correo nuevo en config
  saveStored(sess, email);
  return { email, ...sess.meta };
}

// La cuenta guardada para la pantalla, o null sin credenciales. Hace login si hace falta.
export async function account({ fetchImpl } = {}) {
  if (!cfg("email") || !cfg("password")) return null;
  const sess = await getSession({ fetchImpl });
  return { email: cfg("email"), ...sess.meta };
}

export function resetSession() {
  _cached = null;
  const st = store();
  const key = storeKey();
  if (st && key && typeof st.remove === "function") {
    try {
      st.remove(key);
    } catch (_) {
      // ignorar
    }
  }
}

function isExpired(e) {
  if (!(e instanceof PortalError)) return false;
  const code = String(e.returnCode == null ? "" : e.returnCode);
  const msg = String(e.message || "") + String(e.detail || "");
  return code.startsWith("aaa") || msg.includes("登录");
}

export async function withAuth(fn, { fetchImpl } = {}) {
  const sess = await getSession({ fetchImpl });
  try {
    return await fn(sess);
  } catch (e) {
    if (!isExpired(e)) throw e;
    resetSession();
    const fresh = await getSession({ fetchImpl });
    return await fn(fresh);
  }
}
