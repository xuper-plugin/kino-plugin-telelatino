import { utf8Encode } from "./crypto.js";

// Kino rechaza un estado de más de 64 KB y la página nueva se pierde ("Cargar más" no pintaba nada): una lista larga guarda
// solo lo que pinta su grilla y, si aun así no cabe, suelta sus primeros títulos de a una fila (6 en TV, 2 filas de 3 en teléfono).
export const STATE_BUDGET = 60000;
const gridItem = (i) => (i.kind === "live" ? i : { id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster || i.backdrop, ...(i.year ? { year: i.year } : {}) });

export function fitList(state, key, items, row = 6) {
  let list = items.map(gridItem);
  while (list.length > row && utf8Encode(JSON.stringify({ ...state, [key]: list })).length > STATE_BUDGET) list = list.slice(row);
  return list;
}
