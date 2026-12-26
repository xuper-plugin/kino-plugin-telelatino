// Pantalla del plugin: paywall → activar trial anónimo → Home.
// Sin credenciales: cada "Ingresar" crea un device con 3 días de trial.
import { noteAdults, adultsSupported, adultsOpen } from "./adultGate.js";
import { getSession, resetSession, connect } from "./auth.js";
import { mintOnOpen } from "./relay/mint.js";
import { currentBearer, notMemberActive } from "./relay/api.js";
import { relayMode, clearRelayMode } from "./relay/mode.js";
import { lang } from "./relay/config.js";
import { kinoTooOld, updateKinoView } from "./relay/kinoGate.js";
import { home, featured, browse } from "./catalog.js";
import { makeTmdb, esTitle } from "./tmdb.js";
import { cachedArt, rememberArt, saveArt, cachedLogo, rememberLogo, saveLogos } from "./artCache.js";
import { PortalError } from "./portal.js";
import { LOGO } from "./logo.js";
import { filterSections, filterFacets, filterResults, DEFAULT_SECTION } from "./filters.js";
import { adultCategories, adultTitles, adultSearch } from "./adult.js";
import { KOFI, CAFECITO, paywallView, isWelcomed, markWelcomed } from "./paywall.js";
import { refreshConsts, hasConsts, constsFresh } from "./consts.js";
import { fetchHomeCache, liveRow, writeLiveCache, readLiveCache, oneGroup, oneGroupRows } from "./homeCache.js";
import { liveNow } from "./live.js";
import { tvMain } from "./tv/home.js";
import { navSection } from "./tv/shell.js";
import { navEvent, secMore } from "./tv/nav.js";
import { fitList, STATE_BUDGET } from "./fitState.js";
import { utf8Encode } from "./crypto.js";
import { COUNTRIES, readTele, teleStale, refreshTele } from "./tele.js";
import { telePage, menuButton, brand as teleBrand } from "./ui/tele.js";

const t = (text, textEn, extra) => ({ type: "Text", text, textEn, ...extra });

function bar(title, titleEn, leading) {
  return { type: "AppBar", mergeWithKinoBar: true, dense: true, title, titleEn, leading };
}
const closeBtn = { type: "IconButton", icon: "close", labelText: "Cerrar", labelTextEn: "Close", onPressed: { close: true } };
const backBtn = { type: "IconButton", icon: "arrow_back", labelText: "Atrás", labelTextEn: "Back", onPressed: "back" };

function page(appBar, children) {
  return {
    type: "Scaffold", appBar,
    body: { type: "SingleChildScrollView", children: [{ type: "Column", padding: { compact: 16, expanded: 32 }, gap: 16, children }] },
  };
}

// Página cuyo titleGrid pagina: SIN scroll (si no, Kino lo dibuja plano y con D-pad nunca pide más); el titleGrid lleva flex: 1.
function gridPage(appBar, children) {
  return { type: "Scaffold", appBar, body: { type: "Column", key: "gridPage", flex: 1, padding: { compact: 16, expanded: 32 }, gap: 16, children } };
}

function fmtPortalDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}



// ── Home helpers ──

const fit = (n) => [64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640].find((v) => v >= n) || 640;
const goTitle = (c) => ({ go: { title: { ref: c.ref, kind: c.kind, id: c.id, title: c.title } } });
const titleRail = (r, size) => ({ type: "titleRail", key: "row-" + r.id, title: r.title, titleEn: r.titleEn || r.title, items: r.items, ref: r.ref, size });
const heading = (es, en) => t(es, en, { style: "h4", bold: true });
// Rosa sólido 1x1 (#EC407A): el background de una caja solo acepta roles de color, así que para el rosa del tile +18 usamos una imagen.
const PINK_BG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGN441D1HwAGaAKmGwpRGAAAAABJRU5ErkJggg==";

function genreTiles(rows) {
  const tile = (r) => {
    const label = t(r.title, r.titleEn || r.title, { style: "h4", bold: true, maxLines: 2, positioned: { left: 12, right: 12, bottom: 10 } });
    const ball = { type: "Column", mainAxisAlignment: "center", crossAxisAlignment: "center", positioned: { left: 0, top: 0, right: 0, bottom: 0 }, children: [t("⚽", "⚽", { style: "hero" })] };
    const kids = r.id === "en-vivo-ahora" // la fila en vivo no tiene póster: balón de fondo en vez de imagen rota
      ? [ball, label]
      : r.img
      ? [{ type: "Image", url: r.img, fit: "cover", alt: r.title, altEn: r.titleEn || r.title, positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
         { type: "Column", background: "surface", opacity: 0.6, children: [], positioned: { left: 0, top: 0, right: 0, bottom: 0 } }, label]
      : [label];
    return { type: "Card", key: "genre-" + r.id, flush: true, radius: "large", background: "surfaceVariant",
      onTap: { event: "openGenre", arg: r.id }, children: [{ type: "Stack", h: 96, children: kids }] };
  };
  const adultTile = { type: "Card", key: "genre-adult", flush: true, radius: "large", background: "surfaceVariant", onTap: "toAdult",
    children: [{ type: "Stack", h: 96, children: [
      { type: "Image", url: PINK_BG, fit: "cover", alt: "", altEn: "", positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
      t("Adultos +18", "Adults +18", { style: "h4", bold: true, maxLines: 2, positioned: { left: 12, right: 12, bottom: 10 } }),
    ] }] };
  return [heading("Géneros", "Genres"), { type: "GridView", key: "genres", columns: 2, gap: 8, padding: { start: 16, end: 16 }, children: [...rows.map(tile), ...(adultsSupported() ? [adultTile] : [])] }];
}

const isLiveRow = (r) => r && Array.isArray(r.items) && r.items.length > 0 && r.items[0].kind === "live";

// Fila de partidos en vivo con tarjetas propias (escudo vs escudo + nombres); go.play reproduce el canal al tocar.
function footballSection(row) {
  // fallback balón: si el escudo no carga (URL muerta del portal) o no hay, dibuja ⚽ en vez de la imagen rota.
  const ballBox = { type: "Column", w: 48, h: 48, mainAxisAlignment: "center", crossAxisAlignment: "center", children: [t("⚽", "⚽", { style: "h3" })] };
  const logo = (u, alt) => ({ type: "Image", ...(String(u).startsWith("https://") ? { url: u } : {}), aspect: "1:1", fit: "contain", h: 48, w: 48, alt, altEn: alt, fallback: ballBox });
  const teamCol = (crest, name) => ({ type: "Column", weight: 1, align: "center", gap: 8, children: [
    logo(crest, name), t(name || "", name || "", { bold: true, maxLines: 2, textAlign: "center", style: "caption" }) ] });
  const card = (m) => ({ type: "Card", key: "live-" + m.id, radius: "large", background: "surfaceVariant",
    onTap: { go: { play: { ref: m.ref, kind: "live", id: m.id, title: m.title } } },
    children: [...(m.league ? [t(m.league, m.league, { style: "caption", color: "muted", maxLines: 1, padding: 0 })] : []),
      { type: "Row", align: "center", padding: 12, gap: 4, children: [
      teamCol(m.crestA, m.teamA), t("vs", "vs", { color: "muted", bold: true }), teamCol(m.crestB, m.teamB) ] }] });
  return [heading(row.title, row.titleEn || row.title),
    { type: "GridView", key: "live-grid", columns: 2, gap: 8, padding: { start: 16, end: 16 }, children: row.items.map(card) }];
}

function top10Rows(items) {
  if (!Array.isArray(items) || items.length < 3) return [];
  const h = 160, shift = 32;
  const cell = (c, i) => ({ type: "Stack", key: "top-" + c.id, w: fit(shift + Math.round((h * 2) / 3)), h, onTap: goTitle(c), children: [
    t(String(i + 1), String(i + 1), { style: "hero", bold: true, color: "muted", positioned: { left: 0, bottom: 0 } }),
    { type: "Image", url: c.poster, aspect: "2:3", fit: "cover", h, radius: "medium", alt: c.title, altEn: c.title, positioned: { left: shift, top: 0 } },
  ] });
  return [heading("Top 10 en TeleLatino", "Top 10 on TeleLatino"),
    { type: "SingleChildScrollView", key: "top10", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(cell) }];
}

function picksRow(items) {
  if (!Array.isArray(items) || !items.length) return [];
  const card = (c) => ({ type: "Card", key: "pick-" + c.id, flush: true, radius: "large", w: 240, onTap: goTitle(c), children: [
    { type: "Image", url: c.backdrop, aspect: "16:9", fit: "cover", alt: c.title, altEn: c.title },
    { type: "Column", padding: 8, gap: 4, children: [t(c.title, c.title, { bold: true, maxLines: 1 }),
      t([c.year, c.genre].filter(Boolean).join(" · "), [c.year, c.genre].filter(Boolean).join(" · "), { style: "caption", color: "muted" })] },
  ] });
  return [heading("Para ver hoy", "To watch today"),
    { type: "SingleChildScrollView", key: "picks", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(card) }];
}

const PIN_KEY = "pin1";
const askPin = (device) => device !== "tv" && (() => { try { return !globalThis.kino.storage.get(PIN_KEY); } catch { return false; } })();
// Kino atiende una llamada a la vez y descarta un go.addShortcut que llega más de 5 s después del toque: la tarjeta espera a
// que el home no tenga tics de fondo pendientes, así "Agregar" nunca queda en fila detrás de uno.
const homeBusy = (s) => !!(s && (s.livePending || s.homeRefreshPending || s.enrichPending || s.telePending || s.bgLoad));
// plano a propósito (Column, sin Card): Kino limita la profundidad de nodos
const pinInvite = () => ({ type: "Column", key: "home-pin", background: "surfaceVariant", radius: "large", padding: 16, gap: 12, children: [
  { type: "Row", key: "home-pin-r", crossAxisAlignment: "center", gap: 12, children: [
    { type: "CircleAvatar", key: "home-pin-av", image: LOGO, radius: 20, labelText: "TeleLatino TV" },
    { type: "Text", key: "home-pin-h", style: "p", bold: true, flex: 1, text: "Agrega TeleLatino TV a tu pantalla de inicio", textEn: "Add TeleLatino TV to your home screen" },
  ] },
  { type: "Text", key: "home-pin-s", style: "caption", color: "muted", text: "Ábrelo de un toque, sin buscarlo en Kino.", textEn: "Open it with one tap, without looking for it in Kino." },
  { type: "Row", key: "home-pin-b", fill: true, justify: "end", gap: 8, children: [
    { type: "TextButton", key: "home-pin-no", labelText: "Ahora no", labelTextEn: "Not now", onPressed: { event: "pinNo" } },
    { type: "Button", variant: "primary", key: "home-pin-yes", icon: "add", labelText: "Agregar", labelTextEn: "Add", onPressed: { event: "pinYes" } },
  ] },
] });

function homePage(state, caps = [], insets = {}, device, agenda = state.home) {
  const immersive = caps.includes("immersive");
  const top = Number(insets.top) || 0;
  const rows = Array.isArray(state.home) ? state.home : null;
  const featured = Array.isArray(state.featured) ? state.featured : [];
  const search = { type: "IconButton", icon: "search", labelText: "Buscar", labelTextEn: "Search",
    onPressed: { go: caps.includes("searchHere") ? { search: { q: "" } } : { searchScreen: true } } };
  const filter = { type: "IconButton", icon: "tune", labelText: "Filtrar", labelTextEn: "Filter", onPressed: "toFilter" };

  // Con tele.json (solo teléfono): el Inicio "la tele en vivo"; sin él, todo lo de abajo sigue igual.
  const tele = device !== "tv" && !state.homeError && rows && rows.length ? readTele() : null;
  if (tele) return teleHome({ ...state, home: agenda }, tele, { immersive, insets, device, search });

  const heroH = immersive ? fit(top + 440) : 280;
  const slides = featured.map((f) => ({
    type: "heroCard", key: "hero-" + f.id, title: f.title, h: heroH, image: f.backdrop,
    text: [f.year, f.genre].filter(Boolean).join(" · ") + (f.score ? ` · ★ ${f.score.toFixed(1)}` : ""),
    buttons: [
      { type: "ElevatedButton", icon: "play", labelText: "Ver ahora", labelTextEn: "Watch now", onPressed: { go: { play: { ref: f.ref, kind: f.kind, id: f.id, title: f.title } } } },
      { type: "TextButton", labelText: "Detalles", labelTextEn: "Details", onPressed: { go: { title: { ref: f.ref, kind: f.kind, id: f.id, title: f.title } } } },
    ],
  }));
  const pager = { type: "PageView", key: "featured", autoPlayMs: 6000, viewportFraction: 1, children: slides };
  const heroKids = [];
  if (slides.length) heroKids.push(pager);
  else if (immersive) heroKids.push({ type: "Column", background: "surface", h: fit(top + 56), children: [] });
  if (immersive) {
    const y = top + 8;
    const pill = (key, extra, children) => ({ type: "Row", key, gap: 4, crossAxisAlignment: "center", h: 48, radius: "full", background: "surface",
      padding: { top: 0, bottom: 0, start: 12, end: 16 }, ...extra, children });
    heroKids.push(
      pill("brandPill", { positioned: { top: y, left: 12 } }, [{ type: "Image", key: "brandLogo", url: LOGO, aspect: "1:1", fit: "contain", h: 32, alt: "", altEn: "" }, t("TeleLatino TV", "TeleLatino TV", { style: "h4", bold: true })]),
      { type: "Row", key: "headActions", gap: 8, positioned: { top: y, right: 56 }, children: [
        { type: "Stack", key: "searchHolder", w: 48, h: 48, radius: "full", background: "surface", children: [search] },
        { type: "Stack", key: "filterHolder", w: 48, h: 48, radius: "full", background: "surface", children: [filter] },
      ] },
    );
  }

  const children = [];
  const pin = askPin(device) && !homeBusy(state); // una vez, solo en el celular, ya dentro (esta vista es la del home con sesión)
  if (pin && !immersive) children.push(pinInvite()); // con barra: lo primero bajo ella
  if (heroKids.length) children.push({ type: "Stack", key: "hero", ...(slides.length ? { h: heroH } : {}), children: heroKids });
  if (pin && immersive) children.push(pinInvite()); // inmersivo: la cabecera flota sobre el hero, la tarjeta va justo debajo
  if (state.homeError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar el catálogo", titleEn: "Could not load the catalog", text: state.homeError });
    children.push({ type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" });
  } else if (!rows) {
    for (let i = 0; i < 3; i++) children.push({ type: "Skeleton", key: "sk" + i, shape: "card" });
  } else if (!rows.length) {
    children.push(t("No hay títulos por ahora", "No titles for now", { color: "muted" }));
  } else {
    const railOrLive = (r, size) => isLiveRow(r) ? footballSection(r) : [titleRail(r, size)];
    children.push(...genreTiles(rows));
    children.push(...railOrLive(rows[0], "large"));
    children.push(...top10Rows(state.top10), ...picksRow(state.picks));
    for (const r of rows.slice(1)) children.push(...railOrLive(r, "medium"));
  }
  const body = { type: "SingleChildScrollView", children: [{ type: "Column", gap: 16, ...(immersive ? { padding: { bottom: 32 } } : {}), children }] };
  return immersive
    ? { type: "Scaffold", immersive: true, body }
    : { type: "Scaffold", appBar: { ...bar("TeleLatino TV", "TeleLatino TV", closeBtn), actions: [search, filter] }, body };
}

const SPACING = [0, 4, 8, 12, 16, 24, 32, 48];
function teleHome(state, data, { immersive, insets, device, search }) {
  const top = Number(insets.top) || 0;
  const header = immersive ? [{ type: "Row", key: "header", crossAxisAlignment: "center",
    padding: { top: SPACING.find((v) => v >= top + 8) || 48, bottom: 12, start: 16, end: 48 }, // end: el Close flotante de Kino
    children: [{ ...teleBrand(), flex: 1 }, { ...search, key: "teleSearch" }, menuButton] }] : [];
  const live = state.home.find(isLiveRow);
  const body = telePage({ data, matches: live ? live.items : [], country: state.country, en: lang() === "en", header,
    pin: askPin(device) && !homeBusy(state) ? LOGO : null, adults: adultsSupported(), goTitle,
    bottom: immersive ? SPACING.find((v) => v >= (Number(insets.bottom) || 0) + 24) || 48 : 24 });
  if (immersive) return { type: "Scaffold", immersive: true, body };
  return { type: "Scaffold", appBar: { ...bar("TeleLatino", "TeleLatino", closeBtn), divider: false, title: teleBrand(), actions: [search, menuButton] }, body };
}

// El menú "Géneros" del Inicio nuevo: lo que el de antes tenía a la vista (mosaicos, Top 10 y Para ver hoy).
function genresPage(state) {
  return page(bar("Géneros", "Genres", backBtn), [...genreTiles(state.home).slice(1), ...top10Rows(state.top10), ...picksRow(state.picks)]);
}

// el fondo de un título para la cabecera de TV (focusData), corto porque el estado de Kino tope 64 KB: de TMDB solo "/<id>.jpg"
export const TMDB_BD = "https://image.tmdb.org/t/p/w780";
const TMDB_LG = "https://image.tmdb.org/t/p/w500";
const lgOf = (u) => (typeof u === "string" && u.startsWith(TMDB_LG + "/") ? u.slice(TMDB_LG.length) : undefined); // el logo del título, corto como bd (home.json trae la URL completa)
// el de home.json primero; si no trae, el ya pintado o el de la cache de logos (tic logoEnrich)
const lgField = (i) => { const p = lgOf(i.logo) || i.lg || (i.kind !== "live" && cachedLogo(i.id)); return typeof p === "string" && p ? { lg: p } : {}; };
// El estado tiene tope de 64 KB y ~200 títulos: cada uno se guarda compacto y screen() lo rearma igual antes de dibujar. Póster TMDB
// w342 como "/<id>.jpg"; el ref "v:<id>:<1 película|0 serie>" se omite cuando se deduce; en vivo, el póster que repite el escudo.
const TMDB_PS = "https://image.tmdb.org/t/p/w342";
const vRef = (i) => `v:${i.id}:${i.kind === "series" ? 0 : 1}`;
const crestOf = (i) => i.crestB || i.crestA || "";
export function packItem(i) {
  const { ref, poster, ...o } = i;
  if (ref !== undefined && (i.kind === "live" || ref !== vRef(i))) o.ref = ref;
  if (poster !== undefined && !(i.kind === "live" && poster === crestOf(i) && poster.startsWith("https://")))
    o.poster = typeof poster === "string" && poster.startsWith(TMDB_PS + "/") ? poster.slice(TMDB_PS.length) : poster;
  return o;
}
export function unpackItem(i) {
  const o = { ...i };
  // supone que todo título no en vivo tiene un ref "v:" (okItem de home.json y mapResource del portal siempre lo ponen)
  if (o.ref === undefined && i.kind !== "live") o.ref = vRef(i);
  // supone que un póster que empieza con "/" es un path TMDB w342: los del portal y TMDB siempre llegan como https://
  if (typeof o.poster === "string" && o.poster.startsWith("/")) o.poster = TMDB_PS + o.poster;
  if (o.poster === undefined && i.kind === "live" && crestOf(i).startsWith("https://")) o.poster = crestOf(i);
  return o;
}
const mapItems = (rows, f) => (Array.isArray(rows) ? rows.map((r) => (r && Array.isArray(r.items) ? { ...r, items: r.items.map(f) } : r)) : rows);
const mapList = (l, f) => (Array.isArray(l) ? l.map(f) : l);
// destacado: solo lo que dibujan el hero y la cabecera de TV (sin overview, poster, backdropLarge ni la URL del logo, ya en lg)
const slimFeat = (f) => packItem({ id: f.id, ref: f.ref, title: f.title, kind: f.kind, year: f.year, ...(f.score ? { score: f.score } : {}), genre: f.genre, backdrop: f.backdrop, ...lgField(f) });
const bdOf = (u) => (typeof u !== "string" ? undefined : u.startsWith(TMDB_BD + "/") ? u.slice(TMDB_BD.length) : u.length <= 120 ? u : undefined); // shortcut: un fondo que no es de TMDB y es largo no se guarda

export function slimHome(rows) {
  const pick = (r, key) => r.items.find((i) => i[key]);
  const anyBackdrop = rows.some((r) => pick(r, "backdrop"));
  const featured = [];
  for (const r of rows) {
    const key = anyBackdrop ? "backdrop" : "poster";
    const i = r.items.find((x) => x[key] && !featured.some((f) => f.id === x.id));
    if (i && featured.length < 5) {
      featured.push({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, year: i.year, ...(i.score ? { score: i.score } : {}),
        backdrop: anyBackdrop ? i.backdropLarge || i.backdrop : i.poster, genre: r.title, ...lgField(i) });
    }
  }
  const seen = new Set();
  const top10 = rows.flatMap((r) => r.items).filter((i) => i.score && i.poster && !seen.has(i.id) && seen.add(i.id))
    .sort((a, b) => b.score - a.score).slice(0, 10)
    .map((i) => ({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, score: i.score, ...lgField(i) }));
  const picks = [], used = new Set(featured.map((f) => f.id));
  for (let n = 0; picks.length < 8 && rows.some((r) => n < r.items.length); n++) {
    for (const r of rows) {
      const i = r.items.filter((x) => x.backdrop && !used.has(x.id))[0];
      if (i && picks.length < 8) { used.add(i.id); picks.push({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, year: i.year, genre: r.title, backdrop: i.backdrop, ...lgField(i) }); }
    }
  }
  return {
    featured: featured.map(packItem), top10: top10.map(packItem), picks: picks.map(packItem),
    home: rows.map((r) => ({
      id: r.id, title: r.title, titleEn: r.titleEn || r.title, ref: r.ref,
      img: (pick(r, "backdrop") || pick(r, "poster") || {})[pick(r, "backdrop") ? "backdrop" : "poster"] || "",
      items: r.items.slice(0, 15).map((i) => ({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, year: i.year,
        ...lgField(i),
        ...(bdOf(i.backdrop) ? { bd: bdOf(i.backdrop) } : {}), // el fondo de la cabecera de TV al enfocar; las tarjetas no lo usan
        ...(i.kind === "live" ? { teamA: i.teamA, teamB: i.teamB, crestA: i.crestA, crestB: i.crestB, ...(i.league ? { league: i.league } : {}), state: i.state, score: i.score, start: i.start } : {}) })).map(packItem),
    })),
  };
}

const MAX_ART = 40, BATCH = 6;

const paint = (i, a, hero) => {
  if (a.title) i.title = esTitle(i.title, a.title);
  if (a.poster) i.poster = a.poster;
  if (a.backdrop) i.backdrop = hero ? a.backdropLarge : a.backdrop;
  if (a.backdropLarge) i.backdropLarge = a.backdropLarge;
};

/**
 * Best-effort: TMDB art (poster 2:3, backdrop 16:9) over the portal's, in the item copies given; misses keep the portal image.
 * Matching (tmdb.artRaw): IMDb id (`ids.imdb`) when the item has one, else cleaned title + year (+ kind movie/tv); with no year
 * only an exact title counts. Cached in kino.storage (artCache): what is known paints at once and costs no call; the rest is
 * looked up in batches of 6, at most MAX_ART calls and until `deadline`. A TMDB failure is never remembered as "no match".
 */
export async function enrichArt(rows, feat, tmdb = makeTmdb(), deadline = Date.now() + 9000, maxFresh = MAX_ART) {
  const seen = new Set(), todo = [];
  const add = (i, hero) => { if (i && i.id && i.kind !== "live" && !seen.has(i.id)) { seen.add(i.id); todo.push({ i, hero }); } };
  feat.forEach((i) => add(i, true));
  rows.forEach((r) => add(r.items.find((i) => i.backdrop) || r.items.find((i) => i.poster), false));
  rows.forEach((r) => r.items.forEach((i) => add(i, false)));
  const fresh = [];
  for (const e of todo) {
    const c = cachedArt(e.i.id);
    if (c === undefined) fresh.push(e); else if (c) paint(e.i, c, e.hero);
  }
  let dirty = false, answered = 0;
  const cap = fresh.slice(0, maxFresh);
  for (let n = 0; n < cap.length && deadline - Date.now() > 2000; n += BATCH) {
    await Promise.all(cap.slice(n, n + BATCH).map(async ({ i, hero }) => {
      const a = await (tmdb.artRaw || tmdb.art).call(tmdb, { title: i.title, year: i.year, kind: i.kind, imdb: i.ids && i.ids.imdb }, deadline).catch(() => undefined);
      if (a === undefined) return; // TMDB no respondió: se reintenta en la próxima carga
      answered++; rememberArt(i.id, a); dirty = true;
      if (a) paint(i, a, hero);
    }));
  }
  if (dirty) saveArt();
  return fresh.length - answered; // títulos que TMDB aún no contestó (rechazo, tiempo o tope de la ronda)
}

// Kino deja 20 consultas TMDB cada 10 s por plugin con su clave (más, y las rechaza: rate_limited). Una ronda busca a lo sumo 8
// títulos nuevos (1 o 2 consultas cada uno); lo que quede sin respuesta se reintenta 10 s después, hasta 6 rondas.
const TMDB_PER_ROUND = 8, TMDB_WINDOW_MS = 10000, ENRICH_ROUNDS = 6;
async function enrichRound(state, key, p) {
  const list = state[key];
  if (!Array.isArray(list) || !list.length) return { state: { [p + "Pending"]: false } };
  if (state[p + "At"] && Date.now() - state[p + "At"] < TMDB_WINDOW_MS) return null; // el tic sigue cada 1,2 s: espera la ventana
  const items = list.map((i) => ({ ...i }));
  const left = await enrichArt([{ items }], [], undefined, Date.now() + 9000, TMDB_PER_ROUND).catch(() => 0);
  const round = (state[p + "Round"] || 0) + 1, more = left > 0 && round < ENRICH_ROUNDS;
  return { state: { [key]: fitList(state, key, items), [p + "Pending"]: more, [p + "Round"]: more ? round : 0, [p + "At"]: more ? Date.now() : 0 } };
}
// Logos del título (TV con caps focusLogo): tic de fondo "logoEnrich", mismas rondas que enrichRound. Respaldo de home.json: solo
// los títulos sin `lg` (destacados y filas). El id de TMDB sale de la cache de arte (se busca si falta); lo ya cacheado se pinta sin consultas.
export async function logoRound(state, tmdb = makeTmdb()) {
  const p = "logoEnrich", home = state.home;
  if (!Array.isArray(home) || !home.length) return { state: { [p + "Pending"]: false } };
  if (state[p + "At"] && Date.now() - state[p + "At"] < TMDB_WINDOW_MS) return null;
  const seen = new Set(), todo = [];
  const add = (i) => { if (i && i.id && !i.lg && i.kind !== "live" && !seen.has(i.id)) { seen.add(i.id); if (cachedLogo(i.id) === undefined) todo.push(i); } };
  (Array.isArray(state.featured) ? state.featured : []).forEach(add);
  home.forEach((r) => add(r.items && r.items[0]));
  home.forEach((r) => (r.items || []).forEach(add));
  const deadline = Date.now() + 9000, cap = todo.slice(0, TMDB_PER_ROUND);
  let answered = 0;
  await Promise.all(cap.map(async (i) => {
    try {
      let id = (cachedArt(i.id) || {}).tmdbId;
      if (!id) {
        const a = await tmdb.artRaw({ title: i.title, year: i.year, kind: i.kind, imdb: i.ids && i.ids.imdb }, deadline);
        if (a === undefined) return;
        rememberArt(i.id, a);
        id = a && a.tmdbId;
      }
      const l = id ? await tmdb.logo({ tmdbId: id, kind: i.kind }, deadline) : null;
      if (l === undefined) return;
      answered++; rememberLogo(i.id, l);
    } catch (_) { /* se reintenta en la próxima ronda */ }
  }));
  if (answered) { saveLogos(); saveArt(); }
  const paintLg = (i) => ({ ...i, ...lgField(i) });
  const round = (state[p + "Round"] || 0) + 1, left = cap.length - answered + (todo.length - cap.length), more = left > 0 && round < ENRICH_ROUNDS;
  return { state: {
    home: home.map((r) => ({ ...r, items: (r.items || []).map(paintLg) })),
    ...(Array.isArray(state.featured) ? { featured: state.featured.map(paintLg) } : {}),
    [p + "Pending"]: more, [p + "Round"]: more ? round : 0, [p + "At"]: more ? Date.now() : 0 } };
}
const ENRICH_RESET = (p) => ({ [p + "Round"]: 0, [p + "At"]: 0 });


// `hc` = home pre-generado ya validado (fetchHomeCache): se pinta sin tocar el portal; sin él, el flujo de siempre.
// `prev` (orden ya mostrado) no se usa: TeleLatino no baraja las filas.
async function loadHome(deadline = Date.now() + 15000, enrich = true, prev = null, hc = null) {
  try {
    if (hc) { // TMDB ya viene horneado; sin live (lo trae el tic liveLoad)
      const rows = hc.rows.map((r) => ({ ...r, items: r.items.map((i) => ({ ...i })) }));
      return { ...slimHome(rows), ...(hc.featured.length ? { featured: hc.featured.map(slimFeat) } : {}), homeError: null, fromCache: true };
    }
    const [rows0, feat0] = await Promise.all([home(), featured().catch(() => [])]);
    const rows = rows0.map((r) => ({ ...r, items: r.items.map((i) => ({ ...i })) }));
    const feat = feat0.map((i) => ({ ...i }));
    // getRecommends no trae nota: se toma de la misma película si está en las filas del home.
    const scores = new Map(rows.flatMap((r) => r.items).filter((i) => i.score).map((i) => [i.id, i.score]));
    for (const f of feat) if (!f.score && scores.has(f.id)) f.score = scores.get(f.id);
    if (enrich) await enrichArt(rows, feat, undefined, deadline).catch(() => {});
    const s = slimHome(rows);
    return { ...s, ...(feat.length ? { featured: feat.map(slimFeat) } : {}), homeError: null, fromCache: false };
  }
  catch (e) { return { home: null, featured: null, top10: null, picks: null, fromCache: false, homeError: errorText(e), homeErrStatus: Number(e && e.status) || 0 }; }
}

function settingsPage(a) {
  if (a.relay) {
    return page(bar("Configuración", "Settings", backBtn), [
      { type: "MaterialBanner", role: "info", title: "Modo alterno activo", titleEn: "Alternate mode active",
        text: "TeleLatino TV está usando el servidor alterno. Volverá al modo normal automáticamente.", textEn: "TeleLatino TV is using the alternate server. It will return to normal mode automatically." },
      t("TeleLatino TV · plugin de Kino", "TeleLatino TV · Kino plugin", { style: "caption", color: "muted", textAlign: "center" }),
    ]);
  }
  const until = fmtPortalDay(a.memberUntil);
  const days = a.remainingDays;
  const membershipCard = days != null && days > 0
    ? { type: "Card", key: "membership", radius: "large", background: "surface", children: [
        { type: "Column", padding: 16, gap: 12, children: [
          { type: "Row", mainAxisAlignment: "spaceBetween", children: [
            t("Prueba gratis", "Free trial", { style: "caption", color: "muted" }),
            ...(until ? [t("hasta el " + until, "until " + until, { style: "caption", color: "muted" })] : []),
          ] },
          { type: "Row", crossAxisAlignment: "end", gap: 8, children: [
            t(String(days), String(days), { style: "hero", bold: true }),
            t("días restantes", "days left", { color: "muted" }),
          ] },
          { type: "LinearProgressIndicator", key: "trialbar", value: Math.max(0, Math.min(1, days / 3)) },
        ] },
      ] }
    : { type: "MaterialBanner", role: "warning", title: "Prueba vencida", titleEn: "Trial expired",
        text: "Se acabaron los 3 días de esta sesión.", textEn: "This session's 3 days are over." };
  const children = [
    { type: "Card", key: "account", radius: "large", background: "surface", children: [
      { type: "Row", padding: 16, gap: 12, crossAxisAlignment: "center", children: [
        { type: "Image", key: "avatar", url: LOGO, aspect: "1:1", w: 48, h: 48, radius: "full", fit: "cover", alt: "", altEn: "" },
        { type: "Column", gap: 4, flex: 1, children: [
          t("Sesión anónima", "Anonymous session", { bold: true }),
          t("TeleLatino TV", "TeleLatino TV", { style: "caption", color: "muted" }),
        ] },
      ] },
    ] },
    membershipCard,
  ];
  children.push(t("TeleLatino TV · plugin de Kino", "TeleLatino TV · Kino plugin", { style: "caption", color: "muted", textAlign: "center" }));
  return page(bar("Configuración", "Settings", backBtn), children);
}

// ── Filtrar ──

const FACETS = [
  { id: "tags", es: "Género", en: "Genre", list: (f) => f.genres },
  { id: "originalCountry", es: "País", en: "Country", list: (f) => f.countries },
  { id: "year", es: "Año", en: "Year", list: (f) => f.years },
  { id: "audio", es: "Audio", en: "Audio", list: (f) => f.audios.map((a) => a.key) },
];
const NO_FILTER = { tags: "", year: "", audio: "", originalCountry: "" };
const facetLabel = (f, facets, v) => (!v ? "Todos" : f.id === "audio" ? (facets.audios.find((a) => a.key === v) || { value: v }).value : v);

function filterPage(state) {
  const filter = { columnId: DEFAULT_SECTION, ...NO_FILTER, ...(state.filter || {}) };
  const facets = state.filterFacets;
  const sections = state.filterSections || [];
  const body = [];
  if (state.filterError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo filtrar", titleEn: "Could not filter", text: state.filterError });
  body.push({ type: "SingleChildScrollView", key: "fsections", direction: "horizontal", gap: 8, children: sections.map((s) => ({
    type: s.id === filter.columnId ? "ElevatedButton" : "TextButton", key: "sec-" + s.id, labelText: s.name, labelTextEn: s.name,
    onPressed: { event: "setSection", arg: String(s.id) } })) });
  if (facets && !(state.account && state.account.relay)) { // modo alterno: sin facetas (el relay no filtra)
    body.push({ type: "GridView", key: "ffacets", columns: 2, gap: 8, children: FACETS.map((f) => ({
      type: "Card", key: "facet-" + f.id, radius: "large", background: "surfaceVariant", onTap: { event: "pickFacet", arg: f.id },
      children: [{ type: "Column", padding: 12, gap: 2, children: [
        t(f.es, f.en, { style: "caption", color: "muted" }),
        t(facetLabel(f, facets, filter[f.id]), facetLabel(f, facets, filter[f.id]), { bold: true, maxLines: 1 })] }] })) });
    if (FACETS.some((f) => filter[f.id])) body.push({ type: "TextButton", key: "fclear", icon: "close", labelText: "Limpiar filtros", labelTextEn: "Clear filters", onPressed: "clearFilter" });
  }
  const res = state.filterResults;
  if (!res) body.push({ type: "Skeleton", key: "fload", lines: 4 });
  else if (!res.length) body.push(t("Sin resultados con estos filtros", "No results for these filters", { color: "muted" }));
  else {
    const n = `${state.filterTotal || res.length} títulos`;
    body.push(t(n, n.replace("títulos", "titles"), { style: "caption", color: "muted" }));
    body.push({ type: "titleGrid", key: "fres", items: res, columns: 3 }); // shortcut: solo la primera página (48), sin "ver más"
  }
  const fTree = page(bar("Filtrar", "Filter", backBtn), body);
  if (state.filterEnrichPending && Array.isArray(res) && res.length) fTree.every = { ms: 1200, event: "filterEnrich" }; // enriquecido TMDB de fondo
  return fTree;
}

function filterPickPage(state, facetId) {
  const f = FACETS.find((x) => x.id === facetId);
  const facets = state.filterFacets;
  if (!f || !facets) return null;
  const cur = (state.filter || {})[f.id] || "";
  const opt = (v) => {
    const label = facetLabel(f, facets, v);
    return { type: "Card", key: "opt-" + (v || "all"), radius: "large", background: v === cur ? "primary" : "surfaceVariant",
      onTap: { event: "setFilter", arg: v }, children: [{ type: "Column", padding: 12, children: [t(label, label, { bold: v === cur, maxLines: 1 })] }] };
  };
  return page(bar(f.es, f.en, backBtn), [{ type: "GridView", key: "fopts", columns: 2, gap: 8, children: ["", ...f.list(facets)].map(opt) }]);
}

async function runFilter(filter) {
  try {
    const r = await filterResults({ ...filter, language: "es" });
    // Pósters TMDB: lazy por tic de fondo (filterEnrich); enriquecer inline hace que Kino corte por lento. Lo cacheado se pinta ya.
    const items = r.items.map((i) => ({ ...i }));
    await enrichArt([{ items }], [], { artRaw: async () => undefined }).catch(() => {});
    return { filter, filterResults: items, filterTotal: r.total, filterError: null, filterEnrichPending: items.length > 0, ...ENRICH_RESET("filterEnrich") };
  } catch (e) { return { filter, filterResults: [], filterTotal: 0, filterError: errorText(e) }; }
}

// ── Adulto +18 ──

function adultPage(state) {
  if (!adultsOpen()) return adultLockedPage();
  const cats = state.adultCats;
  const body = [];
  if (state.adultError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.adultError });
  body.push({ type: "textInput", key: "adultq", label: "Buscar en +18", hint: "Buscar en +18", onSubmit: "adultSearch" });
  const found = state.adultSearchItems;
  if (Array.isArray(found)) {
    body.push({ type: "TextButton", key: "aclear", icon: "close", labelText: "Limpiar búsqueda", labelTextEn: "Clear search", onPressed: "adultClear" });
    body.push(found.length ? { type: "titleGrid", key: "asearch", items: found, columns: 3 } : t("Sin resultados", "No results", { color: "muted" }));
  } else if (!cats) body.push({ type: "Skeleton", key: "aload", lines: 4 });
  else body.push({ type: "GridView", key: "acats", columns: 2, gap: 8, children: cats.map((c) => {
    const label = t(c.name, c.name, { style: "h4", bold: true, maxLines: 2, positioned: { left: 12, right: 12, bottom: 10 } });
    const kids = c.poster
      ? [{ type: "Image", url: c.poster, fit: "cover", alt: c.name, altEn: c.name, positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
         { type: "Column", background: "surface", opacity: 0.6, children: [], positioned: { left: 0, top: 0, right: 0, bottom: 0 } }, label]
      : [label];
    return { type: "Card", key: "acat-" + c.id, flush: true, radius: "large", background: "surfaceVariant",
      onTap: { event: "openAdultCat", arg: c.id }, children: [{ type: "Stack", h: 96, children: kids }] };
  }) });
  const out = page(bar("Adulto +18", "Adult +18", backBtn), body);
  if (!state.adultCats && !Array.isArray(state.adultSearchItems)) out.every = { ms: 1000, event: "adultLoad" }; // recién desbloqueado (Kino redibujó): llegan solas
  return out;
}

function adultCatPage(state, id, device) {
  if (!adultsOpen()) return adultLockedPage();
  const cat = (state.adultCats || []).find((c) => c.id === id) || { name: "Adulto +18" };
  const items = state.adultItems;
  const body = [];
  if (state.adultError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.adultError });
  if (!items) body.push({ type: "Skeleton", key: "aiload", lines: 4 });
  else if (!items.length) body.push(t("Sin títulos", "No titles", { color: "muted" }));
  else body.push({ type: "titleGrid", key: "adult-" + id, items, columns: device === "tv" ? 6 : 3, flex: 1 });
  return (items && items.length ? gridPage : page)(bar(cat.name, cat.name, backBtn), body);
}

// +18: lo gobierna el bloqueo nativo de Kino (src/adultGate.js). La marca "tltv:adultOk" (el desbloqueo sin código de antes) se
// borra; el ajuste "parental" ya no existe.
const OLD_ADULT_FLAG = "tltv:adultOk";
const forgetOldUnlock = () => { try { globalThis.kino?.storage?.remove?.(OLD_ADULT_FLAG); } catch (_) {} };
const UNLOCK = { go: { adultUnlock: true } }; // abre el pedido de código +18 nativo de Kino (solo desde un toque de la persona)
/** La sección +18 con el contenido bloqueado en Kino: el aviso y "Desbloquear" (el código de Kino); al aceptarlo Kino redibuja. */
function adultLockedPage() {
  return page(bar("Adulto +18", "Adult +18", backBtn), [
    { type: "MaterialBanner", key: "adultLocked", role: "info", title: "Contenido +18 bloqueado", titleEn: "18+ content locked",
      text: "Desbloquéalo con el código +18 de Kino para entrar.", textEn: "Unlock it with Kino's 18+ code to enter." },
    { type: "ElevatedButton", key: "adultUnlockBtn", icon: "lock", labelText: "Desbloquear", labelTextEn: "Unlock", onPressed: UNLOCK },
  ]);
}

// ── Routing ──

// Mientras la bienvenida está a la vista (o ya se entró y falta carga), el tic "bgLoad" carga el home de fondo.
export async function screen(args) {
  noteAdults(args);
  const st = args.state;
  const tree = await screenTree(st ? { ...args, state: { ...st, home: mapItems(st.home, unpackItem), featured: mapList(st.featured, unpackItem), top10: mapList(st.top10, unpackItem), picks: mapList(st.picks, unpackItem) } } : args);
  if (args.state && args.state.bgLoad && tree && !tree.every) tree.every = { ms: 1200, event: "bgLoad" };
  return tree;
}

async function screenTree({ state: full, route, caps, insets, device, size }) {
  // La agenda completa (en juego + próximos) es solo del Inicio "la tele en vivo"; lo demás ve la fila en vivo de siempre.
  const state = Array.isArray(full?.home) ? { ...full, home: oneGroupRows(full.home) } : full;
  if (route && route.name === "settings" && state.account) return settingsPage(state.account);
  if (route && route.name === "filtrar" && state.account) return filterPage(state);
  if (route && route.name === "filterPick" && state.account) {
    const p = filterPickPage(state, route.params && route.params.facet);
    if (p) return p;
  }
  if (route && route.name === "adultos" && state.account) return adultPage(state);
  if (route && route.name === "adultos-cat" && state.account) return adultCatPage(state, route.params && route.params.id, device);
  if (route && route.name === "generos" && Array.isArray(state.home)) return genresPage(state);
  if (route && route.name === "category" && Array.isArray(state.home)) {
    const id = route.params && route.params.id;
    const row = state.home.find((r) => r.id === id);
    const head = row ? [row.title, row.titleEn || row.title] : ["", ""];
    if (state.catId === id) { // browse real paginado (openGenre/catMore)
      const body = [];
      if (state.catError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.catError });
      if (state.catItems == null) body.push({ type: "Skeleton", key: "catload", lines: 4 });
      else if (!state.catItems.length) body.push(t("Sin títulos", "No titles", { color: "muted" }));
      else body.push({ type: "titleGrid", key: "cat-" + id, items: state.catItems, columns: device === "tv" ? 6 : 3, flex: 1, onEndReached: { event: "catMore" }, loadingMore: !!state.catLoading, done: !state.catNext });
      if (state.catNext && state.catItems && state.catItems.length) body.push({ type: "Text", key: "catMoreHint", text: "Cargando más contenido…", textEn: "Loading more…", style: "caption", color: "muted", textAlign: "center" }); // aviso: la página siguiente llega sola al bajar (onEndReached)
      const catTree = gridPage(bar(head[0], head[1], backBtn), body);
      if (state.catEnrichPending && Array.isArray(state.catItems) && state.catItems.length) catTree.every = { ms: 1200, event: "catEnrich" }; // enriquecido TMDB de fondo
      return catTree;
    }
    if (row) return page(bar(head[0], head[1], backBtn), // fallback: sin ref (fila en vivo) o datos viejos
      [{ type: "titleGrid", key: "cat-" + row.id, items: row.items, columns: device === "tv" ? 6 : 3 }]);
  }
  if (state.welcomed === false && (!route || route.name === "main")) return paywallView({ device, caps, insets, size, busy: !state.ready || !!state.bgLoad }); // Ingresar ocupado hasta que el home esté listo; los errores salen tras "Ingresar"
  // primera vez: la bienvenida desde el primer cuadro (no espera la clave ni la carga del "open")
  if (!state.ready && state.welcomed === undefined && !isWelcomed() && (!route || route.name === "main")) return paywallView({ device, caps, insets, size, busy: true });
  if (state.constsError) return constsPage(state.constsError);
  if (!state.ready) return page(bar("TeleLatino TV", "TeleLatino TV", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  if (state.loadError) {
    return page(bar("TeleLatino TV", "TeleLatino TV", closeBtn), [
      { type: "MaterialBanner", role: "error", title: "Sin conexión con TeleLatino", titleEn: "Cannot reach TeleLatino", text: state.loadError },
      { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" },
    ]);
  }
  if (!state.account) return page(bar("TeleLatino TV", "TeleLatino TV", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  const capList = Array.isArray(caps) ? caps : [];
  // TV con tele.json: "la tele en vivo", con la agenda completa como el teléfono
  const tvData = device === "tv" && !state.homeError && state.home?.length ? readTele() : null;
  const tree = device === "tv"
    ? tvMain({ state, caps: capList, insets: insets || {} }, { footballSection, filterPage,
      tele: tvData && { data: tvData, matches: full.home.find(isLiveRow)?.items || [], en: lang() === "en" } })
    : homePage(state, capList, insets || {}, device, full.home);
  if (tree.every) { /* la sección de la TV ya trae su tic (enriquecido del filtro) */ }
  else if (state.livePending) tree.every = { ms: 1500, event: "liveLoad" }; // "En vivo ahora" después del home pre-generado
  else if (state.homeRefreshPending && Array.isArray(state.home)) tree.every = { ms: 1500, event: "homeRefresh" }; // snapshot viejo: home fresco de fondo
  else if (state.enrichPending) tree.every = { ms: 1500, event: "enrich" }; // dispara el enriquecido TMDB de fondo una vez
  else if (state.telePending && Array.isArray(state.home)) tree.every = { ms: 1500, event: "teleLoad" }; // tele.json falta o tiene >= 2 h
  else if (device === "tv" && !tvData && capList.includes("focusLogo") && capList.includes("focusDetails") && state.logoEnrichPending !== false && (!state.tvSection || state.tvSection === "home") && Array.isArray(state.home) && state.home.length) tree.every = { ms: 1200, event: "logoEnrich" }; // logos del título de fondo (los que home.json no trae)
  return tree;
}

const CONSTS_MSG = {
  not_member: ["TeleLatino TV solo funciona para miembros del grupo de Kino en Telegram.", "TeleLatino TV only works for members of Kino's Telegram group."],
  not_available: ["Valida tu Telegram en Kino para activar TeleLatino TV.", "Validate your Telegram in Kino to activate TeleLatino TV."],
  region: ["TeleLatino TV no está disponible en tu región.", "TeleLatino TV is not available in your region."],
  update_kino: ["Actualiza Kino para seguir usando TeleLatino TV.", "Update Kino to keep using TeleLatino TV."], // respaldo: constsPage manda este código a updateKinoView() (página completa)
  session_expired: ["La sesión venció. Pulsa Reintentar para reconectarte.", "The session expired. Tap Retry to reconnect."],
};
function constsPage(code) {
  if (code === "update_kino") return updateKinoView(); // qué Kino hace falta y dónde actualizarlo
  const m = CONSTS_MSG[code] || ["No se pudo activar TeleLatino TV. Reintenta.", "Could not activate TeleLatino TV. Retry."];
  return page(bar("TeleLatino", "TeleLatino", closeBtn), [
    { type: "MaterialBanner", role: "warning", title: "TeleLatino TV no está activo", titleEn: "TeleLatino TV is not active", text: m[0], textEn: m[1] },
    { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" },
  ]);
}

function errorText(e) {
  if (e && e.relayOnly) return lang() === "en" ? "This section isn't available in alternate mode." : "Esta sección no está disponible en el modo alterno.";
  if (e && typeof e.userMessage === "string" && e.userMessage) return e.userMessage; // errores del relay (ya en español)
  if (e instanceof PortalError) return "El portal respondió: " + String(e.message || "error");
  return "No se pudo conectar con TeleLatino. Revisa tu internet e inténtalo otra vez.";
}

// Bloqueo del modo relay (código de CONSTS_MSG) o "": miembro del grupo, Kino viejo, sin Bearer, región (451), sesión (401).
async function relayBlock(hint, homeStatus = 0) {
  if (notMemberActive()) return "not_member";
  if (kinoTooOld()) return "update_kino";
  if (homeStatus === 451) return "region";
  if (homeStatus === 401) return "session_expired";
  if (!(await currentBearer())) {
    const b = hint || "unavailable";
    if (b === "unavailable") clearRelayMode(); // el relay no anda sin Bearer: la próxima apertura vuelve a probar el directo
    return b;
  }
  return "";
}

// Snapshot del home ya armado (salida de slimHome) en kino.storage: el open lo usa siempre, sin bajar ni armar el catálogo;
// con >= 2 h (el generador refresca cada 2 h) deja homeRefreshPending y el tic "homeRefresh" lo renueva de fondo.
const HOME_SNAP_KEY = "homeSnap", HOME_SNAP_TTL_MS = 2 * 3600 * 1000, HOME_SNAP_MAX = 80 * 1024; // tope total del storage del plugin: 256 KB
function readHomeSnap() {
  try {
    const raw = globalThis.kino.storage.get(HOME_SNAP_KEY);
    const s = typeof raw === "string" ? JSON.parse(raw) : raw;
    return (s.v === 1 || s.v === 2) && Number.isFinite(s.at) && Array.isArray(s.home) && s.home.length && Array.isArray(s.featured)
      ? { ...s, home: mapItems(s.home, packItem), featured: s.featured.map(slimFeat) } : null; // compacta el de 0.13.0 (URLs y refs enteros)
  } catch (_) { return null; }
}
function writeHomeSnap(h) {
  try {
    if (!Array.isArray(h.home) || !h.home.length) return;
    const txt = JSON.stringify({ v: 2, at: Date.now(), home: h.home, featured: h.featured || [] }); // v 2: títulos compactos (packItem); un build anterior (solo v 1) lo rechaza
    if (txt.length <= HOME_SNAP_MAX) globalThis.kino.storage.set(HOME_SNAP_KEY, txt);
  } catch (_) { /* sin espacio: sin snapshot */ }
}

// Kino llama al home() del plugin al instalarlo ("Preparando…") y desde su pestaña Inicio, sin clave (vault) ni sesión. El
// catálogo pre-generado de GitHub no necesita clave: se baja ahí y queda como snapshot, así la primera apertura no lo descarga.
// Solo si no hay snapshot o tiene >= 2 h (el Inicio de Kino llama seguido). Nunca lanza.
export async function prefetchHomeSnap() {
  try {
    const sn = readHomeSnap();
    if (sn && Date.now() - sn.at < HOME_SNAP_TTL_MS) return false;
    const [hc] = await Promise.all([fetchHomeCache(), refreshTele()]); // tele.json queda listo para la primera apertura
    if (!hc) return false;
    const h = await loadHome(Date.now() + 8000, false, null, hc);
    if (h.homeError || !Array.isArray(h.home) || !h.home.length) return false;
    writeHomeSnap(h);
    return true;
  } catch (_) { return false; }
}

// snap: el open puede usar el snapshot del home; "retry" lo ignora.
// hint: el bloqueo del mint de esta apertura (código, promesa del código o función que lo saca: mint no lanzado); solo el
// modo relay lo espera, el directo nunca. direct: prueba el directo aunque el modo relay siga vigente (Reintentar).
async function load(hint, { snap = false, direct = false } = {}) {
  const deadline = Date.now() + 15000; // reloj único desde el arranque: activación + carga + enriquecido, con margen bajo los 20s de Kino
  try {
    const sn = snap ? readHomeSnap() : null;
    const [c, hc] = await Promise.all([connect({ direct }), sn ? null : fetchHomeCache()]); // el JSON baja en paralelo a la activación; el home no espera al portal
    const stale = !!sn && !(Date.now() - sn.at < HOME_SNAP_TTL_MS), pend = { homeRefreshPending: stale, telePending: teleStale() }; // tele.json se baja en un tic
    // Dibujo rápido: imágenes del portal, sin TMDB. El enriquecido TMDB corre después en el tic de fondo "enrich".
    const loadH = async () => (sn ? { home: sn.home, featured: sn.featured, homeError: null, fromCache: true } : loadHome(deadline, false, null, hc));
    if (c.relay) { // modo alterno: catálogo por el backend (src/relay)
      const h = await (typeof hint === "function" ? hint() : hint); // el Bearer recién sacado (mint) antes de leerlo
      const pre = await relayBlock(h);
      if (pre) return { state: { ready: true, account: null, constsError: pre } };
      const home = await loadH();
      const post = await relayBlock(h, home.homeErrStatus);
      if (post) return { state: { ready: true, account: null, constsError: post } };
      if (!sn) writeHomeSnap(home);
      return { state: { ready: true, account: { relay: true }, ...home, ...pend, enrichPending: !home.fromCache && Array.isArray(home.home) && home.home.length > 0, livePending: !!home.fromCache && Array.isArray(home.home) && home.home.length > 0 } };
    }
    const home = await loadH();
    const ok = Array.isArray(home.home) && home.home.length > 0;
    if (ok && !sn) writeHomeSnap(home);
    return { state: { ready: true, account: c.sess.meta, ...home, ...pend, enrichPending: ok && !home.fromCache, livePending: ok && !!home.fromCache } };
  } catch (e) {
    return { state: { ready: true, account: null, loadError: errorText(e) } };
  }
}

// Tic de fondo (una vez): re-carga el home CON enriquecido TMDB y reemplaza el estado por imágenes livianas, sin bloquear el primer dibujado.
async function enrichTick(state = {}, device) {
  const r = await loadHome(Date.now() + 15000, true, state.home);
  if (r.homeError || !Array.isArray(r.home) || !r.home.length) return { state: { enrichPending: false } };
  writeHomeSnap(r); // el snapshot guarda el home ya con pósters TMDB: la próxima apertura sale enriquecida
  // sin home.json la fila en vivo sale del portal sin state: el teléfono pide aquí su agenda
  const agenda = !wholeAgenda(device) ? null : (await liveTick({ home: r.home }, device)).state;
  return { state: { ...r, ...agenda, enrichPending: false } };
}

// Tic de fondo (una vez): el snapshot que se pintó tenía >= 2 h; baja el home fresco y lo reemplaza (conserva la fila en vivo y no toca navegación).
async function homeRefreshTick(state = {}) {
  const off = { homeRefreshPending: false };
  try {
    const r = await loadHome(Date.now() + 15000, false, state.home, await fetchHomeCache());
    if (r.homeError || !Array.isArray(r.home) || !r.home.length) return { state: off };
    writeHomeSnap(r);
    const live = (Array.isArray(state.home) ? state.home : []).find((x) => x.id === "en-vivo-ahora");
    return { state: { ...off, home: live ? [live, ...r.home.filter((x) => x.id !== live.id)] : r.home, featured: r.featured, fromCache: r.fromCache, enrichPending: !r.fromCache } };
  } catch (_) { return { state: off }; } // sin error visible: queda el snapshot
}

// Tic de fondo (una vez): trae el live DESPUÉS del home, antepone la fila y la cachea en storage para el home() nativo.
// Al abrir: la última fila "En vivo" guardada, si tiene < 15 min (más vieja podría mostrar partidos ya terminados), se pinta
// ya con el home; el tic liveLoad la reemplaza con la fresca.
const LIVE_SHOW_MS = 15 * 60 * 1000;
// La agenda completa (en juego y próximos) es de "la tele en vivo": el teléfono, y la TV cuando tiene tele.json
const wholeAgenda = (device) => device !== "tv" || !!readTele();
function withCachedLive(st, device) {
  if (!st || !st.livePending || !Array.isArray(st.home) || st.home.some((r) => r.id === "en-vivo-ahora")) return st;
  const cached = readLiveCache(LIVE_SHOW_MS);
  const row = liveRow(wholeAgenda(device) ? cached : oneGroup(cached));
  return row ? { ...st, home: [slimHome([row]).home[0], ...st.home] } : st;
}

async function liveTick(state, device) {
  const done = { livePending: false };
  try {
    const t0 = Date.now();
    await getSession().catch(() => null); // medido aparte: la sesión (heartbeat/cookies) vs. la programación
    const t1 = Date.now();
    const live = (await liveNow({ all: wholeAgenda(device) })).map((i) => ({ ...i, kind: "live" })).slice(0, 15);
    try { kino.log(`info: live: sesion ${t1 - t0} ms, programacion ${Date.now() - t1} ms, ${live.length} partidos`); } catch (_) { /* sin log */ }
    writeLiveCache(live);
    const row = liveRow(live);
    if (!row || !Array.isArray(state.home)) return { state: done };
    return { state: { ...done, home: [slimHome([row]).home[0], ...state.home.filter((r) => r.id !== row.id)] } };
  } catch (_) { return { state: done }; }
}

// Presupuesto del open (Kino corta a los 20 s): el mint termina a los 17 s del inicio; la recarga con constantes nuevas
// solo si el open lleva <= 8 s (una segunda carga más tarde se pasaría).
const OPEN_MINT_MS = 17000, RELOAD_LATE_MS = 8000;

// Tope del estado bajo los 64 KB de Kino (un patch más grande se rechaza y queda el estado viejo), el mismo STATE_BUDGET con que
// fitList deja crecer catItems/filterResults: si el estado que resulta no cabe, se sueltan filas VOD del final (nunca la fila en
// vivo ni los destacados). Esas filas desaparecen del home hasta la próxima carga, y los tiles de género salen de la misma lista.
function fitHome(prev, out) {
  if (!out || !out.state || !Array.isArray(out.state.home)) return out;
  const size = (home) => utf8Encode(JSON.stringify({ ...prev, ...out.state, home })).length;
  let home = out.state.home;
  while (home.filter((r) => !isLiveRow(r)).length > 1 && size(home) > STATE_BUDGET) {
    const last = home.map(isLiveRow).lastIndexOf(false);
    home = home.filter((_, k) => k !== last);
  }
  if (home === out.state.home) return out;
  try { kino.log(`info: estado: ${out.state.home.length - home.length} filas fuera por el tope de ${STATE_BUDGET} B`); } catch (_) { /* sin log */ }
  return { ...out, state: { ...out.state, home } };
}

export async function screenEvent(ev) {
  noteAdults(ev);
  return fitHome(ev.state || {}, await screenEventRaw(ev));
}

async function screenEventRaw({ name, value, arg, state = {}, route, device }) {
  if (name === "nav" && typeof value === "string") return screenEvent({ name: "nav." + value, value, arg, state, route, device }); // the TV's tabs
  const nav = navSection(name); // TV: "nav.<section>"
  if (nav) return navEvent(nav, state, { explore: () => screenEvent({ name: "toFilter", state }), errorText });
  switch (name) {
    case "secMore":
      return secMore(state);
    case "open":
    case "retry": {
      // kino.vault e identity solo responden en "open"/"retry" (llamada de la persona), nunca en un tic: van aquí.
      const retry = name === "retry", t0 = Date.now();
      const rawBlob = () => { try { return JSON.stringify(globalThis.kino.storage.get("tltv:consts")); } catch (_) { return null; } };
      const welcomed = isWelcomed();
      const done = (out) => { const w = isWelcomed(); return { ...out, state: { ...withCachedLive(out.state, device), welcomed: w, constsError: out.state.constsError || null, bgLoad: false }, ...(w ? {} : { focus: "pwEnter" }) }; }; // se mira al terminar: Ingresar pudo pulsarse durante la carga // la TV abre con el foco en Ingresar
      const failed = (o) => !!(o.state.loadError || o.state.homeError || o.state.constsError);
      // Con aportes apagados y en directo no se pide identity: load() lo saca solo si cae al relay (una vez por apertura).
      let lazy = null;
      const mint = () => lazy || (lazy = mintOnOpen({ force: retry, deadline: t0 + OPEN_MINT_MS }).then((m) => m.block));
      const wantMint = () => { try { return !!relayMode() || globalThis.kino.config.get("contributeSeeds") !== false; } catch (_) { return true; } };
      const minting = wantMint() ? mint() : null, hint = minting || mint;
      if (hasConsts()) {
        // Con constantes guardadas el home carga con ellas mientras el vault trae las nuevas (~2,6 s en el TV). El Bearer (mint)
        // corre a la vez: solo el modo relay lo espera dentro de load(); un backend colgado no atrasa el modo directo.
        const before = rawBlob();
        const skipVault = !retry && constsFresh(); // renovadas hace < 24 h: ni se pide el vault
        const [, out] = await Promise.all([skipVault ? null : refreshConsts(), load(hint, { snap: !retry, direct: retry }), minting]);
        if (failed(out) && skipVault && Date.now() - t0 <= RELOAD_LATE_MS) await refreshConsts(); // falló con las guardadas: ahora sí, por si cambiaron (tarde no: la recarga ya no correría)
        if (failed(out) && rawBlob() !== before && Date.now() - t0 <= RELOAD_LATE_MS) { resetSession(); return done(await load(hint, { snap: !retry, direct: true })); } // la carga usó constantes viejas: una vez con las nuevas
        return done(out);
      }
      // primera vez: la clave del vault y el Bearer del backend a la vez (el mint no usa las constantes)
      const r = await refreshConsts();
      if (!r.ok) { await minting; return { state: { ready: true, welcomed, account: null, constsError: r.code || "unavailable", bgLoad: false }, ...(welcomed ? {} : { focus: "pwEnter" }) }; }
      const [out] = await Promise.all([load(hint, { snap: !retry, direct: retry }), minting]); // el directo carga en cuanto llegan las constantes
      return done(out);
    }
    case "bgLoad": { // tic: conexión/trial + home mientras se ve la bienvenida
      if (!state.bgLoad) return null;
      const out = await load(state.mintBlock, { snap: true });
      return { state: { ...out.state, constsError: out.state.constsError || null, bgLoad: false, mintBlock: null } };
    }
    case "enrich":
      return enrichTick(state, device);
    case "homeRefresh":
      return state.homeRefreshPending && state.welcomed !== false ? homeRefreshTick(state) : null;
    case "pwEnter":
      markWelcomed();
      return { state: { welcomed: true } };
    case "pinYes":
    case "pinNo": // invitación "agrega TeleLatino TV a tu pantalla de inicio" (celular): se pregunta una vez
      try { globalThis.kino.storage.set(PIN_KEY, "1"); } catch { /* sin storage: la tarjeta sigue */ }
      return name === "pinYes" ? { state: { pinDone: 1 }, go: { addShortcut: true } } : { state: { pinDone: 1 } }; // un estado nuevo redibuja sin la tarjeta
    case "logoEnrich":
      return logoRound(state);
    case "liveLoad":
      return liveTick(state, device);
    case "teleLoad": // tic: tele.json de fondo
      await refreshTele(); // en la TV, recién llegado el archivo se pide la agenda completa
      return { state: { telePending: false, ...(device === "tv" && readTele() ? { livePending: true } : {}) } };
    case "teleHero": // los puntos de la TV
      return { state: { teleHero: Number(arg ?? value) || 0 } };
    case "country": { // píldora México/España/Brasil: sale de la copia guardada, sin red
      const country = String(arg ?? value ?? "");
      return COUNTRIES.includes(country) ? { state: { country } } : null;
    }
    case "toGenres":
      return { route: { push: "generos" } };
    case "catEnrich":
      return enrichRound(state, "catItems", "catEnrich");
    case "filterEnrich":
      return enrichRound(state, "filterResults", "filterEnrich");
    case "pwKofi":
      return { go: { url: { href: KOFI, title: "TeleLatino" } } };
    case "pwCafecito":
      return { go: { url: { href: CAFECITO, title: "TeleLatino" } } };
    case "back":
      return { route: { pop: true } };
    case "openGenre": {
      const id = arg ?? value;
      const route = { push: "category", params: { id } };
      const row = (Array.isArray(state.home) ? state.home : []).find((r) => r.id === id);
      if (!row || !row.ref) return { route }; // sin ref (p.ej. la fila en vivo): cae a los ítems cacheados
      try { const { items, next } = await browse(row.ref);
        return { route, state: { catId: id, catItems: items, catNext: next || null, catError: null, catEnrichPending: Array.isArray(items) && items.length > 0, ...ENRICH_RESET("catEnrich") } }; } // pósters TMDB: lazy por tic (catEnrich)
      catch (e) { return { route, state: { catId: id, catItems: null, catNext: null, catError: errorText(e) } }; }
    }
    case "catMore": {
      const id = state.catId, row = (Array.isArray(state.home) ? state.home : []).find((r) => r.id === id);
      if (!row || !row.ref || !state.catNext) return null;
      try { const { items, next } = await browse(row.ref, state.catNext);
        const seen = new Set((state.catItems || []).map((i) => i.id));
        const fresh = items.filter((i) => !seen.has(i.id)); // el browse por nombre puede repetir entre páginas
        return { state: { catItems: fitList(state, "catItems", [...(state.catItems || []), ...fresh]), catNext: next || null, catEnrichPending: true, ...ENRICH_RESET("catEnrich") } }; } // pósters TMDB: lazy por tic (catEnrich)
      catch (_) { return { state: { catNext: null } }; } // corta la paginación ante error
    }
    case "toFilter": {
      if (state.filterFacets && state.filterResults) return { route: { push: "filtrar" } };
      const filter = { columnId: DEFAULT_SECTION, ...NO_FILTER };
      const [secs, facets, res] = await Promise.all([filterSections().catch(() => []), filterFacets().catch(() => null), runFilter(filter)]);
      return { route: { push: "filtrar" }, state: { ...res, filterSections: secs, filterFacets: facets || { genres: [], countries: [], years: [], audios: [] } } };
    }
    case "pickFacet":
      return { route: { push: "filterPick", params: { facet: arg ?? value } } };
    case "setFilter": {
      const facet = route && route.params && route.params.facet; // el facet viene de la ruta (filterPick), no de un arg objeto que Kino no entrega
      if (!FACETS.some((f) => f.id === facet)) return null;
      return { route: { pop: true }, state: await runFilter({ ...state.filter, [facet]: String(arg ?? value ?? "") }) };
    }
    case "setSection": {
      const id = Number(arg ?? value);
      if (!id) return null;
      return { state: await runFilter({ ...NO_FILTER, ...state.filter, columnId: id }) };
    }
    case "clearFilter":
      return { state: await runFilter({ ...NO_FILTER, columnId: (state.filter || {}).columnId || DEFAULT_SECTION }) };
    case "toAdult":
    case "adultUnlock": { // "adultUnlock": el botón del aviso viejo (una pantalla vieja aún puede mandarlo): hace lo mismo que entrar
      forgetOldUnlock();
      if (!adultsSupported()) return null; // un Kino sin la función no muestra el +18; por si llega igual
      // Bloqueado en Kino: un aviso; "Desbloquear" abre el pedido de código +18 nativo de Kino (adultGate).
      if (!adultsOpen()) return { dialog: {
        title: "Contenido para adultos", titleEn: "Adult content",
        body: "Está bloqueado. Desbloquéalo con el código +18 de Kino para entrar.",
        bodyEn: "It's locked. Unlock it with Kino's 18+ code to enter.",
        buttons: [
          { label: "Desbloquear", labelEn: "Unlock", event: "adultGate", variant: "primary" },
          { label: "Cancelar", labelEn: "Cancel", variant: "text" },
        ] } };
      if (state.adultCats) return { route: { push: "adultos" } };
      try { return { route: { push: "adultos" }, state: { adultCats: await adultCategories(), adultError: null } }; }
      catch (e) { return { route: { push: "adultos" }, state: { adultCats: [], adultError: errorText(e) } }; }
    }
    case "adultGate": // "Desbloquear" del aviso: el código +18 de Kino; la sección se abre y Kino la redibuja al aceptarlo
      return adultsOpen() ? { route: { push: "adultos" } } : { route: { push: "adultos" }, ...UNLOCK };
    case "adultLoad": { // desbloqueado en Kino y sin categorías: se piden
      if (!adultsOpen() || state.adultCats) return null;
      try { return { state: { adultCats: await adultCategories(), adultError: null } }; }
      catch (e) { return { state: { adultCats: [], adultError: errorText(e) } }; }
    }
    case "adultSearch": {
      if (!adultsOpen()) return null;
      const q = String((typeof value === "string" ? value : arg) ?? (state.inputs || {}).adultq ?? "").trim();
      if (!q) return null;
      try { return { state: { adultSearchItems: (await adultSearch(q)).items, adultError: null } }; }
      catch (e) { return { state: { adultSearchItems: [], adultError: errorText(e) } }; }
    }
    case "adultClear":
      return { state: { adultSearchItems: null, adultError: null } };
    case "openAdultCat": {
      const id = String(arg ?? value ?? ""); // arg string (como los tiles de género); Kino no entrega bien un arg objeto
      if (!id || !adultsOpen()) return null; // bloqueado en Kino: nada del +18 se pide
      const route = { push: "adultos-cat", params: { id } };
      try { return { route, state: { adultItems: (await adultTitles(id)).items, adultError: null } }; }
      catch (e) { return { route, state: { adultItems: [], adultError: errorText(e) } }; }
    }
    case "toSettings":
      return { route: { push: "settings" } };
    default:
      return null;
  }
}
