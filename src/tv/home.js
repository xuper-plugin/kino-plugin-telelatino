// The TV's main screen (structure of MegaVideo's src/ui/tv.js + section.js + menu.js): the nav on top, then by state.tvSection
// the home (backdrop + head with focus + rows), a catalog world (titleGrid of 6 columns, paginated), Explorar (the filter page) or
// the "Más" menu. `parts` carries what lives in screen.js (footballSection, filterPage), so this folder never imports it back.
import { adultsSupported } from "../adultGate.js";
import { caps, tvShell, SECTIONS, sp } from "./shell.js";
import { scrimDown, scrimRight } from "./brand.js";
import { railNode, top10Node, moodsNode, focusDataOf } from "./rows.js";
import { teleTvView, teleLiveView } from "../ui/teleTv.js";

export const INFO_H = 240; // dp: the head (clear of the nav, title, line, button)
const NAV_CLEAR = 64; // dp under the screen's top: the nav's row
const FILL = { top: 0, left: 0, right: 0, bottom: 0 };
const twin = (es, en, k = "text") => ({ [k]: es, [k + "En"]: en });
const isLiveRow = (r) => r && Array.isArray(r.items) && r.items.length > 0 && r.items[0].kind === "live";
const rootOf = (section, extra = {}) => ({ ...(section === "home" ? {} : { onBack: "nav.home" }), ...extra });

const message = (ctx, body) => tvShell(ctx, { section: "home", body: { type: "Column", key: "tvMsg", flex: 1, gap: 12, padding: { start: sp(48 + caps(ctx).insets.left), end: 16 }, children: body } });

function homeView(ctx, parts) {
  const state = ctx.state || {};
  const c = caps(ctx);
  const rows = Array.isArray(state.home) ? state.home : null;
  if (state.homeError) return message(ctx, [{ type: "MaterialBanner", role: "error", title: "No se pudo cargar el catálogo", titleEn: "Could not load the catalog", text: state.homeError },
    { type: "ElevatedButton", key: "retry", icon: "refresh", ...twin("Reintentar", "Retry", "labelText"), onPressed: "retry" }]);
  if (!rows) return message(ctx, [0, 1, 2].map((i) => ({ type: "Skeleton", key: "sk" + i, shape: "card" })));
  if (!rows.length) return message(ctx, [{ type: "Text", key: "empty", color: "muted", ...twin("No hay títulos por ahora", "No titles for now") }]);

  const fd = c.focusDetails;
  const side = sp(48 + c.insets.left);
  const featured = Array.isArray(state.featured) ? state.featured : [];
  const backdrops = Object.fromEntries(featured.filter((f) => f.backdrop).map((f) => [f.id, f.backdrop]));
  let first = null; // the first card that took part: the lead when there is no featured
  const fl = fd && c.focusLogo; // the title's logo (caps focusLogo): Kino shows it in the "logo" slot and hides the title text while there is one
  let firstLogo = "";
  const focus = fd ? (card) => { const f = focusDataOf(card, backdrops, fl); if (!first) first = { card, f }; if (!firstLogo && f.logo) firstLogo = f.logo; return f; } : undefined;

  const live = rows.filter(isLiveRow), rest = rows.filter((r) => !isLiveRow(r));
  const top = Array.isArray(state.top10) && state.top10.length >= 3 ? state.top10 : [];
  const picks = Array.isArray(state.picks) && state.picks.length ? [{ id: "picks", title: "Para ver hoy", titleEn: "To watch today", items: state.picks }] : [];
  const out = [
    ...live.flatMap((r) => parts.footballSection(r)),
    ...(top.length ? [top10Node(top, { focus })] : []),
    moodsNode(rest),
    ...picks.map((r) => railNode(r, { wide: true, focus })),
    ...rest.map((r) => railNode(r, { focus })),
  ];

  const f0 = featured[0];
  const lead = f0 ? { card: f0, title: f0.title, sub: [f0.year, f0.genre].filter(Boolean).join(" · "), backdrop: f0.backdrop }
    : first ? { card: first.card, title: first.f.title, sub: first.f.subtitle, backdrop: first.f.backdrop } : null;
  const slot = (name) => (fd ? { focusSlot: name } : {});
  const backdrop = lead && (lead.backdrop || (featured.find((f) => f.backdrop) || {}).backdrop) || "";
  const back = [
    ...(lead && backdrop ? [{ type: "Image", key: "tvBackdrop", url: backdrop, fit: "cover", alt: lead.title, altEn: lead.title, positioned: FILL, ...slot("backdrop") }] : []),
    { type: "Image", key: "tvScrimRight", url: scrimRight(), fit: "cover", alt: "", altEn: "", positioned: FILL },
    { type: "Image", key: "tvScrimDown", url: scrimDown(), fit: "cover", h: 320, alt: "", altEn: "", positioned: { left: 0, right: 0, bottom: 0, height: 320 } },
  ];
  const head = { type: "Column", key: "tvHead", padding: { top: 0, bottom: 0, start: side, end: 0 }, positioned: { top: 0, left: 0, right: 0, height: INFO_H }, children: [
    { type: "Spacer", key: "tvHeadTop", h: NAV_CLEAR },
    ...(lead ? [{ type: "Column", key: "tvHeadText", w: 560, gap: 8, children: [
      ...(fl && (first && first.f.logo || firstLogo) ? [{ type: "Image", key: "tvLogoSlot", url: (first && first.f.logo) || firstLogo, fit: "contain", w: 320, h: 120, alignSelf: "start", alt: lead.title, altEn: lead.title, focusSlot: "logo" }] : []),
      { type: "Text", key: "tvTitle", style: "h1", bold: true, maxLines: 1, text: lead.title, textEn: lead.title, ...slot("title") },
      { type: "Text", key: "tvSub", style: "caption", color: "muted", maxLines: 2, text: lead.sub, textEn: lead.sub, ...slot("subtitle") },
    ] }] : []),
  ] };
  const list = { type: "SingleChildScrollView", key: "tvRows", gap: 24, padding: { top: 0, bottom: 24, start: side, end: sp(16 + c.insets.right) },
    positioned: { top: INFO_H, left: 0, right: 0, bottom: 0 }, children: out };
  return tvShell(ctx, { section: "home", body: [head, list], back, root: rootOf("home"), inset: false });
}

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
function menuView(ctx, parts) {
  const c = caps(ctx);
  const tile = (key, icon, es, en, onTap) => ({ type: "ListTile", key, leading: { type: "Icon", key: key + "-icon", name: icon }, ...twin(es, en, "title"), onTap });
  const body = { type: "SingleChildScrollView", key: "menu", flex: 1, padding: { top: 0, bottom: 0, start: sp(8 + c.insets.left), end: sp(8 + c.insets.right) }, children: [
    { type: "Text", key: "menuTitle", style: "h4", bold: true, padding: { x: 16, y: 8 }, ...twin("Más", "More") },
    // el Inicio de tele.json no tiene a la vista géneros, Infantil ni Explorar: quedan aquí
    ...(parts.tele ? [tile("menu-genres", "movie", "Géneros", "Genres", "toGenres"), tile("menu-kids", "mood", "Infantil", "Kids", "nav.infantil"), tile("menu-explore", "tune", "Explorar", "Explore", "nav.explore")] : []),
    tile("menu-settings", "settings", "Ajustes", "Settings", "toSettings"),
    ...(adultsSupported() ? [tile("menu-adult", "heart", "Adultos +18", "Adults +18", "toAdult")] : []), // +18: solo si Kino informa su bloqueo
  ] };
  return tvShell(ctx, { section: "menu", body, root: rootOf("menu") });
}

/** The TV's tree for route "main"; `ctx` is the screen's context (state, caps, insets). */
export function tvMain(ctx, parts) {
  const id = (ctx.state && ctx.state.tvSection) || "home";
  if (id === "menu") return menuView(ctx, parts);
  if (id === "envivo" && parts.tele) return teleLiveView(ctx, parts.tele);
  if (id === "explore") return exploreView(ctx, parts);
  const sec = SECTIONS.find((s) => s.id === id && s.column);
  return sec ? worldView(ctx, sec) : parts.tele ? teleTvView(ctx, parts.tele) : homeView(ctx, parts);
}
