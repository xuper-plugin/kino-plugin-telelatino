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
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t2 = s + l;
        if (t2 > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t2, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t2 * 8, st.f = final;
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
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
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
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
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
  let S = 0;
  while (Q % _2n === _0n2) {
    Q /= _2n;
    S++;
  }
  let Z = _2n;
  const _Fp = Field(P);
  while (FpLegendre(_Fp, Z) === 1) {
    if (Z++ > 1e3)
      throw new Error("Cannot find square root: probably non-prime P");
  }
  if (S === 1)
    return sqrt3mod4;
  let cc = _Fp.pow(Z, Q);
  const Q1div2 = (Q + _1n2) / _2n;
  return function tonelliSlow(Fp, n) {
    const F = Fp;
    if (F.is0(n))
      return n;
    if (FpLegendre(F, n) !== 1)
      throw new Error("Cannot find square root");
    let M = S;
    let c = F.mul(F.ONE, cc);
    let t2 = F.pow(n, Q);
    let R = F.pow(n, Q1div2);
    while (!F.eql(t2, F.ONE)) {
      if (F.is0(t2))
        throw new Error("Cannot find square root: probably non-prime P");
      let i2 = 1;
      let t_tmp = F.sqr(t2);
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
      t2 = F.mul(t2, c);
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
function validateW(W, bits2, min = 1) {
  anumber2(W, "windowSize");
  if (W < min || W > bits2)
    throw new RangeError("invalid window size, expected [" + min + ".." + bits2 + "], got W=" + W);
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
  const t2 = [p];
  for (let j = 1; j < size; j++)
    t2.push(t2[j - 1].add(dbl));
  return t2;
}
function wnafDigits(n, W) {
  const size = 2 ** W;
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
function signedWindowDigits(n, W, windows) {
  const size = 2 ** W;
  const half = size / 2;
  const mask = BigInt(size - 1);
  const shiftBy = BigInt(W);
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
  buildWnafTable(point, W, bits2) {
    const windows = Math.ceil(bits2 / W) + 1;
    const half = 2 ** (W - 1);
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
    return { W, bits: bits2, windows, comp };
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
    const { W, windows, comp } = precomputes;
    const half = 2 ** (W - 1);
    const digits = signedWindowDigits(n, W, windows);
    let p = this.ZERO;
    let f = this.BASE;
    for (let w = 0; w < windows; w++) {
      const digit = digits[w];
      const start = w * half;
      const idx = Math.abs(digit) - 1;
      let sel = comp[start];
      for (let i2 = 1; i2 < half; i2++)
        sel = i2 === idx ? comp[start + i2] : sel;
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
  getWnafPrecomputes(W, point, bits2, transform) {
    let entries = this.wnafPrecomputes.get(point);
    let comp = entries?.find((entry) => entry.W === W && entry.bits === bits2);
    if (!comp) {
      comp = this.buildWnafTable(point, W, bits2);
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
    const W = getWindowSize(point);
    if (W === 1)
      return this.fixedWindowCT(point, n, bits2);
    return this.wnafCachedCT(this.getWnafPrecomputes(W, point, bits2, transform), n);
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
    const W = FW_WINDOW;
    const size = 1 << W;
    const mask = bitMask(W);
    const table = new Array(size);
    table[0] = this.ZERO;
    for (let i2 = 1; i2 < size; i2++)
      table[i2] = table[i2 - 1].add(point);
    const windows = Math.ceil(bits2 / W);
    let acc = this.ZERO;
    for (let window = windows - 1; window >= 0; window--) {
      if (window !== windows - 1)
        for (let d = 0; d < W; d++)
          acc = acc.double();
      const digit = Number(n >> BigInt(window * W) & mask);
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
    const W = getWindowSize(point);
    if (W === 1 || scalar >= this.Point.Fn.ORDER)
      return mulAddUnsafe(this.Point, [point], [scalar], true);
    const precomputes = this.getWnafPrecomputes(W, point, this.bits, transform);
    return this.wnafCachedCT(precomputes, scalar).p;
  }
  // Remembers the window size used for precomputed wNAF multiplication of the given point
  // and drops any previously built tables. Usually only the base point is precomputed.
  // W=1 resets the point to the un-precomputed (table-less) paths.
  // W is additionally capped so tables stay under ~2 GiB ({@link TABLE_BYTES_MAX}).
  setWindowSize(point, W) {
    this.assertPoint(point);
    validateW(W, this.bits);
    const windows = Math.ceil((this.bits + BLIND_BITS) / W) + 1;
    validateTableBytes(windows * 2 ** (W - 1), this.Point.Fp.BYTES);
    pointWindowSizes.set(point, W);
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
    constructor(X, Y, Z, T2) {
      __publicField(this, "X");
      __publicField(this, "Y");
      __publicField(this, "Z");
      __publicField(this, "T");
      this.X = acoord("x", X);
      this.Y = acoord("y", Y);
      this.Z = acoord("z", Z, true);
      this.T = acoord("t", T2);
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
      const { X, Y, Z, T: T2 } = p;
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
      const ZT = Fp.mul(Z, T2);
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
      const H = Fp.subN(D, B2);
      const X3 = Fp.mul(E2, F);
      const Y3 = Fp.mul(G, H);
      const T3 = Fp.mul(E2, H);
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
      const { X: X2, Y: Y2, Z: Z2, T: T2 } = other;
      const A = Fp.mul(X1, X2);
      const B2 = Fp.mul(Y1, Y2);
      const C = Fp.mul(Fp.mulN(T1, d), T2);
      const D = Fp.mul(Z1, Z2);
      const E2 = Fp.sub(Fp.subN(Fp.mulN(Fp.addN(X1, Y1), Fp.addN(X2, Y2)), A), B2);
      const F = Fp.subN(D, C);
      const G = Fp.addN(D, C);
      const H = Fp.sub(B2, mulA(A));
      const X3 = Fp.mul(E2, F);
      const Y3 = Fp.mul(G, H);
      const T3 = Fp.mul(E2, H);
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
    for (let t2 = BigInt(montgomeryBits - 1); t2 >= _0n5; t2--) {
      const mask2 = cmask(P, kx >> t2);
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
  const message = atitle3(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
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
function u32(arr) {
  return new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
}
function clean(...arrays) {
  for (let i2 = 0; i2 < arrays.length; i2++) {
    arrays[i2].fill(0);
  }
}
var isLE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)();
function byteSwap(word) {
  return word << 24 & 4278190080 | word << 8 & 16711680 | word >>> 8 & 65280 | word >>> 24 & 255;
}
function byteSwap32(arr) {
  for (let i2 = 0; i2 < arr.length; i2++) {
    arr[i2] = byteSwap(arr[i2]);
  }
  return arr;
}
var swap32IfBE = isLE ? (u) => u : byteSwap32;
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
  const t2 = new Uint8Array(256);
  for (let i2 = 0, x2 = 1; i2 < 256; i2++, x2 ^= mul2(x2))
    t2[i2] = x2;
  const box = new Uint8Array(256);
  box[0] = 99;
  for (let i2 = 0; i2 < 255; i2++) {
    let x2 = t2[255 - i2];
    x2 |= x2 << 8;
    box[t2[i2]] = (x2 ^ x2 >> 4 ^ x2 >> 5 ^ x2 >> 6 ^ x2 >> 7 ^ 99) & 255;
  }
  clean(t2);
  return box;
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
  const t2 = new Int32Array(256);
  for (let i2 = 0; i2 < 256; i2++) {
    const s = sbox[i2];
    let v = mul(s, 3) << 24 | s << 16 | s << 8 | mul(s, 2);
    for (let k = 0; k < shift; k++)
      v = rotl32_8(v);
    t2[i2] = v;
  }
  return t2;
};
var TE0 = /* @__PURE__ */ genEncT(0);
var TE1 = /* @__PURE__ */ genEncT(1);
var TE2 = /* @__PURE__ */ genEncT(2);
var TE3 = /* @__PURE__ */ genEncT(3);
var genDecT = (shift) => {
  const t2 = new Int32Array(256);
  for (let i2 = 0; i2 < 256; i2++) {
    const s = invSbox[i2];
    let v = mul(s, 11) << 24 | mul(s, 13) << 16 | mul(s, 9) << 8 | mul(s, 14);
    for (let k = 0; k < shift; k++)
      v = rotl32_8(v);
    t2[i2] = v;
  }
  return t2;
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
    let t2 = out[i2 - 1];
    if (i2 % nk === 0)
      t2 = subWord(rotr32_8(t2)) ^ xPowers[i2 / nk - 1];
    else if (nk > 6 && (i2 & 7) === 4)
      t2 = subWord(t2);
    out[i2] = out[i2 - nk] ^ t2;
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
function expandKeyLE(key) {
  abytes3(key, void 0, "aes key");
  validateKeyLength(key);
  const xk = new Uint32Array(key.length + 28);
  expandKeyInto(key, xk);
  return xk;
}
function expandKeyDecLE(key) {
  abytes3(key, void 0, "aes key");
  validateKeyLength(key);
  const xk = new Uint32Array(key.length + 28);
  expandKeyDecInto(key, xk);
  return xk;
}
function aesEncBlockXK(s0, s1, s2, s3, totalWords) {
  const rkEnd = totalWords - 4;
  s0 ^= XK[0];
  s1 ^= XK[1];
  s2 ^= XK[2];
  s3 ^= XK[3];
  let t0 = 0, t1 = 0, t2 = 0, t3 = 0;
  for (let k = 4; k < rkEnd - 4; k += 8) {
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ XK[k];
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ XK[k + 1];
    t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ XK[k + 2];
    t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ XK[k + 3];
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ XK[k + 4];
    s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ XK[k + 5];
    s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ XK[k + 6];
    s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ XK[k + 7];
  }
  t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ XK[rkEnd - 4];
  t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ XK[rkEnd - 3];
  t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ XK[rkEnd - 2];
  t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ XK[rkEnd - 1];
  BLK[0] = (sbox[t0 & 255] | sbox[t1 >>> 8 & 255] << 8 | sbox[t2 >>> 16 & 255] << 16 | sbox[t3 >>> 24] << 24) ^ XK[rkEnd];
  BLK[1] = (sbox[t1 & 255] | sbox[t2 >>> 8 & 255] << 8 | sbox[t3 >>> 16 & 255] << 16 | sbox[t0 >>> 24] << 24) ^ XK[rkEnd + 1];
  BLK[2] = (sbox[t2 & 255] | sbox[t3 >>> 8 & 255] << 8 | sbox[t0 >>> 16 & 255] << 16 | sbox[t1 >>> 24] << 24) ^ XK[rkEnd + 2];
  BLK[3] = (sbox[t3 & 255] | sbox[t0 >>> 8 & 255] << 8 | sbox[t1 >>> 16 & 255] << 16 | sbox[t2 >>> 24] << 24) ^ XK[rkEnd + 3];
}
function encrypt(xk, s0, s1, s2, s3) {
  const rkEnd = xk.length - 4;
  s0 ^= xk[0];
  s1 ^= xk[1];
  s2 ^= xk[2];
  s3 ^= xk[3];
  let t0 = 0, t1 = 0, t2 = 0, t3 = 0;
  for (let k = 4; k < rkEnd - 4; k += 8) {
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ xk[k];
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ xk[k + 1];
    t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ xk[k + 2];
    t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ xk[k + 3];
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ xk[k + 4];
    s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ xk[k + 5];
    s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ xk[k + 6];
    s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ xk[k + 7];
  }
  t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ xk[rkEnd - 4];
  t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ xk[rkEnd - 3];
  t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ xk[rkEnd - 2];
  t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ xk[rkEnd - 1];
  return {
    s0: (sbox[t0 & 255] | sbox[t1 >>> 8 & 255] << 8 | sbox[t2 >>> 16 & 255] << 16 | sbox[t3 >>> 24] << 24) ^ xk[rkEnd],
    s1: (sbox[t1 & 255] | sbox[t2 >>> 8 & 255] << 8 | sbox[t3 >>> 16 & 255] << 16 | sbox[t0 >>> 24] << 24) ^ xk[rkEnd + 1],
    s2: (sbox[t2 & 255] | sbox[t3 >>> 8 & 255] << 8 | sbox[t0 >>> 16 & 255] << 16 | sbox[t1 >>> 24] << 24) ^ xk[rkEnd + 2],
    s3: (sbox[t3 & 255] | sbox[t0 >>> 8 & 255] << 8 | sbox[t1 >>> 16 & 255] << 16 | sbox[t2 >>> 24] << 24) ^ xk[rkEnd + 3]
  };
}
function decrypt(xk, s0, s1, s2, s3) {
  const rkEnd = xk.length - 4;
  s0 ^= xk[0];
  s1 ^= xk[1];
  s2 ^= xk[2];
  s3 ^= xk[3];
  let t0 = 0, t1 = 0, t2 = 0, t3 = 0;
  for (let k = 4; k < rkEnd - 4; k += 8) {
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ xk[k];
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ xk[k + 1];
    t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ xk[k + 2];
    t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ xk[k + 3];
    s0 = TD0[t0 & 255] ^ TD1[t3 >>> 8 & 255] ^ TD2[t2 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ xk[k + 4];
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t3 >>> 16 & 255] ^ TD3[t2 >>> 24] ^ xk[k + 5];
    s2 = TD0[t2 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t3 >>> 24] ^ xk[k + 6];
    s3 = TD0[t3 & 255] ^ TD1[t2 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ xk[k + 7];
  }
  t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ xk[rkEnd - 4];
  t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ xk[rkEnd - 3];
  t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ xk[rkEnd - 2];
  t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ xk[rkEnd - 1];
  return {
    s0: (invSbox[t0 & 255] | invSbox[t3 >>> 8 & 255] << 8 | invSbox[t2 >>> 16 & 255] << 16 | invSbox[t1 >>> 24] << 24) ^ xk[rkEnd],
    s1: (invSbox[t1 & 255] | invSbox[t0 >>> 8 & 255] << 8 | invSbox[t3 >>> 16 & 255] << 16 | invSbox[t2 >>> 24] << 24) ^ xk[rkEnd + 1],
    s2: (invSbox[t2 & 255] | invSbox[t1 >>> 8 & 255] << 8 | invSbox[t0 >>> 16 & 255] << 16 | invSbox[t3 >>> 24] << 24) ^ xk[rkEnd + 2],
    s3: (invSbox[t3 & 255] | invSbox[t2 >>> 8 & 255] << 8 | invSbox[t1 >>> 16 & 255] << 16 | invSbox[t0 >>> 24] << 24) ^ xk[rkEnd + 3]
  };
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
function prepareBlockEncrypt(plaintext, outLen, dst) {
  if (dst === void 0)
    dst = new Uint8Array(outLen);
  if (!isLE || !isAligned32(plaintext))
    plaintext = copyBytes2(plaintext);
  const o = u32(dst);
  return { b: plaintext, o, out: dst };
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
function padPCKS(left) {
  const tmp = new Uint8Array(16);
  const tmp32 = u32(tmp);
  tmp.set(left);
  const paddingByte = BLOCK_SIZE - left.length;
  for (let i2 = BLOCK_SIZE - paddingByte; i2 < BLOCK_SIZE; i2++)
    tmp[i2] = paddingByte;
  return tmp32;
}
function paddingEnabled(opts) {
  const { disablePadding = false } = checkOpts({ disablePadding: false }, opts);
  return !abool3(disablePadding, "disablePadding");
}
var ecb = /* @__PURE__ */ wrapCipher({ blockSize: 16 }, function aesecb(key, opts = {}) {
  const pkcs5 = paddingEnabled(opts);
  return {
    encrypt(plaintext, dst) {
      const outLen = validateBlockEncrypt(plaintext, pkcs5, dst);
      const xk = expandKeyLE(key);
      const { b: input, o, out: _out } = prepareBlockEncrypt(plaintext, outLen, dst);
      const b = u32(input);
      swap32IfBE(b);
      let i2 = 0;
      for (; i2 + 4 <= b.length; ) {
        const { s0, s1, s2, s3 } = encrypt(xk, b[i2 + 0], b[i2 + 1], b[i2 + 2], b[i2 + 3]);
        o[i2++] = s0, o[i2++] = s1, o[i2++] = s2, o[i2++] = s3;
      }
      if (pkcs5) {
        const tmp32 = padPCKS(plaintext.subarray(i2 * 4));
        swap32IfBE(tmp32);
        const { s0, s1, s2, s3 } = encrypt(xk, tmp32[0], tmp32[1], tmp32[2], tmp32[3]);
        o[i2++] = s0, o[i2++] = s1, o[i2++] = s2, o[i2++] = s3;
        clean(tmp32);
      }
      swap32IfBE(o);
      clean(xk);
      if (input !== plaintext)
        clean(input);
      return _out;
    },
    decrypt(ciphertext, dst) {
      validateBlockDecrypt(ciphertext, dst);
      const xk = expandKeyDecLE(key);
      if (dst === void 0)
        dst = new Uint8Array(ciphertext.length);
      const toClean = [xk];
      if (!isLE || !isAligned32(ciphertext))
        toClean.push(ciphertext = copyBytes2(ciphertext));
      const b = u32(ciphertext);
      const o = u32(dst);
      swap32IfBE(b);
      for (let i2 = 0; i2 + 4 <= b.length; ) {
        const { s0, s1, s2, s3 } = decrypt(xk, b[i2 + 0], b[i2 + 1], b[i2 + 2], b[i2 + 3]);
        o[i2++] = s0, o[i2++] = s1, o[i2++] = s2, o[i2++] = s3;
      }
      swap32IfBE(o);
      clean(...toClean);
      return validatePKCS(dst, pkcs5);
    }
  };
});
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
    let t0 = 0, t1 = 0, t2 = 0, t3 = 0;
    if (o > 4) {
      t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ k4;
      t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ k5;
      t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ k6;
      t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ k7;
      s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ k8;
      s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ k9;
      s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ k10;
      s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ k11;
      if (o > 12) {
        t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ k12;
        t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ k13;
        t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ k14;
        t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ k15;
        s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ k16;
        s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ k17;
        s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ k18;
        s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ k19;
      }
    }
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m0;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m1;
    t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m2;
    t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m3;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ m4;
    s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m5;
    s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m6;
    s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ m7;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m8;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m9;
    t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m10;
    t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m11;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ m12;
    s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m13;
    s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m14;
    s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ m15;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m16;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m17;
    t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m18;
    t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m19;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ m20;
    s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m21;
    s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m22;
    s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ m23;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m24;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m25;
    t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m26;
    t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m27;
    s0 = TE0[t0 & 255] ^ TE1[t1 >>> 8 & 255] ^ TE2[t2 >>> 16 & 255] ^ TE3[t3 >>> 24] ^ m28;
    s1 = TE0[t1 & 255] ^ TE1[t2 >>> 8 & 255] ^ TE2[t3 >>> 16 & 255] ^ TE3[t0 >>> 24] ^ m29;
    s2 = TE0[t2 & 255] ^ TE1[t3 >>> 8 & 255] ^ TE2[t0 >>> 16 & 255] ^ TE3[t1 >>> 24] ^ m30;
    s3 = TE0[t3 & 255] ^ TE1[t0 >>> 8 & 255] ^ TE2[t1 >>> 16 & 255] ^ TE3[t2 >>> 24] ^ m31;
    t0 = TE0[s0 & 255] ^ TE1[s1 >>> 8 & 255] ^ TE2[s2 >>> 16 & 255] ^ TE3[s3 >>> 24] ^ m32;
    t1 = TE0[s1 & 255] ^ TE1[s2 >>> 8 & 255] ^ TE2[s3 >>> 16 & 255] ^ TE3[s0 >>> 24] ^ m33;
    t2 = TE0[s2 & 255] ^ TE1[s3 >>> 8 & 255] ^ TE2[s0 >>> 16 & 255] ^ TE3[s1 >>> 24] ^ m34;
    t3 = TE0[s3 & 255] ^ TE1[s0 >>> 8 & 255] ^ TE2[s1 >>> 16 & 255] ^ TE3[s2 >>> 24] ^ m35;
    dst32[p] = c0 = (sbox[t0 & 255] | sbox[t1 >>> 8 & 255] << 8 | sbox[t2 >>> 16 & 255] << 16 | sbox[t3 >>> 24] << 24) ^ m36;
    dst32[p + 1] = c1 = (sbox[t1 & 255] | sbox[t2 >>> 8 & 255] << 8 | sbox[t3 >>> 16 & 255] << 16 | sbox[t0 >>> 24] << 24) ^ m37;
    dst32[p + 2] = c2 = (sbox[t2 & 255] | sbox[t3 >>> 8 & 255] << 8 | sbox[t0 >>> 16 & 255] << 16 | sbox[t1 >>> 24] << 24) ^ m38;
    dst32[p + 3] = c3 = (sbox[t3 & 255] | sbox[t0 >>> 8 & 255] << 8 | sbox[t1 >>> 16 & 255] << 16 | sbox[t2 >>> 24] << 24) ^ m39;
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
    let t0 = 0, t1 = 0, t2 = 0, t3 = 0;
    if (o > 4) {
      t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ k4;
      t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ k5;
      t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ k6;
      t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ k7;
      s0 = TD0[t0 & 255] ^ TD1[t3 >>> 8 & 255] ^ TD2[t2 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ k8;
      s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t3 >>> 16 & 255] ^ TD3[t2 >>> 24] ^ k9;
      s2 = TD0[t2 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t3 >>> 24] ^ k10;
      s3 = TD0[t3 & 255] ^ TD1[t2 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ k11;
      if (o > 12) {
        t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ k12;
        t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ k13;
        t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ k14;
        t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ k15;
        s0 = TD0[t0 & 255] ^ TD1[t3 >>> 8 & 255] ^ TD2[t2 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ k16;
        s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t3 >>> 16 & 255] ^ TD3[t2 >>> 24] ^ k17;
        s2 = TD0[t2 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t3 >>> 24] ^ k18;
        s3 = TD0[t3 & 255] ^ TD1[t2 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ k19;
      }
    }
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m0;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m1;
    t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m2;
    t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m3;
    s0 = TD0[t0 & 255] ^ TD1[t3 >>> 8 & 255] ^ TD2[t2 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m4;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t3 >>> 16 & 255] ^ TD3[t2 >>> 24] ^ m5;
    s2 = TD0[t2 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t3 >>> 24] ^ m6;
    s3 = TD0[t3 & 255] ^ TD1[t2 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m7;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m8;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m9;
    t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m10;
    t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m11;
    s0 = TD0[t0 & 255] ^ TD1[t3 >>> 8 & 255] ^ TD2[t2 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m12;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t3 >>> 16 & 255] ^ TD3[t2 >>> 24] ^ m13;
    s2 = TD0[t2 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t3 >>> 24] ^ m14;
    s3 = TD0[t3 & 255] ^ TD1[t2 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m15;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m16;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m17;
    t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m18;
    t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m19;
    s0 = TD0[t0 & 255] ^ TD1[t3 >>> 8 & 255] ^ TD2[t2 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m20;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t3 >>> 16 & 255] ^ TD3[t2 >>> 24] ^ m21;
    s2 = TD0[t2 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t3 >>> 24] ^ m22;
    s3 = TD0[t3 & 255] ^ TD1[t2 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m23;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m24;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m25;
    t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m26;
    t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m27;
    s0 = TD0[t0 & 255] ^ TD1[t3 >>> 8 & 255] ^ TD2[t2 >>> 16 & 255] ^ TD3[t1 >>> 24] ^ m28;
    s1 = TD0[t1 & 255] ^ TD1[t0 >>> 8 & 255] ^ TD2[t3 >>> 16 & 255] ^ TD3[t2 >>> 24] ^ m29;
    s2 = TD0[t2 & 255] ^ TD1[t1 >>> 8 & 255] ^ TD2[t0 >>> 16 & 255] ^ TD3[t3 >>> 24] ^ m30;
    s3 = TD0[t3 & 255] ^ TD1[t2 >>> 8 & 255] ^ TD2[t1 >>> 16 & 255] ^ TD3[t0 >>> 24] ^ m31;
    t0 = TD0[s0 & 255] ^ TD1[s3 >>> 8 & 255] ^ TD2[s2 >>> 16 & 255] ^ TD3[s1 >>> 24] ^ m32;
    t1 = TD0[s1 & 255] ^ TD1[s0 >>> 8 & 255] ^ TD2[s3 >>> 16 & 255] ^ TD3[s2 >>> 24] ^ m33;
    t2 = TD0[s2 & 255] ^ TD1[s1 >>> 8 & 255] ^ TD2[s0 >>> 16 & 255] ^ TD3[s3 >>> 24] ^ m34;
    t3 = TD0[s3 & 255] ^ TD1[s2 >>> 8 & 255] ^ TD2[s1 >>> 16 & 255] ^ TD3[s0 >>> 24] ^ m35;
    dst32[p] = (invSbox[t0 & 255] | invSbox[t3 >>> 8 & 255] << 8 | invSbox[t2 >>> 16 & 255] << 16 | invSbox[t1 >>> 24] << 24) ^ m36 ^ c0;
    dst32[p + 1] = (invSbox[t1 & 255] | invSbox[t0 >>> 8 & 255] << 8 | invSbox[t3 >>> 16 & 255] << 16 | invSbox[t2 >>> 24] << 24) ^ m37 ^ c1;
    dst32[p + 2] = (invSbox[t2 & 255] | invSbox[t1 >>> 8 & 255] << 8 | invSbox[t0 >>> 16 & 255] << 16 | invSbox[t3 >>> 24] << 24) ^ m38 ^ c2;
    dst32[p + 3] = (invSbox[t3 & 255] | invSbox[t2 >>> 8 & 255] << 8 | invSbox[t1 >>> 16 & 255] << 16 | invSbox[t0 >>> 24] << 24) ^ m39 ^ c3;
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

// src/constants.js
var PORTAL_HOST = "dcs.oytlaz.com";
var PORTAL_HOST_SPARE = "dcs.lhnab.com";
var APK = "com.global.latinomob";
var APK_VER = "41107";
var SPKG_VER = "15";
var DEVICE = {
  appLanguage: "en",
  cpu: "arm64-v8a",
  hardwareInfo: "qcom",
  loginType: "3",
  model: "Samsung Galaxy A54",
  product: "a54xq",
  apkVersion: "41107",
  appId: "com.global.latinomob",
  portalCode: "ltmob",
  sysVersion: "15"
};
var PWD_SALT = "ntFT65w6itH!lHCPw7D=@qnsFC5adD28";
var EDC005_HEX = "edc005119b59a57f36fc3e045c9105f8c3582653c4546d557beb3a0d59c67735";
var B64_ALPHABET = "jWB7YtC3n9iXbEkUcJl1VxF4STpQoOIaRmh2M-efAgLwPqGr6uyD5vNsdH_Kz0Z8";
var PORTAL_COOKIE_HEADERS = "Content-type: application/json;charset=utf-8\r\napkVer: 70409\r\nspkgVer: 2023-03-07 12:22:37_31_12_\r\napk: com.android.mgsandroid\r\nCache-Control: no-store\r\n";

// src/crypto.js
function utf8Encode(str2) {
  const s = String(str2 == null ? "" : str2);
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
var EDC005 = hexToBytes3(EDC005_HEX);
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
  const shared = x255192(scalar, EDC005);
  return md5(concat(shared, EDC005, x25519Base(scalar)));
}
var REV = {};
for (let i2 = 0; i2 < B64_ALPHABET.length; i2++) REV[B64_ALPHABET[i2]] = i2;
function customB64Encode(bytes) {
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
function customB64Decode(str2) {
  let s = str2;
  while (s.length > 0 && s[s.length - 1] === "=") s = s.slice(0, -1);
  if (s.length % 4 === 1) throw new Error("custom_b64: longitud inv\xE1lida");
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
function contentEncrypt(plain, keyD) {
  return customB64Encode(cbc(keyD, keyD).encrypt(plain));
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
function bindPassword(pwd, salt) {
  const md52 = md5Hex(pwd + salt);
  const key = utf8(salt).slice(0, 16);
  return md52 + stdB64Encode(ecb(key).encrypt(utf8(pwd)));
}
function contentDecrypt(blob, keyD) {
  return cbc(keyD, keyD).decrypt(customB64Decode(blob));
}
function mintCookieS(f164) {
  return customB64Encode(concat(COOKIE_S_MAGIC, f164));
}
function mintCookieD(scalar) {
  return contentEncrypt(utf8(PORTAL_COOKIE_HEADERS), deriveKeyD(scalar));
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
  constructor(returnCode, message, path) {
    super(`${path}: returnCode=${returnCode} ${JSON.stringify(message)}`);
    this.name = "PortalError";
    this.returnCode = returnCode;
    this.detail = message;
  }
};
function buildRequestBody(sess, endpoint, bean, { authed = true, host } = {}) {
  const deviceBody = { ...DEVICE, sn: sess.sn || "", deviceToken: "", reserve1: "" };
  const body = {
    ...deviceBody,
    ...authed ? { userId: sess.userId || "", userToken: sess.userToken } : {},
    ...bean || {}
  };
  const wire = contentEncrypt(utf8Encode(JSON.stringify(body)), sess.keyD);
  return {
    url: "https://" + (host || PORTAL_HOST) + "/api/portalCore/" + endpoint,
    headers: {
      apk: APK,
      apkVer: APK_VER,
      spkgVer: SPKG_VER,
      "Content-type": "application/json;charset=utf-8",
      "Cache-Control": "no-store",
      Cookie: cookieHeader(sess)
    },
    body: wire
  };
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
    let pt = contentDecrypt(txt, keyD);
    if (pt[0] === 31 && pt[1] === 139) pt = gunzipSync(pt);
    obj = JSON.parse(utf8Decode(pt));
  } catch (e) {
    throw new PortalError("decode", "respuesta no descifrable: " + (e && e.name), "portal");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new PortalError("decode", "respuesta descifrada no es objeto JSON", "portal");
  }
  return obj;
}
async function call(sess, endpoint, bean, { authed = true, host, fetchImpl } = {}) {
  const f = fetchImpl || globalThis.kino?.fetch;
  if (typeof f !== "function") throw new PortalError("transport", "fetch no disponible", endpoint);
  let lastErr;
  for (const h of host ? [host] : hostOrder()) {
    let ans;
    try {
      const { url, headers, body } = buildRequestBody(sess, endpoint, bean, { authed, host: h });
      const res = await f(url, { method: "POST", headers, body, cookies: false });
      const status = Number(res?.status) || 0;
      let text2;
      if (typeof res?.text === "function") text2 = await res.text();
      else if (typeof res?.body === "string") text2 = res.body;
      else if (res?.body instanceof Uint8Array) text2 = utf8Decode(res.body);
      else text2 = "";
      ans = decodeResponse(text2, sess.keyD, status);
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

// src/auth.js
var ACCEPTED_DOMAINS = /* @__PURE__ */ new Set([
  "@gmail.com",
  "@gmail.com.br",
  "@hotmail.com",
  "@hotmail.com.br",
  "@outlook.com",
  "@outlook.com.br",
  "@live.com",
  "@uol.com.br",
  "@bol.com.br",
  "@yahoo.com",
  "@yahoo.com.br",
  "@ymail.com",
  "@globomail.com",
  "@msn.com",
  "@aol.com",
  "@live.cl",
  "@hotmail.cl",
  "@outlook.es",
  "@outlook.com.mx",
  "@outlook.com.ar",
  "@outlook.com.pe",
  "@outlook.com.co",
  "@outlook.cl",
  "@hotmail.br",
  "@hotmail.es",
  "@hotmail.com.mx",
  "@hotmail.com.ar",
  "@hotmail.com.pe",
  "@hotmail.com.co",
  "@yahoo.es",
  "@yahoo.com.mx",
  "@yahoo.com.ar",
  "@yahoo.com.pe",
  "@yahoo.com.co",
  "@yahoo.cl",
  "@live.com.cl",
  "@live.com.ar",
  "@live.com.mx"
]);
var _cached = null;
function cfg(key) {
  const c = globalThis.kino && globalThis.kino.config;
  const v = c && typeof c.get === "function" ? c.get(key) : void 0;
  return typeof v === "string" ? v.trim() : "";
}
function authError(msg) {
  const k = globalThis.kino;
  if (k && typeof k.error === "function") return k.error("auth_required", msg);
  const e = new Error(msg);
  e.code = "auth_required";
  return e;
}
function log(...args) {
  try {
    const k = globalThis.kino;
    if (k && typeof k.log === "function") k.log(...args);
  } catch (_) {
  }
}
function hasSession() {
  if (cfg("email") && cfg("password")) return true;
  if (_cached && !stale(_cached)) return true;
  const s = loadStored();
  return !!(s && !stale(s));
}
function credentials() {
  const email = cfg("email");
  const password = cfg("password");
  if (!email || !password) throw authError("Inicia sesi\xF3n en la pantalla de TeleLatino");
  return { email, password };
}
function loginBean({ email, password } = credentials()) {
  return {
    accountType: "2",
    areaCode: "",
    channel: "default",
    macAddr: "02:00:00:00:00:00",
    matadata: "",
    // (sic) así lo espera el portal
    password: md5Hex(password + PWD_SALT),
    signdata: "",
    type: "1",
    userName: email,
    verificationCode: "",
    verificationToken: ""
  };
}
function jwtPayload(token) {
  const seg = String(token || "").split(".")[1] || "";
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const out = [];
  let val = 0;
  let bits2 = 0;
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
    memberUntil: until || ""
  };
}
function membershipExpired(meta, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(meta?.memberUntil || ""));
  if (m) return now >= new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  const days = meta?.remainingDays;
  if (typeof days === "number" && Number.isFinite(days) && meta.loginAt) return now >= meta.loginAt + days * 864e5;
  return false;
}
function daysLeft(meta, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(meta?.memberUntil || ""));
  let end = null;
  if (m) end = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  else if (typeof meta?.remainingDays === "number" && Number.isFinite(meta.remainingDays) && meta.loginAt) end = meta.loginAt + meta.remainingDays * 864e5;
  return end === null ? null : Math.max(0, Math.ceil((end - now) / 864e5));
}
async function login(sess, { fetchImpl, creds } = {}) {
  const ans = await call(sess, "v8/login", loginBean(creds), { authed: false, fetchImpl });
  const data = ans.data || {};
  if (!data.userToken) throw new Error("login TeleLatino: el portal no devolvi\xF3 userToken");
  sess.userToken = data.userToken;
  sess.userId = data.userId || "";
  sess.meta = accountMeta(data);
  return sess;
}
var SNTOKEN_SALT = PWD_SALT;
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
  if (!snTok) throw new Error("TeleLatino no devolvi\xF3 snToken");
  const sn = (tokData.sn || md5Hex(snTok + SNTOKEN_SALT)).toLowerCase();
  sess.sn = sn;
  log("register: snToken ok", { snTok: snTok.slice(0, 8), sn: sn.slice(0, 8) });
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
  if (!sess.userToken) throw new Error("TeleLatino no devolvi\xF3 sesi\xF3n an\xF3nima");
  log("register: active ok", { userId: sess.userId });
  return sess;
}
var REG_KEY = "tl:reg";
function saveReg(sess, email) {
  const st = store();
  if (!st) return;
  try {
    st.set(REG_KEY, JSON.stringify({
      scalar: bytesToHex3(sess.scalar),
      sn: sess.sn,
      userId: sess.userId,
      userToken: sess.userToken,
      email
    }));
  } catch (_) {
  }
}
function loadReg() {
  const st = store();
  if (!st) return null;
  try {
    const o = JSON.parse(st.get(REG_KEY) || "null");
    if (!o || !o.scalar || !o.userToken) return null;
    const sess = sessionFromScalar(hexToBytes3(o.scalar));
    sess.sn = o.sn || "";
    sess.userId = o.userId || "";
    sess.userToken = o.userToken;
    return { sess, email: o.email || "" };
  } catch (_) {
    return null;
  }
}
function clearReg() {
  const st = store();
  if (st && typeof st.remove === "function") {
    try {
      st.remove(REG_KEY);
    } catch (_) {
    }
  }
}
async function sendEmailCode(email, { fetchImpl } = {}) {
  log("register: sendEmailCode", { email });
  const at = email.lastIndexOf("@");
  if (at < 0 || !ACCEPTED_DOMAINS.has(email.slice(at).toLowerCase()))
    throw authError("Correo no aceptado por TeleLatino. Usa Gmail, Hotmail, Yahoo u Outlook.");
  const sess = await anonSession({ fetchImpl });
  await call(sess, "v2/sendEmailVerifyCode", { email, type: "1" }, { fetchImpl });
  log("register: sendEmailVerifyCode ok", { email });
  saveReg(sess, email);
}
async function validateCode(code, { fetchImpl } = {}) {
  const reg = loadReg();
  if (!reg) throw authError("Pide el c\xF3digo de verificaci\xF3n otra vez");
  const { sess, email } = reg;
  log("register: validateCode", { email });
  await call(sess, "v2/validateVerifyCode", { email, type: "1", verifyCode: code }, { fetchImpl });
  log("register: validateVerifyCode ok");
}
async function registerByEmail(password, { fetchImpl } = {}) {
  const reg = loadReg();
  if (!reg) throw authError("Pide el c\xF3digo de verificaci\xF3n otra vez");
  const { sess, email } = reg;
  log("register: registerByEmail start", { email });
  await call(sess, "v2/bindEmail", { email, type: "1", pwd: bindPassword(password, PWD_SALT) }, { fetchImpl });
  log("register: bindEmail ok");
  clearReg();
  const acc = await signIn(email, password, { fetchImpl });
  log("register: signIn ok", { email: acc.email, remainingDays: acc.remainingDays });
  return acc;
}
function store() {
  const s = globalThis.kino && globalThis.kino.storage;
  return s && typeof s.get === "function" && typeof s.set === "function" ? s : null;
}
function storeKey(email = cfg("email")) {
  return email ? "tl:session:" + md5Hex(email) : null;
}
function loadStored() {
  const st = store();
  const key = storeKey();
  if (!st || !key) return null;
  try {
    const raw = st.get(key);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || typeof o.scalar !== "string" || !o.userToken) return null;
    const sess = sessionFromScalar(hexToBytes3(o.scalar));
    sess.userToken = o.userToken;
    sess.userId = o.userId || "";
    sess.meta = o.meta || null;
    return sess;
  } catch (_) {
    return null;
  }
}
function saveStored(sess, email) {
  const st = store();
  const key = storeKey(email);
  if (!st || !key) return;
  try {
    st.set(
      key,
      JSON.stringify({
        scalar: bytesToHex3(sess.scalar),
        userToken: sess.userToken,
        userId: sess.userId,
        meta: sess.meta || null
      })
    );
  } catch (_) {
  }
}
function stale(sess, now = Date.now()) {
  return !sess.meta || sess.meta.tokenExp > 0 && now >= sess.meta.tokenExp;
}
async function getSession({ fetchImpl } = {}) {
  if (_cached && !stale(_cached)) return _cached;
  const stored = loadStored();
  if (stored && !stale(stored)) {
    _cached = stored;
    return stored;
  }
  if (stored) {
    try {
      const hd = (await call(stored, "v5/heartbeat", {}, { fetchImpl })).data || {};
      if (hd.userToken) {
        stored.userToken = hd.userToken;
        stored.meta = { ...stored.meta || {}, loginAt: (stored.meta || {}).loginAt || Date.now(), tokenExp: Date.now() + (Number(hd.availableTime) || 28800) * 1e3 };
        _cached = stored;
        saveStored(stored);
        return stored;
      }
    } catch (_) {
    }
  }
  const sess = await login(newSession(), { fetchImpl });
  _cached = sess;
  saveStored(sess);
  return sess;
}
async function signIn(email, password, { fetchImpl } = {}) {
  const sess = await login(newSession(), { fetchImpl, creds: { email, password } });
  _cached = sess;
  saveStored(sess, email);
  return { email, ...sess.meta };
}
async function account({ fetchImpl } = {}) {
  if (!cfg("email") || !cfg("password")) return null;
  const sess = await getSession({ fetchImpl });
  return { email: cfg("email"), ...sess.meta };
}
function resetSession() {
  _cached = null;
  const st = store();
  const key = storeKey();
  if (st && key && typeof st.remove === "function") {
    try {
      st.remove(key);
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
  const sess = await getSession({ fetchImpl });
  try {
    return await fn(sess);
  } catch (e) {
    if (!isExpired(e)) throw e;
    resetSession();
    const fresh = await getSession({ fetchImpl });
    return await fn(fresh);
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
function decodeRef(ref) {
  const s = String(ref == null ? "" : ref);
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
  if (kind === "cat") return { kind: "category", name: rest };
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
  const t2 = title.replace(BRACKETS, " ").replace(SEASON, " ").replace(LANGUAGE, " ").replace(/[\s_.:;,|/\\-]+/g, " ").trim();
  return t2.length >= 2 ? t2 : "";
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
  const t2 = String(name || "").trim();
  const cut = t2.lastIndexOf("_");
  if (cut < 0) return false;
  const rest = t2.slice(cut + 1).trim();
  return /^\d+$/.test(rest) || rest.replace(/[\s_-]*\d+$/, "").trim() === t2.slice(0, cut).trim();
}

// src/catalog.js
var PAGE_SIZE = 25;
function posterFrom(list) {
  if (!Array.isArray(list)) return "";
  const by = (t2) => list.find((p) => p && p.fileType === t2 && p.fileUrl);
  return (by("poster") || by("icon") || list.find((p) => p && p.fileUrl) || {}).fileUrl || "";
}
var IMDB_ID = /^tt\d{5,10}$/;
function detailInfo(a) {
  const x2 = a || {};
  const out = {};
  if (x2.name) out.title = String(x2.name);
  const poster = posterFrom(x2.posterList);
  if (poster) out.poster = poster;
  const stage = Array.isArray(x2.posterList) && x2.posterList.find((p) => p && p.fileType === "stage" && p.fileUrl);
  if (stage) out.backdrop = stage.fileUrl;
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
  if (IMDB_ID.test(imdb)) out.ids = { imdb };
  return out;
}
async function details(ref, { fetchImpl } = {}) {
  try {
    const d = decodeRef(ref);
    if (d.kind !== "item" || d.type !== "1" || !d.contentId) return null;
    const ans = await withAuth(
      (sess) => call(sess, "v4/getItemData", { contentId: d.contentId, language: "en", sortType: "", type: "1" }, { fetchImpl }),
      { fetchImpl }
    );
    const info = detailInfo(ans?.data?.assetData);
    return Object.keys(info).length ? info : null;
  } catch (_) {
    return null;
  }
}
function mapResource(r) {
  const x2 = r || {};
  const id = x2.contentId || x2.id;
  const sf = x2.seriesFlag;
  const isSeries = sf !== void 0 && sf !== null && sf !== 0 && sf !== "0" && sf !== false && sf !== "false" && sf !== "" || String(x2.type) === "0";
  const kind = isSeries ? "series" : "movie";
  const stage = Array.isArray(x2.posterList) && x2.posterList.find((p) => p && p.fileType === "stage" && p.fileUrl);
  const score = Number(x2.score);
  return {
    id: id == null ? id : String(id),
    ref: itemRef(id, kind === "series" ? "0" : "1"),
    title: x2.name || x2.title || "",
    kind,
    poster: x2.imgUrl || x2.posterUrl || x2.cover || x2.verticalImg || posterFrom(x2.posterList),
    year: x2.year || x2.releaseYear || String(x2.releaseTime || "").slice(0, 4),
    overview: x2.description || x2.intro || "",
    backdrop: stage ? stage.fileUrl : "",
    ...Number.isFinite(score) && score > 0 && score <= 10 ? { score } : {}
  };
}
function rawList(ans) {
  const rr = ans?.data?.resourceResult;
  const list = rr?.list || rr?.resourceList;
  return Array.isArray(list) ? list : [];
}
function extractList(list) {
  const items = list.map(mapResource).filter((i2) => i2.id);
  return collapseSeasons(items, (it) => ({ title: it.title, series: it.kind === "series" })).map(
    (it) => it.kind === "series" ? { ...it, title: displaySeriesTitle(it.title) } : it
  );
}
async function searchPage(value, page2, fetchImpl) {
  const ans = await withAuth(
    (sess) => call(
      sess,
      "searchResourceOrPerson",
      { value, type: "4", pageNum: page2, pageSize: PAGE_SIZE },
      { fetchImpl }
    ),
    { fetchImpl }
  );
  const list = rawList(ans);
  return { items: extractList(list), full: list.length === PAGE_SIZE };
}
async function search(query, { fetchImpl } = {}) {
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
  return Array.isArray(tags) ? tags.map((t2) => ({ id: t2, title: t2 })) : [];
}
async function browse(ref, cursor, { fetchImpl } = {}) {
  if (!hasSession()) return { items: [] };
  const d = decodeRef(ref);
  const genre = d.kind === "category" ? d.name : typeof ref === "string" ? ref : ref?.id || ref?.genre;
  const page2 = Math.max(1, parseInt(cursor || "1", 10) || 1);
  const { items, full } = await searchPage(genre, page2, fetchImpl);
  const next = full ? String(page2 + 1) : void 0;
  return next ? { items, next } : { items };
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
async function home({ fetchImpl } = {}) {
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
function safeParse(text2) {
  try {
    return JSON.parse(text2);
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

// src/episodeEnrich.js
var IMDB = /^tt\d{7,}$/;
var INT = /^[+-]?\d+$/;
var GENERIC_TITLE = /^(?:(?:capitulo|episodio|chapter|episode|cap|ep|e)\.?\s*#?\s*)?\d*$/;
var TRAILING_NUMBER = /[\s._-]*\d+$/;
var plainTitle = (s) => s.toLowerCase().normalize("NFD").replace(/\p{Mn}+/gu, "").replace(/\s+/g, " ").trim();
function isGenericTitle(s) {
  if (typeof s !== "string") return true;
  const t2 = plainTitle(s);
  if (GENERIC_TITLE.test(t2)) return true;
  const cut = t2.lastIndexOf("_");
  if (cut < 0) return false;
  const series = t2.slice(0, cut).trim();
  const rest = t2.slice(cut + 1).trim();
  return GENERIC_TITLE.test(rest) || TRAILING_NUMBER.test(rest) && rest.replace(TRAILING_NUMBER, "").trim() === series;
}
var str = (v) => typeof v === "string" ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : "";
function toIntOrNull(v) {
  const t2 = typeof v === "string" ? v : typeof v === "number" ? String(v) : null;
  if (t2 === null || !INT.test(t2.trim())) return null;
  const n = Number(t2.trim());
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
async function enrich(raw, tmdb, deadline) {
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
    if (!fromTmdb) return { extra: /* @__PURE__ */ new Map(), series };
    let acrossSeasons = false;
    const expected = raw.declared !== null && raw.declared > 0 ? raw.declared : raw.items.length;
    if (expected !== fromTmdb.length) {
      const merged = fromTmdb.length < expected ? await acrossTmdbSeasons(tmdb, series.tmdbId, raw.season, expected, deadline) : null;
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
var MIN_LEFT_MS = 500;
var IMG = "https://image.tmdb.org/t/p";
var IMDB_ID2 = /^tt\d{7,}$/;
var AIR_DATE = /^\d{4}-\d{2}-\d{2}$/;
var INT2 = /^[+-]?\d+$/;
var MIN_RUNTIME = 1;
var MAX_RUNTIME = 1e3;
var isObj = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
var text = (v) => typeof v === "string" ? v : "";
var blank = (s) => s.trim() === "";
function optInt(v) {
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === "string" && INT2.test(v.trim())) return Number(v.trim());
  return 0;
}
var imageUrl = (path, size) => typeof path !== "string" || blank(path) || path === "null" ? "" : `${IMG}/${size}${path}`;
var plainWords = (t2) => String(t2).toLowerCase().normalize("NFD").replace(/\p{Mn}+/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function parseSeriesByImdb(body) {
  const o = isObj(body) ? body : null;
  const tv = o && Array.isArray(o.tv_results) && isObj(o.tv_results[0]) ? o.tv_results[0] : null;
  if (tv === null) return null;
  const tmdbId = optInt(tv.id);
  if (tmdbId <= 0) return null;
  return { tmdbId, title: text(tv.name), poster: imageUrl(tv.poster_path, "w500"), backdrop: imageUrl(tv.backdrop_path, "w1280") };
}
function pickSeriesByTitle(body, title) {
  const o = isObj(body) ? body : null;
  const want = plainWords(title);
  if (!o || !Array.isArray(o.results) || want === "") return null;
  const hits = o.results.filter((r2) => isObj(r2) && optInt(r2.id) > 0).slice(0, 10);
  const forms = (r2) => [plainWords(text(r2.name)), plainWords(text(r2.original_name))];
  const exact = hits.filter((r2) => forms(r2).includes(want));
  let r = null;
  if (exact.length === 1) r = exact[0];
  else if (exact.length === 0) {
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
  return r === null ? null : { tmdbId: optInt(r.id), title: text(r.name), poster: imageUrl(r.poster_path, "w500"), backdrop: imageUrl(r.backdrop_path, "w1280") };
}
function parseSeasonEpisodes(body) {
  const o = isObj(body) ? body : null;
  if (!o) return null;
  const list = Array.isArray(o.episodes) ? o.episodes : [];
  return list.filter(isObj).map((e) => {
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
  async function read(path, params, deadline) {
    try {
      if (typeof deadline === "number" && deadline - now() < MIN_LEFT_MS) return null;
      if (typeof kino.tmdb !== "function") return null;
      const body = await kino.tmdb(path, { ...params });
      return isObj(body) ? body : null;
    } catch (_) {
      return null;
    }
  }
  async function seriesByImdb(imdbId, deadline) {
    if (typeof imdbId !== "string" || !IMDB_ID2.test(imdbId)) return null;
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
  return { seriesByImdb, seriesByTitle, seriesSeasons, seasonEpisodes };
}

// src/vod.js
var GETSLBINFO_BEAN = {
  hasPay: "0",
  userIdentity: "1",
  type: "merge",
  appVer: APK_VER,
  lang: "en",
  encMediaSupported: 1,
  appParams: "",
  pipFlag: "0",
  deviceTag: ""
};
function safeDecode(s) {
  try {
    return decodeURIComponent(String(s).replace(/\+/g, " "));
  } catch (_) {
    return String(s);
  }
}
function parseQuery(str2) {
  let s = String(str2 == null ? "" : str2);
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
    return await call(sess, "v15/getSlbInfo", GETSLBINFO_BEAN, { fetchImpl });
  } catch (e) {
    if (e instanceof PortalError && (String(e.returnCode) === "1" || String(e.message).includes("\u53C2\u6570"))) {
      return await call(
        sess,
        "v15/getSlbInfo",
        { ...GETSLBINFO_BEAN, mediaCodeList: [], liveCodeList: [] },
        { fetchImpl }
      );
    }
    throw e;
  }
}
var QUALITY = { "1080p": 0, "720p": 1, "480p": 2 };
function rankVariants(variants) {
  const score = (v) => (QUALITY[String(v.quality || "").toLowerCase()] ?? 3) * 10 + (String(v.encodeFormat).toLowerCase() === "h265" ? 2 : 0) + (v.videoFormat && String(v.videoFormat).toLowerCase() !== "mp4" ? 1 : 0);
  return variants.map((v, i2) => ({ v, i: i2, s: score(v) })).sort((a, b) => a.s - b.s || a.i - b.i).map((x2) => x2.v);
}
var MAX_ALTERNATIVES = 8;
var AUTH_MARGIN_S = 300;
async function resolve(ref, { fetchImpl } = {}) {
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
  const arr = a.simpleProgramList || d.episodeList || d.seriesList || d.episodes || [];
  const sibs = (Array.isArray(a.sameSeasonSeriesList) ? a.sameSeasonSeriesList : []).map((s) => ({ id: String(s && s.contentId || ""), number: Number(s && s.seasonNumber) })).filter((s) => /^[A-Za-z0-9._~-]{1,128}$/.test(s.id) && Number.isInteger(s.number) && s.number >= 1).sort((x2, y) => x2.number - y.number);
  const own = sibs.find((s) => s.id === String(seriesId));
  const season = own ? own.number : 1;
  const episodes3 = [];
  (Array.isArray(arr) ? arr : []).forEach((e, i2) => {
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
var ENRICH_DEADLINE_MS = 15e3;
async function enrichEpisodes(answer, asset, seriesId, deadline) {
  try {
    const raw = rawDetail(asset, String(seriesId));
    const { extra, series } = await enrich(raw, makeTmdb(), deadline);
    for (const ep of answer.episodes) {
      const t2 = extra.get(ep.number);
      if (!t2) continue;
      if (t2.title && isGenericTitle(ep.title)) ep.title = t2.title;
      if (t2.still && !ep.still) ep.still = t2.still;
      if (t2.overview && !ep.overview) ep.overview = t2.overview;
      if (t2.airDate) ep.airDate = t2.airDate;
      if (t2.runtimeMinutes) ep.runtimeMinutes = t2.runtimeMinutes;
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
          await enrichEpisodes(out, ans.data && ans.data.assetData, seriesId, deadline);
          return out;
        }
      }
      return { episodes: [] };
    },
    { fetchImpl }
  );
}

// src/logo.js
var LOGO = "data:image/png;base64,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";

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
    title: "Bienvenido a TeleLatino",
    body: "Este plugin conecta tu cuenta de TeleLatino con Kino: lo mantenemos y lo arreglamos cada vez que el servicio cambia, para que tus pel\xEDculas y series sigan cargando.",
    pitch: "Apoyar es voluntario: si TeleLatino te sirve, con lo que quieras, desde 1 d\xF3lar, nos ayudas a mantenerlo vivo para ti y para todos.",
    support: "\xBFQuieres apoyar?",
    kofi: "\u2615 Apoyar en Ko-fi",
    cafecito: "\u2615 Apoyar en Cafecito",
    scan: "O escanea el c\xF3digo con tu celular:",
    enter: "Ingresar",
    enterHint: "Puedes entrar ahora, apoyes o no."
  },
  en: {
    title: "Welcome to TeleLatino",
    body: "This plugin connects your TeleLatino account to Kino: we maintain it and fix it every time the service changes, so your movies and series keep loading.",
    pitch: "Support is voluntary: if TeleLatino is useful to you, any amount from 1 dollar helps keep it alive for you and everyone.",
    support: "Want to support?",
    kofi: "\u2615 Support on Ko-fi",
    cafecito: "\u2615 Support on Cafecito",
    scan: "Or scan the code with your phone:",
    enter: "Enter",
    enterHint: "You can come in now, whether you support or not."
  }
};
function paywallView(ctx) {
  const tv = ctx && ctx.device === "tv";
  const children = [
    { type: "Image", key: "pwLogo", url: LOGO, aspect: "1:1", fit: "contain", h: 96, alt: "TeleLatino", altEn: "TeleLatino" },
    { type: "Card", key: "pwSupportCard", variant: "outlined", children: [{ type: "Column", key: "pwSupportIn", padding: 16, gap: 12, crossAxisAlignment: "center", children: [
      { type: "Text", key: "pwSupport", style: "h4", bold: true, textAlign: "center", text: T.es.support, textEn: T.en.support },
      { type: "Text", key: "pwPitch", style: "p", textAlign: "center", text: T.es.pitch, textEn: T.en.pitch },
      { type: "ElevatedButton", key: "pwKofi", labelText: T.es.kofi, labelTextEn: T.en.kofi, onPressed: "pwKofi" },
      { type: "ElevatedButton", key: "pwCafecito", labelText: T.es.cafecito, labelTextEn: T.en.cafecito, onPressed: "pwCafecito" },
      ...tv ? [
        { type: "Text", key: "pwScan", style: "caption", color: "muted", textAlign: "center", text: T.es.scan, textEn: T.en.scan },
        { type: "Row", key: "pwQrs", mainAxisAlignment: "center", gap: 24, children: [
          { type: "Column", key: "pwQrK", crossAxisAlignment: "center", gap: 4, children: [
            { type: "QrImage", key: "pwQr", value: KOFI, size: "medium" },
            { type: "Text", key: "pwUrl", style: "caption", color: "muted", text: "Ko-fi" }
          ] },
          { type: "Column", key: "pwQrC", crossAxisAlignment: "center", gap: 4, children: [
            { type: "QrImage", key: "pwQr2", value: CAFECITO, size: "medium" },
            { type: "Text", key: "pwUrl2", style: "caption", color: "muted", text: "Cafecito" }
          ] }
        ] }
      ] : []
    ] }] },
    { type: "ElevatedButton", key: "pwEnter", autofocus: true, labelText: T.es.enter, labelTextEn: T.en.enter, onPressed: "pwEnter" },
    { type: "Text", key: "pwEnterHint", style: "caption", color: "muted", textAlign: "center", text: T.es.enterHint, textEn: T.en.enterHint }
  ];
  return {
    type: "Scaffold",
    appBar: {
      type: "AppBar",
      title: "TeleLatino",
      titleEn: "TeleLatino",
      mergeWithKinoBar: true,
      dense: true,
      leading: { type: "IconButton", icon: "close", labelText: "Cerrar", labelTextEn: "Close", onPressed: { close: true } }
    },
    body: { type: "SingleChildScrollView", key: "paywall", children: [{ type: "Column", key: "pwCol", crossAxisAlignment: "center", padding: 24, gap: 16, children }] }
  };
}

// src/screen.js
var EMAIL_RE = "^[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}$";
var t = (text2, textEn, extra) => ({ type: "Text", text: text2, textEn, ...extra });
function bar(title, titleEn, leading) {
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
var pad2 = (n) => String(n).padStart(2, "0");
function fmtDate(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function fmtPortalDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}
var logoHero = {
  type: "Card",
  key: "hero",
  radius: "large",
  background: "surface",
  children: [
    { type: "Column", padding: 24, gap: 12, crossAxisAlignment: "center", children: [
      { type: "Image", key: "heroLogo", url: LOGO, aspect: "1:1", fit: "contain", h: 96, alt: "TeleLatino", altEn: "TeleLatino" },
      t("TeleLatino", "TeleLatino", { style: "h2", bold: true })
    ] }
  ]
};
function welcome(expired) {
  return page(bar("TeleLatino", "TeleLatino", closeBtn), [
    ...expired ? [{
      type: "MaterialBanner",
      role: "warning",
      title: "Tu prueba termin\xF3",
      titleEn: "Your trial ended",
      text: "Los 7 d\xEDas de esta cuenta se acabaron. Crea una cuenta nueva o entra con otra.",
      textEn: "This account's 7 days are over. Create a new account or sign in with another."
    }] : [],
    logoHero,
    t("Pel\xEDculas y series, directo en Kino", "Movies and series, right inside Kino", { style: "h2", bold: true }),
    t(
      "Para verlas necesitas una cuenta de TeleLatino. Cr\xE9ala aqu\xED mismo en un minuto.",
      "You need a TeleLatino account to watch. Create one right here in a minute.",
      { color: "muted" }
    ),
    { type: "Button", key: "goRegister", variant: "primary", icon: "person", labelText: "Crear cuenta \xB7 7 d\xEDas de prueba", labelTextEn: "Create account \xB7 7-day trial", onPressed: "toRegister" },
    { type: "Button", key: "goLogin", variant: "secondary", icon: "lock", labelText: "Ya tengo cuenta", labelTextEn: "I already have an account", onPressed: "toLogin" },
    t("Kino guarda tu sesi\xF3n y vuelve a entrar sola cuando vence.", "Kino keeps your session and signs in again on its own when it expires.", { style: "caption", color: "muted", textAlign: "center" })
  ]);
}
function stepBar(step) {
  const names = [["Correo", "Email"], ["C\xF3digo", "Code"], ["Contrase\xF1a", "Password"]];
  const mark = (i2, s) => (i2 < step ? "\u2713 " : i2 + 1 + ". ") + s;
  const col = ([es, en], i2) => ({ type: "Column", flex: 1, gap: 8, children: [
    { type: "LinearProgressIndicator", key: "stepbar-" + i2, value: i2 <= step ? 1 : 0 },
    t(mark(i2, es), mark(i2, en), { style: "caption", bold: i2 === step, color: i2 <= step ? "primary" : "muted" })
  ] });
  return [{ type: "Row", key: "steps", gap: 8, crossAxisAlignment: "start", children: names.map(col) }];
}
function registerPage(state) {
  const step = !state.registerEmail ? 0 : !state.codeValidated ? 1 : 2;
  const children = [...stepBar(step)];
  if (!state.registerEmail) {
    children.push(t("\xBFCu\xE1l es tu correo?", "What's your email?", { style: "h2", bold: true }));
    children.push(t("Ingresa tu correo y te enviamos un c\xF3digo de verificaci\xF3n.", "Enter your email and we'll send you a verification code.", { color: "muted" }));
    if (state.codeError) {
      children.push({ type: "MaterialBanner", role: "error", title: "No se pudo enviar el c\xF3digo", titleEn: "Could not send the code", text: state.codeError });
    }
    children.push({
      type: "Form",
      key: "sendCode",
      onSubmitted: "sendCode",
      children: [
        {
          type: "TextField",
          key: "email",
          kind: "email",
          labelText: "Correo electr\xF3nico",
          labelTextEn: "Email",
          required: true,
          pattern: EMAIL_RE,
          errorText: "Revisa el correo",
          errorTextEn: "Check the email"
        },
        { type: "ElevatedButton", key: "submit", icon: "send", labelText: "Enviar c\xF3digo", labelTextEn: "Send code", submit: true }
      ]
    });
  } else if (!state.codeValidated) {
    children.push(t("Revisa tu correo", "Check your email", { style: "h2", bold: true }));
    children.push(t(
      `Enviamos un c\xF3digo a ${state.registerEmail}. Ingr\xE9salo para continuar.`,
      `We sent a code to ${state.registerEmail}. Enter it to continue.`,
      { color: "muted" }
    ));
    if (state.codeError) {
      children.push({ type: "MaterialBanner", role: "error", title: "C\xF3digo incorrecto", titleEn: "Wrong code", text: state.codeError });
    }
    children.push({
      type: "Form",
      key: "validateCode",
      onSubmitted: "validateCode",
      children: [
        { type: "TextField", key: "code", keyboardType: "number", labelText: "C\xF3digo de verificaci\xF3n", labelTextEn: "Verification code", required: true },
        { type: "ElevatedButton", key: "submit", icon: "check", labelText: "Validar c\xF3digo", labelTextEn: "Validate code", submit: true }
      ]
    });
    children.push({ type: "TextButton", key: "resend", labelText: "Reenviar c\xF3digo", labelTextEn: "Resend code", onPressed: "sendCode" });
  } else {
    children.push(t("Elige tu contrase\xF1a", "Choose your password", { style: "h2", bold: true }));
    children.push(t("Correo verificado. Con esta contrase\xF1a entras tambi\xE9n en la app de TeleLatino.", "Email verified. This password also signs you in to the TeleLatino app.", { color: "muted" }));
    if (state.registerError) {
      children.push({ type: "MaterialBanner", role: "error", title: "Error al crear la cuenta", titleEn: "Could not create account", text: state.registerError });
    }
    children.push({
      type: "Form",
      key: "register",
      onSubmitted: { event: "register", timeoutMs: 28e3 },
      children: [
        { type: "TextField", key: "password", obscureText: true, labelText: "Contrase\xF1a nueva", labelTextEn: "New password", required: true },
        { type: "TextField", key: "confirm", obscureText: true, labelText: "Confirmar contrase\xF1a", labelTextEn: "Confirm password", required: true },
        { type: "ElevatedButton", key: "submit", icon: "check", labelText: "Crear cuenta", labelTextEn: "Create account", submit: true }
      ]
    });
  }
  return page(bar("Registro", "Sign up", backBtn), children);
}
function loginPage(state) {
  const children = [
    t("Bienvenido de vuelta", "Welcome back", { style: "h2", bold: true }),
    t("El mismo correo y contrase\xF1a de la app de TeleLatino.", "The same email and password as the TeleLatino app.", { color: "muted" })
  ];
  if (state.loginError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo entrar", titleEn: "Could not sign in", text: state.loginError });
  }
  children.push({
    type: "Form",
    key: "login",
    onSubmitted: { event: "login", timeoutMs: 28e3 },
    children: [
      {
        type: "TextField",
        key: "email",
        kind: "email",
        labelText: "Correo",
        labelTextEn: "Email",
        required: true,
        pattern: EMAIL_RE,
        errorText: "Revisa el correo",
        errorTextEn: "Check the email"
      },
      { type: "TextField", key: "password", obscureText: true, labelText: "Contrase\xF1a", labelTextEn: "Password", required: true },
      { type: "ElevatedButton", key: "submit", icon: "lock", labelText: "Entrar", labelTextEn: "Sign in", submit: true }
    ]
  });
  children.push({ type: "TextButton", key: "toRegister", labelText: "\xBFNo tienes cuenta? Cr\xE9ala gratis", labelTextEn: "No account? Create one free", onPressed: "toRegister" });
  return page(bar("Iniciar sesi\xF3n", "Sign in", backBtn), children);
}
function membership(a) {
  if (a.remainingDays == null) return t("Membres\xEDa: sin datos del portal", "Membership: no data from the portal", { color: "muted" });
  const until = fmtPortalDay(a.memberUntil);
  if (a.remainingDays <= 0) {
    return {
      type: "MaterialBanner",
      role: "warning",
      title: "Membres\xEDa vencida",
      titleEn: "Membership expired",
      text: "Renu\xE9vala en la app oficial de TeleLatino para seguir viendo.",
      textEn: "Renew it in the official TeleLatino app to keep watching."
    };
  }
  const es = `Membres\xEDa activa: quedan ${a.remainingDays} d\xEDa${a.remainingDays === 1 ? "" : "s"}${until ? ` (hasta el ${until})` : ""}`;
  const en = `Active membership: ${a.remainingDays} day${a.remainingDays === 1 ? "" : "s"} left${until ? ` (until ${until})` : ""}`;
  return t(es, en, { color: a.remainingDays <= 3 ? "warning" : "primary" });
}
var fit = (n) => [64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640].find((v) => v >= n) || 640;
var goTitle = (c) => ({ go: { title: { ref: c.ref, kind: c.kind, id: c.id, title: c.title } } });
var titleRail = (r, size) => ({ type: "titleRail", key: "row-" + r.id, title: r.title, titleEn: r.titleEn || r.title, items: r.items, ref: r.ref, size });
var heading = (es, en) => t(es, en, { style: "h4", bold: true });
function genreTiles(rows) {
  const tile = (r) => {
    const p = r.items.find((i2) => i2.poster);
    const thumb = {
      type: "Image",
      url: p && p.poster,
      aspect: "1:1",
      w: 48,
      h: 48,
      radius: "full",
      fit: "cover",
      alt: r.title,
      altEn: r.titleEn || r.title,
      fallback: { type: "Icon", name: "movie", color: "muted" }
    };
    return {
      type: "Card",
      key: "genre-" + r.id,
      radius: "large",
      background: "surfaceVariant",
      onTap: { event: "openGenre", arg: r.id },
      children: [{ type: "Row", crossAxisAlignment: "center", padding: 12, gap: 8, h: 80, children: [
        t(r.title, r.titleEn || r.title, { style: "h4", bold: true, flex: 1, maxLines: 2 }),
        ...p ? [thumb] : []
      ] }]
    };
  };
  return [heading("G\xE9neros", "Genres"), { type: "GridView", key: "genres", columns: 2, gap: 8, padding: { start: 16, end: 16 }, children: rows.map(tile) }];
}
function top10Rows(items) {
  if (!Array.isArray(items) || items.length < 3) return [];
  const h = 160, shift = 32;
  const cell = (c, i2) => ({ type: "Stack", key: "top-" + c.id, w: fit(shift + Math.round(h * 2 / 3)), h, onTap: goTitle(c), children: [
    // en un Stack el primero va al fondo: el número asoma por detrás del póster
    t(String(i2 + 1), String(i2 + 1), { style: "hero", bold: true, color: "muted", positioned: { left: 0, bottom: 0 } }),
    { type: "Image", url: c.poster, aspect: "2:3", fit: "cover", h, radius: "medium", alt: c.title, altEn: c.title, positioned: { left: shift, top: 0 } }
  ] });
  return [
    heading("Top 10 en TeleLatino", "Top 10 on TeleLatino"),
    { type: "SingleChildScrollView", key: "top10", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(cell) }
  ];
}
function picksRow(items) {
  if (!Array.isArray(items) || !items.length) return [];
  const card = (c) => ({ type: "Card", key: "pick-" + c.id, flush: true, radius: "large", w: 240, onTap: goTitle(c), children: [
    { type: "Image", url: c.backdrop, aspect: "16:9", fit: "cover", alt: c.title, altEn: c.title },
    { type: "Column", padding: 8, gap: 4, children: [
      t(c.title, c.title, { bold: true, maxLines: 1 }),
      t([c.year, c.genre].filter(Boolean).join(" \xB7 "), [c.year, c.genre].filter(Boolean).join(" \xB7 "), { style: "caption", color: "muted" })
    ] }
  ] });
  return [
    heading("Para ver hoy", "To watch today"),
    { type: "SingleChildScrollView", key: "picks", direction: "horizontal", gap: 12, padding: { start: 16, end: 16 }, children: items.map(card) }
  ];
}
function homePage(state, caps = [], insets = {}) {
  const immersive = caps.includes("immersive");
  const top = Number(insets.top) || 0;
  const rows = Array.isArray(state.home) ? state.home : null;
  const featured = Array.isArray(state.featured) ? state.featured : [];
  const days = daysLeft(state.account);
  const search3 = {
    type: "IconButton",
    icon: "search",
    labelText: "Buscar",
    labelTextEn: "Search",
    onPressed: { go: caps.includes("searchHere") ? { search: { q: "" } } : { searchScreen: true } }
  };
  const settings = {
    type: "IconButton",
    icon: "settings",
    labelText: "Configuraci\xF3n",
    labelTextEn: "Settings",
    onPressed: "toSettings",
    ...days === null ? {} : { badge: { text: days + "d" } }
  };
  const heroH = immersive ? fit(top + 520) : 320;
  const slides = featured.map((f) => ({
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
      pill("brandPill", { positioned: { top: y, left: 12 } }, [{ type: "Image", key: "brandLogo", url: LOGO, aspect: "1:1", fit: "contain", h: 32, alt: "", altEn: "" }, t("TeleLatino", "TeleLatino", { style: "h4", bold: true })]),
      { type: "Row", key: "headActions", gap: 8, positioned: { top: y, right: 56 }, children: [
        { type: "Stack", key: "searchHolder", w: 48, h: 48, radius: "full", background: "surface", children: [search3] },
        // la cuenta como píldora "⚙ 8d": una insignia dentro de la cápsula se recortaría
        pill(
          "settingsPill",
          { onTap: "toSettings", tooltip: "Configuraci\xF3n", tooltipEn: "Settings" },
          [{ type: "Icon", name: "settings" }, ...days === null ? [] : [t(days + "d", days + "d", { bold: true, color: "primary" })]]
        )
      ] }
    );
  }
  const children = [];
  if (heroKids.length) children.push({ type: "Stack", key: "hero", ...slides.length ? { h: heroH } : {}, children: heroKids });
  if (state.homeError) {
    children.push({ type: "MaterialBanner", role: "error", title: "No se pudo cargar el cat\xE1logo", titleEn: "Could not load the catalog", text: state.homeError });
    children.push({ type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" });
  } else if (!rows) {
    for (let i2 = 0; i2 < 3; i2++) children.push({ type: "Skeleton", key: "sk" + i2, shape: "card" });
  } else if (!rows.length) {
    children.push(t("No hay t\xEDtulos por ahora", "No titles for now", { color: "muted" }));
  } else {
    children.push(...genreTiles(rows));
    children.push(titleRail(rows[0], "large"));
    children.push(...top10Rows(state.top10), ...picksRow(state.picks));
    for (const r of rows.slice(1)) children.push(titleRail(r, "medium"));
  }
  const body = { type: "SingleChildScrollView", children: [{ type: "Column", gap: 16, ...immersive ? { padding: { bottom: 32 } } : {}, children }] };
  return immersive ? { type: "Scaffold", immersive: true, body } : { type: "Scaffold", appBar: { ...bar("TeleLatino", "TeleLatino", closeBtn), actions: [search3, settings] }, body };
}
function slimHome(rows) {
  const pick = (r, key) => r.items.find((i2) => i2[key]);
  const anyBackdrop = rows.some((r) => pick(r, "backdrop"));
  const featured = [];
  for (const r of rows) {
    const key = anyBackdrop ? "backdrop" : "poster";
    const i2 = r.items.find((x2) => x2[key] && !featured.some((f) => f.id === x2.id));
    if (i2 && featured.length < 5) {
      featured.push({
        id: i2.id,
        ref: i2.ref,
        title: i2.title,
        kind: i2.kind,
        year: i2.year,
        ...i2.score ? { score: i2.score } : {},
        backdrop: anyBackdrop ? i2.backdrop : i2.poster,
        genre: r.title
      });
    }
  }
  const seen = /* @__PURE__ */ new Set();
  const top10 = rows.flatMap((r) => r.items).filter((i2) => i2.score && i2.poster && !seen.has(i2.id) && seen.add(i2.id)).sort((a, b) => b.score - a.score).slice(0, 10).map((i2) => ({ id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, poster: i2.poster, score: i2.score }));
  const picks = [], used = new Set(featured.map((f) => f.id));
  for (let n = 0; picks.length < 8 && rows.some((r) => n < r.items.length); n++) {
    for (const r of rows) {
      const i2 = r.items.filter((x2) => x2.backdrop && !used.has(x2.id))[0];
      if (i2 && picks.length < 8) {
        used.add(i2.id);
        picks.push({ id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, year: i2.year, genre: r.title, backdrop: i2.backdrop });
      }
    }
  }
  return {
    featured,
    top10,
    picks,
    home: rows.map((r) => ({
      id: r.id,
      title: r.title,
      titleEn: r.titleEn || r.title,
      ref: r.ref,
      items: r.items.slice(0, 15).map((i2) => ({ id: i2.id, ref: i2.ref, title: i2.title, kind: i2.kind, poster: i2.poster, year: i2.year }))
    }))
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
  const session = a.tokenExp ? [
    `Sesi\xF3n iniciada el ${fmtDate(a.loginAt)}. Vale hasta el ${fmtDate(a.tokenExp)} y se renueva sola.`,
    `Signed in on ${fmtDate(a.loginAt)}. Valid until ${fmtDate(a.tokenExp)}, renewed on its own.`
  ] : [
    `Sesi\xF3n iniciada el ${fmtDate(a.loginAt)}. Se renueva sola si el portal la cierra.`,
    `Signed in on ${fmtDate(a.loginAt)}. Renewed on its own if the portal closes it.`
  ];
  const until = fmtPortalDay(a.memberUntil);
  const accountCard = { type: "Card", key: "account", radius: "large", background: "surface", children: [
    { type: "Row", padding: 16, gap: 12, crossAxisAlignment: "center", children: [
      { type: "Image", key: "avatar", url: LOGO, aspect: "1:1", w: 48, h: 48, radius: "full", fit: "cover", alt: "", altEn: "" },
      { type: "Column", gap: 4, flex: 1, children: [
        t(a.email, a.email, { bold: true, maxLines: 1 }),
        t("Cuenta de TeleLatino", "TeleLatino account", { style: "caption", color: "muted" })
      ] }
    ] }
  ] };
  const membershipCard = a.remainingDays != null && a.remainingDays > 0 ? { type: "Card", key: "membership", radius: "large", background: "surface", children: [
    { type: "Column", padding: 16, gap: 12, children: [
      { type: "Row", mainAxisAlignment: "spaceBetween", children: [
        t("Prueba gratis", "Free trial", { style: "caption", color: "muted" }),
        ...until ? [t("hasta el " + until, "until " + until, { style: "caption", color: "muted" })] : []
      ] },
      { type: "Row", crossAxisAlignment: "end", gap: 8, children: [
        t(String(a.remainingDays), String(a.remainingDays), { style: "hero", bold: true }),
        t("d\xEDas restantes", "days left", { color: "muted" })
      ] },
      { type: "LinearProgressIndicator", key: "trialbar", value: Math.max(0, Math.min(1, a.remainingDays / 7)) },
      t(session[0], session[1], { style: "caption", color: "muted" })
    ] }
  ] } : membership(a);
  return page(bar("Configuraci\xF3n", "Settings", backBtn), [
    accountCard,
    membershipCard,
    { type: "Button", variant: "secondary", key: "switch", icon: "sync", labelText: "Cambiar de cuenta", labelTextEn: "Switch account", onPressed: "switchAccount" },
    { type: "TextButton", key: "logout", icon: "lock", labelText: "Cerrar sesi\xF3n", labelTextEn: "Sign out", onPressed: "logout" },
    t("TeleLatino \xB7 plugin de Kino", "TeleLatino \xB7 Kino plugin", { style: "caption", color: "muted", textAlign: "center" })
  ]);
}
async function screen({ state, route, caps, insets, device }) {
  if (route && route.name === "register") return registerPage(state);
  if (route && route.name === "login") return loginPage(state);
  if (route && route.name === "settings" && state.account) return settingsPage(state.account);
  if (route && route.name === "category" && Array.isArray(state.home)) {
    const row = state.home.find((r) => r.id === (route.params && route.params.id));
    if (row) return page(
      bar(row.title, row.titleEn || row.title, backBtn),
      [{ type: "titleGrid", key: "cat-" + row.id, items: row.items, ref: row.ref, columns: 3 }]
    );
  }
  if (!state.ready) {
    return page(bar("TeleLatino", "TeleLatino", closeBtn), [{ type: "Skeleton", key: "loading", lines: 4 }]);
  }
  if (state.loadError) {
    return page(bar("TeleLatino", "TeleLatino", closeBtn), [
      { type: "MaterialBanner", role: "error", title: "Sin conexi\xF3n con TeleLatino", titleEn: "Cannot reach TeleLatino", text: state.loadError },
      { type: "ElevatedButton", key: "retry", icon: "refresh", labelText: "Reintentar", labelTextEn: "Retry", onPressed: "retry" }
    ]);
  }
  if (state.welcomed !== true && (!route || route.name === "main")) return paywallView({ device });
  return state.account ? homePage(state, Array.isArray(caps) ? caps : [], insets || {}) : welcome(state.expired);
}
function errorText(e) {
  if (e instanceof PortalError) {
    const msg = String(e.message || "");
    return /pass|pwd|密码|账号|account|user/i.test(msg) ? "Correo o contrase\xF1a incorrectos." : "El portal respondi\xF3: " + msg;
  }
  return "No se pudo conectar con TeleLatino. Revisa tu internet e int\xE9ntalo otra vez.";
}
async function load() {
  const welcomed = isWelcomed();
  try {
    const acc = await account();
    if (!acc) return { state: { ready: true, welcomed, loadError: null, account: null, expired: false, home: null, homeError: null } };
    if (membershipExpired(acc)) return { state: { ready: true, welcomed, loadError: null, account: null, expired: true, home: null, homeError: null } };
    return { state: { ready: true, welcomed, loadError: null, account: acc, expired: false, ...await loadHome() } };
  } catch (e) {
    return { state: { ready: true, welcomed, account: null, loadError: errorText(e) } };
  }
}
var signedOut = (toast, toastEn) => {
  resetSession();
  return { config: { email: null, password: null }, state: { account: null, home: null, homeError: null }, route: { pop: true }, toast, toastEn };
};
async function screenEvent({ name, value, arg, state = {} }) {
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
      const email = String(value && value.email || state.registerEmail || "").trim();
      try {
        await sendEmailCode(email);
        return { state: { registerEmail: email, codeValidated: false, codeError: null, registerError: null } };
      } catch (e) {
        return { state: { codeError: errorText(e) } };
      }
    }
    case "validateCode": {
      const code = String(value && value.code || "").trim();
      try {
        await validateCode(code);
        return { state: { codeValidated: true, codeError: null, registerError: null } };
      } catch (e) {
        return { state: { codeError: errorText(e) } };
      }
    }
    case "register": {
      const password = String(value && value.password || "");
      const confirm = String(value && value.confirm || "");
      if (password !== confirm) return { state: { registerError: "Las contrase\xF1as no coinciden." } };
      try {
        const acc = await registerByEmail(password);
        return {
          config: { email: acc.email, password },
          state: {
            ready: true,
            loadError: null,
            registerEmail: null,
            codeValidated: false,
            registerError: null,
            expired: false,
            account: acc,
            ...membershipExpired(acc) ? {} : await loadHome()
          },
          route: { pop: true },
          toast: "Cuenta creada",
          toastEn: "Account created"
        };
      } catch (e) {
        return { state: { registerError: errorText(e) } };
      }
    }
    case "login": {
      const email = String(value && value.email || "").trim();
      const password = String(value && value.password || "");
      try {
        const acc = await signIn(email, password);
        if (membershipExpired(acc)) {
          resetSession();
          return { state: { loginError: "Esa cuenta ya no tiene d\xEDas de prueba. Crea una cuenta nueva." } };
        }
        return {
          config: { email, password },
          state: { ready: true, loadError: null, loginError: null, expired: false, account: acc, ...await loadHome() },
          route: { pop: true },
          toast: "Sesi\xF3n iniciada",
          toastEn: "Signed in"
        };
      } catch (e) {
        return { state: { loginError: errorText(e) } };
      }
    }
    case "logout":
      return signedOut("Sesi\xF3n cerrada", "Signed out");
    case "switchAccount":
      return signedOut("Entra con otra cuenta", "Sign in with another account");
    case "openGenre":
      return { route: { push: "category", params: { id: arg ?? value } } };
    case "toSettings":
      return { route: { push: "settings" } };
    default:
      return null;
  }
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
  return guard(() => home());
}
async function search2(query) {
  return guard(() => search(query && typeof query === "object" && query.q != null ? query.q : query));
}
async function browse2(ref, cursor) {
  return guard(() => browse(ref, cursor));
}
async function details2(ref) {
  return details(ref);
}
async function episodes2(ref) {
  return guard(() => episodes(ref));
}
async function resolve2(ref) {
  return guard(() => resolve(ref));
}
export {
  browse2 as browse,
  details2 as details,
  episodes2 as episodes,
  home2 as home,
  resolve2 as resolve,
  screen,
  screenEvent,
  search2 as search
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
