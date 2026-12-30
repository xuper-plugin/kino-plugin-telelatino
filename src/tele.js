// "La tele en vivo" (teléfono): tele.json, el Inicio propio de TeleLatino. Se carga como home.json (src/homeCache.js): la rama
// `data` por raw y, si falla o está vieja, el Release; copia compacta en kino.storage que la pantalla lee sin tocar la red.
// Sin archivo, el Inicio se arma con las filas del catálogo (teleFromRows): el diseño es siempre el mismo.
import { packItem, unpackItem, TMDB_BD } from "./screen.js"; // ciclo con screen.js: solo se usa en tiempo de llamada
import { rememberIds } from "./homeCache.js";

export const TELE_URL = "https://github.com/xuper-plugin/kino-plugin-telelatino/releases/download/home/tele.json";
export const TELE_RAW_URL = "https://raw.githubusercontent.com/xuper-plugin/kino-plugin-telelatino/data/tele.json";
export const COUNTRIES = ["mexico", "espana", "brasil"];
const KEY = "tltv:tele", TTL_MS = 2 * 3600 * 1000, OLD_MS = 12 * 3600 * 1000, TIMEOUT_MS = 4000;
const MAX_STORED = 80 * 1024; // lleno son ~45 KB; el storage del plugin topa en 256 KB, compartidos con homeSnap (80 KB) y el arte

const https = (u) => typeof u === "string" && u.startsWith("https://");
const okItem = (i) => !!(i && /^[0-9A-Fa-f]{32}$/.test(i.id) && typeof i.ref === "string" && i.ref && typeof i.title === "string" && i.title && https(i.poster));
const pair = (p) => (p && typeof p.es === "string" && p.es ? { es: p.es, en: typeof p.en === "string" && p.en ? p.en : p.es } : undefined);
const named = (r) => r && typeof r.id === "string" && r.id && typeof r.title === "string" && r.title && Array.isArray(r.items);

/**
 * { hero, novela, paises, rows } validado y compacto, o null (forma). Sin límite de antigüedad: una copia vieja es mejor que nada.
 * Un archivo sin hero o sin filas vale (la pantalla las completa con las del catálogo). Un título no se repite (mismo id o TMDB + tipo).
 */
export function parseTele(j) {
  if (j?.v !== 1 || !Number.isFinite(Date.parse(j.generatedAt))) return null;
  const arr = (a) => (Array.isArray(a) ? a : []);
  const seen = new Set();
  const take = (i, wide) => {
    if (!okItem(i) || (wide === "need" && !https(i.backdrop))) return null;
    const keys = [i.id, ...(i.ids?.tmdb ? [`${i.kind}:${i.ids.tmdb}`] : [])];
    if (keys.some((k) => seen.has(k))) return null;
    keys.forEach((k) => seen.add(k));
    const tag = pair(i.tag);
    return packItem({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, ...(i.year ? { year: String(i.year) } : {}), ...(wide && https(i.backdrop) ? { backdrop: i.backdrop } : {}), ...(tag ? { tag } : {}) });
  };
  const list = (r, wide) => ({ id: r.id, title: r.title, titleEn: r.titleEn || r.title, ...(r.wide ? { wide: true } : {}),
    items: r.items.map((i) => take(i, wide)).filter(Boolean).slice(0, 15) });
  const hero = arr(j.hero).map((i) => take(i, "need")).filter(Boolean).slice(0, 5);
  const novela = take(j.novela, "need");
  const paises = COUNTRIES.map((id) => arr(j.paises).find((p) => named(p) && p.id === id))
    .filter(Boolean).map((p) => list(p, true)).filter((p) => p.items.length);
  const rows = arr(j.rows).filter(named).slice(0, 7).map((r) => list(r, !!r.wide)).filter((r) => r.items.length);
  return hero.length || rows.length || paises.length || novela ? { hero, novela, paises, rows } : null;
}

let mem = null; // { raw, value }: la copia ya leída (o la que no cupo en el storage)

function stored() {
  let raw = null;
  try { raw = globalThis.kino.storage.get(KEY) || null; } catch (_) { /* sin storage */ }
  if (!raw) return mem && mem.raw === null ? mem.value : null;
  if (mem && mem.raw === raw) return mem.value;
  try {
    const s = JSON.parse(raw);
    if (![s.data.hero, s.data.rows, s.data.paises].every(Array.isArray)) return null;
    mem = { raw, value: s };
    return s;
  } catch (_) { return null; }
}

/** La copia guardada, lista para dibujar, o null. Sin red. */
export function readTele() {
  const d = stored()?.data;
  if (!d) return null;
  const rows = (l) => l.map((r) => ({ ...r, items: r.items.map(unpackItem) }));
  return { hero: d.hero.map(unpackItem), novela: d.novela ? unpackItem(d.novela) : null, paises: rows(d.paises), rows: rows(d.rows) };
}

export const teleStale = (now = Date.now()) => { const s = stored(); return !s || !(now - s.at < TTL_MS); };

async function fetchFrom(url) {
  try {
    const res = await globalThis.kino.fetch(url, { method: "GET", cookies: false, timeoutMs: TIMEOUT_MS });
    const st = Number(res?.status) || 0;
    if (st && (st < 200 || st >= 300)) return null;
    const json = JSON.parse(typeof res?.text === "function" ? await res.text() : String(res?.body || ""));
    const data = parseTele(json);
    return data && { json, data, made: Math.min(Date.parse(json.generatedAt), Date.now()) }; // una fecha futura no la vuelve eterna
  } catch (_) { return null; }
}

const whole = (d) => d.hero.length > 0 && d.rows.length > 0;

/**
 * Si la copia falta o tiene >= 2 h (o `force`), baja la nueva y la guarda. true si guardó. Nunca lanza.
 * La copia guardada solo la reemplaza una buena: publicada después (o igual) y no menos completa.
 */
export async function refreshTele(force = false) {
  if (!force && !teleStale()) return false;
  let got = await fetchFrom(TELE_RAW_URL);
  if (!got || Date.now() - got.made > OLD_MS) { // raw falta o está vieja: el Release, y queda la más nueva
    const other = await fetchFrom(TELE_URL);
    if (other && !(got && got.made >= other.made)) got = other;
  }
  if (!got) return false;
  const { json, data, made } = got;
  const kept = stored();
  if (kept && (made < (kept.made || 0) || (whole(kept.data) && !whole(data)))) return false;
  const all = [json.novela, ...(Array.isArray(json.hero) ? json.hero : []), ...[...(json.paises || []), ...(json.rows || [])].flatMap((r) => r?.items || [])].filter(okItem);
  rememberIds([{ items: all }], []); // trailer() los lee sin red, como los de home.json
  const value = { at: Date.now(), made, data };
  let raw = JSON.stringify(value);
  try {
    if (raw.length > MAX_STORED) throw new Error("big");
    globalThis.kino.storage.set(KEY, raw);
  } catch (_) { // shortcut: sin espacio la nueva queda solo en memoria (se vuelve a bajar en la próxima sesión)
    try { raw = globalThis.kino.storage.get(KEY) || null; } catch (_) { raw = null; }
  }
  mem = { raw, value };
  return true;
}
export const resetTele = () => { mem = null; };

const slug = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, "_");
/** El fondo ancho de un título del catálogo (`bd`, ruta de TMDB o URL), o "". */
const wideOf = (i) => i.backdrop || (i.bd ? (i.bd.startsWith("/") ? TMDB_BD + i.bd : i.bd) : "");

/** Los datos de "la tele en vivo" armados con lo que ya carga el catálogo: destacados y filas (sin novela ni países). */
export function teleFromRows(rows, featured) {
  const vod = (Array.isArray(rows) ? rows : []).filter((r) => r.items.length && r.items[0].kind !== "live");
  const withWide = (i) => (wideOf(i) ? { ...i, backdrop: wideOf(i) } : i);
  let hero = (Array.isArray(featured) ? featured : []).filter((f) => f.backdrop);
  if (!hero.length) hero = vod.map((r) => r.items[0]).map((i) => ({ ...i, backdrop: wideOf(i) || i.poster })).filter((i) => i.backdrop);
  return { hero: hero.filter((i, k) => hero.findIndex((x) => x.id === i.id) === k).slice(0, 5), novela: null, paises: [],
    rows: vod.map((r) => ({ id: slug(r.id), title: r.title, titleEn: r.titleEn || r.title, ...(r.ref ? { ref: r.ref } : {}), items: r.items.map(withWide) })) };
}

/** El archivo, completado con las filas en lo que le falte (hero o filas). */
export const teleData = (file, built) => (!file ? built : { ...file, hero: file.hero.length ? file.hero : built.hero, rows: file.rows.length ? file.rows : built.rows });
