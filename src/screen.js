// Pantalla del plugin: primero la cuenta (registro en la app oficial + login), antes que el catálogo.
// Rutas: "main" (bienvenida o mi cuenta) y "login" (formulario). El login escribe email/password con `config`.
import { account, signIn, resetSession } from "./auth.js";
import { PortalError } from "./portal.js";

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

function welcome() {
  return page(bar("TeleLatino", "TeleLatino", closeBtn), [
    t("Bienvenido a TeleLatino", "Welcome to TeleLatino", { style: "h2" }),
    t("Para ver las películas y series necesitas una cuenta de TeleLatino.", "You need a TeleLatino account to watch movies and series.", { color: "muted" }),
    {
      type: "Card", key: "signup", children: [{ type: "Column", padding: 16, gap: 8, children: [
        t("1 · Crea tu cuenta", "1 · Create your account", { style: "h3" }),
        t("En la app oficial de TeleLatino, regístrate con tu correo: te llega un código para verificarlo y después eliges tu contraseña.",
          "In the official TeleLatino app, sign up with your email: you get a code to verify it, then you choose your password."),
      ] }],
    },
    {
      type: "Card", key: "signin", children: [{ type: "Column", padding: 16, gap: 8, children: [
        t("2 · Entra con esa cuenta", "2 · Sign in with that account", { style: "h3" }),
        t("Kino guarda la sesión y vuelve a entrar sola cuando vence.", "Kino keeps the session and signs in again on its own when it expires.", { color: "muted" }),
        { type: "ElevatedButton", key: "goLogin", icon: "person", labelText: "Ya tengo cuenta", labelTextEn: "I have an account", onPressed: "toLogin" },
      ] }],
    },
  ]);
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
    type: "Form", key: "login", onSubmitted: "login", children: [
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

function accountPage(a) {
  const session = a.tokenExp
    ? [`Sesión iniciada el ${fmtDate(a.loginAt)}. Vale hasta el ${fmtDate(a.tokenExp)} y se renueva sola.`,
       `Signed in on ${fmtDate(a.loginAt)}. Valid until ${fmtDate(a.tokenExp)}, renewed on its own.`]
    : [`Sesión iniciada el ${fmtDate(a.loginAt)}. Se renueva sola si el portal la cierra.`,
       `Signed in on ${fmtDate(a.loginAt)}. Renewed on its own if the portal closes it.`];
  return page(bar("Mi cuenta", "My account", closeBtn), [
    {
      type: "Card", key: "account", children: [{ type: "Column", padding: 16, gap: 8, children: [
        { type: "ListTile", key: "who", leading: { type: "Icon", name: "person" }, title: a.email, subtitle: "Cuenta de TeleLatino", subtitleEn: "TeleLatino account" },
        membership(a),
        t(session[0], session[1], { color: "muted" }),
      ] }],
    },
    { type: "ElevatedButton", key: "catalog", icon: "movie", labelText: "Ver películas y series", labelTextEn: "Browse movies and series", onPressed: { close: true } },
    { type: "Button", variant: "secondary", key: "switch", icon: "sync", labelText: "Cambiar de cuenta", labelTextEn: "Switch account", onPressed: "toLogin" },
    { type: "TextButton", key: "logout", icon: "lock", labelText: "Cerrar sesión", labelTextEn: "Sign out", onPressed: "logout" },
  ]);
}

export async function screen({ state, route }) {
  if (route && route.name === "login") return loginPage(state);
  if (!state.ready) {
    return page(bar("TeleLatino", "TeleLatino", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  }
  if (state.loadError) {
    return page(bar("TeleLatino", "TeleLatino", closeBtn), [
      { type: "MaterialBanner", role: "error", title: "Sin conexión con TeleLatino", titleEn: "Cannot reach TeleLatino", text: state.loadError },
      { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" },
    ]);
  }
  return state.account ? accountPage(state.account) : welcome();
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
  try {
    return { state: { ready: true, loadError: null, account: await account() } };
  } catch (e) {
    return { state: { ready: true, account: null, loadError: errorText(e) } };
  }
}

export async function screenEvent({ name, value }) {
  switch (name) {
    case "open":
    case "retry":
      return load();
    case "toLogin":
      return { state: { loginError: null }, route: { push: "login" } };
    case "back":
      return { route: { pop: true } };
    case "login": {
      const email = String((value && value.email) || "").trim();
      const password = String((value && value.password) || "");
      try {
        const acc = await signIn(email, password);
        return {
          config: { email, password },
          state: { ready: true, loadError: null, loginError: null, account: acc },
          route: { pop: true },
          toast: "Sesión iniciada",
          toastEn: "Signed in",
        };
      } catch (e) {
        return { state: { loginError: errorText(e) } };
      }
    }
    case "logout":
      resetSession();
      return { config: { email: null, password: null }, state: { account: null }, toast: "Sesión cerrada", toastEn: "Signed out" };
    default:
      return null;
  }
}
