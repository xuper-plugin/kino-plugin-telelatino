// "La tele en vivo" (teléfono): tele.json, el Inicio propio de TeleLatino. Se carga como home.json (src/homeCache.js): la rama
// `data` por raw y, si falla o está vieja, el Release; copia compacta en kino.storage que la pantalla lee sin tocar la red.
import { packItem, unpackItem } from "./screen.js"; // ciclo con screen.js: solo se usa en tiempo de llamada
import { rememberIds } from "./homeCache.js";

export const TELE_URL = "https://github.com/xuper-plugin/kino-plugin-telelatino/releases/download/home/tele.json";
export const TELE_RAW_URL = "https://raw.githubusercontent.com/xuper-plugin/kino-plugin-telelatino/data/tele.json";
export const COUNTRIES = ["mexico", "espana", "brasil"];
const KEY = "tltv:tele", TTL_MS = 2 * 3600 * 1000, MAX_AGE_MS = 12 * 3600 * 1000, TIMEOUT_MS = 4000;
const MAX_STORED = 80 * 1024; // lleno son ~45 KB; el storage del plugin topa en 256 KB, compartidos con homeSnap (80 KB) y el arte

const https = (u) => typeof u === "string" && u.startsWith("https://");
const okItem = (i) => !!(i && /^[0-9A-Fa-f]{32}$/.test(i.id) && typeof i.ref === "string" && i.ref && typeof i.title === "string" && i.title && https(i.poster));
const pair = (p) => (p && typeof p.es === "string" && p.es ? { es: p.es, en: typeof p.en === "string" && p.en ? p.en : p.es } : undefined);
const named = (r) => r && typeof r.id === "string" && r.id && typeof r.title === "string" && r.title && Array.isArray(r.items);

/** { hero, novela, paises, rows } validado y compacto, o null (forma, antigüedad). Un título no se repite (mismo id o TMDB + tipo). */
export function parseTele(j, now = Date.now()) {
  const at = Date.parse(j?.generatedAt);
  if (j?.v !== 1 || !Number.isFinite(at) || now - at > MAX_AGE_MS || !Array.isArray(j.hero) || !Array.isArray(j.rows)) return null;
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
  const hero = j.hero.map((i) => take(i, "need")).filter(Boolean).slice(0, 5);
  const novela = take(j.novela, "need");
  const paises = COUNTRIES.map((id) => (Array.isArray(j.paises) ? j.paises : []).find((p) => named(p) && p.id === id))
    .filter(Boolean).map((p) => list(p, true)).filter((p) => p.items.length);
  const rows = j.rows.filter(named).slice(0, 7).map((r) => list(r, !!r.wide)).filter((r) => r.items.length);
  return hero.length && rows.length ? { hero, novela, paises, rows } : null;
}

let mem = null; // { raw, value }: la copia ya leída (o la que no cupo en el storage)

function stored() {
  let raw = null;
  try { raw = globalThis.kino.storage.get(KEY) || null; } catch (_) { /* sin storage */ }
  if (!raw) return mem && mem.raw === null ? mem.value : null;
  if (mem && mem.raw === raw) return mem.value;
  try {
    const s = JSON.parse(raw);
    if (!(s.data.hero.length && s.data.rows.length && Array.isArray(s.data.paises))) return null;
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
    return data && { json, data };
  } catch (_) { return null; }
}

/** Si la copia falta o tiene >= 2 h, baja la nueva y la guarda. true si guardó. Nunca lanza. */
export async function refreshTele() {
  if (!teleStale()) return false;
  const got = (await fetchFrom(TELE_RAW_URL)) || (await fetchFrom(TELE_URL));
  if (!got) return false;
  const { json, data } = got, value = { at: Date.now(), data };
  const all = [json.novela, ...json.hero, ...[...(json.paises || []), ...json.rows].flatMap((r) => r?.items || [])].filter(okItem);
  rememberIds([{ items: all }], []); // trailer() los lee sin red, como los de home.json
  let raw = JSON.stringify(value);
  try {
    if (raw.length > MAX_STORED) throw new Error("big");
    globalThis.kino.storage.set(KEY, raw);
  } catch (_) { raw = null; } // shortcut: sin espacio queda solo en memoria (se vuelve a bajar en la próxima sesión)
  mem = { raw, value };
  return true;
}
export const resetTele = () => { mem = null; };
