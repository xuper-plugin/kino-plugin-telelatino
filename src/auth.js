// Login embebido de TeleLatino + cache de sesión + re-login automático.
import { ACCOUNT, PWD_SALT } from "./constants.js";
import { md5Hex, hexToBytes, bytesToHex } from "./crypto.js";
import { call, PortalError } from "./portal.js";
import { newSession, sessionFromScalar } from "./session.js";

let _cached = null;

export function loginBean() {
  return {
    accountType: "2",
    areaCode: "",
    channel: "default",
    macAddr: "02:00:00:00:00:00",
    matadata: "", // (sic) así lo espera el portal
    password: md5Hex(ACCOUNT.password + PWD_SALT),
    signdata: "",
    type: "1",
    userName: ACCOUNT.email,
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

const STORE_KEY = "tl:session";

function store() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}

function loadStored() {
  const st = store();
  if (!st) return null;
  try {
    const raw = st.get(STORE_KEY);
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
  if (!st) return;
  try {
    st.set(
      STORE_KEY,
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
  if (st && typeof st.remove === "function") {
    try {
      st.remove(STORE_KEY);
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
