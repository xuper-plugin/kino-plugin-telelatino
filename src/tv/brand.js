// Kino draws no gradient and no outlined text: the TV's scrims and Top 10 numbers are small PNGs (src/tv/art.js, from MegaVideo).
import { SCRIM_DOWN, SCRIM_TOP, SCRIM_RIGHT, NUMBERS } from "./art.js";
/** A ramp from transparent (top) to the page's #0D0E13 (bottom), 1024 x 64. */
export const scrimDown = () => SCRIM_DOWN;
/** A ramp from #0D0E13 (left) to transparent (right), 64 x 256. */
/** A ramp from #0D0E13 at 0.88 (top) to transparent (bottom), 16 x 64. */
export const scrimTop = () => SCRIM_TOP;
export const scrimRight = () => SCRIM_RIGHT;
/** The outlined number 1 to 10 as `{ url, aspect }`; null outside 1..10. */
export const numberArt = (n) => { const a = NUMBERS[Math.trunc(Number(n)) - 1]; return a ? { url: a[0], aspect: a[1] } : null; };
