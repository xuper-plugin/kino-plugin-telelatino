// Escudos estables de TheSportsDB por nombre de equipo, cacheados en kino.storage ("tltv:badges"). Nunca lanza.
import BADGES from "./badges.js"; // mapa estático nombre(normalizado)->escudo, pre-bajado: evita el 429 de la API en el device
const KEY = "tltv:badges";
const LIMIT = 1; // secuencial: la key gratis "123" devuelve 429 ante un burst; 1-por-vez + cache evita gatillarlo

function store() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}
function loadCache() {
  try { const o = JSON.parse(store()?.get(KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (_) { return {}; }
}
function saveCache(norm, url) {
  try { const s = store(); if (!s) return; const c = loadCache(); c[norm] = url; s.set(KEY, JSON.stringify(c)); } catch (_) {}
}

export function parseTeams(json) {
  const teams = json && Array.isArray(json.teams) ? json.teams.filter(Boolean) : [];
  const t = teams.find((x) => x.strSport === "Soccer") || teams[0];
  return t && typeof t.strBadge === "string" ? t.strBadge : "";
}

export async function badgeFor(name, { fetchImpl } = {}) {
  try {
    const norm = String(name || "").trim().toLowerCase();
    if (!norm) return "";
    if (typeof BADGES[norm] === "string" && BADGES[norm]) return BADGES[norm]; // mapa estático: sin llamada a la API (cero 429)
    const cached = loadCache();
    if (typeof cached[norm] === "string") return cached[norm];
    const f = fetchImpl || globalThis.kino?.fetch;
    if (typeof f !== "function") return "";
    // Sin timeout propio: Kino no tiene AbortController/timers y kino.fetch ya corta a los 15 s.
    const res = await f("https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=" + encodeURIComponent(name.trim()), {});
    if (!res || res.ok === false || (res.status && res.status >= 400)) return "";
    const json = typeof res.json === "function" ? await res.json() : JSON.parse(await res.text());
    if (!json || typeof json !== "object") return "";
    const url = parseTeams(json);
    saveCache(norm, url); // API respondió: "" = no-match confirmado
    return url;
  } catch (_) { return ""; }
}

export async function badgesFor(names, { fetchImpl } = {}) {
  const out = {};
  try {
    const uniq = [...new Set((names || []).filter((n) => typeof n === "string" && n.trim()))];
    let i = 0;
    const worker = async () => { while (i < uniq.length) { const n = uniq[i++]; out[n] = await badgeFor(n, { fetchImpl }); } };
    await Promise.all(Array.from({ length: Math.min(LIMIT, uniq.length) }, worker));
  } catch (_) {}
  return out;
}
