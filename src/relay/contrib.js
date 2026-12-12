// Aporte de trial del portal: port de Xuper src/seedContrib.js (SOLO la parte "trial": maybeContributeTrial + afterHome).
// Excluido (masnew): maybeContribute / postSeed / mintAnonymous / portalReady. afterHome aquí solo intenta el trial
// (en Xuper intenta antes la semilla masnew y, si no la intentó, el trial).
import { contribTrial } from "./api.js";
import { getText, setText } from "./store.js";

export const CONTRIB_INTERVAL_MS = 3 * 3600_000;
const TOTAL_MS = 25_000;
export const HOME_CONTRIB_END_MS = 15_000;
export const CONTRIB_WINDOW_MS = 8_000;
const CONTRIBUTE_SETTING = "contributeSeeds";
const str = (v) => (typeof v === "string" ? v : v === null || v === undefined ? "" : String(v));
const WORD = /^[A-Za-z0-9_-]{1,24}$/;

function trace(event, fields) {
  const parts = ["seed_contrib", event];
  for (const [k, v] of Object.entries(fields || {})) {
    if (v === undefined || v === null) continue;
    const s = typeof v === "boolean" ? (v ? "1" : "0") : str(v);
    parts.push(k + "=" + (WORD.test(s) ? s : "?"));
  }
  try { kino.log(parts.join(" ")); } catch (_) { /* a breadcrumb never fails a call */ }
}

const enabled = () => {
  try { return kino.config.get(CONTRIBUTE_SETTING) !== false; } catch (_) { return true; }
};

let running = false;   // a second Home while one contribution is in flight must not start another

export const TRIAL_AT_KEY = "tltv:relay:contribTrialAt";
export const TRIAL_OFF_KEY = "tltv:relay:contribTrialOff";   // epoch ms until which this account is blocked by region
export const TRIAL_BLOCKED_MS = 7 * 24 * 3600_000;
const TRIAL_MIN_WINDOW_MS = 6_000;

const readStamp = (key) => { const v = Number(getText(key)); return Number.isFinite(v) && v > 0 ? v : null; };
const trialDue = (now) => {
  const last = readStamp(TRIAL_AT_KEY);
  if (last !== null && now - last >= 0 && now - last < CONTRIB_INTERVAL_MS) return false;
  const off = readStamp(TRIAL_OFF_KEY);
  return !(off !== null && now < off && off - now <= TRIAL_BLOCKED_MS);
};

export async function maybeContributeTrial({ deadline = Infinity } = {}) {
  if (running) return false;
  running = true;
  try {
    if (!enabled()) { trace("trial_skip", { why: "off" }); return false; }
    const now = Date.now();
    if (!trialDue(now)) { trace("trial_skip", { why: "rate" }); return false; }
    const end = Math.min(now + TOTAL_MS, Number.isFinite(deadline) ? deadline : Infinity);
    if (end - now < TRIAL_MIN_WINDOW_MS) { trace("trial_skip", { why: "time" }); return false; }
    setText(TRIAL_AT_KEY, String(now));
    const r = await contribTrial(end);
    if (!r.ok) {
      if (r.status === "blocked") setText(TRIAL_OFF_KEY, String(now + TRIAL_BLOCKED_MS));
      trace("trial_send", { ok: false, code: r.status });
      return false;
    }
    trace("trial_done", { ok: r.contributed ? 1 : 0, why: r.reason || undefined });
    return r.contributed;
  } catch (_) {
    return false;   // a contribution never throws into Home
  } finally {
    running = false;
  }
}

/** La oportunidad tras un Home que empezó en `homeStartedAt`, dentro del presupuesto de ese Home. */
export async function afterHome(homeStartedAt) {
  const deadline = Math.min(Date.now() + CONTRIB_WINDOW_MS, homeStartedAt + HOME_CONTRIB_END_MS);
  return (await maybeContributeTrial({ deadline })) || null;
}
