// Pantalla del plugin: paywall → activar trial anónimo → Home.
// Sin credenciales: cada "Ingresar" crea un device con 3 días de trial.
import { getSession, activate, resetSession, membershipExpired, daysLeft } from "./auth.js";
import { home, featured } from "./catalog.js";
import { makeTmdb } from "./tmdb.js";
import { PortalError } from "./portal.js";
import { LOGO } from "./logo.js";
import { KOFI, CAFECITO } from "./paywall.js";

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

function fmtPortalDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}



// ── Home helpers ──

const fit = (n) => [64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640].find((v) => v >= n) || 640;
const goTitle = (c) => ({ go: { title: { ref: c.ref, kind: c.kind, id: c.id, title: c.title } } });
const titleRail = (r, size) => ({ type: "titleRail", key: "row-" + r.id, title: r.title, titleEn: r.titleEn || r.title, items: r.items, ref: r.ref, size });
const heading = (es, en) => t(es, en, { style: "h4", bold: true });

function genreTiles(rows) {
  const tile = (r) => {
    const label = t(r.title, r.titleEn || r.title, { style: "h4", bold: true, maxLines: 2, positioned: { left: 12, right: 12, bottom: 10 } });
    const kids = r.img
      ? [{ type: "Image", url: r.img, fit: "cover", alt: r.title, altEn: r.titleEn || r.title, positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
         { type: "Column", background: "surface", opacity: 0.6, children: [], positioned: { left: 0, top: 0, right: 0, bottom: 0 } }, label]
      : [label];
    return { type: "Card", key: "genre-" + r.id, flush: true, radius: "large", background: "surfaceVariant",
      onTap: { event: "openGenre", arg: r.id }, children: [{ type: "Stack", h: 96, children: kids }] };
  };
  return [heading("Géneros", "Genres"), { type: "GridView", key: "genres", columns: 2, gap: 8, padding: { start: 16, end: 16 }, children: rows.map(tile) }];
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

function homePage(state, caps = [], insets = {}) {
  const immersive = caps.includes("immersive");
  const top = Number(insets.top) || 0;
  const rows = Array.isArray(state.home) ? state.home : null;
  const featured = Array.isArray(state.featured) ? state.featured : [];
  const days = daysLeft(state.account);
  const search = { type: "IconButton", icon: "search", labelText: "Buscar", labelTextEn: "Search",
    onPressed: { go: caps.includes("searchHere") ? { search: { q: "" } } : { searchScreen: true } } };
  const settings = { type: "IconButton", icon: "settings", labelText: "Configuración", labelTextEn: "Settings", onPressed: "toSettings",
    ...(days === null ? {} : { badge: { text: days + "d" } }) };

  const heroH = immersive ? fit(top + 520) : 320;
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
        pill("settingsPill", { onTap: "toSettings", tooltip: "Configuración", tooltipEn: "Settings" },
          [{ type: "Icon", name: "settings" }, ...(days === null ? [] : [t(days + "d", days + "d", { bold: true, color: "primary" })])]),
      ] },
    );
  }

  const children = [];
  if (heroKids.length) children.push({ type: "Stack", key: "hero", ...(slides.length ? { h: heroH } : {}), children: heroKids });
  if (state.homeError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar el catálogo", titleEn: "Could not load the catalog", text: state.homeError });
    children.push({ type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" });
  } else if (!rows) {
    for (let i = 0; i < 3; i++) children.push({ type: "Skeleton", key: "sk" + i, shape: "card" });
  } else if (!rows.length) {
    children.push(t("No hay títulos por ahora", "No titles for now", { color: "muted" }));
  } else {
    children.push(...genreTiles(rows));
    children.push(titleRail(rows[0], "large"));
    children.push(...top10Rows(state.top10), ...picksRow(state.picks));
    for (const r of rows.slice(1)) children.push(titleRail(r, "medium"));
  }
  const body = { type: "SingleChildScrollView", children: [{ type: "Column", gap: 16, ...(immersive ? { padding: { bottom: 32 } } : {}), children }] };
  return immersive
    ? { type: "Scaffold", immersive: true, body }
    : { type: "Scaffold", appBar: { ...bar("TeleLatino TV", "TeleLatino TV", closeBtn), actions: [search, settings] }, body };
}

export function slimHome(rows) {
  const pick = (r, key) => r.items.find((i) => i[key]);
  const anyBackdrop = rows.some((r) => pick(r, "backdrop"));
  const featured = [];
  for (const r of rows) {
    const key = anyBackdrop ? "backdrop" : "poster";
    const i = r.items.find((x) => x[key] && !featured.some((f) => f.id === x.id));
    if (i && featured.length < 5) {
      featured.push({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, year: i.year, ...(i.score ? { score: i.score } : {}),
        backdrop: anyBackdrop ? i.backdropLarge || i.backdrop : i.poster, genre: r.title });
    }
  }
  const seen = new Set();
  const top10 = rows.flatMap((r) => r.items).filter((i) => i.score && i.poster && !seen.has(i.id) && seen.add(i.id))
    .sort((a, b) => b.score - a.score).slice(0, 10)
    .map((i) => ({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, score: i.score }));
  const picks = [], used = new Set(featured.map((f) => f.id));
  for (let n = 0; picks.length < 8 && rows.some((r) => n < r.items.length); n++) {
    for (const r of rows) {
      const i = r.items.filter((x) => x.backdrop && !used.has(x.id))[0];
      if (i && picks.length < 8) { used.add(i.id); picks.push({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, year: i.year, genre: r.title, backdrop: i.backdrop }); }
    }
  }
  return {
    featured, top10, picks,
    home: rows.map((r) => ({
      id: r.id, title: r.title, titleEn: r.titleEn || r.title, ref: r.ref,
      img: (pick(r, "backdrop") || pick(r, "poster") || {})[pick(r, "backdrop") ? "backdrop" : "poster"] || "",
      items: r.items.slice(0, 15).map((i) => ({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, year: i.year })),
    })),
  };
}

const MAX_ART = 40, BATCH = 6;

/** Best-effort: swaps portal images for TMDB ones (sized by url) in the screen's own item copies; misses keep the portal image. */
export async function enrichArt(rows, feat, tmdb = makeTmdb(), deadline = Date.now() + 9000) {
  const seen = new Set(), todo = [];
  const add = (i, hero) => { if (i && !seen.has(i.id) && todo.length < MAX_ART) { seen.add(i.id); todo.push({ i, hero }); } };
  feat.forEach((i) => add(i, true));
  rows.forEach((r) => add(r.items.find((i) => i.backdrop) || r.items.find((i) => i.poster), false));
  rows.forEach((r) => r.items.forEach((i) => add(i, false)));
  for (let n = 0; n < todo.length && deadline - Date.now() > 2000; n += BATCH) {
    await Promise.all(todo.slice(n, n + BATCH).map(async ({ i, hero }) => {
      const a = await tmdb.art({ title: i.title, year: i.year, kind: i.kind }, deadline).catch(() => null);
      if (!a) return;
      if (a.poster) i.poster = a.poster;
      if (a.backdrop) i.backdrop = hero ? a.backdropLarge : a.backdrop;
      if (a.backdropLarge) i.backdropLarge = a.backdropLarge;
    }));
  }
}

async function loadHome(deadline = Date.now() + 15000, enrich = true) {
  try {
    const [rows0, feat0] = await Promise.all([home(), featured().catch(() => [])]);
    const rows = rows0.map((r) => ({ ...r, items: r.items.map((i) => ({ ...i })) }));
    const feat = feat0.map((i) => ({ ...i }));
    if (enrich) await enrichArt(rows, feat, undefined, deadline).catch(() => {});
    const s = slimHome(rows);
    return { ...s, ...(feat.length ? { featured: feat } : {}), homeError: null };
  }
  catch (e) { return { home: null, featured: null, top10: null, picks: null, homeError: errorText(e) }; }
}

function settingsPage(a) {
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

// ── Routing ──

export async function screen({ state, route, caps, insets }) {
  if (route && route.name === "settings" && state.account) return settingsPage(state.account);
  if (route && route.name === "category" && Array.isArray(state.home)) {
    const row = state.home.find((r) => r.id === (route.params && route.params.id));
    if (row) return page(bar(row.title, row.titleEn || row.title, backBtn),
      [{ type: "titleGrid", key: "cat-" + row.id, items: row.items, ref: row.ref, columns: 3 }]);
  }
  if (!state.ready) return page(bar("TeleLatino TV", "TeleLatino TV", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  if (state.loadError) {
    return page(bar("TeleLatino TV", "TeleLatino TV", closeBtn), [
      { type: "MaterialBanner", role: "error", title: "Sin conexión con TeleLatino", titleEn: "Cannot reach TeleLatino", text: state.loadError },
      { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" },
    ]);
  }
  if (!state.account) return page(bar("TeleLatino TV", "TeleLatino TV", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  const tree = homePage(state, Array.isArray(caps) ? caps : [], insets || {});
  if (state.enrichPending) tree.every = { ms: 1500, event: "enrich" }; // dispara el enriquecido TMDB de fondo una vez
  return tree;
}

function errorText(e) {
  if (e instanceof PortalError) return "El portal respondió: " + String(e.message || "error");
  return "No se pudo conectar con TeleLatino. Revisa tu internet e inténtalo otra vez.";
}

async function load() {
  const deadline = Date.now() + 15000; // reloj único desde el arranque: activación + carga + enriquecido, con margen bajo los 20s de Kino
  try {
    let sess = await getSession();
    if (!sess || membershipExpired(sess.meta)) {
      resetSession();
      sess = await activate();
    }
    // Dibujo rápido: imágenes del portal, sin TMDB. El enriquecido TMDB corre después en el tic de fondo "enrich".
    const home = await loadHome(deadline, false);
    return { state: { ready: true, account: sess.meta, ...home, enrichPending: Array.isArray(home.home) && home.home.length > 0 } };
  } catch (e) {
    return { state: { ready: true, account: null, loadError: errorText(e) } };
  }
}

// Tic de fondo (una vez): re-carga el home CON enriquecido TMDB y reemplaza el estado por imágenes livianas, sin bloquear el primer dibujado.
async function enrichTick() {
  const r = await loadHome(Date.now() + 15000, true);
  if (r.homeError || !Array.isArray(r.home) || !r.home.length) return { state: { enrichPending: false } };
  return { state: { ...r, enrichPending: false } };
}

export async function screenEvent({ name, value, arg, state = {} }) {
  switch (name) {
    case "open":
    case "retry":
      return load();
    case "enrich":
      return enrichTick();
    case "pwKofi":
      return { go: { url: { href: KOFI, title: "TeleLatino" } } };
    case "pwCafecito":
      return { go: { url: { href: CAFECITO, title: "TeleLatino" } } };
    case "back":
      return { route: { pop: true } };
    case "openGenre":
      return { route: { push: "category", params: { id: arg ?? value } } };
    case "toSettings":
      return { route: { push: "settings" } };
    default:
      return null;
  }
}
