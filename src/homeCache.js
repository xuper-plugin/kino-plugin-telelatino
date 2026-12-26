// Home pre-generado en servidor (home.json en un release de GitHub): el plugin lo baja y lo pinta sin tocar portal ni TMDB.
// Y el cache de "En vivo" en kino.storage, para que el home() nativo (una sola llamada) lo antepone sin red.
export const HOME_URL = "https://github.com/xuper-plugin/kino-plugin-telelatino/releases/download/home/home.json";
// La misma copia en la rama `data`, por raw.githubusercontent.com: sin la redirección de github.com (que en Kino tardó 4-7 s;
// raw responde en ~0,06 s). Se pide primero, con un límite corto; si falla o está vieja, se baja la del Release como siempre.
export const HOME_RAW_URL = "https://raw.githubusercontent.com/xuper-plugin/kino-plugin-telelatino/data/home.json";
const RAW_TIMEOUT_MS = 4000;
const MAX_AGE_MS = 12 * 3600 * 1000;
const LIVE_KEY = "tltv:liveCache";
const LIVE_MAX_AGE_MS = 3 * 3600 * 1000;

const okItem = (i) => i && typeof i.id === "string" && i.id && typeof i.ref === "string" && i.ref && typeof i.title === "string" && i.title;

// Ids externos de los títulos del home.json (contentId -> [imdb, tmdb]) en kino.storage: trailer() los lee sin red ni bajar el home.
// ~500 entradas ~20 KB del tope de 256 KB del storage.
const IDS_KEY = "tltv:ids1", IDS_MAX = 500, IMDB_RE = /^tt\d{5,10}$/;
let idx = null;
const loadIds = () => {
  if (idx) return idx;
  idx = new Map();
  try { for (const [k, v] of Object.entries(JSON.parse(globalThis.kino.storage.get(IDS_KEY) || "{}"))) if (Array.isArray(v)) idx.set(k, v); } catch (_) { /* sin cache */ }
  return idx;
};
export const resetIds = () => { idx = null; };
/** { imdb, tmdb } ya conocidos de ese contentId (home.json), o undefined. Sin red. */
export function localIds(contentId) {
  const e = loadIds().get(String(contentId));
  return e ? { imdb: IMDB_RE.test(e[0]) ? e[0] : "", tmdb: Number(e[1]) || 0 } : undefined;
}
export function rememberIds(rows, featured) {
  const m = loadIds();
  for (const i of [...featured, ...rows.flatMap((r) => r.items)]) {
    const imdb = String(i?.ids?.imdb || "").trim(), tmdb = Number(i?.ids?.tmdb) || 0;
    if (!IMDB_RE.test(imdb) && !tmdb) continue;
    m.delete(String(i.id));
    m.set(String(i.id), [IMDB_RE.test(imdb) ? imdb : "", tmdb]);
  }
  while (m.size > IDS_MAX) m.delete(m.keys().next().value);
  try { globalThis.kino.storage.set(IDS_KEY, JSON.stringify(Object.fromEntries(m))); } catch (_) { /* storage lleno: queda en memoria */ }
}

/** { featured, rows } validado y fresco, o null ante cualquier falla (red, forma, antigüedad). Nunca lanza. */
export async function fetchHomeCache({ fetchImpl } = {}) {
  const f = fetchImpl || globalThis.kino?.fetch;
  if (typeof f !== "function") return null;
  return (await homeFrom(f, HOME_RAW_URL, { timeoutMs: RAW_TIMEOUT_MS })) || homeFrom(f, HOME_URL, {});
}

async function homeFrom(f, url, opts) {
  try {
    const res = await f(url, { method: "GET", cookies: false, ...opts });
    const st = Number(res?.status) || 0;
    if (st && (st < 200 || st >= 300)) return null;
    const j = JSON.parse(typeof res?.text === "function" ? await res.text() : String(res?.body || ""));
    const at = Date.parse(j?.generatedAt);
    if (j?.v !== 1 || !Array.isArray(j.rows) || !Number.isFinite(at) || Date.now() - at > MAX_AGE_MS) return null;
    const rows = j.rows
      .filter((r) => r && typeof r.id === "string" && r.id && typeof r.title === "string" && Array.isArray(r.items))
      .map((r) => ({ ...r, titleEn: r.titleEn || r.title, items: r.items.filter(okItem) }))
      .filter((r) => r.items.length);
    if (!rows.length) return null;
    const featured = (Array.isArray(j.featured) ? j.featured : []).filter(okItem).slice(0, 5);
    rememberIds(rows, featured);
    return { featured, rows };
  } catch (_) {
    return null;
  }
}

/**
 * La agenda del teléfono (ítems con `state`) vuelta a lo que ven los demás usos: un solo grupo (los "in" o, si no hay, los
 * "pre"), un partido por canal y sin state/score/start. Ítems sin `state` pasan igual.
 */
export function oneGroup(items) {
  if (!items.some((i) => i.state)) return items;
  const live = items.filter((i) => i.state === "in"), seen = new Set();
  return (live.length ? live : items.filter((i) => i.state === "pre"))
    .filter((i) => !seen.has(i.id) && seen.add(i.id))
    .map(({ state, score, start, ...i }) => i);
}
export const oneGroupRows = (rows) => rows.map((r) => (r?.items?.[0]?.kind === "live" ? { ...r, items: oneGroup(r.items) } : r));

/** Fila "En vivo ahora" desde ítems de liveNow (kind:"live", sin ref: no hay "ver más"); null si no hay. */
export function liveRow(live) {
  const items = (Array.isArray(live) ? live : []).map((i) => ({ ...i, kind: "live" })).slice(0, 15);
  return items.length ? { id: "en-vivo-ahora", title: "⚽ En vivo ahora", titleEn: "⚽ Live now", items } : null;
}

export function writeLiveCache(items) {
  try { globalThis.kino?.storage?.set?.(LIVE_KEY, JSON.stringify({ at: Date.now(), items })); } catch (_) { /* sin storage: no hay cache */ }
}

export function readLiveCache(maxAge = LIVE_MAX_AGE_MS) {
  try {
    const c = JSON.parse(globalThis.kino.storage.get(LIVE_KEY));
    return Date.now() - c.at <= maxAge && Array.isArray(c.items) ? c.items : [];
  } catch (_) { return []; }
}
