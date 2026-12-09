// Login de TeleLatino con la cuenta que la persona guarda desde la pantalla del plugin
// (settings email/password) + cache de sesión + re-login automático.
import { PWD_SALT } from "./constants.js";

// Dominios aceptados por el portal (de getEmailSuffix, 2026-12-09). Hardcoded: raramente cambia.
const ACCEPTED_DOMAINS = new Set([
  "@gmail.com","@gmail.com.br","@hotmail.com","@hotmail.com.br","@outlook.com","@outlook.com.br",
  "@live.com","@uol.com.br","@bol.com.br","@yahoo.com","@yahoo.com.br","@ymail.com",
  "@globomail.com","@msn.com","@aol.com","@live.cl","@hotmail.cl","@outlook.es",
  "@outlook.com.mx","@outlook.com.ar","@outlook.com.pe","@outlook.com.co","@outlook.cl",
  "@hotmail.br","@hotmail.es","@hotmail.com.mx","@hotmail.com.ar","@hotmail.com.pe",
  "@hotmail.com.co","@yahoo.es","@yahoo.com.mx","@yahoo.com.ar","@yahoo.com.pe",
  "@yahoo.com.co","@yahoo.cl","@live.com.cl","@live.com.ar","@live.com.mx",
]);
import { md5Hex, hexToBytes, bytesToHex, utf8Decode, bindPassword } from "./crypto.js";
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

// Traza a `adb logcat -s KinoPlugin`. Diagnóstico temporal del registro; nunca loguea
// contraseñas ni el hash. Quitar los log() de registro una vez que funcione.
function log(...args) {
  try {
    const k = globalThis.kino;
    if (k && typeof k.log === "function") k.log(...args);
  } catch (_) {
    // ignorar
  }
}

// ¿Hay forma de autenticarse? Credenciales en config, o una sesión ya viva (login recién hecho en el
// mismo evento: _cached) o guardada. Kino llama home/search al calentar su Inicio apenas se instala,
// aún sin cuenta: ahí esto es falso y esas capacidades devuelven vacío en vez de lanzar error.
export function hasSession() {
  if (cfg("email") && cfg("password")) return true;
  if (_cached && !stale(_cached)) return true;
  const s = loadStored();
  return !!(s && !stale(s));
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

// ¿Se acabó la membresía (prueba de 7 días)? Sin datos no bloquea.
export function membershipExpired(meta, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(meta?.memberUntil || ""));
  // shortcut: zona horaria del portal desconocida, se toma como local; error de horas, no de días
  if (m) return now >= new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  const days = meta?.remainingDays;
  if (typeof days === "number" && Number.isFinite(days) && meta.loginAt) return now >= meta.loginAt + days * 86400000;
  return false;
}

// Días que quedan de la membresía (redondeado hacia arriba), o null sin datos. Misma zona horaria que membershipExpired.
export function daysLeft(meta, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(meta?.memberUntil || ""));
  let end = null;
  if (m) end = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  else if (typeof meta?.remainingDays === "number" && Number.isFinite(meta.remainingDays) && meta.loginAt) end = meta.loginAt + meta.remainingDays * 86400000;
  return end === null ? null : Math.max(0, Math.ceil((end - now) / 86400000));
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

// Registrar = crear una cuenta anónima del device (v3/snToken→v8/active) y vincularle
// correo+contraseña. El portal NO manda sn/userId en snToken: el sn se deriva del snToken
// con una sal compartida (sn = md5(snToken+SALT)); v8/active devuelve userId/userToken.
// Verificado contra el portal real; recetas de app-inspector/telelatino/portal.py.
const SNTOKEN_SALT = PWD_SALT; // mismo salt hardcodeado del app para sn y password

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
function randMac() {
  return randHex(6).match(/.{2}/g).join(":");
}

async function anonSession({ fetchImpl } = {}) {
  const sess = newSession();
  // v3/solo necesita una huella de device random (device nuevo por registro).
  const fp = { sn: "", androidId: randHex(8), cpuId: randHex(8), serialNumber: randHex(8), etheMac: randMac(), wifiMac: randMac() };
  const tokData = (await call(sess, "v3/snToken", fp, { authed: false, fetchImpl })).data || {};
  const snTok = tokData.snToken;
  if (!snTok) throw new Error("TeleLatino no devolvió snToken");
  const sn = (tokData.sn || md5Hex(snTok + SNTOKEN_SALT)).toLowerCase();
  sess.sn = sn; // el sn del registro, para TODAS las llamadas de esta sesión (device dict)
  log("register: snToken ok", { snTok: snTok.slice(0, 8), sn: sn.slice(0, 8) });
  const act = (await call(sess, "v8/active", {
    snToken: snTok, authVersion: "", authCode: "", preCode: "", macAddr: randMac(),
    reserve1: "", openNum: 4, channel: "default", matadata: "", signdata: "", sn,
  }, { authed: false, fetchImpl })).data || {};
  sess.userToken = act.userToken || "";
  sess.userId = act.userId || "";
  if (!sess.userToken) throw new Error("TeleLatino no devolvió sesión anónima");
  log("register: active ok", { userId: sess.userId });
  return sess;
}

// La sesión anónima vive entre "enviar código" y "crear cuenta": se persiste por el
// scalar (reconstruye keyD) + sn/userId/userToken + correo al que se envió el código.
const REG_KEY = "tl:reg";
function saveReg(sess, email) {
  const st = store();
  if (!st) return;
  try {
    st.set(REG_KEY, JSON.stringify({
      scalar: bytesToHex(sess.scalar), sn: sess.sn,
      userId: sess.userId, userToken: sess.userToken, email,
    }));
  } catch (_) {
    // sin storage: el registro no sobrevive a recargar la pantalla
  }
}
function loadReg() {
  const st = store();
  if (!st) return null;
  try {
    const o = JSON.parse(st.get(REG_KEY) || "null");
    if (!o || !o.scalar || !o.userToken) return null;
    const sess = sessionFromScalar(hexToBytes(o.scalar));
    sess.sn = o.sn || "";
    sess.userId = o.userId || "";
    sess.userToken = o.userToken;
    return { sess, email: o.email || "" };
  } catch (_) {
    return null;
  }
}
function clearReg() {
  const st = store();
  if (st && typeof st.remove === "function") {
    try {
      st.remove(REG_KEY);
    } catch (_) {
      // ignorar
    }
  }
}

export async function sendEmailCode(email, { fetchImpl } = {}) {
  log("register: sendEmailCode", { email });
  const at = email.lastIndexOf("@");
  if (at < 0 || !ACCEPTED_DOMAINS.has(email.slice(at).toLowerCase()))
    throw authError("Correo no aceptado por TeleLatino. Usa Gmail, Hotmail, Yahoo u Outlook.");
  const sess = await anonSession({ fetchImpl });
  await call(sess, "v2/sendEmailVerifyCode", { email, type: "1" }, { fetchImpl });
  log("register: sendEmailVerifyCode ok", { email });
  saveReg(sess, email);
}

// Paso 2: valida el código contra el portal (no crea la cuenta todavía).
export async function validateCode(code, { fetchImpl } = {}) {
  const reg = loadReg();
  if (!reg) throw authError("Pide el código de verificación otra vez");
  const { sess, email } = reg;
  log("register: validateCode", { email });
  await call(sess, "v2/validateVerifyCode", { email, type: "1", verifyCode: code }, { fetchImpl });
  log("register: validateVerifyCode ok");
}

// Paso 3: con el código ya validado, vincula correo+contraseña y entra.
export async function registerByEmail(password, { fetchImpl } = {}) {
  const reg = loadReg();
  if (!reg) throw authError("Pide el código de verificación otra vez");
  const { sess, email } = reg;
  log("register: registerByEmail start", { email });
  // El campo es `pwd` (no `password`) y lleva md5(pwd+salt)+Base64(AES-ECB(pwd)); si se manda
  // `password` el portal lo ignora y la cuenta queda sin contraseña (hasPwd=0). Verificado en vivo.
  await call(sess, "v2/bindEmail", { email, type: "1", pwd: bindPassword(password, PWD_SALT) }, { fetchImpl });
  log("register: bindEmail ok");
  clearReg();
  // La cuenta anónima ya tiene correo: entrar con email+password deja la sesión definitiva.
  const acc = await signIn(email, password, { fetchImpl });
  log("register: signIn ok", { email: acc.email, remainingDays: acc.remainingDays });
  return acc;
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
  // Sesión guardada pero vencida: heartbeat antes de re-login completo.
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
    } catch (_) { /* heartbeat falló: re-login completo */ }
  }
  const sess = await login(newSession(), { fetchImpl });
  _cached = sess;
  saveStored(sess);
  return sess;
}

// Login desde la pantalla, con lo que la persona escribió (todavía no está en kino.config).
export async function signIn(email, password, { fetchImpl } = {}) {
  const sess = await login(newSession(), { fetchImpl, creds: { email, password } });
  _cached = sess; // el catálogo del mismo evento corre antes de que el correo nuevo esté en config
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
