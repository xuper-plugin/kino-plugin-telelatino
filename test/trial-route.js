// Rutas del trial anónimo (v3/snToken → v8/active → v2/getFree → v9/getAuthInfo; refresco v5/heartbeat) para los fakes de fetch.
const AUTH = { remainingDays: 3, authInfoList: [{ status: "1", invalidTime: "2099-01-01 00:00:00" }] };
export const epOf = (url) => String(url).split("/api/portalCore/")[1] || String(url);
export function trialRoute(ep, calls = 0) {
  switch (ep) {
    case "v3/snToken": return { returnCode: "0", data: { snToken: "SNT" } };
    case "v8/active": return { returnCode: "0", data: { userToken: "TOK" + calls, userId: "U1", getFreeAuthFlag: "yes", ...AUTH } };
    case "v2/getFree": return { returnCode: "0", data: {} };
    case "v9/getAuthInfo": return { returnCode: "0", data: AUTH };
    case "v5/heartbeat": return { returnCode: "0", data: { userToken: "TOK", availableTime: 28800 } };
    default: return null;
  }
}
// fetch falso: `extra(ep, url)` responde lo demás (catálogo, vod…); registra los endpoints en f.seen.
export function fakeFetch(extra = () => ({ returnCode: "0", data: {} })) {
  const f = async (url) => {
    f.calls++;
    const ep = epOf(url);
    f.seen.push(ep);
    const body = trialRoute(ep, f.calls) || extra(ep, url);
    return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
  };
  f.calls = 0;
  f.seen = [];
  return f;
}
