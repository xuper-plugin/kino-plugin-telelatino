// Bienvenida con donación voluntaria: "La señal es de todos", un televisor viejo con las barras de colores. Se muestra una vez;
// "Encender la tele" guarda kino.storage "welcomed". Vista pura: medidas del dibujo (404 dp en el teléfono, 960 x 540 en la TV).
import { SET_OLD, GLOW, GLOW_TV, POWER, CLEAR } from "./ui/teleArt.js";

export const KOFI = "https://ko-fi.com/xuperplugins";
export const CAFECITO = "https://cafecito.app/xuperpluginx";

export const isWelcomed = () => { try { return !!kino.storage.get("welcomed"); } catch { return false; } };
export const markWelcomed = () => { try { kino.storage.set("welcomed", JSON.stringify({ at: Date.now() })); } catch { /* sin storage: se vuelve a mostrar */ } };

const T = {
  es: {
    title: "Esta señal es de todos",
    body: "Novelas, partidos y cine en español. Si TeleLatino te sirve, ayúdanos a mantenerla al aire. Es voluntario, desde 1 dólar.",
    enter: "Encender la tele", busy: "Cargando…", enterHint: "Puedes entrar ahora, apoyes o no.",
    scan: "Para apoyar, escanea con tu celular:", onAir: "SEÑAL AL AIRE",
  },
  en: {
    title: "This signal belongs to everyone",
    body: "Telenovelas, matches and movies in Spanish. If you like TeleLatino, help us keep it on the air. It is voluntary, from 1 dollar.",
    enter: "Turn on the TV", busy: "Loading…", enterHint: "You can come in now, whether you support or not.",
    scan: "To support, scan with your phone:", onAir: "ON AIR",
  },
};

const FILL = { top: 0, left: 0, right: 0, bottom: 0 };
/** En una tablet, o acostado, la página se queda del ancho de un teléfono y en el centro. */
const PHONE = { fill: true, alignSelf: "center", maxWidth: { medium: 480, expanded: 480 } };
const SPACING = [0, 4, 8, 12, 16, 24, 32, 48];
const sp = (n) => SPACING.find((v) => v >= n) || 48;
const pct = (v, total) => `${Math.round((v / total) * 1e6) / 1e4}%`;
const img = (key, url, aspect, extra) => ({ type: "Image", key, url, fit: "cover", aspect, alt: "", altEn: "", ...extra });
const text = (key, id, style, extra) => ({ type: "Text", key, style, ...extra, text: T.es[id], textEn: T.en[id] });
const same = (key, s, style, extra) => ({ type: "Text", key, style, text: s, textEn: s, ...extra });

/** El botón grande; su clave es la del evento (screenEvent "open" deja ahí el foco de la TV). Ocupado sigue enfocable. */
const enterButton = (busy, extra) => ({ type: "Row", key: "pwEnter", background: "primary", radius: "full", gap: 8, justify: "center", crossAxisAlignment: "center",
  autofocus: true, onTap: "pwEnter", ...extra, children: [
    img("pwPower", POWER, "1:1", { w: 16, h: 16 }),
    text("pwEnterT", busy ? "busy" : "enter", "h5", { bold: true, maxLines: 1 })] });

/** El letrero en la pantalla del televisor: `x`, `y`, `w` en el dibujo de `W` x `H` que lo contiene. */
const onScreen = (x, y, w, W, H) => [
  { type: "Row", key: "pwBrand", justify: "center", positioned: { left: pct(x, W), top: pct(y, H), width: pct(w, W) }, children: [
    same("pwTele", "Tele", "h4", { bold: true }), same("pwLatino", "Latino", "h4", { bold: true, color: "primary" })] },
  text("pwOnAir", "onAir", "caption", { textAlign: "center", maxLines: 1, positioned: { left: pct(x, W), top: pct(y + 24, H), width: pct(w, W) } }),
];

const coffee = (key, name) => ({ type: "Row", key, weight: 1, radius: "full", background: "surfaceVariant", justify: "center", padding: { y: 16 },
  onTap: key, children: [same(key + "T", "☕ " + name, "label", { bold: true, maxLines: 1 })] });

/** El teléfono: la página se desliza y los botones quedan fijos al pie. */
function phone(ctx, insets) {
  const low = ctx.size && ctx.size.heightClass === "compact";
  const column = (key, top, bottom, children) => ({ type: "Column", key, gap: 8, ...PHONE, crossAxisAlignment: "stretch",
    padding: { start: 24, end: 24, top, bottom }, children });
  return [
    img("pwGlow", GLOW, "404:560", { positioned: { top: 0, left: 0, right: 0 } }),
    { type: "Column", key: "pwPage", positioned: FILL, crossAxisAlignment: "stretch", children: [
      { type: "SingleChildScrollView", key: "paywall", flex: 1, gap: 0, children: [{ type: "Column", key: "pwCol", fill: true, crossAxisAlignment: "center", children: [
        { type: "Spacer", key: "pwTop", h: 16 },
        // acostado no cabe el televisor sobre los botones: solo las palabras
        ...(low ? [] : [{ type: "Column", key: "pwScene", ...PHONE, crossAxisAlignment: "center", children: [{ type: "Stack", key: "pwSetBox", children: [
          img("pwSetSize", CLEAR, "404:470"),
          img("pwSet", SET_OLD, "344:414", { positioned: { left: pct(30, 404), top: pct(44, 470), width: pct(344, 404), height: pct(414, 470) } }),
          ...onScreen(58, 334, 232, 404, 470),
        ] }] }]),
        column("pwWords", 0, 16, [
          text("pwTitle", "title", "h2", { bold: true, textAlign: "center" }),
          text("pwBody", "body", "p", { textAlign: "center" }),
        ]),
      ] }] },
      { type: "Column", key: "pwFoot", crossAxisAlignment: "center", children: [column("pwButtons", 8, sp((Number(insets.bottom) || 0) + 16), [
        { type: "Row", key: "pwCoffee", gap: 12, children: [coffee("pwKofi", "Ko-fi"), coffee("pwCafecito", "Cafecito")] },
        enterButton(ctx.busy, { padding: { y: 16 } }),
        text("pwEnterHint", "enterHint", "caption", { color: "muted", textAlign: "center" }),
      ])] },
    ] },
  ];
}

/** Un QR de 184 dp: puesto a mano porque los tamaños de Kino paran en el 30 % del alto de la TV. Su blanco es su caja. */
const qr = (key, value, name, x) => [
  { type: "QrImage", key, value, labelText: name, positioned: { left: pct(x, 960), top: pct(317, 540), width: 184, height: 184 } },
  { type: "Column", key: key + "Name", crossAxisAlignment: "center", positioned: { left: pct(x, 960), top: pct(505, 540), width: 184 },
    children: [same(key + "T", name, "label", { bold: true })] },
];

/** La TV: el televisor a la izquierda; a la derecha las palabras, el botón y los dos QR (con el control no se abre nada). */
function tv(ctx) {
  const column = (key, positioned, children, extra) => ({ type: "Column", key, positioned, crossAxisAlignment: "stretch", ...extra, children });
  const right = (y) => ({ left: pct(500, 960), width: pct(412, 960), top: pct(y, 540) });
  return [
    { type: "SingleChildScrollView", key: "paywall", gap: 0, positioned: FILL, children: [{ type: "Stack", key: "pwTv", children: [
      img("pwTvBox", CLEAR, "960:540"),
      img("pwGlow", GLOW_TV, "960:540", { positioned: FILL }),
      img("pwSet", SET_OLD, "344:414", { positioned: { left: pct(63, 960), top: pct(26, 540), width: pct(374, 960), height: pct(450, 540) } }),
      ...onScreen(93, 341, 252, 960, 540),
      // apoyada en su pie: más renglones crecen hacia arriba, nunca sobre el botón
      column("pwWords", { left: pct(500, 960), width: pct(412, 960), bottom: pct(540 - 188, 540) }, [
        text("pwTitle", "title", "h2", { bold: true }),
        text("pwBody", "body", "p"),
      ], { gap: 4 }),
      enterButton(ctx.busy, { positioned: { ...right(196), height: pct(58, 540) } }),
      column("pwHint", right(262), [text("pwEnterHint", "enterHint", "caption", { color: "muted", textAlign: "center" })]),
      column("pwScanBox", right(290), [text("pwScan", "scan", "label", { bold: true })]),
      ...qr("pwQr", KOFI, "Ko-fi", 500),
      ...qr("pwQr2", CAFECITO, "Cafecito", 714),
    ] }] },
  ];
}

/** Pantalla de bienvenida (vista pura): celular y TV, todo alcanzable con el D-pad. */
export function paywallView(ctx = {}) {
  const onTv = ctx.device === "tv";
  const immersive = Array.isArray(ctx.caps) && ctx.caps.includes("immersive");
  const bar = !onTv && !immersive;
  return { type: "Scaffold",
    ...(immersive ? { immersive: true } : {}),
    // TV: sin barra propia (Kino muestra la suya, con cerrar). Kino < 1.1.2 suelta el foco cuando el botón pasa a ocupado y cae en
    // la primera parada: con la X del plugin ahí, un segundo OK cerraba.
    ...(bar ? { appBar: { type: "AppBar", title: "TeleLatino", titleEn: "TeleLatino", mergeWithKinoBar: true, dense: true,
      leading: { type: "IconButton", icon: "close", labelText: "Cerrar", labelTextEn: "Close", onPressed: { close: true } } } } : {}),
    body: { type: "Stack", key: "pwRoot", ...(bar ? { flex: 1 } : {}), children: onTv ? tv(ctx) : phone(ctx, ctx.insets || {}) } };
}
