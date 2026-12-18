// Fachada del plugin: conecta los 5 exports que Kino invoca y mapea errores a kino.error.
import * as catalog from "./catalog.js";
import * as vod from "./vod.js";
import * as live from "./live.js";
import { decodeRef } from "./refs.js";
import { PortalError } from "./portal.js";
import { beginCall } from "./relay/flight.js";
import { afterHome } from "./relay/contrib.js";
import { relayPrepare } from "./relay/catalog.js";
import { inRelay } from "./auth.js";

const KINO_CODES = new Set(["auth_required", "not_found", "geo_blocked", "rate_limited", "unavailable"]);

function toKinoError(e) {
  const k = globalThis.kino;
  const mk = k && typeof k.error === "function" ? k.error : (c, d) => new Error(c + ": " + d);
  if (e && typeof e.code === "string" && KINO_CODES.has(e.code)) return e; // ya es un kino.error (p.ej. faltan credenciales)
  if (e instanceof PortalError) {
    const code = String(e.returnCode || "");
    if (code.startsWith("aaa") || String(e.message || "").includes("登录")) {
      return mk("auth_required", "sesión TeleLatino");
    }
    return mk("unavailable", "portal " + code);
  }
  return mk("unavailable", String((e && e.message) || e));
}

async function guard(fn) {
  try {
    return await fn();
  } catch (e) {
    throw toKinoError(e);
  }
}

export async function home() {
  beginCall();
  await scr.prefetchHomeSnap(); // al instalar ("Preparando…"): deja el catálogo listo para la primera apertura
  const startedAt = Date.now();
  const rows = await guard(() => catalog.home({ enrich: true }));
  try { Promise.resolve(afterHome(startedAt)).catch(() => {}); } catch (_) { /* nunca falla el Home */ }
  return rows;
}
// Kino no pone el póster de TMDB en búsqueda ni "Ver más": lo no cacheado se busca aquí (8 títulos máx., dentro del límite de la llamada).
async function withTmdb(items, deadline) {
  if (Array.isArray(items) && items.length) await scr.enrichArt([{ items }], [], undefined, deadline, 8).catch(() => {});
}
export async function search(query) {
  beginCall();
  const deadline = Date.now() + 13000; // Kino corta search a los 15 s
  const items = await guard(() => catalog.search(query && typeof query === "object" && query.q != null ? query.q : query));
  await withTmdb(items, deadline);
  return items;
}
export async function browse(ref, cursor) {
  beginCall();
  const deadline = Date.now() + 18000; // Kino corta browse a los 20 s
  const page = await guard(() => catalog.browse(ref, cursor));
  await withTmdb(page && page.items, deadline);
  return page;
}
// Nunca lanza (null): la página de la película sigue con la búsqueda por título de Kino.
export async function details(ref) {
  beginCall();
  return catalog.details(ref);
}
// Tráiler de IMDb del título (capacidad trailer); nunca lanza (null = sin tráiler).
import { trailer as lookupTrailer } from "./trailer.js";
export async function trailer(ref) {
  beginCall();
  return lookupTrailer(ref);
}
export async function episodes(ref) {
  beginCall();
  return guard(() => vod.episodes(ref));
}
export async function resolve(ref) {
  beginCall();
  return guard(() => (decodeRef(ref).kind === "live" ? live.resolve(ref) : vod.resolve(ref)));
}
// Canales en vivo (pestaña "En Vivo", capacidad channels). sign() refirma el Content-Auth en cada petición HLS.
export async function liveCategories() {
  beginCall();
  return guard(() => live.liveCategories());
}
export async function liveChannels(query) {
  beginCall();
  return guard(() => live.liveChannels(query || {}));
}
export async function liveSearch(query) {
  beginCall();
  return guard(() => live.liveSearch(query || {}));
}
// Play ahead de Kino (port de Xuper plugin.js): solo tiene sentido por el relay; nunca lanza.
export async function prepare(ref) {
  beginCall();
  return inRelay() ? relayPrepare(ref) : null;
}
export { sign } from "./sign-o3.js";
// Pantalla de cuenta (registro + login) que Kino abre antes del catálogo; maneja sus propios errores.
import * as scr from "./screen.js";
export async function screen(arg) { beginCall(); return scr.screen(arg); }
export async function screenEvent(ev) { beginCall(); return scr.screenEvent(ev); }

// Panel del reproductor: capítulos (serie) o relacionados (película).
import * as pnl from "./panel.js";
export async function panel(ctx) { beginCall(); return pnl.panel(ctx); }
export async function panelAction(ev) { beginCall(); return pnl.panelAction(ev); }
