// Catálogo de TeleLatino: búsqueda, categorías, browse y home.
import { call } from "./portal.js";
import { withAuth } from "./auth.js";

const PAGE_SIZE = 25;

// Item = { id, ref, title, kind, poster, year, overview } (misma forma que vod.js)
export function mapResource(r) {
  const x = r || {};
  const id = x.contentId || x.id;
  const sf = x.seriesFlag;
  const isSeries =
    (sf !== undefined && sf !== null && sf !== 0 && sf !== "0" && sf !== false && sf !== "false" && sf !== "") ||
    String(x.type) === "0";
  const kind = isSeries ? "series" : "movie";
  return {
    id,
    ref: { type: kind, contentId: id },
    title: x.name || x.title || "",
    kind,
    poster: x.imgUrl || x.posterUrl || x.cover || x.verticalImg || "",
    year: x.year || x.releaseYear || "",
    overview: x.description || x.intro || "",
  };
}

function extractList(ans) {
  const rr = ans?.data?.resourceResult;
  const list = rr?.list || rr?.resourceList;
  return Array.isArray(list) ? list.map(mapResource).filter((i) => i.id) : [];
}

async function searchPage(value, page, fetchImpl) {
  const ans = await withAuth(
    (sess) =>
      call(
        sess,
        "searchResourceOrPerson",
        { value, type: "4", pageNum: page, pageSize: PAGE_SIZE },
        { fetchImpl },
      ),
    { fetchImpl },
  );
  return extractList(ans);
}

export async function search(query, { fetchImpl } = {}) {
  return searchPage(query, 1, fetchImpl);
}

export async function categories({ fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "v3/filterGenre", { language: "en" }, { fetchImpl }),
    { fetchImpl },
  );
  const tags = ans?.data?.tags;
  return Array.isArray(tags) ? tags.map((t) => ({ id: t, title: t })) : [];
}

export async function browse(ref, cursor, { fetchImpl } = {}) {
  const genre = typeof ref === "string" ? ref : ref?.id || ref?.genre;
  const page = cursor?.page || 1;
  // best-effort: buscar por nombre del género; reemplazar por el endpoint de filtro real cuando se verifique
  const items = await searchPage(genre, page, fetchImpl);
  return { items, nextCursor: items.length === PAGE_SIZE ? { page: page + 1 } : null };
}

export async function home({ fetchImpl } = {}) {
  const cats = (await categories({ fetchImpl })).slice(0, 6);
  const rows = [];
  for (const cat of cats) {
    try {
      const ref = { type: "category", id: cat.id, genre: cat.title };
      const { items } = await browse(ref, null, { fetchImpl });
      if (items.length) rows.push({ title: cat.title, ref, genre: cat.title, items: items.slice(0, 20) });
    } catch (_) {
      continue; // una fila que falla no tumba el home
    }
  }
  return rows;
}
