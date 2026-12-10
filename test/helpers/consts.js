// Constantes de prueba: con .kino-vault.json (local, gitignored) se usan las reales y valen los vectores fijos;
// sin él (o con TL_FAKE=1) se usan valores falsos y los tests de vectores se saltan (SKIP_VECTORS).
import { existsSync, readFileSync } from "node:fs";
import { createCipheriv, createDecipheriv } from "node:crypto";

const VAULT = new URL("../../.kino-vault.json", import.meta.url);
const FAKE = {
  salt: "fake-salt-for-tests",
  edc005: "11".repeat(32),
  b64: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
  cookieHeaders: "Content-type: application/json\r\napk: fake.app\r\n",
  portalCode: "fk",
  apk: "fake.app.id",
  apkVer: "1",
  spkgVer: "2",
  device: { appLanguage: "en", loginType: "3", appId: "fake.app.id", apkVersion: "1", portalCode: "fk", sysVersion: "15" },
  o3: { k: Array.from({ length: 64 }, (_, i) => (i * 2654435761) >>> 0), round1: [10, 11, 12, 13, 14, 15, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5], salt: "0102030405" },
};
const FIELDS = Object.keys(FAKE);
function load() {
  if (process.env.TL_FAKE || !existsSync(VAULT)) return null;
  try {
    const o = JSON.parse(readFileSync(VAULT, "utf8"));
    return FIELDS.every((f) => o[f] != null) ? o : null;
  } catch { return null; }
}
const real = load();
export const REAL = !!real;
export const SKIP_VECTORS = REAL ? false : "requiere .kino-vault.json con las constantes reales";
export const C = real || FAKE;

const KEY = Buffer.from("00112233445566778899aabbccddeeff", "hex");
const MARK = { __secret: "constKey" };
export function encryptConsts(obj = C, iv = Buffer.alloc(16, 7)) {
  const c = createCipheriv("aes-128-cbc", KEY, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]).toString("base64");
  return { v: 1, iv: iv.toString("hex"), data };
}
export const BLOB = JSON.stringify(encryptConsts());

// Añade a un shim de kino: secret, crypto.decrypt (node:crypto) y el blob cifrado en storage `tltv:consts`.
export function withConsts(k) {
  const st = k.storage;
  const storage = st
    ? { ...st, get: (key) => (key === "tltv:consts" ? BLOB : st.get(key)) }
    : { get: (key) => (key === "tltv:consts" ? BLOB : null), set() {}, remove() {} };
  return {
    ...k,
    storage,
    secret: (n) => ({ ...MARK, name: n }),
    crypto: {
      ...(k.crypto || {}),
      decrypt: (alg, o) => {
        if (alg !== "aes-128-cbc" || !o.key || o.key.__secret !== "constKey") throw new Error("crypto_error");
        const d = createDecipheriv("aes-128-cbc", KEY, Buffer.from(o.iv, "hex"));
        return Buffer.concat([d.update(Buffer.from(o.data, "base64")), d.final()]).toString("utf8");
      },
    },
  };
}
