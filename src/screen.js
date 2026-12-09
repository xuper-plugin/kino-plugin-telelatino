// Pantalla del plugin: primero la cuenta (registro o login), antes que el catálogo.
// Rutas: "main" (bienvenida o mi cuenta), "register" (correo → código+contraseña) y
// "login" (correo+contraseña). Ambas escriben email/password con `config`.
import { account, signIn, resetSession, sendEmailCode, validateCode, registerByEmail } from "./auth.js";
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
      type: "Form", key: "register", onSubmitted: "register", children: [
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
  if (route && route.name === "register") return registerPage(state);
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
          state: { ready: true, loadError: null, registerEmail: null, codeValidated: false, registerError: null, account: acc },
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
