// Bienvenida con donación voluntaria (copiada de MegaVideo): se muestra una vez; "Ingresar" guarda kino.storage "welcomed".
import { LOGO } from "./logo.js";
export const KOFI = "https://ko-fi.com/xuperplugins";
export const CAFECITO = "https://cafecito.app/xuperpluginx";

export const isWelcomed = () => { try { return !!kino.storage.get("welcomed"); } catch { return false; } };
export const markWelcomed = () => { try { kino.storage.set("welcomed", JSON.stringify({ at: Date.now() })); } catch { /* sin storage: se vuelve a mostrar */ } };

const T = {
  es: {
    title: "Bienvenido a TeleLatino",
    body: "Este plugin conecta tu cuenta de TeleLatino con Kino: lo mantenemos y lo arreglamos cada vez que el servicio cambia, para que tus películas y series sigan cargando.",
    pitch: "Apoyar es voluntario: si TeleLatino te sirve, con lo que quieras, desde 1 dólar, nos ayudas a mantenerlo vivo para ti y para todos.",
    support: "¿Quieres apoyar?",
    kofi: "☕ Apoyar en Ko-fi", cafecito: "☕ Apoyar en Cafecito", scan: "O escanea el código con tu celular:",
    enter: "Ingresar a TeleLatino", enterHint: "Puedes entrar ahora, apoyes o no.",
  },
  en: {
    title: "Welcome to TeleLatino",
    body: "This plugin connects your TeleLatino account to Kino: we maintain it and fix it every time the service changes, so your movies and series keep loading.",
    pitch: "Support is voluntary: if TeleLatino is useful to you, any amount from 1 dollar helps keep it alive for you and everyone.",
    support: "Want to support?",
    kofi: "☕ Support on Ko-fi", cafecito: "☕ Support on Cafecito", scan: "Or scan the code with your phone:",
    enter: "Enter TeleLatino", enterHint: "You can come in now, whether you support or not.",
  },
};

/** Pantalla de bienvenida (vista pura): celular y TV, todo con botones para el D-pad. */
export function paywallView(ctx) {
  const tv = ctx && ctx.device === "tv";
  // TV: sin logo ni botones de Ko-fi/Cafecito (en la TV no se abren); el texto, "Ingresar" arriba (enfocado) y los QR para el celular
  const tvKids = [
      { type: "Text", key: "pwSupport", style: "h4", bold: true, textAlign: "center", text: T.es.support, textEn: T.en.support },
      { type: "Text", key: "pwPitch", style: "p", textAlign: "center", text: T.es.pitch, textEn: T.en.pitch },
      { type: "ElevatedButton", key: "pwEnter", autofocus: true, ...(ctx.busy ? { labelText: "Cargando…", labelTextEn: "Loading…" } : { labelText: T.es.enter, labelTextEn: T.en.enter }), onPressed: "pwEnter" },
        { type: "Text", key: "pwScan", style: "caption", color: "muted", textAlign: "center", text: T.es.scan, textEn: T.en.scan },
        { type: "Row", key: "pwQrs", mainAxisAlignment: "center", gap: 24, children: [
          { type: "Column", key: "pwQrK", crossAxisAlignment: "center", gap: 4, children: [
            { type: "QrImage", key: "pwQr", value: KOFI, size: "medium" },
            { type: "Text", key: "pwUrl", style: "caption", color: "muted", text: "Ko-fi" }] },
          { type: "Column", key: "pwQrC", crossAxisAlignment: "center", gap: 4, children: [
            { type: "QrImage", key: "pwQr2", value: CAFECITO, size: "medium" },
            { type: "Text", key: "pwUrl2", style: "caption", color: "muted", text: "Cafecito" }] }] }
  ];
  const children = [
    { type: "Image", key: "pwLogo", url: LOGO, aspect: "1:1", fit: "contain", h: 96, alt: "TeleLatino", altEn: "TeleLatino" },
    { type: "Card", key: "pwSupportCard", variant: "outlined", children: [{ type: "Column", key: "pwSupportIn", padding: 16, gap: 12, crossAxisAlignment: "center", children: [
      { type: "Text", key: "pwSupport", style: "h4", bold: true, textAlign: "center", text: T.es.support, textEn: T.en.support },
      { type: "Text", key: "pwPitch", style: "p", textAlign: "center", text: T.es.pitch, textEn: T.en.pitch },
      { type: "ElevatedButton", key: "pwKofi", labelText: T.es.kofi, labelTextEn: T.en.kofi, onPressed: "pwKofi" },
      { type: "ElevatedButton", key: "pwCafecito", labelText: T.es.cafecito, labelTextEn: T.en.cafecito, onPressed: "pwCafecito" },
    ] }] },
    { type: "ElevatedButton", key: "pwEnter", autofocus: true, ...(ctx.busy ? { labelText: "Cargando…", labelTextEn: "Loading…" } : { labelText: T.es.enter, labelTextEn: T.en.enter }), onPressed: "pwEnter" },
    { type: "Text", key: "pwEnterHint", style: "caption", color: "muted", textAlign: "center", text: T.es.enterHint, textEn: T.en.enterHint },
  ];
  return { type: "Scaffold",
    // TV: no app bar of the plugin's (Kino's own bar, with its close, is shown instead). Kino < 1.1.2 drops the D-pad focus
    // when the enter button turns busy and it lands on the screen's first stop: with the plugin's X there a second OK closed it.
    ...(tv ? {} : { appBar: { type: "AppBar", title: "TeleLatino", titleEn: "TeleLatino", mergeWithKinoBar: true, dense: true,
      leading: { type: "IconButton", icon: "close", labelText: "Cerrar", labelTextEn: "Close", onPressed: { close: true } } } }),
    body: { type: "SingleChildScrollView", key: "paywall", children: [{ type: "Column", key: "pwCol", crossAxisAlignment: "center", padding: 24, gap: 16, children: tv ? tvKids : children }] } };
}
