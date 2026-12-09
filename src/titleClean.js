// Temporadas como en el plugin de Xuper (mismo portal): cada temporada es un título propio ("Lupin T2"),
// así que los listados muestran UNA entrada por serie y las demás temporadas son los chips del detalle.
// Portado de kino-plugin-xuper/src/titleClean.js (displaySeriesTitle, seasonFromName, collapseSeasons).
const B = "(?<![\\p{L}\\p{N}_])";
const E = "(?![\\p{L}\\p{N}_])";

/** La etiqueta de temporada del portal ("T2", "Temp. 2", "Temporada 2", "S2"), con el número capturado. */
export const SEASON_SOURCE = `(?:${B}T\\s?([0-9]{1,2})${E}|${B}Temp\\.?\\s?([0-9]{1,2})${E}|${B}Temporada\\s?([0-9]{1,2})${E}|${B}S([0-9]{1,2})${E})`;

// Etiquetas de doblaje / calidad que el portal agrega ("español", "audio latino", "subtitulado", "HD", "1080p").
const LANGUAGE = new RegExp(
  `${B}(?:audio\\s+)?(?:espa[ñn]ol(?:\\s+latino)?|castellano|latino|latam|subtitulad[oa]|doblad[oa]|dual|sub(?:\\s+esp)?|hd|4k|\\d{3,4}p)${E}`,
  "giu",
);
const SEASON = new RegExp(SEASON_SOURCE, "giu");
const BRACKETS = /[([{][^)\]}]*[)\]}]/g;

/** El nombre con el que TMDB conoce la serie: `"Dragón Ball Kai español T2"` -> `"Dragón Ball Kai"`; "" si no queda nada. */
export function cleanSeriesTitle(title) {
  if (typeof title !== "string") return "";
  const t = title
    .replace(BRACKETS, " ")
    .replace(SEASON, " ")
    .replace(LANGUAGE, " ")
    .replace(/[\s_.:;,|/\\-]+/g, " ")
    .trim();
  return t.length >= 2 ? t : "";
}

const ENDS_IN_DIGIT = /[0-9]\s*$/;
let tails = null;
function tailRegexes() {
  if (tails === null) {
    const tags = `(?:${B}audio\\s+(?:latino|espa[ñn]ol|castellano)|${B}espa[ñn]ol(?:\\s+latino)?|${B}castellano|${B}subtitulad[oa]|${B}doblad[oa]|${B}hd|${B}4k|${B}\\d{3,4}p)${E}`;
    tails = {
      tags: new RegExp(`(?:[\\s_.:;,|/\\\\-]*${tags})+[\\s_.:;,|/\\\\-]*$`, "iu"),
      season: new RegExp(`(?:[\\s_.:;,|/\\\\-]*)${SEASON_SOURCE}\\s*$`, "iu"),
    };
  }
  return tails;
}

/** `"Lupin T2"` -> `"Lupin"`; un título que no TERMINA en etiqueta de temporada queda igual. */
export function displaySeriesTitle(title) {
  if (typeof title !== "string") return "";
  if (!ENDS_IN_DIGIT.test(title)) return title;
  const { tags, season } = tailRegexes();
  const m = season.exec(title);
  if (!m) return title;
  const rest = title.slice(0, m.index).replace(tags, "").replace(/[\s_.:;,|/\\-]+$/g, "").trim();
  return rest.length >= 2 ? rest : title;
}

/** El número de temporada de la etiqueta ("Lupin T2" -> 2); 1 si no tiene. */
export function seasonFromName(name) {
  const m = new RegExp(SEASON_SOURCE, "iu").exec(typeof name === "string" ? name : "");
  if (!m) return 1;
  const digits = m.slice(1).find((g) => g !== undefined && g.trim() !== "");
  return digits === undefined ? 1 : Number(digits);
}

const seriesKey = (name) => String(name).toLowerCase().normalize("NFD").replace(/\p{Mn}+/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Una serie con más temporadas distintas que esto queda listada entera, para poder encontrar cada una. */
export const COLLAPSE_SEASON_LIMIT = 8;

/**
 * Una entrada por serie: de las series con etiqueta de temporada (y como mucho COLLAPSE_SEASON_LIMIT temporadas
 * distintas aquí) queda solo la temporada MÁS BAJA; las otras están en los chips del detalle. Películas y series
 * sin etiqueta nunca se agrupan. `read(item)` -> `{ title, series }`.
 */
export function collapseSeasons(items, read) {
  const groups = new Map();
  items.forEach((it, i) => {
    const { title, series } = read(it);
    if (!series) return;
    const shown = displaySeriesTitle(title);
    if (shown === title) return;
    const key = seriesKey(shown);
    const season = seasonFromName(title);
    let g = groups.get(key);
    if (g === undefined) { g = { index: i, season, seasons: new Set() }; groups.set(key, g); }
    g.seasons.add(season);
    if (season < g.season) { g.season = season; g.index = i; }
  });
  if (groups.size === 0) return items;
  return items.filter((it, i) => {
    const { title, series } = read(it);
    if (!series) return true;
    const shown = displaySeriesTitle(title);
    if (shown === title) return true;
    const g = groups.get(seriesKey(shown));
    if (g.seasons.size > COLLAPSE_SEASON_LIMIT) return true;
    return g.index === i;
  });
}

/** El nombre de archivo del portal "<serie>_<serie>-N" (o "<serie>_N") no es un título: true si es eso. */
export function isGenericEpisodeName(name) {
  const t = String(name || "").trim();
  const cut = t.lastIndexOf("_");
  if (cut < 0) return false;
  const rest = t.slice(cut + 1).trim();
  return /^\d+$/.test(rest) || rest.replace(/[\s_-]*\d+$/, "").trim() === t.slice(0, cut).trim();
}
