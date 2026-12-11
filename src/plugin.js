// Fachada del plugin: conecta los 5 exports que Kino invoca y mapea errores a kino.error.
import * as catalog from "./catalog.js";
import * as vod from "./vod.js";
import * as live from "./live.js";
import { decodeRef } from "./refs.js";
import { PortalError } from "./portal.js";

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
  await prefetchHomeSnap(); // al instalar ("Preparando…"): deja el catálogo listo para la primera apertura
  return guard(() => catalog.home());
}
export async function search(query) {
  return guard(() => catalog.search(query && typeof query === "object" && query.q != null ? query.q : query));
}
export async function browse(ref, cursor) {
  return guard(() => catalog.browse(ref, cursor));
}
// Nunca lanza (null): la página de la película sigue con la búsqueda por título de Kino.
export async function details(ref) {
  return catalog.details(ref);
}
export async function episodes(ref) {
  return guard(() => vod.episodes(ref));
}
export async function resolve(ref) {
  return guard(() => (decodeRef(ref).kind === "live" ? live.resolve(ref) : vod.resolve(ref)));
}
// Canales en vivo (pestaña "En Vivo", capacidad channels). sign() refirma el Content-Auth en cada petición HLS.
export async function liveCategories() {
  return guard(() => live.liveCategories());
}
export async function liveChannels(query) {
  return guard(() => live.liveChannels(query || {}));
}
export { sign } from "./sign-o3.js";
// Pantalla de cuenta (registro + login) que Kino abre antes del catálogo; maneja sus propios errores.
export { screen, screenEvent } from "./screen.js";
import { prefetchHomeSnap } from "./screen.js";

// Panel del reproductor: capítulos (serie) o relacionados (película).
export { panel, panelAction } from "./panel.js";
