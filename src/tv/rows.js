// The TV's rows (adapted from MegaVideo's src/ui/rows.js): a row with focus is a heading + sideways scroll of `titleCard`s each
// carrying its `focusData` (Kino ignores focusData on a titleRail's items); without focusDetails, Kino's own titleRail.
import { adultsSupported } from "../adultGate.js";
import { numberArt } from "./brand.js";
import { snap } from "./shell.js";
import { MORE_POSTER, MORE_BACKDROP } from "./moreArt.js";

const twin = (es, en, k = "text") => ({ [k]: es, [k + "En"]: en });
const slug = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, "_");
const heading = (key, es, en) => ({ type: "Text", key, style: "h5", bold: true, ...twin(es, en) });
const titleGo = (c) => ({ ref: c.ref, kind: c.kind, id: c.id, title: c.title });
export const watchAction = (c) => ({ go: { play: titleGo(c) } });

// the +18 tile's pink (a solid 1x1 PNG: a box background only takes colour roles)
const PINK_BG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGN441D1HwAGaAKmGwpRGAAAAABJRU5ErkJggg==";

/** A row's title as Kino's card item: its `bd` (TMDB path) becomes the card's backdrop, so a landscape card shows the wide art
 * instead of cropping the poster. */
const cardOf = ({ bd, lg, ...it }) => (it.backdrop || !bd ? it : { ...it, backdrop: bd.startsWith("/") ? "https://image.tmdb.org/t/p/w780" + bd : bd });

/** What Kino shows when [card] has the focus (backdrop from `backdrops[id]` when the card has none of its own). */
export const TMDB_LG = "https://image.tmdb.org/t/p/w500";
export function focusDataOf(card, backdrops = {}, withLogo = false) {
  const sub = [card.kind === "series" ? "Serie" : card.kind === "movie" ? "Película" : "", card.year].filter(Boolean).join(" · ");
  const subEn = [card.kind === "series" ? "Series" : card.kind === "movie" ? "Movie" : "", card.year].filter(Boolean).join(" · ");
  const backdrop = card.backdrop || (card.bd ? (card.bd.startsWith("/") ? "https://image.tmdb.org/t/p/w780" + card.bd : card.bd) : "") || backdrops[card.id];
  return { ...(backdrop ? { backdrop } : {}), title: card.title, titleEn: card.title, subtitle: sub, subtitleEn: subEn,
    ref: card.ref, kind: card.kind, id: card.id, ...(withLogo && typeof card.lg === "string" && card.lg.startsWith("/") ? { logo: TMDB_LG + card.lg } : {}) };
}

/** «Ver todo» como última tarjeta de la fila: un titleCard de Kino (mismo tamaño, forma y foco que las demás, póster o apaisada
 * según el estilo que eligió la persona) con arte propio y onTap propio; se llega siguiendo a la derecha, sin subir a la cabecera. */
const moreCard = (key, onTap, size = "medium") => ({ type: "titleCard", key: key + "-more", size, onTap,
  item: { id: key + "-more", ref: key + "-more", title: "Ver todo", kind: "movie", poster: MORE_POSTER, backdrop: MORE_BACKDROP } });

/** A row `{ id, title, titleEn, ref, items }`: Kino's titleRail, or with `focus(card)` heading + titleCards + a last "Ver todo" card. */
export function railNode(row, { wide = false, focus } = {}) {
  const key = "rail-" + slug(row.id);
  const titleEn = row.titleEn || row.title;
  if (!focus) return { type: "titleRail", key, title: row.title, titleEn, ...(row.ref ? { ref: row.ref } : {}), items: row.items, size: wide ? "large" : "medium" };
  return { type: "Column", key, gap: 8, children: [
    { type: "Text", key: key + "-title", style: "h5", bold: true, ...twin(row.title, titleEn) },
    { type: "SingleChildScrollView", key: key + "-row", direction: "horizontal", gap: 12, children: [...row.items.map((it) => ({
      type: "titleCard", key: `${key}-${it.id}`, item: cardOf(it), size: wide ? "large" : "medium", focusData: focus(it) })),
      ...(row.ref ? [moreCard(key, { go: { browse: { ref: row.ref, title: row.title, titleEn } } }, wide ? "large" : "medium")] : [])] },
  ] };
}

/** The Top 10: an outlined number picture over the left edge of each poster, in a sideways scroll. */
export function top10Node(items, { h = 160, focus } = {}) {
  const numH = snap(h * 0.75);
  const posterW = Math.round((h * 2) / 3);
  const cell = (c, i) => {
    const art = numberArt(i + 1);
    const numW = art ? Math.round((numH * art.aspect.split(":")[0]) / art.aspect.split(":")[1]) : numH;
    const lap = Math.round(numW * 0.45);
    const num = art ? { type: "Image", key: "topN-" + c.id, url: art.url, aspect: art.aspect, fit: "contain", h: numH, w: snap(numW), alt: String(i + 1), altEn: String(i + 1), positioned: { left: 0, bottom: 0 } }
      : { type: "Text", key: "topN-" + c.id, style: "hero", bold: true, color: "muted", text: String(i + 1), textEn: String(i + 1), positioned: { left: 0, bottom: 0 } };
    const poster = c.poster || c.backdrop
      ? [{ type: "Image", key: "topPoster-" + c.id, url: c.poster || c.backdrop, aspect: "2:3", fit: "cover", h, w: snap(posterW), radius: "medium", alt: c.title, altEn: c.title, positioned: { left: numW - lap, top: 0 } }] : [];
    return { type: "Stack", key: "top-" + c.id, w: snap(numW - lap + posterW), h, onTap: { go: { title: titleGo(c) } }, ...(focus ? { focusData: focus(c) } : {}), children: [...poster, num] };
  };
  return { type: "Column", key: "top10", gap: 8, children: [
    heading("top10Title", "Top 10 en TeleLatino", "Top 10 on TeleLatino"),
    { type: "SingleChildScrollView", key: "top10Row", direction: "horizontal", gap: 16, children: items.map(cell) },
  ] };
}

/** "¿Qué te provoca?": one sideways row of 160x80 tiles, one per genre row (event openGenre) and +18 at the end (toAdult). */
export function moodsNode(genres) {
  const ROLES = ["primaryContainer", "surfaceVariant"];
  const label = (id, es, en) => ({ type: "Text", key: "moodLabel-" + id, style: "h5", bold: true, textAlign: "center", maxLines: 2, ...twin(es, en) });
  const tile = (r, i) => ({ type: "Column", key: "mood-" + slug(r.id), w: 160, h: 80, radius: "medium", background: ROLES[i % 2], align: "center", justify: "center",
    onTap: { event: "openGenre", arg: r.id }, children: [label(slug(r.id), r.title, r.titleEn || r.title)] });
  const adult = { type: "Stack", key: "mood-adult", w: 160, h: 80, radius: "medium", onTap: "toAdult", children: [
    { type: "Image", key: "mood-adult-bg", url: PINK_BG, fit: "cover", alt: "", altEn: "", positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
    { ...label("adult", "Adultos +18", "Adults +18"), positioned: { left: 8, right: 8, top: 24 } }] };
  return { type: "Column", key: "moods", gap: 8, children: [
    heading("moodsTitle", "¿Qué te provoca?", "What are you in the mood for?"),
    { type: "SingleChildScrollView", key: "moodsRow", direction: "horizontal", gap: 8, children: [...genres.map(tile), ...(adultsSupported() ? [adult] : [])] },
  ] };
}
