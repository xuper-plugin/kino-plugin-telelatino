// Login de TeleLatino con la cuenta que la persona configura en Ajustes
// (formulario de settings del manifest) + cache de sesión + re-login automático.
import { PWD_SALT } from "./constants.js";
import { md5Hex, hexToBytes, bytesToHex } from "./crypto.js";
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
  if (!email || !password) throw authError("Configura tu cuenta de TeleLatino en Ajustes ▸ Plugins");
  return { email, password };
}

export function loginBean() {
  const { email, password } = credentials();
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

export async function login(sess, { fetchImpl } = {}) {
  const ans = await call(sess, "v8/login", loginBean(), { authed: false, fetchImpl });
  const data = ans.data || {};
  if (!data.userToken) throw new Error("login TeleLatino: el portal no devolvió userToken");
  sess.userToken = data.userToken;
  sess.userId = data.userId || "";
  return sess;
}

function store() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}

// Clave de sesión ligada a la cuenta: cambiar el correo en Ajustes no reutiliza
// la sesión de la cuenta anterior (los settings no borran kino.storage).
function storeKey() {
  const email = cfg("email");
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
    return sess;
  } catch (_) {
    return null;
  }
}

function saveStored(sess) {
  const st = store();
  const key = storeKey();
  if (!st || !key) return;
  try {
    st.set(
      key,
      JSON.stringify({
        scalar: bytesToHex(sess.scalar),
        userToken: sess.userToken,
        userId: sess.userId,
      }),
    );
  } catch (_) {
    // storage no disponible: seguimos solo con _cached
  }
}

export async function getSession({ fetchImpl } = {}) {
  if (_cached) return _cached;
  const stored = loadStored();
  if (stored) {
    _cached = stored;
    return stored;
  }
  const sess = await login(newSession(), { fetchImpl });
  _cached = sess;
  saveStored(sess);
  return sess;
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
