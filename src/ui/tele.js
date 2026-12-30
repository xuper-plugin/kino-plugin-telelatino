// Inicio del teléfono "La tele en vivo": marca, hero en un televisor, el partido (o la novela) de hoy, novelas por país y filas.
// Vista pura: los datos llegan ya leídos. Medidas del dibujo (412 dp de ancho): lo que no está en la escala de Kino se logra con
// `positioned` en porcentajes y con el `aspect` de cada imagen (una imagen sin `aspect` ni `h` sale 16:9 dentro de cualquier hueco).
import { FRAME, STAND, SHADE, CARD, CHIP, DOT, CLEAR, PLAY_ES, PLAY_EN } from "./teleArt.js";
import { MORE_POSTER, MORE_BACKDROP } from "../tv/moreArt.js";

export const t = (text, textEn, extra) => ({ type: "Text", text, textEn, ...extra });
export const same = (s, extra) => t(s, s, extra);
export const img = (url, aspect, extra) => ({ type: "Image", url, fit: "cover", aspect, alt: "", altEn: "", ...extra });
export const FILL = { top: 0, left: 0, right: 0, bottom: 0 };
const PAD = { start: 16, end: 16 };
const pct = (v) => `${Math.min(100, Math.round(v * 1e6) / 1e4)}%`;
/** El sitio x, y, w, h (en dp del dibujo) dentro de un Stack que dibuja W x H de él. */
export const place = (x, y, w, h, W, H) => ({ left: pct(x / W), top: pct(y / H), width: pct(w / W), height: pct(h / H) });
/** El dibujo es de un teléfono: en una tablet, o acostado, los bloques se quedan de ese ancho y en el centro. */
const PHONE = { alignSelf: "center", maxWidth: { medium: 480, expanded: 480 } };
const box = (key, children, margin) => ({ type: "Column", key, fill: true, padding: margin, crossAxisAlignment: "stretch", children }); // fill: sin él la columna mide lo que su hijo y PHONE no tiene dónde centrarlo
export const orange = (key, es, en, onTap) => ({ type: "Row", key, alignSelf: "center", background: "primary", radius: "full", padding: { x: 24, y: 12 }, onTap,
  children: [t(es, en, { style: "label", bold: true, maxLines: 1 })] });

export const brand = () => ({ type: "Row", key: "brand", gap: 0, crossAxisAlignment: "center", children: [
  same("Tele", { style: "h3", bold: true }), same("Latino", { style: "h3", bold: true, color: "primary" })] });

export const menuButton = { type: "IconButton", key: "teleMenuBtn", icon: "more_vert", labelText: "Menú", labelTextEn: "Menu", onPressed: { ui: [{ open: "teleMenu" }] } };

/** El menú de la cabecera con lo que puede funcionar, o null si no queda nada. */
export const teleMenu = ({ genres, account, adults }) => {
  const item = (label, labelEn, event) => ({ label, labelEn, onTap: { event } });
  const items = [...(genres ? [item("Géneros", "Genres", "toGenres")] : []),
    ...(account ? [item("Filtrar", "Filter", "toFilter"), ...(adults ? [item("+18", "+18", "toAdult")] : []), item("Ajustes", "Settings", "toSettings")] : [])];
  return items.length ? { type: "PopupMenuButton", key: "teleMenu", anchor: "teleMenuBtn", items } : null;
};

// El televisor, 388 x 277 del dibujo: marco de 388 x 262, pantalla de 378 x 252 a 5 del borde y la base de 120 x 10 debajo.
const TW = 388, TH = 277;
function screenPage(i, en, goTitle) {
  const key = "tv-" + i.id;
  return { type: "Stack", key, radius: "large", onTap: goTitle(i), children: [
    img(i.backdrop, "378:252", { radius: "large", alt: i.title, altEn: i.title }),
    img(SHADE, "378:252", { radius: "large", positioned: FILL }),
    { type: "Column", key: key + "-t", gap: 8, positioned: { left: pct(16 / 378), width: pct(230 / 378), bottom: pct(65 / 252) }, children: [
      ...(i.tag ? [{ type: "Row", key: key + "-tag", alignSelf: "start", background: "primary", radius: "small", padding: { x: 12, y: 4 }, children: [
        t(i.tag.es, i.tag.en, { style: "caption", bold: true, maxLines: 1 })] }] : []),
      same(i.title, { style: "h2", bold: true, maxLines: 2 })] },
    img(en ? PLAY_EN : PLAY_ES, en ? "92:35" : "74:35", { alt: "Ver", altEn: "Watch", positioned: place(16, 199, en ? 92 : 74, 35, 378, 252) }),
  ] };
}

function television(slides, en, goTitle) {
  const n = slides.length;
  return box("tele", [{ type: "Stack", key: "teleBox", ...PHONE, fill: true, children: [
    img(CLEAR, `${TW}:${TH}`),
    img(FRAME, "388:262", { positioned: place(0, 0, 388, 262, TW, TH) }),
    // el sitio del pager mide justo la página: sus puntos caen debajo y no se ven (el dibujo no los tiene)
    { type: "PageView", key: "telePages" + n, autoPlayMs: 7000, positioned: place(5, 5, 378, 252, TW, TH), children: slides.map((i) => screenPage(i, en, goTitle)) },
    img(STAND, "120:25", { positioned: place(134, 252, 120, 25, TW, TH) }),
  ] }], { start: 12, end: 12 });
}

// La tarjeta del partido o de la novela: 380 x 178 del dibujo, con 16 a cada lado.
const CW = 380, CH = 178;
const card = (key, onTap, children) => box(key, [{ type: "Stack", key: key + "-card", radius: "large", ...PHONE, fill: true, onTap, children: [
  img(CLEAR, `${CW}:${CH}`), ...children] }], { top: 16, ...PAD });
const at = (x, y, w) => ({ left: pct(x / CW), top: pct(y / CH), ...(w ? { width: pct(w / CW) } : {}) });

export const playLive = (m) => ({ go: { play: { ref: m.ref, kind: "live", id: m.id, title: m.title } } });

const DAYS = [["Domingo", "Sunday"], ["Lunes", "Monday"], ["Martes", "Tuesday"], ["Miércoles", "Wednesday"], ["Jueves", "Thursday"], ["Viernes", "Friday"], ["Sábado", "Saturday"]];
/** La hora local del teléfono de un `start` ISO: { day: [es, en] | null (hoy), time: [es, en] }, o null. Sin Intl: QuickJS no lo trae. */
export function when(start) {
  const d = new Date(start || NaN);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date(), midnight = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((midnight(d) - midnight(now)) / 86400000);
  const hm = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`, pm = d.getHours() >= 12;
  return { day: days === 0 ? null : days === 1 ? ["Mañana", "Tomorrow"] : DAYS[d.getDay()], time: [`${hm} ${pm ? "p. m." : "a. m."}`, `${hm} ${pm ? "PM" : "AM"}`] };
}
export const score = (m) => (m.score ? m.score.replace("-", " – ") : "vs");
export const versus = (m, mid = "vs") => (m.teamA && m.teamB ? `${m.teamA} ${mid} ${m.teamB}` : m.title);

// La tarjeta grande: el partido en juego (marcador o "vs") o, si no hay ninguno, el próximo (su hora, sin punto rojo).
function matchCard(m) {
  const on = m.state === "in", at_ = on ? null : when(m.start);
  const ball = { type: "Column", mainAxisAlignment: "center", crossAxisAlignment: "center", children: [same("⚽", { style: "h3" })] };
  const crest = (url, name, x) => img(String(url || "").startsWith("https://") ? url : CLEAR, "1:1",
    { fit: "contain", radius: "medium", alt: name || "", altEn: name || "", fallback: ball, positioned: place(x + 26, 40, 44, 44, CW, CH) });
  const name = (s, x) => same(s, { style: "h4", bold: true, textAlign: "center", maxLines: 1, positioned: at(x, 92, 120) });
  const league = m.league ? " · " + m.league : "";
  const center = (es, en, y, style, key) => t(es, en, { key, style, bold: true, textAlign: "center", maxLines: 1, positioned: at(115, y, 150) });
  const middle = on ? [center(score(m), score(m), 52, "h1", "match-mid")]
    : !at_ ? [center("vs", "vs", 52, "h1", "match-mid")]
    : [...(at_.day ? [center(at_.day[0], at_.day[1], 38, "p", "match-day")] : []), center(at_.time[0], at_.time[1], 56, "h2", "match-mid")];
  const go = ["match-go", ...(on ? ["Ver el partido", "Watch the match"] : ["Ver el canal", "Watch the channel"]), playLive(m)];
  return card("match", playLive(m), [
    img(CARD, `${CW}:${CH}`, { radius: "large", positioned: FILL }),
    ...(on ? [img(DOT, "1:1", { positioned: place(18, 18, 9, 9, CW, CH) })] : []),
    t((on ? "EN VIVO" : "PRÓXIMO PARTIDO") + league, (on ? "LIVE" : "NEXT MATCH") + league,
      { key: "match-head", style: "p", bold: true, maxLines: 1, positioned: at(on ? 33 : 18, 13, on ? 329 : 344) }),
    ...(m.teamA && m.teamB
      ? [crest(m.crestA, m.teamA, 12), crest(m.crestB, m.teamB, 272), name(m.teamA, 0), name(m.teamB, 260), ...middle]
      : [same(m.title, { style: "h3", bold: true, textAlign: "center", maxLines: 2, positioned: at(18, 56, 344) })]),
    { type: "Column", key: "match-b", crossAxisAlignment: "center", positioned: { left: 0, right: 0, top: pct(120 / CH) }, children: [orange(...go)] },
  ]);
}

function novelaCard(n, goTitle) {
  return card("novela", goTitle(n), [
    img(n.backdrop, `${CW}:${CH}`, { radius: "large", alt: n.title, altEn: n.title, positioned: FILL }),
    img(SHADE, `${CW}:${CH}`, { radius: "large", positioned: FILL }),
    { type: "Column", key: "novela-t", gap: 8, positioned: { left: pct(18 / CW), width: pct(260 / CW), bottom: pct(14 / CH) }, children: [
      t("LA NOVELA DE HOY", "TODAY'S SOAP", { style: "caption", bold: true, color: "primary", maxLines: 1 }),
      same(n.title, { style: "h2", bold: true, maxLines: 2 }),
      { ...orange("novela-go", "Ver", "Watch", goTitle(n)), alignSelf: "start" }] },
  ]);
}

// Los demás partidos: 176 x 64 (la altura de la escala da el ancho exacto con su `aspect`). Arriba el
// marcador (en juego) o la hora (por jugar); debajo los equipos, que juntos en una línea con el marcador se cortaban.
function smallMatch(m, i) {
  const key = `m-${m.id}-${i}`, at_ = m.state === "pre" ? when(m.start) : null; // un canal puede dar dos partidos
  const top = at_ ? [0, 1].map((l) => (at_.day ? at_.day[l] + " " : "") + at_.time[l])
    : m.state === "in" ? ["EN VIVO", "LIVE"].map((s) => (m.score ? s + " · " + score(m) : s)) : [versus(m), versus(m)];
  const under = at_ || m.state === "in" ? versus(m) : m.league;
  return { type: "Stack", key, radius: "large", onTap: playLive(m), children: [
    img(CHIP, "176:64", { h: 64, radius: "large" }),
    { type: "Column", key: key + "-t", positioned: { left: 12, right: 12, top: 12 }, children: [
      t(top[0], top[1], { style: "label", bold: true, maxLines: 1 }),
      ...(under ? [same(under, { style: "caption", maxLines: 1, opacity: 0.75 })] : [])] }] };
}

const across = (key, gap, children, extra) => ({ type: "SingleChildScrollView", key, direction: "horizontal", gap, padding: PAD, children, ...extra });
const heading = (key, es, en) => t(es, en, { key, style: "h3", bold: true, maxLines: 1, padding: { top: 24, bottom: 8, ...PAD } });

// 236x134 (w 240 menos 4 de padding) y 108x162 (w 120 menos 12): Kino no admite 236 ni 108 como tamaño.
// con el nombre debajo va sin radio: la esquina redonda le corta la primera letra
const box2 = (key, wide, titled, onTap, picture, name) => ({ type: "Column", key, gap: 4, ...(titled ? {} : { radius: wide ? "large" : "medium" }), w: wide ? 240 : 120, padding: { end: wide ? 4 : 12 }, onTap, children: [
  picture, ...(titled ? [name] : [])] });
const tile = (key, c, wide, goTitle, titled) => { // sin póster va con su nombre
  const named = titled || !c.poster;
  return box2(key, wide, named, goTitle(c), img((wide && c.backdrop) || c.poster || CLEAR, wide ? "236:134" : "2:3", { radius: wide ? "large" : "medium", alt: c.title, altEn: c.title }),
    same(c.title, { style: "label", bold: true, maxLines: 1 }));
};
/** «Ver más»: la lista entera de una fila del catálogo. */
export const browseRow = (r) => ({ go: { browse: { ref: r.ref, title: r.title, titleEn: r.titleEn || r.title } } });
export const moreArt = (wide) => (wide ? MORE_BACKDROP : MORE_POSTER);
const rail = (key, items, wide, goTitle, titled, row) => across(key, wide ? 8 : 0, [
  ...items.map((c) => tile(`${key}-${c.id}`, c, wide, goTitle, titled)),
  ...(row?.ref ? [box2(key + "-more", wide, true, browseRow(row), img(moreArt(wide), wide ? "236:134" : "2:3", { radius: wide ? "large" : "medium" }),
    t("Ver más", "See more", { style: "label", bold: true, maxLines: 1 }))] : [])], { padding: { start: 16, end: 4 } });

// CHIP está siempre, también bajo el color de la elegida: Kino rehace un Stack que gana o pierde su último hijo `positioned`, y en la TV se perdería el foco.
export const countryPill = (p, selected) => ({ type: "Stack", key: "country-" + p.id, radius: "full",
  onTap: { event: "country", arg: p.id }, children: [
    img(CHIP, "176:64", { h: 48, positioned: FILL }),
    { type: "Row", key: "country-" + p.id + "-b", radius: "full", ...(selected ? { background: "primary" } : {}), children: [
      t(p.title, p.titleEn, { style: "p", bold: true, maxLines: 1, padding: { top: 8, bottom: 8, ...PAD } })] }] });

function countries(paises, chosen, goTitle) {
  const p = paises.find((x) => x.id === chosen) || paises[0];
  return p ? [heading("phead", "Novelas y series", "Soaps and series"),
    across("countries", 8, paises.map((x) => countryPill(x, x === p)), { padding: { bottom: 12, ...PAD } }),
    rail("crow-" + p.id, p.items, true, goTitle, true)] : [];
}

/** La invitación a la pantalla de inicio en una sola fila. */
export const pinRow = (logo) => ({ type: "Row", key: "home-pin", background: "surface", radius: "large", margin: { top: 16, start: 16, end: 16 }, padding: { top: 8, bottom: 8, start: 12, end: 4 },
  gap: 8, crossAxisAlignment: "center", children: [
    { type: "Image", key: "home-pin-av", url: logo, aspect: "1:1", fit: "contain", w: 32, h: 32, radius: "medium", alt: "", altEn: "" },
    t("Ponla en tu pantalla de inicio", "Put it on your home screen", { key: "home-pin-h", style: "p", bold: true, flex: 1, maxLines: 2 }),
    { type: "TextButton", key: "home-pin-yes", labelText: "Agregar", labelTextEn: "Add", onPressed: { event: "pinYes" } },
    { type: "IconButton", key: "home-pin-no", icon: "close", labelText: "Ahora no", labelTextEn: "Not now", onPressed: { event: "pinNo" } }] });

export const NODE_BUDGET = 560; // Kino corta en 600 sin avisar
export const countNodes = (n) => (Array.isArray(n) ? n.reduce((a, x) => a + countNodes(x), 0)
  : n && typeof n === "object" ? (n.type ? 1 : 0) + Object.values(n).reduce((a, x) => a + countNodes(x), 0) : 0);

/** El árbol de la página. `data` = readTele(), `matches` los ítems en vivo, `header` los nodos de arriba (vacío sin immersive). */
export function telePage({ data, matches, country, en, header, pin, bottom, menu, goTitle }) {
  // solo lo que dice si ya empezó: nunca "EN VIVO" de un partido sin `state`
  const [first, ...rest] = [...matches.filter((m) => m.state === "in"), ...matches.filter((m) => m.state === "pre")];
  const others = rest.slice(0, 10);
  const head = [
    ...header,
    ...(data.hero.length ? [television(data.hero, en, goTitle)] : []),
    ...(first ? [matchCard(first), ...(others.length ? [across("matches", 8, others.map(smallMatch), { padding: { top: 12, ...PAD } })] : [])]
      : data.novela ? [novelaCard(data.novela, goTitle)] : []),
    ...(pin ? [pinRow(pin)] : []),
    ...countries(data.paises, country, goTitle),
    ...(menu ? [menu] : []),
  ];
  const rows = data.rows.map((r) => [heading("rhead-" + r.id, r.title, r.titleEn), rail("rrow-" + r.id, r.items, r.wide, goTitle, false, r)]);
  let used = countNodes(head) + rows.reduce((n, r) => n + countNodes(r), 0) + 4; // 4: Scaffold, barra, lista y el espacio del final
  while (used > NODE_BUDGET && rows.length) used -= countNodes(rows.pop());
  // una lista: Kino solo dibuja lo que se ve y baja 4 imágenes a la vez, así la tele no espera detrás de todos los afiches
  return { type: "ListView", key: "teleScroll", items: [...head, ...rows.flat(), { type: "SizedBox", key: "teleEnd", h: bottom }] };
}

const retryPill = () => box("teleRetry", [orange("retry", "Reintentar", "Retry", "retry")]);
const titled = (title, extra) => (title ? [t(...title, { key: "teleTitle", style: "h3", bold: true, textAlign: "center", ...extra })] : []);
/** El aviso sobre una copia guardada: el mismo título, frase y Reintentar de la página de fallo. */
export const teleNotice = ({ title, sorry, retry = true }) => box("teleNotice", [
  ...titled(title, { padding: { top: 8, ...PAD } }),
  t(...sorry, { key: "teleSorry", style: "p", textAlign: "center", padding: { top: 8, bottom: 8, ...PAD } }),
  ...(retry ? [retryPill()] : [])], { bottom: 12 });

/** El cuerpo mientras no hay nada que mostrar: bloques grises donde irán el televisor, el partido y las filas, o una frase y Reintentar. */
export function teleWait({ header, title, sorry, retry = true }) {
  const block = (key, h, w) => ({ type: "Skeleton", key, shape: "block", h, ...(w ? { w } : {}) });
  const row = (k) => ({ type: "Row", key: "teleSkRow" + k, gap: 12, padding: PAD, children: [0, 1, 2].map((i) => block(`teleSk${k}-${i}`, 160, 96)) });
  const items = sorry
    ? [...titled(title, { padding: { top: 48, ...PAD } }),
      t(...sorry, { key: "teleSorry", style: "p", textAlign: "center", padding: { top: title ? 12 : 48, bottom: 16, ...PAD } }), ...(retry ? [retryPill()] : [])]
    : [box("teleSkSet", [block("teleSkTv", 240)], { start: 12, end: 12 }), box("teleSkCard", [block("teleSkMatch", 160)], { top: 16, ...PAD }),
      box("teleSkHead1", [block("teleSkTitle1", 24, 160)], { top: 24, bottom: 8, ...PAD }), row(1),
      box("teleSkHead2", [block("teleSkTitle2", 24, 160)], { top: 24, bottom: 8, ...PAD }), row(2)];
  return { type: "ListView", key: "teleScroll", items: [...header, ...items] };
}
