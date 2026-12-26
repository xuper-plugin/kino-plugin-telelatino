// The TV's frame (adapted from MegaVideo's src/ui/shell.js, TV branch only): a top text nav
// logo · Inicio · Películas · Series · Anime · Infantil · Explorar · Buscar · Más, the active section `selected`.
// Immersive (or a body that runs under the nav: `inset: false`): the nav floats over a Stack; else Column [nav, content] under Kino's bar.
import { LOGO } from "../logo.js";
import { scrimTop } from "./brand.js";

const PILL_TOP = 8; // dp under the status bar
const TV_RIGHT = 96; // the nav stops short of Kino's Close
const SIZES = [16, 24, 32, 40, 48, 64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640]; // Kino's size scale
const SPACES = [0, 4, 8, 12, 16, 24, 32, 48]; // Kino's spacing scale
/** The smallest size of Kino's scale that is at least `n` dp. */
export const snap = (n) => SIZES.find((x) => x >= n) || SIZES[SIZES.length - 1];
/** The smallest step of Kino's spacing scale that is at least `n` dp. */
export const sp = (n) => { const v = SPACES.find((x) => x >= n); return v === undefined ? SPACES[SPACES.length - 1] : v; };

const dp = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 400) : 0; };
/** `{ immersive, focusDetails, searchHere, insets }` of a screen context (`caps` list + `insets`); missing = false / 0. */
export function caps(ctx) {
  const c = ctx && typeof ctx === "object" ? ctx : {};
  const list = Array.isArray(c.caps) ? c.caps : [];
  const i = c.insets && typeof c.insets === "object" ? c.insets : {};
  return { immersive: list.includes("immersive"), focusDetails: list.includes("focusDetails"), searchHere: list.includes("searchHere"), focusLogo: list.includes("focusLogo"),
    insets: { top: dp(i.top), bottom: dp(i.bottom), left: dp(i.left), right: dp(i.right) } };
}

/** The sections of the menu: id (state.tvSection; the event is "nav." + id), label, and the portal column of a catalog world. */
export const SECTIONS = [
  { id: "home", label: "Inicio", labelEn: "Home" },
  { id: "peliculas", label: "Películas", labelEn: "Movies", column: 3723 },
  { id: "series", label: "Series", labelEn: "Series", column: 3724 },
  { id: "anime", label: "Anime", labelEn: "Anime", column: 71841 },
  { id: "infantil", label: "Infantil", labelEn: "Kids", column: 3725 },
  { id: "explore", label: "Explorar", labelEn: "Explore" },
];
const NAV_RE = /^nav\.(home|envivo|peliculas|series|anime|infantil|explore|menu)$/;
/** The section a "nav.<section>" event names, or null for any other event. */
export const navSection = (name) => { const m = typeof name === "string" ? NAV_RE.exec(name) : null; return m ? m[1] : null; };

const twin = (es, en, k = "labelText") => ({ [k]: es, [k + "En"]: en });

function tvNav(section, searchHere) {
  const tabs = [...SECTIONS.map((s) => ({ value: s.id, ...twin(s.label, s.labelEn, "label") })), { value: "menu", label: "Más", labelEn: "More" }];
  // a section with no tab sends no `value`: Kino then marks the first tab
  const value = tabs.some((t) => t.value === section) ? { value: section } : {};
  return { type: "Row", key: "tvNav", gap: 8, crossAxisAlignment: "center", children: [
    { type: "Image", key: "tvWordmark", url: LOGO, aspect: "1:1", fit: "contain", h: 32, w: 32, alt: "TeleLatino TV", altEn: "TeleLatino TV" },
    { type: "tabs", key: "tvTabs", flex: 1, divider: false, onChange: "nav", tabs, ...value },
    { type: "IconButton", key: "nav-search", icon: "search", ...twin("Buscar", "Search"), ...twin("Buscar", "Search", "tooltip"),
      onPressed: { go: searchHere ? { search: { q: "" } } : { searchScreen: true } } },
  ] };
}

/**
 * The TV frame around `body` (a node or a list) for [section]. `root`: fields of the root Scaffold (onBack, every).
 * `inset: false` lets the body run under the floating nav (the caller positions it); `back`: nodes drawn behind (backdrop, scrims).
 */
// Kino (TvScreenFocusRules.tvMultiAcross) trata un scroll horizontal como una columna: al subir a una fila entra por su última
// tarjeta («Ver todo») y no por la más cercana. Con las tarjetas dentro de un Row, Kino ve "varias lado a lado" y deja que
// Android elija por geometría. shortcut: quitar cuando Kino trate el scroll horizontal como fila.
function rowWrap(n) {
  if (!n || typeof n !== "object" || Array.isArray(n)) return n;
  let out = Array.isArray(n.children) ? { ...n, children: n.children.map(rowWrap) } : n;
  if (out.type === "SingleChildScrollView" && out.direction === "horizontal" && out.children.length > 1) {
    const { gap, children, ...rest } = out;
    out = { ...rest, children: [{ type: "Row", key: out.key + "-in", ...(gap != null ? { gap } : {}), children }] };
  }
  return out;
}

export function tvShell(ctx, { section = "home", body, root = {}, inset = true, back = [] } = {}) {
  const c = caps(ctx);
  const nodes = (Array.isArray(body) ? body : [body]).map(rowWrap);
  const { insets } = c;
  const nav = tvNav(section, c.searchHere);
  if (c.immersive || !inset) {
    const content = inset ? [{ type: "Column", key: "cineBody", positioned: { top: 0, left: 0, right: 0, bottom: 0 }, children: [
      { type: "Spacer", key: "cineTop", h: snap(PILL_TOP + 56) },
      { type: "Column", key: "cineContent", flex: 1, padding: { start: sp(insets.left), end: sp(insets.right), bottom: sp(insets.bottom) }, children: nodes }] }] : nodes;
    const floating = { ...nav, positioned: { top: PILL_TOP + insets.top, left: 48 + insets.left, right: TV_RIGHT + insets.right } };
    // top strip behind the nav so its tabs read over a light backdrop; between the backdrop and the body (does not dim the header)
    const topScrim = { type: "Image", key: "tvScrimTop", url: scrimTop(), fit: "cover", alt: "", altEn: "", h: snap(140 + insets.top), positioned: { top: 0, left: 0, right: 0, height: snap(140 + insets.top) } };
    return { type: "Scaffold", ...(c.immersive ? { immersive: true } : {}), ...root, body: { type: "Stack", key: "cine", children: [...back, topScrim, ...content, floating] } };
  }
  return { type: "Scaffold", ...root, body: { type: "Column", key: "cine", children: [nav, { type: "Column", key: "cineContent", flex: 1, children: nodes }] } };
}
