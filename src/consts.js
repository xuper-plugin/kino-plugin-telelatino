// Constantes del protocolo: no van en el código público. Viven en el vault de Kino como blob AES-128-CBC
// (clave sellada `constKey` en el manifiesto); aquí se guarda el blob TAL CUAL (cifrado) y se descifra al vuelo.
const KEY = "tltv:consts";
const FIELDS = ["salt", "edc005", "b64", "cookieHeaders", "portalCode", "apk", "apkVer", "spkgVer", "device", "o3"];

let _memo = null;

export function _resetConsts() {
  _memo = null;
}

function decryptBlob(blob) {
  const k = globalThis.kino;
  const txt = k.crypto.decrypt("aes-128-cbc", {
    key: k.secret("constKey"),
    iv: blob.iv,
    ivEncoding: "hex",
    data: blob.data,
    inputEncoding: "base64",
    outputEncoding: "utf8",
  });
  const o = JSON.parse(txt);
  for (const f of FIELDS) if (o[f] == null || o[f] === "") return null;
  const q = o.o3, n = (a, l) => Array.isArray(a) && a.length === l && a.every((x) => typeof x === "number");
  if (!n(q.k, 64) || !n(q.round1, 16) || !/^([0-9a-f]{2})+$/i.test(String(q.salt))) return null;
  return o;
}

const validBlob = (b) => !!b && b.v === 1 && typeof b.iv === "string" && typeof b.data === "string";

export function consts() {
  if (_memo) return _memo;
  try {
    const raw = globalThis.kino.storage.get(KEY);
    if (!raw) return null;
    const blob = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!validBlob(blob)) return null;
    _memo = decryptBlob(blob);
    return _memo;
  } catch (e) {
    return null;
  }
}

export const hasConsts = () => consts() != null;

// La renovación desde el vault tarda ~1,5 s en el TV: con constantes guardadas y renovadas hace menos de 24 h el "open" no la
// pide (si la carga falla, se pide igual y se reintenta). shortcut: un cambio de constantes en el server tarda hasta 24 h en
// llegar a un TV que no falla; bajar CONSTS_FRESH_MS si hace falta.
const AT_KEY = KEY + ":at", CONSTS_FRESH_MS = 24 * 3600 * 1000;
export function constsFresh() {
  try { return hasConsts() && Date.now() - Number(globalThis.kino.storage.get(AT_KEY) || 0) < CONSTS_FRESH_MS; } catch (_) { return false; }
}

// Para caminos de red: sin constantes no hay protocolo, y no hay valores de respaldo.
export function needConsts() {
  const c = consts();
  if (c) return c;
  const e = new Error("TeleLatino no está activado (faltan constantes)");
  e.code = "no_consts";
  throw e;
}

// Solo desde screen/screenEvent (kino.vault.get lo exige). Con blob válido en caché, un fallo del vault no estorba.
export async function refreshConsts() {
  const k = globalThis.kino;
  try {
    const blob = await k.vault.get();
    if (!validBlob(blob)) throw Object.assign(new Error("blob inválido"), { code: "unavailable" });
    const prev = k.storage.get(KEY);
    k.storage.set(KEY, JSON.stringify({ v: 1, iv: blob.iv, data: blob.data }));
    _memo = null;
    if (!consts()) {
      if (prev != null) k.storage.set(KEY, prev);
      else k.storage.remove(KEY);
      _memo = null;
      throw Object.assign(new Error("no descifra"), { code: "unavailable" });
    }
    try { k.storage.set(AT_KEY, String(Date.now())); } catch (_) { /* sin marca: se renueva en la próxima apertura */ }
    return { ok: true };
  } catch (e) {
    if (consts()) return { ok: true };
    return { ok: false, code: (e && e.code) || "unavailable" };
  }
}
