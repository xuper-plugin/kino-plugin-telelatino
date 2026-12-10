// Sección "Adulto +18": categorías (columna 3730) y títulos de cada una, detrás del control parental (ver screen.js).
import { call } from "./portal.js";
import { withAuth } from "./auth.js";
import { https } from "./catalog.js";
import { slimItems } from "./filters.js";

export const ADULT_COLUMN = 3730;

/** columnList del portal -> [{id, name, poster}] (póster vertical "icon" si existe). */
export function parseAdultCategories(data) {
  const list = Array.isArray(data?.columnList) ? data.columnList : [];
  return list.filter((c) => c && c.id != null).map((c) => {
    const pl = Array.isArray(c.posterList) ? c.posterList.filter((p) => p && p.fileUrl) : [];
    const p = pl.find((x) => x.fileType === "icon") || pl[0];
    return { id: String(c.id), name: String(c.name || ""), poster: p ? https(p.fileUrl) : "" };
  });
}

/** assetList -> ítems livianos (mismo formato que los filtros). */
export const slimAdultItems = slimItems;

export async function adultCategories({ fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "getRecommendColumnContents", { columnId: ADULT_COLUMN, isAv1: "0", pageNum: 1, pageSize: 100 }, { fetchImpl }),
    { fetchImpl },
  );
  return parseAdultCategories(ans?.data);
}

/** data de blSearchByName (searchItemList[].itemList[]) -> ítems livianos. */
export function parseAdultSearch(data) {
  const groups = Array.isArray(data?.searchItemList) ? data.searchItemList : [];
  return slimAdultItems(groups.flatMap((g) => (Array.isArray(g?.itemList) ? g.itemList : [])));
}

// Solo dentro de la sección +18: blSearchByName no filtra adulto, nunca llamarlo desde el search() general.
export async function adultSearch(value, { fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "blSearchByName", { value: String(value), type: "1", pageNum: 1, pageSize: 30 }, { fetchImpl }),
    { fetchImpl },
  );
  const items = parseAdultSearch(ans?.data);
  return { items, total: Number(ans?.data?.totalSize) || items.length };
}

export async function adultTitles(columnId, { fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "v3/getShelveData", { columnId: Number(columnId), columnType: "2", encryptVersion: 0, pageNum: 1, pageSize: 30 }, { fetchImpl }),
    { fetchImpl },
  );
  const d = ans?.data || {};
  const items = slimAdultItems(d.assetList);
  return { items, total: Number(d.totalSize) || items.length };
}
