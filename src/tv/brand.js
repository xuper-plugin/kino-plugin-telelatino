// Kino draws no gradient and no outlined text: the TV's scrims are small PNGs (src/tv/art.js, from MegaVideo).
import { SCRIM_DOWN, SCRIM_TOP } from "./art.js";
/** A ramp from transparent (top) to the page's #0D0E13 (bottom), 1024 x 64. */
export const scrimDown = () => SCRIM_DOWN;
/** A ramp from #0D0E13 at 0.88 (top) to transparent (bottom), 16 x 64. */
export const scrimTop = () => SCRIM_TOP;
