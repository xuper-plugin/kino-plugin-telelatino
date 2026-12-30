// "La tele en vivo" en la TV (960 x 540 del dibujo): la entrada (barra, televisor con el estreno, el partido o la novela), las
// novelas por país y las filas; y la página "En vivo" con todos los partidos. Vista pura. Lo que manda es el foco: cada parada es una
// caja con su clave propia y estable, y lo que abre algo deja el foco en esa misma caja para la vuelta.
// Sin PageView: en la TV Kino gasta Derecha/Izquierda desde dentro de una página en pasarla (no llegaría nunca al partido), así que
// el estreno se cambia con los puntos bajo la pata.
import { caps } from "../tv/shell.js";
import { scrimDown } from "../tv/brand.js";
import { t, same, img, FILL, place, when, score, versus, playLive, brand, countryPill, countNodes, NODE_BUDGET, browseRow, moreArt } from "./tele.js";
import { TV_SET, SHADE, CARD, DOT, CLEAR, PLAY_ES, PLAY_EN } from "./teleArt.js";

const W = 960, H = 400, SIDE = 48, POSTERS = 10, WIDES = 8;
const at = (x, y, w, h) => place(x, y, w, h, W, H);
const spot = (x, y, w) => ({ left: at(x, y, w, 0).left, top: at(x, y, w, 0).top, width: at(x, y, w, 0).width });
/** Lo que abre algo deja antes el foco en su propia caja. */
const open = (key, action) => ({ ui: [{ focus: key }], ...action });
const playOn = (key, m) => open(key, playLive(m));
const titleGo = (c) => ({ go: { title: { ref: c.ref, kind: c.kind, id: c.id, title: c.title } } });
const about = (c) => {
  const sub = [c.kind === "series" ? "Serie" : "Película", c.year].filter(Boolean).join(" · ");
  const subEn = [c.kind === "series" ? "Series" : "Movie", c.year].filter(Boolean).join(" · ");
  const cut = (s) => (s.length > 80 ? s.slice(0, 79) + "…" : s); // el tope del aviso de Kino
  return { focusData: { ...(c.backdrop ? { backdrop: c.backdrop } : {}), title: c.title, titleEn: c.title, subtitle: sub, subtitleEn: subEn },
    tooltip: cut(`${c.title} · ${sub}`), tooltipEn: cut(`${c.title} · ${subEn}`) };
};
const button = (key, es, en, onTap, positioned) => ({ type: "Row", key, radius: "full", background: "primary", justify: "center", crossAxisAlignment: "center",
  positioned, onTap, children: [t(es, en, { style: "label", bold: true, maxLines: 1 })] });

const retryButton = () => ({ ...button("retry", "Reintentar", "Retry", open("retry", { event: "retry" })), padding: { x: 24, y: 12 } });

/** La barra de secciones, dentro de la página (se va al bajar). Un Row: como las filas, así Kino conserva la columna. */
// con un constsError solo queda Inicio; sin sesión, Menú solo si hay géneros que abrir
function bar(c, state, current) {
  const shown = (id) => (state.constsError ? id === "home" : id !== "menu" || !state.loadError || !!state.home?.length);
  const items = [["search", "Buscar", "Search"], ["home", "Inicio", "Home"], ["envivo", "En vivo", "Live"], ["peliculas", "Películas", "Movies"],
    ["series", "Series", "Series"], ["anime", "Anime", "Anime"], ["menu", "Menú", "Menu"]];
  return { type: "Row", key: "tvNav", gap: 4, positioned: { top: 18, right: SIDE - 8 }, children: items.filter(([id]) => shown(id)).map(([id, es, en]) => {
    const key = "tvNav-" + id;
    const action = id === "search" ? { go: c.searchHere ? { search: { q: "" } } : { searchScreen: true } } : { event: "nav." + id };
    return { type: "Stack", key, radius: "medium", onTap: open(key, action), children: [
      { type: "Row", key: key + "-b", padding: { x: 8, y: 8 }, children: [t(es, en, { style: "caption", bold: true, maxLines: 1, ...(id === current ? {} : { opacity: 0.7 }) })] },
      ...(id === current ? [{ type: "Row", key: "tvNavLine", background: "primary", positioned: { left: 8, right: 8, bottom: 2, height: 3 } }] : []),
    ] };
  }) };
}
const mark = (h) => ({ ...brand(), positioned: { left: place(SIDE, 20, 0, 0, W, h).left, top: place(SIDE, 20, 0, 0, W, h).top } });

/** El televisor: el estreno elegido (state.teleHero), su botón y, debajo de la pata, un punto por estreno. */
function set(hero, i, en) {
  const h = hero[i], info = about(h);
  const watch = { type: "Stack", key: "tvWatch", radius: "full", autofocus: true, onTap: open("tvWatch", titleGo(h)), focusData: info.focusData,
    positioned: at(80, 292, en ? 110 : 88, en ? 110 * 35 / 92 : 88 * 35 / 74), children: [
      img(en ? PLAY_EN : PLAY_ES, en ? "92:35" : "74:35", { key: "tvWatch-i", alt: "Ver", altEn: "Watch", positioned: FILL })] };
  return [
    img(TV_SET, "530:315", { key: "tvSet", positioned: at(48, 68, 530, 315) }),
    img(h.backdrop, "516:286", { key: "tvShot", radius: "large", alt: h.title, altEn: h.title, positioned: at(55, 75, 516, 286) }),
    img(SHADE, "516:286", { key: "tvShade", radius: "large", positioned: at(55, 75, 516, 286) }),
    { type: "Column", key: "tvText", gap: 8, positioned: { left: at(80, 0, 0, 0).left, width: at(0, 0, 340, 0).width, bottom: at(0, H - 284, 0, 0).top }, children: [
      ...(h.tag ? [{ type: "Row", key: "tvTag", alignSelf: "start", background: "primary", radius: "small", padding: { x: 12, y: 4 }, children: [
        t(h.tag.es, h.tag.en, { style: "caption", bold: true, maxLines: 1 })] }] : []),
      same(h.title, { key: "tvName", style: "h2", bold: true, maxLines: 2 })] },
    watch,
  ];
}
const dots = (n, i) => ({ type: "Row", key: "tvDots", gap: 0, positioned: { left: at(313 - 16 * n, 0, 0, 0).left, top: at(0, 383, 0, 0).top },
  children: Array.from({ length: n }, (_, d) => {
    const key = "tvDot-" + d;
    return { type: "Stack", key, w: 32, h: 16, radius: "full", onTap: open(key, { event: "teleHero", arg: String(d) }), children: [
      { type: "Row", key: key + "-d", radius: "full", background: d === i ? "primary" : "surfaceVariant", positioned: { left: d === i ? 8 : 12, top: 5, width: d === i ? 16 : 8, height: 6 } }] };
  }) });

/** Los minutos de un partido en una sola línea: marcador (o EN VIVO) si ya empezó, la hora local si no. */
function kickoff(m) {
  if (m.state === "in") return m.score ? [score(m), score(m)] : ["EN VIVO", "LIVE"];
  const d = when(m.start);
  return d ? [0, 1].map((l) => (d.day ? d.day[l] + " " : "") + d.time[l]) : ["", ""];
}
/** Una caja de partido de una línea: la hora o el marcador y los equipos. */
const line = (key, m, extra) => ({ type: "Row", key, radius: "large", background: "surfaceVariant", gap: 12, crossAxisAlignment: "center", padding: { x: 16 }, onTap: playOn(key, m), ...extra, children: [
  t(...kickoff(m), { key: key + "-when", style: "label", bold: true, maxLines: 1 }),
  same(versus(m), { key: key + "-teams", style: "caption", maxLines: 1, flex: 1 })] });

/** El partido (en juego o el próximo), como en el teléfono. */
function match(m) {
  const on = m.state === "in", d = on ? null : when(m.start), league = m.league ? " · " + m.league : "";
  const ball = { type: "Column", mainAxisAlignment: "center", crossAxisAlignment: "center", children: [same("⚽", { style: "h3" })] };
  const crest = (key, url, name, x) => img(String(url || "").startsWith("https://") ? url : CLEAR, "1:1",
    { key, fit: "contain", radius: "medium", alt: name, altEn: name, fallback: ball, positioned: at(x, 112, 44, 44) });
  const center = (key, es, en, y, style) => t(es, en, { key, style, bold: true, textAlign: "center", maxLines: 1, positioned: spot(692, y, 130) });
  const name = (key, s, x) => same(s, { key, style: "label", bold: true, textAlign: "center", maxLines: 1, positioned: spot(x, 160, 126) });
  const middle = on ? [center("tvScore", score(m), score(m), 108, "h1")]
    : !d ? [center("tvScore", "vs", "vs", 108, "h1")]
    : [...(d.day ? [center("tvDay", d.day[0], d.day[1], 108, "caption")] : []), center("tvScore", d.time[0], d.time[1], 130, "h3")];
  return [
    img(CARD, "310:186", { key: "tvCard", radius: "large", positioned: at(602, 68, 310, 186) }),
    ...(on ? [img(DOT, "1:1", { key: "tvLive", positioned: at(622, 89, 9, 9) })] : []),
    t((on ? "EN VIVO" : "PRÓXIMO PARTIDO") + league, (on ? "LIVE" : "NEXT MATCH") + league,
      { key: "tvHead", style: "caption", bold: true, maxLines: 1, positioned: spot(on ? 638 : 622, 82, on ? 262 : 278) }),
    ...(m.teamA && m.teamB
      ? [crest("tvCrestA", m.crestA, m.teamA, 644), crest("tvCrestB", m.crestB, m.teamB, 826), name("tvTeamA", m.teamA, 603), name("tvTeamB", m.teamB, 785), ...middle]
      : [same(m.title, { key: "tvTeams", style: "h4", bold: true, textAlign: "center", maxLines: 2, positioned: spot(622, 120, 270) })]),
    button("tvMatch", on ? "Ver el partido" : "Ver el canal", on ? "Watch the match" : "Watch the channel", playOn("tvMatch", m), at(667, 198, 180, 44)),
  ];
}
/** Sin partidos: la novela de hoy en el lugar del partido. */
function novela(n) {
  return [
    img(n.backdrop, "310:186", { key: "tvSoap", radius: "large", alt: n.title, altEn: n.title, positioned: at(602, 68, 310, 186) }),
    img(SHADE, "310:186", { key: "tvSoapShade", radius: "large", positioned: at(602, 68, 310, 186) }),
    { type: "Column", key: "tvSoapText", gap: 4, positioned: { left: at(622, 0, 0, 0).left, width: at(0, 0, 270, 0).width, bottom: at(0, H - 192, 0, 0).top }, children: [
      t("LA NOVELA DE HOY", "TODAY'S SOAP", { style: "caption", bold: true, color: "primary", maxLines: 1 }),
      same(n.title, { style: "h3", bold: true, maxLines: 2 })] },
    button("tvNovela", "Ver", "Watch", open("tvNovela", titleGo(n)), at(622, 198, 120, 44)),
  ];
}

/** Una tarjeta del tamaño justo de su imagen: el afiche (su nombre va en el aviso de Kino) o la ancha con el nombre encima. */
function card(key, c, wide) {
  const info = about(c), radius = wide ? "large" : "medium";
  return { type: "Stack", key, radius, onTap: open(key, titleGo(c)), focusData: info.focusData, ...(wide ? {} : { tooltip: info.tooltip, tooltipEn: info.tooltipEn }), children: [
    img((wide && c.backdrop) || c.poster || CLEAR, wide ? "220:120" : "2:3", { key: key + "-i", radius, ...(wide ? { h: 120 } : { w: 96 }), alt: c.title, altEn: c.title }),
    ...(wide ? [img(scrimDown(), "220:56", { key: key + "-s", radius, positioned: { left: 0, right: 0, bottom: 0, height: 56 } }),
      same(c.title, { key: key + "-t", style: "caption", bold: true, maxLines: 1, positioned: { left: 12, right: 12, bottom: 8 } })] : []),
  ] };
}
/** «Ver más»: la lista entera de una fila del catálogo, del tamaño de las demás. */
function more(key, r, wide) {
  const radius = wide ? "large" : "medium";
  return { type: "Stack", key, radius, onTap: open(key, browseRow(r)), children: [
    img(moreArt(wide), wide ? "220:120" : "2:3", { key: key + "-i", radius, ...(wide ? { h: 120 } : { w: 96 }) }),
    t("Ver más", "See more", { key: key + "-t", style: "caption", bold: true, maxLines: 1, positioned: { left: 8, right: 8, bottom: 8 } })] };
}
/** Las tarjetas de una fila son hijas de un Row de verdad: puestas a mano en un Stack contarían como una sola parada. */
const strip = (key, items, wide, row) => ({ type: "SingleChildScrollView", key: key + "-row", direction: "horizontal", children: [
  { type: "Row", key: key + "-strip", gap: 12, padding: { start: SIDE, end: SIDE }, children: [
    ...items.slice(0, wide ? WIDES : POSTERS).map((c) => card(`${key}-${c.id}`, c, wide)), ...(row?.ref ? [more(key + "-more", row, wide)] : [])] }] });
const heading = (key, es, en) => t(es, en, { key, style: "h4", bold: true, maxLines: 1, padding: { top: 12, bottom: 8, start: SIDE, end: SIDE } });

/** El título y a su derecha las píldoras de país; cambiar de país no mueve el foco de la píldora. */
function countries(paises, chosen) {
  const p = paises.find((x) => x.id === chosen) || paises[0];
  if (!p) return [];
  return [{ type: "Row", key: "tvCountries", gap: 12, crossAxisAlignment: "center", padding: { start: SIDE, end: SIDE, bottom: 12 }, children: [
    t("Novelas y series", "Soaps and series", { key: "tvCountriesT", style: "h4", bold: true, maxLines: 1 }),
    ...paises.map((x) => ({ ...countryPill(x, x === p), onTap: open("country-" + x.id, { event: "country", arg: x.id }) }))] },
    strip("tvc-" + p.id, p.items, true)];
}

/** El árbol con su único autofocus movido a la parada `key` (la sección de la que se vuelve), si está. */
function openOn(key, tree) {
  const all = [];
  const walk = (n) => { if (n && typeof n === "object") { all.push(n); for (const x of n.children || []) walk(x); walk(n.body); } };
  walk(tree);
  const target = all.find((n) => n.key === key && n.onTap);
  if (target) { for (const x of all) delete x.autofocus; target.autofocus = true; }
  return tree;
}
const screen = (c, root, children) => ({ type: "Scaffold", ...(c.immersive ? { immersive: true } : {}), ...root,
  body: { type: "SingleChildScrollView", key: "tvHome", gap: 0, children: [...children, { type: "SizedBox", key: "tvEnd", h: 24 }] } });

/** El Inicio de la TV. `data` = readTele(), `matches` la agenda en vivo. */
export function teleTvView(ctx, { data, matches, en, notice }) {
  const c = caps(ctx), state = ctx.state || {};
  const i = data.hero[state.teleHero] ? state.teleHero : 0, n = data.hero.length;
  const [first, ...rest] = [...matches.filter((m) => m.state === "in"), ...matches.filter((m) => m.state === "pre")];
  // los puntos van de últimos: al subir desde las píldoras Kino mira la última parada de la entrada y, al ser un Row, elige por geometría
  const entry = { type: "Stack", key: "tvEntry", children: [
    img(CLEAR, `${W}:${H}`, { key: "tvBox" }),
    mark(H), bar(c, state, "home"),
    ...(first ? [...match(first), ...rest.slice(0, 2).map((m, k) => line("tvNext-" + k, m, { positioned: at(602, 266 + 52 * k, 310, 44) }))]
      : data.novela ? novela(data.novela) : []),
    ...(n ? set(data.hero, i, en) : []),
    ...(n > 1 ? [dots(n, i)] : []),
  ] };
  // sin sesión: la copia guardada, con el aviso y Reintentar bajo la entrada
  const warn = notice ? [{ type: "Column", key: "teleNotice", gap: 8, padding: { start: SIDE, end: SIDE, bottom: 12 }, children: [
    ...(notice.title ? [t(...notice.title, { key: "teleTitle", style: "h4", bold: true, maxLines: 1 })] : []),
    t(...notice.sorry, { key: "teleSorry", style: "p", maxLines: 3 }),
    ...(notice.retry === false ? [] : [{ type: "Row", key: "teleRetry", children: [retryButton()] }])] }] : [];
  const head = [entry, ...warn, ...countries(data.paises, state.country)];
  const rows = data.rows.map((r) => [heading("tvh-" + r.id, r.title, r.titleEn), strip("tvr-" + r.id, r.items, r.wide, r)]);
  let used = countNodes(head) + rows.reduce((k, r) => k + countNodes(r), 0) + 3; // 3: Scaffold, scroll y el espacio del final
  while (used > NODE_BUDGET && rows.length) used -= countNodes(rows.pop());
  const tree = screen(c, {}, [...head, ...rows.flat()]);
  // sin estreno no hay botón "Ver": el foco empieza en el partido o en "Inicio"
  if (!n) openOn(first ? "tvMatch" : data.novela ? "tvNovela" : "tvNav-home", tree);
  if (notice && notice.retry !== false) openOn("retry", tree); // con aviso, el foco va a Reintentar
  return openOn("tvNav-" + state.tvFrom, tree);
}

/** El Inicio de la TV sin nada que mostrar: la barra y bloques grises, o una frase y Reintentar. */
export function teleTvWait(ctx, { title, sorry, retry = true }) {
  const c = caps(ctx);
  const block = (key, h, w) => ({ type: "Skeleton", key, shape: "block", h, ...(w ? { w } : {}) });
  const line = (k, ...nodes) => ({ type: "Row", key: "tvSk" + k, gap: 12, padding: { start: SIDE, end: SIDE, bottom: 12 }, children: nodes });
  const top = { type: "Stack", key: "tvTop", h: 80, children: [mark(80), bar(c, ctx.state || {}, "home")] };
  const body = sorry
    ? [...(title ? [t(...title, { key: "teleTitle", style: "h2", bold: true, padding: { top: 48, start: SIDE, end: SIDE } })] : []),
      t(...sorry, { key: "teleSorry", style: "h4", padding: { top: title ? 12 : 48, bottom: 16, start: SIDE, end: SIDE } }),
      ...(retry ? [line("Retry", { ...retryButton(), autofocus: true })] : [])]
    : [line("Set", block("tvSkTv", 320, 560), block("tvSkMatch", 160, 320)),
      ...[1, 2].flatMap((k) => [line("Head" + k, block("tvSkTitle" + k, 24, 240)), line("Row" + k, ...[0, 1, 2, 3, 4, 5].map((i) => block(`tvSk${k}-${i}`, 160, 96)))])];
  return screen(c, {}, [top, ...body]);
}

/** "En vivo": todos los partidos de la agenda, de a dos por fila. */
export function teleLiveView(ctx, { matches }) {
  const c = caps(ctx);
  const all = [...matches.filter((m) => m.state === "in"), ...matches.filter((m) => m.state === "pre")];
  const seen = {};
  // la clave sigue al canal, no al puesto: que termine otro partido no mueve el foco
  const boxes = all.map((m) => line(`tvGame-${m.id}-${(seen[m.id] = (seen[m.id] || 0) + 1)}`, m, { weight: 1, padding: { x: 16, y: 12 } }));
  if (boxes[0]) boxes[0].autofocus = true;
  const rows = [];
  for (let k = 0; k < boxes.length; k += 2) rows.push({ type: "Row", key: "tvGames-" + k / 2, gap: 12, padding: { start: SIDE, end: SIDE, bottom: 12 },
    children: [boxes[k], boxes[k + 1] || { type: "SizedBox", key: "tvGamesGap", weight: 1 }] });
  return screen(c, { onBack: "nav.home" }, [
    { type: "Stack", key: "tvTop", h: 80, children: [mark(80), bar(c, ctx.state || {}, "envivo")] },
    heading("tvGamesT", "Partidos en vivo y por jugar", "Matches: live and upcoming"),
    ...(rows.length ? rows : [t("Ahora no hay partidos.", "There are no matches right now.", { key: "tvNoGames", color: "muted", padding: { x: SIDE } })]),
  ]);
}
