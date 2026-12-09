// Pantalla del plugin: sin cuenta (o con la prueba vencida) pide registro o login; con cuenta es el Home.
// Rutas: "main" (bienvenida o Home), "register" (correo → código → contraseña), "login" (correo+contraseña)
// y "settings" (cuenta, cambiar de cuenta, cerrar sesión). Registro y login escriben email/password con `config`.
import { account, signIn, resetSession, sendEmailCode, validateCode, registerByEmail, membershipExpired, daysLeft } from "./auth.js";
import { home } from "./catalog.js";
import { PortalError } from "./portal.js";
import { LOGO } from "./logo.js";
import { paywallView, isWelcomed, markWelcomed, KOFI, CAFECITO } from "./paywall.js";

const EMAIL_RE = "^[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}$";

const t = (text, textEn, extra) => ({ type: "Text", text, textEn, ...extra });

function bar(title, titleEn, leading) {
  return { type: "AppBar", mergeWithKinoBar: true, dense: true, title, titleEn, leading };
}
const closeBtn = { type: "IconButton", icon: "close", labelText: "Cerrar", labelTextEn: "Close", onPressed: { close: true } };
const backBtn = { type: "IconButton", icon: "arrow_back", labelText: "Atrás", labelTextEn: "Back", onPressed: "back" };

function page(appBar, children) {
  return {
    type: "Scaffold",
    appBar,
    body: { type: "SingleChildScrollView", children: [{ type: "Column", padding: { compact: 16, expanded: 32 }, gap: 16, children }] },
  };
}

const pad2 = (n) => String(n).padStart(2, "0");
function fmtDate(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
// "2026-12-13 18:11:20" (hora del portal) -> "13/12/2026"
function fmtPortalDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

function welcome(expired) {
  return page(bar("TeleLatino", "TeleLatino", closeBtn), [
    ...(expired ? [{ type: "MaterialBanner", role: "warning", title: "Tu prueba terminó", titleEn: "Your trial ended",
      text: "Los 7 días de esta cuenta se acabaron. Crea una cuenta nueva o entra con otra.",
      textEn: "This account's 7 days are over. Create a new account or sign in with another." }] : []),
    t("Bienvenido a TeleLatino", "Welcome to TeleLatino", { style: "h2" }),
    t("Para ver las películas y series necesitas una cuenta.", "You need a TeleLatino account to watch movies and series.", { color: "muted" }),
    {
      type: "Card", key: "signup", children: [{ type: "Column", padding: 16, gap: 8, children: [
        t("¿No tienes cuenta?", "Don't have an account?", { style: "h3" }),
        t("Regístrate aquí mismo: ingresa tu correo, verifica con el código que recibes y elige tu contraseña.",
          "Sign up right here: enter your email, verify with the code you receive, and choose a password."),
        { type: "ElevatedButton", key: "goRegister", icon: "person", labelText: "Registrarme", labelTextEn: "Sign up", onPressed: "toRegister" },
      ] }],
    },
    {
      type: "Card", key: "signin", children: [{ type: "Column", padding: 16, gap: 8, children: [
        t("¿Ya tienes cuenta?", "Already have an account?", { style: "h3" }),
        t("Kino guarda la sesión y vuelve a entrar sola cuando vence.", "Kino keeps the session and signs in again on its own when it expires.", { color: "muted" }),
        { type: "ElevatedButton", key: "goLogin", icon: "person", labelText: "Iniciar sesión", labelTextEn: "Sign in", onPressed: "toLogin" },
      ] }],
    },
  ]);
}

function registerPage(state) {
  const children = [];

  if (!state.registerEmail) {
    // Paso 1: correo → enviar código
    children.push(t("Crear cuenta", "Create account", { style: "h2" }));
    children.push(t("Ingresa tu correo y te enviamos un código de verificación.", "Enter your email and we'll send you a verification code.", { color: "muted" }));
    if (state.codeError) {
      children.push({ type: "MaterialBanner", role: "error", title: "No se pudo enviar el código", titleEn: "Could not send the code", text: state.codeError });
    }
    children.push({
      type: "Form", key: "sendCode", onSubmitted: "sendCode", children: [
        { type: "TextField", key: "email", kind: "email", labelText: "Correo electrónico", labelTextEn: "Email", required: true,
          pattern: EMAIL_RE, errorText: "Revisa el correo", errorTextEn: "Check the email" },
        { type: "ElevatedButton", key: "submit", icon: "send", labelText: "Enviar código", labelTextEn: "Send code", submit: true },
      ],
    });
  } else if (!state.codeValidated) {
    // Paso 2: código → validar
    children.push(t("Verifica tu correo", "Verify your email", { style: "h2" }));
    children.push(t(`Enviamos un código a ${state.registerEmail}. Ingrésalo para continuar.`,
      `We sent a code to ${state.registerEmail}. Enter it to continue.`, { color: "muted" }));
    if (state.codeError) {
      children.push({ type: "MaterialBanner", role: "error", title: "Código incorrecto", titleEn: "Wrong code", text: state.codeError });
    }
    children.push({
      type: "Form", key: "validateCode", onSubmitted: "validateCode", children: [
        { type: "TextField", key: "code", keyboardType: "number", labelText: "Código de verificación", labelTextEn: "Verification code", required: true },
        { type: "ElevatedButton", key: "submit", icon: "check", labelText: "Validar código", labelTextEn: "Validate code", submit: true },
      ],
    });
    children.push({ type: "TextButton", key: "resend", labelText: "Reenviar código", labelTextEn: "Resend code", onPressed: { event: "sendCode", value: { email: state.registerEmail } } });
  } else {
    // Paso 3: contraseña → crear cuenta
    children.push(t("Elige tu contraseña", "Choose your password", { style: "h2" }));
    children.push(t("Código verificado. Define la contraseña de tu cuenta.", "Code verified. Set your account password.", { color: "muted" }));
    if (state.registerError) {
      children.push({ type: "MaterialBanner", role: "error", title: "Error al crear la cuenta", titleEn: "Could not create account", text: state.registerError });
    }
    children.push({
      type: "Form", key: "register", onSubmitted: { event: "register", timeoutMs: 28000 }, children: [
        { type: "TextField", key: "password", obscureText: true, labelText: "Contraseña nueva", labelTextEn: "New password", required: true },
        { type: "TextField", key: "confirm", obscureText: true, labelText: "Confirmar contraseña", labelTextEn: "Confirm password", required: true },
        { type: "ElevatedButton", key: "submit", icon: "check", labelText: "Crear cuenta", labelTextEn: "Create account", submit: true },
      ],
    });
  }

  return page(bar("Registro", "Sign up", backBtn), children);
}

function loginPage(state) {
  const children = [
    t("Inicia sesión", "Sign in", { style: "h2" }),
    t("El mismo correo y contraseña de la app de TeleLatino.", "The same email and password as the TeleLatino app.", { color: "muted" }),
  ];
  if (state.loginError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo entrar", titleEn: "Could not sign in", text: state.loginError });
  }
  children.push({
    type: "Form", key: "login", onSubmitted: { event: "login", timeoutMs: 28000 }, children: [
      { type: "TextField", key: "email", kind: "email", labelText: "Correo", labelTextEn: "Email", required: true,
        pattern: EMAIL_RE, errorText: "Revisa el correo", errorTextEn: "Check the email" },
      { type: "TextField", key: "password", obscureText: true, labelText: "Contraseña", labelTextEn: "Password", required: true },
      { type: "ElevatedButton", key: "submit", icon: "lock", labelText: "Entrar", labelTextEn: "Sign in", submit: true },
    ],
  });
  return page(bar("Iniciar sesión", "Sign in", backBtn), children);
}

function membership(a) {
  if (a.remainingDays == null) return t("Membresía: sin datos del portal", "Membership: no data from the portal", { color: "muted" });
  const until = fmtPortalDay(a.memberUntil);
  if (a.remainingDays <= 0) {
    return { type: "MaterialBanner", role: "warning", title: "Membresía vencida", titleEn: "Membership expired",
      text: "Renuévala en la app oficial de TeleLatino para seguir viendo.", textEn: "Renew it in the official TeleLatino app to keep watching." };
  }
  const es = `Membresía activa: quedan ${a.remainingDays} día${a.remainingDays === 1 ? "" : "s"}${until ? ` (hasta el ${until})` : ""}`;
  const en = `Active membership: ${a.remainingDays} day${a.remainingDays === 1 ? "" : "s"} left${until ? ` (until ${until})` : ""}`;
  return t(es, en, { color: a.remainingDays <= 3 ? "warning" : "primary" });
}

// Escala de tamaños de Kino (h): el primer valor que alcanza; 560 en celular, 640 si el notch lo exige.
const fit = (n) => [64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640].find((v) => v >= n) || 640;

const goTitle = (c) => ({ go: { title: { ref: c.ref, kind: c.kind, id: c.id, title: c.title } } });
const titleRail = (r, size) => ({ type: "titleRail", key: "row-" + r.id, title: r.title, items: r.items, ref: r.ref, size });
const heading = (es, en) => t(es, en, { style: "h4", bold: true });

// Mosaicos de género: el elegido en primaryContainer, el resto en surfaceVariant
function genreTiles(rows, sel) {
  const tile = (r) => {
    const p = r.items.find((i) => i.poster);
    return { type: "Card", key: "genre-" + r.id, radius: "large", background: r === sel ? "primaryContainer" : "surfaceVariant",
      onTap: { event: "genre", arg: r.id }, children: [{ type: "Row", crossAxisAlignment: "center", padding: 8, gap: 8, h: 80, children: [
        t(r.title, r.title, { style: "h4", bold: true, flex: 1, maxLines: 2 }),
        ...(p ? [{ type: "Image", url: p.poster, aspect: "2:3", h: 64, radius: "small", fit: "cover", alt: p.title, altEn: p.title }] : []),
      ] }] };
  };
  return [heading("Géneros", "Genres"), { type: "GridView", key: "genres", columns: 2, gap: 8, padding: { start: 16, end: 16 }, children: rows.map(tile) }];
}

// Top 10: el número (texto hero) detrás y el póster encima, desplazado
function top10Rows(items) {
  if (!Array.isArray(items) || items.length < 3) return [];
  const h = 160, shift = 32;
  const cell = (c, i) => ({ type: "Stack", key: "top-" + c.id, w: fit(shift + Math.round((h * 2) / 3)), h, onTap: goTitle(c), children: [
    // en un Stack el primero va al fondo: el número asoma por detrás del póster
    t(String(i + 1), String(i + 1), { style: "hero", bold: true, color: "muted", positioned: { left: 0, bottom: 0 } }),
    { type: "Image", url: c.poster, aspect: "2:3", fit: "cover", h, radius: "medium", alt: c.title, altEn: c.title, positioned: { left: shift, top: 0 } },
  ] });
  return [heading("Top 10 en TeleLatino", "Top 10 on TeleLatino"),
    { type: "SingleChildScrollView", key: "top10", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(cell) }];
}

function picksRow(items) {
  if (!Array.isArray(items) || !items.length) return [];
  const card = (c) => ({ type: "Card", key: "pick-" + c.id, flush: true, radius: "large", w: 240, onTap: goTitle(c), children: [
    { type: "Image", url: c.backdrop, aspect: "16:9", fit: "cover", alt: c.title, altEn: c.title },
    { type: "Column", padding: 8, gap: 4, children: [t(c.title, c.title, { bold: true, maxLines: 1 }),
      t([c.year, c.genre].filter(Boolean).join(" · "), [c.year, c.genre].filter(Boolean).join(" · "), { style: "caption", color: "muted" })] },
  ] });
  return [heading("Para ver hoy", "To watch today"),
    { type: "SingleChildScrollView", key: "picks", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(card) }];
}

function homePage(state, caps = [], insets = {}) {
  const immersive = caps.includes("immersive");
  const top = Number(insets.top) || 0;
  const rows = Array.isArray(state.home) ? state.home : null;
  const featured = Array.isArray(state.featured) ? state.featured : [];
  const days = daysLeft(state.account);
  const search = { type: "IconButton", icon: "search", labelText: "Buscar", labelTextEn: "Search",
    onPressed: { go: caps.includes("searchHere") ? { search: { q: "" } } : { searchScreen: true } } };
  const settings = { type: "IconButton", icon: "settings", labelText: "Configuración", labelTextEn: "Settings", onPressed: "toSettings",
    ...(days === null ? {} : { badge: { text: days + "d" } }) };

  const heroH = immersive ? fit(top + 520) : 320;
  const slides = featured.map((f) => ({
    type: "heroCard", key: "hero-" + f.id, title: f.title, h: heroH, image: f.backdrop,
    text: [f.year, f.genre].filter(Boolean).join(" · ") + (f.score ? ` · ★ ${f.score.toFixed(1)}` : ""),
    buttons: [
      { type: "ElevatedButton", icon: "play", labelText: "Ver ahora", labelTextEn: "Watch now", onPressed: { go: { play: { ref: f.ref, kind: f.kind, id: f.id, title: f.title } } } },
      { type: "TextButton", labelText: "Detalles", labelTextEn: "Details", onPressed: { go: { title: { ref: f.ref, kind: f.kind, id: f.id, title: f.title } } } },
    ],
  }));
  const pager = { type: "PageView", key: "featured", autoPlayMs: 6000, viewportFraction: 1, children: slides };
  const heroKids = [];
  if (slides.length) heroKids.push(pager);
  else if (immersive) heroKids.push({ type: "Column", background: "surface", h: fit(top + 56), children: [] });
  if (immersive) {
    // como Megavideo: cada control en su cápsula `surface` de 48 dp, legible sobre cualquier foto; la X de Kino va en la esquina (56 dp)
    const y = top + 8;
    const pill = (key, extra, children) => ({ type: "Row", key, gap: 4, crossAxisAlignment: "center", h: 48, radius: "full", background: "surface",
      padding: { top: 0, bottom: 0, start: 12, end: 16 }, ...extra, children });
    heroKids.push(
      pill("brandPill", { positioned: { top: y, left: 12 } }, [{ type: "Image", key: "brandLogo", url: LOGO, aspect: "1:1", fit: "contain", h: 32, alt: "", altEn: "" }, t("TeleLatino", "TeleLatino", { style: "h4", bold: true })]),
      { type: "Row", key: "headActions", gap: 8, positioned: { top: y, right: 56 }, children: [
        { type: "Stack", key: "searchHolder", w: 48, h: 48, radius: "full", background: "surface", children: [search] },
        // la cuenta como píldora "⚙ 8d": una insignia dentro de la cápsula se recortaría
        pill("settingsPill", { onTap: "toSettings", tooltip: "Configuración", tooltipEn: "Settings" },
          [{ type: "Icon", name: "settings" }, ...(days === null ? [] : [t(days + "d", days + "d", { bold: true, color: "primary" })])]),
      ] },
    );
  }

  const children = [];
  if (heroKids.length) children.push({ type: "Stack", key: "hero", ...(slides.length ? { h: heroH } : {}), children: heroKids });
  if (state.homeError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar el catálogo", titleEn: "Could not load the catalog", text: state.homeError });
    children.push({ type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" });
  } else if (!rows) {
    for (let i = 0; i < 3; i++) children.push({ type: "Skeleton", key: "sk" + i, shape: "card" });
  } else if (!rows.length) {
    children.push(t("No hay títulos por ahora", "No titles for now", { color: "muted" }));
  } else {
    const sel = rows.find((r) => r.id === state.genre) || rows[0];
    children.push(...genreTiles(rows, sel));
    children.push(titleRail(sel, "large"));
    children.push(...top10Rows(state.top10), ...picksRow(state.picks));
    for (const r of rows.filter((x) => x !== sel)) children.push(titleRail(r, "medium"));
  }
  // inmersivo: la barra de gestos queda encima del final del contenido
  const body = { type: "SingleChildScrollView", children: [{ type: "Column", gap: 16, ...(immersive ? { padding: { bottom: 32 } } : {}), children }] };
  return immersive
    ? { type: "Scaffold", immersive: true, body }
    : { type: "Scaffold", appBar: { ...bar("TeleLatino", "TeleLatino", closeBtn), actions: [search, settings] }, body };
}

// Lo que la pantalla dibuja del catálogo, para no pasar el tope de 64 KB del estado.
// featured: hasta 5 títulos, uno por fila (el primero con backdrop; si ninguno lo tiene, el primero con póster).
export function slimHome(rows) {
  const pick = (r, key) => r.items.find((i) => i[key]);
  const anyBackdrop = rows.some((r) => pick(r, "backdrop"));
  const featured = [];
  for (const r of rows) {
    const key = anyBackdrop ? "backdrop" : "poster";
    // un título con varios géneros sale en varias filas: no lo repetimos en el carrusel
    const i = r.items.find((x) => x[key] && !featured.some((f) => f.id === x.id));
    if (i && featured.length < 5) {
      featured.push({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, year: i.year, ...(i.score ? { score: i.score } : {}),
        backdrop: anyBackdrop ? i.backdrop : i.poster, genre: r.title });
    }
  }
  const seen = new Set();
  const top10 = rows.flatMap((r) => r.items).filter((i) => i.score && i.poster && !seen.has(i.id) && seen.add(i.id))
    .sort((a, b) => b.score - a.score).slice(0, 10)
    .map((i) => ({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, score: i.score }));
  // Para ver hoy: en ronda, uno de cada fila y vuelta, con backdrop y fuera del carrusel
  const picks = [], used = new Set(featured.map((f) => f.id));
  for (let n = 0; picks.length < 8 && rows.some((r) => n < r.items.length); n++) {
    for (const r of rows) {
      const i = r.items.filter((x) => x.backdrop && !used.has(x.id))[0];
      if (i && picks.length < 8) { used.add(i.id); picks.push({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, year: i.year, genre: r.title, backdrop: i.backdrop }); }
    }
  }
  return {
    featured, top10, picks,
    home: rows.map((r) => ({
      id: r.id, title: r.title, ref: r.ref,
      items: r.items.slice(0, 15).map((i) => ({ id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, year: i.year })),
    })),
  };
}

async function loadHome() {
  try {
    return { ...slimHome(await home()), homeError: null };
  } catch (e) {
    return { home: null, featured: null, top10: null, picks: null, homeError: errorText(e) };
  }
}

function settingsPage(a) {
  const session = a.tokenExp
    ? [`Sesión iniciada el ${fmtDate(a.loginAt)}. Vale hasta el ${fmtDate(a.tokenExp)} y se renueva sola.`,
       `Signed in on ${fmtDate(a.loginAt)}. Valid until ${fmtDate(a.tokenExp)}, renewed on its own.`]
    : [`Sesión iniciada el ${fmtDate(a.loginAt)}. Se renueva sola si el portal la cierra.`,
       `Signed in on ${fmtDate(a.loginAt)}. Renewed on its own if the portal closes it.`];
  return page(bar("Configuración", "Settings", backBtn), [
    {
      type: "Card", key: "account", children: [{ type: "Column", padding: 16, gap: 8, children: [
        { type: "ListTile", key: "who", leading: { type: "Icon", name: "person" }, title: a.email, subtitle: "Cuenta de TeleLatino", subtitleEn: "TeleLatino account" },
        membership(a),
        t(session[0], session[1], { color: "muted" }),
      ] }],
    },
    { type: "Button", variant: "secondary", key: "switch", icon: "sync", labelText: "Cambiar de cuenta", labelTextEn: "Switch account", onPressed: "switchAccount" },
    { type: "TextButton", key: "logout", icon: "lock", labelText: "Cerrar sesión", labelTextEn: "Sign out", onPressed: "logout" },
  ]);
}

export async function screen({ state, route, caps, insets, device }) {
  if (route && route.name === "register") return registerPage(state);
  if (route && route.name === "login") return loginPage(state);
  if (route && route.name === "settings" && state.account) return settingsPage(state.account);
  if (!state.ready) {
    return page(bar("TeleLatino", "TeleLatino", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  }
  if (state.loadError) {
    return page(bar("TeleLatino", "TeleLatino", closeBtn), [
      { type: "MaterialBanner", role: "error", title: "Sin conexión con TeleLatino", titleEn: "Cannot reach TeleLatino", text: state.loadError },
      { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" },
    ]);
  }
  if (state.welcomed !== true && (!route || route.name === "main")) return paywallView({ device });
  return state.account ? homePage(state, Array.isArray(caps) ? caps : [], insets || {}) : welcome(state.expired);
}

function errorText(e) {
  if (e instanceof PortalError) {
    const msg = String(e.message || "");
    // El portal responde en chino o inglés; un código de cuenta/contraseña es lo más común.
    return /pass|pwd|密码|账号|account|user/i.test(msg) ? "Correo o contraseña incorrectos." : "El portal respondió: " + msg;
  }
  return "No se pudo conectar con TeleLatino. Revisa tu internet e inténtalo otra vez.";
}

async function load() {
  const welcomed = isWelcomed();
  try {
    const acc = await account();
    if (!acc) return { state: { ready: true, welcomed, loadError: null, account: null, expired: false, home: null, homeError: null } };
    if (membershipExpired(acc)) return { state: { ready: true, welcomed, loadError: null, account: null, expired: true, home: null, homeError: null } };
    return { state: { ready: true, welcomed, loadError: null, account: acc, expired: false, ...(await loadHome()) } };
  } catch (e) {
    return { state: { ready: true, welcomed, account: null, loadError: errorText(e) } };
  }
}

const signedOut = (toast, toastEn) => {
  resetSession();
  return { config: { email: null, password: null }, state: { account: null, home: null, homeError: null }, route: { pop: true }, toast, toastEn };
};

export async function screenEvent({ name, value, arg }) {
  switch (name) {
    case "open":
    case "retry":
      return load();
    case "toLogin":
      return { state: { loginError: null }, route: { push: "login" } };
    case "toRegister":
      return { state: { registerEmail: null, codeValidated: false, codeError: null, registerError: null }, route: { push: "register" } };
    case "pwKofi":
      return { go: { url: { href: KOFI, title: "TeleLatino" } } };
    case "pwCafecito":
      return { go: { url: { href: CAFECITO, title: "TeleLatino" } } };
    case "pwEnter":
      markWelcomed();
      return { state: { welcomed: true } };
    case "back":
      return { route: { pop: true } };
    case "sendCode": {
      const email = String((value && value.email) || "").trim();
      try {
        await sendEmailCode(email);
        return { state: { registerEmail: email, codeValidated: false, codeError: null, registerError: null } };
      } catch (e) {
        return { state: { codeError: errorText(e) } };
      }
    }
    case "validateCode": {
      const code = String((value && value.code) || "").trim();
      try {
        await validateCode(code);
        return { state: { codeValidated: true, codeError: null, registerError: null } };
      } catch (e) {
        return { state: { codeError: errorText(e) } };
      }
    }
    case "register": {
      const password = String((value && value.password) || "");
      const confirm = String((value && value.confirm) || "");
      if (password !== confirm) return { state: { registerError: "Las contraseñas no coinciden." } };
      try {
        const acc = await registerByEmail(password);
        return {
          config: { email: acc.email, password },
          state: { ready: true, loadError: null, registerEmail: null, codeValidated: false, registerError: null, expired: false, account: acc,
            ...(membershipExpired(acc) ? {} : await loadHome()) },
          route: { pop: true },
          toast: "Cuenta creada",
          toastEn: "Account created",
        };
      } catch (e) {
        return { state: { registerError: errorText(e) } };
      }
    }
    case "login": {
      const email = String((value && value.email) || "").trim();
      const password = String((value && value.password) || "");
      try {
        const acc = await signIn(email, password);
        if (membershipExpired(acc)) {
          resetSession(); // signIn ya la dejó en caché: no queda una sesión vencida activa
          return { state: { loginError: "Esa cuenta ya no tiene días de prueba. Crea una cuenta nueva." } };
        }
        return {
          config: { email, password },
          state: { ready: true, loadError: null, loginError: null, expired: false, account: acc, ...(await loadHome()) },
          route: { pop: true },
          toast: "Sesión iniciada",
          toastEn: "Signed in",
        };
      } catch (e) {
        return { state: { loginError: errorText(e) } };
      }
    }
    case "logout":
      return signedOut("Sesión cerrada", "Signed out");
    case "switchAccount":
      return signedOut("Entra con otra cuenta", "Sign in with another account");
    case "genre":
      return { state: { genre: arg ?? value } };
    case "toSettings":
      return { route: { push: "settings" } };
    default:
      return null;
  }
}
