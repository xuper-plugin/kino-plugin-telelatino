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
export function liveRef(channelCode) {
  return `live:${channelCode}`;
}

export function decodeRef(ref) {
  const s = String(ref == null ? "" : ref);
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
  if (kind === "cat") return { kind: "category", name: rest };
  if (kind === "live") return { kind: "live", channelCode: rest };
  return { kind: "unknown", raw: s };
}
