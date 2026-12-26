// TeleLatino TV palette: page #0D0E13 (manifest background), number outline #A0705A (muted accent #FF7A45). Adapted from MegaVideo.
// Renders the small PNG pictures the Cine screens draw as data: images (Kino has no gradient, and no outlined text):
//   SCRIM_DOWN   1024 x 64   vertical ramp, transparent at the top to #0D0E13 at the bottom (phone hero, TV rows)
//   SCRIM_TOP    1024 x 64     vertical ramp, #0D0E13 (0.88) at the top to transparent at the bottom (TV: behind the top nav)
//   SCRIM_RIGHT  64 x 256    horizontal ramp, #0D0E13 at the left to transparent at the right (TV backdrop)
//   NUMBERS      "1" to "10" outlined digits (outline #A0705A, fill #0D0E13), for the Top 10
// Node built-ins only (zlib). Run `node scripts/render-ui-art.mjs` to rewrite src/tv/art.js; the test compares it with this output.
// The scrims are wide (or tall) on purpose: Kino's Image has `cover` and `contain` but no stretch, and a ramp whose lines are all
// the same looks the same however `cover` crops it, so it fills any box.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const BG = [0x0d, 0x0e, 0x13];
const OUTLINE = [0xa0, 0x70, 0x5a];

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, "ascii");
  const tail = Buffer.alloc(4); tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
};

/** An indexed PNG: `palette` = [[r,g,b,a], ...], `pixel(x, y)` = its index. 1, 2, 4 or 8 bits per pixel by the palette's size. */
function png(w, h, palette, pixel) {
  if (palette.length > 256) throw new Error("palette " + palette.length);
  const bits = palette.length <= 2 ? 1 : palette.length <= 4 ? 2 : palette.length <= 16 ? 4 : 8;
  const stride = Math.ceil((w * bits) / 8);
  const raw = Buffer.alloc((stride + 1) * h);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const line = Buffer.alloc(stride);
    for (let x = 0; x < w; x++) {
      const v = pixel(x, y);
      if (bits === 8) line[x] = v;
      else { const at = x * bits; line[at >> 3] |= v << (8 - bits - (at & 7)); }
    }
    // filter "Up" when the line equals the one above (a run of zeros deflates to almost nothing), else "None"
    const same = y > 0 && line.equals(prev);
    raw[y * (stride + 1)] = same ? 2 : 0;
    if (!same) line.copy(raw, y * (stride + 1) + 1);
    prev = line;
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = bits; ihdr[9] = 3;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr),
    chunk("PLTE", Buffer.from(palette.flatMap((c) => [c[0], c[1], c[2]]))), chunk("tRNS", Buffer.from(palette.map((c) => c[3]))),
    chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
const dataUrl = (buf) => "data:image/png;base64," + buf.toString("base64");

/** A ramp of alpha over `stops` ([[position 0..1, alpha 0..1], ...]) in colour BG. `across`: along x (else along y). */
function ramp(w, h, stops, across) {
  const at = (t) => {
    for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const [a, p] = stops[i - 1], [b, q] = stops[i]; return p + ((q - p) * (t - a)) / (b - a || 1); }
    return stops[stops.length - 1][1];
  };
  const n = across ? w : h;
  const alphas = Array.from({ length: n }, (_, i) => Math.round(at(n === 1 ? 0 : i / (n - 1)) * 255));
  const levels = [...new Set(alphas)].sort((a, b) => a - b);
  return png(w, h, levels.map((a) => [...BG, a]), (x, y) => levels.indexOf(alphas[across ? x : y]));
}

// ---- the digits: strokes (centre lines in a 40 x 80 box) thickened to a rounded stroke, with an outline around ----
const R = 8; // half the stroke
const O = 3; // outline width
const S = 1.9; // pixels per unit
const PAD = R + O + 1;
const ADVANCE = 62; // from one digit to the next
const arc = (cx, cy, rx, ry, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy - ry * Math.sin(a)]; });
const flip = (pts) => pts.map(([x, y]) => [40 - x, 80 - y]);
const SIX = [...arc(20, 58, 20, 58, 60, 180), ...arc(20, 58, 20, 22, 180, 540)];
const GLYPH = {
  0: [arc(20, 40, 20, 40, 0, 360, 40)],
  1: [[[24, 0], [24, 80]], [[24, 0], [6, 16]]],
  2: [[...arc(20, 22, 20, 22, 160, -35), [0, 80], [40, 80]]],
  3: [arc(20, 20, 17, 20, 150, -90), arc(20, 60, 20, 20, 90, -150)],
  4: [[[30, 80], [30, 0], [0, 56], [40, 56]]],
  5: [[[36, 2], [6, 2], [4, 36], ...arc(20, 58, 20, 22, 125, -150)]],
  6: [SIX],
  7: [[[0, 2], [40, 2], [14, 80]]],
  8: [arc(20, 20, 16, 18, 90, 450, 32), arc(20, 58, 20, 22, 90, 450, 32)],
  9: [flip(SIX)],
};
const dist = (px, py, [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

/** The outlined digits of [text] ("1" to "10") as `{ url, aspect }`. */
function number(text) {
  const segs = [];
  [...text].forEach((ch, i) => { for (const line of GLYPH[ch]) for (let k = 1; k < line.length; k++) segs.push([[line[k - 1][0] + i * ADVANCE, line[k - 1][1]], [line[k][0] + i * ADVANCE, line[k][1]]]); });
  const w = Math.ceil((40 + (text.length - 1) * ADVANCE + 2 * PAD) * S), h = Math.ceil((80 + 2 * PAD) * S);
  const q = (v) => Math.round(Math.max(0, Math.min(1, v)) * 4); // quarters: the edge's anti-aliasing in 5 steps
  const cell = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ux = (x + 0.5) / S - PAD, uy = (y + 0.5) / S - PAD;
    let d = Infinity;
    for (const [a, b] of segs) d = Math.min(d, dist(ux, uy, a, b));
    cell[y * w + x] = q((R - d) * S + 0.5) * 5 + q((R + O - d) * S + 0.5);
  }
  const used = [...new Set(cell)].sort((a, b) => a - b);
  const palette = used.map((c) => {
    const f = Math.floor(c / 5) / 4, o = (c % 5) / 4;
    const a = f + (1 - f) * o;
    if (a === 0) return [0, 0, 0, 0];
    return [0, 1, 2].map((k) => Math.round((BG[k] * f + OUTLINE[k] * o * (1 - f)) / a)).concat(Math.round(a * 255));
  });
  return { url: dataUrl(png(w, h, palette, (x, y) => used.indexOf(cell[y * w + x]))), aspect: `${w}:${h}` };
}

/** What src/tv/art.js holds. */
export function art() {
  const scrimDown = dataUrl(ramp(1024, 64, [[0, 0], [0.7, 1], [1, 1]], false));
  const scrimTop = dataUrl(ramp(1024, 64, [[0, 0.88], [0.55, 0.6], [1, 0]], false));
  const scrimRight = dataUrl(ramp(64, 256, [[0, 1], [0.38, 0.85], [0.7, 0], [1, 0]], true));
  const numbers = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"].map(number);
  return [
    "// Generated by scripts/render-ui-art.mjs (node scripts/render-ui-art.mjs). Do not edit by hand.",
    "// Kino draws no gradient and no outlined text: these are the small PNGs the Cine screens use instead (see brand.js).",
    `export const SCRIM_DOWN = ${JSON.stringify(scrimDown)};`,
    `export const SCRIM_TOP = ${JSON.stringify(scrimTop)};`,
    `export const SCRIM_RIGHT = ${JSON.stringify(scrimRight)};`,
    "export const NUMBERS = [",
    ...numbers.map((n) => `  [${JSON.stringify(n.url)}, ${JSON.stringify(n.aspect)}],`),
    "];",
    "",
  ].join("\n");
}

// ---- the phone's "La tele en vivo" Inicio (src/ui/teleArt.js) ----
/** A picture of w x h dp at `k` pixels per dp, each pixel painted by `rgba(x, y)` (in dp), indexed. */
function paint(w, h, k, rgba) {
  const W = Math.round(w * k), H = Math.round(h * k), palette = [], index = new Map(), cell = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = rgba((x + 0.5) / k, (y + 0.5) / k), key = c.join();
    if (!index.has(key)) { index.set(key, palette.length); palette.push(c); }
    cell[y * W + x] = index.get(key);
  }
  return dataUrl(png(W, H, palette, (x, y) => cell[y * W + x]));
}
const cover = (d, k, steps = 4) => Math.round(Math.max(0, Math.min(1, 0.5 - d * k)) * steps) / steps; // d: distance in dp, outside > 0
const rounded = (x, y, w, h, r) => { const dx = Math.max(r - x, x - (w - r), 0), dy = Math.max(r - y, y - (h - r), 0); return Math.hypot(dx, dy) - r; };
const solid = (rgb, a = 1) => [...rgb, Math.round(a * 255)];
const pill = (w, h, r, rgb) => paint(w, h, 2, (x, y) => solid(rgb, cover(rounded(x, y, w, h, r), 2)));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// "▶ Ver": Kino has no white button, so it is a picture. Strokes (dp) for the few letters of 14 px bold.
const oval = (cx, cy, rx, ry, a0 = 0, a1 = 360) => arc(cx, cy, rx, ry, a0, a1, 20);
const LETTERS = {
  V: [9, [[[0, 0], [4.5, 10], [9, 0]]]],
  e: [6.5, [[[0, 6.4], [6.5, 6.4], ...oval(3.25, 6.4, 3.25, 3.6, 0, 325)]]],
  r: [4, [[[0, 3], [0, 10]], [[0, 5.5], [1.5, 3.4], [4, 3]]]],
  W: [13, [[[0, 0], [3.2, 10], [6.5, 1], [9.8, 10], [13, 0]]]],
  a: [6, [[[0.5, 3.6], [3.5, 2.8], [6, 4.4], [6, 10]], oval(3, 7.8, 3, 2.2)]],
  t: [4, [[[1, 1], [1, 8.5], [2.2, 10], [4, 9.6]], [[0, 3.2], [4, 3.2]]]],
  c: [5.5, [oval(3.25, 6.5, 3.25, 3.5, 40, 320)]],
  h: [6, [[[0, 0], [0, 10]], [[0, 5], [3, 3], [6, 4.6], [6, 10]]]],
};
function playButton(word, w) {
  const segs = [];
  let at = 32;
  for (const ch of word) {
    const [adv, lines] = LETTERS[ch];
    for (const l of lines) for (let i = 1; i < l.length; i++) segs.push([[at + l[i - 1][0], 12.5 + l[i - 1][1]], [at + l[i][0], 12.5 + l[i][1]]]);
    at += adv + 2;
  }
  // the triangle (18,12.5) (27,17.5) (18,22.5): the largest distance to its three sides (negative inside)
  const tri = (x, y) => Math.max(18 - x, ((x - 18) * 5 + (y - 17.5 - 5) * 9) / Math.hypot(5, 9), ((x - 18) * 5 - (y - 17.5 + 5) * 9) / Math.hypot(5, 9));
  return paint(w, 35, 4, (x, y) => {
    let d = tri(x, y);
    for (const [a, b] of segs) d = Math.min(d, dist(x, y, a, b) - 1.05);
    return solid(mix([255, 255, 255], [17, 17, 17], cover(d, 4)), cover(rounded(x, y, w, 35, 17.5), 4));
  });
}

// ---- the welcome's old TV set (src/paywall.js), 344 x 414 dp of the phone drawing (its x 30, y 44) ----
const seg = (x, y, a, b) => dist(x, y, a, b);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
const BARS = [[0xe8, 0xe8, 0xe8], [0xe6, 0xd5, 0x3b], [0x3f, 0xc9, 0xd6], [0x45, 0xc3, 0x5a], [0xd1, 0x4b, 0xc8], [0xdd, 0x3b, 0x36], [0x3a, 0x50, 0xd6]];
function oldSet() {
  return paint(344, 414, 1.5, (px, py) => {
    const x = px + 30, y = py + 44; // the drawing's coordinates
    let c = [0, 0, 0], a = 0;
    const over = (rgb, k) => { if (k > 0) { const n = k + a * (1 - k); c = c.map((v, i) => (rgb[i] * k + v * a * (1 - k)) / n); a = n; } };
    const fill = (rgb, d) => over(rgb, cover(d, 1.5));
    // antenna: two rods of 7 dp with a knob at each tip
    for (const [tx, ty] of [[144, 52], [262, 58]]) { fill([0x5a, 0x46, 0x36], seg(x, y, [202, 128], [tx, ty]) - 3.5); fill([0xff, 0x9a, 0x73], Math.hypot(x - tx, y - ty) - 5); }
    // legs, leaning out
    for (const [lx, lean] of [[78, 1], [306, -1]]) { const sx = x - (lean * (441 - y) * 0.21); fill([0x3d, 0x23, 0x0f], rounded(sx - lx, y - 420, 20, 38, 1)); }
    // the wooden box, lit along its top edge
    fill(lerp([0x8a, 0x5a, 0x36], [0x5a, 0x35, 0x19], Math.round(((y - 126) / 300) * 24) / 24), rounded(x - 30, y - 126, 344, 300, 34));
    if (y < 160) over([0xc0, 0x8a, 0x5a], cover(rounded(x - 30, y - 126, 344, 300, 34), 1.5) * (1 - cover(rounded(x - 30, y - 129, 344, 300, 34), 1.5)));
    fill([0x0a, 0x0a, 0x0c], rounded(x - 50, y - 148, 248, 256, 30));
    const screen = rounded(x - 58, y - 156, 232, 240, 26);
    if (screen < 1) {
      const bar = y >= 322 ? [0x10, 0x11, 0x16] : BARS[Math.max(0, Math.min(6, Math.floor((x - 58) / (232 / 7))))];
      // the glass: white 0.33 at the corner, gone at a third of the diagonal
      const gloss = Math.round(Math.max(0, 1 - ((x - 58) * 0.77 + (y - 156) * 0.64) / (0.34 * 333)) * 4) / 4;
      fill(lerp(bar, [255, 255, 255], 0.33 * gloss), screen);
    }
    for (const cy of [186, 244]) {
      const d = Math.hypot(x - 336, y - cy);
      fill(lerp([0xe6, 0xc3, 0x9a], [0x8a, 0x60, 0x34], Math.round((d / 22) * 6) / 6), d - 22);
    }
    if (y >= 288 && y < 384 && (y - 288) % 12 < 5) fill([0x2c, 0x19, 0x0b], Math.max(316 - x, x - 356));
    return [...c.map((v) => Math.min(255, Math.round(v / 6) * 6)), Math.round(a * 4) * 63.75 | 0];
  });
}
/** An orange radial light (alpha 0x30 at its centre) on w x h dp, a pixel every 4 dp. */
const light = (w, h, cx, cy, r) => paint(w, h, 0.25, (x, y) => solid([0xff, 0x7a, 0x45], Math.round(Math.max(0, 1 - Math.hypot(x - cx, y - cy) / r) * 24) / 24 * 0.19));
/** The power sign of the welcome's button: a ring open at the top and a stroke through the gap. */
const power = () => paint(16, 16, 4, (x, y) => {
  const a = Math.abs(Math.atan2(x - 8, 8.5 - y)); // 0: straight up
  const ring = a > 0.6 ? Math.abs(Math.hypot(x - 8, y - 8.5) - 5.6) - 1.1 : 9;
  return solid([0x1c, 0x0c, 0x05], cover(Math.min(ring, dist(x, y, [8, 1.5], [8, 8]) - 1.1), 4));
});

/** What src/ui/teleArt.js holds. */
export function teleArt() {
  const grey = [0x2a, 0x2d, 0x38];
  const art = {
    // the television: a grey body of radius 24, its screen black until the picture comes
    FRAME: paint(388, 262, 2, (x, y) => solid(mix(grey, [0, 0, 0], cover(rounded(x - 5, y - 5, 378, 252, 19), 2)), cover(rounded(x, y, 388, 262, 24), 2))),
    STAND: paint(120, 25, 2, (x, y) => solid(grey, cover(rounded(x, y - 15, 120, 10, 5), 2))), // 10 tall at the bottom: Kino takes no aspect above 5
    // to the right: black 0.8 to nothing at 75 %
    SHADE: paint(256, 1, 1, (x) => solid([0, 0, 0], Math.max(0, 0.8 * (1 - (x - 0.5) / 255 / 0.75)))),
    // 135 degrees, #7a2a0e to #22130f
    CARD: paint(190, 89, 1, (x, y) => solid(mix([0x7a, 0x2a, 0x0e], [0x22, 0x13, 0x0f], Math.round(((x + y) / 279) * 80) / 80))),
    CHIP: paint(1, 1, 1, () => solid([0x1d, 0x20, 0x29])),
    DOT: pill(9, 9, 4.5, [0xff, 0x3b, 0x30]),
    CLEAR: paint(1, 1, 1, () => [0, 0, 0, 0]),
    // the TV's set: 530 x 300 with a 7 dp grey border of radius 26, and its foot, 166 x 9, six dp under it
    TV_SET: paint(530, 315, 2, (x, y) => (y >= 306 ? solid(grey, cover(rounded(x - 182, y - 306, 166, 9, 4.5), 2))
      : solid(mix(grey, [0, 0, 0], cover(rounded(x - 7, y - 7, 516, 286, 19), 2)), cover(rounded(x, y, 530, 300, 26), 2)))),
    PLAY_ES: playButton("Ver", 74),
    PLAY_EN: playButton("Watch", 92),
  };
  Object.assign(art, { SET_OLD: oldSet(), GLOW: light(404, 560, 202, 246, 386), GLOW_TV: light(960, 540, 250, 248, 384), POWER: power() });
  return ["// Generated by scripts/render-ui-art.mjs (node scripts/render-ui-art.mjs). Do not edit by hand.",
    ...Object.entries(art).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`), ""].join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
  writeFileSync(join(src, "tv", "art.js"), art());
  writeFileSync(join(src, "ui", "teleArt.js"), teleArt());
}
