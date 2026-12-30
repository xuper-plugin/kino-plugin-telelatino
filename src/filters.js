// Pantalla "Filtrar": secciones filtrables, facetas (v3/filterGenre) y resultados (v3/filterByContent) del portal.
import { call } from "./portal.js";
import { withAuth, inRelay } from "./auth.js";
import { mapResources, https } from "./catalog.js";
import { relayBrowse } from "./relay/catalog.js";
import { shelfRef } from "./refs.js";

export const PAGE_SIZE = 48;
// Secciones que de verdad filtran (Live=3721 y Match=77019 no), en el orden en que se muestran.
const SECTIONS = [[3723, "Películas"], [3724, "Series"], [3725, "Infantil"], [71841, "Anime"]];
export const DEFAULT_SECTION = SECTIONS[0][0];

const strs = (a) => (Array.isArray(a) ? a.map((x) => String(x == null ? "" : x).trim()).filter(Boolean) : []);

/** childColumnList del portal -> [{id, name}] solo con las secciones filtrables. */
export function parseSections(data) {
  const list = Array.isArray(data?.childColumnList) ? data.childColumnList : [];
  const have = new Set(list.map((c) => Number(c && (c.columnId ?? c.id))));
  return SECTIONS.filter(([id]) => have.has(id)).map(([id, name]) => ({ id, name }));
}

/** data de filterGenre -> { genres, countries, years, audios:[{key,value}] } */
export function parseFacets(data) {
  const d = data || {};
  const audios = (Array.isArray(d.audio) ? d.audio : [])
    .filter((a) => a && a.key)
    .map((a) => ({ key: String(a.key), value: String(a.value || a.key) }));
  return { genres: strs(d.tags), countries: strs(d.originalCountry), years: strs(d.year), audios };
}

/** assetList -> ítems livianos para el estado (sin sinopsis). */
export function slimItems(list) {
  const raw = Array.isArray(list) ? list : [];
  const items = mapResources(raw);
  return raw.map((a, k) => {
    const i = items[k];
    const icon = Array.isArray(a?.posterList) && a.posterList.find((p) => p && p.fileType === "icon" && p.fileUrl); // vertical 262x370
    return { id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: icon ? https(icon.fileUrl) : i.poster, year: i.year };
  }).filter((i) => i.id);
}

export async function filterSections({ fetchImpl } = {}) {
  if (inRelay()) return SECTIONS.map(([id, name]) => ({ id, name })); // el relay no tiene getColumnContents: las secciones fijas
  const ans = await withAuth(
    (sess) => call(sess, "v3/getColumnContents", { columnId: 0, isAv1: "0", pageNum: 1, pageSize: 1000, specialFlag: "0" }, { fetchImpl }),
    { fetchImpl },
  );
  return parseSections(ans?.data);
}

export async function filterFacets({ language = "es", fetchImpl } = {}) {
  const ans = await withAuth((sess) => call(sess, "v3/filterGenre", { language }, { fetchImpl }), { fetchImpl });
  return parseFacets(ans?.data);
}

export async function filterResults({ columnId = DEFAULT_SECTION, tags = "", year = "", audio = "", originalCountry = "", page = 1, language = "es" } = {}, { fetchImpl } = {}) {
  // shortcut: el relay no filtra; lista la sección entera (primera página, 30) sin facetas. Pasar a /filter cuando el backend lo tenga.
  if (inRelay()) return { items: (await relayBrowse(shelfRef(columnId), String(page))).items, total: 0 };
  const ans = await withAuth(
    (sess) => call(sess, "v3/filterByContent",
      { columnId, language, pageNum: page, pageSize: PAGE_SIZE, tags, year, audio, originalCountry, score: "" }, { fetchImpl }),
    { fetchImpl },
  );
  const d = ans?.data || {};
  return { items: slimItems(d.assetList), total: Number(d.totalSize) || 0 };
}
