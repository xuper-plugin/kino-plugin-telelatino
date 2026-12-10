// Panel del reproductor (apiVersion 9): serie -> capítulos (elemento nativo `episodes`); película -> relacionados.
import { related, detailInfo } from "./catalog.js";
import { withAuth } from "./auth.js";
import { call } from "./portal.js";
import { decodeRef, itemRef } from "./refs.js";

const keyOf = (i) => `t-${i.id}-${i.kind === "series" ? 0 : 1}`; // key del botón: t-<contentId>-<type>
const KEY_RE = /^t-([A-Za-z0-9._~]+)-([01])$/;

export async function panel(context = {}) {
  const d = decodeRef(context.ref);
  const title = context.title || "TeleLatino";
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
  return { title, titleEn: title, elements: [] };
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
