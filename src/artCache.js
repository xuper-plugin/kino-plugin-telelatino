// Cache persistente (kino.storage, una sola clave) del emparejamiento TMDB de cada título: contentId -> [at, posterPath, backdropPath, tituloEs]
// ("" = ese tamaño no existe; [at] solo = sin match). Match 30 días, sin match 3. Solo guarda rutas: 300 entradas ~50 KB de los 256 KB (medido: 600 ~100 KB).
const KEY = "tltv:art3", HIT_MS = 30 * 864e5, MISS_MS = 3 * 864e5, MAX = 300;
const IMG = "https://image.tmdb.org/t/p";
let mem = null; // Map(id -> entrada), compartido por llamadas concurrentes (sin carreras de lectura-escritura)

const store = () => { const s = globalThis.kino && globalThis.kino.storage; return s && typeof s.get === "function" && typeof s.set === "function" ? s : null; };
const load = () => {
  if (mem) return mem;
  mem = new Map();
  try { const o = JSON.parse(store()?.get(KEY) || "{}"); for (const [k, v] of Object.entries(o)) if (Array.isArray(v)) mem.set(k, v); } catch (_) { /* sin cache */ }
  return mem;
};
export const resetArtCache = () => { mem = null; };

// Ruta TMDB de cualquier tamaño (/t/p/w500/xx.jpg -> /xx.jpg); lo que no es TMDB queda "".
const path = (u) => { const m = typeof u === "string" && u.startsWith(IMG + "/") ? /^\/(?:w\d+|original)(\/[^/?#]+)$/.exec(u.slice(IMG.length)) : null; return m ? m[1] : ""; };

/** Lo cacheado vigente de `id`: `{ poster, backdrop, backdropLarge }` | `null` (sin match recordado) | `undefined` (desconocido o vencido). */
export function cachedArt(id, now = Date.now()) {
  const e = load().get(String(id));
  if (!e || !(now - e[0] < (e.length > 1 ? HIT_MS : MISS_MS))) return undefined;
  if (e.length < 2) return null;
  if (!e[1] && !e[2]) return undefined; // entrada sin ninguna ruta: dato dañado, se vuelve a buscar
  return { title: e[3] || "", tmdbId: e[4] || 0, poster: e[1] ? `${IMG}/w342${e[1]}` : "", backdrop: e[2] ? `${IMG}/w780${e[2]}` : "", backdropLarge: e[2] ? `${IMG}/w1280${e[2]}` : "" };
}

/** Recuerda el resultado (`a` = art de makeTmdb o null). No llamar con "TMDB falló": eso no es un "sin match". */
export function rememberArt(id, a, now = Date.now()) {
  const m = load(), k = String(id);
  m.delete(k);
  m.set(k, a ? [now, path(a.poster), path(a.backdrop || a.backdropLarge), String(a.title || ""), Number(a.tmdbId) || 0] : [now]);
  while (m.size > MAX) m.delete(m.keys().next().value);
}

export function saveArt() {
  try { store()?.set(KEY, JSON.stringify(Object.fromEntries(load()))); } catch (_) { /* storage lleno: queda en memoria */ }
}

// Logo del título (caps focusLogo): contentId -> ruta TMDB "/x.png" o "" (TMDB no tiene logo). Se pregunta una sola vez: sin vencimiento.
// 300 entradas ~22 KB (medido: 800 ~59 KB): junto con art3 y homeSnap (80 KB) deja aire en los 256 KB del storage.
const LKEY = "tltv:logo1", LMAX = 300;
let logos = null;
const loadLogos = () => {
  if (logos) return logos;
  logos = new Map();
  try { const o = JSON.parse(store()?.get(LKEY) || "{}"); for (const [k, v] of Object.entries(o)) if (typeof v === "string") logos.set(k, v); } catch (_) { /* sin cache */ }
  return logos;
};
export const resetLogoCache = () => { logos = null; };

/** `"/x.png"` | `null` (TMDB no tiene logo) | `undefined` (aún no se preguntó). */
export function cachedLogo(id) {
  const v = loadLogos().get(String(id));
  return v === undefined ? undefined : v || null;
}

/** Recuerda el logo (`p` = ruta o null). No llamar con "TMDB falló". */
export function rememberLogo(id, p) {
  const m = loadLogos(), k = String(id);
  m.delete(k);
  m.set(k, typeof p === "string" ? p : "");
  while (m.size > LMAX) m.delete(m.keys().next().value);
}

export function saveLogos() {
  try { store()?.set(LKEY, JSON.stringify(Object.fromEntries(loadLogos()))); } catch (_) { /* storage lleno: queda en memoria */ }
}
