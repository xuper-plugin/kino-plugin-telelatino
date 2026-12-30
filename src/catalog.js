// Catálogo de TeleLatino: búsqueda, categorías, browse y home.
import { call } from "./portal.js";
import { withAuth, hasSession, inRelay } from "./auth.js";
import { relaySearch, relayHome, relayBrowse, relayDetails, relayAsset } from "./relay/catalog.js";
import { itemRef, catRef, shelfRef, decodeRef } from "./refs.js";
import { filterResults, PAGE_SIZE as FILTER_PAGE } from "./filters.js";
import { VOD_SECTIONS, FEATURED_CODES } from "./constants.js";
import { collapseSeasons, displaySeriesTitle } from "./titleClean.js";
import { liveNow } from "./live.js";
import { cachedArt } from "./artCache.js";
import { makeTmdb, esTitle } from "./tmdb.js";
import { fetchHomeCache, liveRow, readLiveCache, oneGroup } from "./homeCache.js";
import { enrichArt } from "./screen.js";

// Imagen TMDB ya conocida (cache, sin llamadas) encima de la del portal; lo no cacheado lo completa enrichArt en segundo plano.
export function withCachedArt(items) {
  for (const i of items) {
    const a = i && i.kind !== "live" && i.id ? cachedArt(i.id) : null;
    if (!a) continue;
    if (a.title) i.title = esTitle(i.title, a.title);
    if (a.poster) i.poster = a.poster;
    if (a.backdrop) i.backdrop = a.backdrop;
  }
  return items;
}

const PAGE_SIZE = 25;

// El portal sirve las imágenes como http://; Kino solo carga https (el mismo host responde por https). Las subimos a https.
// El portal reparte las mismas imágenes (/public/images/...) entre varios servidores y sigue mandando algunos que ya no existen.
// A esos (huella FNV-1a del nombre) se les pide la misma ruta en el último servidor vivo que mandó el propio portal.
const CAIDOS = new Set([315826121, 1821372371, 2485234057, 2874977306, 3025703902]);
let vivo = "";
const huella = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
export const https = (u) => {
  const s = typeof u === "string" && u.startsWith("http://") ? "https://" + u.slice(7) : (u || "");
  const m = typeof s === "string" && /^https:\/\/([^/]+)(\/public\/images\/.+)$/.exec(s);
  if (!m) return s;
  if (!CAIDOS.has(huella(m[1]))) { vivo = m[1]; return s; }
  return vivo ? "https://" + vivo + m[2] : s; // shortcut: sin ningún vivo visto en la sesión queda como venía; guardarlo si se nota
};

// El portal manda las imágenes en posterList[{fileUrl, fileType: poster|icon|stage}]; preferimos la vertical.
export function posterFrom(list) {
  if (!Array.isArray(list)) return "";
  const by = (t) => list.find((p) => p && p.fileType === t && p.fileUrl);
  return https((by("poster") || by("icon") || list.find((p) => p && p.fileUrl) || {}).fileUrl);
}

const IMDB_ID = /^tt\d{5,10}$/;

/**
 * La ficha de Kino (KinoSeriesInfo) desde el detalle del portal (v4/getItemData assetData): IMDb (`keyWords`, como Xuper,
 * para que Kino fije el título correcto en TMDB), póster, fondo (stage), sinopsis, año, puntaje, géneros y duración.
 */
export function detailInfo(a) {
  const x = a || {};
  const out = {};
  if (x.name) out.title = String(x.name);
  const poster = posterFrom(x.posterList);
  if (poster) out.poster = poster;
  const stage = Array.isArray(x.posterList) && x.posterList.find((p) => p && p.fileType === "stage" && p.fileUrl);
  if (stage) out.backdrop = https(stage.fileUrl);
  if (x.description) out.overview = String(x.description);
  const year = String(x.releaseTime || "").slice(0, 4);
  if (/^\d{4}$/.test(year)) out.year = year;
  const rating = Number(x.score);
  if (Number.isFinite(rating) && rating > 0 && rating <= 10) out.rating = rating;
  const genres = String(x.tags || "").split(",").map((g) => g.trim()).filter((g) => g && g.length <= 30).slice(0, 5);
  if (genres.length) out.genres = genres;
  const hms = /^(\d+):(\d{2}):(\d{2})$/.exec(String(x.duration || ""));
  const minutes = hms ? Number(hms[1]) * 60 + Number(hms[2]) : 0;
  if (minutes >= 1 && minutes <= 1000) out.runtimeMinutes = minutes;
  const imdb = String(x.keyWords || "").trim();
  if (IMDB_ID.test(imdb)) out.ids = { imdb };
  return out;
}

/** Ficha de una PELÍCULA para su página en Kino (export `details`, apiVersion 8). Best-effort: null ante cualquier falla. */
// IMDb exacto: un /find (cacheado por Kino) y el póster/fondo de TMDB mandan; si falla, quedan los del portal.
async function withTmdbArt(info) {
  if (info && info.ids && info.ids.imdb) {
    const a = await makeTmdb().art({ imdb: info.ids.imdb, kind: "movie" }, Date.now() + 5000).catch(() => null);
    if (a) { if (a.title) info.title = esTitle(info.title, a.title); if (a.poster) info.poster = a.poster; if (a.backdropLarge) info.backdrop = a.backdropLarge; }
  }
  return info;
}

// assetData del portal de un título (relay o portal directo); lanza si falla.
export async function itemAsset(contentId, type, { fetchImpl } = {}) {
  if (inRelay()) return relayAsset(contentId, type);
  const ans = await withAuth(
    (sess) => call(sess, "v4/getItemData", { contentId, language: "en", sortType: "", type }, { fetchImpl }),
    { fetchImpl },
  );
  return ans?.data?.assetData;
}

export async function details(ref, { fetchImpl } = {}) {
  if (inRelay()) return withTmdbArt(await relayDetails(ref));
  try {
    const d = decodeRef(ref);
    if (d.kind !== "item" || d.type !== "1" || !d.contentId) return null; // una serie lleva su ficha en episodes()
    const info = await withTmdbArt(detailInfo(await itemAsset(d.contentId, "1", { fetchImpl })));
    return Object.keys(info).length ? info : null;
  } catch (_) {
    return null;
  }
}

// Item = { id, ref, title, kind, poster, year, overview } (misma forma que vod.js)
export function mapResource(r) {
  const x = r || {};
  const id = x.contentId || x.id;
  const sf = x.seriesFlag;
  const isSeries =
    (sf !== undefined && sf !== null && sf !== 0 && sf !== "0" && sf !== false && sf !== "false" && sf !== "") ||
    String(x.type) === "0" ||
    x.programType === "series"; // v3/filterByContent no trae type/seriesFlag
  const kind = isSeries ? "series" : "movie";
  const stage = Array.isArray(x.posterList) && x.posterList.find((p) => p && p.fileType === "stage" && p.fileUrl);
  const score = Number(x.score);
  return {
    id: id == null ? id : String(id),
    ref: itemRef(id, kind === "series" ? "0" : "1"),
    title: x.name || x.title || "",
    kind,
    poster: https(x.imgUrl || x.posterUrl || x.cover || x.verticalImg || posterFrom(x.posterList)),
    year: x.year || x.releaseYear || String(x.releaseTime || "").slice(0, 4),
    overview: x.description || x.intro || "",
    backdrop: stage ? https(stage.fileUrl) : "",
    ...(IMDB_ID.test(String(x.keyWords || "").trim()) ? { ids: { imdb: String(x.keyWords).trim() } } : {}),
    ...(Number.isFinite(score) && score > 0 && score <= 10 ? { score } : {}),
  };
}

/** Títulos crudos del portal -> items; antes de armarlos mira cuál de sus servidores de imágenes sigue vivo. */
export const mapResources = (list) => {
  for (const x of list) for (const p of x?.posterList || []) https(p?.fileUrl);
  return list.map(mapResource);
};

function bucketList(b) {
  const list = b?.list || b?.assetList || b?.resourceList;
  return Array.isArray(list) ? list : [];
}

function rawList(ans) {
  return bucketList(ans?.data?.resourceResult);
}

// The portal answers a search in buckets: programs and series come outside resourceResult.
// Read the same three as the relay and Xuper do, resourceResult first, one card per id.
function searchList(ans) {
  const d = ans?.data || {};
  const seen = new Set();
  return ["resourceResult", "programResult", "seriesResult"].flatMap((k) => bucketList(d[k])).filter((x) => {
    const id = x && (x.contentId ?? x.id);
    if (id == null || seen.has(String(id))) return id == null;
    seen.add(String(id));
    return true;
  });
}

function extractList(list) {
  const items = mapResources(list).filter((i) => i.id);
  // una entrada por serie (temporada más baja, sin "T1"); las demás son los chips del detalle (como Xuper)
  return withCachedArt(collapseSeasons(items, (it) => ({ title: it.title, series: it.kind === "series" })).map((it) =>
    it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it,
  ));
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
  // Page 1 adds the program and series buckets; paging (the browse fallback) follows resourceResult alone.
  return { items: extractList(page === 1 ? searchList(ans) : list), full: list.length === PAGE_SIZE };
}

export async function search(query, { fetchImpl } = {}) {
  if (inRelay()) return withCachedArt(await relaySearch(query));
  if (!hasSession()) return []; // Kino busca en todos los plugins aunque este no tenga cuenta
  return (await searchPage(query, 1, fetchImpl)).items;
}

export async function categories({ fetchImpl } = {}) {
  if (!hasSession()) return [];
  const ans = await withAuth(
    (sess) => call(sess, "v3/filterGenre", { language: "en" }, { fetchImpl }),
    { fetchImpl },
  );
  const tags = ans?.data?.tags;
  return Array.isArray(tags) ? tags.map((t) => ({ id: t, title: t })) : [];
}

// Pagina el shelf curado por su columnId (getShelveData), igual que las categorías +18. Devuelve el shelf completo (miles), no una búsqueda.
async function shelveData(columnId, page, fetchImpl) {
  const ans = await withAuth(
    (sess) => call(sess, "v3/getShelveData", { columnId: Number(columnId), columnType: "2", encryptVersion: 0, pageNum: page, pageSize: PAGE_SIZE }, { fetchImpl }),
    { fetchImpl },
  );
  const d = ans?.data || {};
  const list = Array.isArray(d.assetList) ? d.assetList : [];
  const items = withCachedArt(mapResources(list).filter((i) => i.id)
    .map((it) => (it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it)));
  return { items, full: list.length === PAGE_SIZE };
}

export async function browse(ref, cursor, { fetchImpl } = {}) {
  if (inRelay()) { // el relay pagina el shelf entero: una fila "filter:<cid>:<año>:<género>" va a su shelf sin el filtro
    const r = await relayBrowse(typeof ref === "string" && ref.startsWith("filter:") ? shelfRef(ref.split(":")[1]) : ref, cursor);
    withCachedArt((r && r.items) || []);
    return r;
  }
  if (!hasSession()) return { items: [] };
  const page = Math.max(1, parseInt(cursor || "1", 10) || 1);
  if (typeof ref === "string" && ref.startsWith("filter:")) { // fila por año del home (gen_home_v2): el filtro del portal, paginado
    const [, cid, year = "", tags = ""] = ref.split(":");
    const { items, total } = await filterResults({ columnId: Number(cid), year, tags, page }, { fetchImpl });
    return items.length && page * FILTER_PAGE < total ? { items, next: String(page + 1) } : { items };
  }
  const d = decodeRef(ref);
  if (d.kind === "shelf" && d.columnId) { // shelf del Home: listado real paginado
    const { items, full } = await shelveData(d.columnId, page, fetchImpl);
    return full ? { items, next: String(page + 1) } : { items };
  }
  // fallback (filas por tag de homeByGenres, o refs viejos): búsqueda por texto.
  const genre = d.kind === "category" ? d.name : typeof ref === "string" ? ref : ref?.id || ref?.genre;
  const { items, full } = await searchPage(genre, page, fetchImpl);
  return full ? { items, next: String(page + 1) } : { items };
}

// Nombres de género del portal (en inglés) a español, para mostrar; el id/ref sigue siendo el inglés que consulta el portal.
const GENRE_ES = {
  Action: "Acción", Drama: "Drama", Adventure: "Aventura", Crime: "Crimen", "Sci-Fi": "Ciencia ficción",
  Cartoon: "Animados", Comedy: "Comedia", Horror: "Terror", Romance: "Romance", Thriller: "Suspenso",
  Documentary: "Documental", Animation: "Animación", Family: "Familia", Fantasy: "Fantasía", War: "Guerra",
  Western: "Western", Mystery: "Misterio", Music: "Música", History: "Historia", Biography: "Biografía",
  Sport: "Deporte", Musical: "Musical", News: "Noticias", Reality: "Reality", Kids: "Infantil",
};
const genreEs = (en) => GENRE_ES[en] || en;

async function homeByGenres({ fetchImpl } = {}) {
  const cats = (await categories({ fetchImpl })).slice(0, 6);
  const rows = await Promise.all(cats.map(async (cat, i) => {
    try {
      const ref = catRef(cat.id);
      const { items } = await browse(ref, null, { fetchImpl });
      // Kino descarta la fila si su id no cumple ^[A-Za-z0-9._~-]{1,128}$
      const id = String(cat.id).replace(/[^A-Za-z0-9._~-]/g, "_").slice(0, 128) || "row" + i;
      return items.length ? { id, title: genreEs(cat.title), titleEn: cat.title, ref, items: items.slice(0, 20) } : null;
    } catch (_) {
      return null; // una fila que falla no tumba el home
    }
  }));
  return rows.filter(Boolean);
}

async function section(columnCode, { fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "getNextColumns", { columnCode, pageNum: 1, pageSize: 10, version: "" }, { fetchImpl }),
    { fetchImpl },
  );
  const l = ans?.data?.recommendList;
  return Array.isArray(l) ? l : [];
}

/** Home con las filas curadas del portal (portada/películas/series); cae a géneros si vienen vacías. */
// `enrich`: solo el home de Kino (export home); la pantalla propia rellena TMDB con sus tics.
export async function home({ fetchImpl, enrich = false } = {}) {
  if (inRelay() || hasSession()) { // home pre-generado: cero portal; el live sale del cache de storage, sin red
    const cached = await fetchHomeCache({ fetchImpl });
    if (cached) { const lr = liveRow(oneGroup(readLiveCache())); return lr ? [lr, ...cached.rows] : cached.rows; }
  }
  const deadline = Date.now() + 17000; // Kino corta home a los 20 s
  // Sin home pre-generado: lo cacheado ya, y TMDB para 8 títulos más (el resto en las próximas cargas).
  if (inRelay()) { const rows = await relayHome(); rows.forEach((r) => withCachedArt(r.items || [])); if (enrich) await enrichArt(rows, [], undefined, deadline, 8).catch(() => {}); return rows; }
  if (!hasSession()) return [];
  const [secs, live] = await Promise.all([
    Promise.all(VOD_SECTIONS.map((c) => section(c, { fetchImpl }).catch(() => []))),
    liveNow({ fetchImpl }).catch(() => []),
  ]);
  const seen = new Set();
  const rows = [];
  for (const fila of secs.flat()) {
    const name = String(fila?.name || "").trim();
    if (!name || seen.has(name) || !Array.isArray(fila.assetList)) continue;
    const items = mapResources(fila.assetList).filter((i) => i.id)
      .map((it) => (it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it)).slice(0, 15);
    withCachedArt(items);
    if (!items.length) continue;
    seen.add(name);
    // Kino descarta la fila si su id no cumple ^[A-Za-z0-9._~-]{1,128}$
    const id = name.replace(/[^A-Za-z0-9._~-]/g, "_").slice(0, 128) || "row" + rows.length;
    rows.push({ id, title: name, titleEn: name, ref: shelfRef(fila.columnId, name), items });
    if (rows.length >= 12) break;
  }
  const vodRows = rows.length ? rows : await homeByGenres({ fetchImpl });
  if (enrich) await enrichArt(vodRows, [], undefined, deadline, 8).catch(() => {});
  // Fila "En vivo ahora" arriba: ítems kind:"live" que Kino reproduce por resolve(live:<code>) al tocar (sin ref: no hay "ver más").
  const lr = liveRow(live);
  return lr ? [lr, ...vodRows] : vodRows;
}

/** Carrusel destacado real (máx 5) con banner de fondo. [] sin sesión o ante falla. */
export async function featured({ fetchImpl } = {}) {
  if (!hasSession()) return [];
  try {
    const ans = await withAuth(
      (sess) => call(sess, "v3/getRecommends", { recommendCodeArr: FEATURED_CODES }, { fetchImpl }),
      { fetchImpl },
    );
    const l = ans?.data?.recommendList;
    return (Array.isArray(l) ? l : []).map((r) => r?.contentList?.[0]).filter(Boolean).map((x) => {
      const it = mapResource(x);
      const banner = (x.posterList || []).find((p) => p && p.fileType === "banner" && p.fileUrl);
      return { ...it, backdrop: https(banner ? banner.fileUrl : it.backdrop || it.poster) };
    }).filter((i) => i.id).slice(0, 5);
  } catch (_) {
    return [];
  }
}

/** Títulos similares (v3/searchByContent) para el panel del reproductor. [] sin sesión o ante falla. */
export async function related(contentId, type, { fetchImpl } = {}) {
  if (!hasSession()) return [];
  try {
    const ans = await withAuth(
      (sess) => call(sess, "v3/searchByContent", { contentId, type: type || "0", start: 0, rows: 10, end: 50 }, { fetchImpl }),
      { fetchImpl },
    );
    const l = ans?.data?.assetList;
    const items = mapResources(Array.isArray(l) ? l : []).filter((i) => i.id)
      .map((it) => (it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it)).slice(0, 12);
    await enrichArt([{ items }], [], undefined, Date.now() + 5000, 8).catch(() => {}); // panel del reproductor: póster de TMDB
    return items;
  } catch (_) {
    return [];
  }
}
