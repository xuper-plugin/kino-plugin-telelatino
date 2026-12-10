// Refs OPACOS string que Kino nos devuelve tal cual (KinoItem.ref / KinoRow.ref son string).
// Formato "<kind>:<...>":
//   v:<contentId>:<type>            item VOD (type "1"=película, "0"=serie)
//   e:<seriesContentId>:<number>:<episodeContentId>    episodio N (startPlayVOD necesita su contentId)
//   cat:<genreName>                 una categoría (el "Ver más" de una fila de Home)
export function itemRef(contentId, type) {
  return `v:${contentId}:${type == null ? "" : type}`;
}
export function episodeRef(seriesContentId, episodeNumber, episodeContentId) {
  return `e:${seriesContentId}:${episodeNumber == null ? "" : episodeNumber}:${episodeContentId == null ? "" : episodeContentId}`;
}
export function catRef(name) {
  return `cat:${name}`;
}
// Shelf curado del Home paginable por su columnId (getShelveData). name solo para fallback/legibilidad.
export function shelfRef(columnId, name) {
  return `shelf:${columnId == null ? "" : columnId}:${name == null ? "" : name}`;
}
export function liveRef(channelCode) {
  return `live:${channelCode}`;
}

// base64 estándar / url-safe -> string ASCII (los refs son ASCII). Para desenvolver el ref del panel.
const B64_ALPH = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function b64ToStr(s) {
  const t = String(s).replace(/-/g, "+").replace(/_/g, "/").replace(/[^A-Za-z0-9+/]/g, "");
  let out = "", buf = 0, bits = 0;
  for (let k = 0; k < t.length; k++) {
    buf = (buf << 6) | B64_ALPH.indexOf(t[k]);
    bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buf >> bits) & 0xff); }
  }
  return out;
}

// El panel recibe el ref envuelto por Kino: "plg1:<pluginId>:<base64url(JSON {id,k,r})>". Sacamos el ref real (r).
function unwrapPluginRef(ref) {
  const s = String(ref == null ? "" : ref);
  if (!s.startsWith("plg1:")) return s;
  const i2 = s.indexOf(":", s.indexOf(":") + 1);
  if (i2 < 0) return s;
  try {
    const obj = JSON.parse(b64ToStr(s.slice(i2 + 1)));
    if (obj && typeof obj.r === "string") return obj.r;
  } catch (_) {}
  return s;
}

export function decodeRef(ref) {
  const s = unwrapPluginRef(ref);
  const i = s.indexOf(":");
  const kind = i < 0 ? s : s.slice(0, i);
  const rest = i < 0 ? "" : s.slice(i + 1);
  if (kind === "v") {
    const j = rest.lastIndexOf(":");
    return { kind: "item", contentId: j < 0 ? rest : rest.slice(0, j), type: j < 0 ? "" : rest.slice(j + 1) };
  }
  if (kind === "e") {
    const [seriesContentId = "", episodeNumber = "", episodeContentId = ""] = rest.split(":");
    return { kind: "episode", seriesContentId, episodeNumber, episodeContentId };
  }
  if (kind === "shelf") {
    const j = rest.indexOf(":");
    return { kind: "shelf", columnId: j < 0 ? rest : rest.slice(0, j), name: j < 0 ? "" : rest.slice(j + 1) };
  }
  if (kind === "cat") return { kind: "category", name: rest };
  if (kind === "live") return { kind: "live", channelCode: rest };
  return { kind: "unknown", raw: s };
}
