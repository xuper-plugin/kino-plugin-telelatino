// Catálogo/resolve de TeleLatino TV por el relay (backend de Xuper). Adapta las respuestas del relay (que son el JSON del
// portal ya descifrado por el backend) a las MISMAS formas que producen catalog.js y vod.js (reutiliza sus parsers).
import {
  authed, currentBearer, egressSearch, egressColumn, egressItem, relayResolve, isRateLimited,
  prepareRelay, notActivated,
} from "./api.js";
import { callStartedAt } from "./flight.js";
import { mapResource, detailInfo } from "../catalog.js";
import { mapEpisodes, enrichEpisodes } from "../vod.js";
import { shelfRef, decodeRef } from "../refs.js";
import { VOD_SECTIONS } from "../constants.js";
import { collapseSeasons, displaySeriesTitle } from "../titleClean.js";

// VOD_SECTIONS (códigos del portal) → nombre que entiende GET /section/{name} del backend (SECTIONS de Xuper config.js).
export const SECTION_NAME = {
  magispro_Recommend: "populares", magispro_moviestv: "pelicula", magispro_seriestv: "series",
  magispro_kids: "ninos", magispro_animetv: "anime",
};
const COLUMN_PAGE_SIZE = 30; // port de Xuper catalog.js COLUMN_PAGE_SIZE
export const RESOLVE_BUDGET_MS = 17_000; // port de Xuper catalog.js:30
export const PREPARE_BUDGET_MS = 12_000; // port de Xuper catalog.js:45
const FRESH_AGAIN_MS = 5 * 60_000;       // port de Xuper catalog.js:402-413
const FRESH_MEMORY_MAX = 64;
const _lastResolve = new Map();
function freshAgain(key, now = Date.now()) {
  const last = _lastResolve.get(key);
  _lastResolve.delete(key);
  _lastResolve.set(key, now);
  if (_lastResolve.size > FRESH_MEMORY_MAX) _lastResolve.delete(_lastResolve.keys().next().value);
  return last !== undefined && now - last >= 0 && now - last < FRESH_AGAIN_MS;
}

const tidy = (items) => collapseSeasons(items, (it) => ({ title: it.title, series: it.kind === "series" }))
  .map((it) => (it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it));
const cards = (arr) => (Array.isArray(arr) ? arr : []).map(mapResource).filter((i) => i.id);

const SEARCH_CACHE_TTL_MS = 180000; // port de Xuper catalog.js:505
const SEARCH_CACHE_MAX = 32;
const _searchCache = new Map();

export async function relaySearch(query) {
  if (!(await currentBearer())) return [];
  const q = String(query == null ? "" : query).trim();
  if (!q) return [];
  const key = q.toLowerCase();
  const now = Date.now();
  const hit = _searchCache.get(key);
  if (hit && now - hit.at < SEARCH_CACHE_TTL_MS) return hit.items;
  let data;
  try {
    data = await egressSearch(q);
    if (data == null) data = await authed("GET", `/search?q=${encodeURIComponent(q)}`);
  } catch (e) { return isRateLimited(e) && hit ? hit.items : []; }
  const list = [];
  for (const k of ["resourceResult", "programResult", "seriesResult"]) {
    const b = data && data[k];
    const arr = b && (b.list || b.assetList || b.resourceList);
    if (Array.isArray(arr)) list.push(...arr);
  }
  const items = tidy(cards(list));
  _searchCache.delete(key);
  _searchCache.set(key, { at: now, items });
  while (_searchCache.size > SEARCH_CACHE_MAX) _searchCache.delete(_searchCache.keys().next().value);
  return items;
}

/** Filas del Home: GET /section/{name} por cada VOD_SECTION (misma forma de fila que catalog.home). Sin Bearer → []. */
export async function relayHome() {
  if (!(await currentBearer())) return [];
  const secs = await Promise.all(VOD_SECTIONS.map(async (c) => {
    try {
      const d = await authed("GET", `/section/${encodeURIComponent(SECTION_NAME[c] || c)}?page=1&size=30`);
      const rows = d && d.rows ? d.rows : d;
      const l = rows && (rows.recommendList || rows.columnList);
      return Array.isArray(l) ? l : [];
    } catch (e) {
      if (e && (e.status === 401 || e.status === 451 || e.detail === "not_member" || e.updateKino)) throw e;
      return [];
    }
  }));
  const seen = new Set();
  const out = [];
  for (const fila of secs.flat()) {
    const name = String((fila && fila.name) || "").trim();
    const list = fila && (fila.assetList || fila.contentList || fila.list);
    if (!name || seen.has(name) || !Array.isArray(list)) continue;
    const items = cards(list).map((it) => (it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it)).slice(0, 15);
    if (!items.length) continue;
    seen.add(name);
    const id = name.replace(/[^A-Za-z0-9._~-]/g, "_").slice(0, 128) || "row" + out.length;
    out.push({ id, title: name, titleEn: name, ref: shelfRef(fila.columnId, name), items });
    if (out.length >= 12) break;
  }
  return out;
}

/** "Ver más" de un shelf: /column/egress (GET /column/{id} en un backend viejo). */
export async function relayBrowse(ref, cursor) {
  if (!(await currentBearer())) return { items: [] };
  const d = decodeRef(ref);
  if (d.kind !== "shelf" || !d.columnId) return { items: [] };
  const page = Math.max(1, parseInt(cursor || "1", 10) || 1);
  let data = await egressColumn(d.columnId, page, COLUMN_PAGE_SIZE);
  if (data == null) data = await authed("GET", `/column/${d.columnId}?page=${page}&size=${COLUMN_PAGE_SIZE}`);
  const items = tidy(cards((data && (data.items || data.assetList)) || []));
  const total = Number(data && data.total) || 0;
  return page * COLUMN_PAGE_SIZE < total ? { items, next: String(page + 1) } : { items };
}

// Detalle (assetData del portal) por /item/egress; GET /item/{id} en un backend viejo.
async function itemData(id, type, deadline) {
  const d = await egressItem(id, type, deadline);
  return d != null ? d : authed("GET", `/item/${encodeURIComponent(id)}`);
}

export async function relayAsset(contentId, type) {
  if (!(await currentBearer())) return null;
  return (await itemData(contentId, type)).detail;
}

export async function relayDetails(ref) {
  try {
    const d = decodeRef(ref);
    if (d.kind !== "item" || d.type !== "1" || !d.contentId) return null;
    const info = detailInfo(await relayAsset(d.contentId, d.type));
    return Object.keys(info).length ? info : null;
  } catch (_) { return null; }
}

export async function relayEpisodes(ref) {
  const d = decodeRef(ref);
  const seriesId = d.kind === "episode" ? d.seriesContentId : d.contentId;
  if (!seriesId) throw kino.error("not_found", "TeleLatino TV: no series behind this ref");
  if (!(await currentBearer())) throw notActivated();
  const first = d.type === "0" ? "0" : "1";
  for (const type of [first, first === "0" ? "1" : "0"]) {
    const data = await itemData(seriesId, type);
    const detail = data && data.detail;
    const out = mapEpisodes({ assetData: detail }, seriesId);
    if (out.episodes.length) {
      await enrichEpisodes(out, detail, seriesId, Date.now() + 15000, async (id) => (await itemData(id, type)).detail);
      return out;
    }
  }
  return { episodes: [] };
}

/** Resolve por /resolve/<id>?[series=]&batch=1 (port de Xuper catalog.js:436-472, sin selector de calidad ni fallback masnew). */
export async function relayResolveRef(ref) {
  const d = decodeRef(ref);
  if (d.kind !== "item" && d.kind !== "episode") throw kino.error("not_found", "TeleLatino TV: ref not playable");
  const id = d.kind === "episode" ? d.episodeContentId : d.contentId;
  if (!id) throw kino.error("not_found", "TeleLatino TV: ref not playable");
  if (!(await currentBearer())) throw notActivated();
  const series = d.kind === "episode" ? d.seriesContentId : "";
  const q = series ? `?series=${encodeURIComponent(series)}` : "";
  const stream = await relayResolve(encodeURIComponent(id) + q, callStartedAt() + RESOLVE_BUDGET_MS, freshAgain(id + "|" + series));
  const out = { url: stream.url, mime: "video/mp2t" };
  const e = Number(stream.expiresAt) || 0;
  const left = e - Math.floor(Date.now() / 1000);
  if (e && left > 30) out.expiresInSeconds = Math.min(left, 86400);
  const subs = [];
  for (const s of Array.isArray(stream.subtitles) ? stream.subtitles : []) {
    if (!s || !s.url || subs.length >= 30) continue;
    const sub = { url: String(s.url) };
    if (s.language) sub.lang = String(s.language).slice(0, 20);
    const ft = String(s.fileType || "").toLowerCase();
    if (ft === "vtt" || ft === "srt") sub.format = ft;
    subs.push(sub);
  }
  if (subs.length) out.subtitles = subs;
  return out;
}

/** Play ahead (export `prepare`): port de Xuper catalog.js:486-499. Nunca lanza. */
export async function relayPrepare(ref) {
  try {
    const r = decodeRef(ref);
    if (r.kind !== "item" && r.kind !== "episode") return "skip";
    if (!(await currentBearer())) return "skip";
    const out = await prepareRelay(callStartedAt() + PREPARE_BUDGET_MS);
    return out == null ? "skip" : out.ready === true ? "ready" : "failed";
  } catch (_) { return "failed"; }
}
