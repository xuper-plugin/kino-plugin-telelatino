// Bearer del backend al abrir la pantalla (kino.identity solo responde dentro de screen/screenEvent).
// Una vez por apertura; si falla, backoff exponencial (30 s .. 10 min) para "open"; "retry" (acción de la persona) siempre prueba.
import { currentBearer, ensureBearer, isNotMember } from "./api.js";
import { isUpdateKino } from "./kinoGate.js";
import { getJson, setJson, remove } from "./store.js";

const FAIL_KEY = "tltv:relay:mintFail";
const BACKOFF_MIN_MS = 30_000;
const BACKOFF_MAX_MS = 10 * 60_000;

/** Código de pantalla (constsError) de un fallo de sign-in. */
export function blockOf(e) {
  if (isNotMember(e)) return "not_member";
  if (isUpdateKino(e)) return "update_kino";
  if (e && e.code === "not_available") return "not_available";
  return "unavailable";
}

/** → { status: "ok" | "skip" | "failed", block?: código } */
export async function mintOnOpen({ force = false, now = Date.now() } = {}) {
  if (await currentBearer()) return { status: "ok" };
  const f = getJson(FAIL_KEY);
  if (!force && f && f.at > 0 && now - f.at >= 0 && now - f.at < Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** Math.max(0, (f.n || 1) - 1))) {
    return { status: "skip", block: f.block };
  }
  const n = ((f && f.n) || 0) + 1;
  setJson(FAIL_KEY, { at: now, n, block: "unavailable" }); // provisional: si Kino corta la llamada por tiempo, el próximo open igual espera
  try {
    await ensureBearer();
    remove(FAIL_KEY);
    return { status: "ok" };
  } catch (e) {
    const block = blockOf(e);
    setJson(FAIL_KEY, { at: now, n, block });
    return { status: "failed", block };
  }
}
