// El +18 lo gobierna Kino (su bloqueo nativo y su código), nunca un ajuste ni un código del plugin. Kino 0.9.100+ manda en el
// contexto de cada screen()/evento `adultsUnlocked` (true/false) y entiende `go: { adultUnlock: true }` (abre su pedido de código).
// Un Kino más viejo no manda el campo: no hay forma segura de saber el estado, así que el +18 no se ofrece.
let kinoAdults = null; // null = este Kino no lo dice

/** Toma el estado del contexto de una llamada (screen o evento). */
export function noteAdults(args) {
  if (args && typeof args.adultsUnlocked === "boolean") kinoAdults = args.adultsUnlocked;
}
/** Si este Kino informa su bloqueo +18 (y sabe abrir su código). */
export const adultsSupported = () => kinoAdults !== null;
/** Si el +18 de Kino está desbloqueado en este perfil y aparato. */
export const adultsOpen = () => kinoAdults === true;
/** Test helper. */
export const resetAdults = () => { kinoAdults = null; };
