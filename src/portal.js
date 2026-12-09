// Transporte del portal (/api/portalCore/*): request cifrado con key_d, respuesta descifrada.
import { gunzipSync } from "fflate";
import { contentEncrypt, contentDecrypt } from "./crypto.js";
import { cookieHeader } from "./session.js";
import {
  DEVICE,
  APK,
  APK_VER,
  SPKG_VER,
  PORTAL_HOST,
} from "./constants.js";

export class PortalError extends Error {
  constructor(returnCode, message, path) {
    super(`${path}: returnCode=${returnCode} ${JSON.stringify(message)}`);
    this.name = "PortalError";
    this.returnCode = returnCode;
    this.detail = message;
  }
}

export function buildRequestBody(sess, endpoint, bean, { authed = true, host } = {}) {
  const deviceBody = { ...DEVICE, sn: sess.sn || "", deviceToken: "", reserve1: "" };
  const body = {
    ...deviceBody,
    ...(authed ? { userId: sess.userId || "", userToken: sess.userToken } : {}),
    ...(bean || {}),
  };
  const wire = contentEncrypt(new TextEncoder().encode(JSON.stringify(body)), sess.keyD);
  return {
    url: "https://" + (host || PORTAL_HOST) + "/api/portalCore/" + endpoint,
    headers: {
      apk: APK,
      apkVer: APK_VER,
      spkgVer: SPKG_VER,
      "Content-type": "application/json;charset=utf-8",
      "Cache-Control": "no-store",
      Cookie: cookieHeader(sess),
    },
    body: wire,
  };
}

export function decodeResponse(rawText, keyD, status = 0) {
  const txt = String(rawText == null ? "" : rawText).trim();
  try {
    const obj = JSON.parse(txt);
    if (obj && typeof obj === "object" && !Array.isArray(obj)) return obj;
  } catch (_) {
    // no es JSON en claro
  }
  if (!txt || txt[0] === "<" || txt[0] === "!" || status >= 400) {
    throw new PortalError(
      "http" + (status || "?"),
      "respuesta no-JSON (" + txt.slice(0, 80) + ")",
      "portal",
    );
  }
  let obj;
  try {
    let pt = contentDecrypt(txt, keyD);
    if (pt[0] === 0x1f && pt[1] === 0x8b) pt = gunzipSync(pt);
    obj = JSON.parse(new TextDecoder().decode(pt));
  } catch (e) {
    throw new PortalError("decode", "respuesta no descifrable: " + (e && e.name), "portal");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new PortalError("decode", "respuesta descifrada no es objeto JSON", "portal");
  }
  return obj;
}

export async function call(sess, endpoint, bean, { authed = true, host, fetchImpl } = {}) {
  const f = fetchImpl || globalThis.kino?.fetch;
  if (typeof f !== "function") throw new PortalError("transport", "fetch no disponible", endpoint);
  const { url, headers, body } = buildRequestBody(sess, endpoint, bean, { authed, host });
  const res = await f(url, { method: "POST", headers, body, cookies: false });
  const status = Number(res?.status) || 0;
  let text;
  if (typeof res?.text === "function") text = await res.text();
  else if (typeof res?.body === "string") text = res.body;
  else if (res?.body instanceof Uint8Array) text = new TextDecoder().decode(res.body);
  else text = "";
  const ans = decodeResponse(text, sess.keyD, status);
  if (String(ans.returnCode) !== "0") {
    throw new PortalError(ans.returnCode, ans.errorMessage, endpoint);
  }
  return ans;
}
