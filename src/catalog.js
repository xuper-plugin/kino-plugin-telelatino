// Catálogo de TeleLatino: búsqueda, categorías, browse y home.
import { call } from "./portal.js";
import { withAuth } from "./auth.js";
import { itemRef, catRef, decodeRef } from "./refs.js";
import { collapseSeasons, displaySeriesTitle } from "./titleClean.js";

const PAGE_SIZE = 25;

// El portal manda las imágenes en posterList[{fileUrl, fileType: poster|icon|stage}]; preferimos la vertical.
function posterFrom(list) {
  if (!Array.isArray(list)) return "";
  const by = (t) => list.find((p) => p && p.fileType === t && p.fileUrl);
  return (by("poster") || by("icon") || list.find((p) => p && p.fileUrl) || {}).fileUrl || "";
}

// Item = { id, ref, title, kind, poster, year, overview } (misma forma que vod.js)
export function mapResource(r) {
  const x = r || {};
  const id = x.contentId || x.id;
  const sf = x.seriesFlag;
  const isSeries =
    (sf !== undefined && sf !== null && sf !== 0 && sf !== "0" && sf !== false && sf !== "false" && sf !== "") ||
    String(x.type) === "0";
  const kind = isSeries ? "series" : "movie";
  return {
    id: id == null ? id : String(id),
    ref: itemRef(id, kind === "series" ? "0" : "1"),
    title: x.name || x.title || "",
    kind,
    poster: x.imgUrl || x.posterUrl || x.cover || x.verticalImg || posterFrom(x.posterList),
    year: x.year || x.releaseYear || String(x.releaseTime || "").slice(0, 4),
    overview: x.description || x.intro || "",
  };
}

function rawList(ans) {
  const rr = ans?.data?.resourceResult;
  const list = rr?.list || rr?.resourceList;
  return Array.isArray(list) ? list : [];
}

function extractList(list) {
  const items = list.map(mapResource).filter((i) => i.id);
  // una entrada por serie (temporada más baja, sin "T1"); las demás son los chips del detalle (como Xuper)
  return collapseSeasons(items, (it) => ({ title: it.title, series: it.kind === "series" })).map((it) =>
    it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it,
  );
}

// -> { items (ya agrupados por serie), full: el portal llenó la página (puede haber siguiente) }
async function searchPage(value, page, fetchImpl) {
  const ans = await withAuth(
    (sess) =>
      call(
        sess,
        "searchResourceOrPerson",
        { value, type: "4", pageNum: page, pageSize: PAGE_SIZE },
        { fetchImpl },
      ),
    { fetchImpl },
  );
  const list = rawList(ans);
  return { items: extractList(list), full: list.length === PAGE_SIZE };
}

export async function search(query, { fetchImpl } = {}) {
  return (await searchPage(query, 1, fetchImpl)).items;
}

export async function categories({ fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "v3/filterGenre", { language: "en" }, { fetchImpl }),
    { fetchImpl },
  );
  const tags = ans?.data?.tags;
  return Array.isArray(tags) ? tags.map((t) => ({ id: t, title: t })) : [];
}

export async function browse(ref, cursor, { fetchImpl } = {}) {
  const d = decodeRef(ref);
  // best-effort: la fila es una categoría; buscamos por el nombre del género.
  const genre = d.kind === "category" ? d.name : typeof ref === "string" ? ref : ref?.id || ref?.genre;
  const page = Math.max(1, parseInt(cursor || "1", 10) || 1);
  const { items, full } = await searchPage(genre, page, fetchImpl);
  const next = full ? String(page + 1) : undefined;
  return next ? { items, next } : { items };
}

export async function home({ fetchImpl } = {}) {
  const cats = (await categories({ fetchImpl })).slice(0, 6);
  const rows = [];
  for (const cat of cats) {
    try {
      const ref = catRef(cat.id);
      const { items } = await browse(ref, null, { fetchImpl });
      // Kino descarta la fila si su id no cumple ^[A-Za-z0-9._~-]{1,128}$
      const id = String(cat.id).replace(/[^A-Za-z0-9._~-]/g, "_").slice(0, 128) || "row" + rows.length;
      if (items.length) rows.push({ id, title: cat.title, ref, items: items.slice(0, 20) });
    } catch (_) {
      continue; // una fila que falla no tumba el home
    }
  }
  return rows;
}
