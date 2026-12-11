// Escudos estables de TheSportsDB por nombre de equipo, cacheados en kino.storage ("tltv:badges"). Nunca lanza.
import BADGES from "./badges.js"; // mapa estático nombre(normalizado)->escudo, pre-bajado: evita el 429 de la API en el device
const KEY = "tltv:badges";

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

// Solo mapa estático + caché, SIN red. Se usa dentro de home()/panel (bloqueantes) y Kino no tiene timers:
// una sola fetch colgada a TheSportsDB (key "123", que cuelga/429) llegaba a los 15 s y tumbaba toda la
// pantalla (timeout ~20 s de Kino). Los equipos sin mapa quedan "" y caen al ⚽. badgeFor (con red) se
// conserva para regenerar el mapa estático fuera del device.
export function badgesFor(names) {
  const out = {};
  try {
    const cached = loadCache();
    for (const n of new Set((names || []).filter((x) => typeof x === "string" && x.trim()))) {
      const norm = n.trim().toLowerCase();
      out[n] = (typeof BADGES[norm] === "string" && BADGES[norm]) ? BADGES[norm] : (typeof cached[norm] === "string" ? cached[norm] : "");
    }
  } catch (_) {}
  return out;
}
