// Home pre-generado en servidor (home.json en un release de GitHub): el plugin lo baja y lo pinta sin tocar portal ni TMDB.
// Y el cache de "En vivo" en kino.storage, para que el home() nativo (una sola llamada) lo antepone sin red.
export const HOME_URL = "https://github.com/xuper-plugin/kino-plugin-telelatino/releases/download/home/home.json";
const MAX_AGE_MS = 12 * 3600 * 1000;
const LIVE_KEY = "tltv:liveCache";
const LIVE_MAX_AGE_MS = 3 * 3600 * 1000;

const okItem = (i) => i && typeof i.id === "string" && i.id && typeof i.ref === "string" && i.ref && typeof i.title === "string" && i.title;

/** { featured, rows } validado y fresco, o null ante cualquier falla (red, forma, antigüedad). Nunca lanza. */
export async function fetchHomeCache({ fetchImpl } = {}) {
  try {
    const f = fetchImpl || globalThis.kino?.fetch;
    if (typeof f !== "function") return null;
    const res = await f(HOME_URL, { method: "GET", cookies: false });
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
    return { featured: (Array.isArray(j.featured) ? j.featured : []).filter(okItem).slice(0, 5), rows };
  } catch (_) {
    return null;
  }
}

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
