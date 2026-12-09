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

// Registrar = vincular correo+contraseña a una cuenta anónima del dispositivo (bind
// sobre la sesión viva; el userId no cambia). El portal asigna sn/userId y el token
// anónimo hace de userToken para el bind. Device fields salen de DEVICE (constants.js).
// androidId estable por instalación (16 hex) + fingerprint del device: el portal los
// necesita en snToken para asignar sn/userId; sin ellos devuelve solo {snToken, isNew}
// y active falla con "请求参数异常".
const DEVICE_FP = "samsung/a54xnsxx/a54x:14/UP1A.231005.007/A546BXXS8CXG1:user/release-keys";
function androidId() {
  const st = store();
  const KEY = "tl:aid";
  let id = st && st.get(KEY);
  if (!id || !/^[0-9a-f]{16}$/.test(String(id))) {
    const rb = globalThis.kino && globalThis.kino.crypto && globalThis.kino.crypto.randomBytes;
    id = typeof rb === "function"
      ? String(rb(16)).replace(/[^0-9a-f]/gi, "").slice(0, 16).padEnd(16, "0").toLowerCase()
      : (Date.now().toString(16) + "0000000000000000").slice(0, 16);
    if (st) {
      try {
        st.set(KEY, id);
      } catch (_) {
        // sin storage: se usa uno efímero esta vez
      }
    }
  }
  return id;
}

async function anonSession({ fetchImpl } = {}) {
  log("register: anonSession start");
  const sess = newSession();
  const aid = androidId();
  const dev = { androidId: aid, fingerprint: DEVICE_FP, reserve1: aid };
  const tok = await call(sess, "v3/snToken", { loginType: "3", sn: "", ...dev }, { authed: false, fetchImpl });
  const d = tok.data || {};
  sess.sn = d.sn || "";
  sess.userId = d.userId || "";
  sess.userToken = d.userToken || d.snToken || "";
  log("register: snToken ok", { sn: sess.sn, userId: sess.userId, tok: !!sess.userToken, keys: Object.keys(d) });
  // DIAG temporal: expone qué devolvió snToken en el error de active ("请求参数异常").
  // Nota: evitar la palabra "user" aquí; errorText la confundiría con error de cuenta.
  const diag = ` [snToken sn=${JSON.stringify(sess.sn)} uid=${JSON.stringify(sess.userId)} tok=${sess.userToken ? "sí" : "no"} keys=${Object.keys(d).join(",")}]`;
  // active NO va autenticado: el portal lo rechaza ("请求参数异常") si se le inyecta
  // userId/userToken. Identifica el device por el sn (en el body de DEVICE) y las cookies.
  let act;
  try {
    act = (await call(sess, "v8/active", { loginType: "3", ...dev }, { authed: false, fetchImpl })).data || {};
  } catch (e) {
    log("register: active FAIL", { returnCode: e && e.returnCode, msg: e && e.message });
    if (e instanceof PortalError) throw new PortalError(e.returnCode, (e.detail || "") + diag, "v8/active");
    throw e;
  }
  if (act.userToken) sess.userToken = act.userToken;
  if (act.userId) sess.userId = act.userId;
  log("register: active ok", { userId: sess.userId, tok: !!sess.userToken, keys: Object.keys(act) });
  if (!sess.userToken) throw new Error("TeleLatino no devolvió sesión anónima" + diag);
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
  // password: mismo hash salado que v8/login, para que el re-login automático funcione.
  await call(sess, "v2/bindEmail", { email, type: "1", password: md5Hex(password + PWD_SALT) }, { fetchImpl });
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
