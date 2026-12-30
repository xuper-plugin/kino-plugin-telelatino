// The TV's main screen (structure of MegaVideo's src/ui/tv.js + section.js + menu.js): by state.tvSection the Home
// ("La tele en vivo", built by screen.js), "En vivo", a catalog world (titleGrid of 6 columns, paginated), Explorar (the filter
// page) or the "Más" menu. `parts` carries what lives in screen.js (home, matches, filterPage), so this folder never imports it back.
import { adultsSupported } from "../adultGate.js";
import { caps, tvShell, SECTIONS, sp } from "./shell.js";
import { teleLiveView } from "../ui/teleTv.js";

const twin = (es, en, k = "text") => ({ [k]: es, [k + "En"]: en });
const rootOf = (section, extra = {}) => ({ ...(section === "home" ? {} : { onBack: "nav.home" }), ...extra });

/** A catalog world (Películas, Series, Anime, Infantil): the portal's filter results of its column, 6 columns, paginated. */
function worldView(ctx, sec) {
  const state = ctx.state || {};
  const c = caps(ctx);
  const loaded = state.secId === sec.column && Array.isArray(state.secItems);
  const content = state.secError && loaded ? [{ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.secError }]
    : !loaded ? [{ type: "Skeleton", key: "secSkeleton", shape: "block", height: 160 }]
      : !state.secItems.length ? [{ type: "Text", key: "secEmpty", color: "muted", ...twin("Sin títulos", "No titles") }]
        : [{ type: "titleGrid", key: "sec-" + sec.column, items: state.secItems, columns: 6, flex: 1, onEndReached: { event: "secMore" }, loadingMore: !!state.secLoading, done: !state.secNext }, ...(state.secNext ? [{ type: "Text", key: "secMoreHint", text: "Cargando más contenido…", textEn: "Loading more…", style: "caption", color: "muted", textAlign: "center" }] : [])];
  const body = { type: "Column", key: "secPage", flex: 1, gap: 12, padding: { top: 0, bottom: 0, start: sp(48 + c.insets.left), end: sp(16 + c.insets.right) }, children: [
    { type: "Text", key: "secTitle", style: "h4", bold: true, ...twin(sec.label, sec.labelEn) }, ...content] };
  return tvShell(ctx, { section: sec.id, body, root: rootOf(sec.id) });
}

function exploreView(ctx, parts) {
  const page = parts.filterPage(ctx.state || {});
  return tvShell(ctx, { section: "explore", body: { ...page.body, flex: 1 }, root: rootOf("explore", page.every ? { every: page.every } : {}) });
}

/** "Más": Ajustes and Adultos +18 (the existing gate answers toAdult). */
function menuView(ctx) {
  const c = caps(ctx);
  const lost = !!ctx.state?.loadError; // sin sesión solo Géneros puede abrir algo
  const tile = (key, icon, es, en, onTap) => ({ type: "ListTile", key, leading: { type: "Icon", key: key + "-icon", name: icon }, ...twin(es, en, "title"), onTap });
  const body = { type: "SingleChildScrollView", key: "menu", flex: 1, padding: { top: 0, bottom: 0, start: sp(8 + c.insets.left), end: sp(8 + c.insets.right) }, children: [
    { type: "Text", key: "menuTitle", style: "h4", bold: true, padding: { x: 16, y: 8 }, ...twin("Más", "More") },
    // el Inicio no tiene a la vista géneros, Infantil ni Explorar: quedan aquí
    ...(ctx.state?.home?.length ? [tile("menu-genres", "movie", "Géneros", "Genres", "toGenres")] : []),
    ...(lost ? [] : [tile("menu-kids", "mood", "Infantil", "Kids", "nav.infantil"), tile("menu-explore", "tune", "Explorar", "Explore", "nav.explore"),
      tile("menu-settings", "settings", "Ajustes", "Settings", "toSettings")]),
    ...(!lost && adultsSupported() ? [tile("menu-adult", "heart", "Adultos +18", "Adults +18", "toAdult")] : []), // +18: solo si Kino informa su bloqueo
  ] };
  return tvShell(ctx, { section: "menu", body, root: rootOf("menu") });
}

/** The TV's tree for route "main"; `ctx` is the screen's context (state, caps, insets). */
export function tvMain(ctx, parts) {
  const id = (ctx.state && ctx.state.tvSection) || "home";
  // sin sesión, Explorar y un Menú vacío no tienen nada: el Inicio
  if (ctx.state?.loadError && (id === "explore" || (id === "menu" && !ctx.state.home?.length))) return parts.home();
  if (id === "menu") return menuView(ctx);
  if (id === "envivo") return teleLiveView(ctx, { matches: parts.matches });
  if (id === "explore") return exploreView(ctx, parts);
  const sec = SECTIONS.find((s) => s.id === id && s.column);
  return sec ? worldView(ctx, sec) : parts.home();
}
