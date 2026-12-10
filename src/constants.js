export const PORTAL_HOST = "dcs.xifhzu.com";
export const PORTAL_HOST_SPARE = "dcs.dfhlnb.com";
export const PORTAL_CODE = "latinotvod";

export const APK = "com.spanish.latinotvod";
export const APK_VER = "54608";
export const SPKG_VER = "15";

export const DEVICE = {
  appLanguage: "en",
  cpu: "arm64-v8a",
  hardwareInfo: "qcom",
  loginType: "3",
  model: "Samsung Galaxy A54",
  product: "a54xq",
  apkVersion: "54608",
  appId: "com.spanish.latinotvod",
  portalCode: "latinotvod",
  sysVersion: "15",
};

// Las credenciales las pone la persona en el formulario de Ajustes del plugin
// (kino.config.get("email") / get("password")); no se embeben cuentas.
// Salt del password (hardcodeado en el app, nb.j.c): v8/login.password = md5(pwd+PWD_SALT),
// y también sn = md5(snToken+PWD_SALT). Verificado en vivo (no "cloudstream", que era de otro portal).
export const PWD_SALT = "ntFT65w6itH!lHCPw7D=@qnsFC5adD28";
export const EDC005_HEX = "edc005119b59a57f36fc3e045c9105f8c3582653c4546d557beb3a0d59c67735";
export const B64_ALPHABET = "jWB7YtC3n9iXbEkUcJl1VxF4STpQoOIaRmh2M-efAgLwPqGr6uyD5vNsdH_Kz0Z8";

// Opaque portal cookie-crypto constant; keep verbatim.
export const PORTAL_COOKIE_HEADERS = "Content-type: application/json;charset=utf-8\r\napkVer: 70409\r\nspkgVer: 2023-03-07 12:22:37_31_12_\r\napk: com.android.mgsandroid\r\nCache-Control: no-store\r\n";

// El prefijo magispro_ es del backend compartido (verificado contra latinotvod), no un error.
export const VOD_SECTIONS = ["magispro_Recommend", "magispro_moviestv", "magispro_seriestv"];
export const FEATURED_CODES = ["latinotvod_featured01", "latinotvod_featured02", "latinotvod_featured03", "latinotvod_featured04", "latinotvod_featured05"];
