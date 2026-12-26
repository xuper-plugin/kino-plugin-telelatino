var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
  var noBuf = !buf, fst = st.i;
  var resize = noBuf || fst != 2;
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  if (!sl || final && !lm)
    return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t4 = s + l;
        if (t4 > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t4, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t4 * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final && (resize || bt < buf.length));
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var gzs = function(d) {
  if (d[0] != 31 || d[1] != 139 || d[2] != 8)
    err(6, "invalid gzip data");
  var flg = d[3];
  var st = 10;
  if (flg & 4)
    st += (d[10] | d[11] << 8) + 2;
  for (var zs = (flg >> 3 & 1) + (flg >> 4 & 1); zs > 0; zs -= !d[st++])
    ;
  return st + (flg & 2);
};
var gzl = function(d) {
  var l = d.length;
  return (d[l - 4] | d[l - 3] << 8 | d[l - 2] << 16 | d[l - 1] << 24) >>> 0;
};
function gunzipSync(data, opts) {
  var st = gzs(data), sc = data.length - st - 8, su = gzl(data);
  if (sc < 0 || su > sc * 1032)
    err(6, "invalid gzip data");
  return inflt(data.subarray(st, -8), { i: 2 }, opts && opts.out || new u8(su), opts && opts.dictionary);
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}

// node_modules/@noble/hashes/_u64.js
var fromNumH = (n) => n / 2 ** 32 | 0;
var fromNumL = (n) => n >>> 0;
function setU64FromNum(view, byteOffset, n, isLE2) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view.setUint32(byteOffset, isLE2 ? l : h, isLE2);
  view.setUint32(byteOffset + 4, isLE2 ? h : l, isLE2);
}

// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle = (title) => title ? `"${title}" ` : "";
function anumber(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abool(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message2 = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message2);
  throw new RangeError(message2);
}
function aexists(instance, checkFinished = true) {
  if (checkFinished !== true && checkFinished !== false)
    throw new TypeError('"checkFinished" expected boolean, got type=' + typeof checkFinished);
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function createView(arr2) {
  return new DataView(arr2.buffer, arr2.byteOffset, arr2.byteLength);
}
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i2) => i2.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  const batch = [];
  let hex = "";
  for (const byte of bytes) {
    batch.push(hexes[byte]);
    if (batch.length === 4096) {
      hex += batch.join("");
      batch.length = 0;
    }
  }
  return hex + batch.join("");
}
function asciiToBase16(ch) {
  return ch >= 48 && ch <= 57 ? ch - 48 : ch >= 65 && ch <= 70 ? ch - (65 - 10) : ch >= 97 && ch <= 102 ? ch - (97 - 10) : void 0;
}
function hexToBytes(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  if (hasHexBuiltin) {
    try {
      return Uint8Array.fromHex(hex);
    } catch (error) {
      if (error instanceof SyntaxError)
        throw new RangeError(error.message);
      throw error;
    }
  }
  const hl = hex.length;
  const al = hl / 2;
  if (hl % 2)
    throw new RangeError("hex string expected, got unpadded hex of length " + hl);
  const array = new Uint8Array(al);
  for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
    const n1 = asciiToBase16(hex.charCodeAt(hi));
    const n2 = asciiToBase16(hex.charCodeAt(hi + 1));
    if (n1 === void 0 || n2 === void 0) {
      const char = hex[hi] + hex[hi + 1];
      throw new RangeError('hex string expected, got non-hex character "' + char + '" at index ' + hi);
    }
    array[ai] = n1 * 16 + n2;
  }
  return array;
}
function _initHasher(hashC, hashCons, info) {
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  if (info)
    Object.assign(hashC, info);
  return Object.freeze(hashC);
}
function _createHasher(hashCons, info) {
  const hashC = (msg, opts) => {
    const h = hashCons(opts);
    try {
      return h.update(msg).digest();
    } catch (error) {
      h.destroy();
      throw error;
    }
  };
  return _initHasher(hashC, hashCons, info);
}
function randomBytes(bytesLength = 32) {
  anumber(bytesLength, "bytesLength");
  const cr = typeof globalThis === "object" ? globalThis.crypto : null;
  if (typeof cr?.getRandomValues !== "function")
    throw new Error("crypto.getRandomValues must be defined");
  if (bytesLength > 65536)
    throw new RangeError(`"bytesLength" expected <= 65536, got ${bytesLength}`);
  return cr.getRandomValues(new Uint8Array(bytesLength));
}

// node_modules/@noble/hashes/_md.js
var HashMD = class {
  constructor(blockLen, outputLen, padOffset, isLE2) {
    __publicField(this, "blockLen");
    __publicField(this, "outputLen");
    __publicField(this, "canXOF", false);
    __publicField(this, "padOffset");
    __publicField(this, "isLE");
    // For partial updates less than block size
    __publicField(this, "buffer");
    __publicField(this, "view");
    __publicField(this, "finished", false);
    __publicField(this, "length", 0);
    __publicField(this, "pos", 0);
    __publicField(this, "destroyed", false);
    anumber(blockLen, "blockLen");
    anumber(outputLen, "outputLen");
    anumber(padOffset, "padOffset");
    abool(isLE2, "isLE");
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE2;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        if (len - pos < 2 * blockLen && data.byteLength - pos >= blockLen) {
          buffer.set(len === blockLen ? data : data.subarray(pos, pos + blockLen));
          this.process(view, 0);
          buffer.fill(0);
          pos += blockLen;
          processed = true;
          continue;
        }
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE: isLE2 } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum(view, blockLen - 8, this.length * 8, isLE2);
    this.process(view, 0);
    this.roundClean();
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i2 = 0, p = 0; i2 < outLen; i2++, p += 4) {
      const w = state[i2];
      if (isLE2) {
        out[p] = w;
        out[p + 1] = w >>> 8;
        out[p + 2] = w >>> 16;
        out[p + 3] = w >>> 24;
      } else {
        out[p] = w >>> 24;
        out[p + 1] = w >>> 16;
        out[p + 2] = w >>> 8;
        out[p + 3] = w;
      }
    }
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};

// node_modules/@noble/curves/utils.js
function aarray(item, title, inner = () => {
}) {
  if (!Array.isArray(item))
    throw new TypeError(`"${title}" expected array, got type=${typeof item}`);
  for (let i2 = 0; i2 < item.length; i2++)
    inner(item[i2], `${title}[${i2}]`);
  return item;
}
var abytes2 = (value, length, title) => abytes(value, length, title);
var anumber2 = anumber;
function aobject(value, title = "object") {
  if (value === null || typeof value !== "object" || Array.isArray(value) || ArrayBuffer.isView(value) || Object.prototype.toString.call(value) !== "[object Object]")
    throw new TypeError(title === "object" ? "expected valid options object" : `"${title}" expected object, got type=${typeof value}`);
  return value;
}
var hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function _getOwnOption(options, key) {
  const o = options;
  if (hasOwn(o, key))
    return options[key];
  if (!(key in o))
    return void 0;
  for (let p = Object.getPrototypeOf(o); p !== null; p = Object.getPrototypeOf(p)) {
    if (!hasOwn(p, key))
      continue;
    if (p === Object.prototype)
      return void 0;
    throw new TypeError(`param "${String(key)}" is invalid: expected own property`);
  }
  return void 0;
}
function afunction(value, title) {
  if (typeof value !== "function")
    throw new TypeError(`"${title}" is invalid: expected function, got ${typeof value}`);
  return value;
}
var bytesToHex2 = bytesToHex;
var hexToBytes2 = (hex) => hexToBytes(hex);
var isBytes2 = isBytes;
var randomBytes2 = (bytesLength) => randomBytes(bytesLength);
var _0n = /* @__PURE__ */ BigInt(0);
var _1n = /* @__PURE__ */ BigInt(1);
var atitle2 = (title) => title ? `"${title}" ` : "";
function abool2(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle2(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function abignumber(n) {
  if (typeof n === "bigint") {
    if (!isPosBig(n))
      throw new RangeError("positive bigint expected, got " + n);
  } else
    anumber2(n);
  return n;
}
function asafenumber(value, title = "") {
  if (typeof value !== "number") {
    const prefix = title && `"${title}" `;
    throw new TypeError(prefix + "expected number, got type=" + typeof value);
  }
  if (!Number.isSafeInteger(value)) {
    const prefix = title && `"${title}" `;
    throw new RangeError(prefix + "expected safe integer, got " + value);
  }
}
function hexToNumber(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  return hex === "" ? _0n : BigInt("0x" + hex);
}
function bytesToNumberBE(bytes) {
  return hexToNumber(bytesToHex(bytes));
}
function bytesToNumberLE(bytes) {
  return hexToNumber(bytesToHex(copyBytes(abytes(bytes)).reverse()));
}
function numberToBytesBE(n, len) {
  anumber(len);
  if (len === 0)
    throw new Error("zero output length is invalid");
  n = abignumber(n);
  const expectedLen = len * 2;
  const hex = n.toString(16);
  if (hex.length > expectedLen)
    throw new RangeError("number is too large");
  return hexToBytes(hex.padStart(expectedLen, "0"));
}
function numberToBytesLE(n, len) {
  return numberToBytesBE(n, len).reverse();
}
function copyBytes(bytes) {
  return Uint8Array.from(abytes2(bytes));
}
function isPosBig(n) {
  return typeof n === "bigint" && _0n <= n;
}
function inRange(n, min, max2) {
  return isPosBig(n) && isPosBig(min) && isPosBig(max2) && min <= n && n < max2;
}
function aInRange(title, n, min, max2) {
  if (!inRange(n, min, max2))
    throw new RangeError("expected valid " + title + ": " + min + " <= n < " + max2 + ", got " + n);
}
function bitLen(n) {
  if (n < _0n)
    throw new Error("expected non-negative bigint, got " + n);
  return n === _0n ? 0 : n.toString(2).length;
}
var bitMask = (n) => {
  anumber2(n, "n");
  return (_1n << BigInt(n)) - _1n;
};
function validateObject(object, fields = {}, optFields = {}, title = "object") {
  aobject(object, title);
  aobject(fields, "fields");
  aobject(optFields, "optFields");
  function checkField(fieldName, expectedType, isOpt) {
    const label = title === "object" ? `param "${String(fieldName)}"` : `"${title}.${String(fieldName)}"`;
    let val;
    if (!isOpt && expectedType === "function") {
      val = object[fieldName];
    } else {
      try {
        val = _getOwnOption(object, fieldName);
      } catch {
        throw new TypeError(`${label} is invalid: expected own property`);
      }
    }
    if (isOpt && val === void 0)
      return;
    const current = typeof val;
    if (current !== expectedType || val === null)
      throw new TypeError(`${label} is invalid: expected ${expectedType}, got ${current}`);
  }
  const iter = (f, isOpt) => Object.entries(f).forEach(([k, v]) => checkField(k, v, isOpt));
  iter(fields, false);
  iter(optFields, true);
}

// node_modules/@noble/curves/abstract/modular.js
var _0n2 = /* @__PURE__ */ BigInt(0);
var _1n2 = /* @__PURE__ */ BigInt(1);
var _2n = /* @__PURE__ */ BigInt(2);
var _3n = /* @__PURE__ */ BigInt(3);
var _4n = /* @__PURE__ */ BigInt(4);
var _5n = /* @__PURE__ */ BigInt(5);
var _7n = /* @__PURE__ */ BigInt(7);
var _8n = /* @__PURE__ */ BigInt(8);
var _9n = /* @__PURE__ */ BigInt(9);
var _15n = /* @__PURE__ */ BigInt(15);
var _16n = /* @__PURE__ */ BigInt(16);
var POW_WINDOWED_MIN = /* @__PURE__ */ BigInt("0x10000000000000000");
function mod(a, b) {
  if (b <= _0n2)
    throw new Error("mod: expected positive modulus, got " + b);
  const result = a % b;
  return result >= _0n2 ? result : b + result;
}
function pow(num, power, modulo) {
  if (modulo <= _1n2)
    throw new Error("pow: expected modulus > 1, got " + modulo);
  if (typeof power !== "bigint")
    throw new TypeError("invalid exponent: expected bigint, got " + typeof power);
  if (power < _0n2)
    throw new Error("invalid exponent, negatives unsupported");
  if (power === _0n2)
    return _1n2;
  if (power === _1n2)
    return num;
  let d = num % modulo;
  if (d < _0n2)
    d += modulo;
  if (power < POW_WINDOWED_MIN) {
    let p2 = _1n2;
    while (power > _0n2) {
      if (power & _1n2)
        p2 = p2 * d % modulo;
      d = d * d % modulo;
      power >>= _1n2;
    }
    return p2;
  }
  const digits = [];
  while (power > _0n2) {
    digits.push(Number(power & _15n));
    power >>= _4n;
  }
  const table = new Array(16);
  table[0] = _1n2;
  table[1] = d;
  for (let i2 = 2; i2 < 16; i2++)
    table[i2] = table[i2 - 1] * d % modulo;
  let p = table[digits[digits.length - 1]];
  for (let w = digits.length - 2; w >= 0; w--) {
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    p = p * p % modulo;
    const digit = digits[w];
    if (digit !== 0)
      p = p * table[digit] % modulo;
  }
  return p;
}
function pow2(x2, power, modulo) {
  if (modulo <= _1n2)
    throw new Error("pow2: expected modulus > 1, got " + modulo);
  if (power < _0n2)
    throw new Error("pow2: expected non-negative exponent, got " + power);
  let res = x2;
  while (power-- > _0n2) {
    res *= res;
    res %= modulo;
  }
  return res;
}
function invert(number, modulo) {
  if (number === _0n2)
    throw new Error("invert: expected non-zero number");
  if (modulo <= _1n2)
    throw new Error("invert: expected modulus > 1, got " + modulo);
  let a = mod(number, modulo);
  let b = modulo;
  let x2 = _0n2, u = _1n2;
  while (a !== _0n2) {
    const q = b / a;
    const r = b - a * q;
    const m = x2 - u * q;
    b = a, a = r, x2 = u, u = m;
  }
  const gcd = b;
  if (gcd !== _1n2)
    throw new Error("invert: does not exist");
  return mod(x2, modulo);
}
function assertIsSquare(Fp, root, n) {
  const F = Fp;
  if (!F.eql(F.sqr(root), n))
    throw new Error("Cannot find square root");
}
function aoddModulus(order, fnName) {
  if ((order & _1n2) === _0n2)
    throw new Error(fnName + ": expected odd modulus, got " + order);
}
function sqrt3mod4(Fp, n) {
  const F = Fp;
  const p1div4 = (F.ORDER + _1n2) / _4n;
  const root = F.pow(n, p1div4);
  assertIsSquare(F, root, n);
  return root;
}
function sqrt5mod8(Fp, n) {
  const F = Fp;
  const p5div8 = (F.ORDER - _5n) / _8n;
  const n2 = F.mul(n, _2n);
  const v = F.pow(n2, p5div8);
  const nv = F.mul(n, v);
  const i2 = F.mul(F.mul(nv, _2n), v);
  const root = F.mul(nv, F.sub(i2, F.ONE));
  assertIsSquare(F, root, n);
  return root;
}
function sqrt9mod16(P) {
  const Fp_ = Field(P);
  const tn = tonelliShanks(P);
  const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
  const c2 = tn(Fp_, c1);
  const c3 = tn(Fp_, Fp_.neg(c1));
  const c4 = (P + _7n) / _16n;
  return ((Fp, n) => {
    const F = Fp;
    let tv1 = F.pow(n, c4);
    let tv2 = F.mul(tv1, c1);
    const tv3 = F.mul(tv1, c2);
    const tv4 = F.mul(tv1, c3);
    const e1 = F.eql(F.sqr(tv2), n);
    const e2 = F.eql(F.sqr(tv3), n);
    tv1 = F.cmov(tv1, tv2, e1);
    tv2 = F.cmov(tv4, tv3, e2);
    const e3 = F.eql(F.sqr(tv2), n);
    const root = F.cmov(tv1, tv2, e3);
    assertIsSquare(F, root, n);
    return root;
  });
}
function tonelliShanks(P) {
  if (P < _3n)
    throw new Error("sqrt is not defined for small field");
  aoddModulus(P, "tonelliShanks");
  let Q = P - _1n2;
  let S2 = 0;
  while (Q % _2n === _0n2) {
    Q /= _2n;
    S2++;
  }
  let Z = _2n;
  const _Fp = Field(P);
  while (FpLegendre(_Fp, Z) === 1) {
    if (Z++ > 1e3)
      throw new Error("Cannot find square root: probably non-prime P");
  }
  if (S2 === 1)
    return sqrt3mod4;
  let cc = _Fp.pow(Z, Q);
  const Q1div2 = (Q + _1n2) / _2n;
  return function tonelliSlow(Fp, n) {
    const F = Fp;
    if (F.is0(n))
      return n;
    if (FpLegendre(F, n) !== 1)
      throw new Error("Cannot find square root");
    let M = S2;
    let c = F.mul(F.ONE, cc);
    let t4 = F.pow(n, Q);
    let R = F.pow(n, Q1div2);
    while (!F.eql(t4, F.ONE)) {
      if (F.is0(t4))
        throw new Error("Cannot find square root: probably non-prime P");
      let i2 = 1;
      let t_tmp = F.sqr(t4);
      while (!F.eql(t_tmp, F.ONE)) {
        i2++;
        t_tmp = F.sqr(t_tmp);
        if (i2 === M)
          throw new Error("Cannot find square root");
      }
      const exponent = _1n2 << BigInt(M - i2 - 1);
      const b = F.pow(c, exponent);
      M = i2;
      c = F.sqr(b);
      t4 = F.mul(t4, c);
      R = F.mul(R, b);
    }
    return R;
  };
}
function FpSqrt(P) {
  aoddModulus(P, "Fp.sqrt");
  if (P % _4n === _3n)
    return sqrt3mod4;
  if (P % _8n === _5n)
    return sqrt5mod8;
  if (P % _16n === _9n)
    return sqrt9mod16(P);
  return tonelliShanks(P);
}
var isNegativeLE = (num, modulo) => (mod(num, modulo) & _1n2) === _1n2;
var FIELD_FIELDS = [
  "create",
  "isValid",
  "is0",
  "neg",
  "inv",
  "sqrt",
  "sqr",
  "eql",
  "add",
  "sub",
  "mul",
  "pow",
  "div",
  "addN",
  "subN",
  "mulN",
  "sqrN"
];
function validateField(field) {
  aobject(field, "field");
  if (typeof field.ORDER !== "bigint")
    throw new TypeError('param "ORDER" is invalid: expected bigint, got ' + typeof field.ORDER);
  asafenumber(field.BYTES, "BYTES");
  asafenumber(field.BITS, "BITS");
  for (const name of FIELD_FIELDS)
    afunction(field[name], "field." + name);
  if (field.BYTES < 1 || field.BITS < 1)
    throw new Error("invalid field: expected BYTES/BITS > 0");
  if (field.ORDER <= _1n2)
    throw new Error("invalid field: expected ORDER > 1, got " + field.ORDER);
  return field;
}
function FpInvertBatch(Fp, nums, passZero = false) {
  validateField(Fp);
  aarray(nums, "nums");
  abool2(passZero, "passZero");
  const F = Fp;
  const inverted = new Array(nums.length).fill(passZero ? F.ZERO : void 0);
  const multipliedAcc = nums.reduce((acc, num, i2) => {
    if (F.is0(num))
      return acc;
    inverted[i2] = acc;
    return F.mul(acc, num);
  }, F.ONE);
  const invertedAcc = F.inv(multipliedAcc);
  nums.reduceRight((acc, num, i2) => {
    if (F.is0(num))
      return acc;
    inverted[i2] = F.mul(acc, inverted[i2]);
    return F.mul(acc, num);
  }, invertedAcc);
  return inverted;
}
function FpLegendre(Fp, n) {
  validateField(Fp);
  const F = Fp;
  aoddModulus(F.ORDER, "FpLegendre");
  const p1mod2 = (F.ORDER - _1n2) / _2n;
  const powered = F.pow(n, p1mod2);
  const yes = F.eql(powered, F.ONE);
  const zero = F.eql(powered, F.ZERO);
  const no = F.eql(powered, F.neg(F.ONE));
  if (!yes && !zero && !no)
    throw new Error("invalid Legendre symbol result");
  return yes ? 1 : zero ? 0 : -1;
}
function nLength(n, nBitLength) {
  if (nBitLength !== void 0)
    anumber2(nBitLength);
  if (n <= _0n2)
    throw new Error("invalid n length: expected positive n, got " + n);
  if (nBitLength !== void 0 && nBitLength < 1)
    throw new Error("invalid n length: expected positive bit length, got " + nBitLength);
  const bits2 = bitLen(n);
  if (nBitLength !== void 0 && nBitLength < bits2)
    throw new Error(`invalid n length: expected nBitLength (${nBitLength}) >= bitLen(n) (${bits2})`);
  const _nBitLength = nBitLength !== void 0 ? nBitLength : bits2;
  const nByteLength = Math.ceil(_nBitLength / 8);
  return { nBitLength: _nBitLength, nByteLength };
}
var FIELD_SQRT = /* @__PURE__ */ new WeakMap();
var _Field = class {
  constructor(ORDER, opts = {}) {
    __publicField(this, "ORDER");
    __publicField(this, "BITS");
    __publicField(this, "BYTES");
    __publicField(this, "isLE");
    __publicField(this, "ZERO", _0n2);
    __publicField(this, "ONE", _1n2);
    __publicField(this, "_lengths");
    __publicField(this, "_mod");
    if (ORDER <= _1n2)
      throw new Error("invalid field: expected ORDER > 1, got " + ORDER);
    let _nbitLength = void 0;
    this.isLE = false;
    validateObject(opts, {}, {
      BITS: "number",
      sqrt: "function",
      isLE: "boolean",
      allowedLengths: "object",
      modFromBytes: "boolean"
    });
    const BITS = _getOwnOption(opts, "BITS");
    const sqrt = _getOwnOption(opts, "sqrt");
    const isLE2 = _getOwnOption(opts, "isLE");
    const allowedLengths = _getOwnOption(opts, "allowedLengths");
    const modFromBytes = _getOwnOption(opts, "modFromBytes");
    if (typeof BITS === "number")
      _nbitLength = BITS;
    if (typeof sqrt === "function")
      Object.defineProperty(this, "sqrt", { value: sqrt, enumerable: true });
    if (typeof isLE2 === "boolean")
      this.isLE = isLE2;
    if (allowedLengths)
      this._lengths = Object.freeze(allowedLengths.slice());
    if (typeof modFromBytes === "boolean")
      this._mod = modFromBytes;
    const { nBitLength, nByteLength } = nLength(ORDER, _nbitLength);
    if (nByteLength > 2048)
      throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    this.ORDER = ORDER;
    this.BITS = nBitLength;
    this.BYTES = nByteLength;
    Object.freeze(this);
  }
  create(num) {
    return mod(num, this.ORDER);
  }
  isValid(num) {
    if (typeof num !== "bigint")
      throw new TypeError("invalid field element: expected bigint, got " + typeof num);
    return _0n2 <= num && num < this.ORDER;
  }
  is0(num) {
    return num === _0n2;
  }
  // is valid and invertible
  isValidNot0(num) {
    return !this.is0(num) && this.isValid(num);
  }
  isOdd(num) {
    return (num & _1n2) === _1n2;
  }
  neg(num) {
    return mod(-num, this.ORDER);
  }
  eql(lhs, rhs) {
    return lhs === rhs;
  }
  sqr(num) {
    return mod(num * num, this.ORDER);
  }
  add(lhs, rhs) {
    return mod(lhs + rhs, this.ORDER);
  }
  sub(lhs, rhs) {
    return mod(lhs - rhs, this.ORDER);
  }
  mul(lhs, rhs) {
    return mod(lhs * rhs, this.ORDER);
  }
  pow(num, power) {
    return pow(num, power, this.ORDER);
  }
  div(lhs, rhs) {
    return mod(lhs * invert(rhs, this.ORDER), this.ORDER);
  }
  // Same as above, but doesn't normalize
  sqrN(num) {
    return num * num;
  }
  addN(lhs, rhs) {
    return lhs + rhs;
  }
  subN(lhs, rhs) {
    return lhs - rhs;
  }
  mulN(lhs, rhs) {
    return lhs * rhs;
  }
  inv(num) {
    return invert(num, this.ORDER);
  }
  sqrt(num) {
    let sqrt = FIELD_SQRT.get(this);
    if (!sqrt)
      FIELD_SQRT.set(this, sqrt = FpSqrt(this.ORDER));
    return sqrt(this, num);
  }
  toBytes(num) {
    return this.isLE ? numberToBytesLE(num, this.BYTES) : numberToBytesBE(num, this.BYTES);
  }
  fromBytes(bytes, skipValidation = false) {
    abytes2(bytes);
    abool2(skipValidation, "skipValidation");
    const { _lengths: allowedLengths, BYTES, isLE: isLE2, ORDER, _mod: modFromBytes } = this;
    if (allowedLengths) {
      if (bytes.length < 1 || !allowedLengths.includes(bytes.length) || bytes.length > BYTES) {
        throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
      }
      const padded = new Uint8Array(BYTES);
      padded.set(bytes, isLE2 ? 0 : padded.length - bytes.length);
      bytes = padded;
    }
    if (bytes.length !== BYTES)
      throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
    let scalar = isLE2 ? bytesToNumberLE(bytes) : bytesToNumberBE(bytes);
    if (modFromBytes)
      scalar = mod(scalar, ORDER);
    if (!skipValidation) {
      if (!this.isValid(scalar))
        throw new Error("invalid field element: outside of range 0..ORDER");
    }
    return scalar;
  }
  // TODO: we don't need it here, move out to separate fn
  invertBatch(lst) {
    return FpInvertBatch(this, lst, true);
  }
  // We can't move this out because Fp6, Fp12 implement it
  // and it's unclear what to return in there.
  cmov(a, b, condition) {
    abool2(condition, "condition");
    return condition ? b : a;
  }
};
function Field(ORDER, opts = {}) {
  Object.freeze(_Field.prototype);
  return new _Field(ORDER, opts);
}

// node_modules/@noble/curves/abstract/curve.js
var _0n3 = /* @__PURE__ */ BigInt(0);
var _1n3 = /* @__PURE__ */ BigInt(1);
var _4n2 = /* @__PURE__ */ BigInt(4);
var BLIND_BYTES = 16;
var BLIND_BITS = 128;
var FW_WINDOW = 5;
var TABLE_BYTES_MAX = /* @__PURE__ */ (() => 2 ** 31)();
function validatePointCons(Point) {
  const pc = Point;
  if (typeof pc !== "function")
    throw new TypeError('"Point" expected constructor, got type=' + typeof Point);
  afunction(pc.fromAffine, "Point.fromAffine");
  afunction(pc.fromBytes, "Point.fromBytes");
  afunction(pc.fromHex, "Point.fromHex");
  aobject(pc.BASE, "Point.BASE");
  aobject(pc.ZERO, "Point.ZERO");
  validateField(pc.Fp);
  validateField(pc.Fn);
}
function normalizeZ(c, points) {
  validatePointCons(c);
  validateMSMPoints(points, c);
  const invertedZs = FpInvertBatch(c.Fp, points.map((p) => p.Z));
  return points.map((p, i2) => c.fromAffine(p.toAffine(invertedZs[i2])));
}
function validateW(W2, bits2, min = 1) {
  anumber2(W2, "windowSize");
  if (W2 < min || W2 > bits2)
    throw new RangeError("invalid window size, expected [" + min + ".." + bits2 + "], got W=" + W2);
}
function validateTableBytes(numPoints, fpBytes) {
  const bytes = numPoints * (4 * fpBytes + 128);
  if (bytes > TABLE_BYTES_MAX)
    throw new RangeError("invalid window size: table would need ~" + Math.ceil(bytes / 2 ** 20) + " MiB, max " + TABLE_BYTES_MAX / 2 ** 20 + " MiB");
}
function probeRandomBytes(randomBytes3, length) {
  if (randomBytes3 === void 0)
    return void 0;
  afunction(randomBytes3, "randomBytes");
  try {
    const probe = randomBytes3(length);
    if (!isBytes2(probe) || probe.length !== length)
      return void 0;
  } catch {
    return void 0;
  }
  return randomBytes3;
}
function validateMSMPoints(points, c) {
  aarray(points, "points");
  points.forEach((p, i2) => {
    if (!(p instanceof c))
      throw new Error("invalid point at index " + i2);
  });
}
function validateMSMScalars(scalars, field, maxScalar) {
  if (!Array.isArray(scalars))
    throw new Error("array of scalars expected");
  scalars.forEach((s, i2) => {
    const ok = maxScalar === void 0 ? field.isValid(s) : isPosBig(s) && s < maxScalar;
    if (!ok)
      throw new Error("invalid scalar at index " + i2);
  });
}
var pointWindowSizes = /* @__PURE__ */ new WeakMap();
function getWindowSize(P) {
  return pointWindowSizes.get(P) || 1;
}
function oddMultiples(p, size) {
  const dbl = p.double();
  const t4 = [p];
  for (let j = 1; j < size; j++)
    t4.push(t4[j - 1].add(dbl));
  return t4;
}
function wnafDigits(n, W2) {
  const size = 2 ** W2;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const d = [];
  while (n > _0n3) {
    let w = 0;
    if (n & _1n3) {
      w = Number(n & mask);
      if (w >= half)
        w -= size;
      n -= BigInt(w);
    }
    d.push(w);
    n >>= _1n3;
  }
  return d;
}
function signedWindowDigits(n, W2, windows) {
  const size = 2 ** W2;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const shiftBy = BigInt(W2);
  const d = [];
  for (let w = 0; w < windows; w++) {
    let v = Number(n & mask);
    n >>= shiftBy;
    if (v > half) {
      v -= size;
      n += _1n3;
    }
    d.push(v);
  }
  if (n !== _0n3)
    throw new Error("invalid wnaf");
  return d;
}
function wnafWalk(zero, tables, digits) {
  let max2 = 0;
  for (const d of digits)
    max2 = Math.max(max2, d.length);
  let acc = zero;
  for (let bit = max2 - 1; bit >= 0; bit--) {
    if (bit !== max2 - 1)
      acc = acc.double();
    for (let i2 = 0; i2 < digits.length; i2++) {
      const w = digits[i2][bit];
      if (w) {
        const item = tables[i2][Math.abs(w) - 1 >> 1];
        acc = acc.add(w < 0 ? item.negate() : item);
      }
    }
  }
  return acc;
}
var ScalarMultiplier = class {
  // Parametrized with a given Point class (not individual point)
  constructor(Point, randomBytes3) {
    __publicField(this, "Point");
    __publicField(this, "BASE");
    __publicField(this, "ZERO");
    __publicField(this, "randomBytes");
    __publicField(this, "wnafPrecomputes", /* @__PURE__ */ new WeakMap());
    __publicField(this, "baseCanBeBlinded");
    __publicField(this, "bits");
    validatePointCons(Point);
    this.randomBytes = probeRandomBytes(randomBytes3, BLIND_BYTES);
    this.Point = Point;
    this.BASE = Point.BASE;
    this.ZERO = Point.ZERO;
    this.bits = Point.Fn.BITS;
  }
  /**
   * Creates a signed fixed-window wNAF precomputation table: for every window w, the
   * multiples `[1..2^(W−1)]⋅2^(w⋅W)⋅P`, flattened. All doublings are baked into the table,
   * so cached multiplication is additions-only. `windows = ceil(bits/W) + 1`: the extra
   * window absorbs the final carry of signed-digit recoding.
   * For a 256-bit curve and W=6, the table is 44⋅32 = 1408 points.
   * @param point - Point instance
   * @param W - window size
   * @param bits - scalar bitlength the table must cover
   */
  buildWnafTable(point, W2, bits2) {
    const windows = Math.ceil(bits2 / W2) + 1;
    const half = 2 ** (W2 - 1);
    const comp = [];
    let base = point;
    for (let w = 0; w < windows; w++) {
      let acc = base;
      for (let i2 = 0; i2 < half; i2++) {
        comp.push(acc);
        acc = acc.add(base);
      }
      base = comp[comp.length - 1].double();
    }
    return { W: W2, bits: bits2, windows, comp };
  }
  /**
   * Implements ec multiplication using precomputed signed fixed-window wNAF tables.
   * Constant-time: fixed window count with one table addition per window — zero digits feed
   * the fake accumulator — and no doublings; the lookup scans the whole window slice.
   * Scalar bounds are validated by the public entry points ({@link ScalarMultiplier.mulCT},
   * {@link ScalarMultiplier.mulCTBlinded}, {@link ScalarMultiplier.mulUnsafe});
   * signedWindowDigits throws if `n` exceeds the table.
   * @returns real and fake (for const-time) points
   */
  wnafCachedCT(precomputes, n) {
    const { W: W2, windows, comp } = precomputes;
    const half = 2 ** (W2 - 1);
    const digits = signedWindowDigits(n, W2, windows);
    let p = this.ZERO;
    let f = this.BASE;
    for (let w = 0; w < windows; w++) {
      const digit = digits[w];
      const start = w * half;
      const idx3 = Math.abs(digit) - 1;
      let sel = comp[start];
      for (let i2 = 1; i2 < half; i2++)
        sel = i2 === idx3 ? comp[start + i2] : sel;
      const neg = sel.negate();
      if (digit === 0)
        f = f.add(comp[start]);
      else
        p = p.add(digit < 0 ? neg : sel);
    }
    return { p, f };
  }
  // Cache key is point identity plus (W, bits); at most two entries exist per point (public-width
  // `Fn.BITS` and blinded `Fn.BITS + BLIND_BITS`). Callers must not reuse the same point with
  // incompatible `transform(...)` layouts and expect a separate cache entry.
  getWnafPrecomputes(W2, point, bits2, transform) {
    let entries = this.wnafPrecomputes.get(point);
    let comp = entries?.find((entry) => entry.W === W2 && entry.bits === bits2);
    if (!comp) {
      comp = this.buildWnafTable(point, W2, bits2);
      if (typeof transform === "function")
        comp = { ...comp, comp: transform(comp.comp) };
      if (!entries) {
        entries = [];
        this.wnafPrecomputes.set(point, entries);
      }
      entries.push(comp);
    }
    return comp;
  }
  assertPoint(point) {
    if (!(point instanceof this.Point))
      throw new TypeError('"point" expected Point instance, got type=' + typeof point);
  }
  // Shared prologue of the constant-time entry points. Rejects scalar 0: in key/signature-style
  // callers a zero scalar means broken upstream plumbing, and concrete Points already reject it.
  // Uses inRange instead of Fn.isValidNot0: validateField() only certifies the arithmetic subset.
  validateMulInput(point, scalar) {
    this.assertPoint(point);
    if (!inRange(scalar, _1n3, this.Point.Fn.ORDER))
      throw new Error("invalid scalar");
  }
  // Constant-time dispatch shared by mulCT / mulCTBlinded. Un-precomputed points (W===1, e.g.
  // ECDH peer keys) skip building a throwaway cached table in favor of a small fixed-window
  // multiply. `n` must be < 2^bits.
  runCT(point, n, bits2, transform) {
    const W2 = getWindowSize(point);
    if (W2 === 1)
      return this.fixedWindowCT(point, n, bits2);
    return this.wnafCachedCT(this.getWnafPrecomputes(W2, point, bits2, transform), n);
  }
  mulCT(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    return this.runCT(point, scalar, this.bits, transform);
  }
  mulCTBlinded(point, scalar, transform) {
    this.validateMulInput(point, scalar);
    if (this.randomBytes === void 0)
      throw new Error("randomBytes is required for scalar blinding");
    const bits2 = this.Point.Fn.BITS + BLIND_BITS;
    const blind = this.randomBytes(BLIND_BYTES);
    if (!isBytes2(blind) || blind.length !== BLIND_BYTES)
      throw new Error("randomBytes returned invalid byte array");
    blind[0] = blind[0] & 63 | 128;
    const n = scalar + bytesToNumberBE(blind) * this.Point.Fn.ORDER;
    return this.runCT(point, n, bits2, transform);
  }
  /**
   * Constant-time multiplication `n*point` for an un-precomputed point, via a small fixed window.
   * A cached wNAF table only pays off when reused; a flat 2^FW_WINDOW table (`size-1` adds) is
   * far cheaper to build for a single use. The point-operation sequence is independent of `n`:
   * build the table, then per window exactly FW_WINDOW doublings, a data-oblivious scan over
   * every table entry, and one addition (adds the identity when the window digit is 0 — never
   * skipped).
   *
   * `n` must be `< 2^bits`. Assumes complete addition (adding the identity costs the same as any
   * add), which holds for the Weierstrass/Edwards point types used here. The table is left in
   * projective form (no normalizeZ): normalizing this small a table costs more than the
   * mixed-add savings it would buy for a single multiply.
   * @returns real point `p`; `f` duplicates it only to match {@link wnafCachedCT}'s return shape
   * (this path needs no fake accumulator — its op-count is already scalar-independent).
   */
  fixedWindowCT(point, n, bits2) {
    const W2 = FW_WINDOW;
    const size = 1 << W2;
    const mask = bitMask(W2);
    const table = new Array(size);
    table[0] = this.ZERO;
    for (let i2 = 1; i2 < size; i2++)
      table[i2] = table[i2 - 1].add(point);
    const windows = Math.ceil(bits2 / W2);
    let acc = this.ZERO;
    for (let window = windows - 1; window >= 0; window--) {
      if (window !== windows - 1)
        for (let d = 0; d < W2; d++)
          acc = acc.double();
      const digit = Number(n >> BigInt(window * W2) & mask);
      let sel = table[0];
      for (let i2 = 1; i2 < size; i2++)
        sel = i2 === digit ? table[i2] : sel;
      acc = acc.add(sel);
    }
    return { p: acc, f: acc };
  }
  shouldBlind(point, cofactor) {
    if (this.randomBytes === void 0)
      return false;
    if (cofactor === _1n3)
      return true;
    if (point !== this.BASE)
      return false;
    if (this.baseCanBeBlinded === void 0)
      this.baseCanBeBlinded = this.mulUnsafe(this.BASE, this.Point.Fn.ORDER).is0();
    return this.baseCanBeBlinded;
  }
  mulSecret(point, scalar, cofactor, transform) {
    return this.shouldBlind(point, cofactor) ? this.mulCTBlinded(point, scalar, transform) : this.mulCT(point, scalar, transform);
  }
  mulUnsafe(point, scalar, transform) {
    this.assertPoint(point);
    if (!isPosBig(scalar))
      throw new Error("invalid scalar");
    const W2 = getWindowSize(point);
    if (W2 === 1 || scalar >= this.Point.Fn.ORDER)
      return mulAddUnsafe(this.Point, [point], [scalar], true);
    const precomputes = this.getWnafPrecomputes(W2, point, this.bits, transform);
    return this.wnafCachedCT(precomputes, scalar).p;
  }
  // Remembers the window size used for precomputed wNAF multiplication of the given point
  // and drops any previously built tables. Usually only the base point is precomputed.
  // W=1 resets the point to the un-precomputed (table-less) paths.
  // W is additionally capped so tables stay under ~2 GiB ({@link TABLE_BYTES_MAX}).
  setWindowSize(point, W2) {
    this.assertPoint(point);
    validateW(W2, this.bits);
    const windows = Math.ceil((this.bits + BLIND_BITS) / W2) + 1;
    validateTableBytes(windows * 2 ** (W2 - 1), this.Point.Fp.BYTES);
    pointWindowSizes.set(point, W2);
    this.wnafPrecomputes.delete(point);
  }
  // True when a window size is set: tables themselves are built lazily on first multiply.
  hasWindowSize(point) {
    return getWindowSize(point) !== 1;
  }
};
function mulAddUnsafe(c, points, scalars, allowOversized = false) {
  validatePointCons(c);
  validateMSMPoints(points, c);
  abool2(allowOversized, "allowOversized");
  validateMSMScalars(scalars, c.Fn, allowOversized ? c.Fn.ORDER ** _4n2 : void 0);
  if (points.length !== scalars.length)
    throw new Error("arrays of points and scalars must have equal length");
  const tables = points.map((p) => oddMultiples(p, 4));
  const digits = scalars.map((n) => wnafDigits(n, 4));
  return wnafWalk(c.ZERO, tables, digits);
}
function createField(order, field, isLE2) {
  if (field) {
    if (field.ORDER !== order)
      throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
    validateField(field);
    return field;
  } else {
    return Field(order, { isLE: isLE2 });
  }
}
function createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
  if (type !== "weierstrass" && type !== "edwards")
    throw new Error('expected curve type "weierstrass" or "edwards"');
  if (FpFnLE === void 0)
    FpFnLE = type === "edwards";
  if (!CURVE || typeof CURVE !== "object")
    throw new Error(`expected valid ${type} CURVE object`);
  validateObject(curveOpts);
  const _b2 = type === "weierstrass" ? "b" : "d";
  const own = {};
  for (const p of ["p", "n", "h", "Gx", "Gy", "a", _b2]) {
    const val = _getOwnOption(CURVE, p);
    if (val !== void 0)
      own[p] = val;
  }
  for (const p of ["p", "n", "h"]) {
    const val = own[p];
    if (!(isPosBig(val) && val !== _0n3))
      throw new Error(`CURVE.${p} must be positive bigint`);
  }
  const Fp = createField(own.p, _getOwnOption(curveOpts, "Fp"), FpFnLE);
  const Fn = createField(own.n, _getOwnOption(curveOpts, "Fn"), FpFnLE);
  for (const p of ["Gx", "Gy", "a", _b2]) {
    if (!Fp.isValid(own[p]))
      throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
  }
  CURVE = Object.freeze({ ...CURVE, ...own });
  return { CURVE, Fp, Fn };
}
function createKeygen(randomSecretKey, getPublicKey) {
  return function keygen(seed) {
    const secretKey = randomSecretKey(seed);
    return { secretKey, publicKey: getPublicKey(secretKey) };
  };
}

// node_modules/@noble/curves/abstract/edwards.js
var _0n4 = /* @__PURE__ */ BigInt(0);
var _1n4 = /* @__PURE__ */ BigInt(1);
var _2n2 = /* @__PURE__ */ BigInt(2);
var _4n3 = /* @__PURE__ */ BigInt(4);
var _8n2 = /* @__PURE__ */ BigInt(8);
function isEdValidXY(Fp, CURVE, x2, y) {
  const x22 = Fp.sqr(x2);
  const y2 = Fp.sqr(y);
  const left = Fp.add(Fp.mul(CURVE.a, x22), y2);
  const right = Fp.add(Fp.ONE, Fp.mul(CURVE.d, Fp.mul(x22, y2)));
  return Fp.eql(left, right);
}
function edwards(params, extraOpts = {}) {
  validateObject(extraOpts, {}, { FpFnLE: "boolean" }, "extraOpts");
  const opts = extraOpts;
  const validated = createCurveFields("edwards", params, opts, _getOwnOption(opts, "FpFnLE"));
  const { Fp, Fn } = validated;
  let CURVE = validated.CURVE;
  const { h: cofactor } = CURVE;
  if (FpLegendre(Fp, CURVE.a) !== 1)
    throw new Error("edwards: CURVE.a must be a square in Fp for complete addition formulas");
  if (FpLegendre(Fp, CURVE.d) !== -1)
    throw new Error("edwards: CURVE.d must be a non-square in Fp for complete addition formulas");
  validateObject(opts, {}, { uvRatio: "function", randomBytes: "function" });
  const randomBytes3 = _getOwnOption(opts, "randomBytes") ?? randomBytes2;
  const uvRatioOpt = _getOwnOption(opts, "uvRatio");
  const MASK = _2n2 << BigInt(Fp.BYTES * 8) - _1n4;
  if (!Fp.isLE)
    throw new RangeError("edwards: Fp must be little-endian");
  if (Fp.ORDER >= MASK >> _1n4)
    throw new RangeError("edwards: Fp needs a spare top bit for the sign of x, use wider Fp");
  function isOdd(n) {
    if (!Fp.isOdd)
      throw new Error("Field does not have .isOdd()");
    return Fp.isOdd(n);
  }
  const uvRatio2 = uvRatioOpt === void 0 ? (u, v) => {
    try {
      return { isValid: true, value: Fp.sqrt(Fp.div(u, v)) };
    } catch (e) {
      return { isValid: false, value: _0n4 };
    }
  } : uvRatioOpt;
  if (!isEdValidXY(Fp, CURVE, CURVE.Gx, CURVE.Gy))
    throw new Error("bad curve params: generator point");
  const mulA = Fp.eql(CURVE.a, Fp.neg(Fp.ONE)) ? (x2) => Fp.neg(x2) : Fp.eql(CURVE.a, Fp.ONE) ? (x2) => x2 : (x2) => Fp.mul(CURVE.a, x2);
  function acoord(title, n, banZero = false) {
    const min = banZero ? _1n4 : _0n4;
    aInRange("coordinate " + title, n, min, Fp.ORDER);
    return n;
  }
  function aedpoint(other) {
    if (!(other instanceof Point))
      throw new Error("EdwardsPoint expected");
  }
  const _Point = class _Point {
    constructor(X, Y, Z, T3) {
      __publicField(this, "X");
      __publicField(this, "Y");
      __publicField(this, "Z");
      __publicField(this, "T");
      this.X = acoord("x", X);
      this.Y = acoord("y", Y);
      this.Z = acoord("z", Z, true);
      this.T = acoord("t", T3);
      Object.freeze(this);
    }
    static CURVE() {
      return CURVE;
    }
    /**
     * Create one extended Edwards point from affine coordinates.
     * Does NOT validate that the point is on-curve or torsion-free.
     * Use `.assertValidity()` on adversarial inputs.
     */
    static fromAffine(p) {
      if (p instanceof _Point)
        throw new Error("extended point not allowed");
      const { x: x2, y } = p || {};
      acoord("x", x2);
      acoord("y", y);
      return new _Point(x2, y, Fp.ONE, Fp.mul(x2, y));
    }
    // Uses algo from RFC8032 5.1.3.
    static fromBytes(bytes, zip215 = false) {
      const len = Fp.BYTES;
      const { a, d } = CURVE;
      bytes = copyBytes(abytes2(bytes, len, "point"));
      abool2(zip215, "zip215");
      const normed = copyBytes(bytes);
      const lastByte = bytes[len - 1];
      normed[len - 1] = lastByte & ~128;
      const y = bytesToNumberLE(normed);
      const max2 = zip215 ? MASK : Fp.ORDER;
      aInRange("point.y", y, _0n4, max2);
      const y2 = Fp.sqr(y);
      const u = Fp.sub(y2, Fp.ONE);
      const v = Fp.sub(Fp.mulN(d, y2), a);
      let { isValid, value: x2 } = uvRatio2(u, v);
      if (!isValid)
        throw new RangeError("bad point: invalid y coordinate");
      const isXOdd = isOdd(x2);
      const isLastByteOdd = (lastByte & 128) !== 0;
      if (!zip215 && Fp.is0(x2) && isLastByteOdd)
        throw new RangeError("bad point: x=0 and x_0=1");
      if (isLastByteOdd !== isXOdd)
        x2 = Fp.neg(x2);
      return _Point.fromAffine({ x: x2, y: zip215 ? Fp.create(y) : y });
    }
    static fromHex(hex, zip215 = false) {
      return _Point.fromBytes(hexToBytes2(hex), zip215);
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    precompute(windowSize = 6, isLazy = true) {
      abool2(isLazy, "isLazy");
      wnaf.setWindowSize(this, windowSize);
      if (!isLazy)
        this.multiply(_2n2);
      return this;
    }
    // Useful in fromAffine() - not for fromBytes(), which always created valid points.
    assertValidity() {
      const p = this;
      const { a, d } = CURVE;
      if (p.is0())
        throw new RangeError("bad point: ZERO");
      const { X, Y, Z, T: T3 } = p;
      const X2 = Fp.sqr(X);
      const Y2 = Fp.sqr(Y);
      const Z2 = Fp.sqr(Z);
      const Z4 = Fp.sqr(Z2);
      const aX2 = Fp.mul(X2, a);
      const left = Fp.mul(Fp.add(aX2, Y2), Z2);
      const right = Fp.add(Z4, Fp.mul(d, Fp.mul(X2, Y2)));
      if (!Fp.eql(left, right))
        throw new RangeError("bad point: equation left != right (1)");
      const XY = Fp.mul(X, Y);
      const ZT = Fp.mul(Z, T3);
      if (!Fp.eql(XY, ZT))
        throw new RangeError("bad point: equation left != right (2)");
    }
    // Compare one point to another.
    equals(other) {
      aedpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      const X1Z2 = Fp.mul(X1, Z2);
      const X2Z1 = Fp.mul(X2, Z1);
      const Y1Z2 = Fp.mul(Y1, Z2);
      const Y2Z1 = Fp.mul(Y2, Z1);
      return Fp.eql(X1Z2, X2Z1) && Fp.eql(Y1Z2, Y2Z1);
    }
    is0() {
      return this.equals(_Point.ZERO);
    }
    negate() {
      return new _Point(Fp.neg(this.X), this.Y, this.Z, Fp.neg(this.T));
    }
    // Fast algo for doubling Extended Point.
    // https://hyperelliptic.org/EFD/g1p/auto-twisted-extended.html#doubling-dbl-2008-hwcd
    // Cost: 4M + 4S + 1*a + 6add + 1*2.
    double() {
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const A = Fp.sqr(X1);
      const B2 = Fp.sqr(Y1);
      const C = Fp.mul(Fp.sqr(Z1), _2n2);
      const D = mulA(A);
      const x1y1 = Fp.addN(X1, Y1);
      const E2 = Fp.sub(Fp.subN(Fp.sqr(x1y1), A), B2);
      const G = Fp.addN(D, B2);
      const F = Fp.subN(G, C);
      const H2 = Fp.subN(D, B2);
      const X3 = Fp.mul(E2, F);
      const Y3 = Fp.mul(G, H2);
      const T3 = Fp.mul(E2, H2);
      const Z3 = Fp.mul(F, G);
      return new _Point(X3, Y3, Z3, T3);
    }
    // Fast algo for adding 2 Extended Points.
    // https://hyperelliptic.org/EFD/g1p/auto-twisted-extended.html#addition-add-2008-hwcd
    // Cost: 9M + 1*a + 1*d + 7add.
    add(other) {
      aedpoint(other);
      const { d } = CURVE;
      const { X: X1, Y: Y1, Z: Z1, T: T1 } = this;
      const { X: X2, Y: Y2, Z: Z2, T: T22 } = other;
      const A = Fp.mul(X1, X2);
      const B2 = Fp.mul(Y1, Y2);
      const C = Fp.mul(Fp.mulN(T1, d), T22);
      const D = Fp.mul(Z1, Z2);
      const E2 = Fp.sub(Fp.subN(Fp.mulN(Fp.addN(X1, Y1), Fp.addN(X2, Y2)), A), B2);
      const F = Fp.subN(D, C);
      const G = Fp.addN(D, C);
      const H2 = Fp.sub(B2, mulA(A));
      const X3 = Fp.mul(E2, F);
      const Y3 = Fp.mul(G, H2);
      const T3 = Fp.mul(E2, H2);
      const Z3 = Fp.mul(F, G);
      return new _Point(X3, Y3, Z3, T3);
    }
    subtract(other) {
      aedpoint(other);
      return this.add(other.negate());
    }
    // Constant-time multiplication.
    multiply(scalar) {
      if (!Fn.isValidNot0(scalar))
        throw new RangeError("invalid scalar: expected 1 <= sc < curve.n");
      const { p, f } = wnaf.mulSecret(this, scalar, cofactor, normalize);
      return normalize([p, f])[0];
    }
    // Non-constant-time multiplication. Uses double-and-add algorithm.
    // It's faster, but should only be used when you don't care about
    // an exposed private key e.g. sig verification.
    // Keeps the same subgroup-scalar contract: 0 is allowed for public-scalar callers, but
    // n and larger values are rejected instead of being reduced mod n to the identity point.
    multiplyUnsafe(scalar) {
      if (!Fn.isValid(scalar))
        throw new RangeError("invalid scalar: expected 0 <= sc < curve.n");
      if (scalar === _0n4)
        return _Point.ZERO;
      if (this.is0() || scalar === _1n4)
        return this;
      return wnaf.mulUnsafe(this, scalar, normalize);
    }
    // Checks if point is of small order.
    // If you add something to small order point, you will have "dirty"
    // point with torsion component.
    // Clears cofactor and checks if the result is 0.
    isSmallOrder() {
      return this.clearCofactor().is0();
    }
    // Multiplies point by curve order and checks if the result is 0.
    // Returns `false` is the point is dirty.
    isTorsionFree() {
      return wnaf.mulUnsafe(this, CURVE.n).is0();
    }
    // Converts Extended point to default (x, y) coordinates.
    // Can accept precomputed Z^-1 - for example, from invertBatch.
    toAffine(invertedZ) {
      const p = this;
      let iz = invertedZ;
      if (iz != null && typeof iz !== "bigint")
        throw new TypeError('"invertedZ" expected bigint, got type=' + typeof iz);
      const { X, Y, Z } = p;
      const is0 = p.is0();
      if (iz == null)
        iz = is0 ? Fp.create(_8n2) : Fp.inv(Z);
      const x2 = Fp.mul(X, iz);
      const y = Fp.mul(Y, iz);
      const zz = Fp.mul(Z, iz);
      if (is0)
        return { x: Fp.ZERO, y: Fp.ONE };
      if (!Fp.eql(zz, Fp.ONE))
        throw new Error("invZ was invalid");
      return { x: x2, y };
    }
    clearCofactor() {
      if (cofactor === _1n4)
        return this;
      if (cofactor === _2n2)
        return this.double();
      if (cofactor === _4n3)
        return this.double().double();
      if (cofactor === _8n2)
        return this.double().double().double();
      return this.multiplyUnsafe(cofactor);
    }
    toBytes() {
      const { x: x2, y } = this.toAffine();
      const bytes = Fp.toBytes(y);
      bytes[bytes.length - 1] |= isOdd(x2) ? 128 : 0;
      return bytes;
    }
    toHex() {
      return bytesToHex2(this.toBytes());
    }
    toString() {
      return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
    }
  };
  __publicField(_Point, "BASE", new _Point(CURVE.Gx, CURVE.Gy, Fp.ONE, Fp.mul(CURVE.Gx, CURVE.Gy)));
  __publicField(_Point, "ZERO", new _Point(Fp.ZERO, Fp.ONE, Fp.ONE, Fp.ZERO));
  __publicField(_Point, "Fp", Fp);
  __publicField(_Point, "Fn", Fn);
  let Point = _Point;
  const normalize = (points) => normalizeZ(Point, points);
  const wnaf = new ScalarMultiplier(Point, randomBytes3);
  if (wnaf.bits >= 6)
    Point.BASE.precompute(6);
  Object.freeze(Point.prototype);
  Object.freeze(Point);
  return Point;
}

// node_modules/@noble/curves/abstract/montgomery.js
var _0n5 = /* @__PURE__ */ BigInt(0);
var _1n5 = /* @__PURE__ */ BigInt(1);
var _2n3 = /* @__PURE__ */ BigInt(2);
function cmask(P, swap) {
  return P + swap - (swap >> _1n5 << _1n5);
}
function cswap(P) {
  const offset = BigInt(6) * P;
  return (mask, x_2, x_3) => {
    const sum = x_2 + x_3;
    const d = offset + x_3 - x_2;
    const a = (d * mask + x_2) % P;
    return { x_2: a, x_3: sum - a };
  };
}
function validateOpts(curve) {
  validateObject(curve, {
    P: "bigint",
    type: "string",
    adjustScalarBytes: "function",
    powPminus2: "function"
  }, {
    randomBytes: "function",
    scalarMultBase: "function"
  });
  const c = curve;
  return Object.freeze({
    ...c,
    P: c.P,
    type: c.type,
    adjustScalarBytes: c.adjustScalarBytes,
    powPminus2: c.powPminus2,
    randomBytes: _getOwnOption(c, "randomBytes"),
    scalarMultBase: _getOwnOption(c, "scalarMultBase")
  });
}
function montgomery(curveDef) {
  const CURVE = validateOpts(curveDef);
  const { P, type, adjustScalarBytes: adjustScalarBytes2, powPminus2, randomBytes: rand } = CURVE;
  const mulBaseHook = CURVE.scalarMultBase;
  const is25519 = type === "x25519";
  if (!is25519 && type !== "x448")
    throw new Error("invalid type");
  const randomBytes_ = rand === void 0 ? randomBytes2 : rand;
  const montgomeryBits = is25519 ? 255 : 448;
  const swap = cswap(P);
  const fieldLen = is25519 ? 32 : 56;
  const Gu = is25519 ? BigInt(9) : BigInt(5);
  const a24 = is25519 ? BigInt(121665) : BigInt(39081);
  const minScalar = is25519 ? _2n3 ** BigInt(254) : _2n3 ** BigInt(447);
  const maxAdded = is25519 ? BigInt(8) * (_2n3 ** BigInt(251) - _1n5) : BigInt(4) * (_2n3 ** BigInt(445) - _1n5);
  const maxScalar = minScalar + maxAdded + _1n5;
  const modP = (n) => mod(n, P);
  const GuBytes = encodeU(Gu);
  function encodeU(u) {
    return numberToBytesLE(modP(u), fieldLen);
  }
  function decodeU(u) {
    const _u = copyBytes(abytes2(u, fieldLen, "uCoordinate"));
    if (is25519)
      _u[31] &= 127;
    return modP(bytesToNumberLE(_u));
  }
  function decodeScalar(scalar) {
    return bytesToNumberLE(adjustScalarBytes2(copyBytes(abytes2(scalar, fieldLen, "scalar"))));
  }
  const lowOrderU = new Set(is25519 ? [
    _0n5,
    _1n5,
    P - _1n5,
    BigInt("325606250916557431795983626356110631294008115727848805560023387167927233504"),
    BigInt("39382357235489614581723060781553021112529911719440698176882885853963445705823")
  ] : [_0n5, _1n5, P - _1n5]);
  function scalarMult(scalar, u) {
    const pointU = decodeU(u);
    if (lowOrderU.has(pointU))
      throw new Error("invalid private or public key received");
    const pu = montgomeryLadder(pointU, decodeScalar(scalar));
    if (pu === _0n5)
      throw new Error("invalid private or public key received");
    return encodeU(pu);
  }
  function scalarMultBase(scalar) {
    if (mulBaseHook === void 0)
      return scalarMult(scalar, GuBytes);
    const k = decodeScalar(scalar);
    aInRange("scalar", k, minScalar, maxScalar);
    const pu = modP(mulBaseHook(k));
    if (pu === _0n5)
      throw new Error("invalid private or public key received");
    return encodeU(pu);
  }
  const getPublicKey = scalarMultBase;
  const getSharedSecret = scalarMult;
  function montgomeryLadder(u, scalar) {
    aInRange("u", u, _0n5, P);
    aInRange("scalar", scalar, minScalar, maxScalar);
    const k = scalar;
    const x_1 = P + u;
    let x_2 = _1n5;
    let z_2 = _0n5;
    let x_3 = u;
    let z_3 = _1n5;
    const kx = k ^ k >> _1n5;
    for (let t4 = BigInt(montgomeryBits - 1); t4 >= _0n5; t4--) {
      const mask2 = cmask(P, kx >> t4);
      ({ x_2, x_3 } = swap(mask2, x_2, x_3));
      ({ x_2: z_2, x_3: z_3 } = swap(mask2, z_2, z_3));
      const A = x_2 + z_2;
      const AA = modP(A * A);
      const B2 = x_2 - z_2;
      const BB = modP(B2 * B2);
      const E2 = AA - BB;
      const C = x_3 + z_3;
      const D = x_3 - z_3;
      const DA = modP(D * A);
      const CB = modP(C * B2);
      const dacb = DA + CB;
      const da_cb = DA - CB;
      x_3 = modP(dacb * dacb);
      z_3 = modP(x_1 * modP(da_cb * da_cb));
      x_2 = modP(AA * BB);
      z_2 = modP(E2 * (AA + modP(a24 * E2)));
    }
    const mask = cmask(P, k);
    ({ x_2, x_3 } = swap(mask, x_2, x_3));
    ({ x_2: z_2, x_3: z_3 } = swap(mask, z_2, z_3));
    const z2 = powPminus2(z_2);
    return modP(x_2 * z2);
  }
  const lengths = {
    secretKey: fieldLen,
    publicKey: fieldLen,
    seed: fieldLen
  };
  const randomSecretKey = (seed) => {
    seed = seed === void 0 ? randomBytes_(fieldLen) : seed;
    abytes2(seed, lengths.seed, "seed");
    return seed;
  };
  const utils = { randomSecretKey };
  Object.freeze(lengths);
  Object.freeze(utils);
  return Object.freeze({
    keygen: createKeygen(randomSecretKey, getPublicKey),
    getSharedSecret,
    getPublicKey,
    scalarMult,
    scalarMultBase,
    utils,
    GuBytes: GuBytes.slice(),
    lengths
  });
}

// node_modules/@noble/curves/ed25519.js
var _0n6 = /* @__PURE__ */ BigInt(0);
var _1n6 = /* @__PURE__ */ BigInt(1);
var _2n4 = /* @__PURE__ */ BigInt(2);
var _3n2 = /* @__PURE__ */ BigInt(3);
var _5n2 = /* @__PURE__ */ BigInt(5);
var _8n3 = /* @__PURE__ */ BigInt(8);
var ed25519_CURVE_p = /* @__PURE__ */ BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed");
var ed25519_CURVE = /* @__PURE__ */ (() => ({
  p: ed25519_CURVE_p,
  n: BigInt("0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed"),
  h: _8n3,
  a: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec"),
  d: BigInt("0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3"),
  Gx: BigInt("0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a"),
  Gy: BigInt("0x6666666666666666666666666666666666666666666666666666666666666658")
}))();
function ed25519_pow_2_252_3(x2) {
  const _10n = BigInt(10), _20n = BigInt(20), _40n = BigInt(40), _80n = BigInt(80);
  const P = ed25519_CURVE_p;
  const x22 = x2 * x2 % P;
  const b2 = x22 * x2 % P;
  const b4 = pow2(b2, _2n4, P) * b2 % P;
  const b5 = pow2(b4, _1n6, P) * x2 % P;
  const b10 = pow2(b5, _5n2, P) * b5 % P;
  const b20 = pow2(b10, _10n, P) * b10 % P;
  const b40 = pow2(b20, _20n, P) * b20 % P;
  const b80 = pow2(b40, _40n, P) * b40 % P;
  const b160 = pow2(b80, _80n, P) * b80 % P;
  const b240 = pow2(b160, _80n, P) * b80 % P;
  const b250 = pow2(b240, _10n, P) * b10 % P;
  const pow_p_5_8 = pow2(b250, _2n4, P) * x2 % P;
  return { pow_p_5_8, b2 };
}
function adjustScalarBytes(bytes) {
  bytes[0] &= 248;
  bytes[31] &= 127;
  bytes[31] |= 64;
  return bytes;
}
var ED25519_SQRT_M1 = /* @__PURE__ */ BigInt("19681161376707505956807079304988542015446066515923890162744021073123829784752");
function uvRatio(u, v) {
  const P = ed25519_CURVE_p;
  const v3 = mod(v * v * v, P);
  const v7 = mod(v3 * v3 * v, P);
  const pow3 = ed25519_pow_2_252_3(u * v7).pow_p_5_8;
  let x2 = mod(u * v3 * pow3, P);
  const vx2 = mod(v * x2 * x2, P);
  const root1 = x2;
  const root2 = mod(x2 * ED25519_SQRT_M1, P);
  const useRoot1 = vx2 === u;
  const useRoot2 = vx2 === mod(-u, P);
  const noRoot = vx2 === mod(-u * ED25519_SQRT_M1, P);
  if (useRoot1)
    x2 = root1;
  if (useRoot2 || noRoot)
    x2 = root2;
  if (isNegativeLE(x2, P))
    x2 = mod(-x2, P);
  return { isValid: useRoot1 || useRoot2, value: x2 };
}
var ed25519_Point = /* @__PURE__ */ edwards(ed25519_CURVE, { uvRatio });
var x25519 = /* @__PURE__ */ (() => {
  const P = ed25519_CURVE_p;
  const powPminus2 = (x2) => {
    const { pow_p_5_8, b2 } = ed25519_pow_2_252_3(x2);
    return mod(pow2(pow_p_5_8, _3n2, P) * b2, P);
  };
  return montgomery({
    P,
    type: "x25519",
    powPminus2,
    adjustScalarBytes,
    // ~3x faster fixed-base: [k]B on the birationally-equivalent Edwards curve using cached
    // base tables, mapped back via u = (1+y)/(1-y) = (Z+Y)/(Z-Y) with one Fermat inversion.
    // Same construction as libsodium's crypto_scalarmult_curve25519_base.
    scalarMultBase: (k) => {
      const kn = mod(k, ed25519_Point.Fn.ORDER);
      if (kn === _0n6)
        return _0n6;
      const p = ed25519_Point.BASE.multiply(kn);
      return mod((p.Z + p.Y) * powPminus2(mod(p.Z - p.Y, P)), P);
    }
  });
})();

// node_modules/@noble/hashes/legacy.js
var SHA1_IV = /* @__PURE__ */ Uint32Array.from([
  1732584193,
  4023233417,
  2562383102,
  271733878,
  3285377520
]);
var p32 = /* @__PURE__ */ Math.pow(2, 32);
var K = /* @__PURE__ */ Int32Array.from({ length: 64 }, (_, i2) => Math.floor(p32 * Math.abs(Math.sin(i2 + 1))));
var md5F = (a, b, c, d, x2, s) => {
  const F = (a + x2 | 0) + (d ^ b & (c ^ d)) | 0;
  return b + (F << s | F >>> 32 - s) | 0;
};
var md5G = (a, b, c, d, x2, s) => {
  const F = (a + x2 | 0) + (b & d ^ c & ~d) | 0;
  return b + (F << s | F >>> 32 - s) | 0;
};
var md5H = (a, b, c, d, x2, s) => {
  const F = (a + x2 | 0) + (b ^ (c ^ d)) | 0;
  return b + (F << s | F >>> 32 - s) | 0;
};
var md5I = (a, b, c, d, x2, s) => {
  const F = (a + x2 | 0) + (c ^ (b | ~d)) | 0;
  return b + (F << s | F >>> 32 - s) | 0;
};
var MD5_IV = /* @__PURE__ */ SHA1_IV.slice(0, 4);
var MD5_W = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64));
var _MD5 = class extends HashMD {
  constructor() {
    super(64, 16, 8, true);
    __publicField(this, "A", MD5_IV[0] | 0);
    __publicField(this, "B", MD5_IV[1] | 0);
    __publicField(this, "C", MD5_IV[2] | 0);
    __publicField(this, "D", MD5_IV[3] | 0);
  }
  get() {
    const { A, B: B2, C, D } = this;
    return [A, B2, C, D];
  }
  set(A, B2, C, D) {
    this.A = A | 0;
    this.B = B2 | 0;
    this.C = C | 0;
    this.D = D | 0;
  }
  _cloneInto(to) {
    (to || (to = new this.constructor())).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  // BEGIN generated MD5 compression
  // Generated by test/misc/unrolled-legacy.js from RFC 1321. Do not edit by hand.
  // prettier-ignore
  process(view, offset) {
    for (let i2 = 0; i2 < 16; i2++, offset += 4)
      MD5_W[i2] = view.getInt32(offset, true);
    let { A, B: B2, C, D } = this;
    for (let i2 = 0; i2 < 16; i2 += 4) {
      A = md5F(A, B2, C, D, K[i2] + MD5_W[i2] | 0, 7);
      D = md5F(D, A, B2, C, K[i2 + 1] + MD5_W[i2 + 1] | 0, 12);
      C = md5F(C, D, A, B2, K[i2 + 2] + MD5_W[i2 + 2] | 0, 17);
      B2 = md5F(B2, C, D, A, K[i2 + 3] + MD5_W[i2 + 3] | 0, 22);
    }
    for (let i2 = 16; i2 < 32; i2 += 4) {
      A = md5G(A, B2, C, D, K[i2] + MD5_W[5 * i2 + 1 & 15] | 0, 5);
      D = md5G(D, A, B2, C, K[i2 + 1] + MD5_W[5 * (i2 + 1) + 1 & 15] | 0, 9);
      C = md5G(C, D, A, B2, K[i2 + 2] + MD5_W[5 * (i2 + 2) + 1 & 15] | 0, 14);
      B2 = md5G(B2, C, D, A, K[i2 + 3] + MD5_W[5 * (i2 + 3) + 1 & 15] | 0, 20);
    }
    for (let i2 = 32; i2 < 48; i2 += 4) {
      A = md5H(A, B2, C, D, K[i2] + MD5_W[3 * i2 + 5 & 15] | 0, 4);
      D = md5H(D, A, B2, C, K[i2 + 1] + MD5_W[3 * (i2 + 1) + 5 & 15] | 0, 11);
      C = md5H(C, D, A, B2, K[i2 + 2] + MD5_W[3 * (i2 + 2) + 5 & 15] | 0, 16);
      B2 = md5H(B2, C, D, A, K[i2 + 3] + MD5_W[3 * (i2 + 3) + 5 & 15] | 0, 23);
    }
    for (let i2 = 48; i2 < 64; i2 += 4) {
      A = md5I(A, B2, C, D, K[i2] + MD5_W[7 * i2 & 15] | 0, 6);
      D = md5I(D, A, B2, C, K[i2 + 1] + MD5_W[7 * (i2 + 1) & 15] | 0, 10);
      C = md5I(C, D, A, B2, K[i2 + 2] + MD5_W[7 * (i2 + 2) & 15] | 0, 15);
      B2 = md5I(B2, C, D, A, K[i2 + 3] + MD5_W[7 * (i2 + 3) & 15] | 0, 21);
    }
    this.set(A + this.A | 0, B2 + this.B | 0, C + this.C | 0, D + this.D | 0);
  }
  // END generated MD5 compression
  roundClean() {
    for (let i2 = 0; i2 < 16; i2++)
      MD5_W[i2] = 0;
  }
  destroy() {
    this.destroyed = true;
    this.set(0, 0, 0, 0);
    this.buffer.fill(0);
  }
};
var md5 = /* @__PURE__ */ _createHasher(() => new _MD5());

// node_modules/@noble/ciphers/utils.js
function isBytes3(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle3 = (title) => title ? `"${title}" ` : "";
function abool3(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle3(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function anumber3(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle3(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle3(title) + "expected integer >= 0, got " + n);
  return n;
}
function abytes3(value, length, title = "") {
  if (isBytes3(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber3(length, "length");
  const bytes = isBytes3(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message2 = atitle3(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message2);
  throw new RangeError(message2);
}
var aobject2 = (value, label) => {
  if (value === null || typeof value !== "object" || Array.isArray(value) || ArrayBuffer.isView(value) || Object.prototype.toString.call(value) !== "[object Object]")
    throw new TypeError(label === "object" ? "expected valid options object" : `"${label}" expected object, got ${value === null ? "null" : "type=" + typeof value}`);
};
var hasOwn2 = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function _getOwnOption2(opts, key) {
  if (hasOwn2(opts, key))
    return opts[key];
  if (!(key in opts))
    return void 0;
  for (let p = Object.getPrototypeOf(opts); p !== null; p = Object.getPrototypeOf(p)) {
    if (!hasOwn2(p, key))
      continue;
    if (p === Object.prototype)
      return void 0;
    throw new TypeError(`"${key}" option must be an own property`);
  }
  return void 0;
}
function clean(...arrays) {
  for (let i2 = 0; i2 < arrays.length; i2++) {
    arrays[i2].fill(0);
  }
}
var isLE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)();
function overlapBytes(a, b) {
  if (!a.byteLength || !b.byteLength)
    return false;
  return a.buffer === b.buffer && // best we can do, may fail with an obscure Proxy
  a.byteOffset < b.byteOffset + b.byteLength && // a starts before b end
  b.byteOffset < a.byteOffset + a.byteLength;
}
function complexOverlapBytes(input, output) {
  if (overlapBytes(input, output) && input.byteOffset < output.byteOffset)
    throw new RangeError("complex overlap of input and output is not supported");
}
function checkOpts(defaults, opts) {
  aobject2(defaults, "defaults");
  aobject2(opts, "opts");
  if (hasOwn2(opts, "__proto__"))
    throw new TypeError('"opts.__proto__" is not allowed');
  const merged = defaults;
  const known = Object.keys(defaults);
  for (const k of known) {
    const v = _getOwnOption2(opts, k);
    if (hasOwn2(opts, k))
      merged[k] = v;
  }
  for (const k of Object.keys(opts))
    if (!hasOwn2(defaults, k))
      merged[k] = opts[k];
  return merged;
}
function _checkExtraAAD(args, withAAD, start = 0) {
  for (let i2 = start; i2 < args.length; i2++) {
    if (isBytes3(args[i2]))
      throw new TypeError(withAAD ? "AAD expected as a single argument" : "AAD not supported");
  }
}
function _consumeEncryption(consumed) {
  if (!consumed)
    return true;
  const error = new Error("cannot encrypt() twice with same key + nonce");
  Object.defineProperty(error, "code", { value: "ERR_CIPHER_ENCRYPT_TWICE" });
  throw error;
}
var wrapCipher = /* @__NO_SIDE_EFFECTS__ */ (params, constructor) => {
  function wrappedCipher(key, ...args) {
    abytes3(key, void 0, "key");
    if (params.nonceLength !== void 0) {
      const nonce = args[0];
      abytes3(nonce, params.varSizeNonce ? void 0 : params.nonceLength, "nonce");
      args[0] = copyBytes2(nonce);
    }
    const tagl = params.tagLength;
    const aadStart = params.nonceLength !== void 0 ? 1 : 0;
    if (!params.withAAD)
      _checkExtraAAD(args, false, aadStart);
    if (params.withAAD && args[aadStart] !== void 0)
      abytes3(args[aadStart], void 0, "AAD");
    const cipher = constructor(key, ...args);
    const checkOutput = (fnLength, output) => {
      if (output !== void 0) {
        if (fnLength !== 2)
          throw new TypeError("cipher output not supported");
        abytes3(output, void 0, "output");
      }
    };
    let consumed = false;
    const wrCipher = {
      encrypt(data, output) {
        consumed = _consumeEncryption(consumed);
        abytes3(data, void 0, "data");
        checkOutput(cipher.encrypt.length, output);
        return cipher.encrypt(data, output);
      },
      decrypt(data, output) {
        abytes3(data, void 0, "data");
        if (tagl && data.length < tagl)
          throw new Error('"ciphertext" expected length >= tagLength=' + tagl);
        checkOutput(cipher.decrypt.length, output);
        return cipher.decrypt(data, output);
      }
    };
    return wrCipher;
  }
  Object.assign(wrappedCipher, params);
  return wrappedCipher;
};
function getOutput(expectedLength, out, onlyAligned = true) {
  anumber3(expectedLength, "expectedLength");
  abool3(onlyAligned, "onlyAligned");
  if (out === void 0)
    return new Uint8Array(expectedLength);
  abytes3(out, expectedLength, "output");
  if (onlyAligned && !isAligned32(out))
    throw new Error("invalid output, must be aligned");
  return out;
}
function isAligned32(bytes) {
  return bytes.byteOffset % 4 === 0;
}
function copyBytes2(bytes) {
  abytes3(bytes);
  const res = new Uint8Array(bytes.length);
  res.set(bytes);
  return res;
}

// node_modules/@noble/ciphers/aes.js
var BLOCK_SIZE = 16;
var POLY = 283;
function validateKeyLength(key) {
  if (![16, 24, 32].includes(key.length))
    throw new Error('"aes key" expected Uint8Array of length 16/24/32, got length=' + key.length);
}
function mul2(n) {
  return n << 1 ^ POLY & -(n >> 7);
}
function mul(a, b) {
  let res = 0;
  for (; b > 0; b >>= 1) {
    res ^= a & -(b & 1);
    a = mul2(a);
  }
  return res;
}
var sbox = /* @__PURE__ */ (() => {
  const t4 = new Uint8Array(256);
  for (let i2 = 0, x2 = 1; i2 < 256; i2++, x2 ^= mul2(x2))
    t4[i2] = x2;
  const box2 = new Uint8Array(256);
  box2[0] = 99;
  for (let i2 = 0; i2 < 255; i2++) {
    let x2 = t4[255 - i2];
    x2 |= x2 << 8;
    box2[t4[i2]] = (x2 ^ x2 >> 4 ^ x2 >> 5 ^ x2 >> 6 ^ x2 >> 7 ^ 99) & 255;
  }
  clean(t4);
  return box2;
})();
var invSbox = /* @__PURE__ */ (() => {
  const inv = new Uint8Array(256);
  for (let i2 = 0; i2 < 256; i2++)
    inv[sbox[i2]] = i2;
  return inv;
})();
var rotr32_8 = (n) => n << 24 | n >>> 8;
var rotl32_8 = (n) => n << 8 | n >>> 24;
var genEncT = (shift) => {
  const t4 = new Int32Array(256);
  for (let i2 = 0; i2 < 256; i2++) {
    const s = sbox[i2];
    let v = mul(s, 3) << 24 | s << 16 | s << 8 | mul(s, 2);
    for (let k = 0; k < shift; k++)
      v = rotl32_8(v);
    t4[i2] = v;
  }
  return t4;
};
var TE0 = /* @__PURE__ */ genEncT(0);
var TE1 = /* @__PURE__ */ genEncT(1);
var TE2 = /* @__PURE__ */ genEncT(2);
var TE3 = /* @__PURE__ */ genEncT(3);
var genDecT = (shift) => {
  const t4 = new Int32Array(256);
  for (let i2 = 0; i2 < 256; i2++) {
    const s = invSbox[i2];
    let v = mul(s, 11) << 24 | mul(s, 13) << 16 | mul(s, 9) << 8 | mul(s, 14);
    for (let k = 0; k < shift; k++)
      v = rotl32_8(v);
    t4[i2] = v;
  }
  return t4;
};
var TD0 = /* @__PURE__ */ genDecT(0);
var TD1 = /* @__PURE__ */ genDecT(1);
var TD2 = /* @__PURE__ */ genDecT(2);
var TD3 = /* @__PURE__ */ genDecT(3);
var xPowers = /* @__PURE__ */ (() => {
  const p = new Uint8Array(16);
  for (let i2 = 0, x2 = 1; i2 < 16; i2++, x2 = mul2(x2))
    p[i2] = x2;
  return p;
})();
var XK = /* @__PURE__ */ new Int32Array(60);
var BLK = /* @__PURE__ */ new Int32Array(4);
var IO_CHUNK = /* @__PURE__ */ new Int32Array(1024);
var CTR_TAIL = /* @__PURE__ */ new Uint8Array(BLOCK_SIZE);
var le32 = (b, i2) => b[i2] | b[i2 + 1] << 8 | b[i2 + 2] << 16 | b[i2 + 3] << 24;
var putLE32 = (o, i2, v) => {
  o[i2] = v;
  o[i2 + 1] = v >>> 8;
  o[i2 + 2] = v >>> 16;
  o[i2 + 3] = v >>> 24;
};
var subWord = (w) => sbox[w & 255] | sbox[w >>> 8 & 255] << 8 | sbox[w >>> 16 & 255] << 16 | sbox[w >>> 24] << 24;
function expandKeyInto(key, out) {
  abytes3(key, void 0, "aes key");
  validateKeyLength(key);
  const len = key.length;
  const nk = len >>> 2;
  const totalWords = len + 28;
  for (let i2 = 0, p = 0; i2 < nk; i2++, p += 4)
    out[i2] = le32(key, p);
  for (let i2 = nk; i2 < totalWords; i2++) {
    let t4 = out[i2 - 1];
    if (i2 % nk === 0)
      t4 = subWord(rotr32_8(t4)) ^ xPowers[i2 / nk - 1];
    else if (nk > 6 && (i2 & 7) === 4)
      t4 = subWord(t4);
    out[i2] = out[i2 - nk] ^ t4;
  }
  return totalWords;
}
function expandKeyDecInto(key, out) {
  const totalWords = expandKeyInto(key, out);
  const half = totalWords >>> 1;
  for (let i2 = 0; i2 < half; i2 += 4) {
    const j = totalWords - 4 - i2;
    for (let k = 0; k < 4; k++) {
      const a = out[i2 + k];
      out[i2 + k] = out[j + k];
      out[j + k] = a;
    }
  }
  for (let i2 = 4; i2 < totalWords - 4; i2++) {
    const w = out[i2];
    out[i2] = TD0[sbox[w & 255]] ^ TD1[sbox[w >>> 8 & 255]] ^ TD2[sbox[w >>> 16 & 255]] ^ TD3[sbox[w >>> 24]];
  }
  return totalWords;
}
function aesEncBlockXK(s0, s1, s2, s3, totalWords) {
  const rkEnd = totalWords - 4;
  s0 ^= XK[0];
  s1 ^= XK[1];
  s2 ^= XK[2];
  s3 ^= XK[3];
  let t0 = 0, t1 = 0, t22 = 0, t32 = 0;
  for (let k = 4; k < rkEnd - 4; k += 8) {
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ XK[k];
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ XK[k + 1];
    t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ XK[k + 2];
    t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ XK[k + 3];
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t22 >>> 16 & 255] ^ TE3[t32 >>> 24] ^ XK[k + 4];
    s1 = TE0[t1 & 255] ^ TE1[t22 >>> 8 & 255] ^ TE2[t32 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ XK[k + 5];
    s2 = TE0[t22 & 255] ^ TE1[t32 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ XK[k + 6];
    s3 = TE0[t32 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t22 >>> 24] ^ XK[k + 7];
  }
  t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ XK[rkEnd - 4];
  t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ XK[rkEnd - 3];
  t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ XK[rkEnd - 2];
  t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ XK[rkEnd - 1];
  BLK[0] = (sbox[t0 & 255] | sbox[t1 >>> 8 & 255] << 8 | sbox[t22 >>> 16 & 255] << 16 | sbox[t32 >>> 24] << 24) ^ XK[rkEnd];
  BLK[1] = (sbox[t1 & 255] | sbox[t22 >>> 8 & 255] << 8 | sbox[t32 >>> 16 & 255] << 16 | sbox[t0 >>> 24] << 24) ^ XK[rkEnd + 1];
  BLK[2] = (sbox[t22 & 255] | sbox[t32 >>> 8 & 255] << 8 | sbox[t0 >>> 16 & 255] << 16 | sbox[t1 >>> 24] << 24) ^ XK[rkEnd + 2];
  BLK[3] = (sbox[t32 & 255] | sbox[t0 >>> 8 & 255] << 8 | sbox[t1 >>> 16 & 255] << 16 | sbox[t22 >>> 24] << 24) ^ XK[rkEnd + 3];
}
var MAX_ALIGNED_CHUNK = 1073741824;
function validateBlockDecrypt(data, dst) {
  abytes3(data);
  if (data.length % BLOCK_SIZE !== 0) {
    throw new Error("ciphertext must be multiple of " + BLOCK_SIZE);
  }
  if (dst !== void 0) {
    getOutput(data.length, dst);
    complexOverlapBytes(data, dst);
  }
}
function validateBlockEncrypt(plaintext, pkcs5, dst) {
  abytes3(plaintext);
  let outLen = plaintext.length;
  const remaining = outLen % BLOCK_SIZE;
  if (!pkcs5 && remaining !== 0)
    throw new Error("plaintext must be multiple of " + BLOCK_SIZE);
  if (pkcs5) {
    let left = BLOCK_SIZE - remaining;
    if (!left)
      left = BLOCK_SIZE;
    outLen = outLen + left;
  }
  if (dst !== void 0) {
    getOutput(outLen, dst);
    complexOverlapBytes(plaintext, dst);
  }
  return outLen;
}
function validatePKCS(data, pkcs5) {
  if (!pkcs5)
    return data;
  const len = data.length;
  if (len === 0)
    throw new Error("pkcs7: empty ciphertext not allowed");
  const lastByte = data[len - 1];
  let valid = 1;
  valid &= lastByte - 1 >>> 31 ^ 1;
  valid &= 16 - lastByte >>> 31 ^ 1;
  for (let i2 = 0; i2 < 16; i2++) {
    const shouldCheck = i2 - lastByte >>> 31;
    const eq = (data[len - 1 - i2] ^ lastByte) === 0 ? 1 : 0;
    valid &= eq | shouldCheck ^ 1;
  }
  if (!valid) {
    clean(data);
    throw new Error("aes: bad decrypt");
  }
  return data.subarray(0, len - lastByte);
}
function paddingEnabled(opts) {
  const { disablePadding = false } = checkOpts({ disablePadding: false }, opts);
  return !abool3(disablePadding, "disablePadding");
}
function cbcEncLoop(c0, c1, c2, c3, src32, dst32, n32, o) {
  const k0 = XK[0], k1 = XK[1], k2 = XK[2], k3 = XK[3];
  const k4 = XK[4], k5 = XK[5], k6 = XK[6], k7 = XK[7];
  const k8 = XK[8], k9 = XK[9], k10 = XK[10], k11 = XK[11];
  const k12 = XK[12], k13 = XK[13], k14 = XK[14], k15 = XK[15];
  const k16 = XK[16], k17 = XK[17], k18 = XK[18], k19 = XK[19];
  const m0 = XK[o], m1 = XK[o + 1], m2 = XK[o + 2], m3 = XK[o + 3];
  const m4 = XK[o + 4], m5 = XK[o + 5], m6 = XK[o + 6], m7 = XK[o + 7];
  const m8 = XK[o + 8], m9 = XK[o + 9], m10 = XK[o + 10], m11 = XK[o + 11];
  const m12 = XK[o + 12], m13 = XK[o + 13], m14 = XK[o + 14], m15 = XK[o + 15];
  const m16 = XK[o + 16], m17 = XK[o + 17], m18 = XK[o + 18], m19 = XK[o + 19];
  const m20 = XK[o + 20], m21 = XK[o + 21], m22 = XK[o + 22], m23 = XK[o + 23];
  const m24 = XK[o + 24], m25 = XK[o + 25], m26 = XK[o + 26], m27 = XK[o + 27];
  const m28 = XK[o + 28], m29 = XK[o + 29], m30 = XK[o + 30], m31 = XK[o + 31];
  const m32 = XK[o + 32], m33 = XK[o + 33], m34 = XK[o + 34], m35 = XK[o + 35];
  const m36 = XK[o + 36], m37 = XK[o + 37], m38 = XK[o + 38], m39 = XK[o + 39];
  for (let p = 0; p < n32; p += 4) {
    let s0 = c0 ^ src32[p] ^ k0, s1 = c1 ^ src32[p + 1] ^ k1, s2 = c2 ^ src32[p + 2] ^ k2, s3 = c3 ^ src32[p + 3] ^ k3;
    let t0 = 0, t1 = 0, t22 = 0, t32 = 0;
    if (o > 4) {
      t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ k4;
      t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ k5;
      t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ k6;
      t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ k7;
      s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t22 >>> 16 & 255] ^ TE3[t32 >>> 24] ^ k8;
      s1 = TE0[t1 & 255] ^ TE1[t22 >>> 8 & 255] ^ TE2[t32 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ k9;
      s2 = TE0[t22 & 255] ^ TE1[t32 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ k10;
      s3 = TE0[t32 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t22 >>> 24] ^ k11;
      if (o > 12) {
        t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ k12;
        t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ k13;
        t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ k14;
        t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ k15;
        s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t22 >>> 16 & 255] ^ TE3[t32 >>> 24] ^ k16;
        s1 = TE0[t1 & 255] ^ TE1[t22 >>> 8 & 255] ^ TE2[t32 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ k17;
        s2 = TE0[t22 & 255] ^ TE1[t32 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ k18;
        s3 = TE0[t32 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t22 >>> 24] ^ k19;
      }
    }
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m0;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m1;
    t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m2;
    t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m3;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t22 >>> 16 & 255] ^ TE3[t32 >>> 24] ^ m4;
    s1 = TE0[t1 & 255] ^ TE1[t22 >>> 8 & 255] ^ TE2[t32 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m5;
    s2 = TE0[t22 & 255] ^ TE1[t32 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m6;
    s3 = TE0[t32 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t22 >>> 24] ^ m7;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m8;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m9;
    t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m10;
    t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m11;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t22 >>> 16 & 255] ^ TE3[t32 >>> 24] ^ m12;
    s1 = TE0[t1 & 255] ^ TE1[t22 >>> 8 & 255] ^ TE2[t32 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m13;
    s2 = TE0[t22 & 255] ^ TE1[t32 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m14;
    s3 = TE0[t32 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t22 >>> 24] ^ m15;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m16;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m17;
    t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m18;
    t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m19;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t22 >>> 16 & 255] ^ TE3[t32 >>> 24] ^ m20;
    s1 = TE0[t1 & 255] ^ TE1[t22 >>> 8 & 255] ^ TE2[t32 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m21;
    s2 = TE0[t22 & 255] ^ TE1[t32 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m22;
    s3 = TE0[t32 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t22 >>> 24] ^ m23;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m24;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m25;
    t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m26;
    t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m27;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t22 >>> 16 & 255] ^ TE3[t32 >>> 24] ^ m28;
    s1 = TE0[t1 & 255] ^ TE1[t22 >>> 8 & 255] ^ TE2[t32 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m29;
    s2 = TE0[t22 & 255] ^ TE1[t32 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m30;
    s3 = TE0[t32 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t22 >>> 24] ^ m31;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m32;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m33;
    t22 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m34;
    t32 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m35;
    dst32[p] = c0 = (sbox[t0 & 255] | sbox[t1 >>> 8 & 255] << 8 | sbox[t22 >>> 16 & 255] << 16 | sbox[t32 >>> 24] << 24) ^ m36;
    dst32[p + 1] = c1 = (sbox[t1 & 255] | sbox[t22 >>> 8 & 255] << 8 | sbox[t32 >>> 16 & 255] << 16 | sbox[t0 >>> 24] << 24) ^ m37;
    dst32[p + 2] = c2 = (sbox[t22 & 255] | sbox[t32 >>> 8 & 255] << 8 | sbox[t0 >>> 16 & 255] << 16 | sbox[t1 >>> 24] << 24) ^ m38;
    dst32[p + 3] = c3 = (sbox[t32 & 255] | sbox[t0 >>> 8 & 255] << 8 | sbox[t1 >>> 16 & 255] << 16 | sbox[t22 >>> 24] << 24) ^ m39;
  }
  BLK[0] = c0;
  BLK[1] = c1;
  BLK[2] = c2;
  BLK[3] = c3;
}
function cbcDecLoop(c0, c1, c2, c3, src32, dst32, n32, o) {
  const k0 = XK[0], k1 = XK[1], k2 = XK[2], k3 = XK[3];
  const k4 = XK[4], k5 = XK[5], k6 = XK[6], k7 = XK[7];
  const k8 = XK[8], k9 = XK[9], k10 = XK[10], k11 = XK[11];
  const k12 = XK[12], k13 = XK[13], k14 = XK[14], k15 = XK[15];
  const k16 = XK[16], k17 = XK[17], k18 = XK[18], k19 = XK[19];
  const m0 = XK[o], m1 = XK[o + 1], m2 = XK[o + 2], m3 = XK[o + 3];
  const m4 = XK[o + 4], m5 = XK[o + 5], m6 = XK[o + 6], m7 = XK[o + 7];
  const m8 = XK[o + 8], m9 = XK[o + 9], m10 = XK[o + 10], m11 = XK[o + 11];
  const m12 = XK[o + 12], m13 = XK[o + 13], m14 = XK[o + 14], m15 = XK[o + 15];
  const m16 = XK[o + 16], m17 = XK[o + 17], m18 = XK[o + 18], m19 = XK[o + 19];
  const m20 = XK[o + 20], m21 = XK[o + 21], m22 = XK[o + 22], m23 = XK[o + 23];
  const m24 = XK[o + 24], m25 = XK[o + 25], m26 = XK[o + 26], m27 = XK[o + 27];
  const m28 = XK[o + 28], m29 = XK[o + 29], m30 = XK[o + 30], m31 = XK[o + 31];
  const m32 = XK[o + 32], m33 = XK[o + 33], m34 = XK[o + 34], m35 = XK[o + 35];
  const m36 = XK[o + 36], m37 = XK[o + 37], m38 = XK[o + 38], m39 = XK[o + 39];
  for (let p = 0; p < n32; p += 4) {
    const n0 = src32[p], n1 = src32[p + 1], n2 = src32[p + 2], n3 = src32[p + 3];
    let s0 = n0 ^ k0, s1 = n1 ^ k1, s2 = n2 ^ k2, s3 = n3 ^ k3;
    let t0 = 0, t1 = 0, t22 = 0, t32 = 0;
    if (o > 4) {
      t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ k4;
      t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ k5;
      t22 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ k6;
      t32 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ k7;
      s0 = TD0[t0 & 255] ^ TD1[t32 >>> 8 & 255] ^ TD2[t22 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ k8;
      s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t32 >>> 16 & 255] ^ TD3[t22 >>> 24] ^ k9;
      s2 = TD0[t22 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t32 >>> 24] ^ k10;
      s3 = TD0[t32 & 255] ^ TD1[t22 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ k11;
      if (o > 12) {
        t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ k12;
        t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ k13;
        t22 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ k14;
        t32 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ k15;
        s0 = TD0[t0 & 255] ^ TD1[t32 >>> 8 & 255] ^ TD2[t22 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ k16;
        s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t32 >>> 16 & 255] ^ TD3[t22 >>> 24] ^ k17;
        s2 = TD0[t22 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t32 >>> 24] ^ k18;
        s3 = TD0[t32 & 255] ^ TD1[t22 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ k19;
      }
    }
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m0;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m1;
    t22 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m2;
    t32 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m3;
    s0 = TD0[t0 & 255] ^ TD1[t32 >>> 8 & 255] ^ TD2[t22 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m4;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t32 >>> 16 & 255] ^ TD3[t22 >>> 24] ^ m5;
    s2 = TD0[t22 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t32 >>> 24] ^ m6;
    s3 = TD0[t32 & 255] ^ TD1[t22 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m7;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m8;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m9;
    t22 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m10;
    t32 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m11;
    s0 = TD0[t0 & 255] ^ TD1[t32 >>> 8 & 255] ^ TD2[t22 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m12;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t32 >>> 16 & 255] ^ TD3[t22 >>> 24] ^ m13;
    s2 = TD0[t22 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t32 >>> 24] ^ m14;
    s3 = TD0[t32 & 255] ^ TD1[t22 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m15;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m16;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m17;
    t22 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m18;
    t32 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m19;
    s0 = TD0[t0 & 255] ^ TD1[t32 >>> 8 & 255] ^ TD2[t22 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m20;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t32 >>> 16 & 255] ^ TD3[t22 >>> 24] ^ m21;
    s2 = TD0[t22 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t32 >>> 24] ^ m22;
    s3 = TD0[t32 & 255] ^ TD1[t22 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m23;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m24;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m25;
    t22 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m26;
    t32 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m27;
    s0 = TD0[t0 & 255] ^ TD1[t32 >>> 8 & 255] ^ TD2[t22 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m28;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t32 >>> 16 & 255] ^ TD3[t22 >>> 24] ^ m29;
    s2 = TD0[t22 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t32 >>> 24] ^ m30;
    s3 = TD0[t32 & 255] ^ TD1[t22 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m31;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m32;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m33;
    t22 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m34;
    t32 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m35;
    dst32[p] = (invSbox[t0 & 255] | invSbox[t32 >>> 8 & 255] << 8 | invSbox[t22 >>> 16 & 255] << 16 | invSbox[t1 >>> 24] << 24) ^ m36 ^ c0;
    dst32[p + 1] = (invSbox[t1 & 255] | invSbox[t0 >>> 8 & 255] << 8 | invSbox[t32 >>> 16 & 255] << 16 | invSbox[t22 >>> 24] << 24) ^ m37 ^ c1;
    dst32[p + 2] = (invSbox[t22 & 255] | invSbox[t1 >>> 8 & 255] << 8 | invSbox[t0 >>> 16 & 255] << 16 | invSbox[t32 >>> 24] << 24) ^ m38 ^ c2;
    dst32[p + 3] = (invSbox[t32 & 255] | invSbox[t22 >>> 8 & 255] << 8 | invSbox[t1 >>> 16 & 255] << 16 | invSbox[t0 >>> 24] << 24) ^ m39 ^ c3;
    c0 = n0;
    c1 = n1;
    c2 = n2;
    c3 = n3;
  }
  BLK[0] = c0;
  BLK[1] = c1;
  BLK[2] = c2;
  BLK[3] = c3;
}
var cbc = /* @__PURE__ */ wrapCipher({ blockSize: 16, nonceLength: 16 }, function aescbc(key, iv, opts = {}) {
  const pkcs5 = paddingEnabled(opts);
  return {
    encrypt(plaintext, dst) {
      const outLen = validateBlockEncrypt(plaintext, pkcs5, dst);
      try {
        const tw = expandKeyInto(key, XK);
        const out = dst ?? new Uint8Array(outLen);
        let c0 = le32(iv, 0), c1 = le32(iv, 4), c2 = le32(iv, 8), c3 = le32(iv, 12);
        const len = plaintext.length;
        const full = len - len % BLOCK_SIZE;
        const o = tw - 40;
        if (full > 0) {
          if (isLE && ((plaintext.byteOffset | out.byteOffset) & 3) === 0) {
            let off = 0;
            while (off < full) {
              const chunk = full - off > MAX_ALIGNED_CHUNK ? MAX_ALIGNED_CHUNK : full - off;
              const n32 = chunk >>> 2;
              const s32 = new Int32Array(plaintext.buffer, plaintext.byteOffset + off, n32);
              const d32 = new Int32Array(out.buffer, out.byteOffset + off, n32);
              cbcEncLoop(c0, c1, c2, c3, s32, d32, n32, o);
              c0 = BLK[0];
              c1 = BLK[1];
              c2 = BLK[2];
              c3 = BLK[3];
              off += chunk;
            }
          } else {
            try {
              let off = 0;
              while (off < full) {
                const chunk = full - off > 4096 ? 4096 : full - off;
                const n32 = chunk >>> 2;
                for (let i2 = 0, p = off; i2 < n32; i2++, p += 4)
                  IO_CHUNK[i2] = le32(plaintext, p);
                cbcEncLoop(c0, c1, c2, c3, IO_CHUNK, IO_CHUNK, n32, o);
                c0 = BLK[0];
                c1 = BLK[1];
                c2 = BLK[2];
                c3 = BLK[3];
                for (let i2 = 0, p = off; i2 < n32; i2++, p += 4)
                  putLE32(out, p, IO_CHUNK[i2]);
                off += chunk;
              }
            } finally {
              IO_CHUNK.fill(0);
            }
          }
        }
        if (pkcs5) {
          const rem = len - full;
          const padByte = BLOCK_SIZE - rem;
          try {
            for (let i2 = 0; i2 < rem; i2++)
              CTR_TAIL[i2] = plaintext[full + i2];
            for (let i2 = rem; i2 < BLOCK_SIZE; i2++)
              CTR_TAIL[i2] = padByte;
            aesEncBlockXK(c0 ^ le32(CTR_TAIL, 0), c1 ^ le32(CTR_TAIL, 4), c2 ^ le32(CTR_TAIL, 8), c3 ^ le32(CTR_TAIL, 12), tw);
            putLE32(out, full, BLK[0]);
            putLE32(out, full + 4, BLK[1]);
            putLE32(out, full + 8, BLK[2]);
            putLE32(out, full + 12, BLK[3]);
          } finally {
            CTR_TAIL.fill(0);
          }
        }
        return out;
      } finally {
        XK.fill(0);
        BLK.fill(0);
      }
    },
    decrypt(ciphertext, dst) {
      validateBlockDecrypt(ciphertext, dst);
      const len = ciphertext.length;
      let out;
      try {
        const tw = expandKeyDecInto(key, XK);
        out = dst ?? new Uint8Array(len);
        let c0 = le32(iv, 0), c1 = le32(iv, 4), c2 = le32(iv, 8), c3 = le32(iv, 12);
        const o = tw - 40;
        if (len > 0) {
          if (isLE && ((ciphertext.byteOffset | out.byteOffset) & 3) === 0) {
            let off = 0;
            while (off < len) {
              const chunk = len - off > MAX_ALIGNED_CHUNK ? MAX_ALIGNED_CHUNK : len - off;
              const n32 = chunk >>> 2;
              const s32 = new Int32Array(ciphertext.buffer, ciphertext.byteOffset + off, n32);
              const d32 = new Int32Array(out.buffer, out.byteOffset + off, n32);
              cbcDecLoop(c0, c1, c2, c3, s32, d32, n32, o);
              c0 = BLK[0];
              c1 = BLK[1];
              c2 = BLK[2];
              c3 = BLK[3];
              off += chunk;
            }
          } else {
            try {
              let off = 0;
              while (off < len) {
                const chunk = len - off > 4096 ? 4096 : len - off;
                const n32 = chunk >>> 2;
                for (let i2 = 0, p = off; i2 < n32; i2++, p += 4)
                  IO_CHUNK[i2] = le32(ciphertext, p);
                cbcDecLoop(c0, c1, c2, c3, IO_CHUNK, IO_CHUNK, n32, o);
                c0 = BLK[0];
                c1 = BLK[1];
                c2 = BLK[2];
                c3 = BLK[3];
                for (let i2 = 0, p = off; i2 < n32; i2++, p += 4)
                  putLE32(out, p, IO_CHUNK[i2]);
                off += chunk;
              }
            } finally {
              IO_CHUNK.fill(0);
            }
          }
        }
      } finally {
        XK.fill(0);
        BLK.fill(0);
      }
      return validatePKCS(out, pkcs5);
    }
  };
});

// src/consts.js
var KEY = "tltv:consts";
var FIELDS = ["salt", "edc005", "b64", "cookieHeaders", "portalCode", "apk", "apkVer", "spkgVer", "device", "o3"];
var _memo = null;
function decryptBlob(blob) {
  const k = globalThis.kino;
  const txt = k.crypto.decrypt("aes-128-cbc", {
    key: k.secret("constKey"),
    iv: blob.iv,
    ivEncoding: "hex",
    data: blob.data,
    inputEncoding: "base64",
    outputEncoding: "utf8"
  });
  const o = JSON.parse(txt);
  for (const f of FIELDS) if (o[f] == null || o[f] === "") return null;
  const q = o.o3, n = (a, l) => Array.isArray(a) && a.length === l && a.every((x2) => typeof x2 === "number");
  if (!n(q.k, 64) || !n(q.round1, 16) || !/^([0-9a-f]{2})+$/i.test(String(q.salt))) return null;
  return o;
}
var validBlob = (b) => !!b && b.v === 1 && typeof b.iv === "string" && typeof b.data === "string";
function consts() {
  if (_memo) return _memo;
  try {
    const raw = globalThis.kino.storage.get(KEY);
    if (!raw) return null;
    const blob = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!validBlob(blob)) return null;
    _memo = decryptBlob(blob);
    return _memo;
  } catch (e) {
    return null;
  }
}
var hasConsts = () => consts() != null;
var AT_KEY = KEY + ":at";
var CONSTS_FRESH_MS = 24 * 3600 * 1e3;
function constsFresh() {
  try {
    return hasConsts() && Date.now() - Number(globalThis.kino.storage.get(AT_KEY) || 0) < CONSTS_FRESH_MS;
  } catch (_) {
    return false;
  }
}
function needConsts() {
  const c = consts();
  if (c) return c;
  const e = new Error("TeleLatino no est\xE1 activado (faltan constantes)");
  e.code = "no_consts";
  throw e;
}
async function refreshConsts() {
  const k = globalThis.kino;
  try {
    const blob = await k.vault.get();
    if (!validBlob(blob)) throw Object.assign(new Error("blob inv\xE1lido"), { code: "unavailable" });
    const prev = k.storage.get(KEY);
    k.storage.set(KEY, JSON.stringify({ v: 1, iv: blob.iv, data: blob.data }));
    _memo = null;
    if (!consts()) {
      if (prev != null) k.storage.set(KEY, prev);
      else k.storage.remove(KEY);
      _memo = null;
      throw Object.assign(new Error("no descifra"), { code: "unavailable" });
    }
    try {
      k.storage.set(AT_KEY, String(Date.now()));
    } catch (_) {
    }
    return { ok: true };
  } catch (e) {
    if (consts()) return { ok: true };
    return { ok: false, code: e && e.code || "unavailable" };
  }
}

// src/crypto.js
function utf8Encode(str4) {
  const s = String(str4 == null ? "" : str4);
  const out = [];
  for (let i2 = 0; i2 < s.length; i2++) {
    let c = s.charCodeAt(i2);
    if (c < 128) out.push(c);
    else if (c < 2048) out.push(192 | c >> 6, 128 | c & 63);
    else if (c >= 55296 && c <= 56319 && i2 + 1 < s.length) {
      const c2 = s.charCodeAt(i2 + 1);
      if (c2 >= 56320 && c2 <= 57343) {
        c = 65536 + (c - 55296 << 10) + (c2 - 56320);
        i2++;
        out.push(240 | c >> 18, 128 | c >> 12 & 63, 128 | c >> 6 & 63, 128 | c & 63);
      } else out.push(239, 191, 189);
    } else out.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
  }
  return new Uint8Array(out);
}
function utf8Decode(bytes) {
  const b = bytes || [];
  let s = "";
  let i2 = 0;
  while (i2 < b.length) {
    const c = b[i2++];
    if (c < 128) s += String.fromCharCode(c);
    else if (c >= 192 && c < 224) s += String.fromCharCode((c & 31) << 6 | b[i2++] & 63);
    else if (c >= 224 && c < 240)
      s += String.fromCharCode((c & 15) << 12 | (b[i2++] & 63) << 6 | b[i2++] & 63);
    else if (c >= 240) {
      const cp = (c & 7) << 18 | (b[i2++] & 63) << 12 | (b[i2++] & 63) << 6 | b[i2++] & 63;
      const u = cp - 65536;
      s += String.fromCharCode(55296 + (u >> 10), 56320 + (u & 1023));
    } else s += "\uFFFD";
  }
  return s;
}
var utf8 = utf8Encode;
function hexToBytes3(hex) {
  if (hex.length % 2 !== 0) throw new Error("hex: longitud impar");
  const out = new Uint8Array(hex.length / 2);
  for (let i2 = 0; i2 < out.length; i2++) {
    const v = parseInt(hex.substr(i2 * 2, 2), 16);
    if (Number.isNaN(v)) throw new Error("hex: car\xE1cter inv\xE1lido");
    out[i2] = v;
  }
  return out;
}
function bytesToHex3(b) {
  let s = "";
  for (let i2 = 0; i2 < b.length; i2++) s += b[i2].toString(16).padStart(2, "0");
  return s;
}
var COOKIE_S_MAGIC = new Uint8Array([111, 49]);
function md5Hex(input) {
  const b = typeof input === "string" ? utf8(input) : input;
  return bytesToHex3(md5(b));
}
function x25519Base(scalar) {
  return x25519.getPublicKey(scalar);
}
function x255192(scalar, point) {
  return x25519.getSharedSecret(scalar, point);
}
function field164(scalar) {
  return x25519Base(scalar);
}
function concat(...arrs) {
  let n = 0;
  for (const a of arrs) n += a.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const a of arrs) {
    out.set(a, o);
    o += a.length;
  }
  return out;
}
function deriveKeyD(scalar) {
  const EDC005 = hexToBytes3(needConsts().edc005);
  const shared = x255192(scalar, EDC005);
  return md5(concat(shared, EDC005, x25519Base(scalar)));
}
var _rev = null;
var _revFor = "";
function rev2() {
  const A = needConsts().b64;
  if (_revFor !== A) {
    _rev = {};
    for (let i2 = 0; i2 < A.length; i2++) _rev[A[i2]] = i2;
    _revFor = A;
  }
  return _rev;
}
function customB64Encode(bytes) {
  const B64_ALPHABET = needConsts().b64;
  let out = "";
  let i2 = 0;
  for (; i2 + 2 < bytes.length; i2 += 3) {
    const n = bytes[i2] << 16 | bytes[i2 + 1] << 8 | bytes[i2 + 2];
    out += B64_ALPHABET[n >> 18 & 63] + B64_ALPHABET[n >> 12 & 63] + B64_ALPHABET[n >> 6 & 63] + B64_ALPHABET[n & 63];
  }
  const rem = bytes.length - i2;
  if (rem === 1) {
    const n = bytes[i2] << 16;
    out += B64_ALPHABET[n >> 18 & 63] + B64_ALPHABET[n >> 12 & 63];
  } else if (rem === 2) {
    const n = bytes[i2] << 16 | bytes[i2 + 1] << 8;
    out += B64_ALPHABET[n >> 18 & 63] + B64_ALPHABET[n >> 12 & 63] + B64_ALPHABET[n >> 6 & 63];
  }
  return out;
}
function customB64Decode(str4) {
  let s = str4;
  while (s.length > 0 && s[s.length - 1] === "=") s = s.slice(0, -1);
  if (s.length % 4 === 1) throw new Error("custom_b64: longitud inv\xE1lida");
  const REV = rev2();
  const out = new Uint8Array(Math.floor(s.length * 6 / 8));
  let acc = 0;
  let bits2 = 0;
  let o = 0;
  for (let i2 = 0; i2 < s.length; i2++) {
    const v = REV[s[i2]];
    if (v === void 0) throw new Error("custom_b64: car\xE1cter fuera de alfabeto");
    acc = acc << 6 | v;
    bits2 += 6;
    if (bits2 >= 8) {
      bits2 -= 8;
      out[o++] = acc >> bits2 & 255;
      acc &= (1 << bits2) - 1;
    }
  }
  return out;
}
function contentEncryptJs(plain, keyD) {
  return customB64Encode(cbc(keyD, keyD).encrypt(plain));
}
var _mapFor = "";
var _toStd = null;
var _toCustom = null;
function maps() {
  const A = needConsts().b64;
  if (_mapFor !== A) {
    _toStd = new Int16Array(128).fill(-1);
    _toCustom = new Int16Array(128).fill(-1);
    for (let i2 = 0; i2 < 64; i2++) {
      _toStd[A.charCodeAt(i2)] = STD_B64.charCodeAt(i2);
      _toCustom[STD_B64.charCodeAt(i2)] = A.charCodeAt(i2);
    }
    _mapFor = A;
  }
}
function codesToString(u83) {
  let out = "";
  for (let i2 = 0; i2 < u83.length; i2 += 8192) out += String.fromCharCode.apply(null, u83.subarray(i2, i2 + 8192));
  return out;
}
function translate(str4, n, table, padTo4) {
  const pad = padTo4 ? (4 - n % 4) % 4 : 0;
  const out = new Uint8Array(n + pad);
  for (let i2 = 0; i2 < n; i2++) {
    const c = str4.charCodeAt(i2);
    const v = c < 128 ? table[c] : -1;
    if (v < 0) throw new Error("custom_b64: car\xE1cter fuera de alfabeto");
    out[i2] = v;
  }
  out.fill(61, n);
  return codesToString(out);
}
function customToStd(str4) {
  let n = str4.length;
  while (n > 0 && str4.charCodeAt(n - 1) === 61) n--;
  if (n % 4 === 1) throw new Error("custom_b64: longitud inv\xE1lida");
  maps();
  return translate(str4, n, _toStd, true);
}
function stdToCustom(b64) {
  let n = b64.length;
  while (n > 0 && b64.charCodeAt(n - 1) === 61) n--;
  maps();
  return translate(b64, n, _toCustom, false);
}
function nativeFn(name) {
  const c = globalThis.kino && globalThis.kino.crypto;
  return c && typeof c[name] === "function" ? c : null;
}
var AES = "aes-128-cbc";
function contentDecryptNative(blob, keyD, outputEncoding) {
  const c = nativeFn("decrypt");
  if (!c) return null;
  try {
    const k = bytesToHex3(keyD);
    const r = c.decrypt(AES, { key: k, keyEncoding: "hex", iv: k, ivEncoding: "hex", data: customToStd(blob), inputEncoding: "base64", outputEncoding });
    return typeof r === "string" ? r : null;
  } catch (_) {
    return null;
  }
}
function contentEncrypt(plain, keyD) {
  const c = nativeFn("encrypt");
  if (c) {
    try {
      const k = bytesToHex3(keyD);
      const r = c.encrypt(AES, { key: k, keyEncoding: "hex", iv: k, ivEncoding: "hex", data: stdB64Encode(plain), inputEncoding: "base64", outputEncoding: "base64" });
      if (typeof r === "string") return stdToCustom(r);
    } catch (_) {
    }
  }
  return contentEncryptJs(plain, keyD);
}
var STD_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function stdB64Encode(bytes) {
  let out = "";
  let i2 = 0;
  for (; i2 + 2 < bytes.length; i2 += 3) {
    const n = bytes[i2] << 16 | bytes[i2 + 1] << 8 | bytes[i2 + 2];
    out += STD_B64[n >> 18 & 63] + STD_B64[n >> 12 & 63] + STD_B64[n >> 6 & 63] + STD_B64[n & 63];
  }
  const rem = bytes.length - i2;
  if (rem === 1) {
    const n = bytes[i2] << 16;
    out += STD_B64[n >> 18 & 63] + STD_B64[n >> 12 & 63] + "==";
  } else if (rem === 2) {
    const n = bytes[i2] << 16 | bytes[i2 + 1] << 8;
    out += STD_B64[n >> 18 & 63] + STD_B64[n >> 12 & 63] + STD_B64[n >> 6 & 63] + "=";
  }
  return out;
}
function contentDecrypt(blob, keyD) {
  const hex = contentDecryptNative(blob, keyD, "hex");
  return hex !== null ? hexToBytes3(hex) : cbc(keyD, keyD).decrypt(customB64Decode(blob));
}
function mintCookieS(f164) {
  return customB64Encode(concat(COOKIE_S_MAGIC, f164));
}
function mintCookieD(scalar) {
  return contentEncrypt(utf8(needConsts().cookieHeaders), deriveKeyD(scalar));
}
function randomScalar() {
  const k = globalThis.kino;
  if (k && k.crypto && typeof k.crypto.randomBytes === "function") {
    return hexToBytes3(k.crypto.randomBytes(32));
  }
  const out = new Uint8Array(32);
  globalThis.crypto.getRandomValues(out);
  return out;
}

// src/session.js
function sessionFromScalar(scalar) {
  const pub = field164(scalar);
  return {
    scalar,
    pub,
    keyD: deriveKeyD(scalar),
    cookieD: mintCookieD(scalar),
    cookieS: mintCookieS(pub),
    userToken: "",
    userId: "",
    sn: ""
  };
}
function newSession() {
  return sessionFromScalar(randomScalar());
}
function cookieHeader(sess) {
  return `d=${sess.cookieD};s=${sess.cookieS}`;
}

// src/constants.js
var PORTAL_HOST = "dcs.xifhzu.com";
var PORTAL_HOST_SPARE = "dcs.dfhlnb.com";
var VOD_SECTIONS = ["magispro_Recommend", "magispro_moviestv", "magispro_seriestv"];
var FEATURED_CODES = ["latinotvod_featured01", "latinotvod_featured02", "latinotvod_featured03", "latinotvod_featured04", "latinotvod_featured05"];

// src/portal.js
var _preferred = null;
function hostOrder() {
  const all = [PORTAL_HOST, PORTAL_HOST_SPARE];
  return _preferred ? [_preferred, ...all.filter((h) => h !== _preferred)] : all;
}
function isTransport(e) {
  return !(e instanceof PortalError) || /^(http|decode)/.test(String(e.returnCode));
}
var PortalError = class extends Error {
  constructor(returnCode, message2, path2) {
    super(`${path2}: returnCode=${returnCode} ${JSON.stringify(message2)}`);
    this.name = "PortalError";
    this.returnCode = returnCode;
    this.detail = message2;
  }
};
function buildRequestBody(sess, endpoint, bean, { authed: authed2 = true, host } = {}) {
  const C = needConsts();
  const deviceBody = { ...C.device, sn: sess.sn || "", deviceToken: "", reserve1: "" };
  const body = {
    ...deviceBody,
    ...authed2 ? { userId: sess.userId || "", userToken: sess.userToken } : {},
    ...bean || {}
  };
  const wire = contentEncrypt(utf8Encode(JSON.stringify(body)), sess.keyD);
  return {
    url: "https://" + (host || PORTAL_HOST) + "/api/portalCore/" + endpoint,
    headers: {
      apk: C.apk,
      apkVer: C.apkVer,
      spkgVer: C.spkgVer,
      "Content-type": "application/json;charset=utf-8",
      "Cache-Control": "no-store",
      Cookie: cookieHeader(sess)
    },
    body: wire
  };
}
function nativeText(txt, keyD) {
  const b64 = contentDecryptNative(txt, keyD, "base64");
  if (b64 === null) return null;
  if (b64.startsWith("H4sI")) {
    const k2 = globalThis.kino.crypto;
    if (typeof k2.gunzip !== "function") return null;
    try {
      const t4 = k2.gunzip(b64);
      return typeof t4 === "string" ? t4 : null;
    } catch (_) {
      return null;
    }
  }
  const k = globalThis.kino.crypto;
  if (typeof k.convert === "function") {
    try {
      const t4 = k.convert(b64, "base64", "utf8");
      if (typeof t4 === "string") return t4;
    } catch (_) {
    }
  }
  return contentDecryptNative(txt, keyD, "utf8");
}
function decodeResponse(rawText, keyD, status = 0) {
  const txt = String(rawText == null ? "" : rawText).trim();
  try {
    const obj2 = JSON.parse(txt);
    if (obj2 && typeof obj2 === "object" && !Array.isArray(obj2)) return obj2;
  } catch (_) {
  }
  if (!txt || txt[0] === "<" || txt[0] === "!" || status >= 400) {
    throw new PortalError(
      "http" + (status || "?"),
      "respuesta no-JSON (" + txt.slice(0, 80) + ")",
      "portal"
    );
  }
  let obj;
  try {
    let text3 = nativeText(txt, keyD);
    if (text3 === null) {
      let pt = contentDecrypt(txt, keyD);
      if (pt[0] === 31 && pt[1] === 139) pt = gunzipSync(pt);
      text3 = utf8Decode(pt);
    }
    obj = JSON.parse(text3);
  } catch (e) {
    throw new PortalError("decode", "respuesta no descifrable: " + (e && e.name), "portal");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new PortalError("decode", "respuesta descifrada no es objeto JSON", "portal");
  }
  return obj;
}
async function call(sess, endpoint, bean, { authed: authed2 = true, host, fetchImpl } = {}) {
  const f = fetchImpl || globalThis.kino?.fetch;
  if (typeof f !== "function") throw new PortalError("transport", "fetch no disponible", endpoint);
  let lastErr;
  for (const h of host ? [host] : hostOrder()) {
    let ans;
    try {
      const { url, headers, body } = buildRequestBody(sess, endpoint, bean, { authed: authed2, host: h });
      const res = await f(url, { method: "POST", headers, body, cookies: false });
      const status = Number(res?.status) || 0;
      let text3;
      if (typeof res?.text === "function") text3 = await res.text();
      else if (typeof res?.body === "string") text3 = res.body;
      else if (res?.body instanceof Uint8Array) text3 = utf8Decode(res.body);
      else text3 = "";
      ans = decodeResponse(text3, sess.keyD, status);
    } catch (e) {
      if (!isTransport(e)) throw e;
      lastErr = e;
      continue;
    }
    if (!host) _preferred = h;
    if (String(ans.returnCode) !== "0") {
      throw new PortalError(ans.returnCode, ans.errorMessage, endpoint);
    }
    return ans;
  }
  throw lastErr;
}
async function callGet(sess, pathWithQuery, { fetchImpl } = {}) {
  const f = fetchImpl || globalThis.kino?.fetch;
  if (typeof f !== "function") throw new PortalError("transport", "fetch no disponible", pathWithQuery);
  const { headers } = buildRequestBody(sess, "x", {});
  let lastErr;
  for (const h of hostOrder()) {
    let ans;
    try {
      const res = await f("https://" + h + "/api/portalCore/" + pathWithQuery, { method: "GET", headers, cookies: false });
      const status = Number(res?.status) || 0;
      const text3 = typeof res?.text === "function" ? await res.text() : typeof res?.body === "string" ? res.body : "";
      ans = decodeResponse(text3, sess.keyD, status);
    } catch (e) {
      if (!isTransport(e)) throw e;
      lastErr = e;
      continue;
    }
    _preferred = h;
    if (String(ans.returnCode) !== "0") throw new PortalError(ans.returnCode, ans.errorMessage, pathWithQuery);
    return ans;
  }
  throw lastErr;
}

// src/relay/store.js
function storage() {
  return typeof kino !== "undefined" && kino && kino.storage ? kino.storage : null;
}
function log(m) {
  try {
    kino.log("store: " + m);
  } catch (_) {
  }
}
function getText(key) {
  const s = storage();
  if (!s) return null;
  try {
    const v = s.get(key);
    return typeof v === "string" ? v : null;
  } catch (_) {
    return null;
  }
}
function getJson(key) {
  const t4 = getText(key);
  if (t4 === null) return null;
  try {
    return JSON.parse(t4);
  } catch (_) {
    remove(key);
    return null;
  }
}
function setText(key, text3, opts) {
  if (typeof text3 !== "string") throw new TypeError("store.setText(" + key + "): the value must be a string");
  const s = storage();
  if (!s) return false;
  try {
    if (opts && opts.ttlMs) s.set(key, text3, { ttlMs: opts.ttlMs });
    else s.set(key, text3);
    return true;
  } catch (e) {
    log("set " + key + " failed: " + (e && (e.code || e.message) || e));
    return false;
  }
}
function setJson(key, obj, opts) {
  return setText(key, JSON.stringify(obj), opts);
}
function remove(key) {
  const s = storage();
  if (!s) return;
  try {
    s.remove(key);
  } catch (_) {
  }
}

// src/relay/mode.js
var MODE_KEY = "tltv:mode";
var RETRY_MS = 6 * 60 * 6e4;
function relayMode() {
  const o = getJson(MODE_KEY);
  return o && o.relay === true ? o : null;
}
function setRelayMode(now = Date.now()) {
  const prev = relayMode();
  setJson(MODE_KEY, { relay: true, since: prev && prev.since || now, retryAt: now + RETRY_MS });
}
function clearRelayMode() {
  remove(MODE_KEY);
}
function directRetryDue(now = Date.now()) {
  const m = relayMode();
  return !m || now >= Number(m.retryAt || 0);
}

// src/auth.js
var _cached = null;
function log2(...args) {
  try {
    const k = globalThis.kino;
    if (k && typeof k.log === "function") k.log(...args);
  } catch (_) {
  }
}
function store() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}
var STORE_KEY = "tltv:session";
function loadStored() {
  const st = store();
  if (!st) return null;
  try {
    const o = JSON.parse(st.get(STORE_KEY) || "null");
    if (!o || !o.scalar || !o.userToken) return null;
    const sess = sessionFromScalar(hexToBytes3(o.scalar));
    sess.userToken = o.userToken;
    sess.userId = o.userId || "";
    sess.sn = o.sn || "";
    sess.meta = o.meta || null;
    return sess;
  } catch (_) {
    return null;
  }
}
function saveStored(sess) {
  const st = store();
  if (!st) return;
  try {
    st.set(STORE_KEY, JSON.stringify({
      scalar: bytesToHex3(sess.scalar),
      sn: sess.sn,
      userToken: sess.userToken,
      userId: sess.userId,
      meta: sess.meta || null
    }));
  } catch (_) {
  }
}
function stale(sess, now = Date.now()) {
  return !sess.meta || sess.meta.tokenExp > 0 && now >= sess.meta.tokenExp;
}
function hasSession() {
  if (!hasConsts()) return false;
  if (_cached && !stale(_cached)) return true;
  const s = loadStored();
  return !!(s && !stale(s));
}
function jwtPayload(token) {
  const seg = String(token || "").split(".")[1] || "";
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const out = [];
  let val = 0, bits2 = 0;
  for (const c of seg) {
    const i2 = A.indexOf(c);
    if (i2 < 0) continue;
    val = (val << 6 | i2) & 16777215;
    bits2 += 6;
    if (bits2 >= 8) {
      bits2 -= 8;
      out.push(val >> bits2 & 255);
    }
  }
  try {
    return JSON.parse(utf8Decode(Uint8Array.from(out)));
  } catch (_) {
    return null;
  }
}
function accountMeta(data, now = Date.now()) {
  const jwt = jwtPayload(data.jwtToken);
  let auths = data.authInfoList;
  if (typeof auths === "string") {
    try {
      auths = JSON.parse(auths);
    } catch (_) {
      auths = [];
    }
  }
  const until = (Array.isArray(auths) ? auths : []).filter((a) => a && String(a.status) === "1" && a.invalidTime).map((a) => String(a.invalidTime)).sort().pop();
  const days = Number(data.remainingDays);
  return {
    loginAt: now,
    tokenExp: jwt && Number(jwt.exp) > 0 ? Number(jwt.exp) * 1e3 : 0,
    remainingDays: Number.isFinite(days) ? days : null,
    memberUntil: until || "",
    getFreeAuthFlag: data.getFreeAuthFlag || "no",
    getFreeAuthDays: data.getFreeAuthDays || "",
    hasFreeAuth: data.hasFreeAuth || "0"
  };
}
function membershipExpired(meta, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(meta?.memberUntil || ""));
  if (m) return now >= new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  const days = meta?.remainingDays;
  if (typeof days === "number" && Number.isFinite(days) && meta.loginAt) return now >= meta.loginAt + days * 864e5;
  return false;
}
function canActivateTrial(meta) {
  return meta?.getFreeAuthFlag === "yes" && meta?.hasFreeAuth !== "1";
}
function randHex(n) {
  const rb = globalThis.kino && globalThis.kino.crypto && globalThis.kino.crypto.randomBytes;
  if (typeof rb === "function") {
    const h = String(rb(n)).toLowerCase().replace(/[^0-9a-f]/g, "");
    if (h.length >= n * 2) return h.slice(0, n * 2);
  }
  let s = "";
  for (let i2 = 0; i2 < n * 2; i2++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}
function randMac() {
  return randHex(6).match(/.{2}/g).join(":");
}
async function anonSession({ fetchImpl } = {}) {
  const sess = newSession();
  const fp = { sn: "", androidId: randHex(8), cpuId: randHex(8), serialNumber: randHex(8), etheMac: randMac(), wifiMac: randMac() };
  const tokData = (await call(sess, "v3/snToken", fp, { authed: false, fetchImpl })).data || {};
  const snTok = tokData.snToken;
  if (!snTok) throw Object.assign(new Error("TeleLatino no devolvi\xF3 snToken"), { code: "no_token" });
  const sn = (tokData.sn || md5Hex(snTok + needConsts().salt)).toLowerCase();
  sess.sn = sn;
  const act = (await call(sess, "v8/active", {
    snToken: snTok,
    authVersion: "",
    authCode: "",
    preCode: "",
    macAddr: randMac(),
    reserve1: "",
    openNum: 4,
    channel: "default",
    matadata: "",
    signdata: "",
    sn
  }, { authed: false, fetchImpl })).data || {};
  sess.userToken = act.userToken || "";
  sess.userId = act.userId || "";
  sess.meta = accountMeta(act);
  if (!sess.userToken) throw Object.assign(new Error("TeleLatino no devolvi\xF3 sesi\xF3n"), { code: "no_token" });
  log2("anon: active ok", { userId: sess.userId, free: act.getFreeAuthFlag });
  return sess;
}
function isTransport2(e) {
  return /^(http|decode|transport)/.test(String(e && e.returnCode));
}
function shouldRelay(e) {
  if (!e) return false;
  if (e.code === "no_token" || e.code === "getfree_denied") return true;
  return e instanceof PortalError && !isTransport2(e);
}
var inRelay = () => !!relayMode() && !hasSession();
async function connect({ fetchImpl, direct = false } = {}) {
  let sess = await getSession({ fetchImpl });
  if (sess && !membershipExpired(sess.meta)) {
    clearRelayMode();
    return { sess };
  }
  if (!direct && relayMode() && !directRetryDue()) return { relay: true };
  resetSession();
  try {
    sess = await activate({ fetchImpl });
    clearRelayMode();
    return { sess };
  } catch (e) {
    if (!shouldRelay(e)) throw e;
    setRelayMode();
    log2("relay: activaci\xF3n directa fall\xF3", e && (e.code || e.returnCode));
    return { relay: true };
  }
}
async function getSession({ fetchImpl } = {}) {
  if (_cached && !stale(_cached)) return _cached;
  const stored2 = loadStored();
  if (stored2 && !stale(stored2)) {
    _cached = stored2;
    return stored2;
  }
  if (stored2) {
    try {
      const hd = (await call(stored2, "v5/heartbeat", {}, { fetchImpl })).data || {};
      if (hd.userToken) {
        stored2.userToken = hd.userToken;
        stored2.meta = { ...stored2.meta || {}, loginAt: (stored2.meta || {}).loginAt || Date.now(), tokenExp: Date.now() + (Number(hd.availableTime) || 28800) * 1e3 };
        _cached = stored2;
        saveStored(stored2);
        return stored2;
      }
    } catch (_) {
    }
  }
  return null;
}
async function activate({ fetchImpl } = {}) {
  const sess = await anonSession({ fetchImpl });
  if (canActivateTrial(sess.meta)) {
    try {
      await call(sess, "v2/getFree", { portalCode: needConsts().portalCode }, { fetchImpl });
    } catch (e) {
      if (e instanceof PortalError && !isTransport2(e)) e.code = "getfree_denied";
      throw e;
    }
    const auth = (await call(sess, "v9/getAuthInfo", { type: "1", lang: "en" }, { fetchImpl })).data || {};
    sess.meta = { ...sess.meta, ...accountMeta(auth) };
    log2("activate: trial ok", { days: sess.meta.remainingDays });
  }
  _cached = sess;
  saveStored(sess);
  return sess;
}
function resetSession() {
  _cached = null;
  const st = store();
  if (st && typeof st.remove === "function") {
    try {
      st.remove(STORE_KEY);
    } catch (_) {
    }
  }
}
function isExpired(e) {
  if (!(e instanceof PortalError)) return false;
  const code = String(e.returnCode == null ? "" : e.returnCode);
  const msg = String(e.message || "") + String(e.detail || "");
  return code.startsWith("aaa") || msg.includes("\u767B\u5F55");
}
async function withAuth(fn, { fetchImpl } = {}) {
  if (inRelay()) throw Object.assign(new Error("TeleLatino TV: no disponible en modo alterno"), { code: "unavailable", relayOnly: true });
  let sess = await getSession({ fetchImpl });
  if (!sess || membershipExpired(sess.meta)) {
    resetSession();
    sess = await activate({ fetchImpl });
  }
  try {
    return await fn(sess);
  } catch (e) {
    if (!isExpired(e)) throw e;
    resetSession();
    const fresh = await activate({ fetchImpl });
    return await fn(fresh);
  }
}

// src/relay/config.js
var DEFAULT_SERVER = "https://x.xkplugins.site";
var PLUGIN_VERSION = "0.14.1";
var MIN_KINO_FLOOR = "0.9.91";
var PLUGIN_ID = "telelatino-tv";
function serverUrl() {
  return DEFAULT_SERVER;
}
function lang() {
  try {
    return (typeof kino !== "undefined" && kino.lang) === "en" ? "en" : "es";
  } catch (_) {
    return "es";
  }
}

// src/relay/kinoGate.js
var MIN_KEY = "tltv:relay:minKino";
var VER = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})/;
function parseVersion(v) {
  const m = typeof v === "string" ? VER.exec(v.trim()) : null;
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function cmp(a, b) {
  for (let i2 = 0; i2 < 3; i2++) if (a[i2] !== b[i2]) return a[i2] - b[i2];
  return 0;
}
function kinoVersion() {
  try {
    return typeof kino.appVersion === "string" ? kino.appVersion : "";
  } catch (_) {
    return "";
  }
}
function minKino() {
  const floor = parseVersion(MIN_KINO_FLOOR);
  const told = parseVersion(getText(MIN_KEY) || "");
  return told && cmp(told, floor) > 0 ? told.join(".") : floor.join(".");
}
function learnMinKino(v) {
  const p = parseVersion(v || "");
  if (p) setText(MIN_KEY, p.join("."));
}
function kinoTooOld() {
  const have = parseVersion(kinoVersion());
  return !!have && cmp(have, parseVersion(minKino())) < 0;
}
function updateKinoText() {
  let en = false;
  try {
    en = String(kino.lang || "es").startsWith("en");
  } catch (_) {
  }
  return updateKinoTextIn(en ? "en" : "es");
}
function updateKinoError() {
  const e = kino.error("unavailable", "TeleLatino TV: Kino " + (kinoVersion() || "?") + " is older than " + minKino(), { userMessage: updateKinoText() });
  try {
    e.updateKino = true;
  } catch (_) {
  }
  return e;
}
function isUpdateKino(e) {
  return !!e && (e.updateKino === true || /is older than \d/.test(String(e.message || "")));
}
function updateKinoView() {
  return {
    type: "Scaffold",
    body: {
      type: "Column",
      mainAxisAlignment: "center",
      crossAxisAlignment: "center",
      padding: 24,
      gap: 16,
      children: [
        { type: "Icon", name: "download" },
        { type: "Text", style: "h3", text: "Actualiza Kino", textEn: "Update Kino" },
        { type: "Text", style: "p", text: updateKinoTextIn("es"), textEn: updateKinoTextIn("en") }
      ]
    }
  };
}
function updateKinoTextIn(lng) {
  const need = minKino();
  return lng === "en" ? `TeleLatino TV needs Kino ${need} or newer. Open Settings \u25B8 App \u25B8 Settings for all profiles \u25B8 Updates and tap "Check for updates".` : `Para usar TeleLatino TV necesitas Kino ${need} o m\xE1s reciente. Abre Ajustes \u25B8 App \u25B8 Ajustes de todos los perfiles \u25B8 Actualizaciones y toca \xABBuscar actualizaciones\xBB.`;
}

// src/relay/flight.js
var flights = /* @__PURE__ */ new Map();
var seq = 0;
var startedAt = 0;
function beginCall() {
  flights.clear();
  seq++;
  startedAt = Date.now();
}
function once(key, fn, opts) {
  const force = !!(opts && opts.force);
  let p = force ? void 0 : flights.get(key);
  if (!p) {
    p = Promise.resolve().then(fn);
    flights.set(key, p);
  }
  return p;
}
function inFlight(key) {
  return flights.has(key);
}
function callStartedAt() {
  return startedAt || Date.now();
}
var CLOCK_SKEW_MS = 60 * 1e3;

// src/relay/api.js
var _bearer = null;
var BEARER_KEY = "tltv:relay:bearer";
var RELOGIN_KEY = "tltv:relay:relogin";
var REAUTH_KEY = "tltv:relay:reauth";
var NOT_MEMBER_KEY = "tltv:relay:notmember";
function log3(m) {
  try {
    kino.log("" + m);
  } catch (_) {
  }
}
var t = (es, en) => lang() === "en" ? en : es;
function jsonBody(body) {
  return body === void 0 ? void 0 : { json: body };
}
async function rawBackend(method, path2, body, bearer, timeoutMs = 2e4, attempt) {
  const headers = { "Content-Type": "application/json", "X-Plugin-Version": PLUGIN_VERSION };
  if (bearer) headers["Authorization"] = "Bearer " + bearer;
  if (attempt) headers["X-Kino-Attempt"] = attempt;
  const kv = kinoVersion();
  if (kv) headers["X-Kino-Version"] = kv;
  const res = await kino.fetch(serverUrl() + path2, {
    method,
    headers,
    body: jsonBody(body),
    cookies: false,
    timeoutMs
  });
  if (res && res.status === 426) {
    learnMinKino(res.headers && res.headers["x-min-kino"]);
    log3("backend: 426 update_kino on " + path2 + " (Kino " + (kv || "?") + ", minimum " + (res.headers && res.headers["x-min-kino"] || "?") + ")");
    throw updateKinoError();
  }
  return res;
}
async function storedBearer() {
  if (_bearer) return _bearer;
  _bearer = getText(BEARER_KEY);
  return _bearer || null;
}
function dropBearer() {
  _bearer = null;
  remove(BEARER_KEY);
}
function notActivatedText(lng) {
  const es = "Abre TeleLatino TV desde el men\xFA para activarlo y vuelve a intentarlo.";
  const enText = "Open TeleLatino TV from the menu to activate it, then try again.";
  return lng === "en" ? enText : lng === "es" ? es : t(es, enText);
}
function notActivated() {
  return kino.error("auth_required", "TeleLatino TV: not activated", { userMessage: notActivatedText() });
}
function tokenMissing() {
  const e = kino.error("auth_required", "TeleLatino TV: identity answered without the token");
  try {
    e.noToken = true;
  } catch (_) {
  }
  return e;
}
function newAttempt() {
  const att = Math.floor(Math.random() * 16777216).toString(16).padStart(6, "0");
  return { att, t0: Date.now(), at: "ch", ms: {} };
}
function stage(a, next) {
  const now = Date.now();
  a.ms[a.at] = now - (a.mark || a.t0);
  a.mark = now;
  a.at = next;
}
function withAttempt(e, a) {
  try {
    if (e && typeof e === "object" && !e.actAtt) {
      a.ms[a.at] = Date.now() - (a.mark || a.t0);
      e.actAtt = a.att;
      e.actAt = a.at;
      e.actMs = { ...a.ms };
      e.actTot = Date.now() - a.t0;
    }
  } catch (_) {
  }
  return e;
}
function attemptFacts(e) {
  if (!e || typeof e.actAtt !== "string" || !/^[0-9a-f]{6}$/.test(e.actAtt)) return "";
  const ms = e.actMs || {};
  const num = (v) => Number.isFinite(v) && v >= 0;
  let out = " at=" + (["ch", "id", "se"].includes(e.actAt) ? e.actAt : "na") + " att=" + e.actAtt;
  for (const k of ["ch", "id", "se"]) if (num(ms[k])) out += " " + k + "=" + Math.round(ms[k]);
  if (num(e.actTot)) out += " tot=" + Math.round(e.actTot);
  return out;
}
async function mintSession(deadline) {
  const a = newAttempt();
  try {
    return await mintSteps(a, deadline);
  } catch (e) {
    withAttempt(e, a);
    log3("mint: FAILED" + attemptFacts(e) + " code=" + (e && e.code) + " cause=" + (e && e.actCause || "-"));
    throw e;
  }
}
var MINT_CHALLENGE_TIMEOUT_MS = 5e3;
var MINT_SESSION_TIMEOUT_MS = 6e3;
var MINT_MARGIN_MS = 1e3;
function mintHop(cap, deadline) {
  if (!deadline) return cap;
  const left = deadline - Date.now() - MINT_MARGIN_MS;
  if (left <= 0) throw withCause(kino.error("unavailable", "TeleLatino TV: sign-in out of time"), "mint_late");
  return Math.min(cap, left);
}
async function mintSteps(a, deadline) {
  log3("mint: start att=" + a.att);
  const ch = await rawBackend("POST", "/session/challenge", void 0, null, mintHop(MINT_CHALLENGE_TIMEOUT_MS, deadline), a.att);
  log3("mint: challenge -> " + ch.status + " in " + (Date.now() - a.t0) + " ms");
  if (!ch.ok) {
    const reason = reasonOf(ch);
    log3("mint: challenge FAIL status=" + ch.status + reason);
    throw withCause(kino.error("unavailable", t("TeleLatino TV: el servidor no respondi\xF3 (" + ch.status + ")", "TeleLatino TV: the server did not answer (" + ch.status + ")")), "challenge_" + ch.status + reason);
  }
  const challenge = ch.json().challenge;
  stage(a, "id");
  let idn;
  try {
    idn = await kino.identity.telegram({ challenge });
  } catch (e) {
    log3("mint: identity FAIL code=" + (e && e.code) + " msg=" + (e && (e.message || e)));
    throw e;
  }
  log3("mint: identity OK author=" + (idn && idn.author) + " token=" + !!(idn && idn.token) + " sig=" + !!(idn && idn.signature) + " dk=" + !!(idn && idn.deviceKey) + " ch=" + !!(idn && idn.codeHash));
  if (!idn || typeof idn.token !== "string" || !idn.token) throw tokenMissing();
  stage(a, "se");
  log3("mint: identity took " + a.ms.id + " ms");
  const res = await rawBackend("POST", "/session", {
    token: idn.token,
    challenge,
    deviceKey: idn.deviceKey,
    signature: idn.signature,
    author: idn.author,
    codeHash: idn.codeHash,
    pluginId: PLUGIN_ID
  }, null, mintHop(MINT_SESSION_TIMEOUT_MS, deadline), a.att);
  log3("mint: /session -> " + res.status + " in " + (Date.now() - a.mark) + " ms");
  if (!res.ok) {
    const reason = reasonOf(res);
    log3("mint: /session FAIL status=" + res.status + reason);
    if (res.status === 403 && reason === ":not_member") {
      markNotMember();
      throw withCause(notMember(), "session_403:not_member");
    }
    const msg = res.status === 403 ? t("TeleLatino TV: esta instalaci\xF3n no est\xE1 autorizada", "TeleLatino TV: this install is not authorized") : t("TeleLatino TV: no se pudo iniciar sesi\xF3n (" + res.status + ")", "TeleLatino TV: could not sign in (" + res.status + ")");
    throw withCause(kino.error("unavailable", msg), "session_" + res.status + reason);
  }
  const session = res.json().session;
  if (!session) throw withCause(kino.error("unavailable", t("TeleLatino TV: el servidor no devolvi\xF3 la sesi\xF3n", "TeleLatino TV: the server returned no session")), "no_session");
  return session;
}
function withCause(e, cause) {
  try {
    e.actCause = cause;
  } catch (_) {
  }
  return e;
}
function reasonOf(res) {
  try {
    const j = res.json();
    const d = j && typeof j.detail === "string" ? j.detail.slice(0, 40) : "";
    return d ? ":" + d.replace(/[^A-Za-z0-9]+/g, "_") : "";
  } catch (_) {
    return "";
  }
}
async function currentBearer() {
  return storedBearer();
}
function markNotMember() {
  setText(NOT_MEMBER_KEY, "1");
}
function notMemberActive() {
  return getText(NOT_MEMBER_KEY) === "1";
}
function isNotMember(e) {
  return !!e && Number(e && e.status) === 403 && (e && e.detail) === "not_member";
}
function notMemberText(lng) {
  const es = "Debes estar en el grupo de Kino en Telegram. \xDAnete al grupo y vuelve a validar tu Telegram.";
  const enText = "You must be in the Kino group on Telegram. Join the group, then re-validate your Telegram.";
  return lng === "en" ? enText : lng === "es" ? es : t(es, enText);
}
function notMember() {
  const e = kino.error("unavailable", "TeleLatino TV: not a Kino group member (403 not_member)", { userMessage: notMemberText() });
  try {
    e.status = 403;
    e.detail = "not_member";
  } catch (_) {
  }
  return e;
}
var _minting = null;
function mintInFlight() {
  return !!_minting;
}
async function ensureBearer({ deadline } = {}) {
  const b = await storedBearer();
  if (b) return b;
  if (_minting) return _minting;
  _minting = (async () => {
    try {
      const bearer = await mintSession(deadline);
      _bearer = bearer;
      setText(BEARER_KEY, String(bearer));
      remove(RELOGIN_KEY);
      remove(TRIAL_KEY);
      remove(REAUTH_KEY);
      remove(NOT_MEMBER_KEY);
      return bearer;
    } finally {
      _minting = null;
    }
  })();
  return _minting;
}
function sessionExpiredText(lng) {
  const es = "La sesi\xF3n venci\xF3. Abre la pantalla de TeleLatino TV para reconectarte.";
  const enText = "The session expired. Open the TeleLatino TV screen to reconnect.";
  return lng === "en" ? enText : lng === "es" ? es : t(es, enText);
}
function bearerRefused(b) {
  if (getText(BEARER_KEY) === b) {
    log3("session refused by the backend (401): forgotten; the screen signs in again on its next opening");
    dropBearer();
    setText(RELOGIN_KEY, "1");
  } else if (_bearer === b) _bearer = null;
}
var RL_KEY = "tltv:relay:rl";
var RL_MIN_MS = 6e4;
var RL_MAX_MS = 10 * 6e4;
var _rl = null;
function familyOf(path2) {
  const m = /^\/*([^/?#]+)/.exec(String(path2 == null ? "" : path2));
  return m ? m[1].toLowerCase() : "";
}
function rlMap() {
  if (!_rl) {
    _rl = {};
    const s = getJson(RL_KEY);
    if (s && typeof s === "object" && !Array.isArray(s)) for (const k of Object.keys(s)) {
      const v = Number(s[k]);
      if (v > 0) _rl[k] = v;
    }
  }
  return _rl;
}
function limitedUntil(fam, now = Date.now()) {
  const u = Number(rlMap()[fam]) || 0;
  return u > now && u - now <= RL_MAX_MS ? u : 0;
}
function retryAfterMs(res) {
  const h = res && res.headers || {};
  const v = Number(h["retry-after"] != null ? h["retry-after"] : h["Retry-After"]);
  return Number.isFinite(v) && v > 0 ? v * 1e3 : 0;
}
function noteLimited(fam, res) {
  const now = Date.now();
  const m = rlMap();
  m[fam] = Math.max(Number(m[fam]) || 0, now + Math.min(RL_MAX_MS, Math.max(RL_MIN_MS, retryAfterMs(res))));
  for (const k of Object.keys(m)) if (!(m[k] > now)) delete m[k];
  setJson(RL_KEY, m, { ttlMs: RL_MAX_MS });
  log3("backend 429 on /" + fam + ": that family waits " + Math.round((m[fam] - now) / 1e3) + " s");
}
function rateLimitedText(lng) {
  const es = "Demasiadas solicitudes. Prueba en un minuto.";
  const enText = "Too many requests. Try again in a minute.";
  return lng === "en" ? enText : lng === "es" ? es : t(es, enText);
}
function rateLimited(fam) {
  const e = kino.error("unavailable", "TeleLatino TV: backend rate limited (429) on " + fam, { userMessage: rateLimitedText() });
  try {
    e.rateLimited = true;
  } catch (_) {
  }
  return e;
}
function regionBlockedText(lng) {
  const es = "TeleLatino TV no est\xE1 disponible en tu regi\xF3n en este momento. Prueba m\xE1s tarde.";
  const enText = "TeleLatino TV is not available in your region right now. Try again later.";
  return lng === "en" ? enText : lng === "es" ? es : t(es, enText);
}
function regionBlocked(fam) {
  const e = kino.error("unavailable", "TeleLatino TV: backend 451 region_blocked " + fam, { userMessage: regionBlockedText() });
  try {
    e.status = 451;
    e.detail = "region_blocked";
  } catch (_) {
  }
  return e;
}
function isRateLimited(e) {
  return !!e && (e.rateLimited === true || /rate limited \(429\)/.test(String(e.message || "")));
}
async function authed(method, path2, body, timeoutMs, fam, deadline) {
  const family = fam || familyOf(path2);
  try {
    return await authedOnce(method, path2, body, timeoutBefore(deadline, timeoutMs, family), fam);
  } catch (e) {
    if (!trialNeeded(e)) throw e;
  }
  await trialForRetry(family, deadline);
  try {
    return await authedOnce(method, path2, body, timeoutBefore(deadline, timeoutMs, family), fam);
  } catch (e) {
    throw trialNeeded(e) ? trialError(family) : e;
  }
}
function authedStep(method, path2, body, timeoutMs, fam, deadline) {
  return authedOnce(method, path2, body, timeoutBefore(deadline, timeoutMs, fam || familyOf(path2)), fam);
}
async function authedOnce(method, path2, body, timeoutMs, fam) {
  const b = await storedBearer();
  if (!b) throw notActivated();
  if (notMemberActive()) throw notMember();
  const family = fam || familyOf(path2);
  if (limitedUntil(family)) throw rateLimited(family);
  const res = await rawBackend(method, path2, body, b, timeoutMs);
  if (res.status === 401) {
    bearerRefused(b);
    const e = kino.error("unavailable", "TeleLatino TV: session refused (401) on " + path2, { userMessage: sessionExpiredText() });
    try {
      e.status = 401;
    } catch (_) {
    }
    throw e;
  }
  if (res.status === 429) {
    noteLimited(family, res);
    throw rateLimited(family);
  }
  if (res.status === 451) throw regionBlocked(family);
  if (!res.ok) {
    let detail = "";
    try {
      const j = res.json();
      detail = j && typeof j.detail === "string" ? j.detail : "";
    } catch (_) {
    }
    if (res.status === 403 && detail === "not_member") {
      markNotMember();
      throw notMember();
    }
    const e = kino.error("unavailable", "TeleLatino TV: backend " + res.status + (detail ? " " + detail : "") + " " + family);
    try {
      e.status = Number(res.status) || 0;
      e.detail = detail;
    } catch (_) {
    }
    throw e;
  }
  return res.json();
}
function backendStatus(e) {
  if (e && Number(e.status) > 0) return Number(e.status);
  const m = /backend (\d{3})\b/.exec(String(e && e.message || ""));
  return m ? Number(m[1]) : 0;
}
var EGRESS_STEP = "/egress/step";
var SEARCH_STEP = "/search/step";
var RESOLVE_STEP = "/resolve/step";
var ROUTE_MISSING = "Not Found";
var MAX_EGRESS_STEPS = 6;
var MAX_BATCH_STEPS = 10;
var MIN_LEFT_MS = 800;
var BACKEND_HOP_TIMEOUT_MS = 8e3;
var RESOLVE_PORTAL_TIMEOUT_MS = 1e4;
var SEARCH_PORTAL_TIMEOUT_MS = 8e3;
var CATALOG_PORTAL_TIMEOUT_MS = 8e3;
var RESULT_KEYS = ["programResult", "seriesResult", "personResult", "resourceResult"];
var _noRoute = {};
var isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var detailOf = (e) => e && typeof e.detail === "string" ? e.detail : "";
var routeMissing = (e) => backendStatus(e) === 404 && detailOf(e) === ROUTE_MISSING || backendStatus(e) === 405;
var staleStep = (e) => backendStatus(e) === 400 && (detailOf(e) === "bad_step" || detailOf(e) === "step_mismatch");
var resultsOf = (r) => r && isObj(r.results) ? r.results : null;
var wasRefused = (e) => !!e && (typeof e.refused === "string" || / never sends /.test(String(e.message || "")));
function timeoutBefore(deadline, max2, family) {
  if (!deadline) return max2;
  const left = deadline - Date.now();
  if (left < MIN_LEFT_MS) throw kino.error("unavailable", "TeleLatino TV: " + family + " flow out of time");
  return max2 ? Math.min(max2, left) : left;
}
function timeoutIn(o, max2) {
  return timeoutBefore(o.deadline, max2, o.family);
}
async function postStep(body, o) {
  const path2 = o.stepPath === EGRESS_STEP && _noRoute.egressStep ? SEARCH_STEP : o.stepPath;
  const post = o.post === authed ? authedStep : o.post;
  try {
    return await post("POST", path2, body, timeoutIn(o, o.backendTimeoutMs), o.family, o.deadline);
  } catch (e) {
    if (path2 !== EGRESS_STEP || !routeMissing(e)) throw e;
    _noRoute.egressStep = true;
    log3("egress: the backend has no /egress/step: steps go to /search/step");
    return post("POST", SEARCH_STEP, body, timeoutIn(o, o.backendTimeoutMs), o.family, o.deadline);
  }
}
async function runEgress(first, o) {
  let r = first;
  let n = 0;
  while (r && (r.egress || Array.isArray(r.tickets))) {
    if (n++ >= (o.maxSteps || MAX_EGRESS_STEPS)) throw kino.error("unavailable", "TeleLatino TV: too many egress steps (" + o.family + ")");
    const refused = o.refuses ? o.refuses(r) : "";
    if (refused) throw refusedStep(o.family, refused);
    r = r.egress ? await postStep({ step: r.step, response: await askPortal(r.egress, o) }, o) : await postStep({ step: r.step, answers: await answerTickets(r.tickets, r.parallel === true, o) }, o);
  }
  return r;
}
function refusedStep(family, what) {
  const e = kino.error("unavailable", "TeleLatino TV: " + family + " never sends " + what);
  try {
    e.refused = what;
  } catch (_) {
  }
  return e;
}
async function askPortal(tk, o) {
  const resp = await kino.fetch(tk.url, {
    method: tk.method || "POST",
    headers: tk.headers || {},
    body: tk.body,
    // opaque ciphertext (string)
    cookies: false,
    timeoutMs: timeoutIn(o, o.portalTimeoutMs)
  });
  return resp.text();
}
async function answerTickets(tickets, parallel, o) {
  if (!tickets.length || tickets.some((tk) => !isObj(tk) || !tk.id || !tk.url)) {
    throw kino.error("unavailable", "TeleLatino TV: malformed batch step (" + o.family + ")");
  }
  const texts = [];
  if (parallel) texts.push(...await Promise.all(tickets.map((tk) => askPortal(tk, o))));
  else for (const tk of tickets) texts.push(await askPortal(tk, o));
  const answers = {};
  tickets.forEach((tk, i2) => {
    answers[tk.id] = { response: texts[i2] };
  });
  return answers;
}
async function egressFlow(o) {
  if (o.getPath && _noRoute[o.family]) return null;
  for (let attempt = 0; attempt < 2; attempt++) {
    let r;
    try {
      r = await o.post("POST", o.start, void 0, timeoutIn(o, o.backendTimeoutMs), o.family, o.deadline);
    } catch (e) {
      if (o.getPath && routeMissing(e)) {
        _noRoute[o.family] = true;
        log3(o.family + ": the backend has no " + o.family + " egress: GET path");
        return null;
      }
      if (o.getPath && backendStatus(e) === 404 && !detailOf(e)) {
        log3(o.family + ": 404 with no detail on the egress start: GET path this once");
        return null;
      }
      throw e;
    }
    try {
      r = await runEgress(r, o);
    } catch (e) {
      if (attempt === 0 && staleStep(e)) {
        log3(o.family + ": step refused (" + detailOf(e) + "): starting over");
        continue;
      }
      if (o.post === authed && trialNeeded(e)) {
        if (attempt > 0) throw trialError(o.family);
        await trialForRetry(o.family, o.deadline);
        log3(o.family + ": the trial was renewed mid-flow: starting over");
        continue;
      }
      throw e;
    }
    const out = o.done(r);
    if (out != null) return out;
    throw kino.error("unavailable", "TeleLatino TV: " + o.family + " answer without results");
  }
  throw kino.error("unavailable", "TeleLatino TV: " + o.family + " step refused twice");
}
async function relayResolve(tail, deadline, fresh = false) {
  const r = await egressFlow({
    start: "/resolve/" + tail + (tail.includes("?") ? "&" : "?") + "batch=1" + (fresh ? "&fresh=1" : ""),
    family: "resolve",
    stepPath: RESOLVE_STEP,
    backendTimeoutMs: BACKEND_HOP_TIMEOUT_MS,
    maxSteps: MAX_BATCH_STEPS,
    portalTimeoutMs: RESOLVE_PORTAL_TIMEOUT_MS,
    post: authed,
    deadline,
    done: (x2) => x2 || {}
  });
  const s = r.stream || (isObj(r.results) ? r.results.stream : null);
  if (!s || !s.url) throw kino.error("unavailable", t("TeleLatino TV: no se pudo abrir el video", "TeleLatino TV: could not open the video"));
  return s;
}
var PREPARE_START = "/resolve/prepare";
var PREPARE_FAMILY = "prepare";
var SLB_MAX_AHEAD_MS = 6 * 60 * 6e4;
var _prepared = { bearer: "", until: 0 };
function slbUntil(v, now = Date.now()) {
  const exp = epochMs(v);
  return exp > now && exp - now <= SLB_MAX_AHEAD_MS ? exp : 0;
}
function prepareRefuses(r) {
  if (r.egress || !Array.isArray(r.tickets)) return "a classic ticket";
  const plays = (tk) => isObj(tk) && (String(tk.id).toLowerCase() === "play" || /startplay/i.test(String(tk.url || "")));
  return r.tickets.some(plays) ? "a play" : "";
}
async function prepareRelay(deadline) {
  const b = await storedBearer();
  const now = Date.now();
  if (b && b === _prepared.bearer && now < _prepared.until) {
    log3("prepare: still ready for " + Math.round((_prepared.until - now) / 6e4) + " min: nothing asked");
    return { ready: true, slbExpiresAt: _prepared.until };
  }
  let res;
  try {
    res = await egressFlow({
      start: PREPARE_START,
      family: PREPARE_FAMILY,
      stepPath: RESOLVE_STEP,
      backendTimeoutMs: BACKEND_HOP_TIMEOUT_MS,
      maxSteps: MAX_BATCH_STEPS,
      portalTimeoutMs: RESOLVE_PORTAL_TIMEOUT_MS,
      post: authed,
      getPath: true,
      deadline,
      done: resultsOf,
      refuses: prepareRefuses
    });
  } catch (e) {
    if (!wasRefused(e)) throw e;
    _noRoute[PREPARE_FAMILY] = true;
    log3("prepare: the backend asked for " + (e.refused || "work prepare never sends") + ": nothing sent, no prepare for the rest of this runtime");
    return null;
  }
  if (res == null) return null;
  if (res.ready !== true) {
    log3("prepare: the backend answered not ready");
    return res;
  }
  const until = slbUntil(res.slbExpiresAt);
  if (until) _prepared = { bearer: b, until };
  log3("prepare: ready" + (until ? ", " + Math.round((until - Date.now()) / 6e4) + " min of CDN authorization left" : ""));
  return res;
}
async function egressSearch(q) {
  return egressFlow({
    start: "/search/egress?q=" + encodeURIComponent(q) + "&page=1&size=25",
    family: "search",
    stepPath: SEARCH_STEP,
    portalTimeoutMs: SEARCH_PORTAL_TIMEOUT_MS,
    post: authed,
    getPath: true,
    done: (r) => resultsOf(r) || (isObj(r) && RESULT_KEYS.some((k) => k in r) ? r : null)
    // a bare body: tolerated
  });
}
async function egressColumn(columnId, page2, size) {
  return egressFlow({
    start: "/column/egress?column_id=" + encodeURIComponent(columnId) + "&page=" + page2 + "&size=" + size,
    family: "column",
    stepPath: EGRESS_STEP,
    portalTimeoutMs: CATALOG_PORTAL_TIMEOUT_MS,
    post: authed,
    getPath: true,
    done: resultsOf
  });
}
async function egressItem(contentId, type, deadline) {
  return egressFlow({
    start: "/item/egress?content_id=" + encodeURIComponent(contentId) + "&language=en&type=" + encodeURIComponent(type == null ? "" : type),
    family: "item",
    stepPath: EGRESS_STEP,
    portalTimeoutMs: CATALOG_PORTAL_TIMEOUT_MS,
    post: authed,
    getPath: true,
    done: resultsOf,
    deadline,
    backendTimeoutMs: deadline ? BACKEND_HOP_TIMEOUT_MS : void 0
  });
}
var TRIAL_KEY = "tltv:relay:trial";
var TRIAL_FLIGHT = "xuper:trial";
var TRIAL_BUDGET_MS = 1e4;
var TRIAL_CALL_BUDGET_MS = 16e3;
var TRIAL_PORTAL_TIMEOUT_MS = 6e3;
var TRIAL_OPEN_EVERY_MS = 6 * 60 * 6e4;
var TRIAL_MAX_AHEAD_MS = 30 * 24 * 60 * 6e4;
function trialFailedText(lng) {
  const es = "No se pudo preparar tu sesi\xF3n de TeleLatino TV. Int\xE9ntalo de nuevo en un momento.";
  const enText = "Could not prepare your TeleLatino TV session. Try again in a moment.";
  return lng === "en" ? enText : lng === "es" ? es : t(es, enText);
}
var trialNeeded = (e) => backendStatus(e) === 409 && detailOf(e) === "trial_needed";
function trialStamp() {
  const s = getJson(TRIAL_KEY);
  return isObj(s) ? s : {};
}
function epochMs(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n < 1e12 ? n * 1e3 : n);
}
async function trialFlow(cap) {
  const deadline = Math.min(Date.now() + TRIAL_BUDGET_MS, callStartedAt() + TRIAL_CALL_BUDGET_MS, cap || Infinity);
  const res = await egressFlow({
    start: "/trial/egress",
    family: "trial",
    stepPath: EGRESS_STEP,
    portalTimeoutMs: TRIAL_PORTAL_TIMEOUT_MS,
    post: authedOnce,
    getPath: true,
    deadline,
    done: resultsOf
  });
  if (res == null) return false;
  if (res.ready !== true) throw kino.error("unavailable", "TeleLatino TV: trial answer not ready");
  const expiresAt = epochMs(res.expiresAt);
  setJson(TRIAL_KEY, { ...trialStamp(), expiresAt });
  log3("trial: ready" + (expiresAt ? ", " + Math.round((expiresAt - Date.now()) / 6e4) + " min left" : ""));
  return true;
}
async function trialForRetry(fam, deadline) {
  log3("backend 409 trial_needed on /" + fam + ": preparing the trial session");
  if (!inFlight(TRIAL_FLIGHT)) setJson(TRIAL_KEY, { ...trialStamp(), expiresAt: 0 });
  let ok = false;
  try {
    ok = await once(TRIAL_FLIGHT, () => trialFlow(deadline));
  } catch (e) {
    if (isRateLimited(e) || backendStatus(e) === 401 || backendStatus(e) === 451) throw e;
    log3("trial: failed (" + (e && (e.code || e.message) || e) + ")");
  }
  if (!ok) throw trialError(fam);
}
function trialError(fam) {
  const e = kino.error("unavailable", "TeleLatino TV: backend 409 trial_needed " + fam + " (trial not ready)", { userMessage: trialFailedText() });
  try {
    e.status = 409;
    e.detail = "trial_needed";
  } catch (_) {
  }
  return e;
}
var CONTRIB_TRIAL_START = "/trial/egress?contrib=1";
var CONTRIB_FAMILY = "contrib";
async function contribTrial(deadline) {
  if (!await storedBearer()) return { ok: false, status: "nobearer" };
  if (_noRoute[CONTRIB_FAMILY]) return { ok: false, status: "noroute" };
  try {
    const r = await egressFlow({
      start: CONTRIB_TRIAL_START,
      family: CONTRIB_FAMILY,
      stepPath: EGRESS_STEP,
      portalTimeoutMs: TRIAL_PORTAL_TIMEOUT_MS,
      backendTimeoutMs: BACKEND_HOP_TIMEOUT_MS,
      post: authedOnce,
      deadline,
      done: resultsOf
    });
    return { ok: true, contributed: r.contributed === true, reason: typeof r.reason === "string" ? r.reason : "" };
  } catch (e) {
    if (routeMissing(e)) {
      _noRoute[CONTRIB_FAMILY] = true;
      return { ok: false, status: "noroute" };
    }
    const st = backendStatus(e);
    if (st === 409 && detailOf(e) === "contrib_not_needed") return { ok: false, status: "blocked" };
    if (isRateLimited(e)) return { ok: false, status: 429 };
    return { ok: false, status: st || "error" };
  }
}

// src/refs.js
function itemRef(contentId, type) {
  return `v:${contentId}:${type == null ? "" : type}`;
}
function episodeRef(seriesContentId, episodeNumber, episodeContentId) {
  return `e:${seriesContentId}:${episodeNumber == null ? "" : episodeNumber}:${episodeContentId == null ? "" : episodeContentId}`;
}
function catRef(name) {
  return `cat:${name}`;
}
function shelfRef(columnId, name) {
  return `shelf:${columnId == null ? "" : columnId}:${name == null ? "" : name}`;
}
function liveRef(channelCode) {
  return `live:${channelCode}`;
}
var B64_ALPH = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function b64ToStr(s) {
  const t4 = String(s).replace(/-/g, "+").replace(/_/g, "/").replace(/[^A-Za-z0-9+/]/g, "");
  let out = "", buf = 0, bits2 = 0;
  for (let k = 0; k < t4.length; k++) {
    buf = buf << 6 | B64_ALPH.indexOf(t4[k]);
    bits2 += 6;
    if (bits2 >= 8) {
      bits2 -= 8;
      out += String.fromCharCode(buf >> bits2 & 255);
    }
  }
  return out;
}
function unwrapPluginRef(ref) {
  const s = String(ref == null ? "" : ref);
  if (!s.startsWith("plg1:")) return s;
  const i2 = s.indexOf(":", s.indexOf(":") + 1);
  if (i2 < 0) return s;
  try {
    const obj = JSON.parse(b64ToStr(s.slice(i2 + 1)));
    if (obj && typeof obj.r === "string") return obj.r;
  } catch (_) {
  }
  return s;
}
function decodeRef(ref) {
  const s = unwrapPluginRef(ref);
  const i2 = s.indexOf(":");
  const kind = i2 < 0 ? s : s.slice(0, i2);
  const rest = i2 < 0 ? "" : s.slice(i2 + 1);
  if (kind === "v") {
    const j = rest.lastIndexOf(":");
    return { kind: "item", contentId: j < 0 ? rest : rest.slice(0, j), type: j < 0 ? "" : rest.slice(j + 1) };
  }
  if (kind === "e") {
    const [seriesContentId = "", episodeNumber = "", episodeContentId = ""] = rest.split(":");
    return { kind: "episode", seriesContentId, episodeNumber, episodeContentId };
  }
  if (kind === "shelf") {
    const j = rest.indexOf(":");
    return { kind: "shelf", columnId: j < 0 ? rest : rest.slice(0, j), name: j < 0 ? "" : rest.slice(j + 1) };
  }
  if (kind === "cat") return { kind: "category", name: rest };
  if (kind === "live") return { kind: "live", channelCode: rest };
  return { kind: "unknown", raw: s };
}

// src/titleClean.js
var B = "(?<![\\p{L}\\p{N}_])";
var E = "(?![\\p{L}\\p{N}_])";
var SEASON_SOURCE = `(?:${B}T\\s?([0-9]{1,2})${E}|${B}Temp\\.?\\s?([0-9]{1,2})${E}|${B}Temporada\\s?([0-9]{1,2})${E}|${B}S([0-9]{1,2})${E})`;
var LANGUAGE = new RegExp(
  `${B}(?:audio\\s+)?(?:espa[\xF1n]ol(?:\\s+latino)?|castellano|latino|latam|subtitulad[oa]|doblad[oa]|dual|sub(?:\\s+esp)?|hd|4k|\\d{3,4}p)${E}`,
  "giu"
);
var SEASON = new RegExp(SEASON_SOURCE, "giu");
var BRACKETS = /[([{][^)\]}]*[)\]}]/g;
function cleanSeriesTitle(title) {
  if (typeof title !== "string") return "";
  const t4 = title.replace(BRACKETS, " ").replace(SEASON, " ").replace(LANGUAGE, " ").replace(/[\s_.:;,|/\\-]+/g, " ").trim();
  return t4.length >= 2 ? t4 : "";
}
var ENDS_IN_DIGIT = /[0-9]\s*$/;
var tails = null;
function tailRegexes() {
  if (tails === null) {
    const tags = `(?:${B}audio\\s+(?:latino|espa[\xF1n]ol|castellano)|${B}espa[\xF1n]ol(?:\\s+latino)?|${B}castellano|${B}subtitulad[oa]|${B}doblad[oa]|${B}hd|${B}4k|${B}\\d{3,4}p)${E}`;
    tails = {
      tags: new RegExp(`(?:[\\s_.:;,|/\\\\-]*${tags})+[\\s_.:;,|/\\\\-]*$`, "iu"),
      season: new RegExp(`(?:[\\s_.:;,|/\\\\-]*)${SEASON_SOURCE}\\s*$`, "iu")
    };
  }
  return tails;
}
function displaySeriesTitle(title) {
  if (typeof title !== "string") return "";
  if (!ENDS_IN_DIGIT.test(title)) return title;
  const { tags, season } = tailRegexes();
  const m = season.exec(title);
  if (!m) return title;
  const rest = title.slice(0, m.index).replace(tags, "").replace(/[\s_.:;,|/\\-]+$/g, "").trim();
  return rest.length >= 2 ? rest : title;
}
function seasonFromName(name) {
  const m = new RegExp(SEASON_SOURCE, "iu").exec(typeof name === "string" ? name : "");
  if (!m) return 1;
  const digits = m.slice(1).find((g) => g !== void 0 && g.trim() !== "");
  return digits === void 0 ? 1 : Number(digits);
}
var seriesKey = (name) => String(name).toLowerCase().normalize("NFD").replace(/\p{Mn}+/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
var COLLAPSE_SEASON_LIMIT = 8;
function collapseSeasons(items, read) {
  const groups = /* @__PURE__ */ new Map();
  items.forEach((it, i2) => {
    const { title, series } = read(it);
    if (!series) return;
    const shown = displaySeriesTitle(title);
    if (shown === title) return;
    const key = seriesKey(shown);
    const season = seasonFromName(title);
    let g = groups.get(key);
    if (g === void 0) {
      g = { index: i2, season, seasons: /* @__PURE__ */ new Set() };
      groups.set(key, g);
    }
    g.seasons.add(season);
    if (season < g.season) {
      g.season = season;
      g.index = i2;
    }
  });
  if (groups.size === 0) return items;
  return items.filter((it, i2) => {
    const { title, series } = read(it);
    if (!series) return true;
    const shown = displaySeriesTitle(title);
    if (shown === title) return true;
    const g = groups.get(seriesKey(shown));
    if (g.seasons.size > COLLAPSE_SEASON_LIMIT) return true;
    return g.index === i2;
  });
}
function isGenericEpisodeName(name) {
  const t4 = String(name || "").trim();
  const cut = t4.lastIndexOf("_");
  if (cut < 0) return false;
  const rest = t4.slice(cut + 1).trim();
  return /^\d+$/.test(rest) || rest.replace(/[\s_-]*\d+$/, "").trim() === t4.slice(0, cut).trim();
}

// src/seasonRuns.js
function parseSeasonCounts(body) {
  const o = typeof body === "string" ? safeParse(body) : body;
  if (o === null || typeof o !== "object" || Array.isArray(o)) return null;
  const seasons = Array.isArray(o.seasons) ? o.seasons : [];
  const out = [];
  for (const s of seasons) {
    if (s === null || typeof s !== "object") continue;
    const season = Number(s.season_number);
    const count = Number(s.episode_count);
    if (Number.isInteger(season) && season >= 1 && Number.isInteger(count) && count > 0) out.push({ season, count });
  }
  out.sort((a, b) => a.season - b.season);
  return out;
}
function safeParse(text3) {
  try {
    return JSON.parse(text3);
  } catch (_) {
    return null;
  }
}
function pickSeasonRun(counts, total, portalSeason) {
  if (!Array.isArray(counts) || counts.length === 0 || !Number.isInteger(total) || total <= 0) return null;
  const runs = [];
  const starts = portalSeason === 1 ? [0] : counts.map((_, i2) => i2);
  for (const from of starts) {
    let sum = 0;
    for (let i2 = from; i2 < counts.length; i2++) {
      sum += counts[i2].count;
      if (sum === total) {
        runs.push(counts.slice(from, i2 + 1));
        break;
      }
      if (sum > total) break;
    }
  }
  return runs.length === 1 ? runs[0] : null;
}
function absoluteRange(portalSeasons, ownNumber, tmdbCounts) {
  if (!Array.isArray(portalSeasons) || portalSeasons.length < 2 || !Array.isArray(tmdbCounts) || tmdbCounts.length === 0) return null;
  const sorted = [...portalSeasons].sort((a, b) => a.number - b.number);
  if (!sorted.every((s, i2) => s.number === i2 + 1 && Number.isInteger(s.count) && s.count > 0)) return null;
  const own = sorted.find((s) => s.number === ownNumber);
  if (!own) return null;
  const offset = sorted.filter((s) => s.number < ownNumber).reduce((a, s) => a + s.count, 0);
  const portalTotal = sorted.reduce((a, s) => a + s.count, 0);
  const tmdbTotal = tmdbCounts.reduce((a, s) => a + s.count, 0);
  if (portalTotal > tmdbTotal + 1 || offset + own.count > tmdbTotal + 1) return null;
  const tmdbSeasons = [];
  let start = 0;
  for (const s of tmdbCounts) {
    if (start < offset + own.count && start + s.count > offset) tmdbSeasons.push(s.season);
    start += s.count;
  }
  return tmdbSeasons.length ? { offset, tmdbSeasons } : null;
}

// src/episodeEnrich.js
var IMDB = /^tt\d{7,}$/;
var INT = /^[+-]?\d+$/;
var GENERIC_TITLE = /^(?:(?:capitulo|episodio|chapter|episode|cap|ep|e)\.?\s*#?\s*)?\d*$/;
var TRAILING_NUMBER = /[\s._-]*\d+$/;
var plainTitle = (s) => s.toLowerCase().normalize("NFD").replace(/\p{Mn}+/gu, "").replace(/\s+/g, " ").trim();
function isGenericTitle(s) {
  if (typeof s !== "string") return true;
  const t4 = plainTitle(s);
  if (GENERIC_TITLE.test(t4)) return true;
  const cut = t4.lastIndexOf("_");
  if (cut < 0) return false;
  const series = t4.slice(0, cut).trim();
  const rest = t4.slice(cut + 1).trim();
  return GENERIC_TITLE.test(rest) || TRAILING_NUMBER.test(rest) && rest.replace(TRAILING_NUMBER, "").trim() === series;
}
var str = (v) => typeof v === "string" ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : "";
function toIntOrNull(v) {
  const t4 = typeof v === "string" ? v : typeof v === "number" ? String(v) : null;
  if (t4 === null || !INT.test(t4.trim())) return null;
  const n = Number(t4.trim());
  return n >= -2147483648 && n <= 2147483647 ? n || 0 : null;
}
function parseSeasonList(list, ownId) {
  let own = null;
  const all = [];
  const entries = Array.isArray(list) ? list : [];
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const id = typeof entry.contentId === "string" ? entry.contentId : typeof entry.contentId === "number" ? String(entry.contentId) : "";
    const number = toIntOrNull(entry.seasonNumber);
    if (id === ownId) own = number;
    if (id.trim() !== "" && number !== null) all.push({ id, number });
  }
  if (own === null && entries.length === 0) own = 1;
  all.sort((a, b) => a.number - b.number);
  return { own, all };
}
function rawDetail(detail, seriesId) {
  const d = detail && typeof detail === "object" ? detail : {};
  const programs = Array.isArray(d.simpleProgramList) ? d.simpleProgramList : Array.isArray(d.programList) ? d.programList : [];
  const items = programs.filter((x2) => x2 && typeof x2 === "object").map((it) => ({
    seriesNumber: typeof it.seriesNumber === "string" ? it.seriesNumber : typeof it.seriesNumber === "number" ? String(it.seriesNumber) : null,
    contentId: str(it.contentId || it.programContentId),
    name: str(it.name || it.title)
  }));
  const s = parseSeasonList(d.sameSeasonSeriesList, seriesId);
  const title = [d.name, d.viewPoint, d.alias].find((v) => typeof v === "string" && v.trim() !== "") ?? "";
  return { items, imdb: str(d.keyWords), season: s.own, declared: toIntOrNull(d.volumnCount), seasons: s.all, title };
}
async function acrossTmdbSeasons(tmdb, tvId, portalSeason, expected, deadline) {
  if (typeof tmdb.seriesSeasons !== "function") return null;
  try {
    const all = await tmdb.seriesSeasons(tvId, deadline);
    const run = pickSeasonRun(all, expected, portalSeason);
    if (run === null) return null;
    const out = [];
    for (const s of run) {
      const eps = await tmdb.seasonEpisodes(tvId, s.season, void 0, deadline);
      if (!eps || eps.length !== s.count) return null;
      for (const e of eps) out.push({ ...e, episode: out.length + 1 });
    }
    return out.length === expected ? out : null;
  } catch (_) {
    return null;
  }
}
async function absoluteTmdbEpisodes(tmdb, tvId, raw, expected, fetchDetail, deadline) {
  if (typeof fetchDetail !== "function" || typeof tmdb.seriesSeasons !== "function" || raw.seasons.length < 2) return null;
  try {
    const sibs = await Promise.all(raw.seasons.map(async (s) => {
      if (s.number === raw.season) return { number: s.number, count: expected };
      const r = rawDetail(await fetchDetail(s.id), s.id);
      return { number: s.number, count: r.declared !== null && r.declared > 0 ? r.declared : r.items.length };
    }));
    const counts = await tmdb.seriesSeasons(tvId, deadline);
    const range = absoluteRange(sibs, raw.season, counts);
    if (range === null) return null;
    const all = [];
    let start = 0;
    for (const c of counts) {
      if (range.tmdbSeasons.includes(c.season)) {
        const eps = await tmdb.seasonEpisodes(tvId, c.season, void 0, deadline);
        if (!eps || eps.length !== c.count) return null;
        eps.forEach((e, i2) => {
          all[start + i2] = e;
        });
      }
      start += c.count;
    }
    const out = [];
    for (let n = 1; n <= expected; n++) {
      const e = all[range.offset + n - 1];
      if (e) out.push({ ...e, episode: n });
    }
    return out.length ? out : null;
  } catch (_) {
    return null;
  }
}
async function enrich(raw, tmdb, deadline, fetchDetail) {
  const none = { extra: /* @__PURE__ */ new Map(), series: null };
  if (!tmdb || !raw || raw.season === null || raw.season === void 0) return none;
  const viaImdb = IMDB.test(raw.imdb || "");
  let byTitle = null;
  if (!viaImdb && typeof tmdb.seriesByTitle === "function") {
    const clean2 = cleanSeriesTitle(raw.title);
    if (clean2 !== "") {
      try {
        byTitle = await tmdb.seriesByTitle(clean2, deadline);
      } catch (_) {
        byTitle = null;
      }
    }
  }
  if (!viaImdb && !byTitle) return none;
  try {
    const series = viaImdb ? await tmdb.seriesByImdb(raw.imdb, deadline) : byTitle;
    if (!series) return none;
    let fromTmdb = await tmdb.seasonEpisodes(series.tmdbId, raw.season, void 0, deadline);
    let acrossSeasons = false;
    const expected = raw.declared !== null && raw.declared > 0 ? raw.declared : raw.items.length;
    if (!fromTmdb || expected !== fromTmdb.length) {
      let merged = fromTmdb && fromTmdb.length < expected ? await acrossTmdbSeasons(tmdb, series.tmdbId, raw.season, expected, deadline) : null;
      if (merged === null) merged = await absoluteTmdbEpisodes(tmdb, series.tmdbId, raw, expected, fetchDetail, deadline);
      if (merged === null) return { extra: /* @__PURE__ */ new Map(), series };
      fromTmdb = merged;
      acrossSeasons = true;
    }
    const rows = /* @__PURE__ */ new Map();
    for (const c of fromTmdb) {
      const row = {
        still: c.still.trim() !== "" ? c.still : null,
        title: !isGenericTitle(c.name) ? c.name : null,
        overview: c.overview.trim() !== "" ? c.overview : null,
        airDate: c.airDate || null,
        runtimeMinutes: c.runtimeMinutes > 0 ? c.runtimeMinutes : null
      };
      if (Object.values(row).some((v) => v !== null)) rows.set(c.episode, row);
    }
    const missing = new Set([...rows].filter(([, r]) => r.overview === null).map(([n]) => n));
    if (missing.size === 0 || acrossSeasons) return { extra: rows, series };
    let inEnglish = [];
    try {
      inEnglish = await tmdb.seasonEpisodes(series.tmdbId, raw.season, "en-US", deadline) ?? [];
    } catch (_) {
      inEnglish = [];
    }
    for (const c of inEnglish) {
      if (missing.has(c.episode) && c.overview.trim() !== "") rows.set(c.episode, { ...rows.get(c.episode), overview: c.overview });
    }
    return { extra: rows, series };
  } catch (_) {
    return none;
  }
}

// src/tmdb.js
var TMDB_LANGUAGE = "es-MX";
var MIN_LEFT_MS2 = 500;
var IMG = "https://image.tmdb.org/t/p";
var IMDB_ID = /^tt\d{7,}$/;
var AIR_DATE = /^\d{4}-\d{2}-\d{2}$/;
var INT2 = /^[+-]?\d+$/;
var MIN_RUNTIME = 1;
var MAX_RUNTIME = 1e3;
var isObj2 = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
var text = (v) => typeof v === "string" ? v : "";
var blank = (s) => s.trim() === "";
function optInt(v) {
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === "string" && INT2.test(v.trim())) return Number(v.trim());
  return 0;
}
var imageUrl = (path2, size) => typeof path2 !== "string" || blank(path2) || path2 === "null" ? "" : `${IMG}/${size}${path2}`;
var plainWords = (t4) => String(t4).toLowerCase().normalize("NFD").replace(/\p{Mn}+/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function parseSeriesByImdb(body) {
  const o = isObj2(body) ? body : null;
  const tv2 = o && Array.isArray(o.tv_results) && isObj2(o.tv_results[0]) ? o.tv_results[0] : null;
  if (tv2 === null) return null;
  const tmdbId = optInt(tv2.id);
  if (tmdbId <= 0) return null;
  return { tmdbId, title: text(tv2.name), poster: imageUrl(tv2.poster_path, "w500"), backdrop: imageUrl(tv2.backdrop_path, "w1280") };
}
function pickRaw(body, title, nameKey, origKey, exactOnly = false) {
  const o = isObj2(body) ? body : null;
  const want = plainWords(title);
  if (!o || !Array.isArray(o.results) || want === "") return null;
  const hits = o.results.filter((r2) => isObj2(r2) && optInt(r2.id) > 0).slice(0, 10);
  const forms = (r2) => [plainWords(text(r2[nameKey])), plainWords(text(r2[origKey]))];
  const exact = hits.filter((r2) => forms(r2).includes(want));
  let r = null;
  if (exact.length === 1) r = exact[0];
  else if (exact.length === 0 && !exactOnly) {
    const words = want.split(" ");
    const holding = hits.filter((h) => forms(h).some((f) => {
      const fw = f.split(" ");
      return words.every((w) => fw.includes(w));
    }));
    if (holding.length === 1) r = holding[0];
    else if (holding.length > 1) {
      const ranked = holding.slice().sort((a, b) => (Number(b.popularity) || 0) - (Number(a.popularity) || 0));
      if ((Number(ranked[0].popularity) || 0) >= 2 * (Number(ranked[1].popularity) || 0) && (Number(ranked[0].popularity) || 0) > 0) r = ranked[0];
    }
  }
  return r;
}
var EN_WORDS = /\b(the|of|and|to|for|with|from|my|your|his|her|their|is|are|was|when|how|what|who|into|you|we|they|after|before|under|over)\b/i;
function esTitle(portal, tmdbEs) {
  const p = text(portal).trim(), t4 = text(tmdbEs).trim();
  if (!t4 || !/\p{Script=Latin}/u.test(t4) || plainWords(p) === plainWords(t4)) return p || t4;
  return !/\p{Script=Latin}/u.test(p) || EN_WORDS.test(p) ? t4 : p;
}
function pickSeriesByTitle(body, title) {
  const r = pickRaw(body, title, "name", "original_name");
  return r === null ? null : { tmdbId: optInt(r.id), title: text(r.name), poster: imageUrl(r.poster_path, "w500"), backdrop: imageUrl(r.backdrop_path, "w1280") };
}
var POSTER_SIZE = "w342";
var BACKDROP_SIZE = "w780";
var BACKDROP_LARGE = "w1280";
var artOf = (r) => ({ tmdbId: optInt(r.id), poster: imageUrl(r.poster_path, POSTER_SIZE), backdrop: imageUrl(r.backdrop_path, BACKDROP_SIZE), backdropLarge: imageUrl(r.backdrop_path, BACKDROP_LARGE) });
function parseSeasonEpisodes(body) {
  const o = isObj2(body) ? body : null;
  if (!o) return null;
  const list = Array.isArray(o.episodes) ? o.episodes : [];
  return list.filter(isObj2).map((e) => {
    const episode = optInt(e.episode_number);
    const name = text(e.name);
    const airDate = text(e.air_date).trim();
    const runtime = optInt(e.runtime);
    return {
      episode,
      name: blank(name) ? `Episodio ${episode}` : name,
      overview: text(e.overview),
      still: imageUrl(e.still_path, "w300"),
      airDate: AIR_DATE.test(airDate) ? airDate : "",
      runtimeMinutes: runtime >= MIN_RUNTIME && runtime <= MAX_RUNTIME ? runtime : 0
    };
  });
}
function makeTmdb({ now = () => Date.now() } = {}) {
  async function read(path2, params, deadline) {
    try {
      if (typeof deadline === "number" && deadline - now() < MIN_LEFT_MS2) return null;
      if (typeof kino.tmdb !== "function") return null;
      const body = await kino.tmdb(path2, { ...params });
      return isObj2(body) ? body : null;
    } catch (_) {
      return null;
    }
  }
  async function seriesByImdb(imdbId, deadline) {
    if (typeof imdbId !== "string" || !IMDB_ID.test(imdbId)) return null;
    const body = await read(`/find/${imdbId}`, { external_source: "imdb_id", language: TMDB_LANGUAGE }, deadline);
    return body === null ? null : parseSeriesByImdb(body);
  }
  async function seriesByTitle(title, deadline) {
    if (typeof title !== "string" || title.trim() === "") return null;
    const body = await read("/search/tv", { query: title.trim(), language: TMDB_LANGUAGE }, deadline);
    return body === null ? null : pickSeriesByTitle(body, title);
  }
  async function seriesSeasons(tvId, deadline) {
    if (!Number.isInteger(tvId) || tvId <= 0) return null;
    const body = await read(`/tv/${tvId}`, { language: TMDB_LANGUAGE }, deadline);
    return body === null ? null : parseSeasonCounts(body);
  }
  async function seasonEpisodes(tvId, season, language = TMDB_LANGUAGE, deadline) {
    if (!Number.isInteger(tvId) || tvId <= 0 || !Number.isInteger(season)) return null;
    const body = await read(`/tv/${tvId}/season/${season}`, { language }, deadline);
    return body === null ? null : parseSeasonEpisodes(body);
  }
  async function artRaw({ title, year, kind, imdb } = {}, deadline) {
    const tv2 = kind === "series";
    const pub = (r2) => {
      const a = artOf(r2);
      return a.poster || a.backdrop ? { tmdbId: a.tmdbId, poster: a.poster, backdrop: a.backdrop, backdropLarge: a.backdropLarge, title: text(tv2 ? r2.name : r2.title).trim() } : null;
    };
    if (typeof imdb === "string" && IMDB_ID.test(imdb)) {
      const body2 = await read(`/find/${imdb}`, { external_source: "imdb_id", language: TMDB_LANGUAGE }, deadline);
      if (body2 === null) return void 0;
      const list = tv2 ? body2.tv_results : body2.movie_results;
      const r2 = Array.isArray(list) ? list[0] : null;
      const a = isObj2(r2) && optInt(r2.id) > 0 ? pub(r2) : null;
      if (a) return a;
    }
    if (typeof title !== "string" || title.trim() === "") return null;
    const hasYear = /^\d{4}$/.test(String(year || ""));
    const y = hasYear ? { [tv2 ? "first_air_date_year" : "year"]: String(year) } : {};
    const body = await read(tv2 ? "/search/tv" : "/search/movie", { query: title.trim(), language: TMDB_LANGUAGE, ...y }, deadline);
    if (body === null) return void 0;
    const r = tv2 ? pickRaw(body, title, "name", "original_name", !hasYear) : pickRaw(body, title, "title", "original_title", !hasYear);
    return r === null ? null : pub(r);
  }
  async function logo({ tmdbId, kind } = {}, deadline) {
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) return null;
    const body = await read(`/${kind === "series" ? "tv" : "movie"}/${tmdbId}/images`, { include_image_language: "es,en,null" }, deadline);
    if (body === null) return void 0;
    const list = (Array.isArray(body.logos) ? body.logos : []).filter((l) => isObj2(l) && typeof l.file_path === "string" && !blank(l.file_path));
    for (const lang2 of ["es", "en", null]) {
      const of = list.filter((l) => lang2 === null ? !l.iso_639_1 : l.iso_639_1 === lang2);
      const pick = of.find((l) => /\.png$/i.test(l.file_path)) || of[0];
      if (pick) return pick.file_path;
    }
    return null;
  }
  const art = async (q, deadline) => await artRaw(q, deadline) ?? null;
  return { art, artRaw, logo, seriesByImdb, seriesByTitle, seriesSeasons, seasonEpisodes };
}

// src/vod.js
var getSlbBean = () => ({
  hasPay: "0",
  userIdentity: "1",
  type: "merge",
  appVer: needConsts().apkVer,
  lang: "en",
  encMediaSupported: 1,
  appParams: "",
  pipFlag: "0",
  deviceTag: ""
});
function safeDecode(s) {
  try {
    return decodeURIComponent(String(s).replace(/\+/g, " "));
  } catch (_) {
    return String(s);
  }
}
function parseQuery(str4) {
  let s = String(str4 == null ? "" : str4);
  const q = s.indexOf("?");
  if (q >= 0) s = s.slice(q + 1);
  const out = {};
  for (const part of s.split("&")) {
    if (!part) continue;
    const i2 = part.indexOf("=");
    const k = i2 < 0 ? part : part.slice(0, i2);
    const v = i2 < 0 ? "" : part.slice(i2 + 1);
    out[safeDecode(k)] = safeDecode(v);
  }
  return out;
}
function urlencode(obj) {
  return Object.keys(obj).map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(String(obj[k])).replace(/%20/g, "+")).join("&");
}
function parsePlaySources(data) {
  const d = data || {};
  const ep = Array.isArray(d.episodeList) && d.episodeList[0] || {};
  const variants = [];
  for (const q of ep.totalMovieList || []) {
    for (const m of q.movieList || []) {
      const license = m.licenseList && m.licenseList[0] && m.licenseList[0].license || "";
      variants.push({
        mediaCode: m.contentId,
        quality: m.quality || q.quality,
        encodeFormat: m.encodeFormat || "",
        videoFormat: m.videoFormat || "",
        license,
        token: parseQuery(license).token || ""
      });
    }
  }
  const subtitles = [];
  for (const sl of ep.subtitleList || []) {
    for (const f of sl.file || []) {
      subtitles.push({ lang: sl.language, url: f.url, format: f.fileType });
    }
  }
  return {
    name: d.name,
    vodFreeFlag: d.vodFreeFlag,
    seriesFlag: d.seriesFlag,
    variants,
    subtitles
  };
}
var bare = (addr) => String(addr || "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
function vodCdns(slbData) {
  const d = slbData || {};
  const list = Array.isArray(d.cdn_list) ? d.cdn_list : [];
  const out = [];
  for (const cdn of list) {
    if (!cdn || cdn.tag !== "vod" || !Array.isArray(cdn.url_list)) continue;
    const entry = cdn.url_list.find((u) => u && u.tag === "free") || cdn.url_list[0];
    const auth = parseQuery(entry && entry.url);
    if (auth.sign_type === "cs" || !auth.token) continue;
    for (const h of [bare(auth.main_addr || cdn.main_addr), bare(auth.spared_addr || cdn.spared_addr)]) {
      if (h && !out.some((x2) => x2.host === h)) out.push({ host: h, auth, google: auth.sign_type === "goog" });
    }
  }
  return out.filter((x2) => x2.google).concat(out.filter((x2) => !x2.google));
}
function buildCdnUrl(mediaCode, auth, mainAddr, kind = "vod", ext = "ts") {
  const { apk: APK, apkVer: APK_VER } = needConsts();
  const a = auth || {};
  const qs = {
    dev_id: a.dev_id || "",
    user_id: a.user_id || "",
    trans_id: a.session_id || "",
    expired: a.expired || "",
    app_id: APK,
    app_ver: APK_VER,
    host: mainAddr,
    media_code: mediaCode,
    auth_id: a.auth_id || (a.user_id || "") + "_" + APK + "__0",
    client_ip: a.client_ip || "",
    token: a.token || ""
  };
  return "http://" + mainAddr + "/" + kind + "/" + mediaCode + "_media." + ext + "?" + urlencode(qs);
}
async function getSlbInfo(sess, { fetchImpl } = {}) {
  try {
    return await call(sess, "v15/getSlbInfo", getSlbBean(), { fetchImpl });
  } catch (e) {
    if (e instanceof PortalError && (String(e.returnCode) === "1" || String(e.message).includes("\u53C2\u6570"))) {
      return await call(
        sess,
        "v15/getSlbInfo",
        { ...getSlbBean(), mediaCodeList: [], liveCodeList: [] },
        { fetchImpl }
      );
    }
    throw e;
  }
}
var QUALITY = { "1080p": 0, "720p": 1, "480p": 2 };
function rankVariants(variants) {
  const score2 = (v) => (QUALITY[String(v.quality || "").toLowerCase()] ?? 3) * 10 + (String(v.encodeFormat).toLowerCase() === "h265" ? 2 : 0) + (v.videoFormat && String(v.videoFormat).toLowerCase() !== "mp4" ? 1 : 0);
  return variants.map((v, i2) => ({ v, i: i2, s: score2(v) })).sort((a, b) => a.s - b.s || a.i - b.i).map((x2) => x2.v);
}
var MAX_ALTERNATIVES = 8;
var AUTH_MARGIN_S = 300;
async function resolve(ref, { fetchImpl } = {}) {
  if (inRelay()) return relayResolveRef(ref);
  const d = decodeRef(ref);
  return withAuth(
    async (sess) => {
      const bean = {
        authType: "",
        columnId: 0,
        contentId: d.kind === "episode" ? d.seriesContentId : d.contentId,
        seriesContentId: "",
        startTime: 0,
        type: "1"
      };
      if (d.kind === "episode") {
        bean.contentId = d.episodeContentId;
        bean.seriesContentId = d.seriesContentId;
        if (!d.episodeContentId) throw new Error("ref de episodio sin contentId; vuelve a abrir la serie");
      }
      const data = (await call(sess, "v10/startPlayVOD", bean, { fetchImpl })).data || {};
      const ps = parsePlaySources(data);
      if (ps.variants.length === 0) throw new Error("VOD sin fuentes (premium/no elegible)");
      const slb = (await getSlbInfo(sess, { fetchImpl })).data || {};
      const cdns = vodCdns(slb);
      if (cdns.length === 0) throw new Error("getSlbInfo sin CDN de VOD utilizable");
      const copies = [];
      for (const v of rankVariants(ps.variants)) {
        if (!v.mediaCode) continue;
        const ext = String(v.videoFormat).toLowerCase() === "ts" ? "ts" : "mp4";
        for (const c of cdns) {
          copies.push({
            url: buildCdnUrl(v.mediaCode, c.auth, c.host, "vod", ext),
            mime: ext === "ts" ? "video/mp2t" : "video/mp4",
            label: [v.quality, c.host].filter(Boolean).join(" \xB7 ")
          });
        }
      }
      const [first, ...rest] = copies;
      const out = { url: first.url, mime: first.mime, subtitles: ps.subtitles };
      if (rest.length) out.alternatives = rest.slice(0, MAX_ALTERNATIVES);
      const exp = Number(cdns[0].auth.expired);
      if (Number.isFinite(exp) && exp > 0) {
        const left = Math.round(exp - Date.now() / 1e3) - AUTH_MARGIN_S;
        out.expiresInSeconds = Math.min(86400, Math.max(30, left));
      }
      return out;
    },
    { fetchImpl }
  );
}
function mapEpisodes(data, seriesId) {
  const d = data || {};
  const a = d.assetData || {};
  const arr2 = a.simpleProgramList || d.episodeList || d.seriesList || d.episodes || [];
  const sibs = (Array.isArray(a.sameSeasonSeriesList) ? a.sameSeasonSeriesList : []).map((s) => ({ id: String(s && s.contentId || ""), number: Number(s && s.seasonNumber) })).filter((s) => /^[A-Za-z0-9._~-]{1,128}$/.test(s.id) && Number.isInteger(s.number) && s.number >= 1).sort((x2, y) => x2.number - y.number);
  const own = sibs.find((s) => s.id === String(seriesId));
  const season = own ? own.number : 1;
  const episodes3 = [];
  (Array.isArray(arr2) ? arr2 : []).forEach((e, i2) => {
    if (!e || typeof e !== "object") return;
    const raw = e.seriesNumber ?? e.episodeNumber ?? e.episode ?? e.number ?? i2 + 1;
    const n = Number(raw) || i2 + 1;
    const name = String(e.name || e.title || "");
    const ep = {
      season,
      number: n,
      ref: episodeRef(seriesId, n, e.contentId),
      title: name && !isGenericEpisodeName(name) ? name : "Cap\xEDtulo " + n
    };
    const still = posterFrom(e.posterList);
    if (still) ep.still = still;
    if (e.description) ep.overview = String(e.description);
    episodes3.push(ep);
  });
  const out = { episodes: episodes3 };
  const { runtimeMinutes, ...series } = detailInfo(a);
  if (series.title) series.title = displaySeriesTitle(series.title);
  if (Object.keys(series).length) out.series = series;
  if (sibs.length) {
    out.seasons = sibs.map((s) => ({
      id: s.id,
      ref: itemRef(s.id, "0"),
      title: "Temporada " + s.number,
      number: s.number,
      current: s.id === String(seriesId)
    }));
  }
  return out;
}
function landscapeArt(asset) {
  const list = asset && Array.isArray(asset.posterList) ? asset.posterList : [];
  const by = (t4) => list.find((p) => p && p.fileType === t4 && p.fileUrl);
  return https((by("stage") || by("poster") || {}).fileUrl);
}
var ENRICH_DEADLINE_MS = 15e3;
async function enrichEpisodes(answer, asset, seriesId, deadline, fetchDetail) {
  try {
    const raw = rawDetail(asset, String(seriesId));
    const { extra, series } = await enrich(raw, makeTmdb(), deadline, fetchDetail);
    const fallback = landscapeArt(asset);
    for (const ep of answer.episodes) {
      const t4 = extra.get(ep.number);
      if (!t4) {
        if (fallback && !ep.still) ep.still = fallback;
        continue;
      }
      if (t4.title && isGenericTitle(ep.title)) ep.title = t4.title;
      if (t4.still && !ep.still) ep.still = t4.still;
      if (t4.overview && !ep.overview) ep.overview = t4.overview;
      if (t4.airDate) ep.airDate = t4.airDate;
      if (t4.runtimeMinutes) ep.runtimeMinutes = t4.runtimeMinutes;
      if (fallback && !ep.still) ep.still = fallback;
    }
    if (series && series.tmdbId > 0) {
      answer.series = answer.series || {};
      answer.series.ids = { ...answer.series.ids || {}, tmdb: series.tmdbId };
      if (!answer.series.poster && series.poster) answer.series.poster = series.poster;
      if (!answer.series.backdrop && series.backdrop) answer.series.backdrop = series.backdrop;
    }
  } catch (_) {
  }
}
async function episodes(ref, { fetchImpl } = {}) {
  if (inRelay()) return relayEpisodes(ref);
  const deadline = Date.now() + ENRICH_DEADLINE_MS;
  const d = decodeRef(ref);
  const seriesId = d.kind === "episode" ? d.seriesContentId : d.contentId;
  return withAuth(
    async (sess) => {
      const first = d.type === "0" ? "0" : "1";
      const second = first === "0" ? "1" : "0";
      for (const type of [first, second]) {
        const ans = await call(
          sess,
          "v4/getItemData",
          { contentId: seriesId, language: "en", sortType: "", type },
          { fetchImpl }
        );
        const out = mapEpisodes(ans.data, seriesId);
        if (out.episodes.length) {
          const sibling = async (id) => (await call(sess, "v4/getItemData", { contentId: id, language: "en", sortType: "", type }, { fetchImpl })).data?.assetData;
          await enrichEpisodes(out, ans.data && ans.data.assetData, seriesId, deadline, sibling);
          return out;
        }
      }
      return { episodes: [] };
    },
    { fetchImpl }
  );
}

// src/relay/catalog.js
var SECTION_NAME = {
  magispro_Recommend: "populares",
  magispro_moviestv: "pelicula",
  magispro_seriestv: "series",
  magispro_kids: "ninos",
  magispro_animetv: "anime"
};
var COLUMN_PAGE_SIZE = 30;
var RESOLVE_BUDGET_MS = 17e3;
var PREPARE_BUDGET_MS = 12e3;
var FRESH_AGAIN_MS = 5 * 6e4;
var FRESH_MEMORY_MAX = 64;
var _lastResolve = /* @__PURE__ */ new Map();
function freshAgain(key, now = Date.now()) {
  const last = _lastResolve.get(key);
  _lastResolve.delete(key);
  _lastResolve.set(key, now);
  if (_lastResolve.size > FRESH_MEMORY_MAX) _lastResolve.delete(_lastResolve.keys().next().value);
  return last !== void 0 && now - last >= 0 && now - last < FRESH_AGAIN_MS;
}
var tidy = (items) => collapseSeasons(items, (it) => ({ title: it.title, series: it.kind === "series" })).map((it) => it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it);
var cards = (arr2) => (Array.isArray(arr2) ? arr2 : []).map(mapResource).filter((i2) => i2.id);
var SEARCH_CACHE_TTL_MS = 18e4;
var SEARCH_CACHE_MAX = 32;
var _searchCache = /* @__PURE__ */ new Map();
async function relaySearch(query) {
  if (!await currentBearer()) return [];
  const q = String(query == null ? "" : query).trim();
  if (!q) return [];
  const key = q.toLowerCase();
  const now = Date.now();
  const hit = _searchCache.get(key);
  if (hit && now - hit.at < SEARCH_CACHE_TTL_MS) return hit.items;
  let data;
  try {
    data = await egressSearch(q);
    if (data == null) data = await authed("GET", `/search?q=${encodeURIComponent(q)}`);
  } catch (e) {
    return isRateLimited(e) && hit ? hit.items : [];
  }
  const list = [];
  for (const k of ["resourceResult", "programResult", "seriesResult"]) {
    const b = data && data[k];
    const arr2 = b && (b.list || b.assetList || b.resourceList);
    if (Array.isArray(arr2)) list.push(...arr2);
  }
  const items = tidy(cards(list));
  _searchCache.delete(key);
  _searchCache.set(key, { at: now, items });
  while (_searchCache.size > SEARCH_CACHE_MAX) _searchCache.delete(_searchCache.keys().next().value);
  return items;
}
async function relayHome() {
  if (!await currentBearer()) return [];
  const secs = await Promise.all(VOD_SECTIONS.map(async (c) => {
    try {
      const d = await authed("GET", `/section/${encodeURIComponent(SECTION_NAME[c] || c)}?page=1&size=30`);
      const rows = d && d.rows ? d.rows : d;
      const l = rows && (rows.recommendList || rows.columnList);
      return Array.isArray(l) ? l : [];
    } catch (e) {
      if (e && (e.status === 401 || e.status === 451 || e.detail === "not_member" || e.updateKino)) throw e;
      return [];
    }
  }));
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const fila of secs.flat()) {
    const name = String(fila && fila.name || "").trim();
    const list = fila && (fila.assetList || fila.contentList || fila.list);
    if (!name || seen.has(name) || !Array.isArray(list)) continue;
    const items = cards(list).map((it) => it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it).slice(0, 15);
    if (!items.length) continue;
    seen.add(name);
    const id = name.replace(/[^A-Za-z0-9._~-]/g, "_").slice(0, 128) || "row" + out.length;
    out.push({ id, title: name, titleEn: name, ref: shelfRef(fila.columnId, name), items });
    if (out.length >= 12) break;
  }
  return out;
}
async function relayBrowse(ref, cursor) {
  if (!await currentBearer()) return { items: [] };
  const d = decodeRef(ref);
  if (d.kind !== "shelf" || !d.columnId) return { items: [] };
  const page2 = Math.max(1, parseInt(cursor || "1", 10) || 1);
  let data = await egressColumn(d.columnId, page2, COLUMN_PAGE_SIZE);
  if (data == null) data = await authed("GET", `/column/${d.columnId}?page=${page2}&size=${COLUMN_PAGE_SIZE}`);
  const items = tidy(cards(data && (data.items || data.assetList) || []));
  const total = Number(data && data.total) || 0;
  return page2 * COLUMN_PAGE_SIZE < total ? { items, next: String(page2 + 1) } : { items };
}
async function itemData(id, type, deadline) {
  const d = await egressItem(id, type, deadline);
  return d != null ? d : authed("GET", `/item/${encodeURIComponent(id)}`);
}
async function relayAsset(contentId, type) {
  if (!await currentBearer()) return null;
  return (await itemData(contentId, type)).detail;
}
async function relayDetails(ref) {
  try {
    const d = decodeRef(ref);
    if (d.kind !== "item" || d.type !== "1" || !d.contentId) return null;
    const info = detailInfo(await relayAsset(d.contentId, d.type));
    return Object.keys(info).length ? info : null;
  } catch (_) {
    return null;
  }
}
async function relayEpisodes(ref) {
  const d = decodeRef(ref);
  const seriesId = d.kind === "episode" ? d.seriesContentId : d.contentId;
  if (!seriesId) throw kino.error("not_found", "TeleLatino TV: no series behind this ref");
  if (!await currentBearer()) throw notActivated();
  const first = d.type === "0" ? "0" : "1";
  for (const type of [first, first === "0" ? "1" : "0"]) {
    const data = await itemData(seriesId, type);
    const detail = data && data.detail;
    const out = mapEpisodes({ assetData: detail }, seriesId);
    if (out.episodes.length) {
      await enrichEpisodes(out, detail, seriesId, Date.now() + 15e3, async (id) => (await itemData(id, type)).detail);
      return out;
    }
  }
  return { episodes: [] };
}
async function relayResolveRef(ref) {
  const d = decodeRef(ref);
  if (d.kind !== "item" && d.kind !== "episode") throw kino.error("not_found", "TeleLatino TV: ref not playable");
  const id = d.kind === "episode" ? d.episodeContentId : d.contentId;
  if (!id) throw kino.error("not_found", "TeleLatino TV: ref not playable");
  if (!await currentBearer()) throw notActivated();
  const series = d.kind === "episode" ? d.seriesContentId : "";
  const q = series ? `?series=${encodeURIComponent(series)}` : "";
  const stream = await relayResolve(encodeURIComponent(id) + q, callStartedAt() + RESOLVE_BUDGET_MS, freshAgain(id + "|" + series));
  const out = { url: stream.url, mime: "video/mp2t" };
  const e = Number(stream.expiresAt) || 0;
  const left = e - Math.floor(Date.now() / 1e3);
  if (e && left > 30) out.expiresInSeconds = Math.min(left, 86400);
  const subs = [];
  for (const s of Array.isArray(stream.subtitles) ? stream.subtitles : []) {
    if (!s || !s.url || subs.length >= 30) continue;
    const sub = { url: String(s.url) };
    if (s.language) sub.lang = String(s.language).slice(0, 20);
    const ft = String(s.fileType || "").toLowerCase();
    if (ft === "vtt" || ft === "srt") sub.format = ft;
    subs.push(sub);
  }
  if (subs.length) out.subtitles = subs;
  return out;
}
async function relayPrepare(ref) {
  try {
    const r = decodeRef(ref);
    if (r.kind !== "item" && r.kind !== "episode") return "skip";
    if (!await currentBearer()) return "skip";
    const out = await prepareRelay(callStartedAt() + PREPARE_BUDGET_MS);
    return out == null ? "skip" : out.ready === true ? "ready" : "failed";
  } catch (_) {
    return "failed";
  }
}

// src/filters.js
var PAGE_SIZE = 48;
var SECTIONS = [[3723, "Pel\xEDculas"], [3724, "Series"], [3725, "Infantil"], [71841, "Anime"]];
var DEFAULT_SECTION = SECTIONS[0][0];
var strs = (a) => Array.isArray(a) ? a.map((x2) => String(x2 == null ? "" : x2).trim()).filter(Boolean) : [];
function parseSections(data) {
  const list = Array.isArray(data?.childColumnList) ? data.childColumnList : [];
  const have = new Set(list.map((c) => Number(c && (c.columnId ?? c.id))));
  return SECTIONS.filter(([id]) => have.has(id)).map(([id, name]) => ({ id, name }));
}
function parseFacets(data) {
  const d = data || {};
  const audios = (Array.isArray(d.audio) ? d.audio : []).filter((a) => a && a.key).map((a) => ({ key: String(a.key), value: String(a.value || a.key) }));
  return { genres: strs(d.tags), countries: strs(d.originalCountry), years: strs(d.year), audios };
}
function slimItems(list) {
  return (Array.isArray(list) ? list : []).map((a) => {
    const i2 = mapResource(a);
    const icon = Array.isArray(a?.posterList) && a.posterList.find((p) => p && p.fileType === "icon" && p.fileUrl);
    return { id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, poster: icon ? https(icon.fileUrl) : i2.poster, year: i2.year };
  }).filter((i2) => i2.id);
}
async function filterSections({ fetchImpl } = {}) {
  if (inRelay()) return SECTIONS.map(([id, name]) => ({ id, name }));
  const ans = await withAuth(
    (sess) => call(sess, "v3/getColumnContents", { columnId: 0, isAv1: "0", pageNum: 1, pageSize: 1e3, specialFlag: "0" }, { fetchImpl }),
    { fetchImpl }
  );
  return parseSections(ans?.data);
}
async function filterFacets({ language = "es", fetchImpl } = {}) {
  const ans = await withAuth((sess) => call(sess, "v3/filterGenre", { language }, { fetchImpl }), { fetchImpl });
  return parseFacets(ans?.data);
}
async function filterResults({ columnId = DEFAULT_SECTION, tags = "", year = "", audio = "", originalCountry = "", page: page2 = 1, language = "es" } = {}, { fetchImpl } = {}) {
  if (inRelay()) return { items: (await relayBrowse(shelfRef(columnId), String(page2))).items, total: 0 };
  const ans = await withAuth(
    (sess) => call(
      sess,
      "v3/filterByContent",
      { columnId, language, pageNum: page2, pageSize: PAGE_SIZE, tags, year, audio, originalCountry, score: "" },
      { fetchImpl }
    ),
    { fetchImpl }
  );
  const d = ans?.data || {};
  return { items: slimItems(d.assetList), total: Number(d.totalSize) || 0 };
}

// src/badges.js
var badges_default = { "1. fc union berlin": "https://r2.thesportsdb.com/images/media/team/badge/q0o5001599679795.png", "ac milan": "https://r2.thesportsdb.com/images/media/team/badge/wvspur1448806617.png", "afc bournemouth": "https://r2.thesportsdb.com/images/media/team/badge/gh5hc31761433174.png", "aj auxerre": "https://r2.thesportsdb.com/images/media/team/badge/lzdtbf1658753355.png", "as monaco": "https://r2.thesportsdb.com/images/media/team/badge/fl2ti01649168915.png", "as roma": "https://r2.thesportsdb.com/images/media/team/badge/jwro2s1760820674.png", "alajuelense": "https://r2.thesportsdb.com/images/media/team/badge/zi9ft21707630526.png", "alianza lima": "https://r2.thesportsdb.com/images/media/team/badge/y5wov41580040189.png", "angers": "https://r2.thesportsdb.com/images/media/team/badge/ix6q4w1678808069.png", "arsenal": "https://r2.thesportsdb.com/images/media/team/badge/uyhbfe1612467038.png", "fc cologne": "https://r2.thesportsdb.com/images/media/team/badge/2j1sc91566049407.png", "fc motagua": "https://r2.thesportsdb.com/images/media/team/badge/zi6mw31581857175.png", "fiorentina": "https://r2.thesportsdb.com/images/media/team/badge/hc8nhu1656098030.png", "france u17": "https://r2.thesportsdb.com/images/media/team/badge/fa4m5u1788198919.png", "frosinone": "https://r2.thesportsdb.com/images/media/team/badge/a7xa151603170120.png", "fulham": "https://r2.thesportsdb.com/images/media/team/badge/xwwvyt1448811086.png", "guadalajara": "https://r2.thesportsdb.com/images/media/team/badge/qt2hk81757606691.png", "hamburg sv": "https://r2.thesportsdb.com/images/media/team/badge/tvtppt1473453296.png", "independiente santa fe": "https://r2.thesportsdb.com/images/media/team/badge/16vs771629122765.png", "internazionale": "https://r2.thesportsdb.com/images/media/team/badge/ryhu6d1617113103.png", "palmeiras": "https://r2.thesportsdb.com/images/media/team/badge/vsqwqp1473538105.png", "paris fc": "https://r2.thesportsdb.com/images/media/team/badge/yuvtsy1447594254.png", "parma": "https://r2.thesportsdb.com/images/media/team/badge/6yiaxs1627406063.png", "rb leipzig": "https://r2.thesportsdb.com/images/media/team/badge/zjgapo1594244951.png", "real espa\xF1a": "https://r2.thesportsdb.com/images/media/team/badge/i28zh01589120247.png", "sc freiburg": "https://r2.thesportsdb.com/images/media/team/badge/urwtup1473453288.png", "saprissa": "https://r2.thesportsdb.com/images/media/team/badge/tvj33z1707630611.png", "sassuolo": "https://r2.thesportsdb.com/images/media/team/badge/xystvp1448806138.png", "schalke 04": "https://r2.thesportsdb.com/images/media/team/badge/hnci291621593978.png", "senegal u17": "https://r2.thesportsdb.com/images/media/team/badge/wg09dx1731000589.png", "aston villa": "https://r2.thesportsdb.com/images/media/team/badge/uwzw561787679026.png", "atl\xE9tico bucaramanga": "https://r2.thesportsdb.com/images/media/team/badge/rtjs411576157184.png", "bayer leverkusen": "https://r2.thesportsdb.com/images/media/team/badge/3x9k851726760113.png", "bayern munich": "https://r2.thesportsdb.com/images/media/team/badge/01ogkh1716960412.png", "bologna": "https://r2.thesportsdb.com/images/media/team/badge/2qi1u31655592366.png", "borussia dortmund": "https://r2.thesportsdb.com/images/media/team/badge/tqo8ge1716960353.png", "borussia m\xF6nchengladbach": "https://r2.thesportsdb.com/images/media/team/badge/sysurw1473453380.png", "brentford": "https://r2.thesportsdb.com/images/media/team/badge/grv1aw1546453779.png", "brest": "https://r2.thesportsdb.com/images/media/team/badge/z69be41598797026.png", "brighton & hove albion": "https://r2.thesportsdb.com/images/media/team/badge/zn0x7h1605371909.png", "como": "https://r2.thesportsdb.com/images/media/team/badge/02x81t1627405841.png", "coventry city": "https://r2.thesportsdb.com/images/media/team/badge/uxyqys1424033798.png", "cruz azul": "https://r2.thesportsdb.com/images/media/team/badge/wcd2yi1781543370.png", "crystal palace": "https://r2.thesportsdb.com/images/media/team/badge/ia6i3m1656014992.png", "eintracht frankfurt": "https://r2.thesportsdb.com/images/media/team/badge/rurwpy1473453269.png", "everton": "https://r2.thesportsdb.com/images/media/team/badge/eqayrf1523184794.png", "fc augsburg": "https://r2.thesportsdb.com/images/media/team/badge/xqyyvq1473453233.png", "ipswich town": "https://r2.thesportsdb.com/images/media/team/badge/mdj1ey1634670785.png", "italy u17": "https://r2.thesportsdb.com/images/media/team/badge/o7tny81731992143.png", "jamaica": "https://r2.thesportsdb.com/images/media/team/badge/v6mk4r1594321722.png", "lens": "https://r2.thesportsdb.com/images/media/team/badge/3pxoum1598797195.png", "lille": "https://r2.thesportsdb.com/images/media/team/badge/txcsg21741597962.png", "liverpool": "https://r2.thesportsdb.com/images/media/team/badge/kfaher1737969724.png", "lorient": "https://r2.thesportsdb.com/images/media/team/badge/sxsttw1473504748.png", "lyon": "https://r2.thesportsdb.com/images/media/team/badge/blk9771656932845.png", "mainz": "https://r2.thesportsdb.com/images/media/team/badge/fhm9v51552134916.png", "mamelodi sundowns": "https://r2.thesportsdb.com/images/media/team/badge/u3md311784744590.png", "manchester city": "https://r2.thesportsdb.com/images/media/team/badge/vwpvry1467462651.png", "manchester united": "https://r2.thesportsdb.com/images/media/team/badge/xzqdr11517660252.png", "marseille": "https://r2.thesportsdb.com/images/media/team/badge/c6bazh1779212287.png", "napoli": "https://r2.thesportsdb.com/images/media/team/badge/l8qyxv1742982541.png", "sporting san jos\xE9": "https://r2.thesportsdb.com/images/media/team/badge/7wzxlo1606770023.png", "stade rennais": "https://r2.thesportsdb.com/images/media/team/badge/ypturx1473504818.png", "strasbourg": "https://r2.thesportsdb.com/images/media/team/badge/b8k77w1766625501.png", "sunderland": "https://r2.thesportsdb.com/images/media/team/badge/tprtus1448813498.png", "tsg hoffenheim": "https://r2.thesportsdb.com/images/media/team/badge/9hwvb21621593919.png", "torino": "https://r2.thesportsdb.com/images/media/team/badge/xxprty1448806802.png", "toulouse": "https://r2.thesportsdb.com/images/media/team/badge/17eqox1688449282.png", "troyes": "https://r2.thesportsdb.com/images/media/team/badge/sl5kzg1766617559.png", "udinese": "https://r2.thesportsdb.com/images/media/team/badge/vwvstr1448806811.png", "united states": "https://r2.thesportsdb.com/images/media/team/badge/86mluc1731001482.png" };

// src/teamLogos.js
var KEY2 = "tltv:badges";
function store2() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}
function loadCache() {
  try {
    const o = JSON.parse(store2()?.get(KEY2) || "{}");
    return o && typeof o === "object" ? o : {};
  } catch (_) {
    return {};
  }
}
function badgesFor(names) {
  const out = {};
  try {
    const cached = loadCache();
    for (const n of new Set((names || []).filter((x2) => typeof x2 === "string" && x2.trim()))) {
      const norm = n.trim().toLowerCase();
      out[n] = typeof badges_default[norm] === "string" && badges_default[norm] ? badges_default[norm] : typeof cached[norm] === "string" ? cached[norm] : "";
    }
  } catch (_) {
  }
  return out;
}

// src/live.js
var DEFAULT_COLUMN = 78830;
var ID_RE = /^[A-Za-z0-9._~-]{1,128}$/;
var EPG_NOW = { id: "epg-now", title: "\u26BD En vivo ahora", titleEn: "\u26BD Live now" };
async function liveCategories({ fetchImpl } = {}) {
  if (!hasSession()) return [];
  return withAuth(async (sess) => {
    const data = (await call(
      sess,
      "v3/getColumnContents",
      { columnId: 78e3, isAv1: "0", pageNum: 1, pageSize: 1e3, specialFlag: "0" },
      { fetchImpl }
    )).data || {};
    const cats = (data.childColumnList || []).filter((c) => c && String(c.restricted) !== "1").map((c) => ({ id: String(c && c.id != null ? c.id : ""), title: String(c && c.name || "") })).filter((c) => /^\d+$/.test(c.id) && c.title);
    const epg = await epgItems(sess, { fetchImpl }).catch(() => []);
    return [...epg.length ? [EPG_NOW] : [], ...cats];
  }, { fetchImpl });
}
var PAGE_SIZE2 = 50;
async function liveChannels({ categoryId, cursor } = {}, { fetchImpl } = {}) {
  if (!hasSession()) return { items: [] };
  if (categoryId === EPG_NOW.id) return epgNow({ fetchImpl });
  const columnId = Number(categoryId != null ? categoryId : DEFAULT_COLUMN);
  if (!Number.isSafeInteger(columnId) || columnId < 1) return { items: [] };
  const pageNum = Math.max(1, parseInt(cursor, 10) || 1);
  return withAuth(async (sess) => {
    let page2;
    try {
      page2 = await livePage(sess, columnId, pageNum, { fetchImpl });
    } catch (e) {
      if (e instanceof PortalError && String(e.returnCode) === "portal100023") return { items: [] };
      throw e;
    }
    const next = page2.full ? String(pageNum + 1) : void 0;
    return next ? { items: page2.items, next } : { items: page2.items };
  }, { fetchImpl });
}
async function livePage(sess, columnId, pageNum, { fetchImpl } = {}) {
  const data = (await call(sess, "v4/getLiveData", { columnId, pageNum, pageSize: PAGE_SIZE2 }, { fetchImpl })).data || {};
  const list = Array.isArray(data.channelList) ? data.channelList : [];
  const items = [];
  for (const ch of list) {
    const id = String(ch && ch.channelCode || "");
    const title = String(ch && ch.name || "");
    if (!ID_RE.test(id) || !title) continue;
    const item = { id, title, ref: liveRef(id) };
    const logo = posterFrom(ch && ch.posterList);
    if (logo) item.logo = logo;
    items.push(item);
  }
  return { items, full: list.length >= PAGE_SIZE2 };
}
var idx = null;
var INDEX_TTL = 36e5;
var MAX_PAGES = 60;
var PARALLEL = 3;
var START_MS = 1e4;
var END_MS = 13e3;
var MAX_HITS = 100;
var fold = (s) => String(s).normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase();
async function liveSearch({ query } = {}, { fetchImpl } = {}) {
  if (!hasSession()) return { items: [] };
  const q = fold(String(query || "").trim());
  if (q.length < 2) return { items: [] };
  const t0 = Date.now();
  const f = fetchImpl || globalThis.kino?.fetch;
  const timed = (url, o) => {
    const left = t0 + END_MS - Date.now();
    if (left <= 0) throw new Error("liveSearch: presupuesto de tiempo agotado");
    return f(url, { ...o, timeoutMs: Math.max(1e3, Math.min(4e3, left)) });
  };
  if (!idx || t0 - idx.at > INDEX_TTL) idx = { at: t0, cols: null, st: /* @__PURE__ */ new Map() };
  const ix = idx;
  return withAuth(async (sess) => {
    const opts = { fetchImpl: timed };
    if (!ix.cols) {
      const data = (await call(
        sess,
        "v3/getColumnContents",
        { columnId: 78e3, isAv1: "0", pageNum: 1, pageSize: 1e3, specialFlag: "0" },
        opts
      )).data || {};
      const list = data.childColumnList;
      if (!Array.isArray(list) || !list.length) throw new Error("liveSearch: sin lista de columnas, no se puede verificar +18");
      const ids = list.filter((c) => c && String(c.restricted) === "1").map((c) => String(c.id));
      if (!ids.every((id) => /^\d+$/.test(id))) throw new Error("liveSearch: columna +18 con id no v\xE1lido");
      ix.cols = ids.map(Number);
    }
    const cols = [...ix.cols, DEFAULT_COLUMN];
    const st = (c) => ix.st.get(c) || ix.st.set(c, { pages: /* @__PURE__ */ new Map(), last: MAX_PAGES }).get(c);
    const tried = /* @__PURE__ */ new Set();
    const missing = (c) => {
      const s = st(c), r = [];
      for (let n = 1; n <= s.last; n++) if (!s.pages.has(n)) r.push(n);
      return r;
    };
    const todo = () => cols.flatMap((c) => missing(c).filter((n) => !tried.has(c + ":" + n)).map((n) => [c, n]));
    let err2;
    for (let t4; (t4 = todo().slice(0, PARALLEL)).length && Date.now() - t0 < START_MS; ) {
      await Promise.all(t4.map(async ([c, n]) => {
        tried.add(c + ":" + n);
        const s = st(c);
        try {
          const p = await livePage(sess, c, n, opts);
          s.pages.set(n, p.items);
          if (!p.full) s.last = Math.min(s.last, n);
        } catch (e) {
          if (e instanceof PortalError && String(e.returnCode) === "portal100023") s.last = 0;
          else err2 = err2 || e;
        }
      }));
    }
    if (ix.cols.some((c) => missing(c).length)) throw err2 || new Error("liveSearch: no se pudieron verificar los canales +18");
    const main = st(DEFAULT_COLUMN);
    if (err2 && !main.pages.size) throw err2;
    const banned = new Set(ix.cols.flatMap((c) => [...st(c).pages.values()].flat().map((i2) => i2.id)));
    const rank = (title) => {
      const t4 = fold(title);
      return t4 === q ? 0 : t4.startsWith(q) ? 1 : t4.split(/[^\p{L}\p{N}]+/u).some((w) => w.startsWith(q)) ? 2 : t4.includes(q) ? 3 : -1;
    };
    const hits = [...main.pages.keys()].sort((a, b) => a - b).flatMap((n) => main.pages.get(n)).filter((i2) => !banned.has(i2.id)).map((i2) => [rank(i2.title), i2]).filter(([r]) => r >= 0);
    return { items: hits.sort((a, b) => a[0] - b[0]).slice(0, MAX_HITS).map(([, i2]) => i2) };
  }, { fetchImpl: timed });
}
async function resolve2(ref, { fetchImpl } = {}) {
  const { channelCode } = decodeRef(ref);
  if (!channelCode) throw new Error("ref de canal en vivo inv\xE1lida");
  return withAuth(async (sess) => {
    const play = (await call(
      sess,
      "v4/startPlayLive",
      { channelCode, columnId: 0, type: "1" },
      { fetchImpl }
    )).data || {};
    const addrs = Array.isArray(play.liveAddressList) ? play.liveAddressList : [];
    const src = addrs.find((e) => e && e.playCode && e.license);
    if (!src) throw new Error("startPlayLive sin se\xF1al (playCode + license)");
    const slb = (await call(
      sess,
      "v15/getSlbInfo",
      { ...getSlbBean(), liveCodeList: [channelCode], mediaCodeList: [] },
      { fetchImpl }
    )).data || {};
    for (const cdn of Array.isArray(slb.cdn_list) ? slb.cdn_list : []) {
      if (!cdn || cdn.tag !== "live" || !Array.isArray(cdn.url_list)) continue;
      const host = String(cdn.main_addr || "").replace(/^https?:\/\//i, "").replace(/\/+$/, "").split("/")[0];
      if (!host) continue;
      for (const entry of cdn.url_list) {
        const authBase = entry && entry.url || "";
        const auth = parseQuery(authBase);
        if (!auth.token || auth.sign_type !== "cfl" && !(auth.link || "").includes("/cf")) continue;
        return {
          url: "http://" + host + "/live/" + src.playCode + ".m3u8",
          mime: "application/vnd.apple.mpegurl",
          signing: "request",
          signContext: JSON.stringify({ token: auth.token, authBase, o3: needConsts().o3 }),
          headers: {
            "Content-License": src.license,
            App: "com.global.latinomob",
            "App-Version": auth.app_ver || "41107",
            "User-Agent": "Ranger/4.13.4-acc5ab1c",
            "X-Buffer": "0"
          }
        };
      }
    }
    throw new Error("getSlbInfo sin CDN live firmable (cfl)");
  }, { fetchImpl });
}
function startOf(gameTime) {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(:\d{2})?$/.exec(String(gameTime || ""));
  const d = m && /* @__PURE__ */ new Date(`${m[1]}T${m[2]}${m[3] || ":00"}Z`);
  return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(`${m[1]}T${m[2]}`) ? d.toISOString() : void 0;
}
async function epgItems(sess, { fetchImpl, all = false } = {}) {
  const q = "epg/v4/getNearestMatch?appId=" + needConsts().apk + "&pageSize=30&appLanguage=en";
  const list = (await callGet(sess, q, { fetchImpl })).data?.teamList;
  const games = Array.isArray(list) ? list : [];
  const live = games.filter((g) => g && g.gameState === "in");
  const seen = /* @__PURE__ */ new Set();
  const items = [];
  const pre = games.filter((g) => g && g.gameState === "pre");
  const at3 = (g) => startOf(g.gameTime) || "9";
  const shown = all ? [...live, ...pre.sort((a, b) => at3(a) < at3(b) ? -1 : at3(a) > at3(b) ? 1 : 0)] : live.length ? live : pre;
  const names = shown.flatMap((g) => [g.team_a?.teamName, g.team_b?.teamName]).filter(Boolean);
  let bg = {};
  try {
    bg = badgesFor(names);
  } catch (_) {
  }
  for (const g of shown) {
    const ch = Array.isArray(g.channelInfoList) ? g.channelInfoList[0] : null;
    const code = String(ch && ch.channelCode || "");
    const title = String(g.gameName || ch && ch.channelName || "");
    const key = all ? `${code}|${title}` : code;
    if (!ID_RE.test(code) || !title || seen.has(key)) continue;
    seen.add(key);
    const nameA = String(g.team_a && g.team_a.teamName || ""), nameB = String(g.team_b && g.team_b.teamName || "");
    const crestA = https(bg[nameA] || g.team_a && g.team_a.teamLogo || "");
    const crestB = https(bg[nameB] || g.team_b && g.team_b.teamLogo || "");
    const img3 = crestB || crestA || https(g.matchLogo || "");
    const art = img3.startsWith("https://") ? { poster: img3, logo: img3 } : {};
    const teams = {};
    if (nameA) teams.teamA = nameA;
    if (nameB) teams.teamB = nameB;
    if (crestA) teams.crestA = crestA;
    if (crestB) teams.crestB = crestB;
    if (g.matchName) teams.league = String(g.matchName);
    const start = all ? startOf(g.gameTime) : void 0;
    const when2 = all ? { state: g.gameState, ...g.gameState === "in" && /^\d+-\d+$/.test(g.score) ? { score: g.score } : {}, ...start ? { start } : {} } : {};
    items.push({ id: code, title, ref: liveRef(code), ...art, ...teams, ...when2 });
  }
  return items;
}
async function epgNow({ fetchImpl } = {}) {
  return withAuth(async (sess) => ({ items: await epgItems(sess, { fetchImpl }) }), { fetchImpl });
}
function liveNow({ fetchImpl, all } = {}) {
  return withAuth((sess) => epgItems(sess, { fetchImpl, all }), { fetchImpl });
}

// src/artCache.js
var KEY3 = "tltv:art3";
var HIT_MS = 30 * 864e5;
var MISS_MS = 3 * 864e5;
var MAX = 300;
var IMG2 = "https://image.tmdb.org/t/p";
var mem = null;
var store3 = () => {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
};
var load = () => {
  if (mem) return mem;
  mem = /* @__PURE__ */ new Map();
  try {
    const o = JSON.parse(store3()?.get(KEY3) || "{}");
    for (const [k, v] of Object.entries(o)) if (Array.isArray(v)) mem.set(k, v);
  } catch (_) {
  }
  return mem;
};
var path = (u) => {
  const m = typeof u === "string" && u.startsWith(IMG2 + "/") ? /^\/(?:w\d+|original)(\/[^/?#]+)$/.exec(u.slice(IMG2.length)) : null;
  return m ? m[1] : "";
};
function cachedArt(id, now = Date.now()) {
  const e = load().get(String(id));
  if (!e || !(now - e[0] < (e.length > 1 ? HIT_MS : MISS_MS))) return void 0;
  if (e.length < 2) return null;
  if (!e[1] && !e[2]) return void 0;
  return { title: e[3] || "", tmdbId: e[4] || 0, poster: e[1] ? `${IMG2}/w342${e[1]}` : "", backdrop: e[2] ? `${IMG2}/w780${e[2]}` : "", backdropLarge: e[2] ? `${IMG2}/w1280${e[2]}` : "" };
}
function rememberArt(id, a, now = Date.now()) {
  const m = load(), k = String(id);
  m.delete(k);
  m.set(k, a ? [now, path(a.poster), path(a.backdrop || a.backdropLarge), String(a.title || ""), Number(a.tmdbId) || 0] : [now]);
  while (m.size > MAX) m.delete(m.keys().next().value);
}
function saveArt() {
  try {
    store3()?.set(KEY3, JSON.stringify(Object.fromEntries(load())));
  } catch (_) {
  }
}
var LKEY = "tltv:logo1";
var LMAX = 300;
var logos = null;
var loadLogos = () => {
  if (logos) return logos;
  logos = /* @__PURE__ */ new Map();
  try {
    const o = JSON.parse(store3()?.get(LKEY) || "{}");
    for (const [k, v] of Object.entries(o)) if (typeof v === "string") logos.set(k, v);
  } catch (_) {
  }
  return logos;
};
function cachedLogo(id) {
  const v = loadLogos().get(String(id));
  return v === void 0 ? void 0 : v || null;
}
function rememberLogo(id, p) {
  const m = loadLogos(), k = String(id);
  m.delete(k);
  m.set(k, typeof p === "string" ? p : "");
  while (m.size > LMAX) m.delete(m.keys().next().value);
}
function saveLogos() {
  try {
    store3()?.set(LKEY, JSON.stringify(Object.fromEntries(loadLogos())));
  } catch (_) {
  }
}

// src/homeCache.js
var HOME_URL = "https://github.com/xuper-plugin/kino-plugin-telelatino/releases/download/home/home.json";
var HOME_RAW_URL = "https://raw.githubusercontent.com/xuper-plugin/kino-plugin-telelatino/data/home.json";
var RAW_TIMEOUT_MS = 4e3;
var MAX_AGE_MS = 12 * 3600 * 1e3;
var LIVE_KEY = "tltv:liveCache";
var LIVE_MAX_AGE_MS = 3 * 3600 * 1e3;
var okItem = (i2) => i2 && typeof i2.id === "string" && i2.id && typeof i2.ref === "string" && i2.ref && typeof i2.title === "string" && i2.title;
var IDS_KEY = "tltv:ids1";
var IDS_MAX = 500;
var IMDB_RE = /^tt\d{5,10}$/;
var idx2 = null;
var loadIds = () => {
  if (idx2) return idx2;
  idx2 = /* @__PURE__ */ new Map();
  try {
    for (const [k, v] of Object.entries(JSON.parse(globalThis.kino.storage.get(IDS_KEY) || "{}"))) if (Array.isArray(v)) idx2.set(k, v);
  } catch (_) {
  }
  return idx2;
};
function localIds(contentId) {
  const e = loadIds().get(String(contentId));
  return e ? { imdb: IMDB_RE.test(e[0]) ? e[0] : "", tmdb: Number(e[1]) || 0 } : void 0;
}
function rememberIds(rows, featured2) {
  const m = loadIds();
  for (const i2 of [...featured2, ...rows.flatMap((r) => r.items)]) {
    const imdb = String(i2?.ids?.imdb || "").trim(), tmdb = Number(i2?.ids?.tmdb) || 0;
    if (!IMDB_RE.test(imdb) && !tmdb) continue;
    m.delete(String(i2.id));
    m.set(String(i2.id), [IMDB_RE.test(imdb) ? imdb : "", tmdb]);
  }
  while (m.size > IDS_MAX) m.delete(m.keys().next().value);
  try {
    globalThis.kino.storage.set(IDS_KEY, JSON.stringify(Object.fromEntries(m)));
  } catch (_) {
  }
}
async function fetchHomeCache({ fetchImpl } = {}) {
  const f = fetchImpl || globalThis.kino?.fetch;
  if (typeof f !== "function") return null;
  return await homeFrom(f, HOME_RAW_URL, { timeoutMs: RAW_TIMEOUT_MS }) || homeFrom(f, HOME_URL, {});
}
async function homeFrom(f, url, opts) {
  try {
    const res = await f(url, { method: "GET", cookies: false, ...opts });
    const st = Number(res?.status) || 0;
    if (st && (st < 200 || st >= 300)) return null;
    const j = JSON.parse(typeof res?.text === "function" ? await res.text() : String(res?.body || ""));
    const at3 = Date.parse(j?.generatedAt);
    if (j?.v !== 1 || !Array.isArray(j.rows) || !Number.isFinite(at3) || Date.now() - at3 > MAX_AGE_MS) return null;
    const rows = j.rows.filter((r) => r && typeof r.id === "string" && r.id && typeof r.title === "string" && Array.isArray(r.items)).map((r) => ({ ...r, titleEn: r.titleEn || r.title, items: r.items.filter(okItem) })).filter((r) => r.items.length);
    if (!rows.length) return null;
    const featured2 = (Array.isArray(j.featured) ? j.featured : []).filter(okItem).slice(0, 5);
    rememberIds(rows, featured2);
    return { featured: featured2, rows };
  } catch (_) {
    return null;
  }
}
function oneGroup(items) {
  if (!items.some((i2) => i2.state)) return items;
  const live = items.filter((i2) => i2.state === "in"), seen = /* @__PURE__ */ new Set();
  return (live.length ? live : items.filter((i2) => i2.state === "pre")).filter((i2) => !seen.has(i2.id) && seen.add(i2.id)).map(({ state, score: score2, start, ...i2 }) => i2);
}
var oneGroupRows = (rows) => rows.map((r) => r?.items?.[0]?.kind === "live" ? { ...r, items: oneGroup(r.items) } : r);
function liveRow(live) {
  const items = (Array.isArray(live) ? live : []).map((i2) => ({ ...i2, kind: "live" })).slice(0, 15);
  return items.length ? { id: "en-vivo-ahora", title: "\u26BD En vivo ahora", titleEn: "\u26BD Live now", items } : null;
}
function writeLiveCache(items) {
  try {
    globalThis.kino?.storage?.set?.(LIVE_KEY, JSON.stringify({ at: Date.now(), items }));
  } catch (_) {
  }
}
function readLiveCache(maxAge = LIVE_MAX_AGE_MS) {
  try {
    const c = JSON.parse(globalThis.kino.storage.get(LIVE_KEY));
    return Date.now() - c.at <= maxAge && Array.isArray(c.items) ? c.items : [];
  } catch (_) {
    return [];
  }
}

// src/adultGate.js
var kinoAdults = null;
function noteAdults(args) {
  if (args && typeof args.adultsUnlocked === "boolean") kinoAdults = args.adultsUnlocked;
}
var adultsSupported = () => kinoAdults !== null;
var adultsOpen = () => kinoAdults === true;

// src/relay/mint.js
var FAIL_KEY = "tltv:relay:mintFail";
var BACKOFF_MIN_MS = 3e4;
var BACKOFF_MAX_MS = 10 * 6e4;
var MIN_LEFT_MS3 = 4e3;
function blockOf(e) {
  if (isNotMember(e)) return "not_member";
  if (isUpdateKino(e)) return "update_kino";
  if (e && e.code === "not_available") return "not_available";
  return "unavailable";
}
async function mintOnOpen({ force = false, now = Date.now(), deadline } = {}) {
  if (mintInFlight()) await ensureBearer().catch(() => null);
  if (await currentBearer()) return { status: "ok" };
  const f = getJson(FAIL_KEY);
  if (!force && f && f.at > 0 && now - f.at >= 0 && now - f.at < Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** Math.max(0, (f.n || 1) - 1))) {
    return { status: "skip", block: f.block };
  }
  if (deadline && deadline - Date.now() < MIN_LEFT_MS3) return { status: "skip", block: f && f.block || "unavailable" };
  const n = (f && f.n || 0) + 1;
  setJson(FAIL_KEY, { at: now, n, block: "unavailable" });
  try {
    await ensureBearer({ deadline });
    remove(FAIL_KEY);
    return { status: "ok" };
  } catch (e) {
    const block = blockOf(e);
    setJson(FAIL_KEY, { at: now, n, block });
    return { status: "failed", block };
  }
}

// src/logo.js
var LOGO = "data:image/png;base64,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";

// src/adult.js
var ADULT_COLUMN = 3730;
function parseAdultCategories(data) {
  const list = Array.isArray(data?.columnList) ? data.columnList : [];
  return list.filter((c) => c && c.id != null).map((c) => {
    const pl = Array.isArray(c.posterList) ? c.posterList.filter((p2) => p2 && p2.fileUrl) : [];
    const p = pl.find((x2) => x2.fileType === "icon") || pl[0];
    return { id: String(c.id), name: String(c.name || ""), poster: p ? https(p.fileUrl) : "" };
  });
}
var slimAdultItems = slimItems;
async function adultCategories({ fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "getRecommendColumnContents", { columnId: ADULT_COLUMN, isAv1: "0", pageNum: 1, pageSize: 100 }, { fetchImpl }),
    { fetchImpl }
  );
  return parseAdultCategories(ans?.data);
}
function parseAdultSearch(data) {
  const groups = Array.isArray(data?.searchItemList) ? data.searchItemList : [];
  return slimAdultItems(groups.flatMap((g) => Array.isArray(g?.itemList) ? g.itemList : []));
}
async function adultSearch(value, { fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "blSearchByName", { value: String(value), type: "1", pageNum: 1, pageSize: 30 }, { fetchImpl }),
    { fetchImpl }
  );
  const items = parseAdultSearch(ans?.data);
  return { items, total: Number(ans?.data?.totalSize) || items.length };
}
async function adultTitles(columnId, { fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "v3/getShelveData", { columnId: Number(columnId), columnType: "2", encryptVersion: 0, pageNum: 1, pageSize: 30 }, { fetchImpl }),
    { fetchImpl }
  );
  const d = ans?.data || {};
  const items = slimAdultItems(d.assetList);
  return { items, total: Number(d.totalSize) || items.length };
}

// src/ui/teleArt.js
var FRAME = "data:image/png;base64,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";
var STAND = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAAAyAgMAAAAfG76+AAAADFBMVEUqLTgqLTgqLTgqLTiI6KxwAAAABHRSTlMAgL//HPkg4AAAAGRJREFUeNrt1DEVgFAMQ9EHA8hACjjDAo6wgBhG+OVgIZngJPtd2rRgpA8ODg4ODv4zhqHEbMCq4hu6krMw6vhg0vHJrONLn9c7sV3HjTLy1W5bA7NWZZXEqqd1GNZJWs/AeUMPWwvh/J52DYwAAAAASUVORK5CYII=";
var SHADE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAABCAMAAAAGh4BFAAACQFBMVEUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADTcohLAAAAwHRSTlPMy8rJyMfGxcPCwcC/vr28u7q5uLe2tbOysbCvrq2sq6qpqKempaOioaCfnp2cm5qZmJeWlZOSkZCPjo2Mi4qJiIeGhYOCgYB/fn18e3p5eHd2dXNycXBvbm1sa2ppaGdmZWNiYWBfXl1cW1pZWFdWVVNSUVBPTk1MS0pJSEdGRUNCQUA/Pj08Ozo5ODc2NTMyMTAvLi0sKyopKCcmJSMiISAfHh0cGxoZGBcWFRMSERAPDg0MCwoJCAcGBQMCAQAABTuyAAAA0UlEQVR42mNgYGRiZmFlY+fg5OLm4eXjFxAUEhYRFROXkJSSlpGVk1dQVFJWUVVT19DU0tbR1dM3MDQyNjE1M7ewtLK2sbWzd3B0cnZxdXP38PTy9vH18w8IDAoOCQ0Lj4iMio6JjYtPSExKTklNS8/IzMrOyc3LLygsKi4pLSuvqKyqrqmtq29obGpuaW1r7+js6u7p7eufMHHS5ClTp02fMXPW7Dlz581fsHDR4iVLly1fsXLV6jVr163fsHHT5i1bt23fsXPX7j179+2nFAAA+yh3YVD2YocAAAAASUVORK5CYII=";
var CARD = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAL4AAABZCAMAAAC3626VAAAA81BMVEV6Kg55Kg54KQ53KQ52KQ51KQ5zKA5yKA5xKA5wJw5vJw5uJw5tJw5sJg5rJg5qJg5oJQ5nJQ5mJQ5lJQ5kJA5jJA5iJA5hIw5gIw5fIw5dIw5cIg5bIg5aIg5ZIQ5YIQ5XIQ5WIQ5VIA5UIA5SIA5RHw5QHw5PHw5OHw9NHg9MHg9LHg9KHQ9JHQ9HHQ9GHA9FHA9EHA9DHA9CGw9BGw9AGw8/Gg8+Gg88Gg87Gg86GQ85GQ84GQ83GA82GA81GA80GA8zFw8xFw8wFw8vFg8uFg8tFg8sFg8rFQ8qFQ8pFQ8oFA8mFA8lFA8kFA8jEw8iEw8j/1eqAAAAUXRSTlP///////////////////////////////////////////////////////////////////////////////////////////////////////////9F7kdMAAAB3ElEQVR42tXOhVVDARREwY27u7u7EoK7hBD6r4bzfhd3KhjJ5XK53G63x+PxeL1en8/n8/v9gUAgEAwGQ6FQKBwORyKRSDQajcVisXg8nkgkEslkMpVKpdLpdCaTyWSz2Vwul8/n84VCoVgsFkulUrlcLlcqlWq1Wq3VavV6vd5oNJrNZrPVarXb7Xan0+l2u91er9fv9/uDwWA4HA5Ho9F4PB5PJpPpdDqdzWbz+Xy+WCyWy+VytVqt1+v1ZrPZbrfb3W633+/37P2V0Hvrg/dXQu8PQu+tD94fhN4fhN5fC723Pnh/LfT+KPTe+uD9Uej9Uej9jdB764P3N0Lvb4XeWx+8vxV6fyf03ulz99YH7++E3t8Lvbc+eH8v9P5B6L3T5+6tD94/CL1/FHpvffD+Uej9k9B7p8/dWx+8fxJ6/yz03vrg/bPQ+xeh906fu7c+eP8i9P5V6L31wftXofdvQu+dPndvffD+Tej9u9B764P370LvP4TeO33u3vrg/YfQ+0+h99YH7z+F3n8JvXf63L31wfsvofffQu+tD95/C70/Cb23Pnh/Enp/Enr/I/Te+uD9j9D7s9B764P3Z6H3Z6H3v0LvrQ/e/wq9vwi9tz54fxF6fxF6//cP111Sxx51ly4AAAAASUVORK5CYII=";
var CHIP = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQMAAAAl21bKAAAAA1BMVEUdIClksrE3AAAAAXRSTlP/beQ36wAAAApJREFUeNpjYAAAAAIAAeUn3vwAAAAASUVORK5CYII=";
var DOT = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAASAgMAAAAroGbEAAAADFBMVEX/OzD/OzD/OzD/OzA/Lt8iAAAABHRSTlMAQL//jVa2oAAAAEpJREFUeNpNjTENgEAAAw8WPLAgAQvvDJy9BSQwIID5E3IkXwY6NU17hbkVGKoXTPrAohZWdWdTD6p6jnSp3p//52lmFUJoIfeXF9ziMsXPydM5AAAAAElFTkSuQmCC";
var CLEAR = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQMAAAAl21bKAAAAA1BMVEUAAACnej3aAAAAAXRSTlMAQObYZgAAAApJREFUeNpjYAAAAAIAAeUn3vwAAAAASUVORK5CYII=";
var TV_SET = "data:image/png;base64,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";
var PLAY_ES = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASgAAACMBAMAAAA90ylmAAAAG1BMVEX////////////////////ExMSIiIgRERFNTU1aMujRAAAACXRSTlMAQIC///////8trPVxAAAEfUlEQVR42s2cfVbiMBTFBWcBPQ4LqEcW4CgLoJAqC8DBBaB1AUMfCwDLsudQNXnpF0lfoff9hT0WfyY3972mSa6ummJwc/eoOo/Hh9vgqm3cnAFIg922Q5qos8bcH2swVmePmWcn3qiLhFdj3akLxYM701hdLGaATM5UF2VypPqtLhx/AJkcqIaqhwhPeOakD6h5gCRyJ7EPVU8RonXeiQ4cqd4iqm0o1WMEWCpv1PpQ9RohXkPVNFXPDVXdVOO+oWZgQ69uAI76h4oAG6rcVNcIUPdoMq+Q+lBBRIgm87LUJxhQc8Des/tvhAIV4fWe1X8DBRMBlnMW/XOMA2X8UwEFnCFwU/iFBDXFk5QRlVJ4ohpiQYVoLmWcaoQFFcl1Hi9PX2mjdMk3PBGtT11po3RRNk6I0lNX2uRk0eAjIjp1pc3wk/h5fERYF3qPSKaqqdvg2zdC7fiVhRwqcht89dI9Imz4hZW8+2ZupXD9gEqIaMsvZCQW+tzNEaiW6rnQW3l//hNnv4Eb1HZZ51MW8BOR2KdU4OQIVEtVbJlnuc6PnnDtCFWjlIKGShprl5KdoaqpCqONj8a/h8PhrZAQnRLjvZN3Uj3VwhLRk/GtOMnv+VyahBi/H5wEN3UqXL6haH/KPpl1Jvw/OSbEv1mDCgru6QNVRZVx+1xpSb3qe3b8C5ycNXKqpsw3rpvtU8s+ZhRL6yeHsTnzhCpTcRMwBrFit2z8oSZ+UCUqpm2m+ozdsbWhXPKML1TJRJkLaH9Y8Dtox6HSc0CVqBLzlxI22o6/+f494OKm/q+CUr5Qxf+V2aduNPr59KUtDXV4c0pBLaAKVEZIWl4x6SGZt9XL131vrkmxDZRNZYacHogLI/78457IKye2grJNNONK2uoeXRrkDZXK5nNDaRaLLuXjgPwqGnn36V4z/ZjTvX9Fjkx+RbJc6Frf1dZJP1C7s0KlNY80xhuoKjzqUbl5agklVdm4DVQHaUY3kbbOy0Ot66pPlpnFUNLSRdsnq2GoSujuUDNxkactgFV7xdG394WSlsO6CmZ18fHj9qDjM/aDiqQPDsoqn3alakYtaLv0hhI+Yhn7ZL27Yuk3I9p4Qk2lD6N2U/KWM1VC6gl1L31sV/whL+Utl5ps7Q0lm+DgOZnNdGgF5o9/vlChcCrIFtXabrnPlw9Wo7tDBcJJM26f7O9WPc14lFPC6UVun6zetbOfpyXMpROxVk7eFH62n5CX7oYum7K27XNX4Vx5z/tBRV29rC3Ndb6yhvKEmnb2DrI0S5DxNOA1uR52tnyj9J4ozlhN6PUWKejsFXLFG7UPPbvo976tw5ftzVOssU81Bfu6FvLFNuQSAMjFEpjLSiAX4EAuVYJc1IW5/A1yoSDkkkrIxaeYy3QhFzRDLv3GXCQPuZ0AcuMF5hYVyM08kNueMDeIQW6lw9x0CLk9E3MjK+SWX8zN0ZDbyDE33EMeTYB5iAPmcReQB4NgHqGCedgM5rE8mAcYYR71hHkoFubxYZgHrWEeSQd6eF+Pxxz+ByezdH35129UAAAAAElFTkSuQmCC";
var PLAY_EN = "data:image/png;base64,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";
var SET_OLD = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgQAAAJtCAMAAAB+J5g2AAABF1BMVEUAAAD/nHL/nHL/nHKKYEhaSDZaSDauclRaSDaEWkhaSDa6eFrGfmCoeEiueE60flTAilqockiWZkKKWja0fk6WZjyockiickiEVDZmQipIMB4qHhgMDAxCQkJ+fn60tLTw8PDq3mzq3lpg0t5OzNhUxmZIxlrSTsbePDY8TtgwPKIkMHIYHjyoeE6EVDCWYDyEWjCKYDacckiohFS6kGbGonjYtIp+VDDq6uqKWjDkxpzq2E5CzNh+TjB4Tirk2Dx4SCp+TipySCpySCQqGAxsQiQSEhhmQiRmPB5gPB4MEhIMDBIeGBI2JBJOMBhIMBhgNh5gNh5IKhhgNh5gNh5aNhhaNhhaNhhaNhg8JBI8JBI8JBI8JBKQ4xDFAAAAXXRSTlMAP3//v/9//z//v/+/f7//////////f////////////////////////////////////////////////////////////////////////////7///38/P/+/f3//vz9ly4KDAAAUsUlEQVR42u3de1vb5hnHcS0dhLDFThYC45DE8zRtIZ2nNU0kkIyAHdvAGtJu6Q7v/3XsgoBjy5b0PLdOj/R8f3/ual0mfbgPQpYch1ifexwCAgICAtKl/OTevZ9wFOyuWF/chMJlcRX4Yhaqga35Yi4cDat7AR2BQkApYCJgKqAb0A9qPMAcAtLBdvDTrvzYXN2qbzBcW+9QD6PS1jIU3F9b2+hS8aIa1FAK1tY6oICVttZfrAfXCDa7VLroCBUf1vtrn7LenUJAKaiyGvzs/oO1WYxuCFzdqi0ba/MxWQFXt+rL+jwCk8eCn4OgIQXmjgUbD2gHNWazCwo21tYYDG0fCzbX1u7TDZpSsGmqgcVSwFmzbjj89AM+YCKweCyYIb1PL6gxRo8F84Xqwf2fUwUsHAsWB9d1TpaFY8GigU1OlY1jwSYGWjrYG2b+WB2486VHY8GakW0KA1aOBesMhdaPBRhgLGA5bP2gb5j147AYWDkWsBwaoGDdIAMsBlYOhyyHjAUsBqYo2MQAY0FrR5/lkLGA5ZCxgOWQsYDl0LixYLPd/zwGrBwLWAwMSYu/ixgwczhkOWQsaHIsYDlkLGA5NFjBRhv/URYDw8aCZs4HyyFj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";
var GLOW = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGUAAACMCAMAAABS6Ze3AAAASFBMVEX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekUuPevpAAAAGHRSTlMICgwOEBIUFhgaHB4gIiQmKCosLjAGBAJwOqEdAAAD70lEQVR42sXb63LqMAwEYAUOhV6hQJL3f9MzrYmty8p2O2N1/xL8zYpQIHGJppRdyn7LP5GDF3lYfvZjtcfa5CBdApIcpm4celN3yCIV46mk7TCGMqKLeMvLQEjWSQos0iMACdaZJhLTssZTXzznsTqBIr5xLGk6vA75iLf+0bN8hvS0gHGsp+UkBSHdhIYwQwLRRfRqpxIPknUeDAEEGSecisMZMggwTrW4DmPIQToJDTkMbcgBInq95y0eBKaWFL8IXJ+n6TwY8pGGYCWfIYNo47kd7DCGGoha72WL4zhMUTgCjBcU12HMpnhIg9BQhaE28tJKmyEPcYzXlKpjGdKILGLX57EOr8MYptgiVUJDto5SGshrPR0MuQg23lJqDmCII0eLWKDEOow5coZMFYi8eWkwWakgTcM6mElKFRFrvqcgx2cOlKs4iAFKtAOZ7/UJVEHIO47LyDLkIHJa737A1CxDZl6sCTI+vuI6qE1SZJUK8iHTYHgZglUY4hAS0owuQ6VKDfnw0mJSGXqy8zIIX/b8FesgppShahWFnHkQ45WhWhWBnG1aTC5DpgpGzjg+I8oIJVepIZfLpcWIMptSqyKMC49wGmWoXoUjFx2f0WW0kqto5IKCGFGmKGZguQpEPj8/XUaUYSMjZ2CqShG2cMaWUSMjOzBQxRjFaZTZlBNSchUfMYwpU96Y5A8sV5HI9Xq1jChjR0b+GSarZCKFMaIMPsvo2BxYQa48kqmOrKKIgVmEMe7IOhVRZVv9xhlTBiunHqVUuaXgMu5JRtVTjCscYUxNyQx1vfibcrsJBimwDLUGZpU7VKojo96XJQ/sfr93j+xXygMpzBBlXJexr8u4c2zs+2X8ez/m79gf/00e+/ky/rNy7Of++O8wMd/Hgr9bjv2eHPOdP/j3y9jfYjG/KwN/I4//vT/+2kXMdZiga0ox18eCrvXFXLcMugYbcz054Np4zHX+oHsWMfdfgu4lxdwXC7rHF3S/cvy915j7yEH3xIPu7wftVQjadzF+D0nMfpigvT1B+5SC9lwF7R8bvxcuZl9f0B7FoP2WQXtHg/bBjt/TG7M/OWqvddC+8aA98OP388f8bwJtzk47CtKWeXSvjR0zSNdhjoW87D0jI5lBzv5nhDYYYutIaN8p7MvTlTE7dZRjMfuwMaZszDO5DoDc7Fzji5jnWdfhzu6nRDZykfmhmDoSqlLywGmyRbLSdoBlD3CMeaZldh0AVTK5xrzQsiyK4U6nJJ5BClmWb8XUUdDUL7A34VyQpCBHQQCzBxA2sgIdAFVCrrEstGrmVxAiCrLSujacFqWOBcb6rSBHQwADR8zQWNf/GKLmG+N4U40AAAAASUVORK5CYII=";
var GLOW_TV = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAACHCAMAAAAfrCTZAAAAS1BMVEX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekX/ekXRbkSrAAAAGXRSTlMEBggKDA4QEgIAFBYYGhweICIkJigqLC4wZUNQ8gAABM5JREFUeNrt3dtS6zAMBVCdtkDD/dry/196hqbElrUlKw+xQ1W9UmDW7I0T2sQhon+n2YyzPc3uPDfT3BZzx6f8cvrG3x81/uDzbxl/Jf3M/jRDs+HeLfNi7Z0+2MzEWyxuCK57fViAXqWYhFfl3nmnQu4rJturau/5qOaKmJqLCXot7r0+dXJ/MTm8Pq0wzxA3BWdeVmfJvfeNRs5r3U9Mwsvj1bQPfDSzGnI3Mfm8hhWrfeJiqW4GFl6V+1CbChmKm0ZMda9fW5hXKSbVa3Mf+XjIHnELcHY8Mry6Fapr4i0Qt4mYNpZXch/t0chY3KPUBL08Xq+2MIOQHeImYNOrcJ/yMckucbOISfUW8WpWqIYhq+KmEXOw6q1qS7Mt1krdIGIyvSX3qT6Y7BA3iphmeBnsOR9IniFuGPEILo9HuVdyn/Fo5Ex8y8U9IiYUMPDWtIXZFHeNmFxeHxeQPeK2EZPpLeLNZS/5IHIesipuHzED214FK9F1cceICQcs62xrC7Os9WoiPoPd3hd7Zom7REyo0MKLuK9pdLIqrkS8NHgKuFyfmRdiJVqKH7i4EvGynSYz4NxraQszFq8jYlIC1ryv9vjEct0SES8K5iuW1/uWZo5Yrlss4sWXLYKFLr0l900OJBdiWWr2V9yk0zkYFRp53/CoYqXUfTpNRcC619Yysy22I1660wQC9nnf0/jFdsQtOk18ieYBCy/SFmYolhHby9bi4GrAzPuOR4o9EcNOL3juQThgw/uuT0VsR9yo0ySWLFBo7P34HY+YRSyWrYbrNMFG84CR94OPJpYR+zvdAGwFnHM/0ORkT8Rqp5cHi0ZPAc/wWmIRsdrp5Y/EpC1ZvNCZdwJ+/k5B5mIWsVi22h+YyGr0FLD0fvLBYhYx7PRN806T0mgtYMhNZE/Erk4vDYaNBgGrXiwWEZud7gEWjZ4CBt6vcRQxi9jsdNNzLQAWjZ4Czr1f+ZRiFrHa6S6nHgaYNToFDLxMzCKGne66ahE+zdIDRtyJrEdcPdlqD4ZnHSLg3HsYpxSLiNVzj/WAYaOngBk3kUXE7k6vBywanQI+HEoxi7ja6XWDZcCHAxbDiP8ueAp4ZB5/JolFxJcBTgEfj0nMIr48cO7NxJcNPh6ZOAb4+/v7r4E3FGyu4Iuf66J1PSxFP/EIdWoZ5p+HMP8ehnkDIMRbPGHexAv3Nu31jfhQH7WE+TAt1Mel4T4Qj3nJQ6iLWsJdthTzwrRQlx6Gurg03OXD8S4QD3cLQLybPMLdxhPzRq1Qt+KFu9ky1u204W6YjndLfLhND+JtaxFu45J4W9OE23wo1vZS4TYQi7dFXLhNAONt8xhvI89wW7XG2ow33HbL8TbUDrdlerxN8eM99iDegy1CPbok3MNp4j1+KN4DpuI9QizeQ+JCPQYw3IMe4z3KE4odZGM07gq8w7hMgloDsgudv7zgyjq3957BZsiMbKL5C3fVeDt4B9rr4kQuzEBdvmC3w/H29g60Z2KdLMzG7Crcjt4fsCnOybu52om7Hu8JvEd/yInMzDs3Nml/uazOnbwjmItrZMgWr9C4nb1ncFFrQJZma7Yql9W5g3eggYnLkHPydr524sJ4e3gHGoYBiROZmStq/tLNBsdL/bjD8B/2mYTmKCXadgAAAABJRU5ErkJggg==";
var POWER = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABABAMAAABYR2ztAAAAD1BMVEUcDAUcDAUcDAUcDAUcDAWc2L8vAAAABXRSTlMAQID/v3CwFmMAAAFcSURBVHjazVVbtoIwDGyBBRRxAXjqApSwABT3vyZPax95gZdzf+yPtp2TmWSSYszB1ff79w3AuAvwANPevQUAcDTmMYlNiDAei/ALgFKBhWbROQYYgALgLgpww4CWl8NLwCQ8wADuyRAObhXQhl+sYtUAM/MokGaAB+paZAicGRA1IY41b4vIgXDYHKAC6lEsa1KAKxlVLAnQlg3yIuVlCtpRgC1Rk8aJ96RHKmtKCDCk6udoCwd0NQ10uvNXYO23YIi4Y3Jclb78ratRBDz+KgV+QBjA8SeIV8epb8m49ShsZsylO24WnwRhN521YrdXVJKGaRURpOU6kBykaWmPa0eryIMOTh09GuAuh5cowNWNHPDI2zOw8U8ccPnsTgBc1IcT4Nkb01/Txom06ZqkuXSNinl4cXvtSu9np3bQJkFNPq2HNh/nL/fGNEnHvP1tPV1fr+fl4Jfy34A3oh1/HKqLWz0AAAAASUVORK5CYII=";

// src/paywall.js
var KOFI = "https://ko-fi.com/xuperplugins";
var CAFECITO = "https://cafecito.app/xuperpluginx";
var isWelcomed = () => {
  try {
    return !!kino.storage.get("welcomed");
  } catch {
    return false;
  }
};
var markWelcomed = () => {
  try {
    kino.storage.set("welcomed", JSON.stringify({ at: Date.now() }));
  } catch {
  }
};
var T = {
  es: {
    title: "Esta se\xF1al es de todos",
    body: "Novelas, partidos y cine en espa\xF1ol. Si TeleLatino te sirve, ay\xFAdanos a mantenerla al aire. Es voluntario, desde 1 d\xF3lar.",
    enter: "Encender la tele",
    busy: "Cargando\u2026",
    enterHint: "Puedes entrar ahora, apoyes o no.",
    scan: "Para apoyar, escanea con tu celular:",
    onAir: "SE\xD1AL AL AIRE"
  },
  en: {
    title: "This signal belongs to everyone",
    body: "Telenovelas, matches and movies in Spanish. If you like TeleLatino, help us keep it on the air. It is voluntary, from 1 dollar.",
    enter: "Turn on the TV",
    busy: "Loading\u2026",
    enterHint: "You can come in now, whether you support or not.",
    scan: "To support, scan with your phone:",
    onAir: "ON AIR"
  }
};
var FILL = { top: 0, left: 0, right: 0, bottom: 0 };
var PHONE = { fill: true, alignSelf: "center", maxWidth: { medium: 480, expanded: 480 } };
var SPACING = [0, 4, 8, 12, 16, 24, 32, 48];
var sp = (n) => SPACING.find((v) => v >= n) || 48;
var pct = (v, total) => `${Math.round(v / total * 1e6) / 1e4}%`;
var img = (key, url, aspect, extra) => ({ type: "Image", key, url, fit: "cover", aspect, alt: "", altEn: "", ...extra });
var text2 = (key, id, style, extra) => ({ type: "Text", key, style, ...extra, text: T.es[id], textEn: T.en[id] });
var same = (key, s, style, extra) => ({ type: "Text", key, style, text: s, textEn: s, ...extra });
var enterButton = (busy, extra) => ({
  type: "Row",
  key: "pwEnter",
  background: "primary",
  radius: "full",
  gap: 8,
  justify: "center",
  crossAxisAlignment: "center",
  autofocus: true,
  onTap: "pwEnter",
  ...extra,
  children: [
    img("pwPower", POWER, "1:1", { w: 16, h: 16 }),
    text2("pwEnterT", busy ? "busy" : "enter", "h5", { bold: true, maxLines: 1 })
  ]
});
var onScreen = (x2, y, w, W2, H2) => [
  { type: "Row", key: "pwBrand", justify: "center", positioned: { left: pct(x2, W2), top: pct(y, H2), width: pct(w, W2) }, children: [
    same("pwTele", "Tele", "h4", { bold: true }),
    same("pwLatino", "Latino", "h4", { bold: true, color: "primary" })
  ] },
  text2("pwOnAir", "onAir", "caption", { textAlign: "center", maxLines: 1, positioned: { left: pct(x2, W2), top: pct(y + 24, H2), width: pct(w, W2) } })
];
var coffee = (key, name) => ({
  type: "Row",
  key,
  weight: 1,
  radius: "full",
  background: "surfaceVariant",
  justify: "center",
  padding: { y: 16 },
  onTap: key,
  children: [same(key + "T", "\u2615 " + name, "label", { bold: true, maxLines: 1 })]
});
function phone(ctx, insets) {
  const low = ctx.size && ctx.size.heightClass === "compact";
  const column = (key, top, bottom, children) => ({
    type: "Column",
    key,
    gap: 8,
    ...PHONE,
    crossAxisAlignment: "stretch",
    padding: { start: 24, end: 24, top, bottom },
    children
  });
  return [
    img("pwGlow", GLOW, "404:560", { positioned: { top: 0, left: 0, right: 0 } }),
    { type: "Column", key: "pwPage", positioned: FILL, crossAxisAlignment: "stretch", children: [
      { type: "SingleChildScrollView", key: "paywall", flex: 1, gap: 0, children: [{ type: "Column", key: "pwCol", fill: true, crossAxisAlignment: "center", children: [
        { type: "Spacer", key: "pwTop", h: 16 },
        // acostado no cabe el televisor sobre los botones: solo las palabras
        ...low ? [] : [{ type: "Column", key: "pwScene", ...PHONE, crossAxisAlignment: "center", children: [{ type: "Stack", key: "pwSetBox", children: [
          img("pwSetSize", CLEAR, "404:470"),
          img("pwSet", SET_OLD, "344:414", { positioned: { left: pct(30, 404), top: pct(44, 470), width: pct(344, 404), height: pct(414, 470) } }),
          ...onScreen(58, 334, 232, 404, 470)
        ] }] }],
        column("pwWords", 0, 16, [
          text2("pwTitle", "title", "h2", { bold: true, textAlign: "center" }),
          text2("pwBody", "body", "p", { textAlign: "center" })
        ])
      ] }] },
      { type: "Column", key: "pwFoot", crossAxisAlignment: "center", children: [column("pwButtons", 8, sp((Number(insets.bottom) || 0) + 16), [
        { type: "Row", key: "pwCoffee", gap: 12, children: [coffee("pwKofi", "Ko-fi"), coffee("pwCafecito", "Cafecito")] },
        enterButton(ctx.busy, { padding: { y: 16 } }),
        text2("pwEnterHint", "enterHint", "caption", { color: "muted", textAlign: "center" })
      ])] }
    ] }
  ];
}
var qr = (key, value, name, x2) => [
  { type: "QrImage", key, value, labelText: name, positioned: { left: pct(x2, 960), top: pct(317, 540), width: 184, height: 184 } },
  {
    type: "Column",
    key: key + "Name",
    crossAxisAlignment: "center",
    positioned: { left: pct(x2, 960), top: pct(505, 540), width: 184 },
    children: [same(key + "T", name, "label", { bold: true })]
  }
];
function tv(ctx) {
  const column = (key, positioned, children, extra) => ({ type: "Column", key, positioned, crossAxisAlignment: "stretch", ...extra, children });
  const right = (y) => ({ left: pct(500, 960), width: pct(412, 960), top: pct(y, 540) });
  return [
    { type: "SingleChildScrollView", key: "paywall", gap: 0, positioned: FILL, children: [{ type: "Stack", key: "pwTv", children: [
      img("pwTvBox", CLEAR, "960:540"),
      img("pwGlow", GLOW_TV, "960:540", { positioned: FILL }),
      img("pwSet", SET_OLD, "344:414", { positioned: { left: pct(63, 960), top: pct(26, 540), width: pct(374, 960), height: pct(450, 540) } }),
      ...onScreen(93, 341, 252, 960, 540),
      // apoyada en su pie: más renglones crecen hacia arriba, nunca sobre el botón
      column("pwWords", { left: pct(500, 960), width: pct(412, 960), bottom: pct(540 - 188, 540) }, [
        text2("pwTitle", "title", "h2", { bold: true }),
        text2("pwBody", "body", "p")
      ], { gap: 4 }),
      enterButton(ctx.busy, { positioned: { ...right(196), height: pct(58, 540) } }),
      column("pwHint", right(262), [text2("pwEnterHint", "enterHint", "caption", { color: "muted", textAlign: "center" })]),
      column("pwScanBox", right(290), [text2("pwScan", "scan", "label", { bold: true })]),
      ...qr("pwQr", KOFI, "Ko-fi", 500),
      ...qr("pwQr2", CAFECITO, "Cafecito", 714)
    ] }] }
  ];
}
function paywallView(ctx = {}) {
  const onTv = ctx.device === "tv";
  const immersive = Array.isArray(ctx.caps) && ctx.caps.includes("immersive");
  const bar3 = !onTv && !immersive;
  return {
    type: "Scaffold",
    ...immersive ? { immersive: true } : {},
    // TV: sin barra propia (Kino muestra la suya, con cerrar). Kino < 1.1.2 suelta el foco cuando el botón pasa a ocupado y cae en
    // la primera parada: con la X del plugin ahí, un segundo OK cerraba.
    ...bar3 ? { appBar: {
      type: "AppBar",
      title: "TeleLatino",
      titleEn: "TeleLatino",
      mergeWithKinoBar: true,
      dense: true,
      leading: { type: "IconButton", icon: "close", labelText: "Cerrar", labelTextEn: "Close", onPressed: { close: true } }
    } } : {},
    body: { type: "Stack", key: "pwRoot", ...bar3 ? { flex: 1 } : {}, children: onTv ? tv(ctx) : phone(ctx, ctx.insets || {}) }
  };
}

// src/tv/art.js
var SCRIM_DOWN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABAAAAABACAMAAACz1PXOAAAAilBMVEUNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhPH7034AAAALnRSTlMABgwRFx0jKC40OkBFS1FXXWJobnR5f4WLkZacoqits7m/xcrQ1tzi5+3z+f7/wVStEAAAAN5JREFUeNrt1As2QgEABcDbo4SE/EL+Esr+t9c2nHNnFjEJ0GsE1MoA1MoBUCuHQK2MgVqZALVyBNTKFKiVY6BWToBaOQVqZQbUyhlQK3OgVs6BWrkAauUSqJUFUCtXQK1cA7VyA9TKLVArd0CtLIFauQdq5QGolUegVlZArTwBtfIM1MoLUCuvQK28AbXyDtTKB1Arn0CtrIFa+QJqZQPUyjdQKz9ArfwCtbIFamUH1MofUGsIUEsAIABAAIAAAAEAAgAEAAgAEAAgAEAAgAAAAQACAAQACAAQAPCP7AGUwi0VwR7qHwAAAABJRU5ErkJggg==";
var SCRIM_TOP = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABAAAAABACAMAAACz1PXOAAAAwFBMVEUNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMEApogAAAAQHRSTlMABQsQFhsgJisxNjtBRkxRVlxhZ2xxd3yCh4ySl5qcnqGjpaepq62vsbO1t7m7vb/BxMbIyszO0NLU1tja3N7g3FmP2QAAAOpJREFUeNrtwYNhAAAAA7DOtm3b3v7/aoc0Sf6AWvkFauUHqJVvoFa+gFr5BGrlA6iVd6BW3oBaeQVq5QWolWegVp6AWnkEauUBqJV7oFbugFq5BWrlBqiVa6BWroBauQRq5QKolXOgVs6AWjkFauUEqJVjoFaOgFo5BGrlAKiVfaBW9oBa2QVqZQeolW2gVraAWtkEamUDqJV1oFbWgFpZBWplBaiVZaBWloBaWQRqZQGolXmgVuaAWpkFamUGqJVpoFamgFqZBGplAqiVcaBWxoBaGQVqZQSolWGgVoaAWhkEamUAqBWg1z/c3oHSGYPitgAAAABJRU5ErkJggg==";
var SCRIM_RIGHT = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAEACAMAAAA0mIA0AAAAilBMVEUNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhMNDhPH7034AAAALnRSTlMAAQwXISw3QkxXYm13go2Yoq24w83Y2tzd3+Hi5OXn6ers7e/x8vT19/n6/P3/IHZCjAAAAIZJREFUeNrtzFkCgVAAAMCnSLZQ2Sn77v7XcwCfPps5wITP+/V83G/Xy/l0POzrarfdrFfLxXxWFvl0Ms5Gw0G/l3aTTjuOWuFXFP4kEAgEAoFAIBAIBAKBQCAQCAQCgUAgEAgEAoFAIBAIBAKBQCAQCAQCgUAgEAgEAoFAIBAIBAKBoOnBF57SBgp9IujEAAAAAElFTkSuQmCC";
var NUMBERS = [
  ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHoAAADGBAMAAADvf4nZAAAAG1BMVEUAAACgcFqgcFqgcFqgcFp7WEhXPzcyJyUNDhOqLEC6AAAACXRSTlMAQIC///////8trPVxAAACc0lEQVR42u3aa1LCMBAH8D48AIM9AKMcwAcHEFnAA1ThADh6AHwcQCXHdpoWaNMm2X+q44yz+cxvNs1uOg3ZKOozkug3x3BCNLsaBNl4THrMRiG6wkQ06oNpBk8+odq4RfWkUPP7xzxk7qeFeVBKqdccDh4XeKX0+MrR4BkRLVQ1vohoii7Z+16rDRGB2VoesA4+gkLPj6F18CmUrXUNq09g1dMidB2rHf/B4yL0c0OrnGgQkK1qbLnLpgvFCK0+iC5CsnVYtpuAQjlmfMoNvVKBup0tRLcKBdGnHdli685ssXVmCc3S3dni6s5C4erWtoa0JVs8bSkUnu7a1nxtzRZHWwuFpe3ZYmh7oXB097Zm6sSRLb8e2wvFrxNXtrw6c2XLqyee0E4d+0I7depecI/OXGXm1WPfxJ3aWaQ+HXsf26MX4TrxLppLp0R3AbrfyeIv9Y+sWpfe9cr3CqpU8wtrydcTc5fs8iW0x9bGhyWgT4wH3xGiE2OLbiAdtQ8SiB43Pjk2oE7rv38hUOtPltVx3qDODme/V8J1XB5aH6pDK6j1kx8PzKhuHNaHsC7nXv7PkMC6/idFgK79QRKkHS+b//VGFi1atGjRokWLFi1atGjRokWLFi1atGjRokX/J20b7QvST+C+pH0Zz+1A06N1vbrldr9F5VVds41ggzQstq5Xid31V16vLo1rohmQSmPZtlCPaWw0y+TIoukHXzTyRUhrbtoInkOPXU79cLe7JaRWqqnvub7ZxXqKdXfU/Empt0cCG2uj5v0oHLrqCtuPS3zz92iF3jc0axzUQz4sL3evQt8xw/Prs8GvvL56vhW/AZveFvYaNvu/AAAAAElFTkSuQmCC", "122:198"],
  ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHoAAADGBAMAAADvf4nZAAAAG1BMVEUAAACgcFqgcFqgcFqgcFp7WEhXPzcyJyUNDhOqLEC6AAAACXRSTlMAQIC///////8trPVxAAAEc0lEQVR42u1aa3LiMAwmYQ+QQg6QbnMASnOALjHQA4S2B0gLB6AdDkAex97Jw8QPyZFDO9PZjf4m31j6JEuWrcnkGnEn3yPO7wfGGIuXt541dlZDW1na4Z2QyWKDn0VMlfiWCr5jkNzTwJ3Wu91ul9jB+crP+7KW4vONDm/Bz6eykyIlwuf1b+t9KctnY0DQE3r1T5tTqUpRw2Oz42pXbUpAGvjKBPZRMDf+vkdvBMxX94x6r0tUcqPu0+rrAUeXmYF3p1r6pTRJii8+NxktmB6gS5/M6Fr3GPPWtuyTSvcFQvipF53Dlk9JSzeLB9CuXp8I6GrxP1CYvZQlcXGIsxMJnQO8RTSrK0k03qY9Mar63NM4I4LLQlOdMfZKRZdHRXWXzBnnzZMZ35R0UVSPbBRXVXesFG9Yl/y1tgDXrAeiv7Y26CpaH0WzD1boTDC8MtsKXPksFsyGy8f7ju32mM+4x38x9gQt0FQ+cNenncdD0Ns5r/prgJNzlyIiyNt5d+YAVu9oc0Bvp8KRZQN63EBa1pyU2lPbAUoRHk5awk9ZM3jxlEebD5CWdQcFF1z8yEkPgY9ivQLrW8ZjNdQpl5N2yMA/VtxhgF5C9nCBvFXwWAXQiVwvQkB17jIdnSu1asrABTwYfVbzPcB6iqKlzd+q/qRTE8CcJ2qRBcLx3Dpc83ehVUlX3wocrcVarh8PdI/zcJmqOfGs13c9HvP2J02tVC/Q+l7gaLUWFMBpVN+HhRCqT7JFMXAmwtC+rHoKH2u2CFreBdC5pPplg6Ar1bvMl0CHcMeA9oX9n0LnMQBdilm1bWWa9iGwQjf9CHt+f8NaFxAdC3WwE88S3TQVhobR0Su8GBXzC3iFdEuYvyX4Emt4jOimZceadD3Oc9Wxzo1naBJfe9Dmjv4wHB2huYVyB6LnNQu0IacSxMfzOc3sV6z8UxTXSnBiasVVf6E1tP8WzVS/KZzhZ4degTrUjBpqYK92pgYL2KulxGBxwV6N6jCwvy2oDgO7eirlcH97JlIO97dHGmkwZ/q5yIIzMmnwTUhGIw25E0hpkYbcCTCS2QhnOc1s5B7lSDMbuT1KSN5GOMsZaYsgnKWkrIRwVjBSkCOcZSR/OThnq6s4W4yc/T+ceSNn/x5nm5/F2fnHcxaNnI2cjZyNnOmcwW9KI2cjZyNnBs4AUQeMDJyBckvljPUOGBk4wyQgcYZJ3MvZOyw7WXeX2T1/y0M2vu07cA1fmDnreQCP7WcduHxcaA/tRgYuiz8OGRmQLy5cy5EB+dJkOkDx7p7Kh9/OCYMDC+QhlyDtpWY0xOzL3X1kO3AgvVlYzll8Dbp9qxnmsAZ97YzotZpfw9pAj7X+DodFS3v97g/ZoPUWfWwer7bDdkkAv20Tk4s3YKBIeSyOhqh+eSz2iVNzcGF37fN5Xdi9blrQLr18CC+fU2R4B5VPsQY377h7qu3Fm/zoOmf2EigDtVay0oZ5LUQe73WvAU8mro3yK/3wObt7oMny5ovm46/LqX8B2uy51b0NBmsAAAAASUVORK5CYII=", "122:198"],
  ["data:image/png;base64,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", "122:198"],
  ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHoAAADGBAMAAADvf4nZAAAAG1BMVEUAAACgcFqgcFqgcFqgcFp7WEhXPzcyJyUNDhOqLEC6AAAACXRSTlMAQIC///////8trPVxAAAD50lEQVR42u2aW1bbQAyGkzgLSNssIBQvgIsXQIgCLMBcFhAoCzA0CyjOLLvHNo4vkUa/xvSlJ/PUh35n5h/9UoRHo9GQNRn98zU+TYhWJ4HnS6hc17MBMNHKjo/3MNG1mZ5Ta51Zz11S64fnNOTscQH9cs65t+JfS5vqAnl1rsZXZtWP7nNlVuUJ0U0Nu11qu/ZJc+56cwM9JVo3sNsR0cJ047ct2m2IrnC6e3DnPizCC9lt2OWWmE3bN14uy7XFRE9dekM0Mxht26Uz/NKjbryM9LwXL+fcH9yryYFsA83INtCMbAPNyDbQSc+mJvrApib60KYWOia6C6eJkQ3TEyZeOD3nZMM0Y1Oc5myK0xErG6U5m+I0LxukBdkgHbHxQmnWpjDN2hSl2eyE6akgG6Ml2RgtyYZoPjtRWrApSAs2xWjJphgdibIRWpaN0LJsgPbIBmgpOzFatClEizZFaDE7IXrqka3TsRwvnR77ZKu0x6YA7bEpQCc+2Rrts6lO+2VrtF+2Rie+eGm016Yq7bWpSvuyU6fJL9tPa7L9tCbbT3uzU6MVmyq0YlOFVmyq0Ikm20frsn20LttH67J9tJKdfpq16StKszaFaS47c5jmsjNDabbF26A09wfYjlCas+kHSrM2zVCatWmK0pxNd4TSvGyQZmVvUJpt8VKUZm1KKE385xGMZrNzg9JsdhJKS7Ixms1OlJ7wNgVpwaYgLdgUo4XsBGkhOymBaEn2HKIF2St274tvWHbyuvuPNpFkU4HuPnyINpXoDi5lp0y3vsGL2emhm2/RaovXC+VzZ3O1xeuv99bmY9Jbht56azYHeh32VmZor+O4eJ6BLR6/+RJs8Zj18flwMgmQXWXgrIr2rZ0ujr6oLu0pgM6q96Y4RHYpfFldeQBcxGxZJtg6hN5VbgukXRUyW4J16aHv30NPPuTWAiPW0NvweMfmylKXx6vK53dhWXKmfMnzrLTKsUlQdcjrh9GgypTVRTUOOHpRWq7qimy+9bf9z0FRFtdb89ar1tu+6ezFC/6+ASlHGm62Nrh5TC5nGuj+hVu9G8lfXu7L/33eHWoQlvD73X5D/2GmOw/Rp0b6vFthTk30wZjN90uYvgDf7qdKpzmsph7pI32kj/SR/j9o9bfkKXgSi6ENU2BFO3UXPL9WdDS3Bw0mTI/7rf/ONLDY72Fz07Bk/6NCZpoS7f9ln5rGPKPu0XMyXFrVyT124mUaUI3bm+fW4dio1QGX/enCZPVinvihgjf2meJyoPjmt3PvKZm37gwzB4wzR216YU7yuIHPA2pEPATeN9CBA+ij8c/Ly5PZV9e9YTX1L3BFm7pGbht/AAAAAElFTkSuQmCC", "122:198"],
  ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHoAAADGBAMAAADvf4nZAAAAG1BMVEUAAACgcFqgcFqgcFqgcFp7WEhXPzcyJyUNDhOqLEC6AAAACXRSTlMAQIC///////8trPVxAAAFHElEQVR42uVa7XniMAwmpQPAlQEozQBcywCFCNoB0pYBAscAlGaAkmTsezBfiSTbkuHufpz/wvtIcmzp1Su3Wpesm/8UjVfUdS8n9gE8K7m3hzEC/5p0LJYlYIAJj5aBAcYcuAfS1Wf8Nj+8Ld0rtfhuTP+qfOuTNW5Mr6pKBCfG2wDwUUlWBgD4q8UAUxG4KgBgSB2fy9A748j1GwAQgo3xJvoW4EWKrlK867HcceP6EJ/SXIze4tMq3vFD4BO05TM5ugRI0JbLN62qLkOnzU/WBnj9a+jsyrbn4ejbv4lGX0yHxmdNh8bnvCfLaYe1BngOR+P7rUIXOC2q0Guc12JFcigBha1CZ8CktVz+uXBClqM3QItBTLL5F7s2C0M/aOFnorOt4SXoScuLTu20qUPRUymagpliYEM/MoSLRQ/oumfJGodOxPSUokGOZsqYCH0Nhs3anoSjSwWallAZ+t/3JdTzwkLDLejXcHQ7EH2NuKntLc7ZbvQ8HH0biL5G3KztYTj6W4GmBViGvkbcrO1+OHoN0O8OHp4sOdhTgNe1AvB0fwna3rHL0AD3KnQmFQxY6kDLd2L9Bmzxf1t+VdXXZvFmL7029KLWx5cLN5yim9tQpG61w9cJLhxwQR9ZGPjPQPQB3g9E79WOSSh6Dx9KyreVHSfB6DLlNk7cfZud64SizdUbewuwq6vAxhW9O2NcgTYb1wlFm7ZkGIze0d9J4J4fjHfC1Ra4SOlZ4+OqUpkKfFFjbQONm/dXletYMFEEXiLXI1C5niHXRyqVaosOzE7IzVWud5CkOVPteh+r3yrl4RkLwbPgwI1xLPeUm10ZtQROVOgpk7+nv6R6bEPELo8E4F0QuNn2+lc7s4cPQeDmm8+abh/WnLtniUO9L+qUZcqmCJTW787w4jCY6Q5GvO8ZLcbmn+/5kaiYihXFwJ3iNa2mbVYYibnIv5nOI+ZUlYiLfMv0a7VJUY1e9Zg7UHA04jSlqjPDiLn9Jass7DcJsdIe4zr9ZGZ1B0+DLh1o5PSkd4S9w4jueiZvPXo08LW85WIytqJhi+gkR9Pm0kKnQdNCp5EWemTTNejbS2UNKgZpJBVOSrruDPqPiGAC8e/Hk7Xf9aKPeYVtOH3oc1LiWj6Gizbijp0Dbo/4d+dSuDkhqkRZdze/frP47pbQesd6sy8jY9UtiWqz70+u6aI3tHa/G+PrjNf27dmhMb4uCfu3ZKYhO75ek8alTQ/LOSuilFkS15mMfEbjHzOGjs1pPu+fflzhxsVXibJTdPhH7DpXBU9jyYj8iFwHVwWmV2DbYP93zurPXoHzefMwD2YInNUOu431DK3DUMPXHs8Xn2NcffsoNfOwvTN14NBypsmOcessd+V6N8CPzqUMu802Yyd2/+Fm9zeWhkbWWUTWLtTV1XRq51jeCJLGItbN7U3Y4/oNnKnQjYaqrXhYQx/XaB71MP1UrHskkjWZns71y5SDb8zs44uUJo3oQd9SKZ9SJbTEzuR7NmbawJX0Y3OyptB4ytGiWGh8y7IiqeKS8uNlmfFPy4tDkXFOjXVUHCbRTmz835ehCqvpvfGZb8v40cHR+ItHEkxcPZtr3z9tY4c6R8+1U4eG79PcDnZ37IamT1e6aQtuET74JzXeHurQnrw3vd+kIvAhdIDpMhdPuBpd2YlvLPOq/NosFyAHW98VJ0KBhH1ZLAW3Wi36JPpR0/P+GHmf47jxD6Ng7ElxGnS7Qdg//0rkN3gCwtjrUSyOAAAAAElFTkSuQmCC", "122:198"],
  ["data:image/png;base64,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", "122:198"],
  ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHoAAADGBAMAAADvf4nZAAAAG1BMVEUAAACgcFqgcFqgcFqgcFp7WEhXPzcyJyUNDhOqLEC6AAAACXRSTlMAQIC///////8trPVxAAACLElEQVR42u2aXVLCMBRGg7AAZFgAYBeAyAKEfhUXwCgLQGEBjHYBYLNsJ00rqfQn93bUB+/33DNJTm6SPlyl2uTqn9JOrn1Twg7m8E04/sZ2AlAyK9I0GLh14SGomTriQU+/OO/o1TMva/P5ojD0s/ZOsnUHD2iw1np7HrwD4IEE62QNhJbuAtjTaH0CMMonThxaa73Op84YWusjsMyMR2RYJwCyZdMnnk59ZKt0w6APtloDzrJT6/dKqTkQM+gPK30OMGCjbZluWPT7tLa1ytuwMx39Cd3eGnPHsv3m19qidZ33gBWD3tozxjvf5oT2s0txz1Ee5vfaiqM8vZnMwuln9JTfildglPrh6yE0b8mGpzx7DrBjKVe2WIGn3XtNqpTng9fmoUq514/Hqkp5+ow2/TBtKpX74PtK5Ra/qaXjauUZP5hU5PIYucqbfmUblNen26C8PsMm5bUJGpXXZe6hvDIdUS7KRbkoF+WiXJSLclEuykW5KBflolyUi3JRLspFuSgX5aJclItyUS7KRbkoP6fXSvmwlfIS2l+52e6YrbyEJigvoQnKS2iC8hJrBOUlR4yg3FTLI1v5ZaVSlF+26RwJytMWwPibtKk/HRS1JSAoT6VHxVrxl2bbdPYlTY3+F1tUaKicUuih0zBqVg0K7Darmk5Q2sSzPpunWCdv62IHrf/gXyEOXWwQDvtU2u0RGpFhp8lnrBjJmnzCkeLlenI3G6sfTrvu9U+nZ59JxlcgsQAAAABJRU5ErkJggg==", "122:198"],
  ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHoAAADGBAMAAADvf4nZAAAAG1BMVEUAAACgcFqgcFqgcFqgcFp7WEhXPzcyJyUNDhOqLEC6AAAACXRSTlMAQIC///////8trPVxAAAFSUlEQVR42uVa63niOhDlVQCwFACJCyCBAi5Yhi3ASSgACAVwEwoAW2Xfzw/A9pyRRmizf65+hhzmKc2ZYVotn9P5n6LNZzAYPIp8mqnszJ76ztj2XN3PqyN+qGonnLgIDlTzvD6m9fUs+67gt/1+/3aDy9Cl2u8nXZzvXfGHFzk4Ouj7+Yql8F+FYF07aSF+bM3c/N8+dfP8mwfO5rncYx9aY/jCDO5yYK23dt0z0SsI1mlsC1vmsuikGbhFeJ4nB82di1n4SCm11vzJTJ+yojPVTgZ0kkXN5HCT6EL4mHd4dDKiEz7mWZpttLYK73M+iyzgXPiUU3xtQ2fCl5ziByv6wqgeCBQvEu4fHOyNHZ2pHuJgnwToBKo+Yi9X48TI63OZ4lofQcK0hYrnqocgXpEInHu9T81ey9CZ16c02hshGhguNjtPt/BRs5HhPbnZecTHTadtxOhj020BvF9fcb0a3g1fNDPthIsP+NakeceR0y5l2T8At4WNPF0h5+SHfqKUagRsjfWGwuN6yLpK/UaiwxkUvq2HDAQsKYpWXtpO5pCBgB3LjEKv/Ln+tgX0++NrUAOqelIP+FwpNpm7NJoEHdFgL9nrl9bThX79+f719Opb0ZWg9Gg468lGHVNJiC5NpRoaJGolGTvoUxs6rHwaUc1MaV7zC4/+Ax2VRTbNpe1fk23xGvS5Hzo0fBpb4h3LswXnuTRTAbry+Izc71jlhs7Js9VA03y484u29XWg6OySTYbPs9fJyPoygVdxW+lg1+YyOKIv8rmCPphf5B59s9M7OLIUcBDSiuroo379mqwQIS3OSZvSHD4+Wu/2nyedfu0+QAUOm4RLTFua4WaYh4GpLgSshznnZnswAuVfTlS7Um4PiEdxFRzMVrQ1kBp+oS1ZIDf8SHsqB8Nj2ge7dRakIiip4RfUiQZShr5FrWRPqHoK2/+OUPUL10mK0VPkNXEfukQtsNjnRPVAnC0pnXtIe/cyU8PHevfrHRs3r5jT/V48Euw78X8k0XC6BS5taJ7qi0cuGLpmHSfFmz10z03xxvMSuPTP5GlzNLtuuKvZ9bet55JoxPDApYgRw3Ed2b1/ZvcGlv+K4biG5e13VMz9N5pv/xFpqVIm6NOb2xBhqpE9NBO/0SbQKVYIE0ObjlenA6LYEA0sv7EPQFIzq8P28HmmZk+TAbL8RlUBQb7U7v8vkMnXiQ1ievWJbRtMea8hAwFLG9UGTZjLkIGAJXSYg6YafRywIxhibXDIADcndA7MLM/F/4BwkzrXhU0TRqekUIGLdCnShSZLQkeelEOz6AvlNZRDJze0beqIuslSQTgXGFNq8VuO7kunA3NzZ29Bq59Hs7MF21zAhPadt/hq7uO1uSfaL1t8MtXvlnjfUI/Xwe9l8nsV/V5kv2rgV4n8qqBfBfar/izzqAabZx4c61lWli941sMyrpf7tgrPuHi2F04GT3ML2/NjmgaWy3G96kXCDHtrYKnV1gKz+/T6+9i7md1znUVB0T8tnQXb1aTf+2/7xMaro/Ls5vw6Sb8u1q+D9uze/SYHflMLv4mJ57TGb1LkN6XynJD5Tec8J4MdmfD8xenjjbuNKFMWzCZVJHE4XmiSCD+yy1QdJdrEYnapcuErq8teTBtoH+Z7zW+g5TE3wPP3fWrZ0DyYwEvbwiHjucS+Lhmw8ESyqhkwm5Y70ZZpuZy6qotPYuGKaqesuxXx5YaofcmzAldv5a9r1+3YULRbO1TwhGNZf9fx2epttVrPBOyykNwUv3Rdph7ObtjZ5JH+dpD/itxv/dTx67//A4PQhxCh1koOAAAAAElFTkSuQmCC", "122:198"],
  ["data:image/png;base64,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", "122:198"],
  ["data:image/png;base64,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", "240:198"]
];

// src/tv/brand.js
var scrimDown = () => SCRIM_DOWN;
var scrimTop = () => SCRIM_TOP;
var scrimRight = () => SCRIM_RIGHT;
var numberArt = (n) => {
  const a = NUMBERS[Math.trunc(Number(n)) - 1];
  return a ? { url: a[0], aspect: a[1] } : null;
};

// src/tv/shell.js
var PILL_TOP = 8;
var TV_RIGHT = 96;
var SIZES = [16, 24, 32, 40, 48, 64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640];
var SPACES = [0, 4, 8, 12, 16, 24, 32, 48];
var snap = (n) => SIZES.find((x2) => x2 >= n) || SIZES[SIZES.length - 1];
var sp2 = (n) => {
  const v = SPACES.find((x2) => x2 >= n);
  return v === void 0 ? SPACES[SPACES.length - 1] : v;
};
var dp = (v) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 400) : 0;
};
function caps(ctx) {
  const c = ctx && typeof ctx === "object" ? ctx : {};
  const list = Array.isArray(c.caps) ? c.caps : [];
  const i2 = c.insets && typeof c.insets === "object" ? c.insets : {};
  return {
    immersive: list.includes("immersive"),
    focusDetails: list.includes("focusDetails"),
    searchHere: list.includes("searchHere"),
    focusLogo: list.includes("focusLogo"),
    insets: { top: dp(i2.top), bottom: dp(i2.bottom), left: dp(i2.left), right: dp(i2.right) }
  };
}
var SECTIONS2 = [
  { id: "home", label: "Inicio", labelEn: "Home" },
  { id: "peliculas", label: "Pel\xEDculas", labelEn: "Movies", column: 3723 },
  { id: "series", label: "Series", labelEn: "Series", column: 3724 },
  { id: "anime", label: "Anime", labelEn: "Anime", column: 71841 },
  { id: "infantil", label: "Infantil", labelEn: "Kids", column: 3725 },
  { id: "explore", label: "Explorar", labelEn: "Explore" }
];
var NAV_RE = /^nav\.(home|envivo|peliculas|series|anime|infantil|explore|menu)$/;
var navSection = (name) => {
  const m = typeof name === "string" ? NAV_RE.exec(name) : null;
  return m ? m[1] : null;
};
var twin = (es, en, k = "labelText") => ({ [k]: es, [k + "En"]: en });
function tvNav(section2, searchHere) {
  const tabs = [...SECTIONS2.map((s) => ({ value: s.id, ...twin(s.label, s.labelEn, "label") })), { value: "menu", label: "M\xE1s", labelEn: "More" }];
  const value = tabs.some((t4) => t4.value === section2) ? { value: section2 } : {};
  return { type: "Row", key: "tvNav", gap: 8, crossAxisAlignment: "center", children: [
    { type: "Image", key: "tvWordmark", url: LOGO, aspect: "1:1", fit: "contain", h: 32, w: 32, alt: "TeleLatino TV", altEn: "TeleLatino TV" },
    { type: "tabs", key: "tvTabs", flex: 1, divider: false, onChange: "nav", tabs, ...value },
    {
      type: "IconButton",
      key: "nav-search",
      icon: "search",
      ...twin("Buscar", "Search"),
      ...twin("Buscar", "Search", "tooltip"),
      onPressed: { go: searchHere ? { search: { q: "" } } : { searchScreen: true } }
    }
  ] };
}
function rowWrap(n) {
  if (!n || typeof n !== "object" || Array.isArray(n)) return n;
  let out = Array.isArray(n.children) ? { ...n, children: n.children.map(rowWrap) } : n;
  if (out.type === "SingleChildScrollView" && out.direction === "horizontal" && out.children.length > 1) {
    const { gap, children, ...rest } = out;
    out = { ...rest, children: [{ type: "Row", key: out.key + "-in", ...gap != null ? { gap } : {}, children }] };
  }
  return out;
}
function tvShell(ctx, { section: section2 = "home", body, root = {}, inset = true, back = [] } = {}) {
  const c = caps(ctx);
  const nodes = (Array.isArray(body) ? body : [body]).map(rowWrap);
  const { insets } = c;
  const nav = tvNav(section2, c.searchHere);
  if (c.immersive || !inset) {
    const content = inset ? [{ type: "Column", key: "cineBody", positioned: { top: 0, left: 0, right: 0, bottom: 0 }, children: [
      { type: "Spacer", key: "cineTop", h: snap(PILL_TOP + 56) },
      { type: "Column", key: "cineContent", flex: 1, padding: { start: sp2(insets.left), end: sp2(insets.right), bottom: sp2(insets.bottom) }, children: nodes }
    ] }] : nodes;
    const floating = { ...nav, positioned: { top: PILL_TOP + insets.top, left: 48 + insets.left, right: TV_RIGHT + insets.right } };
    const topScrim = { type: "Image", key: "tvScrimTop", url: scrimTop(), fit: "cover", alt: "", altEn: "", h: snap(140 + insets.top), positioned: { top: 0, left: 0, right: 0, height: snap(140 + insets.top) } };
    return { type: "Scaffold", ...c.immersive ? { immersive: true } : {}, ...root, body: { type: "Stack", key: "cine", children: [...back, topScrim, ...content, floating] } };
  }
  return { type: "Scaffold", ...root, body: { type: "Column", key: "cine", children: [nav, { type: "Column", key: "cineContent", flex: 1, children: nodes }] } };
}

// src/tv/moreArt.js
var ART = "https://raw.githubusercontent.com/xuper-plugin/kino-plugin-telelatino/main/assets/";
var MORE_POSTER = ART + "more-poster.png";
var MORE_BACKDROP = ART + "more-backdrop.png";

// src/tv/rows.js
var twin2 = (es, en, k = "text") => ({ [k]: es, [k + "En"]: en });
var slug = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, "_");
var heading = (key, es, en) => ({ type: "Text", key, style: "h5", bold: true, ...twin2(es, en) });
var titleGo = (c) => ({ ref: c.ref, kind: c.kind, id: c.id, title: c.title });
var PINK_BG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGN441D1HwAGaAKmGwpRGAAAAABJRU5ErkJggg==";
var cardOf = ({ bd, lg, ...it }) => it.backdrop || !bd ? it : { ...it, backdrop: bd.startsWith("/") ? "https://image.tmdb.org/t/p/w780" + bd : bd };
var TMDB_LG = "https://image.tmdb.org/t/p/w500";
function focusDataOf(card3, backdrops = {}, withLogo = false) {
  const sub = [card3.kind === "series" ? "Serie" : card3.kind === "movie" ? "Pel\xEDcula" : "", card3.year].filter(Boolean).join(" \xB7 ");
  const subEn = [card3.kind === "series" ? "Series" : card3.kind === "movie" ? "Movie" : "", card3.year].filter(Boolean).join(" \xB7 ");
  const backdrop = card3.backdrop || (card3.bd ? card3.bd.startsWith("/") ? "https://image.tmdb.org/t/p/w780" + card3.bd : card3.bd : "") || backdrops[card3.id];
  return {
    ...backdrop ? { backdrop } : {},
    title: card3.title,
    titleEn: card3.title,
    subtitle: sub,
    subtitleEn: subEn,
    ref: card3.ref,
    kind: card3.kind,
    id: card3.id,
    ...withLogo && typeof card3.lg === "string" && card3.lg.startsWith("/") ? { logo: TMDB_LG + card3.lg } : {}
  };
}
var moreCard = (key, onTap, size = "medium") => ({
  type: "titleCard",
  key: key + "-more",
  size,
  onTap,
  item: { id: key + "-more", ref: key + "-more", title: "Ver todo", kind: "movie", poster: MORE_POSTER, backdrop: MORE_BACKDROP }
});
function railNode(row, { wide = false, focus } = {}) {
  const key = "rail-" + slug(row.id);
  const titleEn = row.titleEn || row.title;
  if (!focus) return { type: "titleRail", key, title: row.title, titleEn, ...row.ref ? { ref: row.ref } : {}, items: row.items, size: wide ? "large" : "medium" };
  return { type: "Column", key, gap: 8, children: [
    { type: "Text", key: key + "-title", style: "h5", bold: true, ...twin2(row.title, titleEn) },
    { type: "SingleChildScrollView", key: key + "-row", direction: "horizontal", gap: 12, children: [
      ...row.items.map((it) => ({
        type: "titleCard",
        key: `${key}-${it.id}`,
        item: cardOf(it),
        size: wide ? "large" : "medium",
        focusData: focus(it)
      })),
      ...row.ref ? [moreCard(key, { go: { browse: { ref: row.ref, title: row.title, titleEn } } }, wide ? "large" : "medium")] : []
    ] }
  ] };
}
function top10Node(items, { h = 160, focus } = {}) {
  const numH = snap(h * 0.75);
  const posterW = Math.round(h * 2 / 3);
  const cell = (c, i2) => {
    const art = numberArt(i2 + 1);
    const numW = art ? Math.round(numH * art.aspect.split(":")[0] / art.aspect.split(":")[1]) : numH;
    const lap = Math.round(numW * 0.45);
    const num = art ? { type: "Image", key: "topN-" + c.id, url: art.url, aspect: art.aspect, fit: "contain", h: numH, w: snap(numW), alt: String(i2 + 1), altEn: String(i2 + 1), positioned: { left: 0, bottom: 0 } } : { type: "Text", key: "topN-" + c.id, style: "hero", bold: true, color: "muted", text: String(i2 + 1), textEn: String(i2 + 1), positioned: { left: 0, bottom: 0 } };
    const poster = c.poster || c.backdrop ? [{ type: "Image", key: "topPoster-" + c.id, url: c.poster || c.backdrop, aspect: "2:3", fit: "cover", h, w: snap(posterW), radius: "medium", alt: c.title, altEn: c.title, positioned: { left: numW - lap, top: 0 } }] : [];
    return { type: "Stack", key: "top-" + c.id, w: snap(numW - lap + posterW), h, onTap: { go: { title: titleGo(c) } }, ...focus ? { focusData: focus(c) } : {}, children: [...poster, num] };
  };
  return { type: "Column", key: "top10", gap: 8, children: [
    heading("top10Title", "Top 10 en TeleLatino", "Top 10 on TeleLatino"),
    { type: "SingleChildScrollView", key: "top10Row", direction: "horizontal", gap: 16, children: items.map(cell) }
  ] };
}
function moodsNode(genres) {
  const ROLES = ["primaryContainer", "surfaceVariant"];
  const label = (id, es, en) => ({ type: "Text", key: "moodLabel-" + id, style: "h5", bold: true, textAlign: "center", maxLines: 2, ...twin2(es, en) });
  const tile2 = (r, i2) => ({
    type: "Column",
    key: "mood-" + slug(r.id),
    w: 160,
    h: 80,
    radius: "medium",
    background: ROLES[i2 % 2],
    align: "center",
    justify: "center",
    onTap: { event: "openGenre", arg: r.id },
    children: [label(slug(r.id), r.title, r.titleEn || r.title)]
  });
  const adult = { type: "Stack", key: "mood-adult", w: 160, h: 80, radius: "medium", onTap: "toAdult", children: [
    { type: "Image", key: "mood-adult-bg", url: PINK_BG, fit: "cover", alt: "", altEn: "", positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
    { ...label("adult", "Adultos +18", "Adults +18"), positioned: { left: 8, right: 8, top: 24 } }
  ] };
  return { type: "Column", key: "moods", gap: 8, children: [
    heading("moodsTitle", "\xBFQu\xE9 te provoca?", "What are you in the mood for?"),
    { type: "SingleChildScrollView", key: "moodsRow", direction: "horizontal", gap: 8, children: [...genres.map(tile2), ...adultsSupported() ? [adult] : []] }
  ] };
}

// src/ui/tele.js
var t2 = (text3, textEn, extra) => ({ type: "Text", text: text3, textEn, ...extra });
var same2 = (s, extra) => t2(s, s, extra);
var img2 = (url, aspect, extra) => ({ type: "Image", url, fit: "cover", aspect, alt: "", altEn: "", ...extra });
var FILL2 = { top: 0, left: 0, right: 0, bottom: 0 };
var PAD = { start: 16, end: 16 };
var pct2 = (v) => `${Math.min(100, Math.round(v * 1e6) / 1e4)}%`;
var place = (x2, y, w, h, W2, H2) => ({ left: pct2(x2 / W2), top: pct2(y / H2), width: pct2(w / W2), height: pct2(h / H2) });
var PHONE2 = { alignSelf: "center", maxWidth: { medium: 480, expanded: 480 } };
var box = (key, children, margin) => ({ type: "Column", key, fill: true, padding: margin, crossAxisAlignment: "stretch", children });
var orange = (key, es, en, onTap) => ({
  type: "Row",
  key,
  alignSelf: "center",
  background: "primary",
  radius: "full",
  padding: { x: 24, y: 12 },
  onTap,
  children: [t2(es, en, { style: "label", bold: true, maxLines: 1 })]
});
var brand = () => ({ type: "Row", key: "brand", gap: 0, crossAxisAlignment: "center", children: [
  same2("Tele", { style: "h3", bold: true }),
  same2("Latino", { style: "h3", bold: true, color: "primary" })
] });
var menuButton = { type: "IconButton", key: "teleMenuBtn", icon: "more_vert", labelText: "Men\xFA", labelTextEn: "Menu", onPressed: { ui: [{ open: "teleMenu" }] } };
var menu = (adults) => {
  const item = (label, labelEn, event) => ({ label, labelEn, onTap: { event } });
  return { type: "PopupMenuButton", key: "teleMenu", anchor: "teleMenuBtn", items: [
    item("G\xE9neros", "Genres", "toGenres"),
    item("Filtrar", "Filter", "toFilter"),
    ...adults ? [item("+18", "+18", "toAdult")] : [],
    item("Ajustes", "Settings", "toSettings")
  ] };
};
var TW = 388;
var TH = 277;
function screenPage(i2, en, goTitle2) {
  const key = "tv-" + i2.id;
  return { type: "Stack", key, radius: "large", onTap: goTitle2(i2), children: [
    img2(i2.backdrop, "378:252", { radius: "large", alt: i2.title, altEn: i2.title }),
    img2(SHADE, "378:252", { radius: "large", positioned: FILL2 }),
    { type: "Column", key: key + "-t", gap: 8, positioned: { left: pct2(16 / 378), width: pct2(230 / 378), bottom: pct2(65 / 252) }, children: [
      ...i2.tag ? [{ type: "Row", key: key + "-tag", alignSelf: "start", background: "primary", radius: "small", padding: { x: 12, y: 4 }, children: [
        t2(i2.tag.es, i2.tag.en, { style: "caption", bold: true, maxLines: 1 })
      ] }] : [],
      same2(i2.title, { style: "h2", bold: true, maxLines: 2 })
    ] },
    img2(en ? PLAY_EN : PLAY_ES, en ? "92:35" : "74:35", { alt: "Ver", altEn: "Watch", positioned: place(16, 199, en ? 92 : 74, 35, 378, 252) })
  ] };
}
function television(slides, en, goTitle2) {
  const n = slides.length;
  return box("tele", [{ type: "Stack", key: "teleBox", ...PHONE2, fill: true, children: [
    img2(CLEAR, `${TW}:${TH}`),
    img2(FRAME, "388:262", { positioned: place(0, 0, 388, 262, TW, TH) }),
    // el sitio del pager mide justo la página: sus puntos caen debajo y no se ven (el dibujo no los tiene)
    { type: "PageView", key: "telePages" + n, autoPlayMs: 7e3, positioned: place(5, 5, 378, 252, TW, TH), children: slides.map((i2) => screenPage(i2, en, goTitle2)) },
    img2(STAND, "120:25", { positioned: place(134, 252, 120, 25, TW, TH) })
  ] }], { start: 12, end: 12 });
}
var CW = 380;
var CH = 178;
var card = (key, onTap, children) => box(key, [{ type: "Stack", key: key + "-card", radius: "large", ...PHONE2, fill: true, onTap, children: [
  img2(CLEAR, `${CW}:${CH}`),
  ...children
] }], { top: 16, ...PAD });
var at = (x2, y, w) => ({ left: pct2(x2 / CW), top: pct2(y / CH), ...w ? { width: pct2(w / CW) } : {} });
var playLive = (m) => ({ go: { play: { ref: m.ref, kind: "live", id: m.id, title: m.title } } });
var DAYS = [["Domingo", "Sunday"], ["Lunes", "Monday"], ["Martes", "Tuesday"], ["Mi\xE9rcoles", "Wednesday"], ["Jueves", "Thursday"], ["Viernes", "Friday"], ["S\xE1bado", "Saturday"]];
function when(start) {
  const d = new Date(start || NaN);
  if (Number.isNaN(d.getTime())) return null;
  const now = /* @__PURE__ */ new Date(), midnight = (x2) => new Date(x2.getFullYear(), x2.getMonth(), x2.getDate()).getTime();
  const days = Math.round((midnight(d) - midnight(now)) / 864e5);
  const hm = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`, pm = d.getHours() >= 12;
  return { day: days === 0 ? null : days === 1 ? ["Ma\xF1ana", "Tomorrow"] : DAYS[d.getDay()], time: [`${hm} ${pm ? "p. m." : "a. m."}`, `${hm} ${pm ? "PM" : "AM"}`] };
}
var score = (m) => m.score ? m.score.replace("-", " \u2013 ") : "vs";
var versus = (m, mid = "vs") => m.teamA && m.teamB ? `${m.teamA} ${mid} ${m.teamB}` : m.title;
function matchCard(m) {
  const on = m.state === "in", at_ = on ? null : when(m.start);
  const ball = { type: "Column", mainAxisAlignment: "center", crossAxisAlignment: "center", children: [same2("\u26BD", { style: "h3" })] };
  const crest = (url, name2, x2) => img2(
    String(url || "").startsWith("https://") ? url : CLEAR,
    "1:1",
    { fit: "contain", radius: "medium", alt: name2 || "", altEn: name2 || "", fallback: ball, positioned: place(x2 + 26, 40, 44, 44, CW, CH) }
  );
  const name = (s, x2) => same2(s, { style: "h4", bold: true, textAlign: "center", maxLines: 1, positioned: at(x2, 92, 120) });
  const league = m.league ? " \xB7 " + m.league : "";
  const center = (es, en, y, style, key) => t2(es, en, { key, style, bold: true, textAlign: "center", maxLines: 1, positioned: at(115, y, 150) });
  const middle = on ? [center(score(m), score(m), 52, "h1", "match-mid")] : !at_ ? [center("vs", "vs", 52, "h1", "match-mid")] : [...at_.day ? [center(at_.day[0], at_.day[1], 38, "p", "match-day")] : [], center(at_.time[0], at_.time[1], 56, "h2", "match-mid")];
  const go = ["match-go", ...on ? ["Ver el partido", "Watch the match"] : ["Ver el canal", "Watch the channel"], playLive(m)];
  return card("match", playLive(m), [
    img2(CARD, `${CW}:${CH}`, { radius: "large", positioned: FILL2 }),
    ...on ? [img2(DOT, "1:1", { positioned: place(18, 18, 9, 9, CW, CH) })] : [],
    t2(
      (on ? "EN VIVO" : "PR\xD3XIMO PARTIDO") + league,
      (on ? "LIVE" : "NEXT MATCH") + league,
      { key: "match-head", style: "p", bold: true, maxLines: 1, positioned: at(on ? 33 : 18, 13, on ? 329 : 344) }
    ),
    ...m.teamA && m.teamB ? [crest(m.crestA, m.teamA, 12), crest(m.crestB, m.teamB, 272), name(m.teamA, 0), name(m.teamB, 260), ...middle] : [same2(m.title, { style: "h3", bold: true, textAlign: "center", maxLines: 2, positioned: at(18, 56, 344) })],
    { type: "Column", key: "match-b", crossAxisAlignment: "center", positioned: { left: 0, right: 0, top: pct2(120 / CH) }, children: [orange(...go)] }
  ]);
}
function novelaCard(n, goTitle2) {
  return card("novela", goTitle2(n), [
    img2(n.backdrop, `${CW}:${CH}`, { radius: "large", alt: n.title, altEn: n.title, positioned: FILL2 }),
    img2(SHADE, `${CW}:${CH}`, { radius: "large", positioned: FILL2 }),
    { type: "Column", key: "novela-t", gap: 8, positioned: { left: pct2(18 / CW), width: pct2(260 / CW), bottom: pct2(14 / CH) }, children: [
      t2("LA NOVELA DE HOY", "TODAY'S SOAP", { style: "caption", bold: true, color: "primary", maxLines: 1 }),
      same2(n.title, { style: "h2", bold: true, maxLines: 2 }),
      { ...orange("novela-go", "Ver", "Watch", goTitle2(n)), alignSelf: "start" }
    ] }
  ]);
}
function smallMatch(m, i2) {
  const key = `m-${m.id}-${i2}`, at_ = m.state === "pre" ? when(m.start) : null;
  const top = at_ ? [0, 1].map((l) => (at_.day ? at_.day[l] + " " : "") + at_.time[l]) : m.state === "in" ? ["EN VIVO", "LIVE"].map((s) => m.score ? s + " \xB7 " + score(m) : s) : [versus(m), versus(m)];
  const under = at_ || m.state === "in" ? versus(m) : m.league;
  return { type: "Stack", key, radius: "large", onTap: playLive(m), children: [
    img2(CHIP, "176:64", { h: 64, radius: "large" }),
    { type: "Column", key: key + "-t", positioned: { left: 12, right: 12, top: 12 }, children: [
      t2(top[0], top[1], { style: "label", bold: true, maxLines: 1 }),
      ...under ? [same2(under, { style: "caption", maxLines: 1, opacity: 0.75 })] : []
    ] }
  ] };
}
var across = (key, gap, children, extra) => ({ type: "SingleChildScrollView", key, direction: "horizontal", gap, padding: PAD, children, ...extra });
var heading2 = (key, es, en) => t2(es, en, { key, style: "h3", bold: true, maxLines: 1, padding: { top: 24, bottom: 8, ...PAD } });
var tile = (key, c, wide, goTitle2, titled) => ({ type: "Column", key, gap: 4, radius: wide ? "large" : "medium", w: wide ? 240 : 120, padding: { end: wide ? 4 : 12 }, onTap: goTitle2(c), children: [
  img2(wide && c.backdrop || c.poster, wide ? "236:134" : "2:3", { radius: wide ? "large" : "medium", alt: c.title, altEn: c.title }),
  ...titled ? [same2(c.title, { style: "label", bold: true, maxLines: 1 })] : []
] });
var rail = (key, items, wide, goTitle2, titled) => across(key, wide ? 8 : 0, items.map((c) => tile(`${key}-${c.id}`, c, wide, goTitle2, titled)), { padding: { start: 16, end: 4 } });
var countryPill = (p, selected) => ({
  type: "Stack",
  key: "country-" + p.id,
  radius: "full",
  onTap: { event: "country", arg: p.id },
  children: [
    img2(CHIP, "176:64", { h: 48, positioned: FILL2 }),
    { type: "Row", key: "country-" + p.id + "-b", radius: "full", ...selected ? { background: "primary" } : {}, children: [
      t2(p.title, p.titleEn, { style: "p", bold: true, maxLines: 1, padding: { top: 8, bottom: 8, ...PAD } })
    ] }
  ]
});
function countries(paises, chosen, goTitle2) {
  const p = paises.find((x2) => x2.id === chosen) || paises[0];
  return p ? [
    heading2("phead", "Novelas y series", "Soaps and series"),
    across("countries", 8, paises.map((x2) => countryPill(x2, x2 === p)), { padding: { bottom: 12, ...PAD } }),
    rail("crow-" + p.id, p.items, true, goTitle2, true)
  ] : [];
}
var pinRow = (logo) => ({
  type: "Row",
  key: "home-pin",
  background: "surface",
  radius: "large",
  margin: { top: 16, start: 16, end: 16 },
  padding: { top: 8, bottom: 8, start: 12, end: 4 },
  gap: 8,
  crossAxisAlignment: "center",
  children: [
    { type: "Image", key: "home-pin-av", url: logo, aspect: "1:1", fit: "contain", w: 32, h: 32, radius: "medium", alt: "", altEn: "" },
    t2("Ponla en tu pantalla de inicio", "Put it on your home screen", { key: "home-pin-h", style: "p", bold: true, flex: 1, maxLines: 2 }),
    { type: "TextButton", key: "home-pin-yes", labelText: "Agregar", labelTextEn: "Add", onPressed: { event: "pinYes" } },
    { type: "IconButton", key: "home-pin-no", icon: "close", labelText: "Ahora no", labelTextEn: "Not now", onPressed: { event: "pinNo" } }
  ]
});
var NODE_BUDGET = 560;
var countNodes = (n) => Array.isArray(n) ? n.reduce((a, x2) => a + countNodes(x2), 0) : n && typeof n === "object" ? (n.type ? 1 : 0) + Object.values(n).reduce((a, x2) => a + countNodes(x2), 0) : 0;
function telePage({ data, matches, country, en, header, pin, bottom, adults, goTitle: goTitle2 }) {
  const [first, ...rest] = [...matches.filter((m) => m.state === "in"), ...matches.filter((m) => m.state === "pre")];
  const others = rest.slice(0, 10);
  const head = [
    ...header,
    television(data.hero, en, goTitle2),
    ...first ? [matchCard(first), ...others.length ? [across("matches", 8, others.map(smallMatch), { padding: { top: 12, ...PAD } })] : []] : data.novela ? [novelaCard(data.novela, goTitle2)] : [],
    ...pin ? [pinRow(pin)] : [],
    ...countries(data.paises, country, goTitle2),
    menu(adults)
  ];
  const rows = data.rows.map((r) => [heading2("rhead-" + r.id, r.title, r.titleEn), rail("rrow-" + r.id, r.items, r.wide, goTitle2)]);
  let used = countNodes(head) + rows.reduce((n, r) => n + countNodes(r), 0) + 4;
  while (used > NODE_BUDGET && rows.length) used -= countNodes(rows.pop());
  return { type: "ListView", key: "teleScroll", items: [...head, ...rows.flat(), { type: "SizedBox", key: "teleEnd", h: bottom }] };
}

// src/ui/teleTv.js
var W = 960;
var H = 400;
var SIDE = 48;
var POSTERS = 10;
var WIDES = 8;
var at2 = (x2, y, w, h) => place(x2, y, w, h, W, H);
var spot = (x2, y, w) => ({ left: at2(x2, y, w, 0).left, top: at2(x2, y, w, 0).top, width: at2(x2, y, w, 0).width });
var open = (key, action) => ({ ui: [{ focus: key }], ...action });
var playOn = (key, m) => open(key, playLive(m));
var titleGo2 = (c) => ({ go: { title: { ref: c.ref, kind: c.kind, id: c.id, title: c.title } } });
var about = (c) => {
  const sub = [c.kind === "series" ? "Serie" : "Pel\xEDcula", c.year].filter(Boolean).join(" \xB7 ");
  const subEn = [c.kind === "series" ? "Series" : "Movie", c.year].filter(Boolean).join(" \xB7 ");
  const cut = (s) => s.length > 80 ? s.slice(0, 79) + "\u2026" : s;
  return {
    focusData: { ...c.backdrop ? { backdrop: c.backdrop } : {}, title: c.title, titleEn: c.title, subtitle: sub, subtitleEn: subEn },
    tooltip: cut(`${c.title} \xB7 ${sub}`),
    tooltipEn: cut(`${c.title} \xB7 ${subEn}`)
  };
};
var button = (key, es, en, onTap, positioned) => ({
  type: "Row",
  key,
  radius: "full",
  background: "primary",
  justify: "center",
  crossAxisAlignment: "center",
  positioned,
  onTap,
  children: [t2(es, en, { style: "label", bold: true, maxLines: 1 })]
});
function bar(c, current) {
  const items = [
    ["search", "Buscar", "Search"],
    ["home", "Inicio", "Home"],
    ["envivo", "En vivo", "Live"],
    ["peliculas", "Pel\xEDculas", "Movies"],
    ["series", "Series", "Series"],
    ["anime", "Anime", "Anime"],
    ["menu", "Men\xFA", "Menu"]
  ];
  return { type: "Row", key: "tvNav", gap: 4, positioned: { top: 18, right: SIDE - 8 }, children: items.map(([id, es, en]) => {
    const key = "tvNav-" + id;
    const action = id === "search" ? { go: c.searchHere ? { search: { q: "" } } : { searchScreen: true } } : { event: "nav." + id };
    return { type: "Stack", key, radius: "medium", onTap: open(key, action), children: [
      { type: "Row", key: key + "-b", padding: { x: 8, y: 8 }, children: [t2(es, en, { style: "caption", bold: true, maxLines: 1, ...id === current ? {} : { opacity: 0.7 } })] },
      ...id === current ? [{ type: "Row", key: "tvNavLine", background: "primary", positioned: { left: 8, right: 8, bottom: 2, height: 3 } }] : []
    ] };
  }) };
}
var mark = (h) => ({ ...brand(), positioned: { left: place(SIDE, 20, 0, 0, W, h).left, top: place(SIDE, 20, 0, 0, W, h).top } });
function set(hero, i2, en) {
  const h = hero[i2], info = about(h);
  const watch = {
    type: "Stack",
    key: "tvWatch",
    radius: "full",
    autofocus: true,
    onTap: open("tvWatch", titleGo2(h)),
    focusData: info.focusData,
    positioned: at2(80, 292, en ? 110 : 88, en ? 110 * 35 / 92 : 88 * 35 / 74),
    children: [
      img2(en ? PLAY_EN : PLAY_ES, en ? "92:35" : "74:35", { key: "tvWatch-i", alt: "Ver", altEn: "Watch", positioned: FILL2 })
    ]
  };
  return [
    img2(TV_SET, "530:315", { key: "tvSet", positioned: at2(48, 68, 530, 315) }),
    img2(h.backdrop, "516:286", { key: "tvShot", radius: "large", alt: h.title, altEn: h.title, positioned: at2(55, 75, 516, 286) }),
    img2(SHADE, "516:286", { key: "tvShade", radius: "large", positioned: at2(55, 75, 516, 286) }),
    { type: "Column", key: "tvText", gap: 8, positioned: { left: at2(80, 0, 0, 0).left, width: at2(0, 0, 340, 0).width, bottom: at2(0, H - 284, 0, 0).top }, children: [
      ...h.tag ? [{ type: "Row", key: "tvTag", alignSelf: "start", background: "primary", radius: "small", padding: { x: 12, y: 4 }, children: [
        t2(h.tag.es, h.tag.en, { style: "caption", bold: true, maxLines: 1 })
      ] }] : [],
      same2(h.title, { key: "tvName", style: "h2", bold: true, maxLines: 2 })
    ] },
    watch
  ];
}
var dots = (n, i2) => ({
  type: "Row",
  key: "tvDots",
  gap: 0,
  positioned: { left: at2(313 - 16 * n, 0, 0, 0).left, top: at2(0, 383, 0, 0).top },
  children: Array.from({ length: n }, (_, d) => {
    const key = "tvDot-" + d;
    return { type: "Stack", key, w: 32, h: 16, radius: "full", onTap: open(key, { event: "teleHero", arg: String(d) }), children: [
      { type: "Row", key: key + "-d", radius: "full", background: d === i2 ? "primary" : "surfaceVariant", positioned: { left: d === i2 ? 8 : 12, top: 5, width: d === i2 ? 16 : 8, height: 6 } }
    ] };
  })
});
function kickoff(m) {
  if (m.state === "in") return m.score ? [score(m), score(m)] : ["EN VIVO", "LIVE"];
  const d = when(m.start);
  return d ? [0, 1].map((l) => (d.day ? d.day[l] + " " : "") + d.time[l]) : ["", ""];
}
var line = (key, m, extra) => ({ type: "Row", key, radius: "large", background: "surfaceVariant", gap: 12, crossAxisAlignment: "center", padding: { x: 16 }, onTap: playOn(key, m), ...extra, children: [
  t2(...kickoff(m), { key: key + "-when", style: "label", bold: true, maxLines: 1 }),
  same2(versus(m), { key: key + "-teams", style: "caption", maxLines: 1, flex: 1 })
] });
function match(m) {
  const on = m.state === "in", d = on ? null : when(m.start), league = m.league ? " \xB7 " + m.league : "";
  const ball = { type: "Column", mainAxisAlignment: "center", crossAxisAlignment: "center", children: [same2("\u26BD", { style: "h3" })] };
  const crest = (key, url, name2, x2) => img2(
    String(url || "").startsWith("https://") ? url : CLEAR,
    "1:1",
    { key, fit: "contain", radius: "medium", alt: name2, altEn: name2, fallback: ball, positioned: at2(x2, 112, 44, 44) }
  );
  const center = (key, es, en, y, style) => t2(es, en, { key, style, bold: true, textAlign: "center", maxLines: 1, positioned: spot(692, y, 130) });
  const name = (key, s, x2) => same2(s, { key, style: "label", bold: true, textAlign: "center", maxLines: 1, positioned: spot(x2, 160, 126) });
  const middle = on ? [center("tvScore", score(m), score(m), 108, "h1")] : !d ? [center("tvScore", "vs", "vs", 108, "h1")] : [...d.day ? [center("tvDay", d.day[0], d.day[1], 108, "caption")] : [], center("tvScore", d.time[0], d.time[1], 130, "h3")];
  return [
    img2(CARD, "310:186", { key: "tvCard", radius: "large", positioned: at2(602, 68, 310, 186) }),
    ...on ? [img2(DOT, "1:1", { key: "tvLive", positioned: at2(622, 89, 9, 9) })] : [],
    t2(
      (on ? "EN VIVO" : "PR\xD3XIMO PARTIDO") + league,
      (on ? "LIVE" : "NEXT MATCH") + league,
      { key: "tvHead", style: "caption", bold: true, maxLines: 1, positioned: spot(on ? 638 : 622, 82, on ? 262 : 278) }
    ),
    ...m.teamA && m.teamB ? [crest("tvCrestA", m.crestA, m.teamA, 644), crest("tvCrestB", m.crestB, m.teamB, 826), name("tvTeamA", m.teamA, 603), name("tvTeamB", m.teamB, 785), ...middle] : [same2(m.title, { key: "tvTeams", style: "h4", bold: true, textAlign: "center", maxLines: 2, positioned: spot(622, 120, 270) })],
    button("tvMatch", on ? "Ver el partido" : "Ver el canal", on ? "Watch the match" : "Watch the channel", playOn("tvMatch", m), at2(667, 198, 180, 44))
  ];
}
function novela(n) {
  return [
    img2(n.backdrop, "310:186", { key: "tvSoap", radius: "large", alt: n.title, altEn: n.title, positioned: at2(602, 68, 310, 186) }),
    img2(SHADE, "310:186", { key: "tvSoapShade", radius: "large", positioned: at2(602, 68, 310, 186) }),
    { type: "Column", key: "tvSoapText", gap: 4, positioned: { left: at2(622, 0, 0, 0).left, width: at2(0, 0, 270, 0).width, bottom: at2(0, H - 192, 0, 0).top }, children: [
      t2("LA NOVELA DE HOY", "TODAY'S SOAP", { style: "caption", bold: true, color: "primary", maxLines: 1 }),
      same2(n.title, { style: "h3", bold: true, maxLines: 2 })
    ] },
    button("tvNovela", "Ver", "Watch", open("tvNovela", titleGo2(n)), at2(622, 198, 120, 44))
  ];
}
function card2(key, c, wide) {
  const info = about(c), radius = wide ? "large" : "medium";
  return { type: "Stack", key, radius, onTap: open(key, titleGo2(c)), focusData: info.focusData, ...wide ? {} : { tooltip: info.tooltip, tooltipEn: info.tooltipEn }, children: [
    img2(wide && c.backdrop || c.poster, wide ? "220:120" : "2:3", { key: key + "-i", radius, ...wide ? { h: 120 } : { w: 96 }, alt: c.title, altEn: c.title }),
    ...wide ? [
      img2(scrimDown(), "220:56", { key: key + "-s", radius, positioned: { left: 0, right: 0, bottom: 0, height: 56 } }),
      same2(c.title, { key: key + "-t", style: "caption", bold: true, maxLines: 1, positioned: { left: 12, right: 12, bottom: 8 } })
    ] : []
  ] };
}
var strip = (key, items, wide) => ({ type: "SingleChildScrollView", key: key + "-row", direction: "horizontal", children: [
  { type: "Row", key: key + "-strip", gap: 12, padding: { start: SIDE, end: SIDE }, children: items.slice(0, wide ? WIDES : POSTERS).map((c) => card2(`${key}-${c.id}`, c, wide)) }
] });
var heading3 = (key, es, en) => t2(es, en, { key, style: "h4", bold: true, maxLines: 1, padding: { top: 12, bottom: 8, start: SIDE, end: SIDE } });
function countries2(paises, chosen) {
  const p = paises.find((x2) => x2.id === chosen) || paises[0];
  if (!p) return [];
  return [
    { type: "Row", key: "tvCountries", gap: 12, crossAxisAlignment: "center", padding: { start: SIDE, end: SIDE, bottom: 12 }, children: [
      t2("Novelas y series", "Soaps and series", { key: "tvCountriesT", style: "h4", bold: true, maxLines: 1 }),
      ...paises.map((x2) => ({ ...countryPill(x2, x2 === p), onTap: open("country-" + x2.id, { event: "country", arg: x2.id }) }))
    ] },
    strip("tvc-" + p.id, p.items, true)
  ];
}
function openOn(key, tree) {
  const all = [];
  const walk = (n) => {
    if (n && typeof n === "object") {
      all.push(n);
      for (const x2 of n.children || []) walk(x2);
      walk(n.body);
    }
  };
  walk(tree);
  const target = all.find((n) => n.key === key && n.onTap);
  if (target) {
    for (const n of all) delete n.autofocus;
    target.autofocus = true;
  }
  return tree;
}
var screen = (c, root, children) => ({
  type: "Scaffold",
  ...c.immersive ? { immersive: true } : {},
  ...root,
  body: { type: "SingleChildScrollView", key: "tvHome", gap: 0, children: [...children, { type: "SizedBox", key: "tvEnd", h: 24 }] }
});
function teleTvView(ctx, { data, matches, en }) {
  const c = caps(ctx), state = ctx.state || {};
  const i2 = data.hero[state.teleHero] ? state.teleHero : 0, n = data.hero.length;
  const [first, ...rest] = [...matches.filter((m) => m.state === "in"), ...matches.filter((m) => m.state === "pre")];
  const entry = { type: "Stack", key: "tvEntry", children: [
    img2(CLEAR, `${W}:${H}`, { key: "tvBox" }),
    mark(H),
    bar(c, "home"),
    ...first ? [...match(first), ...rest.slice(0, 2).map((m, k) => line("tvNext-" + k, m, { positioned: at2(602, 266 + 52 * k, 310, 44) }))] : data.novela ? novela(data.novela) : [],
    ...set(data.hero, i2, en),
    ...n > 1 ? [dots(n, i2)] : []
  ] };
  const head = [entry, ...countries2(data.paises, state.country)];
  const rows = data.rows.map((r) => [heading3("tvh-" + r.id, r.title, r.titleEn), strip("tvr-" + r.id, r.items, r.wide)]);
  let used = countNodes(head) + rows.reduce((k, r) => k + countNodes(r), 0) + 3;
  while (used > NODE_BUDGET && rows.length) used -= countNodes(rows.pop());
  return openOn("tvNav-" + state.tvFrom, screen(c, {}, [...head, ...rows.flat()]));
}
function teleLiveView(ctx, { matches }) {
  const c = caps(ctx);
  const all = [...matches.filter((m) => m.state === "in"), ...matches.filter((m) => m.state === "pre")];
  const seen = {};
  const boxes = all.map((m) => line(`tvGame-${m.id}-${seen[m.id] = (seen[m.id] || 0) + 1}`, m, { weight: 1, padding: { x: 16, y: 12 } }));
  if (boxes[0]) boxes[0].autofocus = true;
  const rows = [];
  for (let k = 0; k < boxes.length; k += 2) rows.push({
    type: "Row",
    key: "tvGames-" + k / 2,
    gap: 12,
    padding: { start: SIDE, end: SIDE, bottom: 12 },
    children: [boxes[k], boxes[k + 1] || { type: "SizedBox", key: "tvGamesGap", weight: 1 }]
  });
  return screen(c, { onBack: "nav.home" }, [
    { type: "Stack", key: "tvTop", h: 80, children: [mark(80), bar(c, "envivo")] },
    heading3("tvGamesT", "Partidos en vivo y por jugar", "Matches: live and upcoming"),
    ...rows.length ? rows : [t2("Ahora no hay partidos.", "There are no matches right now.", { key: "tvNoGames", color: "muted", padding: { x: SIDE } })]
  ]);
}

// src/tv/home.js
var INFO_H = 240;
var NAV_CLEAR = 64;
var FILL3 = { top: 0, left: 0, right: 0, bottom: 0 };
var twin3 = (es, en, k = "text") => ({ [k]: es, [k + "En"]: en });
var isLiveRow = (r) => r && Array.isArray(r.items) && r.items.length > 0 && r.items[0].kind === "live";
var rootOf = (section2, extra = {}) => ({ ...section2 === "home" ? {} : { onBack: "nav.home" }, ...extra });
var message = (ctx, body) => tvShell(ctx, { section: "home", body: { type: "Column", key: "tvMsg", flex: 1, gap: 12, padding: { start: sp2(48 + caps(ctx).insets.left), end: 16 }, children: body } });
function homeView(ctx, parts) {
  const state = ctx.state || {};
  const c = caps(ctx);
  const rows = Array.isArray(state.home) ? state.home : null;
  if (state.homeError) return message(ctx, [
    { type: "MaterialBanner", role: "error", title: "No se pudo cargar el cat\xE1logo", titleEn: "Could not load the catalog", text: state.homeError },
    { type: "ElevatedButton", key: "retry", icon: "refresh", ...twin3("Reintentar", "Retry", "labelText"), onPressed: "retry" }
  ]);
  if (!rows) return message(ctx, [0, 1, 2].map((i2) => ({ type: "Skeleton", key: "sk" + i2, shape: "card" })));
  if (!rows.length) return message(ctx, [{ type: "Text", key: "empty", color: "muted", ...twin3("No hay t\xEDtulos por ahora", "No titles for now") }]);
  const fd2 = c.focusDetails;
  const side2 = sp2(48 + c.insets.left);
  const featured2 = Array.isArray(state.featured) ? state.featured : [];
  const backdrops = Object.fromEntries(featured2.filter((f) => f.backdrop).map((f) => [f.id, f.backdrop]));
  let first = null;
  const fl2 = fd2 && c.focusLogo;
  let firstLogo = "";
  const focus = fd2 ? (card3) => {
    const f = focusDataOf(card3, backdrops, fl2);
    if (!first) first = { card: card3, f };
    if (!firstLogo && f.logo) firstLogo = f.logo;
    return f;
  } : void 0;
  const live = rows.filter(isLiveRow), rest = rows.filter((r) => !isLiveRow(r));
  const top = Array.isArray(state.top10) && state.top10.length >= 3 ? state.top10 : [];
  const picks = Array.isArray(state.picks) && state.picks.length ? [{ id: "picks", title: "Para ver hoy", titleEn: "To watch today", items: state.picks }] : [];
  const out = [
    ...live.flatMap((r) => parts.footballSection(r)),
    ...top.length ? [top10Node(top, { focus })] : [],
    moodsNode(rest),
    ...picks.map((r) => railNode(r, { wide: true, focus })),
    ...rest.map((r) => railNode(r, { focus }))
  ];
  const f0 = featured2[0];
  const lead = f0 ? { card: f0, title: f0.title, sub: [f0.year, f0.genre].filter(Boolean).join(" \xB7 "), backdrop: f0.backdrop } : first ? { card: first.card, title: first.f.title, sub: first.f.subtitle, backdrop: first.f.backdrop } : null;
  const slot = (name) => fd2 ? { focusSlot: name } : {};
  const backdrop = lead && (lead.backdrop || (featured2.find((f) => f.backdrop) || {}).backdrop) || "";
  const back = [
    ...lead && backdrop ? [{ type: "Image", key: "tvBackdrop", url: backdrop, fit: "cover", alt: lead.title, altEn: lead.title, positioned: FILL3, ...slot("backdrop") }] : [],
    { type: "Image", key: "tvScrimRight", url: scrimRight(), fit: "cover", alt: "", altEn: "", positioned: FILL3 },
    { type: "Image", key: "tvScrimDown", url: scrimDown(), fit: "cover", h: 320, alt: "", altEn: "", positioned: { left: 0, right: 0, bottom: 0, height: 320 } }
  ];
  const head = { type: "Column", key: "tvHead", padding: { top: 0, bottom: 0, start: side2, end: 0 }, positioned: { top: 0, left: 0, right: 0, height: INFO_H }, children: [
    { type: "Spacer", key: "tvHeadTop", h: NAV_CLEAR },
    ...lead ? [{ type: "Column", key: "tvHeadText", w: 560, gap: 8, children: [
      ...fl2 && (first && first.f.logo || firstLogo) ? [{ type: "Image", key: "tvLogoSlot", url: first && first.f.logo || firstLogo, fit: "contain", w: 320, h: 120, alignSelf: "start", alt: lead.title, altEn: lead.title, focusSlot: "logo" }] : [],
      { type: "Text", key: "tvTitle", style: "h1", bold: true, maxLines: 1, text: lead.title, textEn: lead.title, ...slot("title") },
      { type: "Text", key: "tvSub", style: "caption", color: "muted", maxLines: 2, text: lead.sub, textEn: lead.sub, ...slot("subtitle") }
    ] }] : []
  ] };
  const list = {
    type: "SingleChildScrollView",
    key: "tvRows",
    gap: 24,
    padding: { top: 0, bottom: 24, start: side2, end: sp2(16 + c.insets.right) },
    positioned: { top: INFO_H, left: 0, right: 0, bottom: 0 },
    children: out
  };
  return tvShell(ctx, { section: "home", body: [head, list], back, root: rootOf("home"), inset: false });
}
function worldView(ctx, sec) {
  const state = ctx.state || {};
  const c = caps(ctx);
  const loaded = state.secId === sec.column && Array.isArray(state.secItems);
  const content = state.secError && loaded ? [{ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.secError }] : !loaded ? [{ type: "Skeleton", key: "secSkeleton", shape: "block", height: 160 }] : !state.secItems.length ? [{ type: "Text", key: "secEmpty", color: "muted", ...twin3("Sin t\xEDtulos", "No titles") }] : [{ type: "titleGrid", key: "sec-" + sec.column, items: state.secItems, columns: 6, flex: 1, onEndReached: { event: "secMore" }, loadingMore: !!state.secLoading, done: !state.secNext }, ...state.secNext ? [{ type: "Text", key: "secMoreHint", text: "Cargando m\xE1s contenido\u2026", textEn: "Loading more\u2026", style: "caption", color: "muted", textAlign: "center" }] : []];
  const body = { type: "Column", key: "secPage", flex: 1, gap: 12, padding: { top: 0, bottom: 0, start: sp2(48 + c.insets.left), end: sp2(16 + c.insets.right) }, children: [
    { type: "Text", key: "secTitle", style: "h4", bold: true, ...twin3(sec.label, sec.labelEn) },
    ...content
  ] };
  return tvShell(ctx, { section: sec.id, body, root: rootOf(sec.id) });
}
function exploreView(ctx, parts) {
  const page2 = parts.filterPage(ctx.state || {});
  return tvShell(ctx, { section: "explore", body: { ...page2.body, flex: 1 }, root: rootOf("explore", page2.every ? { every: page2.every } : {}) });
}
function menuView(ctx, parts) {
  const c = caps(ctx);
  const tile2 = (key, icon, es, en, onTap) => ({ type: "ListTile", key, leading: { type: "Icon", key: key + "-icon", name: icon }, ...twin3(es, en, "title"), onTap });
  const body = { type: "SingleChildScrollView", key: "menu", flex: 1, padding: { top: 0, bottom: 0, start: sp2(8 + c.insets.left), end: sp2(8 + c.insets.right) }, children: [
    { type: "Text", key: "menuTitle", style: "h4", bold: true, padding: { x: 16, y: 8 }, ...twin3("M\xE1s", "More") },
    // el Inicio de tele.json no tiene a la vista géneros, Infantil ni Explorar: quedan aquí
    ...parts.tele ? [tile2("menu-genres", "movie", "G\xE9neros", "Genres", "toGenres"), tile2("menu-kids", "mood", "Infantil", "Kids", "nav.infantil"), tile2("menu-explore", "tune", "Explorar", "Explore", "nav.explore")] : [],
    tile2("menu-settings", "settings", "Ajustes", "Settings", "toSettings"),
    ...adultsSupported() ? [tile2("menu-adult", "heart", "Adultos +18", "Adults +18", "toAdult")] : []
    // +18: solo si Kino informa su bloqueo
  ] };
  return tvShell(ctx, { section: "menu", body, root: rootOf("menu") });
}
function tvMain(ctx, parts) {
  const id = ctx.state && ctx.state.tvSection || "home";
  if (id === "menu") return menuView(ctx, parts);
  if (id === "envivo" && parts.tele) return teleLiveView(ctx, parts.tele);
  if (id === "explore") return exploreView(ctx, parts);
  const sec = SECTIONS2.find((s) => s.id === id && s.column);
  return sec ? worldView(ctx, sec) : parts.tele ? teleTvView(ctx, parts.tele) : homeView(ctx, parts);
}

// src/fitState.js
var STATE_BUDGET = 6e4;
var gridItem = (i2) => i2.kind === "live" ? i2 : { id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, poster: i2.poster || i2.backdrop, ...i2.year ? { year: i2.year } : {} };
function fitList(state, key, items, row = 6) {
  let list = items.map(gridItem);
  while (list.length > row && utf8Encode(JSON.stringify({ ...state, [key]: list })).length > STATE_BUDGET) list = list.slice(row);
  return list;
}

// src/tv/nav.js
async function navEvent(sec, state, deps) {
  if (sec === "home") return { state: { tvSection: sec, ...state.tvSection && state.tvSection !== "home" ? { tvFrom: state.tvSection } : {} } };
  if (sec === "menu" || sec === "envivo") return { state: { tvSection: sec } };
  if (sec === "explore") {
    const r = await deps.explore().catch(() => null);
    return { state: { ...r && r.state, tvSection: "explore" } };
  }
  const column = SECTIONS2.find((s) => s.id === sec).column;
  if (state.secId === column && Array.isArray(state.secItems) && !state.secError) return { state: { tvSection: sec } };
  try {
    const r = await filterResults({ columnId: column, page: 1, language: "es" });
    return { state: { tvSection: sec, secId: column, secItems: r.items, secPage: 1, secNext: r.items.length > 0 && r.items.length < r.total, secError: null } };
  } catch (e) {
    return { state: { tvSection: sec, secId: column, secItems: [], secPage: 1, secNext: false, secError: deps.errorText(e) } };
  }
}
async function secMore(state) {
  if (!state.secNext || !state.secId) return null;
  try {
    const page2 = (state.secPage || 1) + 1;
    const r = await filterResults({ columnId: state.secId, page: page2, language: "es" });
    const seen = new Set(state.secItems.map((i2) => i2.id));
    const fresh = r.items.filter((i2) => !seen.has(i2.id));
    const all = [...state.secItems, ...fresh], items = fitList(state, "secItems", all);
    return { state: { secItems: items, secPage: page2, secNext: fresh.length > 0 && all.length < r.total } };
  } catch (_) {
    return { state: { secNext: false } };
  }
}

// src/tele.js
var TELE_URL = "https://github.com/xuper-plugin/kino-plugin-telelatino/releases/download/home/tele.json";
var TELE_RAW_URL = "https://raw.githubusercontent.com/xuper-plugin/kino-plugin-telelatino/data/tele.json";
var COUNTRIES = ["mexico", "espana", "brasil"];
var KEY4 = "tltv:tele";
var TTL_MS = 2 * 3600 * 1e3;
var MAX_AGE_MS2 = 12 * 3600 * 1e3;
var TIMEOUT_MS = 4e3;
var MAX_STORED = 80 * 1024;
var https2 = (u) => typeof u === "string" && u.startsWith("https://");
var okItem2 = (i2) => !!(i2 && /^[0-9A-Fa-f]{32}$/.test(i2.id) && typeof i2.ref === "string" && i2.ref && typeof i2.title === "string" && i2.title && https2(i2.poster));
var pair = (p) => p && typeof p.es === "string" && p.es ? { es: p.es, en: typeof p.en === "string" && p.en ? p.en : p.es } : void 0;
var named = (r) => r && typeof r.id === "string" && r.id && typeof r.title === "string" && r.title && Array.isArray(r.items);
function parseTele(j, now = Date.now()) {
  const at3 = Date.parse(j?.generatedAt);
  if (j?.v !== 1 || !Number.isFinite(at3) || now - at3 > MAX_AGE_MS2 || !Array.isArray(j.hero) || !Array.isArray(j.rows)) return null;
  const seen = /* @__PURE__ */ new Set();
  const take = (i2, wide) => {
    if (!okItem2(i2) || wide === "need" && !https2(i2.backdrop)) return null;
    const keys = [i2.id, ...i2.ids?.tmdb ? [`${i2.kind}:${i2.ids.tmdb}`] : []];
    if (keys.some((k) => seen.has(k))) return null;
    keys.forEach((k) => seen.add(k));
    const tag = pair(i2.tag);
    return packItem({ id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, poster: i2.poster, ...i2.year ? { year: String(i2.year) } : {}, ...wide && https2(i2.backdrop) ? { backdrop: i2.backdrop } : {}, ...tag ? { tag } : {} });
  };
  const list = (r, wide) => ({
    id: r.id,
    title: r.title,
    titleEn: r.titleEn || r.title,
    ...r.wide ? { wide: true } : {},
    items: r.items.map((i2) => take(i2, wide)).filter(Boolean).slice(0, 15)
  });
  const hero = j.hero.map((i2) => take(i2, "need")).filter(Boolean).slice(0, 5);
  const novela2 = take(j.novela, "need");
  const paises = COUNTRIES.map((id) => (Array.isArray(j.paises) ? j.paises : []).find((p) => named(p) && p.id === id)).filter(Boolean).map((p) => list(p, true)).filter((p) => p.items.length);
  const rows = j.rows.filter(named).slice(0, 7).map((r) => list(r, !!r.wide)).filter((r) => r.items.length);
  return hero.length && rows.length ? { hero, novela: novela2, paises, rows } : null;
}
var mem2 = null;
function stored() {
  let raw = null;
  try {
    raw = globalThis.kino.storage.get(KEY4) || null;
  } catch (_) {
  }
  if (!raw) return mem2 && mem2.raw === null ? mem2.value : null;
  if (mem2 && mem2.raw === raw) return mem2.value;
  try {
    const s = JSON.parse(raw);
    if (!(s.data.hero.length && s.data.rows.length && Array.isArray(s.data.paises))) return null;
    mem2 = { raw, value: s };
    return s;
  } catch (_) {
    return null;
  }
}
function readTele() {
  const d = stored()?.data;
  if (!d) return null;
  const rows = (l) => l.map((r) => ({ ...r, items: r.items.map(unpackItem) }));
  return { hero: d.hero.map(unpackItem), novela: d.novela ? unpackItem(d.novela) : null, paises: rows(d.paises), rows: rows(d.rows) };
}
var teleStale = (now = Date.now()) => {
  const s = stored();
  return !s || !(now - s.at < TTL_MS);
};
async function fetchFrom(url) {
  try {
    const res = await globalThis.kino.fetch(url, { method: "GET", cookies: false, timeoutMs: TIMEOUT_MS });
    const st = Number(res?.status) || 0;
    if (st && (st < 200 || st >= 300)) return null;
    const json = JSON.parse(typeof res?.text === "function" ? await res.text() : String(res?.body || ""));
    const data = parseTele(json);
    return data && { json, data };
  } catch (_) {
    return null;
  }
}
async function refreshTele() {
  if (!teleStale()) return false;
  const got = await fetchFrom(TELE_RAW_URL) || await fetchFrom(TELE_URL);
  if (!got) return false;
  const { json, data } = got, value = { at: Date.now(), data };
  const all = [json.novela, ...json.hero, ...[...json.paises || [], ...json.rows].flatMap((r) => r?.items || [])].filter(okItem2);
  rememberIds([{ items: all }], []);
  let raw = JSON.stringify(value);
  try {
    if (raw.length > MAX_STORED) throw new Error("big");
    globalThis.kino.storage.set(KEY4, raw);
  } catch (_) {
    raw = null;
  }
  mem2 = { raw, value };
  return true;
}

// src/screen.js
var t3 = (text3, textEn, extra) => ({ type: "Text", text: text3, textEn, ...extra });
function bar2(title, titleEn, leading) {
  return { type: "AppBar", mergeWithKinoBar: true, dense: true, title, titleEn, leading };
}
var closeBtn = { type: "IconButton", icon: "close", labelText: "Cerrar", labelTextEn: "Close", onPressed: { close: true } };
var backBtn = { type: "IconButton", icon: "arrow_back", labelText: "Atr\xE1s", labelTextEn: "Back", onPressed: "back" };
function page(appBar, children) {
  return {
    type: "Scaffold",
    appBar,
    body: { type: "SingleChildScrollView", children: [{ type: "Column", padding: { compact: 16, expanded: 32 }, gap: 16, children }] }
  };
}
function gridPage(appBar, children) {
  return { type: "Scaffold", appBar, body: { type: "Column", key: "gridPage", flex: 1, padding: { compact: 16, expanded: 32 }, gap: 16, children } };
}
function fmtPortalDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}
var fit = (n) => [64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640].find((v) => v >= n) || 640;
var goTitle = (c) => ({ go: { title: { ref: c.ref, kind: c.kind, id: c.id, title: c.title } } });
var titleRail = (r, size) => ({ type: "titleRail", key: "row-" + r.id, title: r.title, titleEn: r.titleEn || r.title, items: r.items, ref: r.ref, size });
var heading4 = (es, en) => t3(es, en, { style: "h4", bold: true });
var PINK_BG2 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGN441D1HwAGaAKmGwpRGAAAAABJRU5ErkJggg==";
function genreTiles(rows) {
  const tile2 = (r) => {
    const label = t3(r.title, r.titleEn || r.title, { style: "h4", bold: true, maxLines: 2, positioned: { left: 12, right: 12, bottom: 10 } });
    const ball = { type: "Column", mainAxisAlignment: "center", crossAxisAlignment: "center", positioned: { left: 0, top: 0, right: 0, bottom: 0 }, children: [t3("\u26BD", "\u26BD", { style: "hero" })] };
    const kids = r.id === "en-vivo-ahora" ? [ball, label] : r.img ? [
      { type: "Image", url: r.img, fit: "cover", alt: r.title, altEn: r.titleEn || r.title, positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
      { type: "Column", background: "surface", opacity: 0.6, children: [], positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
      label
    ] : [label];
    return {
      type: "Card",
      key: "genre-" + r.id,
      flush: true,
      radius: "large",
      background: "surfaceVariant",
      onTap: { event: "openGenre", arg: r.id },
      children: [{ type: "Stack", h: 96, children: kids }]
    };
  };
  const adultTile = {
    type: "Card",
    key: "genre-adult",
    flush: true,
    radius: "large",
    background: "surfaceVariant",
    onTap: "toAdult",
    children: [{ type: "Stack", h: 96, children: [
      { type: "Image", url: PINK_BG2, fit: "cover", alt: "", altEn: "", positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
      t3("Adultos +18", "Adults +18", { style: "h4", bold: true, maxLines: 2, positioned: { left: 12, right: 12, bottom: 10 } })
    ] }]
  };
  return [heading4("G\xE9neros", "Genres"), { type: "GridView", key: "genres", columns: 2, gap: 8, padding: { start: 16, end: 16 }, children: [...rows.map(tile2), ...adultsSupported() ? [adultTile] : []] }];
}
var isLiveRow2 = (r) => r && Array.isArray(r.items) && r.items.length > 0 && r.items[0].kind === "live";
function footballSection(row) {
  const ballBox = { type: "Column", w: 48, h: 48, mainAxisAlignment: "center", crossAxisAlignment: "center", children: [t3("\u26BD", "\u26BD", { style: "h3" })] };
  const logo = (u, alt) => ({ type: "Image", ...String(u).startsWith("https://") ? { url: u } : {}, aspect: "1:1", fit: "contain", h: 48, w: 48, alt, altEn: alt, fallback: ballBox });
  const teamCol = (crest, name) => ({ type: "Column", weight: 1, align: "center", gap: 8, children: [
    logo(crest, name),
    t3(name || "", name || "", { bold: true, maxLines: 2, textAlign: "center", style: "caption" })
  ] });
  const card3 = (m) => ({
    type: "Card",
    key: "live-" + m.id,
    radius: "large",
    background: "surfaceVariant",
    onTap: { go: { play: { ref: m.ref, kind: "live", id: m.id, title: m.title } } },
    children: [
      ...m.league ? [t3(m.league, m.league, { style: "caption", color: "muted", maxLines: 1, padding: 0 })] : [],
      { type: "Row", align: "center", padding: 12, gap: 4, children: [
        teamCol(m.crestA, m.teamA),
        t3("vs", "vs", { color: "muted", bold: true }),
        teamCol(m.crestB, m.teamB)
      ] }
    ]
  });
  return [
    heading4(row.title, row.titleEn || row.title),
    { type: "GridView", key: "live-grid", columns: 2, gap: 8, padding: { start: 16, end: 16 }, children: row.items.map(card3) }
  ];
}
function top10Rows(items) {
  if (!Array.isArray(items) || items.length < 3) return [];
  const h = 160, shift = 32;
  const cell = (c, i2) => ({ type: "Stack", key: "top-" + c.id, w: fit(shift + Math.round(h * 2 / 3)), h, onTap: goTitle(c), children: [
    t3(String(i2 + 1), String(i2 + 1), { style: "hero", bold: true, color: "muted", positioned: { left: 0, bottom: 0 } }),
    { type: "Image", url: c.poster, aspect: "2:3", fit: "cover", h, radius: "medium", alt: c.title, altEn: c.title, positioned: { left: shift, top: 0 } }
  ] });
  return [
    heading4("Top 10 en TeleLatino", "Top 10 on TeleLatino"),
    { type: "SingleChildScrollView", key: "top10", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(cell) }
  ];
}
function picksRow(items) {
  if (!Array.isArray(items) || !items.length) return [];
  const card3 = (c) => ({ type: "Card", key: "pick-" + c.id, flush: true, radius: "large", w: 240, onTap: goTitle(c), children: [
    { type: "Image", url: c.backdrop, aspect: "16:9", fit: "cover", alt: c.title, altEn: c.title },
    { type: "Column", padding: 8, gap: 4, children: [
      t3(c.title, c.title, { bold: true, maxLines: 1 }),
      t3([c.year, c.genre].filter(Boolean).join(" \xB7 "), [c.year, c.genre].filter(Boolean).join(" \xB7 "), { style: "caption", color: "muted" })
    ] }
  ] });
  return [
    heading4("Para ver hoy", "To watch today"),
    { type: "SingleChildScrollView", key: "picks", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(card3) }
  ];
}
var PIN_KEY = "pin1";
var askPin = (device) => device !== "tv" && (() => {
  try {
    return !globalThis.kino.storage.get(PIN_KEY);
  } catch {
    return false;
  }
})();
var homeBusy = (s) => !!(s && (s.livePending || s.homeRefreshPending || s.enrichPending || s.telePending || s.bgLoad));
var pinInvite = () => ({ type: "Column", key: "home-pin", background: "surfaceVariant", radius: "large", padding: 16, gap: 12, children: [
  { type: "Row", key: "home-pin-r", crossAxisAlignment: "center", gap: 12, children: [
    { type: "CircleAvatar", key: "home-pin-av", image: LOGO, radius: 20, labelText: "TeleLatino TV" },
    { type: "Text", key: "home-pin-h", style: "p", bold: true, flex: 1, text: "Agrega TeleLatino TV a tu pantalla de inicio", textEn: "Add TeleLatino TV to your home screen" }
  ] },
  { type: "Text", key: "home-pin-s", style: "caption", color: "muted", text: "\xC1brelo de un toque, sin buscarlo en Kino.", textEn: "Open it with one tap, without looking for it in Kino." },
  { type: "Row", key: "home-pin-b", fill: true, justify: "end", gap: 8, children: [
    { type: "TextButton", key: "home-pin-no", labelText: "Ahora no", labelTextEn: "Not now", onPressed: { event: "pinNo" } },
    { type: "Button", variant: "primary", key: "home-pin-yes", icon: "add", labelText: "Agregar", labelTextEn: "Add", onPressed: { event: "pinYes" } }
  ] }
] });
function homePage(state, caps2 = [], insets = {}, device, agenda = state.home) {
  const immersive = caps2.includes("immersive");
  const top = Number(insets.top) || 0;
  const rows = Array.isArray(state.home) ? state.home : null;
  const featured2 = Array.isArray(state.featured) ? state.featured : [];
  const search3 = {
    type: "IconButton",
    icon: "search",
    labelText: "Buscar",
    labelTextEn: "Search",
    onPressed: { go: caps2.includes("searchHere") ? { search: { q: "" } } : { searchScreen: true } }
  };
  const filter = { type: "IconButton", icon: "tune", labelText: "Filtrar", labelTextEn: "Filter", onPressed: "toFilter" };
  const tele = device !== "tv" && !state.homeError && rows && rows.length ? readTele() : null;
  if (tele) return teleHome({ ...state, home: agenda }, tele, { immersive, insets, device, search: search3 });
  const heroH = immersive ? fit(top + 440) : 280;
  const slides = featured2.map((f) => ({
    type: "heroCard",
    key: "hero-" + f.id,
    title: f.title,
    h: heroH,
    image: f.backdrop,
    text: [f.year, f.genre].filter(Boolean).join(" \xB7 ") + (f.score ? ` \xB7 \u2605 ${f.score.toFixed(1)}` : ""),
    buttons: [
      { type: "ElevatedButton", icon: "play", labelText: "Ver ahora", labelTextEn: "Watch now", onPressed: { go: { play: { ref: f.ref, kind: f.kind, id: f.id, title: f.title } } } },
      { type: "TextButton", labelText: "Detalles", labelTextEn: "Details", onPressed: { go: { title: { ref: f.ref, kind: f.kind, id: f.id, title: f.title } } } }
    ]
  }));
  const pager = { type: "PageView", key: "featured", autoPlayMs: 6e3, viewportFraction: 1, children: slides };
  const heroKids = [];
  if (slides.length) heroKids.push(pager);
  else if (immersive) heroKids.push({ type: "Column", background: "surface", h: fit(top + 56), children: [] });
  if (immersive) {
    const y = top + 8;
    const pill = (key, extra, children2) => ({
      type: "Row",
      key,
      gap: 4,
      crossAxisAlignment: "center",
      h: 48,
      radius: "full",
      background: "surface",
      padding: { top: 0, bottom: 0, start: 12, end: 16 },
      ...extra,
      children: children2
    });
    heroKids.push(
      pill("brandPill", { positioned: { top: y, left: 12 } }, [{ type: "Image", key: "brandLogo", url: LOGO, aspect: "1:1", fit: "contain", h: 32, alt: "", altEn: "" }, t3("TeleLatino TV", "TeleLatino TV", { style: "h4", bold: true })]),
      { type: "Row", key: "headActions", gap: 8, positioned: { top: y, right: 56 }, children: [
        { type: "Stack", key: "searchHolder", w: 48, h: 48, radius: "full", background: "surface", children: [search3] },
        { type: "Stack", key: "filterHolder", w: 48, h: 48, radius: "full", background: "surface", children: [filter] }
      ] }
    );
  }
  const children = [];
  const pin = askPin(device) && !homeBusy(state);
  if (pin && !immersive) children.push(pinInvite());
  if (heroKids.length) children.push({ type: "Stack", key: "hero", ...slides.length ? { h: heroH } : {}, children: heroKids });
  if (pin && immersive) children.push(pinInvite());
  if (state.homeError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar el cat\xE1logo", titleEn: "Could not load the catalog", text: state.homeError });
    children.push({ type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" });
  } else if (!rows) {
    for (let i2 = 0; i2 < 3; i2++) children.push({ type: "Skeleton", key: "sk" + i2, shape: "card" });
  } else if (!rows.length) {
    children.push(t3("No hay t\xEDtulos por ahora", "No titles for now", { color: "muted" }));
  } else {
    const railOrLive = (r, size) => isLiveRow2(r) ? footballSection(r) : [titleRail(r, size)];
    children.push(...genreTiles(rows));
    children.push(...railOrLive(rows[0], "large"));
    children.push(...top10Rows(state.top10), ...picksRow(state.picks));
    for (const r of rows.slice(1)) children.push(...railOrLive(r, "medium"));
  }
  const body = { type: "SingleChildScrollView", children: [{ type: "Column", gap: 16, ...immersive ? { padding: { bottom: 32 } } : {}, children }] };
  return immersive ? { type: "Scaffold", immersive: true, body } : { type: "Scaffold", appBar: { ...bar2("TeleLatino TV", "TeleLatino TV", closeBtn), actions: [search3, filter] }, body };
}
var SPACING2 = [0, 4, 8, 12, 16, 24, 32, 48];
function teleHome(state, data, { immersive, insets, device, search: search3 }) {
  const top = Number(insets.top) || 0;
  const header = immersive ? [{
    type: "Row",
    key: "header",
    crossAxisAlignment: "center",
    padding: { top: SPACING2.find((v) => v >= top + 8) || 48, bottom: 12, start: 16, end: 48 },
    // end: el Close flotante de Kino
    children: [{ ...brand(), flex: 1 }, { ...search3, key: "teleSearch" }, menuButton]
  }] : [];
  const live = state.home.find(isLiveRow2);
  const body = telePage({
    data,
    matches: live ? live.items : [],
    country: state.country,
    en: lang() === "en",
    header,
    pin: askPin(device) && !homeBusy(state) ? LOGO : null,
    adults: adultsSupported(),
    goTitle,
    bottom: immersive ? SPACING2.find((v) => v >= (Number(insets.bottom) || 0) + 24) || 48 : 24
  });
  if (immersive) return { type: "Scaffold", immersive: true, body };
  return { type: "Scaffold", appBar: { ...bar2("TeleLatino", "TeleLatino", closeBtn), divider: false, title: brand(), actions: [search3, menuButton] }, body };
}
function genresPage(state) {
  return page(bar2("G\xE9neros", "Genres", backBtn), [...genreTiles(state.home).slice(1), ...top10Rows(state.top10), ...picksRow(state.picks)]);
}
var TMDB_BD = "https://image.tmdb.org/t/p/w780";
var TMDB_LG2 = "https://image.tmdb.org/t/p/w500";
var lgOf = (u) => typeof u === "string" && u.startsWith(TMDB_LG2 + "/") ? u.slice(TMDB_LG2.length) : void 0;
var lgField = (i2) => {
  const p = lgOf(i2.logo) || i2.lg || i2.kind !== "live" && cachedLogo(i2.id);
  return typeof p === "string" && p ? { lg: p } : {};
};
var TMDB_PS = "https://image.tmdb.org/t/p/w342";
var vRef = (i2) => `v:${i2.id}:${i2.kind === "series" ? 0 : 1}`;
var crestOf = (i2) => i2.crestB || i2.crestA || "";
function packItem(i2) {
  const { ref, poster, ...o } = i2;
  if (ref !== void 0 && (i2.kind === "live" || ref !== vRef(i2))) o.ref = ref;
  if (poster !== void 0 && !(i2.kind === "live" && poster === crestOf(i2) && poster.startsWith("https://")))
    o.poster = typeof poster === "string" && poster.startsWith(TMDB_PS + "/") ? poster.slice(TMDB_PS.length) : poster;
  return o;
}
function unpackItem(i2) {
  const o = { ...i2 };
  if (o.ref === void 0 && i2.kind !== "live") o.ref = vRef(i2);
  if (typeof o.poster === "string" && o.poster.startsWith("/")) o.poster = TMDB_PS + o.poster;
  if (o.poster === void 0 && i2.kind === "live" && crestOf(i2).startsWith("https://")) o.poster = crestOf(i2);
  return o;
}
var mapItems = (rows, f) => Array.isArray(rows) ? rows.map((r) => r && Array.isArray(r.items) ? { ...r, items: r.items.map(f) } : r) : rows;
var mapList = (l, f) => Array.isArray(l) ? l.map(f) : l;
var slimFeat = (f) => packItem({ id: f.id, ref: f.ref, title: f.title, kind: f.kind, year: f.year, ...f.score ? { score: f.score } : {}, genre: f.genre, backdrop: f.backdrop, ...lgField(f) });
var bdOf = (u) => typeof u !== "string" ? void 0 : u.startsWith(TMDB_BD + "/") ? u.slice(TMDB_BD.length) : u.length <= 120 ? u : void 0;
function slimHome(rows) {
  const pick = (r, key) => r.items.find((i2) => i2[key]);
  const anyBackdrop = rows.some((r) => pick(r, "backdrop"));
  const featured2 = [];
  for (const r of rows) {
    const key = anyBackdrop ? "backdrop" : "poster";
    const i2 = r.items.find((x2) => x2[key] && !featured2.some((f) => f.id === x2.id));
    if (i2 && featured2.length < 5) {
      featured2.push({
        id: i2.id,
        ref: i2.ref,
        title: i2.title,
        kind: i2.kind,
        year: i2.year,
        ...i2.score ? { score: i2.score } : {},
        backdrop: anyBackdrop ? i2.backdropLarge || i2.backdrop : i2.poster,
        genre: r.title,
        ...lgField(i2)
      });
    }
  }
  const seen = /* @__PURE__ */ new Set();
  const top10 = rows.flatMap((r) => r.items).filter((i2) => i2.score && i2.poster && !seen.has(i2.id) && seen.add(i2.id)).sort((a, b) => b.score - a.score).slice(0, 10).map((i2) => ({ id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, poster: i2.poster, score: i2.score, ...lgField(i2) }));
  const picks = [], used = new Set(featured2.map((f) => f.id));
  for (let n = 0; picks.length < 8 && rows.some((r) => n < r.items.length); n++) {
    for (const r of rows) {
      const i2 = r.items.filter((x2) => x2.backdrop && !used.has(x2.id))[0];
      if (i2 && picks.length < 8) {
        used.add(i2.id);
        picks.push({ id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, year: i2.year, genre: r.title, backdrop: i2.backdrop, ...lgField(i2) });
      }
    }
  }
  return {
    featured: featured2.map(packItem),
    top10: top10.map(packItem),
    picks: picks.map(packItem),
    home: rows.map((r) => ({
      id: r.id,
      title: r.title,
      titleEn: r.titleEn || r.title,
      ref: r.ref,
      img: (pick(r, "backdrop") || pick(r, "poster") || {})[pick(r, "backdrop") ? "backdrop" : "poster"] || "",
      items: r.items.slice(0, 15).map((i2) => ({
        id: i2.id,
        ref: i2.ref,
        title: i2.title,
        kind: i2.kind,
        poster: i2.poster,
        year: i2.year,
        ...lgField(i2),
        ...bdOf(i2.backdrop) ? { bd: bdOf(i2.backdrop) } : {},
        // el fondo de la cabecera de TV al enfocar; las tarjetas no lo usan
        ...i2.kind === "live" ? { teamA: i2.teamA, teamB: i2.teamB, crestA: i2.crestA, crestB: i2.crestB, ...i2.league ? { league: i2.league } : {}, state: i2.state, score: i2.score, start: i2.start } : {}
      })).map(packItem)
    }))
  };
}
var MAX_ART = 40;
var BATCH = 6;
var paint = (i2, a, hero) => {
  if (a.title) i2.title = esTitle(i2.title, a.title);
  if (a.poster) i2.poster = a.poster;
  if (a.backdrop) i2.backdrop = hero ? a.backdropLarge : a.backdrop;
  if (a.backdropLarge) i2.backdropLarge = a.backdropLarge;
};
async function enrichArt(rows, feat, tmdb = makeTmdb(), deadline = Date.now() + 9e3, maxFresh = MAX_ART) {
  const seen = /* @__PURE__ */ new Set(), todo = [];
  const add = (i2, hero) => {
    if (i2 && i2.id && i2.kind !== "live" && !seen.has(i2.id)) {
      seen.add(i2.id);
      todo.push({ i: i2, hero });
    }
  };
  feat.forEach((i2) => add(i2, true));
  rows.forEach((r) => add(r.items.find((i2) => i2.backdrop) || r.items.find((i2) => i2.poster), false));
  rows.forEach((r) => r.items.forEach((i2) => add(i2, false)));
  const fresh = [];
  for (const e of todo) {
    const c = cachedArt(e.i.id);
    if (c === void 0) fresh.push(e);
    else if (c) paint(e.i, c, e.hero);
  }
  let dirty = false, answered = 0;
  const cap = fresh.slice(0, maxFresh);
  for (let n = 0; n < cap.length && deadline - Date.now() > 2e3; n += BATCH) {
    await Promise.all(cap.slice(n, n + BATCH).map(async ({ i: i2, hero }) => {
      const a = await (tmdb.artRaw || tmdb.art).call(tmdb, { title: i2.title, year: i2.year, kind: i2.kind, imdb: i2.ids && i2.ids.imdb }, deadline).catch(() => void 0);
      if (a === void 0) return;
      answered++;
      rememberArt(i2.id, a);
      dirty = true;
      if (a) paint(i2, a, hero);
    }));
  }
  if (dirty) saveArt();
  return fresh.length - answered;
}
var TMDB_PER_ROUND = 8;
var TMDB_WINDOW_MS = 1e4;
var ENRICH_ROUNDS = 6;
async function enrichRound(state, key, p) {
  const list = state[key];
  if (!Array.isArray(list) || !list.length) return { state: { [p + "Pending"]: false } };
  if (state[p + "At"] && Date.now() - state[p + "At"] < TMDB_WINDOW_MS) return null;
  const items = list.map((i2) => ({ ...i2 }));
  const left = await enrichArt([{ items }], [], void 0, Date.now() + 9e3, TMDB_PER_ROUND).catch(() => 0);
  const round = (state[p + "Round"] || 0) + 1, more = left > 0 && round < ENRICH_ROUNDS;
  return { state: { [key]: fitList(state, key, items), [p + "Pending"]: more, [p + "Round"]: more ? round : 0, [p + "At"]: more ? Date.now() : 0 } };
}
async function logoRound(state, tmdb = makeTmdb()) {
  const p = "logoEnrich", home3 = state.home;
  if (!Array.isArray(home3) || !home3.length) return { state: { [p + "Pending"]: false } };
  if (state[p + "At"] && Date.now() - state[p + "At"] < TMDB_WINDOW_MS) return null;
  const seen = /* @__PURE__ */ new Set(), todo = [];
  const add = (i2) => {
    if (i2 && i2.id && !i2.lg && i2.kind !== "live" && !seen.has(i2.id)) {
      seen.add(i2.id);
      if (cachedLogo(i2.id) === void 0) todo.push(i2);
    }
  };
  (Array.isArray(state.featured) ? state.featured : []).forEach(add);
  home3.forEach((r) => add(r.items && r.items[0]));
  home3.forEach((r) => (r.items || []).forEach(add));
  const deadline = Date.now() + 9e3, cap = todo.slice(0, TMDB_PER_ROUND);
  let answered = 0;
  await Promise.all(cap.map(async (i2) => {
    try {
      let id = (cachedArt(i2.id) || {}).tmdbId;
      if (!id) {
        const a = await tmdb.artRaw({ title: i2.title, year: i2.year, kind: i2.kind, imdb: i2.ids && i2.ids.imdb }, deadline);
        if (a === void 0) return;
        rememberArt(i2.id, a);
        id = a && a.tmdbId;
      }
      const l = id ? await tmdb.logo({ tmdbId: id, kind: i2.kind }, deadline) : null;
      if (l === void 0) return;
      answered++;
      rememberLogo(i2.id, l);
    } catch (_) {
    }
  }));
  if (answered) {
    saveLogos();
    saveArt();
  }
  const paintLg = (i2) => ({ ...i2, ...lgField(i2) });
  const round = (state[p + "Round"] || 0) + 1, left = cap.length - answered + (todo.length - cap.length), more = left > 0 && round < ENRICH_ROUNDS;
  return { state: {
    home: home3.map((r) => ({ ...r, items: (r.items || []).map(paintLg) })),
    ...Array.isArray(state.featured) ? { featured: state.featured.map(paintLg) } : {},
    [p + "Pending"]: more,
    [p + "Round"]: more ? round : 0,
    [p + "At"]: more ? Date.now() : 0
  } };
}
var ENRICH_RESET = (p) => ({ [p + "Round"]: 0, [p + "At"]: 0 });
async function loadHome(deadline = Date.now() + 15e3, enrich2 = true, prev = null, hc = null) {
  try {
    if (hc) {
      const rows2 = hc.rows.map((r) => ({ ...r, items: r.items.map((i2) => ({ ...i2 })) }));
      return { ...slimHome(rows2), ...hc.featured.length ? { featured: hc.featured.map(slimFeat) } : {}, homeError: null, fromCache: true };
    }
    const [rows0, feat0] = await Promise.all([home(), featured().catch(() => [])]);
    const rows = rows0.map((r) => ({ ...r, items: r.items.map((i2) => ({ ...i2 })) }));
    const feat = feat0.map((i2) => ({ ...i2 }));
    const scores = new Map(rows.flatMap((r) => r.items).filter((i2) => i2.score).map((i2) => [i2.id, i2.score]));
    for (const f of feat) if (!f.score && scores.has(f.id)) f.score = scores.get(f.id);
    if (enrich2) await enrichArt(rows, feat, void 0, deadline).catch(() => {
    });
    const s = slimHome(rows);
    return { ...s, ...feat.length ? { featured: feat.map(slimFeat) } : {}, homeError: null, fromCache: false };
  } catch (e) {
    return { home: null, featured: null, top10: null, picks: null, fromCache: false, homeError: errorText(e), homeErrStatus: Number(e && e.status) || 0 };
  }
}
function settingsPage(a) {
  if (a.relay) {
    return page(bar2("Configuraci\xF3n", "Settings", backBtn), [
      {
        type: "MaterialBanner",
        role: "info",
        title: "Modo alterno activo",
        titleEn: "Alternate mode active",
        text: "TeleLatino TV est\xE1 usando el servidor alterno. Volver\xE1 al modo normal autom\xE1ticamente.",
        textEn: "TeleLatino TV is using the alternate server. It will return to normal mode automatically."
      },
      t3("TeleLatino TV \xB7 plugin de Kino", "TeleLatino TV \xB7 Kino plugin", { style: "caption", color: "muted", textAlign: "center" })
    ]);
  }
  const until = fmtPortalDay(a.memberUntil);
  const days = a.remainingDays;
  const membershipCard = days != null && days > 0 ? { type: "Card", key: "membership", radius: "large", background: "surface", children: [
    { type: "Column", padding: 16, gap: 12, children: [
      { type: "Row", mainAxisAlignment: "spaceBetween", children: [
        t3("Prueba gratis", "Free trial", { style: "caption", color: "muted" }),
        ...until ? [t3("hasta el " + until, "until " + until, { style: "caption", color: "muted" })] : []
      ] },
      { type: "Row", crossAxisAlignment: "end", gap: 8, children: [
        t3(String(days), String(days), { style: "hero", bold: true }),
        t3("d\xEDas restantes", "days left", { color: "muted" })
      ] },
      { type: "LinearProgressIndicator", key: "trialbar", value: Math.max(0, Math.min(1, days / 3)) }
    ] }
  ] } : {
    type: "MaterialBanner",
    role: "warning",
    title: "Prueba vencida",
    titleEn: "Trial expired",
    text: "Se acabaron los 3 d\xEDas de esta sesi\xF3n.",
    textEn: "This session's 3 days are over."
  };
  const children = [
    { type: "Card", key: "account", radius: "large", background: "surface", children: [
      { type: "Row", padding: 16, gap: 12, crossAxisAlignment: "center", children: [
        { type: "Image", key: "avatar", url: LOGO, aspect: "1:1", w: 48, h: 48, radius: "full", fit: "cover", alt: "", altEn: "" },
        { type: "Column", gap: 4, flex: 1, children: [
          t3("Sesi\xF3n an\xF3nima", "Anonymous session", { bold: true }),
          t3("TeleLatino TV", "TeleLatino TV", { style: "caption", color: "muted" })
        ] }
      ] }
    ] },
    membershipCard
  ];
  children.push(t3("TeleLatino TV \xB7 plugin de Kino", "TeleLatino TV \xB7 Kino plugin", { style: "caption", color: "muted", textAlign: "center" }));
  return page(bar2("Configuraci\xF3n", "Settings", backBtn), children);
}
var FACETS = [
  { id: "tags", es: "G\xE9nero", en: "Genre", list: (f) => f.genres },
  { id: "originalCountry", es: "Pa\xEDs", en: "Country", list: (f) => f.countries },
  { id: "year", es: "A\xF1o", en: "Year", list: (f) => f.years },
  { id: "audio", es: "Audio", en: "Audio", list: (f) => f.audios.map((a) => a.key) }
];
var NO_FILTER = { tags: "", year: "", audio: "", originalCountry: "" };
var facetLabel = (f, facets, v) => !v ? "Todos" : f.id === "audio" ? (facets.audios.find((a) => a.key === v) || { value: v }).value : v;
function filterPage(state) {
  const filter = { columnId: DEFAULT_SECTION, ...NO_FILTER, ...state.filter || {} };
  const facets = state.filterFacets;
  const sections = state.filterSections || [];
  const body = [];
  if (state.filterError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo filtrar", titleEn: "Could not filter", text: state.filterError });
  body.push({ type: "SingleChildScrollView", key: "fsections", direction: "horizontal", gap: 8, children: sections.map((s) => ({
    type: s.id === filter.columnId ? "ElevatedButton" : "TextButton",
    key: "sec-" + s.id,
    labelText: s.name,
    labelTextEn: s.name,
    onPressed: { event: "setSection", arg: String(s.id) }
  })) });
  if (facets && !(state.account && state.account.relay)) {
    body.push({ type: "GridView", key: "ffacets", columns: 2, gap: 8, children: FACETS.map((f) => ({
      type: "Card",
      key: "facet-" + f.id,
      radius: "large",
      background: "surfaceVariant",
      onTap: { event: "pickFacet", arg: f.id },
      children: [{ type: "Column", padding: 12, gap: 2, children: [
        t3(f.es, f.en, { style: "caption", color: "muted" }),
        t3(facetLabel(f, facets, filter[f.id]), facetLabel(f, facets, filter[f.id]), { bold: true, maxLines: 1 })
      ] }]
    })) });
    if (FACETS.some((f) => filter[f.id])) body.push({ type: "TextButton", key: "fclear", icon: "close", labelText: "Limpiar filtros", labelTextEn: "Clear filters", onPressed: "clearFilter" });
  }
  const res = state.filterResults;
  if (!res) body.push({ type: "Skeleton", key: "fload", lines: 4 });
  else if (!res.length) body.push(t3("Sin resultados con estos filtros", "No results for these filters", { color: "muted" }));
  else {
    const n = `${state.filterTotal || res.length} t\xEDtulos`;
    body.push(t3(n, n.replace("t\xEDtulos", "titles"), { style: "caption", color: "muted" }));
    body.push({ type: "titleGrid", key: "fres", items: res, columns: 3 });
  }
  const fTree = page(bar2("Filtrar", "Filter", backBtn), body);
  if (state.filterEnrichPending && Array.isArray(res) && res.length) fTree.every = { ms: 1200, event: "filterEnrich" };
  return fTree;
}
function filterPickPage(state, facetId) {
  const f = FACETS.find((x2) => x2.id === facetId);
  const facets = state.filterFacets;
  if (!f || !facets) return null;
  const cur = (state.filter || {})[f.id] || "";
  const opt = (v) => {
    const label = facetLabel(f, facets, v);
    return {
      type: "Card",
      key: "opt-" + (v || "all"),
      radius: "large",
      background: v === cur ? "primary" : "surfaceVariant",
      onTap: { event: "setFilter", arg: v },
      children: [{ type: "Column", padding: 12, children: [t3(label, label, { bold: v === cur, maxLines: 1 })] }]
    };
  };
  return page(bar2(f.es, f.en, backBtn), [{ type: "GridView", key: "fopts", columns: 2, gap: 8, children: ["", ...f.list(facets)].map(opt) }]);
}
async function runFilter(filter) {
  try {
    const r = await filterResults({ ...filter, language: "es" });
    const items = r.items.map((i2) => ({ ...i2 }));
    await enrichArt([{ items }], [], { artRaw: async () => void 0 }).catch(() => {
    });
    return { filter, filterResults: items, filterTotal: r.total, filterError: null, filterEnrichPending: items.length > 0, ...ENRICH_RESET("filterEnrich") };
  } catch (e) {
    return { filter, filterResults: [], filterTotal: 0, filterError: errorText(e) };
  }
}
function adultPage(state) {
  if (!adultsOpen()) return adultLockedPage();
  const cats = state.adultCats;
  const body = [];
  if (state.adultError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.adultError });
  body.push({ type: "textInput", key: "adultq", label: "Buscar en +18", hint: "Buscar en +18", onSubmit: "adultSearch" });
  const found = state.adultSearchItems;
  if (Array.isArray(found)) {
    body.push({ type: "TextButton", key: "aclear", icon: "close", labelText: "Limpiar b\xFAsqueda", labelTextEn: "Clear search", onPressed: "adultClear" });
    body.push(found.length ? { type: "titleGrid", key: "asearch", items: found, columns: 3 } : t3("Sin resultados", "No results", { color: "muted" }));
  } else if (!cats) body.push({ type: "Skeleton", key: "aload", lines: 4 });
  else body.push({ type: "GridView", key: "acats", columns: 2, gap: 8, children: cats.map((c) => {
    const label = t3(c.name, c.name, { style: "h4", bold: true, maxLines: 2, positioned: { left: 12, right: 12, bottom: 10 } });
    const kids = c.poster ? [
      { type: "Image", url: c.poster, fit: "cover", alt: c.name, altEn: c.name, positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
      { type: "Column", background: "surface", opacity: 0.6, children: [], positioned: { left: 0, top: 0, right: 0, bottom: 0 } },
      label
    ] : [label];
    return {
      type: "Card",
      key: "acat-" + c.id,
      flush: true,
      radius: "large",
      background: "surfaceVariant",
      onTap: { event: "openAdultCat", arg: c.id },
      children: [{ type: "Stack", h: 96, children: kids }]
    };
  }) });
  const out = page(bar2("Adulto +18", "Adult +18", backBtn), body);
  if (!state.adultCats && !Array.isArray(state.adultSearchItems)) out.every = { ms: 1e3, event: "adultLoad" };
  return out;
}
function adultCatPage(state, id, device) {
  if (!adultsOpen()) return adultLockedPage();
  const cat = (state.adultCats || []).find((c) => c.id === id) || { name: "Adulto +18" };
  const items = state.adultItems;
  const body = [];
  if (state.adultError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.adultError });
  if (!items) body.push({ type: "Skeleton", key: "aiload", lines: 4 });
  else if (!items.length) body.push(t3("Sin t\xEDtulos", "No titles", { color: "muted" }));
  else body.push({ type: "titleGrid", key: "adult-" + id, items, columns: device === "tv" ? 6 : 3, flex: 1 });
  return (items && items.length ? gridPage : page)(bar2(cat.name, cat.name, backBtn), body);
}
var OLD_ADULT_FLAG = "tltv:adultOk";
var forgetOldUnlock = () => {
  try {
    globalThis.kino?.storage?.remove?.(OLD_ADULT_FLAG);
  } catch (_) {
  }
};
var UNLOCK = { go: { adultUnlock: true } };
function adultLockedPage() {
  return page(bar2("Adulto +18", "Adult +18", backBtn), [
    {
      type: "MaterialBanner",
      key: "adultLocked",
      role: "info",
      title: "Contenido +18 bloqueado",
      titleEn: "18+ content locked",
      text: "Desbloqu\xE9alo con el c\xF3digo +18 de Kino para entrar.",
      textEn: "Unlock it with Kino's 18+ code to enter."
    },
    { type: "ElevatedButton", key: "adultUnlockBtn", icon: "lock", labelText: "Desbloquear", labelTextEn: "Unlock", onPressed: UNLOCK }
  ]);
}
async function screen2(args) {
  noteAdults(args);
  const st = args.state;
  const tree = await screenTree(st ? { ...args, state: { ...st, home: mapItems(st.home, unpackItem), featured: mapList(st.featured, unpackItem), top10: mapList(st.top10, unpackItem), picks: mapList(st.picks, unpackItem) } } : args);
  if (args.state && args.state.bgLoad && tree && !tree.every) tree.every = { ms: 1200, event: "bgLoad" };
  return tree;
}
async function screenTree({ state: full, route, caps: caps2, insets, device, size }) {
  const state = Array.isArray(full?.home) ? { ...full, home: oneGroupRows(full.home) } : full;
  if (route && route.name === "settings" && state.account) return settingsPage(state.account);
  if (route && route.name === "filtrar" && state.account) return filterPage(state);
  if (route && route.name === "filterPick" && state.account) {
    const p = filterPickPage(state, route.params && route.params.facet);
    if (p) return p;
  }
  if (route && route.name === "adultos" && state.account) return adultPage(state);
  if (route && route.name === "adultos-cat" && state.account) return adultCatPage(state, route.params && route.params.id, device);
  if (route && route.name === "generos" && Array.isArray(state.home)) return genresPage(state);
  if (route && route.name === "category" && Array.isArray(state.home)) {
    const id = route.params && route.params.id;
    const row = state.home.find((r) => r.id === id);
    const head = row ? [row.title, row.titleEn || row.title] : ["", ""];
    if (state.catId === id) {
      const body = [];
      if (state.catError) body.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar", titleEn: "Could not load", text: state.catError });
      if (state.catItems == null) body.push({ type: "Skeleton", key: "catload", lines: 4 });
      else if (!state.catItems.length) body.push(t3("Sin t\xEDtulos", "No titles", { color: "muted" }));
      else body.push({ type: "titleGrid", key: "cat-" + id, items: state.catItems, columns: device === "tv" ? 6 : 3, flex: 1, onEndReached: { event: "catMore" }, loadingMore: !!state.catLoading, done: !state.catNext });
      if (state.catNext && state.catItems && state.catItems.length) body.push({ type: "Text", key: "catMoreHint", text: "Cargando m\xE1s contenido\u2026", textEn: "Loading more\u2026", style: "caption", color: "muted", textAlign: "center" });
      const catTree = gridPage(bar2(head[0], head[1], backBtn), body);
      if (state.catEnrichPending && Array.isArray(state.catItems) && state.catItems.length) catTree.every = { ms: 1200, event: "catEnrich" };
      return catTree;
    }
    if (row) return page(
      bar2(head[0], head[1], backBtn),
      // fallback: sin ref (fila en vivo) o datos viejos
      [{ type: "titleGrid", key: "cat-" + row.id, items: row.items, columns: device === "tv" ? 6 : 3 }]
    );
  }
  if (state.welcomed === false && (!route || route.name === "main")) return paywallView({ device, caps: caps2, insets, size, busy: !state.ready || !!state.bgLoad });
  if (!state.ready && state.welcomed === void 0 && !isWelcomed() && (!route || route.name === "main")) return paywallView({ device, caps: caps2, insets, size, busy: true });
  if (state.constsError) return constsPage(state.constsError);
  if (!state.ready) return page(bar2("TeleLatino TV", "TeleLatino TV", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  if (state.loadError) {
    return page(bar2("TeleLatino TV", "TeleLatino TV", closeBtn), [
      { type: "MaterialBanner", role: "error", title: "Sin conexi\xF3n con TeleLatino", titleEn: "Cannot reach TeleLatino", text: state.loadError },
      { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" }
    ]);
  }
  if (!state.account) return page(bar2("TeleLatino TV", "TeleLatino TV", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  const capList = Array.isArray(caps2) ? caps2 : [];
  const tvData = device === "tv" && !state.homeError && state.home?.length ? readTele() : null;
  const tree = device === "tv" ? tvMain({ state, caps: capList, insets: insets || {} }, {
    footballSection,
    filterPage,
    tele: tvData && { data: tvData, matches: full.home.find(isLiveRow2)?.items || [], en: lang() === "en" }
  }) : homePage(state, capList, insets || {}, device, full.home);
  if (tree.every) {
  } else if (state.livePending) tree.every = { ms: 1500, event: "liveLoad" };
  else if (state.homeRefreshPending && Array.isArray(state.home)) tree.every = { ms: 1500, event: "homeRefresh" };
  else if (state.enrichPending) tree.every = { ms: 1500, event: "enrich" };
  else if (state.telePending && Array.isArray(state.home)) tree.every = { ms: 1500, event: "teleLoad" };
  else if (device === "tv" && !tvData && capList.includes("focusLogo") && capList.includes("focusDetails") && state.logoEnrichPending !== false && (!state.tvSection || state.tvSection === "home") && Array.isArray(state.home) && state.home.length) tree.every = { ms: 1200, event: "logoEnrich" };
  return tree;
}
var CONSTS_MSG = {
  not_member: ["TeleLatino TV solo funciona para miembros del grupo de Kino en Telegram.", "TeleLatino TV only works for members of Kino's Telegram group."],
  not_available: ["Valida tu Telegram en Kino para activar TeleLatino TV.", "Validate your Telegram in Kino to activate TeleLatino TV."],
  region: ["TeleLatino TV no est\xE1 disponible en tu regi\xF3n.", "TeleLatino TV is not available in your region."],
  update_kino: ["Actualiza Kino para seguir usando TeleLatino TV.", "Update Kino to keep using TeleLatino TV."],
  // respaldo: constsPage manda este código a updateKinoView() (página completa)
  session_expired: ["La sesi\xF3n venci\xF3. Pulsa Reintentar para reconectarte.", "The session expired. Tap Retry to reconnect."]
};
function constsPage(code) {
  if (code === "update_kino") return updateKinoView();
  const m = CONSTS_MSG[code] || ["No se pudo activar TeleLatino TV. Reintenta.", "Could not activate TeleLatino TV. Retry."];
  return page(bar2("TeleLatino", "TeleLatino", closeBtn), [
    { type: "MaterialBanner", role: "warning", title: "TeleLatino TV no est\xE1 activo", titleEn: "TeleLatino TV is not active", text: m[0], textEn: m[1] },
    { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" }
  ]);
}
function errorText(e) {
  if (e && e.relayOnly) return lang() === "en" ? "This section isn't available in alternate mode." : "Esta secci\xF3n no est\xE1 disponible en el modo alterno.";
  if (e && typeof e.userMessage === "string" && e.userMessage) return e.userMessage;
  if (e instanceof PortalError) return "El portal respondi\xF3: " + String(e.message || "error");
  return "No se pudo conectar con TeleLatino. Revisa tu internet e int\xE9ntalo otra vez.";
}
async function relayBlock(hint, homeStatus = 0) {
  if (notMemberActive()) return "not_member";
  if (kinoTooOld()) return "update_kino";
  if (homeStatus === 451) return "region";
  if (homeStatus === 401) return "session_expired";
  if (!await currentBearer()) {
    const b = hint || "unavailable";
    if (b === "unavailable") clearRelayMode();
    return b;
  }
  return "";
}
var HOME_SNAP_KEY = "homeSnap";
var HOME_SNAP_TTL_MS = 2 * 3600 * 1e3;
var HOME_SNAP_MAX = 80 * 1024;
function readHomeSnap() {
  try {
    const raw = globalThis.kino.storage.get(HOME_SNAP_KEY);
    const s = typeof raw === "string" ? JSON.parse(raw) : raw;
    return (s.v === 1 || s.v === 2) && Number.isFinite(s.at) && Array.isArray(s.home) && s.home.length && Array.isArray(s.featured) ? { ...s, home: mapItems(s.home, packItem), featured: s.featured.map(slimFeat) } : null;
  } catch (_) {
    return null;
  }
}
function writeHomeSnap(h) {
  try {
    if (!Array.isArray(h.home) || !h.home.length) return;
    const txt = JSON.stringify({ v: 2, at: Date.now(), home: h.home, featured: h.featured || [] });
    if (txt.length <= HOME_SNAP_MAX) globalThis.kino.storage.set(HOME_SNAP_KEY, txt);
  } catch (_) {
  }
}
async function prefetchHomeSnap() {
  try {
    const sn = readHomeSnap();
    if (sn && Date.now() - sn.at < HOME_SNAP_TTL_MS) return false;
    const [hc] = await Promise.all([fetchHomeCache(), refreshTele()]);
    if (!hc) return false;
    const h = await loadHome(Date.now() + 8e3, false, null, hc);
    if (h.homeError || !Array.isArray(h.home) || !h.home.length) return false;
    writeHomeSnap(h);
    return true;
  } catch (_) {
    return false;
  }
}
async function load2(hint, { snap: snap2 = false, direct = false } = {}) {
  const deadline = Date.now() + 15e3;
  try {
    const sn = snap2 ? readHomeSnap() : null;
    const [c, hc] = await Promise.all([connect({ direct }), sn ? null : fetchHomeCache()]);
    const stale2 = !!sn && !(Date.now() - sn.at < HOME_SNAP_TTL_MS), pend = { homeRefreshPending: stale2, telePending: teleStale() };
    const loadH = async () => sn ? { home: sn.home, featured: sn.featured, homeError: null, fromCache: true } : loadHome(deadline, false, null, hc);
    if (c.relay) {
      const h = await (typeof hint === "function" ? hint() : hint);
      const pre = await relayBlock(h);
      if (pre) return { state: { ready: true, account: null, constsError: pre } };
      const home4 = await loadH();
      const post = await relayBlock(h, home4.homeErrStatus);
      if (post) return { state: { ready: true, account: null, constsError: post } };
      if (!sn) writeHomeSnap(home4);
      return { state: { ready: true, account: { relay: true }, ...home4, ...pend, enrichPending: !home4.fromCache && Array.isArray(home4.home) && home4.home.length > 0, livePending: !!home4.fromCache && Array.isArray(home4.home) && home4.home.length > 0 } };
    }
    const home3 = await loadH();
    const ok = Array.isArray(home3.home) && home3.home.length > 0;
    if (ok && !sn) writeHomeSnap(home3);
    return { state: { ready: true, account: c.sess.meta, ...home3, ...pend, enrichPending: ok && !home3.fromCache, livePending: ok && !!home3.fromCache } };
  } catch (e) {
    return { state: { ready: true, account: null, loadError: errorText(e) } };
  }
}
async function enrichTick(state = {}, device) {
  const r = await loadHome(Date.now() + 15e3, true, state.home);
  if (r.homeError || !Array.isArray(r.home) || !r.home.length) return { state: { enrichPending: false } };
  writeHomeSnap(r);
  const agenda = !wholeAgenda(device) ? null : (await liveTick({ home: r.home }, device)).state;
  return { state: { ...r, ...agenda, enrichPending: false } };
}
async function homeRefreshTick(state = {}) {
  const off = { homeRefreshPending: false };
  try {
    const r = await loadHome(Date.now() + 15e3, false, state.home, await fetchHomeCache());
    if (r.homeError || !Array.isArray(r.home) || !r.home.length) return { state: off };
    writeHomeSnap(r);
    const live = (Array.isArray(state.home) ? state.home : []).find((x2) => x2.id === "en-vivo-ahora");
    return { state: { ...off, home: live ? [live, ...r.home.filter((x2) => x2.id !== live.id)] : r.home, featured: r.featured, fromCache: r.fromCache, enrichPending: !r.fromCache } };
  } catch (_) {
    return { state: off };
  }
}
var LIVE_SHOW_MS = 15 * 60 * 1e3;
var wholeAgenda = (device) => device !== "tv" || !!readTele();
function withCachedLive(st, device) {
  if (!st || !st.livePending || !Array.isArray(st.home) || st.home.some((r) => r.id === "en-vivo-ahora")) return st;
  const cached = readLiveCache(LIVE_SHOW_MS);
  const row = liveRow(wholeAgenda(device) ? cached : oneGroup(cached));
  return row ? { ...st, home: [slimHome([row]).home[0], ...st.home] } : st;
}
async function liveTick(state, device) {
  const done = { livePending: false };
  try {
    const t0 = Date.now();
    await getSession().catch(() => null);
    const t1 = Date.now();
    const live = (await liveNow({ all: wholeAgenda(device) })).map((i2) => ({ ...i2, kind: "live" })).slice(0, 15);
    try {
      kino.log(`info: live: sesion ${t1 - t0} ms, programacion ${Date.now() - t1} ms, ${live.length} partidos`);
    } catch (_) {
    }
    writeLiveCache(live);
    const row = liveRow(live);
    if (!row || !Array.isArray(state.home)) return { state: done };
    return { state: { ...done, home: [slimHome([row]).home[0], ...state.home.filter((r) => r.id !== row.id)] } };
  } catch (_) {
    return { state: done };
  }
}
var OPEN_MINT_MS = 17e3;
var RELOAD_LATE_MS = 8e3;
function fitHome(prev, out) {
  if (!out || !out.state || !Array.isArray(out.state.home)) return out;
  const size = (home4) => utf8Encode(JSON.stringify({ ...prev, ...out.state, home: home4 })).length;
  let home3 = out.state.home;
  while (home3.filter((r) => !isLiveRow2(r)).length > 1 && size(home3) > STATE_BUDGET) {
    const last = home3.map(isLiveRow2).lastIndexOf(false);
    home3 = home3.filter((_, k) => k !== last);
  }
  if (home3 === out.state.home) return out;
  try {
    kino.log(`info: estado: ${out.state.home.length - home3.length} filas fuera por el tope de ${STATE_BUDGET} B`);
  } catch (_) {
  }
  return { ...out, state: { ...out.state, home: home3 } };
}
async function screenEvent(ev) {
  noteAdults(ev);
  return fitHome(ev.state || {}, await screenEventRaw(ev));
}
async function screenEventRaw({ name, value, arg, state = {}, route, device }) {
  if (name === "nav" && typeof value === "string") return screenEvent({ name: "nav." + value, value, arg, state, route, device });
  const nav = navSection(name);
  if (nav) return navEvent(nav, state, { explore: () => screenEvent({ name: "toFilter", state }), errorText });
  switch (name) {
    case "secMore":
      return secMore(state);
    case "open":
    case "retry": {
      const retry = name === "retry", t0 = Date.now();
      const rawBlob = () => {
        try {
          return JSON.stringify(globalThis.kino.storage.get("tltv:consts"));
        } catch (_) {
          return null;
        }
      };
      const welcomed = isWelcomed();
      const done = (out2) => {
        const w = isWelcomed();
        return { ...out2, state: { ...withCachedLive(out2.state, device), welcomed: w, constsError: out2.state.constsError || null, bgLoad: false }, ...w ? {} : { focus: "pwEnter" } };
      };
      const failed = (o) => !!(o.state.loadError || o.state.homeError || o.state.constsError);
      let lazy = null;
      const mint = () => lazy || (lazy = mintOnOpen({ force: retry, deadline: t0 + OPEN_MINT_MS }).then((m) => m.block));
      const wantMint = () => {
        try {
          return !!relayMode() || globalThis.kino.config.get("contributeSeeds") !== false;
        } catch (_) {
          return true;
        }
      };
      const minting = wantMint() ? mint() : null, hint = minting || mint;
      if (hasConsts()) {
        const before = rawBlob();
        const skipVault = !retry && constsFresh();
        const [, out2] = await Promise.all([skipVault ? null : refreshConsts(), load2(hint, { snap: !retry, direct: retry }), minting]);
        if (failed(out2) && skipVault && Date.now() - t0 <= RELOAD_LATE_MS) await refreshConsts();
        if (failed(out2) && rawBlob() !== before && Date.now() - t0 <= RELOAD_LATE_MS) {
          resetSession();
          return done(await load2(hint, { snap: !retry, direct: true }));
        }
        return done(out2);
      }
      const r = await refreshConsts();
      if (!r.ok) {
        await minting;
        return { state: { ready: true, welcomed, account: null, constsError: r.code || "unavailable", bgLoad: false }, ...welcomed ? {} : { focus: "pwEnter" } };
      }
      const [out] = await Promise.all([load2(hint, { snap: !retry, direct: retry }), minting]);
      return done(out);
    }
    case "bgLoad": {
      if (!state.bgLoad) return null;
      const out = await load2(state.mintBlock, { snap: true });
      return { state: { ...out.state, constsError: out.state.constsError || null, bgLoad: false, mintBlock: null } };
    }
    case "enrich":
      return enrichTick(state, device);
    case "homeRefresh":
      return state.homeRefreshPending && state.welcomed !== false ? homeRefreshTick(state) : null;
    case "pwEnter":
      markWelcomed();
      return { state: { welcomed: true } };
    case "pinYes":
    case "pinNo":
      try {
        globalThis.kino.storage.set(PIN_KEY, "1");
      } catch {
      }
      return name === "pinYes" ? { state: { pinDone: 1 }, go: { addShortcut: true } } : { state: { pinDone: 1 } };
    // un estado nuevo redibuja sin la tarjeta
    case "logoEnrich":
      return logoRound(state);
    case "liveLoad":
      return liveTick(state, device);
    case "teleLoad":
      await refreshTele();
      return { state: { telePending: false, ...device === "tv" && readTele() ? { livePending: true } : {} } };
    case "teleHero":
      return { state: { teleHero: Number(arg ?? value) || 0 } };
    case "country": {
      const country = String(arg ?? value ?? "");
      return COUNTRIES.includes(country) ? { state: { country } } : null;
    }
    case "toGenres":
      return { route: { push: "generos" } };
    case "catEnrich":
      return enrichRound(state, "catItems", "catEnrich");
    case "filterEnrich":
      return enrichRound(state, "filterResults", "filterEnrich");
    case "pwKofi":
      return { go: { url: { href: KOFI, title: "TeleLatino" } } };
    case "pwCafecito":
      return { go: { url: { href: CAFECITO, title: "TeleLatino" } } };
    case "back":
      return { route: { pop: true } };
    case "openGenre": {
      const id = arg ?? value;
      const route2 = { push: "category", params: { id } };
      const row = (Array.isArray(state.home) ? state.home : []).find((r) => r.id === id);
      if (!row || !row.ref) return { route: route2 };
      try {
        const { items, next } = await browse(row.ref);
        return { route: route2, state: { catId: id, catItems: items, catNext: next || null, catError: null, catEnrichPending: Array.isArray(items) && items.length > 0, ...ENRICH_RESET("catEnrich") } };
      } catch (e) {
        return { route: route2, state: { catId: id, catItems: null, catNext: null, catError: errorText(e) } };
      }
    }
    case "catMore": {
      const id = state.catId, row = (Array.isArray(state.home) ? state.home : []).find((r) => r.id === id);
      if (!row || !row.ref || !state.catNext) return null;
      try {
        const { items, next } = await browse(row.ref, state.catNext);
        const seen = new Set((state.catItems || []).map((i2) => i2.id));
        const fresh = items.filter((i2) => !seen.has(i2.id));
        return { state: { catItems: fitList(state, "catItems", [...state.catItems || [], ...fresh]), catNext: next || null, catEnrichPending: true, ...ENRICH_RESET("catEnrich") } };
      } catch (_) {
        return { state: { catNext: null } };
      }
    }
    case "toFilter": {
      if (state.filterFacets && state.filterResults) return { route: { push: "filtrar" } };
      const filter = { columnId: DEFAULT_SECTION, ...NO_FILTER };
      const [secs, facets, res] = await Promise.all([filterSections().catch(() => []), filterFacets().catch(() => null), runFilter(filter)]);
      return { route: { push: "filtrar" }, state: { ...res, filterSections: secs, filterFacets: facets || { genres: [], countries: [], years: [], audios: [] } } };
    }
    case "pickFacet":
      return { route: { push: "filterPick", params: { facet: arg ?? value } } };
    case "setFilter": {
      const facet = route && route.params && route.params.facet;
      if (!FACETS.some((f) => f.id === facet)) return null;
      return { route: { pop: true }, state: await runFilter({ ...state.filter, [facet]: String(arg ?? value ?? "") }) };
    }
    case "setSection": {
      const id = Number(arg ?? value);
      if (!id) return null;
      return { state: await runFilter({ ...NO_FILTER, ...state.filter, columnId: id }) };
    }
    case "clearFilter":
      return { state: await runFilter({ ...NO_FILTER, columnId: (state.filter || {}).columnId || DEFAULT_SECTION }) };
    case "toAdult":
    case "adultUnlock": {
      forgetOldUnlock();
      if (!adultsSupported()) return null;
      if (!adultsOpen()) return { dialog: {
        title: "Contenido para adultos",
        titleEn: "Adult content",
        body: "Est\xE1 bloqueado. Desbloqu\xE9alo con el c\xF3digo +18 de Kino para entrar.",
        bodyEn: "It's locked. Unlock it with Kino's 18+ code to enter.",
        buttons: [
          { label: "Desbloquear", labelEn: "Unlock", event: "adultGate", variant: "primary" },
          { label: "Cancelar", labelEn: "Cancel", variant: "text" }
        ]
      } };
      if (state.adultCats) return { route: { push: "adultos" } };
      try {
        return { route: { push: "adultos" }, state: { adultCats: await adultCategories(), adultError: null } };
      } catch (e) {
        return { route: { push: "adultos" }, state: { adultCats: [], adultError: errorText(e) } };
      }
    }
    case "adultGate":
      return adultsOpen() ? { route: { push: "adultos" } } : { route: { push: "adultos" }, ...UNLOCK };
    case "adultLoad": {
      if (!adultsOpen() || state.adultCats) return null;
      try {
        return { state: { adultCats: await adultCategories(), adultError: null } };
      } catch (e) {
        return { state: { adultCats: [], adultError: errorText(e) } };
      }
    }
    case "adultSearch": {
      if (!adultsOpen()) return null;
      const q = String((typeof value === "string" ? value : arg) ?? (state.inputs || {}).adultq ?? "").trim();
      if (!q) return null;
      try {
        return { state: { adultSearchItems: (await adultSearch(q)).items, adultError: null } };
      } catch (e) {
        return { state: { adultSearchItems: [], adultError: errorText(e) } };
      }
    }
    case "adultClear":
      return { state: { adultSearchItems: null, adultError: null } };
    case "openAdultCat": {
      const id = String(arg ?? value ?? "");
      if (!id || !adultsOpen()) return null;
      const route2 = { push: "adultos-cat", params: { id } };
      try {
        return { route: route2, state: { adultItems: (await adultTitles(id)).items, adultError: null } };
      } catch (e) {
        return { route: route2, state: { adultItems: [], adultError: errorText(e) } };
      }
    }
    case "toSettings":
      return { route: { push: "settings" } };
    default:
      return null;
  }
}

// src/catalog.js
function withCachedArt(items) {
  for (const i2 of items) {
    const a = i2 && i2.kind !== "live" && i2.id ? cachedArt(i2.id) : null;
    if (!a) continue;
    if (a.title) i2.title = esTitle(i2.title, a.title);
    if (a.poster) i2.poster = a.poster;
    if (a.backdrop) i2.backdrop = a.backdrop;
  }
  return items;
}
var PAGE_SIZE3 = 25;
var https = (u) => typeof u === "string" && u.startsWith("http://") ? "https://" + u.slice(7) : u || "";
function posterFrom(list) {
  if (!Array.isArray(list)) return "";
  const by = (t4) => list.find((p) => p && p.fileType === t4 && p.fileUrl);
  return https((by("poster") || by("icon") || list.find((p) => p && p.fileUrl) || {}).fileUrl);
}
var IMDB_ID2 = /^tt\d{5,10}$/;
function detailInfo(a) {
  const x2 = a || {};
  const out = {};
  if (x2.name) out.title = String(x2.name);
  const poster = posterFrom(x2.posterList);
  if (poster) out.poster = poster;
  const stage2 = Array.isArray(x2.posterList) && x2.posterList.find((p) => p && p.fileType === "stage" && p.fileUrl);
  if (stage2) out.backdrop = https(stage2.fileUrl);
  if (x2.description) out.overview = String(x2.description);
  const year = String(x2.releaseTime || "").slice(0, 4);
  if (/^\d{4}$/.test(year)) out.year = year;
  const rating = Number(x2.score);
  if (Number.isFinite(rating) && rating > 0 && rating <= 10) out.rating = rating;
  const genres = String(x2.tags || "").split(",").map((g) => g.trim()).filter((g) => g && g.length <= 30).slice(0, 5);
  if (genres.length) out.genres = genres;
  const hms = /^(\d+):(\d{2}):(\d{2})$/.exec(String(x2.duration || ""));
  const minutes = hms ? Number(hms[1]) * 60 + Number(hms[2]) : 0;
  if (minutes >= 1 && minutes <= 1e3) out.runtimeMinutes = minutes;
  const imdb = String(x2.keyWords || "").trim();
  if (IMDB_ID2.test(imdb)) out.ids = { imdb };
  return out;
}
async function withTmdbArt(info) {
  if (info && info.ids && info.ids.imdb) {
    const a = await makeTmdb().art({ imdb: info.ids.imdb, kind: "movie" }, Date.now() + 5e3).catch(() => null);
    if (a) {
      if (a.title) info.title = esTitle(info.title, a.title);
      if (a.poster) info.poster = a.poster;
      if (a.backdropLarge) info.backdrop = a.backdropLarge;
    }
  }
  return info;
}
async function itemAsset(contentId, type, { fetchImpl } = {}) {
  if (inRelay()) return relayAsset(contentId, type);
  const ans = await withAuth(
    (sess) => call(sess, "v4/getItemData", { contentId, language: "en", sortType: "", type }, { fetchImpl }),
    { fetchImpl }
  );
  return ans?.data?.assetData;
}
async function details(ref, { fetchImpl } = {}) {
  if (inRelay()) return withTmdbArt(await relayDetails(ref));
  try {
    const d = decodeRef(ref);
    if (d.kind !== "item" || d.type !== "1" || !d.contentId) return null;
    const info = await withTmdbArt(detailInfo(await itemAsset(d.contentId, "1", { fetchImpl })));
    return Object.keys(info).length ? info : null;
  } catch (_) {
    return null;
  }
}
function mapResource(r) {
  const x2 = r || {};
  const id = x2.contentId || x2.id;
  const sf = x2.seriesFlag;
  const isSeries = sf !== void 0 && sf !== null && sf !== 0 && sf !== "0" && sf !== false && sf !== "false" && sf !== "" || String(x2.type) === "0" || x2.programType === "series";
  const kind = isSeries ? "series" : "movie";
  const stage2 = Array.isArray(x2.posterList) && x2.posterList.find((p) => p && p.fileType === "stage" && p.fileUrl);
  const score2 = Number(x2.score);
  return {
    id: id == null ? id : String(id),
    ref: itemRef(id, kind === "series" ? "0" : "1"),
    title: x2.name || x2.title || "",
    kind,
    poster: https(x2.imgUrl || x2.posterUrl || x2.cover || x2.verticalImg || posterFrom(x2.posterList)),
    year: x2.year || x2.releaseYear || String(x2.releaseTime || "").slice(0, 4),
    overview: x2.description || x2.intro || "",
    backdrop: stage2 ? https(stage2.fileUrl) : "",
    ...IMDB_ID2.test(String(x2.keyWords || "").trim()) ? { ids: { imdb: String(x2.keyWords).trim() } } : {},
    ...Number.isFinite(score2) && score2 > 0 && score2 <= 10 ? { score: score2 } : {}
  };
}
function bucketList(b) {
  const list = b?.list || b?.assetList || b?.resourceList;
  return Array.isArray(list) ? list : [];
}
function rawList(ans) {
  return bucketList(ans?.data?.resourceResult);
}
function searchList(ans) {
  const d = ans?.data || {};
  const seen = /* @__PURE__ */ new Set();
  return ["resourceResult", "programResult", "seriesResult"].flatMap((k) => bucketList(d[k])).filter((x2) => {
    const id = x2 && (x2.contentId ?? x2.id);
    if (id == null || seen.has(String(id))) return id == null;
    seen.add(String(id));
    return true;
  });
}
function extractList(list) {
  const items = list.map(mapResource).filter((i2) => i2.id);
  return withCachedArt(collapseSeasons(items, (it) => ({ title: it.title, series: it.kind === "series" })).map(
    (it) => it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it
  ));
}
async function searchPage(value, page2, fetchImpl) {
  const ans = await withAuth(
    (sess) => call(
      sess,
      "searchResourceOrPerson",
      { value, type: "4", pageNum: page2, pageSize: PAGE_SIZE3 },
      { fetchImpl }
    ),
    { fetchImpl }
  );
  const list = rawList(ans);
  return { items: extractList(page2 === 1 ? searchList(ans) : list), full: list.length === PAGE_SIZE3 };
}
async function search(query, { fetchImpl } = {}) {
  if (inRelay()) return withCachedArt(await relaySearch(query));
  if (!hasSession()) return [];
  return (await searchPage(query, 1, fetchImpl)).items;
}
async function categories({ fetchImpl } = {}) {
  if (!hasSession()) return [];
  const ans = await withAuth(
    (sess) => call(sess, "v3/filterGenre", { language: "en" }, { fetchImpl }),
    { fetchImpl }
  );
  const tags = ans?.data?.tags;
  return Array.isArray(tags) ? tags.map((t4) => ({ id: t4, title: t4 })) : [];
}
async function shelveData(columnId, page2, fetchImpl) {
  const ans = await withAuth(
    (sess) => call(sess, "v3/getShelveData", { columnId: Number(columnId), columnType: "2", encryptVersion: 0, pageNum: page2, pageSize: PAGE_SIZE3 }, { fetchImpl }),
    { fetchImpl }
  );
  const d = ans?.data || {};
  const list = Array.isArray(d.assetList) ? d.assetList : [];
  const items = withCachedArt(list.map(mapResource).filter((i2) => i2.id).map((it) => it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it));
  return { items, full: list.length === PAGE_SIZE3 };
}
async function browse(ref, cursor, { fetchImpl } = {}) {
  if (inRelay()) {
    const r = await relayBrowse(typeof ref === "string" && ref.startsWith("filter:") ? shelfRef(ref.split(":")[1]) : ref, cursor);
    withCachedArt(r && r.items || []);
    return r;
  }
  if (!hasSession()) return { items: [] };
  const page2 = Math.max(1, parseInt(cursor || "1", 10) || 1);
  if (typeof ref === "string" && ref.startsWith("filter:")) {
    const [, cid, year = "", tags = ""] = ref.split(":");
    const { items: items2, total } = await filterResults({ columnId: Number(cid), year, tags, page: page2 }, { fetchImpl });
    return items2.length && page2 * PAGE_SIZE < total ? { items: items2, next: String(page2 + 1) } : { items: items2 };
  }
  const d = decodeRef(ref);
  if (d.kind === "shelf" && d.columnId) {
    const { items: items2, full: full2 } = await shelveData(d.columnId, page2, fetchImpl);
    return full2 ? { items: items2, next: String(page2 + 1) } : { items: items2 };
  }
  const genre = d.kind === "category" ? d.name : typeof ref === "string" ? ref : ref?.id || ref?.genre;
  const { items, full } = await searchPage(genre, page2, fetchImpl);
  return full ? { items, next: String(page2 + 1) } : { items };
}
var GENRE_ES = {
  Action: "Acci\xF3n",
  Drama: "Drama",
  Adventure: "Aventura",
  Crime: "Crimen",
  "Sci-Fi": "Ciencia ficci\xF3n",
  Cartoon: "Animados",
  Comedy: "Comedia",
  Horror: "Terror",
  Romance: "Romance",
  Thriller: "Suspenso",
  Documentary: "Documental",
  Animation: "Animaci\xF3n",
  Family: "Familia",
  Fantasy: "Fantas\xEDa",
  War: "Guerra",
  Western: "Western",
  Mystery: "Misterio",
  Music: "M\xFAsica",
  History: "Historia",
  Biography: "Biograf\xEDa",
  Sport: "Deporte",
  Musical: "Musical",
  News: "Noticias",
  Reality: "Reality",
  Kids: "Infantil"
};
var genreEs = (en) => GENRE_ES[en] || en;
async function homeByGenres({ fetchImpl } = {}) {
  const cats = (await categories({ fetchImpl })).slice(0, 6);
  const rows = await Promise.all(cats.map(async (cat, i2) => {
    try {
      const ref = catRef(cat.id);
      const { items } = await browse(ref, null, { fetchImpl });
      const id = String(cat.id).replace(/[^A-Za-z0-9._~-]/g, "_").slice(0, 128) || "row" + i2;
      return items.length ? { id, title: genreEs(cat.title), titleEn: cat.title, ref, items: items.slice(0, 20) } : null;
    } catch (_) {
      return null;
    }
  }));
  return rows.filter(Boolean);
}
async function section(columnCode, { fetchImpl } = {}) {
  const ans = await withAuth(
    (sess) => call(sess, "getNextColumns", { columnCode, pageNum: 1, pageSize: 10, version: "" }, { fetchImpl }),
    { fetchImpl }
  );
  const l = ans?.data?.recommendList;
  return Array.isArray(l) ? l : [];
}
async function home({ fetchImpl, enrich: enrich2 = false } = {}) {
  if (inRelay() || hasSession()) {
    const cached = await fetchHomeCache({ fetchImpl });
    if (cached) {
      const lr2 = liveRow(oneGroup(readLiveCache()));
      return lr2 ? [lr2, ...cached.rows] : cached.rows;
    }
  }
  const deadline = Date.now() + 17e3;
  if (inRelay()) {
    const rows2 = await relayHome();
    rows2.forEach((r) => withCachedArt(r.items || []));
    if (enrich2) await enrichArt(rows2, [], void 0, deadline, 8).catch(() => {
    });
    return rows2;
  }
  if (!hasSession()) return [];
  const [secs, live] = await Promise.all([
    Promise.all(VOD_SECTIONS.map((c) => section(c, { fetchImpl }).catch(() => []))),
    liveNow({ fetchImpl }).catch(() => [])
  ]);
  const seen = /* @__PURE__ */ new Set();
  const rows = [];
  for (const fila of secs.flat()) {
    const name = String(fila?.name || "").trim();
    if (!name || seen.has(name) || !Array.isArray(fila.assetList)) continue;
    const items = fila.assetList.map(mapResource).filter((i2) => i2.id).map((it) => it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it).slice(0, 15);
    withCachedArt(items);
    if (!items.length) continue;
    seen.add(name);
    const id = name.replace(/[^A-Za-z0-9._~-]/g, "_").slice(0, 128) || "row" + rows.length;
    rows.push({ id, title: name, titleEn: name, ref: shelfRef(fila.columnId, name), items });
    if (rows.length >= 12) break;
  }
  const vodRows = rows.length ? rows : await homeByGenres({ fetchImpl });
  if (enrich2) await enrichArt(vodRows, [], void 0, deadline, 8).catch(() => {
  });
  const lr = liveRow(live);
  return lr ? [lr, ...vodRows] : vodRows;
}
async function featured({ fetchImpl } = {}) {
  if (!hasSession()) return [];
  try {
    const ans = await withAuth(
      (sess) => call(sess, "v3/getRecommends", { recommendCodeArr: FEATURED_CODES }, { fetchImpl }),
      { fetchImpl }
    );
    const l = ans?.data?.recommendList;
    return (Array.isArray(l) ? l : []).map((r) => r?.contentList?.[0]).filter(Boolean).map((x2) => {
      const it = mapResource(x2);
      const banner = (x2.posterList || []).find((p) => p && p.fileType === "banner" && p.fileUrl);
      return { ...it, backdrop: https(banner ? banner.fileUrl : it.backdrop || it.poster) };
    }).filter((i2) => i2.id).slice(0, 5);
  } catch (_) {
    return [];
  }
}
async function related(contentId, type, { fetchImpl } = {}) {
  if (!hasSession()) return [];
  try {
    const ans = await withAuth(
      (sess) => call(sess, "v3/searchByContent", { contentId, type: type || "0", start: 0, rows: 10, end: 50 }, { fetchImpl }),
      { fetchImpl }
    );
    const l = ans?.data?.assetList;
    const items = (Array.isArray(l) ? l : []).map(mapResource).filter((i2) => i2.id).map((it) => it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it).slice(0, 12);
    await enrichArt([{ items }], [], void 0, Date.now() + 5e3, 8).catch(() => {
    });
    return items;
  } catch (_) {
    return [];
  }
}

// src/relay/contrib.js
var CONTRIB_INTERVAL_MS = 3 * 36e5;
var TOTAL_MS = 25e3;
var HOME_CONTRIB_END_MS = 15e3;
var CONTRIB_WINDOW_MS = 8e3;
var CONTRIBUTE_SETTING = "contributeSeeds";
var str2 = (v) => typeof v === "string" ? v : v === null || v === void 0 ? "" : String(v);
var WORD = /^[A-Za-z0-9_-]{1,24}$/;
function trace(event, fields) {
  const parts = ["seed_contrib", event];
  for (const [k, v] of Object.entries(fields || {})) {
    if (v === void 0 || v === null) continue;
    const s = typeof v === "boolean" ? v ? "1" : "0" : str2(v);
    parts.push(k + "=" + (WORD.test(s) ? s : "?"));
  }
  try {
    kino.log(parts.join(" "));
  } catch (_) {
  }
}
var enabled = () => {
  try {
    return kino.config.get(CONTRIBUTE_SETTING) !== false;
  } catch (_) {
    return true;
  }
};
var running = false;
var TRIAL_AT_KEY = "tltv:relay:contribTrialAt";
var TRIAL_OFF_KEY = "tltv:relay:contribTrialOff";
var TRIAL_BLOCKED_MS = 7 * 24 * 36e5;
var TRIAL_MIN_WINDOW_MS = 6e3;
var readStamp = (key) => {
  const v = Number(getText(key));
  return Number.isFinite(v) && v > 0 ? v : null;
};
var trialDue = (now) => {
  const last = readStamp(TRIAL_AT_KEY);
  if (last !== null && now - last >= 0 && now - last < CONTRIB_INTERVAL_MS) return false;
  const off = readStamp(TRIAL_OFF_KEY);
  return !(off !== null && now < off && off - now <= TRIAL_BLOCKED_MS);
};
async function maybeContributeTrial({ deadline = Infinity } = {}) {
  if (running) return false;
  running = true;
  try {
    if (!enabled()) {
      trace("trial_skip", { why: "off" });
      return false;
    }
    const now = Date.now();
    if (!trialDue(now)) {
      trace("trial_skip", { why: "rate" });
      return false;
    }
    const end = Math.min(now + TOTAL_MS, Number.isFinite(deadline) ? deadline : Infinity);
    if (end - now < TRIAL_MIN_WINDOW_MS) {
      trace("trial_skip", { why: "time" });
      return false;
    }
    setText(TRIAL_AT_KEY, String(now));
    const r = await contribTrial(end);
    if (!r.ok) {
      if (r.status === "blocked") setText(TRIAL_OFF_KEY, String(now + TRIAL_BLOCKED_MS));
      trace("trial_send", { ok: false, code: r.status });
      return false;
    }
    trace("trial_done", { ok: r.contributed ? 1 : 0, why: r.reason || void 0 });
    return r.contributed;
  } catch (_) {
    return false;
  } finally {
    running = false;
  }
}
async function afterHome(homeStartedAt) {
  const deadline = Math.min(Date.now() + CONTRIB_WINDOW_MS, homeStartedAt + HOME_CONTRIB_END_MS);
  return await maybeContributeTrial({ deadline }) || null;
}

// src/trailer.js
var IMDB_ID3 = /^tt\d{5,10}$/;
var asNum = (v) => Number.isFinite(Number(v)) ? Number(v) : void 0;
async function lookup(ref) {
  const d = decodeRef(ref);
  if (d.kind !== "item" || !d.contentId || d.type !== "0" && d.type !== "1") return null;
  const kind = d.type === "1" ? "movie" : "series";
  let id = null;
  let name = "";
  const local = localIds(d.contentId);
  if (IMDB_ID3.test(local?.imdb || "")) id = local.imdb;
  if (!id) {
    const tmdb = asNum(local?.tmdb) > 0 ? local.tmdb : asNum(cachedArt(d.contentId)?.tmdbId);
    if (tmdb > 0) id = (await kino.plugins.call("imdb", "fromTmdb", { tmdb, kind }))?.id || null;
  }
  if (!id) {
    const asset = await itemAsset(d.contentId, d.type);
    const kw = String(asset?.keyWords || "").trim();
    if (!IMDB_ID3.test(kw)) return null;
    id = kw;
    name = asset.name ? String(asset.name) : "";
  }
  const a = await kino.plugins.call("imdb", "trailer", { id });
  if (!a) return null;
  const sources = Array.isArray(a.sources) && a.sources.length ? a.sources : a.url ? [{ url: a.url, ...a.mime ? { mime: a.mime } : {} }] : [];
  if (!sources.length) return null;
  const title = a.name || name;
  return {
    sources,
    ...asNum(a.expiresInSeconds) > 0 ? { expiresInSeconds: Number(a.expiresInSeconds) } : {},
    ...a.thumbnail ? { thumbnail: a.thumbnail } : {},
    ...title ? { title } : {}
  };
}
async function trailer(ref) {
  try {
    return await lookup(ref);
  } catch {
    return null;
  }
}

// src/sign-o3.js
var S = [
  7,
  12,
  17,
  22,
  7,
  12,
  17,
  22,
  7,
  12,
  17,
  22,
  7,
  12,
  17,
  22,
  5,
  9,
  14,
  20,
  5,
  9,
  14,
  20,
  5,
  9,
  14,
  20,
  5,
  9,
  14,
  20,
  4,
  11,
  16,
  23,
  4,
  11,
  16,
  23,
  4,
  11,
  16,
  23,
  4,
  11,
  16,
  23,
  6,
  10,
  15,
  21,
  6,
  10,
  15,
  21,
  6,
  10,
  15,
  21,
  6,
  10,
  15,
  21
];
var hexBytes = (h) => Uint8Array.from(h.match(/../g), (x2) => parseInt(x2, 16));
function sign_o3(token, ms, o3) {
  const K2 = o3.k, SALT = hexBytes(o3.salt);
  const G = [];
  for (let i2 = 0; i2 < 64; i2++) {
    G.push(i2 < 16 ? o3.round1[i2] : i2 < 32 ? (5 * i2 + 1) % 16 : i2 < 48 ? (3 * i2 + 5) % 16 : 7 * i2 % 16);
  }
  const str4 = "token=" + token + "&sign2_method=sign_o3&instance=0&start_moment=" + ms;
  const length = str4.length + SALT.length;
  const padded = new Uint8Array(Math.ceil((length + 9) / 64) * 64);
  for (let i2 = 0; i2 < str4.length; i2++) padded[i2] = str4.charCodeAt(i2) & 255;
  padded.set(SALT, str4.length);
  padded[length] = 128;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, length * 8 >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(length / 536870912), true);
  const st = new Uint32Array([1732584193, 4023233417, 2562383102, 271733878]);
  for (let off = 0; off < padded.length; off += 64) {
    let a = st[0], b = st[1], c = st[2], d = st[3];
    for (let i2 = 0; i2 < 64; i2++) {
      let f;
      if (i2 < 16) f = b & c | ~b & d;
      else if (i2 < 32) f = d & b | ~d & c;
      else if (i2 < 48) f = b ^ c ^ d;
      else f = c ^ (b | ~d);
      const w = dv.getUint32(off + 4 * G[i2], true);
      const sum = f + a + K2[i2] + w >>> 0;
      const sh = S[i2];
      const r = sum << sh | sum >>> 32 - sh;
      a = d;
      d = c;
      c = b;
      b = b + r >>> 0;
    }
    st[0] += a;
    st[1] += b;
    st[2] += c;
    st[3] += d;
  }
  const out = new DataView(new ArrayBuffer(16));
  for (let i2 = 0; i2 < 4; i2++) out.setUint32(4 * i2, st[i2], true);
  const u = new Uint8Array(out.buffer);
  let hex = "";
  for (let i2 = 0; i2 < 16; i2++) hex += u[i2].toString(16).padStart(2, "0");
  return hex;
}
function sign({ context }) {
  const { token, authBase, o3 } = JSON.parse(context);
  if (!o3) throw new Error("sign_o3: faltan las tablas (o3) en el contexto");
  const ms = Date.now();
  return {
    headers: {
      "Content-Auth": authBase + "&sign2_method=sign_o3&instance=0&start_moment=" + ms + "&sign2=" + sign_o3(token, ms, o3)
    }
  };
}

// src/football.js
var arr = (x2) => Array.isArray(x2) ? x2 : [];
var str3 = (x2) => x2 == null ? "" : String(x2);
var team = (t4) => ({ name: str3(t4 && t4.teamName), alias: str3(t4 && t4.teamAlias), logo: https(str3(t4 && t4.teamLogo)) });
var get = (sess, path2, fetchImpl) => callGet(sess, path2, { fetchImpl }).then((r) => r && r.data || {});
function parseMatch(list, channelCode) {
  const g = arr(list).find((x2) => x2 && arr(x2.channelInfoList).some((c) => c && c.channelCode === channelCode));
  if (!g) return null;
  return {
    gameId: str3(g.gameId),
    teamA: team(g.team_a),
    teamB: team(g.team_b),
    league: str3(g.matchName),
    score: str3(g.score),
    state: str3(g.gameState),
    logo: https(str3(g.matchLogo))
  };
}
function matchByChannelCode(channelCode, { fetchImpl } = {}) {
  return withAuth(async (sess) => {
    const d = await get(sess, "epg/v4/getNearestMatch?appId=" + needConsts().apk + "&pageSize=30&appLanguage=en", fetchImpl);
    return parseMatch(d.teamList, channelCode);
  }, { fetchImpl });
}
var KINDS = { 1: "goal", 2: "yellow", 3: "red", 4: "sub" };
var minOf = (t4) => {
  const m = /(\d+)(?:\s*\+\s*(\d+))?/.exec(str3(t4));
  return m ? Number(m[1]) + (m[2] ? Number(m[2]) / 100 : 0) : 0;
};
function parseTimeline(data) {
  const out = [];
  for (const side2 of ["a", "b"]) {
    for (const e of arr(data && data["team_" + side2] && data["team_" + side2].teamEvent)) {
      const name = str3(e && e.eventName).trim();
      if (!name) continue;
      const n = name.toLowerCase();
      const kind = KINDS[str3(e.eventType)] || (/yellow/.test(n) ? "yellow" : /red card/.test(n) ? "red" : /substitution/.test(n) ? "sub" : /goal/.test(n) ? "goal" : "other");
      const text3 = name.replace(/\s+(Goal|Yellow Card|Red Card|Substitution)$/i, "");
      out.push({ min: minOf(e.eventTime), time: str3(e.eventTime), team: side2, kind, text: text3 });
    }
  }
  return out.sort((x2, y) => x2.min - y.min);
}
var player = (p) => ({ name: str3(p && p.name), number: str3(p && p.number) });
var side = (t4) => ({
  squad: str3(t4 && t4.squad),
  goalkeeper: t4 && t4.goalkeeper && t4.goalkeeper.name ? player(t4.goalkeeper) : null,
  players: arr(t4 && t4.playerList).flatMap((row) => arr(row)).filter((p) => p && p.name).map(player)
});
var parseLineUps = (data) => ({ a: side(data && data.team_a), b: side(data && data.team_b) });
var timeline = (gameId, { fetchImpl } = {}) => withAuth(async (sess) => parseTimeline(await get(sess, "epg/v2/getTeamEvent?gameId=" + encodeURIComponent(gameId), fetchImpl)), { fetchImpl });
var lineUps = (gameId, { fetchImpl } = {}) => withAuth(async (sess) => parseLineUps(await get(sess, "epg/v2/getLineUps?gameId=" + encodeURIComponent(gameId), fetchImpl)), { fetchImpl });

// src/panel.js
var keyOf = (i2) => `t-${i2.id}-${i2.kind === "series" ? 0 : 1}`;
var KEY_RE = /^t-([A-Za-z0-9._~]+)-([01])$/;
async function panel(context = {}) {
  const d = decodeRef(context.ref);
  const title = context.title || "TeleLatino";
  if (context.kind === "live") return livePanel(d.channelCode, title, context.tab, context.features);
  if (d.kind === "episode" && d.seriesContentId) {
    return { title, titleEn: title, elements: [{ type: "episodes", ref: itemRef(d.seriesContentId, "0") }] };
  }
  if (d.kind === "item" && d.contentId && (d.type === "1" || context.kind === "movie")) {
    const items = (await related(d.contentId, "1")).filter((i2) => KEY_RE.test(keyOf(i2)));
    const head = { type: "section", title: "Tambi\xE9n te puede gustar", titleEn: "You might also like" };
    if (!items.length) {
      return { title, titleEn: title, elements: [head, { type: "status", text: "No hay relacionados", textEn: "Nothing related" }] };
    }
    const cards2 = items.map((i2) => ({
      type: "card",
      children: [
        ...String(i2.poster).startsWith("https://") ? [{ type: "image", url: i2.poster, aspect: "2:3", alt: i2.title }] : [],
        { type: "button", key: keyOf(i2), label: String(i2.title).slice(0, 60) }
      ]
    }));
    return { title, titleEn: title, elements: [head, ...cards2] };
  }
  return { title, titleEn: title, elements: [] };
}
async function panelAction(event) {
  const m = KEY_RE.exec(String(event && event.key || ""));
  if (!m) return null;
  const [, contentId, type] = m;
  try {
    const ans = await withAuth((sess) => call(sess, "v4/getItemData", { contentId, language: "en", sortType: "", type }), {});
    const info = detailInfo(ans?.data?.assetData);
    if (info.ids?.imdb) {
      return { go: { titleByIds: { kind: type === "0" ? "series" : "movie", imdb: info.ids.imdb, ...info.title ? { title: info.title } : {} } } };
    }
  } catch (_) {
  }
  return { message: "No se pudo abrir este t\xEDtulo" };
}
var TABS = [
  { id: "crono", label: "Cronolog\xEDa", labelEn: "Timeline" },
  { id: "form", label: "Alineaciones", labelEn: "Line-ups" }
];
var ICON = { goal: "\u26BD", yellow: "\u{1F7E8}", red: "\u{1F7E5}", sub: "\u{1F501}", other: "\u2022" };
var STATE = { in: ["EN VIVO", "LIVE", "error"], pre: ["POR COMENZAR", "UPCOMING", "muted"], post: ["FINALIZADO", "FULL TIME", "muted"] };
var tname = (t4) => t4.name || t4.alias || "?";
var T2 = (text3, textEn, extra) => ({ type: "Text", text: text3, ...textEn != null ? { textEn } : {}, ...extra });
var logoNode = (u, alt) => String(u).startsWith("https://") ? { type: "Image", url: u, aspect: "1:1", fit: "contain", h: 48, alt, altEn: alt } : { type: "Column", w: 48, h: 48, children: [] };
function headerNode(m, bg = {}) {
  const [es, en, col] = STATE[m.state] || ["", "", "muted"];
  const score2 = (m.score || "vs").replace(/\s*-\s*/, "  -  ");
  const teamCol = (team2) => ({ type: "Column", weight: 5, align: "center", gap: 6, children: [
    logoNode(bg[team2.name] || team2.logo, team2.name),
    T2(tname(team2), null, { bold: true, maxLines: 2, textAlign: "center" })
  ] });
  return { type: "Column", background: "surfaceVariant", radius: "large", padding: 16, gap: 12, children: [
    { type: "Row", justify: "spaceBetween", align: "center", gap: 8, children: [
      T2(m.league || "F\xFAtbol", m.league || "Football", { style: "h4", bold: true, maxLines: 1, weight: 1 }),
      ...es ? [{ type: "Badge", text: es, textEn: en, color: col }] : []
    ] },
    { type: "Row", align: "center", children: [
      teamCol(m.teamA),
      { type: "Column", weight: 4, align: "center", children: [T2(score2, null, { style: "h4", bold: true, color: "primary" })] },
      teamCol(m.teamB)
    ] }
  ] };
}
function timelineNodes(m, tl) {
  const sideName = (e) => e.team === "a" ? m.teamA.alias || m.teamA.name : m.teamB.alias || m.teamB.name;
  return tl.map((e) => ({ type: "Row", gap: 8, align: "center", children: [
    T2(ICON[e.kind] || "\u2022", null, {}),
    T2(e.time, null, { bold: true, color: "muted", width: 48 }),
    T2(e.text, null, { weight: 1, maxLines: 2 }),
    T2(sideName(e), null, { color: "muted", maxLines: 1 })
  ] }));
}
function lineupNodes(m, lu) {
  const teamCol = (k) => {
    const team2 = lu[k], info = k === "a" ? m.teamA : m.teamB;
    const list = [...team2.goalkeeper ? [team2.goalkeeper] : [], ...team2.players.filter((p) => !(team2.goalkeeper && p.name === team2.goalkeeper.name))];
    if (!list.length) return null;
    return { type: "Column", weight: 1, gap: 6, align: "start", children: [
      T2(tname(info) + (team2.squad ? "  " + team2.squad : ""), null, { style: "h4", bold: true, maxLines: 1 }),
      ...list.map((p) => ({ type: "Row", gap: 8, children: [
        T2((p.number || "").padStart(2), null, { color: "primary", bold: true, width: 32 }),
        T2(p.name, null, { weight: 1, maxLines: 1 })
      ] }))
    ] };
  };
  const cols = ["a", "b"].map(teamCol).filter(Boolean);
  return cols.length ? [{ type: "Row", gap: 16, align: "start", children: cols }] : [];
}
async function livePanel(channelCode, title, tabWanted, features) {
  const base = { title, titleEn: title };
  let m = null;
  try {
    m = channelCode ? await matchByChannelCode(channelCode) : null;
  } catch (_) {
  }
  if (!m) return { ...base, elements: [] };
  if (!(features || []).includes("screen")) {
    return { ...base, elements: [{ type: "status", text: `${tname(m.teamA)}  ${m.score || "vs"}  ${tname(m.teamB)}` }] };
  }
  let bg = {};
  try {
    bg = badgesFor([m.teamA.name, m.teamB.name]);
  } catch (_) {
  }
  const tab = TABS.some((t4) => t4.id === tabWanted) ? tabWanted : "crono";
  let body = [];
  try {
    if (tab === "form") body = lineupNodes(m, await lineUps(m.gameId));
    else body = timelineNodes(m, await timeline(m.gameId));
  } catch (_) {
  }
  if (!body.length) body = [T2("Sin datos por ahora", "No data yet", { color: "muted" })];
  return {
    ...base,
    format: "screen",
    accent: "#FF7A45",
    tabs: TABS,
    tab,
    ...m.state === "in" ? { refreshMs: 15e3 } : {},
    root: { type: "Column", gap: 16, align: "stretch", children: [headerNode(m, bg), ...body] }
  };
}

// src/plugin.js
var KINO_CODES = /* @__PURE__ */ new Set(["auth_required", "not_found", "geo_blocked", "rate_limited", "unavailable"]);
function toKinoError(e) {
  const k = globalThis.kino;
  const mk = k && typeof k.error === "function" ? k.error : (c, d) => new Error(c + ": " + d);
  if (e && typeof e.code === "string" && KINO_CODES.has(e.code)) return e;
  if (e instanceof PortalError) {
    const code = String(e.returnCode || "");
    if (code.startsWith("aaa") || String(e.message || "").includes("\u767B\u5F55")) {
      return mk("auth_required", "sesi\xF3n TeleLatino");
    }
    return mk("unavailable", "portal " + code);
  }
  return mk("unavailable", String(e && e.message || e));
}
async function guard(fn) {
  try {
    return await fn();
  } catch (e) {
    throw toKinoError(e);
  }
}
async function home2() {
  beginCall();
  await prefetchHomeSnap();
  const startedAt2 = Date.now();
  const rows = await guard(() => home({ enrich: true }));
  try {
    Promise.resolve(afterHome(startedAt2)).catch(() => {
    });
  } catch (_) {
  }
  return rows;
}
async function withTmdb(items, deadline) {
  if (Array.isArray(items) && items.length) await enrichArt([{ items }], [], void 0, deadline, 8).catch(() => {
  });
}
async function search2(query) {
  beginCall();
  const deadline = Date.now() + 13e3;
  const items = await guard(() => search(query && typeof query === "object" && query.q != null ? query.q : query));
  await withTmdb(items, deadline);
  return items;
}
async function browse2(ref, cursor) {
  beginCall();
  const deadline = Date.now() + 18e3;
  const page2 = await guard(() => browse(ref, cursor));
  await withTmdb(page2 && page2.items, deadline);
  return page2;
}
async function details2(ref) {
  beginCall();
  return details(ref);
}
async function trailer2(ref) {
  beginCall();
  return trailer(ref);
}
async function episodes2(ref) {
  beginCall();
  return guard(() => episodes(ref));
}
async function resolve3(ref) {
  beginCall();
  return guard(() => decodeRef(ref).kind === "live" ? resolve2(ref) : resolve(ref));
}
async function liveCategories2() {
  beginCall();
  return guard(() => liveCategories());
}
async function liveChannels2(query) {
  beginCall();
  return guard(() => liveChannels(query || {}));
}
async function liveSearch2(query) {
  beginCall();
  return guard(() => liveSearch(query || {}));
}
async function prepare(ref) {
  beginCall();
  return inRelay() ? relayPrepare(ref) : null;
}
async function screen3(arg) {
  beginCall();
  return screen2(arg);
}
async function screenEvent2(ev) {
  beginCall();
  return screenEvent(ev);
}
async function panel2(ctx) {
  beginCall();
  return panel(ctx);
}
async function panelAction2(ev) {
  beginCall();
  return panelAction(ev);
}
export {
  browse2 as browse,
  details2 as details,
  episodes2 as episodes,
  home2 as home,
  liveCategories2 as liveCategories,
  liveChannels2 as liveChannels,
  liveSearch2 as liveSearch,
  panel2 as panel,
  panelAction2 as panelAction,
  prepare,
  resolve3 as resolve,
  screen3 as screen,
  screenEvent2 as screenEvent,
  search2 as search,
  sign,
  trailer2 as trailer
};
/*! Bundled license information:

@noble/curves/utils.js:
@noble/curves/abstract/modular.js:
@noble/curves/abstract/curve.js:
@noble/curves/abstract/edwards.js:
@noble/curves/abstract/montgomery.js:
@noble/curves/ed25519.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/ciphers/utils.js:
  (*! noble-ciphers - MIT License (c) 2023 Paul Miller (paulmillr.com) *)
*/
