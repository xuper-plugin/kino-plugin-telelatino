// Pantalla del plugin: sin cuenta (o con la prueba vencida) pide registro o login; con cuenta es el Home.
// Rutas: "main" (bienvenida o Home), "register" (correo → código → contraseña), "login" (correo+contraseña)
// y "settings" (cuenta, cambiar de cuenta, cerrar sesión). Registro y login escriben email/password con `config`.
import { account, signIn, resetSession, sendEmailCode, validateCode, registerByEmail, membershipExpired } from "./auth.js";
import { home } from "./catalog.js";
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

function homePage(state) {
  const rows = Array.isArray(state.home) ? state.home : null;
  const children = [];
  if (state.homeError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar el catálogo", titleEn: "Could not load the catalog", text: state.homeError });
    children.push({ type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" });
  } else if (!rows) {
    for (let i = 0; i < 3; i++) children.push({ type: "Skeleton", key: "sk" + i, shape: "card" });
  } else if (!rows.length) {
    children.push(t("No hay títulos por ahora", "No titles for now", { color: "muted" }));
  } else {
    const hero = rows.flatMap((r) => r.items).find((i) => i.poster);
    if (hero) {
      children.push({
        type: "heroCard", key: "hero", title: hero.title, ...(hero.overview ? { text: hero.overview.slice(0, 300) } : {}),
        image: hero.backdrop || hero.poster,
        buttons: [{ type: "ElevatedButton", labelText: "Ver", labelTextEn: "Watch", onPressed: { go: { title: { ref: hero.ref, kind: hero.kind } } } }],
      });
    }
    for (const r of rows) children.push({ type: "titleRail", key: "row-" + r.id, title: r.title, items: r.items, ref: r.ref });
  }
  return {
    type: "Scaffold",
    appBar: { ...bar("TeleLatino", "TeleLatino", closeBtn), actions: [{ type: "IconButton", icon: "settings", labelText: "Configuración", labelTextEn: "Settings", onPressed: "toSettings" }] },
    body: { type: "SingleChildScrollView", children: [{ type: "Column", gap: 16, children }] },
  };
}

// Lo que la pantalla dibuja del catálogo, para no pasar el tope de 64 KB del estado.
function slimHome(rows) {
  const hero = rows.flatMap((r) => r.items).find((i) => i.poster);
  return rows.map((r) => ({
    id: r.id, title: r.title, ref: r.ref,
    items: r.items.slice(0, 15).map((i) => ({
      id: i.id, ref: i.ref, title: i.title, kind: i.kind, poster: i.poster, year: i.year,
      ...(i === hero ? { backdrop: i.backdrop, overview: String(i.overview || "").slice(0, 300) } : {}),
    })),
  }));
}

async function loadHome() {
  try {
    return { home: slimHome(await home()), homeError: null };
  } catch (e) {
    return { home: null, homeError: errorText(e) };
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

export async function screen({ state, route }) {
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
  return state.account ? homePage(state) : welcome(state.expired);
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
    const acc = await account();
    if (!acc) return { state: { ready: true, loadError: null, account: null, expired: false, home: null, homeError: null } };
    if (membershipExpired(acc)) return { state: { ready: true, loadError: null, account: null, expired: true, home: null, homeError: null } };
    return { state: { ready: true, loadError: null, account: acc, expired: false, ...(await loadHome()) } };
  } catch (e) {
    return { state: { ready: true, account: null, loadError: errorText(e) } };
  }
}

const signedOut = (toast, toastEn) => {
  resetSession();
  return { config: { email: null, password: null }, state: { account: null, home: null, homeError: null }, route: { pop: true }, toast, toastEn };
};

export async function screenEvent({ name, value }) {
  switch (name) {
    case "open":
    case "retry":
      return load();
    case "toLogin":
      return { state: { loginError: null }, route: { push: "login" } };
    case "toRegister":
      return { state: { registerEmail: null, codeValidated: false, codeError: null, registerError: null }, route: { push: "register" } };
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
    case "toSettings":
      return { route: { push: "settings" } };
    default:
      return null;
  }
}
