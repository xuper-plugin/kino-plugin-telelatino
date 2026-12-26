// The TV's navigation events ("nav.<section>" and the worlds' pagination); the screen only routes them here.
import { filterResults } from "../filters.js";
import { SECTIONS } from "./shell.js";
import { fitList } from "../fitState.js";

/** "nav.<sec>": switches state.tvSection; a world loads page 1 of its portal column, Explorar loads the filter data once (`deps.explore`). */
export async function navEvent(sec, state, deps) {
  // tvFrom: al volver al Inicio, el foco queda en la sección de la que se sale
  if (sec === "home") return { state: { tvSection: sec, ...(state.tvSection && state.tvSection !== "home" ? { tvFrom: state.tvSection } : {}) } };
  if (sec === "menu" || sec === "envivo") return { state: { tvSection: sec } };
  if (sec === "explore") {
    const r = await deps.explore().catch(() => null);
    return { state: { ...(r && r.state), tvSection: "explore" } };
  }
  const column = SECTIONS.find((s) => s.id === sec).column;
  if (state.secId === column && Array.isArray(state.secItems) && !state.secError) return { state: { tvSection: sec } };
  try {
    const r = await filterResults({ columnId: column, page: 1, language: "es" });
    return { state: { tvSection: sec, secId: column, secItems: r.items, secPage: 1, secNext: r.items.length > 0 && r.items.length < r.total, secError: null } };
  } catch (e) { return { state: { tvSection: sec, secId: column, secItems: [], secPage: 1, secNext: false, secError: deps.errorText(e) } }; }
}

/** The next page of the open world (titleGrid's onEndReached). */
export async function secMore(state) {
  if (!state.secNext || !state.secId) return null;
  try {
    const page = (state.secPage || 1) + 1;
    const r = await filterResults({ columnId: state.secId, page, language: "es" });
    const seen = new Set(state.secItems.map((i) => i.id));
    const fresh = r.items.filter((i) => !seen.has(i.id));
    const all = [...state.secItems, ...fresh], items = fitList(state, "secItems", all);
    return { state: { secItems: items, secPage: page, secNext: fresh.length > 0 && all.length < r.total } };
  } catch (_) { return { state: { secNext: false } }; } // cuts the pagination on error
}
