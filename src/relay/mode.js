// Modo relay de respaldo: se activa cuando la activación directa falla por causas del portal (no de red).
// `tltv:mode` = {relay:true, since, retryAt}; pasado retryAt la pantalla reintenta el modo directo.
import { getJson, setJson, remove } from "./store.js";

export const MODE_KEY = "tltv:mode";
export const RETRY_MS = 6 * 60 * 60_000;

export function relayMode() {
  const o = getJson(MODE_KEY);
  return o && o.relay === true ? o : null;
}
export function setRelayMode(now = Date.now()) {
  const prev = relayMode();
  setJson(MODE_KEY, { relay: true, since: (prev && prev.since) || now, retryAt: now + RETRY_MS });
}
export function clearRelayMode() { remove(MODE_KEY); }
export function directRetryDue(now = Date.now()) {
  const m = relayMode();
  return !m || now >= Number(m.retryAt || 0);
}
