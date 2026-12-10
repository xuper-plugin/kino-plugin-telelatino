// Firma sign_o3 del portal TeleLatino: MD5 TWEAKEADO (4 constantes K alteradas + ronda 1 permutada + salt de 21 bytes).
// Puro y autosuficiente a propósito: corre en el carril restringido sign() del SDK (sin kino.*, sin red, sin storage).
// Port de telelatino/probe_signed_m3u8.py; las constantes están verificadas contra 2 vectores reales (self-check abajo).
const K = [
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
  0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
  0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
  0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
  0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
  0x289b7ec6, 0xeaa127fa, 0xd46f3085, 0x04881d05, 0xd9d4d039, 0xe6bd99e5, 0x1fa27cf8, 0xc4ac5665,
  0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffecc47d, 0x85845dd1,
  0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2da7d2bb, 0xeb86d391,
];
const S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const ROUND1 = [10, 11, 12, 13, 14, 15, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5];
const G = [];
for (let i = 0; i < 64; i++) {
  G.push(i < 16 ? ROUND1[i] : i < 32 ? (5 * i + 1) % 16 : i < 48 ? (3 * i + 5) % 16 : (7 * i) % 16);
}
const SALT = Uint8Array.of(
  0x73, 0x61, 0x6c, 0x74, 0x33, 0x33, 0x33, 0x33, 0x3d, 0x34, 0x98,
  0x0d, 0x0a, 0x15, 0x32, 0xc9, 0xc3, 0x82, 0x17, 0x08, 0xc0,
);

export function sign_o3(token, ms) {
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

// Self-check: 2 vectores reales (token+start_moment -> sign2). Si fallan, el módulo NO carga: mejor romper al inicio
// que firmar mal y dar 401 en el CDN. (Validado también fuera del plugin con node.)
for (const v of [[1796768147952, "68c95c74cd2e04b29ddd9e605e0bb404"], [1796768272144, "8515f5fb4773c00653deea9d21e6812a"]]) {
  if (sign_o3("40a687a2de68f1511d38345e3c7d9272", v[0]) !== v[1]) {
    throw new Error("sign_o3: vector de prueba " + v[0] + " no coincide");
  }
}

// Carril sign() del SDK (apiVersion 6): Kino lo llama antes de CADA petición HLS (playlist y segmentos) y recalcula
// el Content-Auth con la hora de ese momento. token y authBase llegan en el signContext que arma resolve().
export function sign({ context }) {
  const { token, authBase } = JSON.parse(context);
  const ms = Date.now();
  return {
    headers: {
      "Content-Auth": authBase + "&sign2_method=sign_o3&instance=0&start_moment=" + ms + "&sign2=" + sign_o3(token, ms),
    },
  };
}
