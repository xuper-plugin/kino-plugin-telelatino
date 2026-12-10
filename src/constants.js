export const PORTAL_HOST = "dcs.xifhzu.com";
export const PORTAL_HOST_SPARE = "dcs.dfhlnb.com";

// Las credenciales las pone la persona en el formulario de Ajustes del plugin
// (kino.config.get("email") / get("password")); no se embeben cuentas.
// El resto de constantes del protocolo (salt, cripto, device, firma) viven en el vault de Kino: ver consts.js.

// El prefijo magispro_ es del backend compartido (verificado contra latinotvod), no un error.
export const VOD_SECTIONS = ["magispro_Recommend", "magispro_moviestv", "magispro_seriestv"];
export const FEATURED_CODES = ["latinotvod_featured01", "latinotvod_featured02", "latinotvod_featured03", "latinotvod_featured04", "latinotvod_featured05"];
