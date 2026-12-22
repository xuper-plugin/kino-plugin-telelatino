// Config del relay: subconjunto de Xuper src/config.js (cambios de configuración: serverUrl, PLUGIN_ID, PLUGIN_VERSION).
export const DEFAULT_SERVER = "https://x.xkplugins.site";

/** Debe igualar kino-plugin.json `version`. */
export const PLUGIN_VERSION = "0.13.14";

/** El Kino mínimo (port de Xuper config.js). El backend puede subirlo (kinoGate.js). */
export const MIN_KINO_FLOOR = "0.9.91";

/** Debe igualar kino-plugin.json `id`: Kino firma este id en la identidad y /session lo verifica. */
export const PLUGIN_ID = "telelatino-tv";

export function serverUrl() {
  return DEFAULT_SERVER;
}

/** The visible language (es/en), the host's when it has one. */
export function lang() {
  try { return (typeof kino !== "undefined" && kino.lang) === "en" ? "en" : "es"; } catch (_) { return "es"; }
}
