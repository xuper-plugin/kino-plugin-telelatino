// Firma sign_o3 del portal TeleLatino: MD5 TWEAKEADO (4 constantes K alteradas + ronda 1 permutada + salt de 21 bytes).
// Puro y autosuficiente a propósito: corre en el carril restringido sign() del SDK (sin kino.*, sin red, sin storage).
// Las tablas (K, ROUND1, SALT) no viven aquí: llegan en `o3` desde el vault, vía el signContext que arma resolve().
const S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const hexBytes = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));

export function sign_o3(token, ms, o3) {
  const K = o3.k, SALT = hexBytes(o3.salt);
  const G = [];
  for (let i = 0; i < 64; i++) {
    G.push(i < 16 ? o3.round1[i] : i < 32 ? (5 * i + 1) % 16 : i < 48 ? (3 * i + 5) % 16 : (7 * i) % 16);
  }
  // La cadena firmada es siempre ASCII (token = MD5 hex, ms numérico), así que charCodeAt da el byte UTF-8 directo.
  const str = "token=" + token + "&sign2_method=sign_o3&instance=0&start_moment=" + ms;
  const length = str.length + SALT.length;
  const padded = new Uint8Array(Math.ceil((length + 9) / 64) * 64);
  for (let i = 0; i < str.length; i++) padded[i] = str.charCodeAt(i) & 0xff;
  padded.set(SALT, str.length);
  padded[length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, (length * 8) >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(length / 0x20000000), true);

  const st = new Uint32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]);
  for (let off = 0; off < padded.length; off += 64) {
    let a = st[0], b = st[1], c = st[2], d = st[3];
    for (let i = 0; i < 64; i++) {
      let f;
      if (i < 16) f = (b & c) | (~b & d);
      else if (i < 32) f = (d & b) | (~d & c);
      else if (i < 48) f = b ^ c ^ d;
      else f = c ^ (b | ~d);
      const w = dv.getUint32(off + 4 * G[i], true);
      const sum = (f + a + K[i] + w) >>> 0;
      const sh = S[i];
      const r = (sum << sh) | (sum >>> (32 - sh));
      a = d; d = c; c = b; b = (b + r) >>> 0;
    }
    st[0] += a; st[1] += b; st[2] += c; st[3] += d;
  }
  const out = new DataView(new ArrayBuffer(16));
  for (let i = 0; i < 4; i++) out.setUint32(4 * i, st[i], true);
  const u = new Uint8Array(out.buffer);
  let hex = "";
  for (let i = 0; i < 16; i++) hex += u[i].toString(16).padStart(2, "0");
  return hex;
}

// Carril sign() del SDK (apiVersion 6): Kino lo llama antes de CADA petición HLS (playlist y segmentos) y recalcula
// el Content-Auth con la hora de ese momento. token, authBase y o3 llegan en el signContext que arma resolve().
export function sign({ context }) {
  const { token, authBase, o3 } = JSON.parse(context);
  if (!o3) throw new Error("sign_o3: faltan las tablas (o3) en el contexto");
  const ms = Date.now();
  return {
    headers: {
      "Content-Auth": authBase + "&sign2_method=sign_o3&instance=0&start_moment=" + ms + "&sign2=" + sign_o3(token, ms, o3),
    },
  };
}
