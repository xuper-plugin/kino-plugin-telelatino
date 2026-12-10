// Panel del reproductor (apiVersion 9): serie -> capítulos (elemento nativo `episodes`); película -> relacionados.
import { related, detailInfo } from "./catalog.js";
import { withAuth } from "./auth.js";
import { call } from "./portal.js";
import { decodeRef, itemRef } from "./refs.js";
import { matchByChannelCode, timeline, lineUps } from "./football.js";

const keyOf = (i) => `t-${i.id}-${i.kind === "series" ? 0 : 1}`; // key del botón: t-<contentId>-<type>
const KEY_RE = /^t-([A-Za-z0-9._~]+)-([01])$/;

export async function panel(context = {}) {
  const d = decodeRef(context.ref);
  const title = context.title || "TeleLatino";
  try { console.log("DBGpanel kind=" + context.kind + " ref=" + JSON.stringify(context.ref) + " code=" + d.channelCode); } catch (_) {}
  if (context.kind === "live") return livePanel(d.channelCode, title, context.tab);
  if (d.kind === "episode" && d.seriesContentId) {
    return { title, titleEn: title, elements: [{ type: "episodes", ref: itemRef(d.seriesContentId, "0") }] };
  }
  if (d.kind === "item" && d.contentId && (d.type === "1" || context.kind === "movie")) {
    const items = (await related(d.contentId, "1")).filter((i) => KEY_RE.test(keyOf(i)));
    const head = { type: "section", title: "También te puede gustar", titleEn: "You might also like" };
    if (!items.length) {
      return { title, titleEn: title, elements: [head, { type: "status", text: "No hay relacionados", textEn: "Nothing related" }] };
    }
    const cards = items.map((i) => ({
      type: "card", children: [
        ...(String(i.poster).startsWith("https://") ? [{ type: "image", url: i.poster, aspect: "2:3", alt: i.title }] : []),
        { type: "button", key: keyOf(i), label: String(i.title).slice(0, 60) },
      ],
    }));
    return { title, titleEn: title, elements: [head, ...cards] };
  }
  return { title, titleEn: title, elements: [{ type: "status", text: "DBG2 kind=" + context.kind + " ref=" + String(context.ref).slice(0, 40) }] };
}

// El kit solo admite go.titleByIds/screen/url desde un panel (no go.title): resolvemos el IMDb del título y lo abrimos por id.
export async function panelAction(event) {
  const m = KEY_RE.exec(String((event && event.key) || ""));
  if (!m) return null;
  const [, contentId, type] = m;
  try {
    const ans = await withAuth((sess) => call(sess, "v4/getItemData", { contentId, language: "en", sortType: "", type }), {});
    const info = detailInfo(ans?.data?.assetData);
    if (info.ids?.imdb) {
      return { go: { titleByIds: { kind: type === "0" ? "series" : "movie", imdb: info.ids.imdb, ...(info.title ? { title: info.title } : {}) } } };
    }
  } catch (_) {}
  return { message: "No se pudo abrir este título" };
}

// ---- Fútbol en vivo (kind:"live"): marcador + pestañas Resumen / Cronología / Alineaciones ----
const TABS = [
  { id: "resumen", label: "Resumen", labelEn: "Summary" },
  { id: "crono", label: "Cronología", labelEn: "Timeline" },
  { id: "form", label: "Alineaciones", labelEn: "Line-ups" },
];
const ICON = { goal: "⚽", yellow: "🟨", red: "🟥", sub: "🔁", other: "•" };
const STATE = { in: ["🔴 En vivo", "🔴 Live"], pre: ["Por comenzar", "Upcoming"], post: ["Finalizado", "Full time"] };
const logoEl = (u, alt) => (String(u).startsWith("https://") ? [{ type: "image", url: u, aspect: "1:1", alt }] : []);
const tname = (t) => t.name || t.alias || "?";

function header(m) {
  const [es, en] = STATE[m.state] || ["", ""];
  const score = (m.score || "vs").replace(/\s*-\s*/, "  -  ");
  const sc = `${tname(m.teamA)}   ${score}   ${tname(m.teamB)}`;
  const la = logoEl(m.teamA.logo, m.teamA.name), lb = logoEl(m.teamB.logo, m.teamB.name);
  return [
    { type: "section", title: m.league || "Fútbol", titleEn: m.league || "Football", text: es, textEn: en },
    ...(la.length && lb.length
      ? [{ type: "row", stackOnNarrow: false, align: "center", children: [
        { type: "col", children: la }, { type: "col", weight: 3, children: [{ type: "status", text: sc }] }, { type: "col", children: lb }] }]
      : [{ type: "status", text: sc }]),
  ];
}

const evLine = (m, e) => `${ICON[e.kind]} ${e.time} ${e.text} (${e.team === "a" ? m.teamA.alias || m.teamA.name : m.teamB.alias || m.teamB.name})`;
const lines = (a) => ({ type: "text", text: a.join("\n") });

function lineupEls(m, lu) {
  const out = [];
  for (const k of ["a", "b"]) {
    const t = lu[k];
    const list = [...(t.goalkeeper ? [t.goalkeeper] : []), ...t.players.filter((p) => !(t.goalkeeper && p.name === t.goalkeeper.name))];
    if (!list.length) continue;
    const title = tname(k === "a" ? m.teamA : m.teamB) + (t.squad ? "  " + t.squad : "");
    out.push({ type: "section", title, titleEn: title }, lines(list.map((p) => `${(p.number || "").padStart(2)}  ${p.name}`)));
  }
  return out;
}

async function livePanel(channelCode, title, tabWanted) {
  const base = { title, titleEn: title };
  let m = null;
  try { m = channelCode ? await matchByChannelCode(channelCode) : null; } catch (e) { try { console.log("DBGlive error " + e); } catch (_) {} }
  if (!m) return { ...base, elements: [{ type: "status", text: "DBG live code=" + (channelCode || "?") }] };
  const tab = TABS.some((t) => t.id === tabWanted) ? tabWanted : "resumen";
  let body = [];
  try {
    if (tab === "form") body = lineupEls(m, await lineUps(m.gameId));
    else {
      const tl = await timeline(m.gameId);
      const evs = tab === "crono" ? tl : tl.filter((e) => e.kind === "goal");
      if (evs.length) body = [{ type: "section", title: tab === "crono" ? "Cronología" : "Goles", titleEn: tab === "crono" ? "Timeline" : "Goals" }, lines(evs.map((e) => evLine(m, e)))];
    }
  } catch (_) {}
  if (!body.length) body = [{ type: "status", text: "Sin datos por ahora", textEn: "No data yet" }];
  return { ...base, tabs: TABS, tab, ...(m.state === "in" ? { refreshMs: 15000 } : {}), elements: [...header(m), ...body] };
}
