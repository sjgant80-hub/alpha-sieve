#!/usr/bin/env node
// verify.mjs — checks an Alpha Sieve receipt on any machine with Node 18 or later. One file, no packages, no network.
//
//   node verify.mjs receipt.json                      the hashes, the signature, and every decision worked out again from
//                                                     the numbers the receipt carries
//   node verify.mjs receipt.json data.csv             all of that, then the whole reading again from the data itself
//   node verify.mjs receipt.json --signer <print>     and refuse a receipt signed by anyone else
//
//   node verify.mjs --read prices.csv accounts/       reads files and whole folders as the page does, with no browser: a signed
//                                                     receipt for each and one table of them all, in a new folder; a zip
//                                                     archive is read as the files it holds
//        --out <folder>                               its name (readings; a folder that is there already is never written in)
//        --key <file>                                 the signing key, made the first time (alpha-sieve.key)
//        --column <name>, --moves log|diff|asis       which column, and how its moves are taken, when it should not choose
//
// It takes a receipt from any round. It ends with 0 when the receipt is good, or when every file was read, and 1 when not. The
// kernels below are the page's own: only their import and export lines are rewritten, to fit in one file.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { basename, join } from 'node:path';
// ── vendor/dual-map/hash.mjs
const M0 = (() => {
// dual-map · hash.mjs — the estate's own proven sha256 + canonical-JSON, vendored VERBATIM from
// fallbrain/cascade.mjs (the same primitive every receipt in this estate already seals with) rather
// than re-derived. Reusing the proven one is the honest move (check-the-estate-first): the dual-map
// receipt is then tamper-evident exactly the way store.mjs's memory envelope is. Pure, zero-dep,
// byte-identical in node and every evergreen browser (TextEncoder / DataView are W3C standard).
//
// The DECISION LAW lives in dualmap.mjs; this is only the content-hash under its receipt.

const isStr = (v) => typeof v === 'string';

const K256 = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256(text) {
  if (!isStr(text)) return { ok: false, why: 'sha256 takes a string' };
  const data = new TextEncoder().encode(text);
  const len = data.length;
  const padded = new Uint8Array((((len + 8) >> 6) << 6) + 64);
  padded.set(data);
  padded[len] = 0x80;
  const dv = new DataView(padded.buffer);
  const bitLen = len * 8;
  dv.setUint32(padded.length - 8, Math.floor(bitLen / 4294967296));
  dv.setUint32(padded.length - 4, bitLen >>> 0);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let i = 0; i < padded.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const x = w[t - 15], y = w[t - 2];
      const s0 = (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) >>> 0;
      const s1 = (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)) >>> 0;
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, hh = h7;
    for (let t = 0; t < 64; t++) {
      const S1 = (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const t1 = (hh + S1 + ch + K256[t] + w[t]) >>> 0;
      const S0 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + hh) >>> 0;
  }
  const hex = (n) => n.toString(16).padStart(8, '0');
  return { ok: true, hash: hex(h0) + hex(h1) + hex(h2) + hex(h3) + hex(h4) + hex(h5) + hex(h6) + hex(h7) };
}

function canon(v) {
  if (v === null || typeof v === 'number' || typeof v === 'boolean') return JSON.stringify(v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return '"?"';
}
return { sha256, canon };
})();

// ── vendor/ai-sovereign-identity/mldsa44.mjs
const M1 = (() => {
// ML-DSA-44 (FIPS 204), from @noble/post-quantum 0.8.0 (MIT, Paul Miller) bundled with its @noble/hashes 2.5.0 by esbuild 0.25; see vendor/pq/README.md.
// The one change after bundling: the final export list is rewritten to  export const ML_DSA_44  so the page can inline it.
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
function ahash(h) {
  if (typeof h !== "function" || typeof h.create !== "function")
    throw new TypeError("expected hash wrapped by utils.createHasher");
  if (Object.prototype.hasOwnProperty.call(h, "tupleMode") && h.tupleMode)
    throw new TypeError("expected a byte-stream hash");
  anumber(h.outputLen);
  anumber(h.blockLen);
  if (h.outputLen < 1 || h.blockLen < 1)
    throw new Error("hash blockLen / outputLen must be >= 1");
}
function _i32(arr) {
  return new Int32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
}
var isLE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)();
function byteSwap(word) {
  return word << 24 & 4278190080 | word << 8 & 16711680 | word >>> 8 & 65280 | word >>> 24 & 255;
}
function byteSwap32(arr) {
  for (let i = 0; i < arr.length; i++) {
    arr[i] = byteSwap(arr[i]);
  }
  return arr;
}
var swap32IfBE = isLE ? (u) => u : byteSwap32;
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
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
function concatBytes(...arrays) {
  let sum = 0;
  for (let i = 0; i < arrays.length; i++) {
    const a = arrays[i];
    abytes(a);
    sum += a.length;
  }
  const res = new Uint8Array(sum);
  for (let i = 0, pad = 0; i < arrays.length; i++) {
    const a = arrays[i];
    res.set(a, pad);
    pad += a.length;
  }
  return res;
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

// node_modules/@noble/hashes/sha3.js
var SHA3_IOTA = /* @__PURE__ */ (() => {
  const t = new Int32Array(48);
  for (let round = 0, R = 1; round < 24; round++) {
    for (let j = 0; j < 7; j++) {
      R = (R << 1 ^ (R >> 7) * 113) & 255;
      if (R & 2) {
        if (j === 0)
          t[round] ^= 1;
        else
          t[round + 24] ^= 1 << (1 << j - 1) - 1;
      }
    }
  }
  return t;
})();
var SHA3_SCRATCH = /* @__PURE__ */ new Int32Array(50);
var rotl = (x, s) => x << s | x >>> 32 - s;
function keccakP1600BI(s, rounds) {
  const t = SHA3_SCRATCH;
  let v;
  let c0, c1, c2, c3, c4;
  let c5, c6, c7, c8, c9;
  let d0, d1, d2, d3, d4;
  let d5, d6, d7, d8, d9;
  let e0, e1, e2, e3, e4;
  c0 = s[0] ^ s[10] ^ s[20] ^ s[30] ^ s[40];
  c1 = s[1] ^ s[11] ^ s[21] ^ s[31] ^ s[41];
  c2 = s[2] ^ s[12] ^ s[22] ^ s[32] ^ s[42];
  c3 = s[3] ^ s[13] ^ s[23] ^ s[33] ^ s[43];
  c4 = s[4] ^ s[14] ^ s[24] ^ s[34] ^ s[44];
  c5 = s[5] ^ s[15] ^ s[25] ^ s[35] ^ s[45];
  c6 = s[6] ^ s[16] ^ s[26] ^ s[36] ^ s[46];
  c7 = s[7] ^ s[17] ^ s[27] ^ s[37] ^ s[47];
  c8 = s[8] ^ s[18] ^ s[28] ^ s[38] ^ s[48];
  c9 = s[9] ^ s[19] ^ s[29] ^ s[39] ^ s[49];
  const start = 24 - rounds;
  for (let round = start & ~1; round < 24; round++) {
    if (round < start)
      t.set(s);
    else {
      const a = s, b = t;
      d0 = rotl(c3, 1) ^ c8;
      d1 = c2 ^ c9;
      d2 = rotl(c5, 1) ^ c0;
      d3 = c4 ^ c1;
      d4 = rotl(c7, 1) ^ c2;
      d5 = c6 ^ c3;
      d6 = rotl(c9, 1) ^ c4;
      d7 = c8 ^ c5;
      d8 = rotl(c1, 1) ^ c6;
      d9 = c0 ^ c7;
      e0 = a[0] ^ d0;
      e1 = rotl(a[12] ^ d2, 22);
      e2 = rotl(a[25] ^ d5, 22);
      e3 = rotl(a[37] ^ d7, 11);
      e4 = rotl(a[48] ^ d8, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round];
      b[0] = v;
      c0 = v;
      v = e1 ^ ~e2 & e3;
      b[2] = v;
      c2 = v;
      v = ~e2 ^ (e3 | e4);
      b[4] = v;
      c4 = v;
      v = e3 ^ e4 & e0;
      b[6] = v;
      c6 = v;
      v = e4 ^ (e0 | e1);
      b[8] = v;
      c8 = v;
      e0 = rotl(a[6] ^ d6, 14);
      e1 = rotl(a[18] ^ d8, 10);
      e2 = rotl(a[21] ^ d1, 2);
      e3 = rotl(a[33] ^ d3, 23);
      e4 = rotl(a[45] ^ d5, 31);
      v = e0 ^ e1 & e2;
      b[10] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[12] = v;
      c2 ^= v;
      v = e2 ^ (~e3 | e4);
      b[14] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[16] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[18] = v;
      c8 ^= v;
      e0 = rotl(a[3] ^ d3, 1);
      e1 = rotl(a[14] ^ d4, 3);
      e2 = rotl(a[27] ^ d7, 13);
      e3 = rotl(a[38] ^ d8, 4);
      e4 = rotl(a[40] ^ d0, 9);
      v = e0 ^ e1 & e2;
      b[20] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[22] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[24] = v;
      c4 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[26] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[28] = v;
      c8 ^= v;
      e0 = rotl(a[9] ^ d9, 14);
      e1 = rotl(a[10] ^ d0, 18);
      e2 = rotl(a[22] ^ d2, 5);
      e3 = rotl(a[35] ^ d5, 8);
      e4 = rotl(a[46] ^ d6, 28);
      v = e0 ^ (e1 | e2);
      b[30] = v;
      c0 ^= v;
      v = e1 ^ e2 & ~e3;
      b[32] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[34] = v;
      c4 ^= v;
      v = e3 ^ (e4 | e0);
      b[36] = v;
      c6 ^= v;
      v = e4 ^ e0 & e1;
      b[38] = v;
      c8 ^= v;
      e0 = rotl(a[4] ^ d4, 31);
      e1 = rotl(a[17] ^ d7, 28);
      e2 = rotl(a[29] ^ d9, 20);
      e3 = rotl(a[31] ^ d1, 21);
      e4 = rotl(a[42] ^ d2, 1);
      v = e0 ^ e1 & e2;
      b[40] = v;
      c0 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[42] = v;
      c2 ^= v;
      v = e2 ^ (e3 | e4);
      b[44] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[46] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[48] = v;
      c8 ^= v;
      e0 = a[1] ^ d1;
      e1 = rotl(a[13] ^ d3, 22);
      e2 = rotl(a[24] ^ d4, 21);
      e3 = rotl(a[36] ^ d6, 10);
      e4 = rotl(a[49] ^ d9, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round + 24];
      b[1] = v;
      c1 = v;
      v = e1 ^ ~e2 & e3;
      b[3] = v;
      c3 = v;
      v = ~e2 ^ (e3 | e4);
      b[5] = v;
      c5 = v;
      v = e3 ^ e4 & e0;
      b[7] = v;
      c7 = v;
      v = e4 ^ (e0 | e1);
      b[9] = v;
      c9 = v;
      e0 = rotl(a[7] ^ d7, 14);
      e1 = rotl(a[19] ^ d9, 10);
      e2 = rotl(a[20] ^ d0, 1);
      e3 = rotl(a[32] ^ d2, 22);
      e4 = rotl(a[44] ^ d4, 30);
      v = e0 ^ e1 & e2;
      b[11] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[13] = v;
      c3 ^= v;
      v = e2 ^ (~e3 | e4);
      b[15] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[17] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[19] = v;
      c9 ^= v;
      e0 = a[2] ^ d2;
      e1 = rotl(a[15] ^ d5, 3);
      e2 = rotl(a[26] ^ d6, 12);
      e3 = rotl(a[39] ^ d9, 4);
      e4 = rotl(a[41] ^ d1, 9);
      v = e0 ^ e1 & e2;
      b[21] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[23] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[25] = v;
      c5 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[27] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[29] = v;
      c9 ^= v;
      e0 = rotl(a[8] ^ d8, 13);
      e1 = rotl(a[11] ^ d1, 18);
      e2 = rotl(a[23] ^ d3, 5);
      e3 = rotl(a[34] ^ d4, 7);
      e4 = rotl(a[47] ^ d7, 28);
      v = e0 ^ (e1 | e2);
      b[31] = v;
      c1 ^= v;
      v = e1 ^ e2 & ~e3;
      b[33] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[35] = v;
      c5 ^= v;
      v = e3 ^ (e4 | e0);
      b[37] = v;
      c7 ^= v;
      v = e4 ^ e0 & e1;
      b[39] = v;
      c9 ^= v;
      e0 = rotl(a[5] ^ d5, 31);
      e1 = rotl(a[16] ^ d6, 27);
      e2 = rotl(a[28] ^ d8, 19);
      e3 = rotl(a[30] ^ d0, 20);
      e4 = rotl(a[43] ^ d3, 1);
      v = e0 ^ e1 & e2;
      b[41] = v;
      c1 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[43] = v;
      c3 ^= v;
      v = e2 ^ (e3 | e4);
      b[45] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[47] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[49] = v;
      c9 ^= v;
    }
    round++;
    {
      const a = t, b = s;
      d0 = rotl(c3, 1) ^ c8;
      d1 = c2 ^ c9;
      d2 = rotl(c5, 1) ^ c0;
      d3 = c4 ^ c1;
      d4 = rotl(c7, 1) ^ c2;
      d5 = c6 ^ c3;
      d6 = rotl(c9, 1) ^ c4;
      d7 = c8 ^ c5;
      d8 = rotl(c1, 1) ^ c6;
      d9 = c0 ^ c7;
      e0 = a[0] ^ d0;
      e1 = rotl(a[12] ^ d2, 22);
      e2 = rotl(a[25] ^ d5, 22);
      e3 = rotl(a[37] ^ d7, 11);
      e4 = rotl(a[48] ^ d8, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round];
      b[0] = v;
      c0 = v;
      v = e1 ^ ~e2 & e3;
      b[2] = v;
      c2 = v;
      v = ~e2 ^ (e3 | e4);
      b[4] = v;
      c4 = v;
      v = e3 ^ e4 & e0;
      b[6] = v;
      c6 = v;
      v = e4 ^ (e0 | e1);
      b[8] = v;
      c8 = v;
      e0 = rotl(a[6] ^ d6, 14);
      e1 = rotl(a[18] ^ d8, 10);
      e2 = rotl(a[21] ^ d1, 2);
      e3 = rotl(a[33] ^ d3, 23);
      e4 = rotl(a[45] ^ d5, 31);
      v = e0 ^ e1 & e2;
      b[10] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[12] = v;
      c2 ^= v;
      v = e2 ^ (~e3 | e4);
      b[14] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[16] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[18] = v;
      c8 ^= v;
      e0 = rotl(a[3] ^ d3, 1);
      e1 = rotl(a[14] ^ d4, 3);
      e2 = rotl(a[27] ^ d7, 13);
      e3 = rotl(a[38] ^ d8, 4);
      e4 = rotl(a[40] ^ d0, 9);
      v = e0 ^ e1 & e2;
      b[20] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[22] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[24] = v;
      c4 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[26] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[28] = v;
      c8 ^= v;
      e0 = rotl(a[9] ^ d9, 14);
      e1 = rotl(a[10] ^ d0, 18);
      e2 = rotl(a[22] ^ d2, 5);
      e3 = rotl(a[35] ^ d5, 8);
      e4 = rotl(a[46] ^ d6, 28);
      v = e0 ^ (e1 | e2);
      b[30] = v;
      c0 ^= v;
      v = e1 ^ e2 & ~e3;
      b[32] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[34] = v;
      c4 ^= v;
      v = e3 ^ (e4 | e0);
      b[36] = v;
      c6 ^= v;
      v = e4 ^ e0 & e1;
      b[38] = v;
      c8 ^= v;
      e0 = rotl(a[4] ^ d4, 31);
      e1 = rotl(a[17] ^ d7, 28);
      e2 = rotl(a[29] ^ d9, 20);
      e3 = rotl(a[31] ^ d1, 21);
      e4 = rotl(a[42] ^ d2, 1);
      v = e0 ^ e1 & e2;
      b[40] = v;
      c0 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[42] = v;
      c2 ^= v;
      v = e2 ^ (e3 | e4);
      b[44] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[46] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[48] = v;
      c8 ^= v;
      e0 = a[1] ^ d1;
      e1 = rotl(a[13] ^ d3, 22);
      e2 = rotl(a[24] ^ d4, 21);
      e3 = rotl(a[36] ^ d6, 10);
      e4 = rotl(a[49] ^ d9, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round + 24];
      b[1] = v;
      c1 = v;
      v = e1 ^ ~e2 & e3;
      b[3] = v;
      c3 = v;
      v = ~e2 ^ (e3 | e4);
      b[5] = v;
      c5 = v;
      v = e3 ^ e4 & e0;
      b[7] = v;
      c7 = v;
      v = e4 ^ (e0 | e1);
      b[9] = v;
      c9 = v;
      e0 = rotl(a[7] ^ d7, 14);
      e1 = rotl(a[19] ^ d9, 10);
      e2 = rotl(a[20] ^ d0, 1);
      e3 = rotl(a[32] ^ d2, 22);
      e4 = rotl(a[44] ^ d4, 30);
      v = e0 ^ e1 & e2;
      b[11] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[13] = v;
      c3 ^= v;
      v = e2 ^ (~e3 | e4);
      b[15] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[17] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[19] = v;
      c9 ^= v;
      e0 = a[2] ^ d2;
      e1 = rotl(a[15] ^ d5, 3);
      e2 = rotl(a[26] ^ d6, 12);
      e3 = rotl(a[39] ^ d9, 4);
      e4 = rotl(a[41] ^ d1, 9);
      v = e0 ^ e1 & e2;
      b[21] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[23] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[25] = v;
      c5 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[27] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[29] = v;
      c9 ^= v;
      e0 = rotl(a[8] ^ d8, 13);
      e1 = rotl(a[11] ^ d1, 18);
      e2 = rotl(a[23] ^ d3, 5);
      e3 = rotl(a[34] ^ d4, 7);
      e4 = rotl(a[47] ^ d7, 28);
      v = e0 ^ (e1 | e2);
      b[31] = v;
      c1 ^= v;
      v = e1 ^ e2 & ~e3;
      b[33] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[35] = v;
      c5 ^= v;
      v = e3 ^ (e4 | e0);
      b[37] = v;
      c7 ^= v;
      v = e4 ^ e0 & e1;
      b[39] = v;
      c9 ^= v;
      e0 = rotl(a[5] ^ d5, 31);
      e1 = rotl(a[16] ^ d6, 27);
      e2 = rotl(a[28] ^ d8, 19);
      e3 = rotl(a[30] ^ d0, 20);
      e4 = rotl(a[43] ^ d3, 1);
      v = e0 ^ e1 & e2;
      b[41] = v;
      c1 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[43] = v;
      c3 ^= v;
      v = e2 ^ (e3 | e4);
      b[45] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[47] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[49] = v;
      c9 ^= v;
    }
  }
}
function unshuffle32(x) {
  let t = (x ^ x >>> 1) & 572662306;
  x ^= t ^ t << 1;
  t = (x ^ x >>> 2) & 202116108;
  x ^= t ^ t << 2;
  t = (x ^ x >>> 4) & 15728880;
  x ^= t ^ t << 4;
  t = (x ^ x >>> 8) & 65280;
  return x ^ t ^ t << 8;
}
function shuffle32(x) {
  let t = (x ^ x >>> 8) & 65280;
  x ^= t ^ t << 8;
  t = (x ^ x >>> 4) & 15728880;
  x ^= t ^ t << 4;
  t = (x ^ x >>> 2) & 202116108;
  x ^= t ^ t << 2;
  t = (x ^ x >>> 1) & 572662306;
  return x ^ t ^ t << 1;
}
function toBI(s, words) {
  for (let i = 0; i < words; i += 2) {
    const lo = unshuffle32(s[i]);
    const hi = unshuffle32(s[i + 1]);
    s[i] = lo & 65535 | hi << 16;
    s[i + 1] = lo >>> 16 | hi & 4294901760;
  }
}
function fromBI(s, words) {
  for (let i = 0; i < words; i += 2) {
    const ev = s[i];
    const od = s[i + 1];
    s[i] = shuffle32(ev & 65535 | od << 16);
    s[i + 1] = shuffle32(ev >>> 16 | od & 4294901760);
  }
}
function flipLC(s) {
  s[2] = ~s[2];
  s[3] = ~s[3];
  s[14] = ~s[14];
  s[15] = ~s[15];
  s[16] = ~s[16];
  s[17] = ~s[17];
  s[28] = ~s[28];
  s[29] = ~s[29];
  s[34] = ~s[34];
  s[35] = ~s[35];
  s[44] = ~s[44];
  s[45] = ~s[45];
}
function wipeScratch() {
  for (let i = 0; i < 50; i++)
    SHA3_SCRATCH[i] = 0;
}
function keccakP1600(s, rounds) {
  toBI(s, 50);
  flipLC(s);
  keccakP1600BI(s, rounds);
  flipLC(s);
  fromBI(s, 50);
  wipeScratch();
}
var setBytes = Uint8Array.prototype.set;
var checkRounds = (rounds) => {
  anumber(rounds, "rounds");
  if (rounds < 1 || rounds > 24)
    throw new Error('"rounds" expected integer 1..24');
};
function keccakP(s, rounds = 24) {
  if (!(s instanceof Uint32Array))
    throw new TypeError('"s" expected Uint32Array(50), got type=' + typeof s);
  if (s.length !== 50)
    throw new RangeError('"s" expected Uint32Array(50), got length=' + s.length);
  checkRounds(rounds);
  keccakP1600(_i32(s), rounds);
}

// node_modules/@noble/post-quantum/utils.js
var abytesDoc = abytes;
var randomBytes2 = randomBytes;
function aobject(value, title = "object") {
  if (value === null || typeof value !== "object" || Array.isArray(value) || Object.prototype.toString.call(value) !== "[object Object]")
    throw new TypeError(title === "object" ? "expected valid options object" : `"${title}" expected object, got type=${typeof value}`);
  return value;
}
function equalBytes(a, b) {
  a = abytes(a);
  b = abytes(b);
  if (a.length !== b.length)
    return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++)
    diff |= a[i] ^ b[i];
  return diff === 0;
}
function copyBytes(bytes) {
  return new Uint8Array(abytes(bytes));
}
function validateOpts(opts) {
  if (isBytes(opts))
    throw new TypeError('"opts" expected object, got Uint8Array');
  if (ArrayBuffer.isView(opts))
    throw new TypeError('"opts" expected object, got ArrayBuffer view');
  aobject(opts, "opts");
}
var hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function getOwnOption(opts, key) {
  if (hasOwn(opts, key))
    return opts[key];
  if (!(key in opts))
    return void 0;
  for (let p = Object.getPrototypeOf(opts); p !== null; p = Object.getPrototypeOf(p)) {
    if (!hasOwn(p, key))
      continue;
    if (p === Object.prototype)
      return void 0;
    throw new TypeError(`"${key}" option must be an own property`);
  }
  return void 0;
}
var VER_OPT_KEYS = /* @__PURE__ */ Object.freeze([
  "context"
]);
var SIG_OPT_KEYS = /* @__PURE__ */ Object.freeze([
  "context",
  "extraEntropy"
]);
function checkOptKeys(opts, allowed) {
  validateOpts(opts);
  for (const k of Object.keys(opts)) {
    if (allowed.includes(k))
      continue;
    if (opts[k] === void 0)
      continue;
    throw new TypeError('unexpected option "' + String(k) + '"; expected one of: ' + allowed.join(", "));
  }
  const normalized = /* @__PURE__ */ Object.create(null);
  for (const k of allowed) {
    const v = getOwnOption(opts, k);
    if (v !== void 0)
      normalized[k] = v;
  }
  return Object.freeze(normalized);
}
function validateVerOpts(opts, allowed = VER_OPT_KEYS) {
  const normalized = checkOptKeys(opts, allowed);
  if (normalized.context !== void 0)
    abytes(normalized.context, void 0, "opts.context");
  return normalized;
}
function validateSigOpts(opts, allowed = SIG_OPT_KEYS) {
  const normalized = checkOptKeys(opts, allowed);
  if (normalized.context !== void 0)
    abytes(normalized.context, void 0, "opts.context");
  if (normalized.extraEntropy !== false && normalized.extraEntropy !== void 0)
    abytes(normalized.extraEntropy, void 0, "opts.extraEntropy");
  return normalized;
}
function cleanBytes(...list) {
  for (const t of list) {
    if (Array.isArray(t))
      for (const b of t)
        b.fill(0);
    else
      t.fill(0);
  }
}
var EMPTY = /* @__PURE__ */ Uint8Array.of();
function getMessage(msg, ctx = EMPTY) {
  abytes(msg, void 0, "msg");
  abytes(ctx, void 0, "ctx");
  if (ctx.length > 255)
    throw new RangeError("context should be 255 bytes or less");
  return concatBytes(new Uint8Array([0, ctx.length]), ctx, msg);
}
var oidNistP = /* @__PURE__ */ Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2]);
var XOF_OID_OUTPUT_LEN = /* @__PURE__ */ (() => ({
  "060960864801650304020b": 32,
  // id-shake128, SHAKE128(M, 256)
  "060960864801650304020c": 64
  // id-shake256, SHAKE256(M, 512)
}))();
function checkHash(hash, requiredStrength = 0) {
  if (typeof hash !== "function" || typeof hash.create !== "function")
    throw new TypeError('"hash" expected hash function, got type=' + typeof hash);
  ahash(hash);
  anumber(requiredStrength, "requiredStrength");
  const oid = hash.oid;
  abytes(oid, void 0, "hash.oid");
  if (!equalBytes(oid.subarray(0, 10), oidNistP))
    throw new Error('"hash.oid" is invalid: expected NIST hash');
  const xofLen = XOF_OID_OUTPUT_LEN[bytesToHex(oid)];
  if (xofLen !== void 0 && hash.outputLen !== xofLen) {
    throw new Error("Pre-hash XOF output length must be " + xofLen + " bytes for this OID, got: " + hash.outputLen);
  }
  const collisionResistance = hash.outputLen * 8 / 2;
  if (requiredStrength > collisionResistance) {
    throw new Error("Pre-hash security strength too low: " + collisionResistance + ", required: " + requiredStrength);
  }
}
function getMessagePrehash(hash, msg, ctx = EMPTY) {
  checkHash(hash);
  abytes(msg, void 0, "msg");
  abytes(ctx, void 0, "ctx");
  if (ctx.length > 255)
    throw new RangeError("context should be 255 bytes or less");
  const { outputLen, oid } = hash;
  const hashed = abytes(hash(msg), outputLen, "hash(msg)");
  return concatBytes(new Uint8Array([1, ctx.length]), ctx, oid, hashed);
}

// node_modules/@noble/post-quantum/ml-dsa.js
var INTERNAL_SIG_OPT_KEYS = /* @__PURE__ */ Object.freeze([
  "extraEntropy",
  "externalMu"
]);
var INTERNAL_VER_OPT_KEYS = /* @__PURE__ */ Object.freeze(["externalMu"]);
function validateInternalOpts(opts, allowed) {
  const normalized = checkOptKeys(opts, allowed);
  if (normalized.externalMu !== void 0)
    abool(normalized.externalMu, "opts.externalMu");
  return normalized;
}
var N = 256;
var Q = 8380417;
var Q_HALF = 4190208;
var ROOT_OF_UNITY = 1753;
var F = 8347681;
var F_S = -32736;
var D = 13;
var T0_BIAS = 4096;
var GAMMA1_17 = 131072;
var GAMMA1_19 = 524288;
var GAMMA2_1 = Math.floor((Q - 1) / 88) | 0;
var GAMMA2_2 = Math.floor((Q - 1) / 32) | 0;
var PARAMS = /* @__PURE__ */ (() => Object.freeze({
  2: Object.freeze({
    K: 4,
    L: 4,
    D,
    GAMMA1: 2 ** 17,
    GAMMA2: GAMMA2_1,
    TAU: 39,
    ETA: 2,
    OMEGA: 80
  }),
  3: Object.freeze({
    K: 6,
    L: 5,
    D,
    GAMMA1: 2 ** 19,
    GAMMA2: GAMMA2_2,
    TAU: 49,
    ETA: 4,
    OMEGA: 55
  }),
  5: Object.freeze({
    K: 8,
    L: 7,
    D,
    GAMMA1: 2 ** 19,
    GAMMA2: GAMMA2_2,
    TAU: 60,
    ETA: 2,
    OMEGA: 75
  })
}))();
var NTT_TABLES = /* @__PURE__ */ (() => {
  const pows = new Int32Array(N);
  pows[0] = 1;
  for (let i = 1; i < N; i++)
    pows[i] = pows[i - 1] * ROOT_OF_UNITY % Q;
  const zetasS = new Int32Array(N);
  const zetasF = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    let brv = 0;
    for (let b = 0, x = i; b < 8; b++, x >>= 1)
      brv = brv << 1 | x & 1;
    const z = pows[brv];
    const zs = z > Q_HALF ? z - Q : z;
    zetasS[i] = zs;
    zetasF[i] = zs / Q;
  }
  const z1Raw = pows[128];
  const z1fRaw = z1Raw * F % Q;
  const z1fS = z1fRaw > Q_HALF ? z1fRaw - Q : z1fRaw;
  return { zetasS, zetasF, z1fS, z1fF: z1fS / Q, invQ: 1 / Q, fF: F_S / Q };
})();
function nttForward(a, off) {
  const { zetasS, zetasF } = NTT_TABLES;
  let k = 0;
  for (let len = 128; len >= 2; len >>= 2) {
    const half = len >> 1, step = len << 1;
    for (let start = 0; start < N; start += step) {
      const z0 = zetasS[++k], z0F = zetasF[k], k1 = k << 1;
      const z1 = zetasS[k1], z1F = zetasF[k1], z2 = zetasS[k1 + 1], z2F = zetasF[k1 + 1];
      for (let j = off + start, end = off + start + half; j < end; j++) {
        const j1 = j + half, j2 = j + len, j3 = j2 + half;
        const x0 = a[j], x1 = a[j1], x2 = a[j2], x3 = a[j3];
        const t2 = Math.imul(x2, z0) - Math.imul(x2 * z0F | 0, Q) | 0;
        const t3 = Math.imul(x3, z0) - Math.imul(x3 * z0F | 0, Q) | 0;
        const y0 = x0 + t2 | 0, y2 = x0 - t2 | 0, y1 = x1 + t3 | 0, y3 = x1 - t3 | 0;
        const u1 = Math.imul(y1, z1) - Math.imul(y1 * z1F | 0, Q) | 0;
        const u3 = Math.imul(y3, z2) - Math.imul(y3 * z2F | 0, Q) | 0;
        a[j] = y0 + u1 | 0;
        a[j1] = y0 - u1 | 0;
        a[j2] = y2 + u3 | 0;
        a[j3] = y2 - u3 | 0;
      }
    }
    k += N / len;
  }
}
function nttInverse(a, off) {
  const { zetasS, zetasF, z1fS, z1fF, fF } = NTT_TABLES;
  for (let len = 1; len < 64; len <<= 2) {
    const dbl = len << 1, step = len << 2;
    for (let start = 0, kp = 128 / len - 1; start < N; start += step, kp--) {
      const kR = kp << 1, kL = kR + 1;
      const zL2 = zetasS[kL], zLF2 = zetasF[kL], zR2 = zetasS[kR], zRF2 = zetasF[kR];
      const zP = zetasS[kp], zPF = zetasF[kp];
      for (let j = off + start, end = off + start + len; j < end; j++) {
        const j1 = j + len, j2 = j + dbl, j3 = j2 + len;
        const x0 = a[j], x1 = a[j1], x2 = a[j2], x3 = a[j3];
        const y0 = x0 + x1 | 0, d0 = x1 - x0 | 0;
        const y1 = Math.imul(d0, zL2) - Math.imul(d0 * zLF2 | 0, Q) | 0;
        const y2 = x2 + x3 | 0, d1 = x3 - x2 | 0;
        const y3 = Math.imul(d1, zR2) - Math.imul(d1 * zRF2 | 0, Q) | 0;
        a[j] = y0 + y2 | 0;
        const d2 = y2 - y0 | 0;
        a[j2] = Math.imul(d2, zP) - Math.imul(d2 * zPF | 0, Q) | 0;
        a[j1] = y1 + y3 | 0;
        const d3 = y3 - y1 | 0;
        a[j3] = Math.imul(d3, zP) - Math.imul(d3 * zPF | 0, Q) | 0;
      }
    }
  }
  const zL = zetasS[3], zLF = zetasF[3], zR = zetasS[2], zRF = zetasF[2];
  for (let j = off, end = off + 64; j < end; j++) {
    const j1 = j + 64, j2 = j + 128, j3 = j + 192;
    const x0 = a[j], x1 = a[j1], x2 = a[j2], x3 = a[j3];
    const y0 = x0 + x1 | 0, d0 = x1 - x0 | 0;
    const y1 = Math.imul(d0, zL) - Math.imul(d0 * zLF | 0, Q) | 0;
    const y2 = x2 + x3 | 0, d1 = x3 - x2 | 0;
    const y3 = Math.imul(d1, zR) - Math.imul(d1 * zRF | 0, Q) | 0;
    const s0 = y0 + y2 | 0, d2 = y2 - y0 | 0;
    a[j] = Math.imul(s0, F_S) - Math.imul(s0 * fF | 0, Q) | 0;
    a[j2] = Math.imul(d2, z1fS) - Math.imul(d2 * z1fF | 0, Q) | 0;
    const s1 = y1 + y3 | 0, d3 = y3 - y1 | 0;
    a[j1] = Math.imul(s1, F_S) - Math.imul(s1 * fF | 0, Q) | 0;
    a[j3] = Math.imul(d3, z1fS) - Math.imul(d3 * z1fF | 0, Q) | 0;
  }
}
function mulNTTInto(dst, a, aOff, b) {
  const { invQ } = NTT_TABLES;
  for (let i = 0; i < N; i++) {
    const ai = a[aOff + i];
    const bi = b[i];
    const q = ai * bi * invQ | 0;
    dst[i] = Math.imul(ai, bi) - Math.imul(q, Q) | 0;
  }
}
function polyChknormCentered(p, off, B) {
  let bad = 0;
  for (let i = off; i < off + N; i++) {
    const v = p[i];
    const m = v >> 31;
    const abs = (v ^ m) - m;
    bad |= B - 1 - abs >> 31;
  }
  return bad !== 0;
}
function polyCenter(p) {
  for (let c = 0; c < N; c++) {
    let t = p[c];
    t = t + (t >> 31 & Q) | 0;
    p[c] = t - (Q_HALF - t >> 31 & Q) | 0;
  }
}
function power2RoundInto(t1, t0, t, s2, s2Off) {
  for (let c = 0; c < N; c++) {
    let v = t[c] + s2[s2Off + c] | 0;
    v = v + (v >> 31 & Q) | 0;
    v = v + (v >> 31 & Q) | 0;
    v = v - (Q - 1 - v >> 31 & Q) | 0;
    const r1 = v + 4095 >> D;
    t1[c] = r1;
    t0[c] = v - (r1 << D);
  }
}
function packT1(out, outOff, p) {
  for (let i = 0; i < 64; i++) {
    const j = i << 2, o = outOff + i * 5;
    const t0 = p[j], t1 = p[j + 1], t2 = p[j + 2], t3 = p[j + 3];
    out[o] = t0;
    out[o + 1] = t0 >> 8 | t1 << 2;
    out[o + 2] = t1 >> 6 | t2 << 4;
    out[o + 3] = t2 >> 4 | t3 << 6;
    out[o + 4] = t3 >> 2;
  }
}
function unpackT1(out, src, srcOff) {
  for (let i = 0; i < 64; i++) {
    const j = i << 2, o = srcOff + i * 5;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2], b3 = src[o + 3], b4 = src[o + 4];
    out[j] = b0 | (b1 & 3) << 8;
    out[j + 1] = b1 >> 2 | (b2 & 15) << 6;
    out[j + 2] = b2 >> 4 | (b3 & 63) << 4;
    out[j + 3] = b3 >> 6 | b4 << 2;
  }
}
function packT0(out, outOff, p) {
  for (let i = 0; i < 32; i++) {
    const j = i << 3, o = outOff + i * 13;
    const t0 = T0_BIAS - p[j], t1 = T0_BIAS - p[j + 1], t2 = T0_BIAS - p[j + 2], t3 = T0_BIAS - p[j + 3], t4 = T0_BIAS - p[j + 4], t5 = T0_BIAS - p[j + 5], t6 = T0_BIAS - p[j + 6], t7 = T0_BIAS - p[j + 7];
    out[o] = t0;
    out[o + 1] = t0 >> 8 | t1 << 5;
    out[o + 2] = t1 >> 3;
    out[o + 3] = t1 >> 11 | t2 << 2;
    out[o + 4] = t2 >> 6 | t3 << 7;
    out[o + 5] = t3 >> 1;
    out[o + 6] = t3 >> 9 | t4 << 4;
    out[o + 7] = t4 >> 4;
    out[o + 8] = t4 >> 12 | t5 << 1;
    out[o + 9] = t5 >> 7 | t6 << 6;
    out[o + 10] = t6 >> 2;
    out[o + 11] = t6 >> 10 | t7 << 3;
    out[o + 12] = t7 >> 5;
  }
}
function unpackT0(out, outOff, src, srcOff) {
  for (let i = 0; i < 32; i++) {
    const j = outOff + (i << 3), o = srcOff + i * 13;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2], b3 = src[o + 3], b4 = src[o + 4], b5 = src[o + 5], b6 = src[o + 6], b7 = src[o + 7], b8 = src[o + 8], b9 = src[o + 9], b10 = src[o + 10], b11 = src[o + 11], b12 = src[o + 12];
    out[j] = T0_BIAS - (b0 | (b1 & 31) << 8);
    out[j + 1] = T0_BIAS - (b1 >> 5 | b2 << 3 | (b3 & 3) << 11);
    out[j + 2] = T0_BIAS - (b3 >> 2 | (b4 & 127) << 6);
    out[j + 3] = T0_BIAS - (b4 >> 7 | b5 << 1 | (b6 & 15) << 9);
    out[j + 4] = T0_BIAS - (b6 >> 4 | b7 << 4 | (b8 & 1) << 12);
    out[j + 5] = T0_BIAS - (b8 >> 1 | (b9 & 63) << 7);
    out[j + 6] = T0_BIAS - (b9 >> 6 | b10 << 2 | (b11 & 7) << 10);
    out[j + 7] = T0_BIAS - (b11 >> 3 | b12 << 5);
  }
}
function packEta2(out, outOff, p, pOff) {
  for (let i = 0; i < 32; i++) {
    const j = pOff + (i << 3), o = outOff + i * 3;
    const t0 = 2 - p[j], t1 = 2 - p[j + 1], t2 = 2 - p[j + 2], t3 = 2 - p[j + 3], t4 = 2 - p[j + 4], t5 = 2 - p[j + 5], t6 = 2 - p[j + 6], t7 = 2 - p[j + 7];
    out[o] = t0 | t1 << 3 | t2 << 6;
    out[o + 1] = t2 >> 2 | t3 << 1 | t4 << 4 | t5 << 7;
    out[o + 2] = t5 >> 1 | t6 << 2 | t7 << 5;
  }
}
function unpackEta2(out, outOff, src, srcOff) {
  for (let i = 0; i < 32; i++) {
    const j = outOff + (i << 3), o = srcOff + i * 3;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2];
    const t0 = b0 & 7, t1 = b0 >> 3 & 7, t2 = b0 >> 6 | (b1 & 1) << 2, t3 = b1 >> 1 & 7, t4 = b1 >> 4 & 7, t5 = b1 >> 7 | (b2 & 3) << 1, t6 = b2 >> 2 & 7, t7 = b2 >> 5;
    if ((t0 | t1 | t2 | t3 | t4 | t5 | t6 | t7) > 4 && (t0 > 4 || t1 > 4 || t2 > 4 || t3 > 4 || t4 > 4 || t5 > 4 || t6 > 4 || t7 > 4))
      throw new Error("malformed key s1/s2 outside of ETA range [-2, 2]");
    out[j] = 2 - t0;
    out[j + 1] = 2 - t1;
    out[j + 2] = 2 - t2;
    out[j + 3] = 2 - t3;
    out[j + 4] = 2 - t4;
    out[j + 5] = 2 - t5;
    out[j + 6] = 2 - t6;
    out[j + 7] = 2 - t7;
  }
}
function packEta4(out, outOff, p, pOff) {
  for (let i = 0; i < 128; i++) {
    const j = pOff + (i << 1), o = outOff + i;
    const t0 = 4 - p[j], t1 = 4 - p[j + 1];
    out[o] = t0 | t1 << 4;
  }
}
function unpackEta4(out, outOff, src, srcOff) {
  for (let i = 0; i < 128; i++) {
    const j = outOff + (i << 1), o = srcOff + i;
    const b0 = src[o];
    const t0 = b0 & 15, t1 = b0 >> 4;
    if (t0 > 8 || t1 > 8)
      throw new Error("malformed key s1/s2 outside of ETA range [-4, 4]");
    out[j] = 4 - t0;
    out[j + 1] = 4 - t1;
  }
}
function packZ18(out, outOff, p, pOff) {
  for (let i = 0; i < 64; i++) {
    const j = pOff + (i << 2), o = outOff + i * 9;
    const t0 = GAMMA1_17 - p[j], t1 = GAMMA1_17 - p[j + 1], t2 = GAMMA1_17 - p[j + 2], t3 = GAMMA1_17 - p[j + 3];
    out[o] = t0;
    out[o + 1] = t0 >> 8;
    out[o + 2] = t0 >> 16 | t1 << 2;
    out[o + 3] = t1 >> 6;
    out[o + 4] = t1 >> 14 | t2 << 4;
    out[o + 5] = t2 >> 4;
    out[o + 6] = t2 >> 12 | t3 << 6;
    out[o + 7] = t3 >> 2;
    out[o + 8] = t3 >> 10;
  }
}
function unpackZ18(out, outOff, src, srcOff) {
  for (let i = 0; i < 64; i++) {
    const j = outOff + (i << 2), o = srcOff + i * 9;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2], b3 = src[o + 3], b4 = src[o + 4], b5 = src[o + 5], b6 = src[o + 6], b7 = src[o + 7], b8 = src[o + 8];
    out[j] = GAMMA1_17 - (b0 | b1 << 8 | (b2 & 3) << 16);
    out[j + 1] = GAMMA1_17 - (b2 >> 2 | b3 << 6 | (b4 & 15) << 14);
    out[j + 2] = GAMMA1_17 - (b4 >> 4 | b5 << 4 | (b6 & 63) << 12);
    out[j + 3] = GAMMA1_17 - (b6 >> 6 | b7 << 2 | b8 << 10);
  }
}
function packZ20(out, outOff, p, pOff) {
  for (let i = 0; i < 128; i++) {
    const j = pOff + (i << 1), o = outOff + i * 5;
    const t0 = GAMMA1_19 - p[j], t1 = GAMMA1_19 - p[j + 1];
    out[o] = t0;
    out[o + 1] = t0 >> 8;
    out[o + 2] = t0 >> 16 | t1 << 4;
    out[o + 3] = t1 >> 4;
    out[o + 4] = t1 >> 12;
  }
}
function unpackZ20(out, outOff, src, srcOff) {
  for (let i = 0; i < 128; i++) {
    const j = outOff + (i << 1), o = srcOff + i * 5;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2], b3 = src[o + 3], b4 = src[o + 4];
    out[j] = GAMMA1_19 - (b0 | b1 << 8 | (b2 & 15) << 16);
    out[j + 1] = GAMMA1_19 - (b2 >> 4 | b3 << 4 | b4 << 12);
  }
}
function newSponge() {
  const buf = new ArrayBuffer(200);
  return { st: new Uint8Array(buf), st32: new Uint32Array(buf) };
}
function permute(st32) {
  swap32IfBE(st32);
  keccakP(st32);
  swap32IfBE(st32);
}
function shake256Absorb(sp, in1, in2, in3) {
  const { st, st32 } = sp;
  st32.fill(0);
  let pos = 0;
  const absorb = (buf) => {
    const len = buf.length;
    let i = 0;
    if (pos === 0 && (buf.byteOffset & 3) === 0 && len >= 136) {
      const b32 = new Uint32Array(buf.buffer, buf.byteOffset, len >> 2);
      let w = 0;
      while (len - i >= 136) {
        for (let k = 0; k < 34; k++)
          st32[k] ^= b32[w + k];
        permute(st32);
        w += 34;
        i += 136;
      }
    }
    while (i < len) {
      st[pos++] ^= buf[i++];
      if (pos === 136) {
        permute(st32);
        pos = 0;
      }
    }
  };
  absorb(in1);
  if (in2)
    absorb(in2);
  if (in3)
    absorb(in3);
  st[pos] ^= 31;
  st[135] ^= 128;
  permute(st32);
}
function shake256Fixed(sp, in1, in2, in3, out) {
  shake256Absorb(sp, in1, in2, in3);
  const { st, st32 } = sp;
  let pos = 0;
  const len = out.length;
  while (pos < len) {
    if (pos > 0)
      permute(st32);
    const take = Math.min(136, len - pos);
    out.set(st.subarray(0, take), pos);
    pos += take;
  }
}
function expandPolyA(sp, rho, j, i, out, outOff) {
  const { st, st32 } = sp;
  st32.fill(0);
  st.set(rho, 0);
  st[32] = j;
  st[33] = i;
  st[34] = 31;
  st[167] = 128;
  let cnt = 0;
  while (cnt < N) {
    permute(st32);
    for (let p = 0; p < 168 && cnt < N; p += 3) {
      const t = (st[p] | st[p + 1] << 8 | st[p + 2] << 16) & 8388607;
      if (t < Q)
        out[outOff + cnt++] = t;
    }
  }
}
function expandPolyAMAC(sp, rho, j, i, acc, sHat, sOff) {
  const { st, st32 } = sp;
  st32.fill(0);
  st.set(rho, 0);
  st[32] = j;
  st[33] = i;
  st[34] = 31;
  st[167] = 128;
  let cnt = 0;
  while (cnt < N) {
    permute(st32);
    for (let p = 0; p < 168 && cnt < N; p += 3) {
      const t = (st[p] | st[p + 1] << 8 | st[p + 2] << 16) & 8388607;
      if (t < Q) {
        acc[cnt] += t * sHat[sOff + cnt];
        cnt++;
      }
    }
  }
}
function expandEta(sp, rhoPrime, nonce, eta, out, outOff) {
  const { st, st32 } = sp;
  st32.fill(0);
  st.set(rhoPrime, 0);
  st[64] = nonce & 255;
  st[65] = nonce >> 8 & 255;
  st[66] = 31;
  st[135] = 128;
  let cnt = 0;
  if (eta === 2) {
    while (cnt < N) {
      permute(st32);
      for (let p = 0; p < 136 && cnt < N; p++) {
        const b = st[p];
        const t0 = b & 15;
        const t1 = b >> 4;
        if (t0 < 15)
          out[outOff + cnt++] = 2 - (t0 - (205 * t0 >> 10) * 5);
        if (t1 < 15 && cnt < N)
          out[outOff + cnt++] = 2 - (t1 - (205 * t1 >> 10) * 5);
      }
    }
  } else {
    while (cnt < N) {
      permute(st32);
      for (let p = 0; p < 136 && cnt < N; p++) {
        const b = st[p];
        const t0 = b & 15;
        const t1 = b >> 4;
        if (t0 < 9)
          out[outOff + cnt++] = 4 - t0;
        if (t1 < 9 && cnt < N)
          out[outOff + cnt++] = 4 - t1;
      }
    }
  }
}
function sampleInBall(sp, seed, tau, out) {
  out.fill(0);
  shake256Absorb(sp, seed, null, null);
  const { st, st32 } = sp;
  let signsLo = (st[0] | st[1] << 8 | st[2] << 16 | st[3] << 24) >>> 0;
  let signsHi = (st[4] | st[5] << 8 | st[6] << 16 | st[7] << 24) >>> 0;
  let pos = 8;
  const start = N - tau;
  for (let i = start; i < N; i++) {
    let b;
    do {
      if (pos >= 136) {
        permute(st32);
        pos = 0;
      }
      b = st[pos++];
    } while (b > i);
    out[i] = out[b];
    const bit = i - start < 32 ? signsLo & 1 : signsHi & 1;
    if (i - start < 32)
      signsLo >>>= 1;
    else
      signsHi >>>= 1;
    out[b] = 1 - (bit << 1);
  }
}
function getRounding(GAMMA2) {
  const isGamma2_2 = GAMMA2 === GAMMA2_2;
  const ALPHA = 2 * GAMMA2;
  const highBitsAndPackW1 = (w, wOff, w1, w1Out, w1PackOff) => {
    if (isGamma2_2) {
      for (let c = 0; c < N; c += 2) {
        let v0 = w[wOff + c];
        v0 = v0 + (v0 >> 31 & Q) | 0;
        v0 = v0 - (Q - 1 - v0 >> 31 & Q) | 0;
        w[wOff + c] = v0;
        const h0 = Math.imul(v0 + 127 >> 7, 1025) + (1 << 21) >> 22 & 15;
        w1[wOff + c] = h0;
        let v1 = w[wOff + c + 1];
        v1 = v1 + (v1 >> 31 & Q) | 0;
        v1 = v1 - (Q - 1 - v1 >> 31 & Q) | 0;
        w[wOff + c + 1] = v1;
        const h1 = Math.imul(v1 + 127 >> 7, 1025) + (1 << 21) >> 22 & 15;
        w1[wOff + c + 1] = h1;
        w1Out[w1PackOff++] = h0 | h1 << 4;
      }
    } else {
      for (let c = 0; c < N; c += 4) {
        let v0 = w[wOff + c];
        v0 = v0 + (v0 >> 31 & Q) | 0;
        v0 = v0 - (Q - 1 - v0 >> 31 & Q) | 0;
        w[wOff + c] = v0;
        let h0 = Math.imul(v0 + 127 >> 7, 11275) + (1 << 23) >> 24;
        h0 ^= 43 - h0 >> 31 & h0;
        w1[wOff + c] = h0;
        let v1 = w[wOff + c + 1];
        v1 = v1 + (v1 >> 31 & Q) | 0;
        v1 = v1 - (Q - 1 - v1 >> 31 & Q) | 0;
        w[wOff + c + 1] = v1;
        let h1 = Math.imul(v1 + 127 >> 7, 11275) + (1 << 23) >> 24;
        h1 ^= 43 - h1 >> 31 & h1;
        w1[wOff + c + 1] = h1;
        let v2 = w[wOff + c + 2];
        v2 = v2 + (v2 >> 31 & Q) | 0;
        v2 = v2 - (Q - 1 - v2 >> 31 & Q) | 0;
        w[wOff + c + 2] = v2;
        let h2 = Math.imul(v2 + 127 >> 7, 11275) + (1 << 23) >> 24;
        h2 ^= 43 - h2 >> 31 & h2;
        w1[wOff + c + 2] = h2;
        let v3 = w[wOff + c + 3];
        v3 = v3 + (v3 >> 31 & Q) | 0;
        v3 = v3 - (Q - 1 - v3 >> 31 & Q) | 0;
        w[wOff + c + 3] = v3;
        let h3 = Math.imul(v3 + 127 >> 7, 11275) + (1 << 23) >> 24;
        h3 ^= 43 - h3 >> 31 & h3;
        w1[wOff + c + 3] = h3;
        w1Out[w1PackOff++] = h0 | h1 << 6;
        w1Out[w1PackOff++] = h1 >> 2 | h2 << 4;
        w1Out[w1PackOff++] = h2 >> 4 | h3 << 2;
      }
    }
  };
  const lowBitsSub = (r0All, rOff, w, cs2) => {
    if (isGamma2_2) {
      for (let c = 0; c < N; c++) {
        let t = cs2[c];
        t = t + (t >> 31 & Q) | 0;
        t = t - (Q_HALF - t >> 31 & Q) | 0;
        let v = w[rOff + c] - t | 0;
        v = v + (v >> 31 & Q) | 0;
        v = v - (Q - 1 - v >> 31 & Q) | 0;
        const a1 = Math.imul(v + 127 >> 7, 1025) + (1 << 21) >> 22 & 15;
        let a0 = v - Math.imul(a1, ALPHA) | 0;
        a0 = a0 - (Q_HALF - a0 >> 31 & Q) | 0;
        r0All[rOff + c] = a0;
      }
    } else {
      for (let c = 0; c < N; c++) {
        let t = cs2[c];
        t = t + (t >> 31 & Q) | 0;
        t = t - (Q_HALF - t >> 31 & Q) | 0;
        let v = w[rOff + c] - t | 0;
        v = v + (v >> 31 & Q) | 0;
        v = v - (Q - 1 - v >> 31 & Q) | 0;
        let a1 = Math.imul(v + 127 >> 7, 11275) + (1 << 23) >> 24;
        a1 ^= 43 - a1 >> 31 & a1;
        let a0 = v - Math.imul(a1, ALPHA) | 0;
        a0 = a0 - (Q_HALF - a0 >> 31 & Q) | 0;
        r0All[rOff + c] = a0;
      }
    }
  };
  const useHintAndPackW1 = (wApprox, hRow, w1Out, w1PackOff) => {
    if (isGamma2_2) {
      for (let c = 0; c < N; c += 2) {
        let v0 = wApprox[c];
        v0 = v0 + (v0 >> 31 & Q) | 0;
        v0 = v0 - (Q - 1 - v0 >> 31 & Q) | 0;
        let a10 = Math.imul(v0 + 127 >> 7, 1025) + (1 << 21) >> 22 & 15;
        if (hRow[c]) {
          let a00 = v0 - Math.imul(a10, ALPHA) | 0;
          a00 = a00 - (Q_HALF - a00 >> 31 & Q) | 0;
          a10 = a00 > 0 ? a10 + 1 & 15 : a10 - 1 & 15;
        }
        let v1 = wApprox[c + 1];
        v1 = v1 + (v1 >> 31 & Q) | 0;
        v1 = v1 - (Q - 1 - v1 >> 31 & Q) | 0;
        let a11 = Math.imul(v1 + 127 >> 7, 1025) + (1 << 21) >> 22 & 15;
        if (hRow[c + 1]) {
          let a01 = v1 - Math.imul(a11, ALPHA) | 0;
          a01 = a01 - (Q_HALF - a01 >> 31 & Q) | 0;
          a11 = a01 > 0 ? a11 + 1 & 15 : a11 - 1 & 15;
        }
        w1Out[w1PackOff++] = a10 | a11 << 4;
      }
    } else {
      const useOne = (idx) => {
        let v = wApprox[idx];
        v = v + (v >> 31 & Q) | 0;
        v = v - (Q - 1 - v >> 31 & Q) | 0;
        let a1 = Math.imul(v + 127 >> 7, 11275) + (1 << 23) >> 24;
        a1 ^= 43 - a1 >> 31 & a1;
        if (hRow[idx]) {
          let a0 = v - Math.imul(a1, ALPHA) | 0;
          a0 = a0 - (Q_HALF - a0 >> 31 & Q) | 0;
          a1 = a0 > 0 ? a1 === 43 ? 0 : a1 + 1 : a1 === 0 ? 43 : a1 - 1;
        }
        return a1;
      };
      for (let c = 0; c < N; c += 4) {
        const a0 = useOne(c);
        const a1 = useOne(c + 1);
        const a2 = useOne(c + 2);
        const a3 = useOne(c + 3);
        w1Out[w1PackOff++] = a0 | a1 << 6;
        w1Out[w1PackOff++] = a1 >> 2 | a2 << 4;
        w1Out[w1PackOff++] = a2 >> 4 | a3 << 2;
      }
    }
  };
  return { highBitsAndPackW1, lowBitsSub, useHintAndPackW1 };
}
function getDilithium(opts_) {
  const opts = opts_;
  const { K, L, GAMMA1, GAMMA2, TAU, ETA, OMEGA } = opts;
  const { CRH_BYTES, TR_BYTES, C_TILDE_BYTES, securityLevel } = opts;
  if (![2, 4].includes(ETA))
    throw new Error("Wrong ETA");
  if (![GAMMA1_17, GAMMA1_19].includes(GAMMA1))
    throw new Error("Wrong GAMMA1");
  if (![GAMMA2_1, GAMMA2_2].includes(GAMMA2))
    throw new Error("Wrong GAMMA2");
  const BETA = TAU * ETA;
  const isGamma2_2 = GAMMA2 === GAMMA2_2;
  const INV_Q = 1 / Q;
  const { highBitsAndPackW1, lowBitsSub, useHintAndPackW1 } = getRounding(GAMMA2);
  const ETA_POLY_BYTES = ETA === 2 ? 96 : 128;
  const Z_POLY_BYTES = GAMMA1 === GAMMA1_17 ? 576 : 640;
  const W1_POLY_BYTES = isGamma2_2 ? 128 : 192;
  const PK_LEN = 32 + K * 320;
  const SK_LEN = 32 + 32 + TR_BYTES + (L + K) * ETA_POLY_BYTES + K * 416;
  const SIG_LEN = C_TILDE_BYTES + L * Z_POLY_BYTES + OMEGA + K;
  const packEta = ETA === 2 ? packEta2 : packEta4;
  const unpackEta = ETA === 2 ? unpackEta2 : unpackEta4;
  const packZ = GAMMA1 === GAMMA1_17 ? packZ18 : packZ20;
  const unpackZ = GAMMA1 === GAMMA1_17 ? unpackZ18 : unpackZ20;
  const matRowMul = (w, wOff, A, aRow, z) => {
    const a0 = aRow;
    const a1 = aRow + 256;
    const a2 = aRow + 512;
    const a3 = aRow + 768;
    if (L === 7) {
      const a4 = aRow + 1024;
      const a5 = aRow + 1280;
      const a6 = aRow + 1536;
      for (let c = 0; c < N; c++) {
        const sum = A[a0 + c] * z[c] + A[a1 + c] * z[256 + c] + A[a2 + c] * z[512 + c] + A[a3 + c] * z[768 + c] + A[a4 + c] * z[1024 + c] + A[a5 + c] * z[1280 + c] + A[a6 + c] * z[1536 + c];
        w[wOff + c] = sum - (sum * INV_Q | 0) * Q | 0;
      }
    } else if (L === 5) {
      const a4 = aRow + 1024;
      for (let c = 0; c < N; c++) {
        const sum = A[a0 + c] * z[c] + A[a1 + c] * z[256 + c] + A[a2 + c] * z[512 + c] + A[a3 + c] * z[768 + c] + A[a4 + c] * z[1024 + c];
        w[wOff + c] = sum - (sum * INV_Q | 0) * Q | 0;
      }
    } else {
      for (let c = 0; c < N; c++) {
        const sum = A[a0 + c] * z[c] + A[a1 + c] * z[256 + c] + A[a2 + c] * z[512 + c] + A[a3 + c] * z[768 + c];
        w[wOff + c] = sum - (sum * INV_Q | 0) * Q | 0;
      }
    }
  };
  const expandMask = (sp, rhoPrime, kappa, maskBuf, out, outOff) => {
    const { st, st32 } = sp;
    st32.fill(0);
    st.set(rhoPrime, 0);
    st[64] = kappa & 255;
    st[65] = kappa >> 8 & 255;
    st[66] = 31;
    st[135] = 128;
    let off = 0;
    for (let b = 0; b < 4; b++) {
      permute(st32);
      maskBuf.set(st.subarray(0, 136), off);
      off += 136;
    }
    permute(st32);
    maskBuf.set(st.subarray(0, Z_POLY_BYTES - 544), off);
    unpackZ(out, outOff, maskBuf, 0);
  };
  const signRandBytes = 32;
  const internal = Object.freeze({
    info: Object.freeze({ type: "internal-ml-dsa" }),
    lengths: Object.freeze({
      secretKey: SK_LEN,
      publicKey: PK_LEN,
      seed: 32,
      signature: SIG_LEN,
      signRand: signRandBytes
    }),
    keygen: (seed) => {
      const seedDst = new Uint8Array(32 + 2);
      const randSeed = seed === void 0;
      if (randSeed)
        seed = randomBytes2(32);
      abytesDoc(seed, 32, "seed");
      seedDst.set(seed);
      if (randSeed)
        cleanBytes(seed);
      seedDst[32] = K;
      seedDst[33] = L;
      const sp = newSponge();
      const seedExpanded = new Uint8Array(128);
      const s1 = new Int32Array(L * N);
      const s2 = new Int32Array(K * N);
      const s1Hat = new Int32Array(L * N);
      const acc = new Float64Array(N);
      const t = new Int32Array(N);
      const t0 = new Int32Array(N);
      const t1 = new Int32Array(N);
      try {
        shake256Fixed(sp, seedDst, null, null, seedExpanded);
        const rho = seedExpanded.subarray(0, 32);
        const rhoPrime = seedExpanded.subarray(32, 96);
        const K_ = seedExpanded.subarray(96, 128);
        for (let i = 0; i < L; i++)
          expandEta(sp, rhoPrime, i, ETA, s1, i * N);
        for (let i = 0; i < K; i++)
          expandEta(sp, rhoPrime, L + i, ETA, s2, i * N);
        s1Hat.set(s1);
        for (let i = 0; i < L; i++)
          nttForward(s1Hat, i * N);
        const publicKey = new Uint8Array(PK_LEN);
        publicKey.set(rho, 0);
        const secretKey = new Uint8Array(SK_LEN);
        secretKey.set(rho, 0);
        secretKey.set(K_, 32);
        let skOff = 64 + TR_BYTES;
        for (let i = 0; i < L; i++, skOff += ETA_POLY_BYTES)
          packEta(secretKey, skOff, s1, i * N);
        for (let i = 0; i < K; i++, skOff += ETA_POLY_BYTES)
          packEta(secretKey, skOff, s2, i * N);
        for (let i = 0, pkOff = 32; i < K; i++, pkOff += 320, skOff += 416) {
          acc.fill(0);
          for (let j = 0; j < L; j++)
            expandPolyAMAC(sp, rho, j, i, acc, s1Hat, j * N);
          for (let c = 0; c < N; c++) {
            const s = acc[c];
            t[c] = s - (s * INV_Q | 0) * Q | 0;
          }
          nttInverse(t, 0);
          power2RoundInto(t1, t0, t, s2, i * N);
          packT1(publicKey, pkOff, t1);
          packT0(secretKey, skOff, t0);
        }
        shake256Fixed(sp, publicKey, null, null, secretKey.subarray(64, 64 + TR_BYTES));
        return { publicKey, secretKey };
      } finally {
        cleanBytes(sp.st, seedDst, seedExpanded, s1, s2, s1Hat, t, t0, t1);
        acc.fill(0);
      }
    },
    getPublicKey: (secretKey) => {
      abytesDoc(secretKey, SK_LEN, "secretKey");
      const rho = secretKey.subarray(0, 32);
      const sp = newSponge();
      const s1Hat = new Int32Array(L * N);
      const s2 = new Int32Array(K * N);
      const acc = new Float64Array(N);
      const tmp = new Int32Array(N);
      const t1 = new Int32Array(N);
      try {
        let off = 64 + TR_BYTES;
        for (let i = 0; i < L; i++, off += ETA_POLY_BYTES) {
          unpackEta(s1Hat, i * N, secretKey, off);
          nttForward(s1Hat, i * N);
        }
        for (let i = 0; i < K; i++, off += ETA_POLY_BYTES) {
          unpackEta(s2, i * N, secretKey, off);
        }
        const publicKey = new Uint8Array(PK_LEN);
        publicKey.set(rho, 0);
        for (let i = 0, pkOff = 32; i < K; i++, pkOff += 320) {
          acc.fill(0);
          for (let j = 0; j < L; j++)
            expandPolyAMAC(sp, rho, j, i, acc, s1Hat, j * N);
          for (let c = 0; c < N; c++) {
            const s = acc[c];
            tmp[c] = s - (s * INV_Q | 0) * Q | 0;
          }
          nttInverse(tmp, 0);
          power2RoundInto(t1, tmp, tmp, s2, i * N);
          packT1(publicKey, pkOff, t1);
        }
        return publicKey;
      } finally {
        cleanBytes(sp.st, s1Hat, s2, tmp, t1);
        acc.fill(0);
      }
    },
    // NOTE: random is optional.
    sign: (msg, secretKey, opts2 = {}) => {
      opts2 = validateSigOpts(opts2, INTERNAL_SIG_OPT_KEYS);
      opts2 = validateInternalOpts(opts2, INTERNAL_SIG_OPT_KEYS);
      const { extraEntropy: random, externalMu = false } = opts2;
      if (externalMu)
        abytesDoc(msg, CRH_BYTES, "mu");
      else
        abytesDoc(msg, void 0, "msg");
      const ownRnd = random === false || random === void 0;
      const rnd = random === false ? new Uint8Array(32) : random === void 0 ? randomBytes2(signRandBytes) : random;
      abytesDoc(rnd, 32, "extraEntropy");
      const s1Hat = new Int32Array(L * N);
      const s2Hat = new Int32Array(K * N);
      const t0Hat = new Int32Array(K * N);
      try {
        abytesDoc(secretKey, SK_LEN, "secretKey");
        let off = 64 + TR_BYTES;
        for (let i = 0; i < L; i++, off += ETA_POLY_BYTES) {
          unpackEta(s1Hat, i * N, secretKey, off);
          nttForward(s1Hat, i * N);
        }
        for (let i = 0; i < K; i++, off += ETA_POLY_BYTES) {
          unpackEta(s2Hat, i * N, secretKey, off);
          nttForward(s2Hat, i * N);
        }
        for (let i = 0; i < K; i++, off += 416) {
          unpackT0(t0Hat, i * N, secretKey, off);
          nttForward(t0Hat, i * N);
        }
      } catch (error) {
        cleanBytes(s1Hat, s2Hat, t0Hat);
        if (ownRnd)
          cleanBytes(rnd);
        throw error;
      }
      const rho = secretKey.subarray(0, 32);
      const _K = secretKey.subarray(32, 64);
      const tr = secretKey.subarray(64, 64 + TR_BYTES);
      const sp = newSponge();
      const A = new Int32Array(K * L * N);
      const mu = externalMu ? msg : new Uint8Array(CRH_BYTES);
      const rhoprime = new Uint8Array(CRH_BYTES);
      const maskBuf = new Uint8Array(Z_POLY_BYTES);
      const y = new Int32Array(L * N);
      const zNtt = new Int32Array(L * N);
      const w = new Int32Array(K * N);
      const w1 = new Uint8Array(K * N);
      const cTildeIn = new Uint8Array(CRH_BYTES + K * W1_POLY_BYTES);
      const cTilde = new Uint8Array(C_TILDE_BYTES);
      const cHat = new Int32Array(N);
      const zOut = new Int32Array(L * N);
      const tmp = new Int32Array(N);
      const r0All = new Int32Array(K * N);
      const hintBuf = new Uint8Array(OMEGA + K);
      try {
        for (let i = 0; i < K; i++) {
          for (let j = 0; j < L; j++)
            expandPolyA(sp, rho, j, i, A, (i * L + j) * N);
        }
        if (!externalMu)
          shake256Fixed(sp, tr, msg, null, mu);
        shake256Fixed(sp, _K, rnd, mu, rhoprime);
        if (ownRnd)
          cleanBytes(rnd);
        cTildeIn.set(mu, 0);
        main_loop: for (let kappa = 0; ; ) {
          for (let i = 0; i < L; i++, kappa++) {
            expandMask(sp, rhoprime, kappa, maskBuf, y, i * N);
          }
          zNtt.set(y);
          for (let i = 0; i < L; i++)
            nttForward(zNtt, i * N);
          for (let i = 0, w1PackOff = CRH_BYTES; i < K; i++, w1PackOff += W1_POLY_BYTES) {
            const wOff = i * N;
            matRowMul(w, wOff, A, i * L * N, zNtt);
            nttInverse(w, wOff);
            highBitsAndPackW1(w, wOff, w1, cTildeIn, w1PackOff);
          }
          shake256Fixed(sp, cTildeIn, null, null, cTilde);
          sampleInBall(sp, cTilde, TAU, cHat);
          nttForward(cHat, 0);
          for (let i = 0; i < L; i++) {
            const zOff = i * N;
            mulNTTInto(tmp, s1Hat, zOff, cHat);
            nttInverse(tmp, 0);
            polyCenter(tmp);
            for (let c = 0; c < N; c++)
              zOut[zOff + c] = tmp[c] + y[zOff + c] | 0;
            if (polyChknormCentered(zOut, zOff, GAMMA1 - BETA))
              continue main_loop;
          }
          for (let i = 0; i < K; i++) {
            const rOff = i * N;
            mulNTTInto(tmp, s2Hat, rOff, cHat);
            nttInverse(tmp, 0);
            lowBitsSub(r0All, rOff, w, tmp);
            if (polyChknormCentered(r0All, rOff, GAMMA2 - BETA))
              continue main_loop;
          }
          let cnt = 0;
          hintBuf.fill(0);
          for (let i = 0; i < K; i++) {
            const hOff = i * N;
            mulNTTInto(tmp, t0Hat, hOff, cHat);
            nttInverse(tmp, 0);
            polyCenter(tmp);
            if (polyChknormCentered(tmp, 0, GAMMA2))
              continue main_loop;
            for (let c = 0; c < N; c++) {
              const zSigned = r0All[hOff + c] + tmp[c] | 0;
              if (zSigned > GAMMA2 || zSigned < -GAMMA2 || zSigned === -GAMMA2 && w1[hOff + c] !== 0) {
                if (cnt >= OMEGA)
                  continue main_loop;
                hintBuf[cnt++] = c;
              }
            }
            hintBuf[OMEGA + i] = cnt;
          }
          const res = new Uint8Array(SIG_LEN);
          res.set(cTilde, 0);
          let sigOff = C_TILDE_BYTES;
          for (let i = 0; i < L; i++, sigOff += Z_POLY_BYTES)
            packZ(res, sigOff, zOut, i * N);
          res.set(hintBuf, sigOff);
          return res;
        }
      } finally {
        cleanBytes(sp.st, A, s1Hat, s2Hat, t0Hat, rhoprime, maskBuf, y, zNtt, w, w1, cTildeIn, cTilde, cHat, zOut, tmp, r0All, hintBuf);
        if (ownRnd)
          cleanBytes(rnd);
        if (!externalMu)
          cleanBytes(mu);
      }
    },
    verify: (sig, msg, publicKey, opts2 = {}) => {
      opts2 = validateInternalOpts(opts2, INTERNAL_VER_OPT_KEYS);
      const { externalMu = false } = opts2;
      if (externalMu)
        abytesDoc(msg, CRH_BYTES, "mu");
      else
        abytesDoc(msg, void 0, "msg");
      abytesDoc(publicKey, PK_LEN, "publicKey");
      abytesDoc(sig, SIG_LEN, "signature");
      const sigCopy = copyBytes(sig);
      const cTilde = sigCopy.subarray(0, C_TILDE_BYTES);
      const hintOff = C_TILDE_BYTES + L * Z_POLY_BYTES;
      let prevK = 0;
      for (let i = 0; i < K; i++) {
        const ki = sigCopy[hintOff + OMEGA + i];
        if (ki < prevK || ki > OMEGA)
          return false;
        for (let j = prevK + 1; j < ki; j++) {
          if (sigCopy[hintOff + j] <= sigCopy[hintOff + j - 1])
            return false;
        }
        prevK = ki;
      }
      for (let j = prevK; j < OMEGA; j++)
        if (sigCopy[hintOff + j] !== 0)
          return false;
      const z = new Int32Array(L * N);
      for (let i = 0; i < L; i++) {
        unpackZ(z, i * N, sigCopy, C_TILDE_BYTES + i * Z_POLY_BYTES);
        if (polyChknormCentered(z, i * N, GAMMA1 - BETA))
          return false;
        nttForward(z, i * N);
      }
      const sp = newSponge();
      const rho = publicKey.subarray(0, 32);
      const tr = new Uint8Array(TR_BYTES);
      shake256Fixed(sp, publicKey, null, null, tr);
      const mu = externalMu ? msg : new Uint8Array(CRH_BYTES);
      if (!externalMu)
        shake256Fixed(sp, tr, msg, null, mu);
      const cHat = new Int32Array(N);
      sampleInBall(sp, cTilde, TAU, cHat);
      nttForward(cHat, 0);
      const c2In = new Uint8Array(CRH_BYTES + K * W1_POLY_BYTES);
      c2In.set(mu, 0);
      const acc = new Float64Array(N);
      const wApprox = new Int32Array(N);
      const t1Poly = new Int32Array(N);
      const hRow = new Uint8Array(N);
      for (let i = 0, hStart = 0, w1PackOff = CRH_BYTES; i < K; i++, w1PackOff += W1_POLY_BYTES) {
        unpackT1(t1Poly, publicKey, 32 + i * 320);
        for (let c = 0; c < N; c++)
          t1Poly[c] <<= D;
        nttForward(t1Poly, 0);
        acc.fill(0);
        for (let j = 0; j < L; j++)
          expandPolyAMAC(sp, rho, j, i, acc, z, j * N);
        for (let c = 0; c < N; c++) {
          const ti = t1Poly[c];
          const ci = cHat[c];
          const ct = Math.imul(ti, ci) - Math.imul(ti * ci * INV_Q | 0, Q) | 0;
          const sum = acc[c] - ct;
          wApprox[c] = sum - (sum * INV_Q | 0) * Q | 0;
        }
        nttInverse(wApprox, 0);
        const hEnd = sigCopy[hintOff + OMEGA + i];
        for (let j = hStart; j < hEnd; j++)
          hRow[sigCopy[hintOff + j]] = 1;
        useHintAndPackW1(wApprox, hRow, c2In, w1PackOff);
        for (let j = hStart; j < hEnd; j++)
          hRow[sigCopy[hintOff + j]] = 0;
        hStart = hEnd;
      }
      const c2 = new Uint8Array(C_TILDE_BYTES);
      shake256Fixed(sp, c2In, null, null, c2);
      return equalBytes(cTilde, c2);
    }
  });
  return Object.freeze({
    info: Object.freeze({ type: "ml-dsa" }),
    internal,
    securityLevel,
    keygen: internal.keygen,
    lengths: internal.lengths,
    getPublicKey: internal.getPublicKey,
    sign: (msg, secretKey, opts2 = {}) => {
      opts2 = validateSigOpts(opts2);
      const M = getMessage(msg, opts2.context);
      const res = internal.sign(M, secretKey, {
        extraEntropy: opts2.extraEntropy,
        externalMu: false
      });
      cleanBytes(M);
      return res;
    },
    verify: (sig, msg, publicKey, opts2 = {}) => {
      opts2 = validateVerOpts(opts2);
      abytesDoc(sig, void 0, "signature");
      return internal.verify(sig, getMessage(msg, opts2.context), publicKey, { externalMu: false });
    },
    prehash: (hash) => {
      checkHash(hash, securityLevel);
      const rawHash = hash;
      return Object.freeze({
        info: Object.freeze({ type: "hashml-dsa" }),
        securityLevel,
        lengths: internal.lengths,
        keygen: internal.keygen,
        getPublicKey: internal.getPublicKey,
        sign: (msg, secretKey, opts2 = {}) => {
          opts2 = validateSigOpts(opts2);
          const M = getMessagePrehash(rawHash, msg, opts2.context);
          const res = internal.sign(M, secretKey, {
            extraEntropy: opts2.extraEntropy,
            externalMu: false
          });
          cleanBytes(M);
          return res;
        },
        verify: (sig, msg, publicKey, opts2 = {}) => {
          opts2 = validateVerOpts(opts2);
          abytesDoc(sig, void 0, "signature");
          return internal.verify(sig, getMessagePrehash(rawHash, msg, opts2.context), publicKey, {
            externalMu: false
          });
        }
      });
    }
  });
}
var ml_dsa44 = /* @__PURE__ */ (() => getDilithium({
  ...PARAMS[2],
  CRH_BYTES: 64,
  TR_BYTES: 64,
  C_TILDE_BYTES: 32,
  securityLevel: 128
}))();
const ML_DSA_44 = ml_dsa44;
return { ML_DSA_44 };
})();

// ── vendor/fifth-number/src/quasi.mjs
const M2 = (() => {
// THE CUT-AND-PROJECT QUASICRYSTAL — the phi primitive.
//
// PORTED, not reinvented: "The Fourth Number.html" winds a thread on a closed surface at theta = t, phi = t*GOLD
// (mod 2pi) with GOLD = 1.61803398875. That thread is a straight line of golden slope on the square R^2/(2piZ)^2;
// lift it to the plane and it is the line the lattice Z^2 is projected along. Cut-and-project (LIGHT/Konomi
// framing: a projection that COMPRESSES a rank-2 lattice into a 1-D set that still remembers every point):
// keep the lattice points inside a strip around the line, project them onto the line.
// Everything exact where it can be: floor(n*phi) is integer arithmetic, the geometric projection is cross-checked
// against it, and no clock or Math.random is used anywhere.

const PHI = (1 + Math.sqrt(5)) / 2;
const GOLD_HTML = 1.61803398875;          // the constant in The Fourth Number.html, verbatim
const TAU = 2 * Math.PI;
const MAX_LEN = 200000, MAX_X = 20000, MAX_STEPS = 100000;   // work bounds: a kernel that cannot be talked into a runaway loop

// the thread of The Fourth Number: (theta, phi) at winding parameter t   [html: theta=t%(2pi); phi=(t*GOLD)%(2pi)]
function winding(t, gold) {
  const g = typeof gold === 'number' && Number.isFinite(gold) ? gold : GOLD_HTML;
  if (typeof t !== 'number' || !Number.isFinite(t)) return null;
  return { theta: ((t % TAU) + TAU) % TAU, phi: (((t * g) % TAU) + TAU) % TAU };
}

function isqrt(m) {
  if (!Number.isSafeInteger(m) || m < 0) return null;
  let r = Math.floor(Math.sqrt(m));
  while (r * r > m) r--;
  while ((r + 1) * (r + 1) <= m) r++;
  return r;
}

// floor(n*phi), exactly, with integers only: (n + floor(n*sqrt5)) / 2
function phiFloor(n) {
  if (!Number.isInteger(n) || n < 0 || n > 20000000) return null;
  return Math.floor((n + isqrt(5 * n * n)) / 2);
}

// the Fibonacci (Sturmian) word: w_j = floor((j+1)/phi) - floor(j/phi) = phiFloor(j+1) - phiFloor(j) - 1
function fibWord(len) {
  if (!Number.isInteger(len) || len < 1 || len > MAX_LEN) return null;
  const w = new Array(len);
  let prev = 0;
  for (let j = 0; j < len; j++) { const nx = phiFloor(j + 1); w[j] = nx - prev - 1; prev = nx; }
  return w;
}

// a RATIONAL-slope word of period `den` (the periodic control): w_j = floor((j+1) num/den) - floor(j num/den)
function rationalWord(len, num, den) {
  if (!Number.isInteger(len) || len < 1 || len > MAX_LEN || !Number.isInteger(num) || !Number.isInteger(den) || den < 1 || num < 0) return null;
  const w = new Array(len);
  for (let j = 0; j < len; j++) w[j] = Math.floor(((j + 1) * num) / den) - Math.floor((j * num) / den);
  return w;
}

// positions of the chain: gap 1 for letter 0, gap phi (= 1 + 1/phi) for letter 1
function chain(word) {
  if (!Array.isArray(word) || word.some((v) => v !== 0 && v !== 1)) return null;
  const x = [0];
  for (const w of word) x.push(x[x.length - 1] + 1 + w / PHI);
  return x;
}

// mean spacing / density of the infinite chain: 1 + 1/phi^2
const SPACING = 1 + 1 / (PHI * PHI);
const RHO = 1 / SPACING;

// ── CUT AND PROJECT, geometrically: project Z^2 through a strip, along the golden line ─────────────────
// line direction e = (cos t, sin t) with tan t = 1/phi; internal axis (-sin t, cos t); strip = internal
// coordinate in [0, cos t + sin t) (the projection of the unit square). Returns sorted points on the line <= X.
function cutProject(X) {
  if (typeof X !== 'number' || !Number.isFinite(X) || X < 1 || X > MAX_X) return null;
  const t = Math.atan(1 / PHI), c = Math.cos(t), s = Math.sin(t), w = c + s;
  const pts = [];
  for (let m = 0; m <= Math.ceil(X) + 3; m++) {
    const n0 = Math.floor(m / PHI) - 1;
    for (let n = n0; n <= n0 + 4; n++) {
      const perp = -m * s + n * c;
      const par = m * c + n * s;
      if (perp >= 0 && perp < w && par <= X) pts.push(par);
    }
  }
  return pts.sort((a, b) => a - b);
}

// the gap sequence of a point set as a two-letter word (0 = short gap, 1 = long gap), null if not two-valued
function gapWord(points) {
  if (!Array.isArray(points) || points.length < 3 || points.some((p) => typeof p !== 'number')) return null;
  const g = [];
  for (let i = 1; i < points.length; i++) g.push(points[i] - points[i - 1]);
  let lo = g[0], hi = g[0];
  for (const v of g) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const mid = (lo + hi) / 2;
  if (hi - lo < 1e-9) return g.map(() => 0);
  const word = g.map((v) => (v > mid ? 1 : 0));
  const tol = 1e-6;
  return g.every((v) => Math.abs(v - lo) < tol || Math.abs(v - hi) < tol) ? word : null;
}

// ── aperiodicity ──────────────────────────────────────────────────────────────────────────────────────
function factors(word, L) {
  if (!Array.isArray(word) || !Number.isInteger(L) || L < 1 || L > word.length) return null;
  const set = new Set();
  for (let i = 0; i + L <= word.length; i++) set.add(word.slice(i, i + L).join(''));
  return set;
}

// factor complexity p(L): a Sturmian (golden) word has exactly L+1; any periodic word is bounded by its period
function complexity(word, maxL) {
  if (!Array.isArray(word) || !Number.isInteger(maxL) || maxL < 1 || maxL > word.length) return null;
  const out = [];
  for (let L = 1; L <= maxL; L++) out.push(factors(word, L).size);
  return out;
}

function languageEqual(a, b, maxL) {
  for (let L = 1; L <= maxL; L++) {
    const fa = factors(a, L), fb = factors(b, L);
    if (fa === null || fb === null || fa.size !== fb.size) return false;
    for (const f of fa) if (!fb.has(f)) return false;
  }
  return true;
}

// fraction of positions where the word disagrees with itself shifted by p (0 => p is an exact period)
function mismatch(word, p) {
  if (!Array.isArray(word) || !Number.isInteger(p) || p < 1 || p >= word.length) return null;
  let bad = 0;
  for (let i = 0; i + p < word.length; i++) if (word[i] !== word[i + p]) bad++;
  return bad / (word.length - p);
}

// the best candidate translation period p <= pmax: smallest mismatch. exact period <=> mismatch 0.
function bestPeriod(word, pmax) {
  if (!Array.isArray(word) || !Number.isInteger(pmax) || pmax < 1 || pmax >= word.length) return null;
  let best = { p: 1, frac: 2 };
  for (let p = 1; p <= pmax; p++) { const f = mismatch(word, p); if (f < best.frac) best = { p, frac: f }; }
  return best;
}

// ── the Fourier spectrum: structure factor S(k) = |sum_j exp(i k x_j)|^2 / N ───────────────────────────
function structure(xs, k) {
  if (!Array.isArray(xs) || xs.length < 1 || typeof k !== 'number' || !Number.isFinite(k)) return null;
  let c = 0, s = 0;
  for (const x of xs) { c += Math.cos(k * x); s += Math.sin(k * x); }
  return (c * c + s * s) / xs.length;
}

function scan(xs, k0, k1, dk) {
  if (!Array.isArray(xs) || !(dk > 0) || !(k1 > k0) || (k1 - k0) / dk > MAX_STEPS) return null;
  const out = [];
  for (let k = k0; k <= k1; k += dk) out.push({ k, S: structure(xs, k) });
  return out;
}

// local maxima of a scan above `min`
function peaks(sp, min) {
  if (!Array.isArray(sp)) return null;
  const out = [];
  for (let i = 1; i + 1 < sp.length; i++) if (sp[i].S > min && sp[i].S >= sp[i - 1].S && sp[i].S > sp[i + 1].S) out.push(sp[i]);
  return out;
}

// predicted Bragg wavevectors of the golden chain: k = 2 pi rho (m + n phi)
function braggK(m, n) { return TAU * RHO * (m + n * PHI); }

// nearest module point 2 pi rho (m + n phi), |m|,|n| <= H, to a wavevector k
function nearestModule(k, H) {
  if (typeof k !== 'number' || !Number.isFinite(k) || !Number.isInteger(H) || H < 0 || H > 50) return null;
  let best = null;
  for (let m = 0 - H; m <= H; m++) for (let n = 0 - H; n <= H; n++) {
    const e = Math.abs(k - braggK(m, n));
    if (best === null || e < best.err) best = { m, n, err: e };
  }
  return best;
}

// ── low discrepancy: the golden winding vs an RNG ─────────────────────────────────────────────────────
// exact 1-D star discrepancy:  D*_N = 1/(2N) + max_i | x_(i) - (2i-1)/(2N) |
function starDisc(xs) {
  if (!Array.isArray(xs) || xs.length < 1 || xs.some((v) => typeof v !== 'number' || !(v >= 0 && v <= 1))) return null;
  const s = xs.slice().sort((a, b) => a - b), N = s.length;
  let m = 0;
  for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(s[i] - (2 * i + 1) / (2 * N)));
  return 1 / (2 * N) + m;
}

// {n*phi} for n = 1..N, exact fractional part from the integer floor
function goldenPoints(N) {
  if (!Number.isInteger(N) || N < 1 || N > MAX_LEN) return null;
  const out = [];
  for (let n = 1; n <= N; n++) out.push(n * PHI - phiFloor(n));
  return out;
}

// the winding thread sampled at t = 1, 2, ..., N, scaled to the unit square (wrapped)
function windingPoints(N, gold) {
  if (!Number.isInteger(N) || N < 1 || N > 200000) return null;
  const out = [];
  for (let n = 1; n <= N; n++) { const w = winding(n, gold); out.push([w.theta / TAU, w.phi / TAU]); }
  return out;
}

// lower bound on the 2-D star discrepancy from anchored boxes on a G x G grid of corners
function disc2(pts, G) {
  if (!Array.isArray(pts) || pts.length < 1 || !Number.isInteger(G) || G < 2 || G > 256) return null;
  let d = 0;
  for (let i = 1; i <= G; i++) for (let j = 1; j <= G; j++) {
    const a = i / G, b = j / G;
    let c = 0;
    for (const p of pts) if (p[0] < a && p[1] < b) c++;
    d = Math.max(d, Math.abs(c / pts.length - a * b));
  }
  return d;
}
return { PHI, GOLD_HTML, MAX_LEN, winding, isqrt, phiFloor, fibWord, rationalWord, chain, SPACING, RHO, cutProject, gapWord, factors, complexity, languageEqual, mismatch, bestPeriod, structure, scan, peaks, braggK, nearestModule, starDisc, goldenPoints, windingPoints, disc2 };
})();

// ── vendor/fifth-number/src/primecut.mjs
const M3 = (() => {
// THE RANK-k LOG-PRIME CUT-AND-PROJECT (round 2). Round 1's red: a golden cut has a rank-2 Fourier module
// {m + n phi}; the zeta zeros' module is the Z-span of ln 2, ln 3, ln 5, ... (rank >= 3, unbounded).
// This is the cut-and-project whose Fourier module IS that span:
//     x_n = (2 pi / |L|^2) (n . L),   L = (ln p_1, ..., ln p_k),   n in Z^k,   kept iff |n_perp| <= r
// (n_perp = the part of n orthogonal to L: the internal-space coordinate; the window is a (k-1)-ball of radius r).
// Poisson summation puts its Bragg peaks at u = m . L = ln(p_1^m1 ... p_k^mk): the log of every k-smooth number,
// with intensity |W^(2 pi m_perp)|^2 set by the window. Everything is computed; nothing is fitted unless named.
const { structure } = M2;

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
const TAU = 2 * Math.PI;
const MAX_K = 8, MAX_X = 4000;

function logs(k) {
  return Number.isInteger(k) && k >= 1 && k <= MAX_K ? PRIMES.slice(0, k).map((p) => Math.log(p)) : null;
}

// volume of the unit ball in d dimensions: V_0 = 1, V_1 = 2, V_d = V_{d-2} 2 pi / d
function ballVolume(d) {
  if (!Number.isInteger(d) || d < 0 || d > 40) return null;
  if (d === 0) return 1;
  if (d === 1) return 2;
  return (ballVolume(d - 2) * TAU) / d;
}

// the window radius that gives `density` points per unit length:  density = V_{k-1}(r) |L| / (2 pi)
function windowRadius(k, density) {
  const L = logs(k);
  if (L === null || k < 2 || typeof density !== 'number' || !(density > 0) || !Number.isFinite(density)) return null;
  const norm = Math.sqrt(L.reduce((s, v) => s + v * v, 0));
  return Math.pow((density * TAU) / (norm * ballVolume(k - 1)), 1 / (k - 1));
}

// The point set. opts: { X: length, density, radius: window radius override (omit => set by density), sigma: Gaussian weight width (omit => sharp window, all weights 1) }.
// k = 1 is the periodic chain 2 pi n / ln 2.  Returns { xs, ws, r, k } sorted by x.
function cutPrime(k, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const X = o.X, density = o.density === undefined ? 0.8 : o.density;
  const L = logs(k);
  if (L === null || typeof X !== 'number' || !Number.isFinite(X) || X < 1 || X > MAX_X) return null;
  const sigma = o.sigma;
  if (sigma !== undefined && !(typeof sigma === 'number' && sigma > 0 && Number.isFinite(sigma))) return null;
  const norm2 = L.reduce((s, v) => s + v * v, 0), scale = TAU / norm2;
  if (k === 1) {
    const xs = [];
    for (let n = 0; scale * n * L[0] <= X; n++) xs.push(scale * n * L[0]);
    return { xs, ws: xs.map(() => 1), r: 0, k };
  }
  const rad = o.radius;
  if (rad !== undefined && !(typeof rad === 'number' && rad > 0 && Number.isFinite(rad))) return null;
  const r = rad === undefined ? windowRadius(k, density) : rad;
  if (r === null) return null;
  const pts = [];
  const n = new Array(k).fill(0);
  const n1max = Math.floor((X * L[0]) / TAU + r);
  const rec = (i, dot, sq) => {
    if (i === k) {
      const x = scale * dot;
      if (x < 0 || x > X) return;
      const perp2 = sq - (dot * dot) / norm2;
      if (perp2 <= r * r) pts.push({ x, w: sigma === undefined ? 1 : Math.exp(-perp2 / (2 * sigma * sigma)) });
      return;
    }
    const c = (n[0] * L[i]) / L[0], rad = r * (L[i] / L[0] + 1);
    for (let v = Math.ceil(c - rad); v <= Math.floor(c + rad); v++) { n[i] = v; rec(i + 1, dot + v * L[i], sq + v * v); }
  };
  for (let a = -Math.ceil(r); a <= n1max; a++) { n[0] = a; rec(1, a * L[0], a * a); }
  pts.sort((p, q) => p.x - q.x);
  return { xs: pts.map((p) => p.x), ws: pts.map((p) => p.w), r, k };
}

// weighted structure factor  |sum_j w_j exp(i u x_j)|^2 / sum_j w_j^2
function structureW(xs, ws, u) {
  if (!Array.isArray(xs) || !Array.isArray(ws) || xs.length < 1 || xs.length !== ws.length || typeof u !== 'number' || !Number.isFinite(u)) return null;
  let c = 0, s = 0, w2 = 0;
  for (let j = 0; j < xs.length; j++) { c += ws[j] * Math.cos(u * xs[j]); s += ws[j] * Math.sin(u * xs[j]); w2 += ws[j] * ws[j]; }
  return w2 > 0 ? (c * c + s * s) / w2 : null;
}

// the strongest S in [u0 - half, u0 + half]
function peakNear(xs, ws, u0, half, step) {
  if (typeof u0 !== 'number' || !Number.isFinite(u0) || !(half > 0) || !(step > 0) || (2 * half) / step > 100000) return null;
  let best = 0;
  for (let u = u0 - half; u <= u0 + half; u += step) { const s = structureW(xs, ws, u); if (s === null) return null; best = Math.max(best, s); }
  return best;
}

// median of S over a grid of u: the continuum background level
function background(xs, ws, u0, u1, step) {
  if (!(u1 > u0) || !(step > 0) || (u1 - u0) / step > 100000) return null;
  const v = [];
  for (let u = u0; u < u1; u += step) { const s = structureW(xs, ws, u); if (s === null) return null; v.push(s); }
  v.sort((a, b) => a - b);
  return v[v.length >> 1];
}

// is n a product of the first k primes?
function smooth(n, k) {
  if (!Number.isInteger(n) || n < 2 || !Number.isInteger(k) || k < 1 || k > PRIMES.length) return false;
  let m = n;
  for (const p of PRIMES.slice(0, k)) while (m % p === 0) m /= p;
  return m === 1;
}

// prime powers p^j <= bound (the explicit formula's support), as { n, p, j }
function primePowers(bound) {
  if (!Number.isInteger(bound) || bound < 2 || bound > 100000) return null;
  const out = [];
  for (const p of PRIMES) for (let n = p, j = 1; n <= bound; n *= p, j++) out.push({ n, p, j });
  return out.sort((a, b) => a.n - b.n);
}

// gaps of a point set normalised to mean 1
function unitGaps(xs) {
  if (!Array.isArray(xs) || xs.length < 3) return null;
  const g = [];
  for (let i = 1; i < xs.length; i++) g.push(xs[i] - xs[i - 1]);
  const m = g.reduce((a, b) => a + b, 0) / g.length;
  return g.map((v) => v / m);
}

// how many distinct gap lengths (to tolerance tol)
function distinctGaps(xs, tol) {
  const g = unitGaps(xs);
  if (g === null || !(tol > 0)) return null;
  const s = g.slice().sort((a, b) => a - b);
  let c = 1;
  for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > tol) c++;
  return c;
}
return { PRIMES, MAX_K, logs, ballVolume, windowRadius, cutPrime, structureW, peakNear, background, smooth, primePowers, unitGaps, distinctGaps, structure };
})();

// ── vendor/fifth-number/src/design.mjs
const M4 = (() => {
// THE DESIGNED WINDOW (round 3). Round 2's red: a rank-k module is a group, so its diffraction has a peak at the log of
// EVERY smooth number, while the explicit formula supports prime powers only. Weights fix that without moving a point:
// give point j the signed weight      w_j = sum_m a_m cos(u_m x_j),     u_m = ln n_m,
// i.e. modulate the strip by cosines at the target frequencies. The amplitude at every target u_m' is then LINEAR in a,
//     A(m') = sum_m a_m * (1/N) sum_j cos(u_m x_j) exp(i u_m' x_j),
// so we solve it: amplitude Lambda(n)/sqrt(n) at prime powers, ZERO at the other smooth numbers (ridge-regularised
// least squares, exact linear algebra on the actual point set). The weights are SIGNED: a signed-measure model set.
const { PRIMES, smooth } = M3;

// the smooth numbers 2..bound over the first k primes
function targets(k, bound) {
  if (!Number.isInteger(k) || k < 1 || k > PRIMES.length || !Number.isInteger(bound) || bound < 2 || bound > 1000) return null;
  const out = [];
  for (let n = 2; n <= bound; n++) {
    if (!smooth(n, k)) continue;
    let m = n, p0 = 0, j = 0;
    for (const p of PRIMES.slice(0, k)) if (m % p === 0) { p0 = p; while (m % p === 0) { m /= p; j++; } break; }
    out.push({ n, prime: m === 1 ? p0 : 0, j: m === 1 ? j : 0 });       // m === 1 after stripping the smallest prime: a prime power
  }
  return out;
}

// the explicit-formula amplitude Lambda(n)/sqrt(n): ln p / p^(j/2) at a prime power, 0 elsewhere
function amplitude(t) {
  if (t === null || typeof t !== 'object' || !(t.n > 0) || !Number.isFinite(t.prime)) return null;
  return t.prime === 0 ? 0 : Math.log(t.prime) / Math.sqrt(t.n);
}

// Gaussian elimination with partial pivoting; null if singular
function solve(A, b) {
  if (!Array.isArray(b)) return null;
  const n = b.length;
  if (!Array.isArray(A) || A.length !== n || n < 1 || n > 200 || A.some((r) => !Array.isArray(r) || r.length !== n)) return null;
  const M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (!(Math.abs(M[p][c]) > 1e-12)) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let q = c; q <= n; q++) M[r][q] -= f * M[c][q];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

// ridge least squares  min |M a - t|^2 + ridge |a|^2
function lstsq(M, t, ridge) {
  if (!Array.isArray(M) || M.length < 1 || !Array.isArray(t) || t.length !== M.length || !(ridge >= 0) || !Number.isFinite(ridge)) return null;
  const k = M[0].length;
  if (k < 1 || M.some((r) => !Array.isArray(r) || r.length !== k)) return null;
  const G = Array.from({ length: k }, (_, a) => Array.from({ length: k }, (__, b) => M.reduce((s, r) => s + r[a] * r[b], 0) + (a === b ? ridge : 0)));
  const y = Array.from({ length: k }, (_, a) => M.reduce((s, r, i) => s + r[a] * t[i], 0));
  return solve(G, y);
}

// Design the weights for the point set xs so that the diffraction amplitude at ln n equals amp(n) on the targets.
// Returns { ws, coeffs, targets, residual } (ws signed, scaled to max |w| = 1) or null.
function designWeights(xs, k, bound, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const ridge = o.ridge === undefined ? 1e-6 : o.ridge;
  if (!Array.isArray(xs) || xs.length < 8 || xs.some((v) => typeof v !== 'number')) return null;      // NaN / Infinity points make the system singular: solve() refuses
  const T = targets(k, bound);
  if (T === null) return null;                                  // targets() always holds at least the number 2
  const N = xs.length, u = T.map((t) => Math.log(t.n));
  const rows = [], rhs = [];
  for (let a = 0; a < T.length; a++) {
    const re = [], im = [];
    for (let b = 0; b < T.length; b++) {
      let c = 0, s = 0;
      for (let j = 0; j < N; j++) { const w = Math.cos(u[b] * xs[j]); c += w * Math.cos(u[a] * xs[j]); s += w * Math.sin(u[a] * xs[j]); }
      re.push((2 * c) / N); im.push((2 * s) / N);
    }
    rows.push(re); rhs.push(amplitude(T[a]));
    rows.push(im); rhs.push(0);
  }
  const a = lstsq(rows, rhs, ridge);
  if (a === null) return null;
  const raw = xs.map((x) => a.reduce((s, c, m) => s + c * Math.cos(u[m] * x), 0));
  const top = Math.max(...raw.map(Math.abs));
  if (!(top > 0)) return null;
  const ws = raw.map((v) => v / top);
  const resid = Math.sqrt(rows.reduce((s, r, i) => s + (r.reduce((q, v, m) => q + v * a[m], 0) - rhs[i]) ** 2, 0));
  return { ws, coeffs: a, targets: T, residual: resid };
}
return { targets, amplitude, solve, lstsq, designWeights };
})();

// ── vendor/fifth-number/src/zeta.mjs
const M5 = (() => {
// THE ZETA ZEROS, computed locally (no tables, no downloads): the Riemann-Siegel formula for the real function
//   Z(t) = 2 sum_{n<=N} cos(theta(t) - t ln n)/sqrt(n) + R(t),   N = floor(sqrt(t/2pi)),
//   R(t) ~ (-1)^(N-1) (t/2pi)^(-1/4) [ Psi(p) + C1(p) (t/2pi)^(-1/2) ],  Psi(p) = cos(2pi(p^2 - p - 1/16)) / cos(2 pi p),
//   C1 = -Psi'''(p) / (96 pi^2) (third derivative by central difference),  p = sqrt(t/2pi) - N.
// Sign changes of Z are zeros of zeta on the critical line. Validated against the cited first zeros in the tests.

const TAU = 2 * Math.PI;
const MAX_T = 8000, MIN_STEP = 1e-4;   // work bound: at most (MAX_T / MIN_STEP) evaluations

function theta(t) {
  if (typeof t !== 'number' || !(t > 1)) return null;
  return (t / 2) * Math.log(t / TAU) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t * t * t);
}

const Psi = (p) => Math.cos(TAU * (p * p - p - 1 / 16)) / Math.cos(TAU * p);

function Z(t) {
  if (typeof t !== 'number' || !(t >= 10) || t > 1e6) return null;
  const a = Math.sqrt(t / TAU), N = Math.floor(a), p = a - N, th = theta(t);
  let s = 0;
  for (let n = 1; n <= N; n++) s += Math.cos(th - t * Math.log(n)) / Math.sqrt(n);
  const h = 0.01, d3 = (Psi(p + 2 * h) - 2 * Psi(p + h) + 2 * Psi(p - h) - Psi(p - 2 * h)) / (2 * h * h * h);
  const corr = Psi(p) - (d3 / (96 * Math.PI * Math.PI)) * Math.pow(t / TAU, -0.5);
  return 2 * s + (N % 2 === 0 ? -1 : 1) * Math.pow(t / TAU, -0.25) * corr;
}

// all zeros in (t0, t1] by sign change on a fine grid, refined by bisection
function zeros(t0, t1, step) {
  if (typeof t0 !== 'number' || typeof t1 !== 'number' || !(t0 >= 10) || !(t1 > t0) || t1 > MAX_T || !(step >= MIN_STEP)) return null;
  const out = [];
  let a = t0, za = Z(a);
  for (let b = t0 + step; b <= t1 + step / 2; b += step) {
    const zb = Z(b);
    if (za * zb < 0) {
      let lo = a, hi = b, zl = za;
      for (let i = 0; i < 50; i++) {
        const mid = (lo + hi) / 2, zm = Z(mid);
        if (zl * zm <= 0) hi = mid; else { lo = mid; zl = zm; }
      }
      out.push((lo + hi) / 2);
    }
    a = b; za = zb;
  }
  return out;
}

// smooth zero-counting function  N~(t) = theta(t)/pi + 1 : the unfolding map (mean spacing becomes 1)
function smoothCount(t) { const th = theta(t); return th === null ? null : th / Math.PI + 1; }

function unfoldedSpacings(gs) {
  if (!Array.isArray(gs) || gs.length < 3 || gs.some((g) => typeof g !== 'number' || !(g > 1))) return null;
  const u = gs.map(smoothCount);
  const out = [];
  for (let i = 1; i < u.length; i++) out.push(u[i] - u[i - 1]);
  return out;
}

// ── distributions ─────────────────────────────────────────────────────────────────────────────────────
function erf(x) {
  if (typeof x !== 'number' || Number.isNaN(x)) return null;
  const sgn = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return sgn * y;
}

// Wigner surmise for GUE: p(s) = (32/pi^2) s^2 exp(-4 s^2/pi);  CDF below
function gueCdf(s) {
  if (typeof s !== 'number' || Number.isNaN(s)) return null;
  return s <= 0 ? 0 : erf((2 * s) / Math.sqrt(Math.PI)) - ((4 * s) / Math.PI) * Math.exp((-4 * s * s) / Math.PI);
}
function poissonCdf(s) { return typeof s !== 'number' || Number.isNaN(s) ? null : s <= 0 ? 0 : 1 - Math.exp(-s); }

// Kolmogorov-Smirnov distance between a sample and a model CDF
function ks(sample, cdf) {
  if (!Array.isArray(sample) || sample.length < 1 || typeof cdf !== 'function' || sample.some((v) => typeof v !== 'number' || Number.isNaN(v))) return null;
  const s = sample.slice().sort((a, b) => a - b), N = s.length;
  let d = 0;
  for (let i = 0; i < N; i++) { const F = cdf(s[i]); d = Math.max(d, Math.abs(F - i / N), Math.abs(F - (i + 1) / N)); }
  return d;
}

function mean(v) { return Array.isArray(v) && v.length > 0 ? v.reduce((a, b) => a + b, 0) / v.length : null; }
function variance(v) { const m = mean(v); return m === null ? null : v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length; }
function fractionBelow(v, c) { return Array.isArray(v) && v.length > 0 ? v.filter((x) => x < c).length / v.length : null; }

// spectrum of the zero set: S(u) = |sum_n exp(i gamma_n u)|^2 / N   (Dyson: a quasicrystal <=> pure-point; the explicit
// formula puts the Bragg peaks at u = ln(p^k) with weight ln p / p^(k/2))
function zeroSpectrum(gs, u) {
  if (!Array.isArray(gs) || gs.length < 1 || typeof u !== 'number' || !Number.isFinite(u)) return null;
  let c = 0, s = 0;
  for (const g of gs) { c += Math.cos(g * u); s += Math.sin(g * u); }
  return (c * c + s * s) / gs.length;
}
return { MAX_T, theta, Z, zeros, smoothCount, unfoldedSpacings, erf, gueCdf, poissonCdf, ks, mean, variance, fractionBelow, zeroSpectrum };
})();

// ── vendor/fifth-number/src/rng.mjs
const M6 = (() => {
// Deterministic PRNG (mulberry32). No clock, no Math.random: same seed => same stream, every run.
function rng(seed) {
  let a = Number.isFinite(seed) ? seed >>> 0 : 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
return { rng };
})();

// ── vendor/fifth-number/src/repel.mjs
const M7 = (() => {
// THE LEVEL-REPULSION LAYER (round 2). Cut-and-project sets have a finite set of gap lengths and no repulsion tail;
// the zeta zeros have GUE repulsion. This layer is a deterministic nearest-neighbour log-gas relaxation of a point set:
//     u_i <- u_i + eta * F_i ;  u_i <- u_i - kappa * (u_i - u0_i),     F_i = sum_{|j-i|<=reach} (u_i - u_j) / ((u_i-u_j)^2 + eps^2)
// in units of the mean spacing. kappa is the spring back to the original (peak-preserving) positions: kappa = 1
// returns the input, kappa = 0 is free repulsion. The measured trade-off between GUE-ness and Bragg-peak
// retention as kappa and the noise move. noise > 0 adds a seeded Gaussian kick (in mean-spacing units) to every point
// each step: a stochastic, Dyson-Brownian-motion-style layer. noise = 0 is the round-2 deterministic flow, bit for bit.
// retention as kappa moves is the round-2 answer to "can both coexist".
const { ks, gueCdf, variance, fractionBelow } = M5;
const { rng } = M6;

const MAX_N = 100000, MAX_STEPS = 2000;

// a standard normal from two uniforms (Box-Muller); 1 - u keeps the log argument positive
function normal(next) {
  if (typeof next !== 'function') return null;
  return Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()); }

function relax(xs, o) {
  const p = o && typeof o === 'object' ? o : {};
  const steps = p.steps === undefined ? 40 : p.steps, eta = p.eta === undefined ? 0.05 : p.eta;
  const noise = p.noise === undefined ? 0 : p.noise, seed = p.seed === undefined ? 1 : p.seed;
  const kappa = p.kappa === undefined ? 0.1 : p.kappa, reach = p.reach === undefined ? 4 : p.reach, eps = p.eps === undefined ? 0.15 : p.eps;
  if (!Array.isArray(xs) || xs.length < 3 || xs.length > MAX_N || xs.some((v) => typeof v !== 'number' || !Number.isFinite(v))) return null;
  if (!Number.isInteger(steps) || steps < 0 || steps > MAX_STEPS || !Number.isInteger(reach) || reach < 1 || reach > 2000) return null;
  if (![eta, kappa, eps, noise, seed].every((v) => typeof v === 'number' && Number.isFinite(v)) || eta < 0 || kappa < 0 || kappa > 1 || !(eps > 0) || noise < 0 || noise > 1) return null;
  for (let i = 1; i < xs.length; i++) if (!(xs[i] > xs[i - 1])) return null;
  const n = xs.length, mean = (xs[n - 1] - xs[0]) / (n - 1);
  const u0 = xs.map((v) => v / mean), u = u0.slice(), next = rng(seed);
  for (let s = 0; s < steps; s++) {
    const F = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let d = 1; d <= reach && i + d < n; d++) {
      const r = u[i + d] - u[i], f = r / (r * r + eps * eps);
      F[i] -= f; F[i + d] += f;
    }
    for (let i = 0; i < n; i++) { u[i] += Math.max(-0.2, Math.min(0.2, eta * F[i])) + noise * normal(next); u[i] -= kappa * (u[i] - u0[i]); }
  }
  for (let i = 1; i < n; i++) if (!(u[i] > u[i - 1])) u[i] = u[i - 1] + 1e-9;      // the flow never reorders points; guard against float ties
  return u.map((v) => v * mean);
}

// gap-statistics profile of a point set (gaps normalised to mean 1): how GUE-like is it?
function profile(xs) {
  if (!Array.isArray(xs) || xs.length < 8) return null;
  const g = [];
  for (let i = 1; i < xs.length; i++) g.push(xs[i] - xs[i - 1]);
  const m = g.reduce((a, b) => a + b, 0) / g.length;
  const s = g.map((v) => v / m);
  return { n: s.length, variance: variance(s), below025: fractionBelow(s, 0.25), ksGUE: ks(s, gueCdf) };
}
return { MAX_N, normal, relax, profile };
})();

// ── vendor/fifth-number/src/sampling.mjs
const M8 = (() => {
// Reference point sets for the discrepancy comparison: Halton (radical inverse) and Kronecker ({n alpha}).
// The claim "a log-prime Kronecker/cut-and-project set samples better than the standard low-discrepancy
// sequences" is only worth making against THESE, not against an RNG.

const MAX_N = 200000;

// the radical inverse of n in an integer base b >= 2 (van der Corput)
function radicalInverse(n, b) {
  if (!Number.isInteger(n) || n < 0 || !Number.isInteger(b) || b < 2) return null;
  let f = 1 / b, r = 0, m = n;
  while (m > 0) { r += f * (m % b); m = Math.floor(m / b); f /= b; }
  return r;
}

// N points of the Halton sequence in the given bases (n = 1..N)
function halton(N, bases) {
  if (!Number.isInteger(N) || N < 1 || N > MAX_N || !Array.isArray(bases) || bases.length < 1 || bases.length > 8) return null;
  const out = [];
  for (let n = 1; n <= N; n++) {
    const p = bases.map((b) => radicalInverse(n, b));
    if (p.some((v) => v === null)) return null;
    out.push(p);
  }
  return out;
}

// N points {n alpha_1}, ..., {n alpha_d} (n = 1..N)
function kronecker(N, alphas) {
  if (!Number.isInteger(N) || N < 1 || N > MAX_N || !Array.isArray(alphas) || alphas.length < 1 || alphas.length > 8) return null;
  if (!alphas.every((a) => typeof a === 'number' && Number.isFinite(a))) return null;
  const out = [];
  for (let n = 1; n <= N; n++) out.push(alphas.map((a) => { const v = n * a; return v - Math.floor(v); }));
  return out;
}
return { MAX_N, radicalInverse, halton, kronecker };
})();

// ── vendor/fifth-number/src/look2.mjs
const M9 = (() => {
// ROUND 2 — the rank-k log-prime cut-and-project, the repulsion layer and the sampler claim, MEASURED.
// Every rule that turns a number into HOLDS / PARTIAL / RED is in RULES2 and applied by verdicts2().
const P = M3;
const R = M7;
const S = M8;
const { disc2, PHI } = M2;

const PLASTIC = 1.324717957244746;        // the real root of x^3 = x + 1: the 2-D analogue of phi (Roberts' R2 sequence)
const { rng } = M6;

const RULES2 = {
  detect: 20,            // a peak is detected at >= this many times the continuum background
  selective: 0.95,       // prime powers must out-peak the other smooth numbers in >= this fraction of pairs
  weightCorr: 0.9,       // log-log correlation with the explicit-formula weights ln^2 p / p^j
  gueMatch: 0.1,         // KS to the GUE surmise at or below this
  retention: 0.5,        // fraction of the Bragg peak height kept
  partialKS: 0.6,        // repulsion counts as PARTIAL when KS falls to this fraction of the unrelaxed KS ...
  partialDetect: 10,     // ... and the prime peaks are still this many times the background
};

function params2(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  return {
    X: Number.isFinite(o.X) ? o.X : 1500,
    ks: Array.isArray(o.ks) ? o.ks : [1, 2, 3, 4, 6, 8],
    sigmas: Array.isArray(o.sigmas) ? o.sigmas : [undefined, 0.3, 0.45, 0.6, 0.8, 1.2],
    kappas: Array.isArray(o.kappas) ? o.kappas : [1, 0.5, 0.2, 0.1, 0.05, 0.02],
    kRepel: Number.isInteger(o.kRepel) ? o.kRepel : 6,
    bound: Number.isInteger(o.bound) ? o.bound : 30,
    sampleN: Number.isInteger(o.sampleN) ? o.sampleN : 1000,
  };
}

function pearson(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length < 2) return null;
  const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : null;
}

// fraction of (A, B) pairs with A > B  (the area under the ROC curve: 1 = perfectly separated)
function auc(A, B) {
  if (!Array.isArray(A) || !Array.isArray(B) || A.length < 1 || B.length < 1) return null;
  let wins = 0;
  for (const a of A) for (const b of B) if (a > b) wins++;
  return wins / (A.length * B.length);
}

const HALF = 0.01, STEP = 0.001;

// spectrum of one point set at the k-smooth numbers <= bound
function spectrum(c, k, bound) {
  if (c === null || typeof c !== 'object' || !Array.isArray(c.xs) || !Array.isArray(c.ws) || c.xs.length < 1) return null;
  const pps = P.primePowers(bound);
  if (pps === null || !Number.isInteger(k) || k < 1) return null;
  const flat = c.ws.every((w) => w === 1);
  const peak = (n) => P.peakNear(c.xs, c.ws, Math.log(n), HALF, STEP);
  const bg = P.background(c.xs, c.ws, 0.3, 3, 0.0137);
  const pp = pps.filter((t) => P.smooth(t.n, k));
  const ppPeaks = pp.map((t) => peak(t.n));
  const ppNs = new Set(pp.map((t) => t.n));
  const comp = [];
  for (let n = 4; n <= bound; n++) if (P.smooth(n, k) && !ppNs.has(n)) comp.push(n);
  const compPeaks = comp.map(peak);
  const first = P.PRIMES.slice(0, k).filter((p) => p <= bound).map((p) => peak(p));
  const target = pp.map((t) => Math.log(t.p) ** 2 / t.n);
  return {
    N: c.xs.length, r: c.r, flat, background: bg, primePowerCount: pp.length, compositeCount: comp.length,
    primesDetected: first.filter((v) => v / bg >= RULES2.detect).length, primesPossible: first.length,
    minPrimeOverBg: first.length ? Math.min(...first) / bg : 0,
    auc: auc(ppPeaks, compPeaks),                                                  // null when either list is empty
    aucPrimes: auc(first, compPeaks),                                              // the primes themselves (j = 1) against the other smooth numbers
    weightCorr: ppPeaks.length >= 3 ? pearson(ppPeaks.map((v) => Math.log(v)), target.map((v) => Math.log(v))) : null,
    maxCompositeOverBg: comp.length ? Math.max(...compPeaks) / bg : 0,
    distinctGaps: P.distinctGaps(c.xs, 1e-6),
  };
}

function medianOf(v) { const s = v.slice().sort((a, b) => a - b); return s[s.length >> 1]; }

// X (the length of the point sets) must be given: the full-size measurement takes seconds and is never started by accident.
function look2(opts) {
  if (opts === null || typeof opts !== 'object' || !Number.isFinite(opts.X)) return null;
  const p = params2(opts);
  const dialRows = p.ks.map((k) => spectrum(P.cutPrime(k, { X: p.X }), k, p.bound));
  const kMax = p.ks[p.ks.length - 1];
  const winRows = p.sigmas.map((sigma) => spectrum(P.cutPrime(kMax, { X: p.X, sigma }), kMax, p.bound));
  if (dialRows.length < 1 || dialRows.some((x) => x === null) || winRows.some((x) => x === null)) return null;
  const dial = dialRows.map((row, i) => ({ k: p.ks[i], ...row }));
  const windows = winRows.map((row, i) => ({ sigma: p.sigmas[i] === undefined ? 'sharp' : p.sigmas[i], ...row }));

  // the repulsion trade-off on the sharp-window set at kRepel
  const base = P.cutPrime(p.kRepel, { X: p.X });
  if (base === null || base.xs.length < 8) return null;
  const ones = base.xs.map(() => 1);
  const primesN = P.PRIMES.slice(0, p.kRepel).filter((q) => q <= p.bound);
  const peakSet = (xs) => primesN.map((q) => P.peakNear(xs, ones.slice(0, xs.length), Math.log(q), HALF, STEP) / xs.length);
  const bgOf = (xs) => P.background(xs, ones.slice(0, xs.length), 0.3, 3, 0.0137) / xs.length;
  const p0 = peakSet(base.xs), prof0 = R.profile(base.xs);
  const repulsion = p.kappas.map((kappa) => {
    const y = R.relax(base.xs, { kappa });
    if (y === null) return null;
    const pr = R.profile(y), pk = peakSet(y), bg = bgOf(y);
    return { kappa, ksGUE: pr.ksGUE, variance: pr.variance, below025: pr.below025, peakRetention: medianOf(pk.map((v, i) => v / p0[i])), minPeakOverBg: Math.min(...pk) / bg };
  });

  // the sampler claim, against the standard low-discrepancy sets (2-D, anchored-box discrepancy)
  const N = p.sampleN, rs = [1, 2, 3, 4, 5].map((s) => { const r = rng(s + 100); return disc2(Array.from({ length: N }, () => [r(), r()]), 24); });
  const sampling = {
    N, rng: rs.reduce((a, b) => a + b, 0) / rs.length,
    halton23: disc2(S.halton(N, [2, 3]), 24),
    logprime: disc2(S.kronecker(N, [Math.log(2), Math.log(3)]), 24),
    r2plastic: disc2(S.kronecker(N, [1 / PLASTIC, 1 / (PLASTIC * PLASTIC)]), 24),
    goldenPair: disc2(S.kronecker(N, [1 / PHI, 1 / (PHI * PHI)]), 24),     // degenerate: 1/phi + 1/phi^2 = 1, so the points lie on one line mod 1
  };
  if (repulsion.length < 1 || repulsion.some((x) => x === null)) return null;
  const m = { kPrimes: primesN, dial, windows, repulsion, unrelaxed: { ...prof0, minPeakOverBg: Math.min(...p0) / bgOf(base.xs) }, sampling };
  return { params: p, ...m, verdicts: verdicts2(m) };
}

function verdicts2(m) {
  if (!m || !Array.isArray(m.dial) || m.dial.length < 1 || !Array.isArray(m.windows) || m.windows.length < 1 || !Array.isArray(m.repulsion) || m.repulsion.length < 1 || !m.unrelaxed || !m.sampling) return null;
  const top = m.dial[m.dial.length - 1];
  const bestAuc = Math.max(...m.windows.map((w) => (w.auc === null ? 0 : w.auc)));
  const bestAucPrimes = Math.max(...m.windows.map((w) => (typeof w.aucPrimes === 'number' ? w.aucPrimes : 0)));
  const bestCorr = Math.max(...m.windows.map((w) => (w.weightCorr === null ? -1 : w.weightCorr)));
  const dialMonotone = m.dial.every((d, i) => i === 0 || d.primesDetected >= m.dial[i - 1].primesDetected);
  const pointAtLogPrimes = top.primesDetected === top.primesPossible && top.primesPossible >= 3 ? 'HOLDS' : 'RED';
  const primeSelective = bestAuc >= RULES2.selective ? 'HOLDS' : bestAucPrimes >= RULES2.selective ? 'PARTIAL' : 'RED';
  const explicitWeights = bestCorr >= RULES2.weightCorr ? 'HOLDS' : 'PARTIAL';
  const full = m.repulsion.some((r) => r.ksGUE <= RULES2.gueMatch && r.peakRetention >= RULES2.retention);
  const part = m.repulsion.some((r) => r.ksGUE <= RULES2.partialKS * m.unrelaxed.ksGUE && r.minPeakOverBg >= RULES2.partialDetect);
  const repulsion = full ? 'HOLDS' : part ? 'PARTIAL' : 'RED';
  const samplerBeatsHalton = m.sampling.logprime < m.sampling.halton23;
  const samplerBeatsRng = m.sampling.logprime < m.sampling.rng;
  const sampler = samplerBeatsHalton ? 'HOLDS' : samplerBeatsRng ? 'PARTIAL' : 'RED';
  const all = [pointAtLogPrimes, primeSelective, repulsion];
  const overall = all.every((v) => v === 'HOLDS') ? 'HOLDS' : all.every((v) => v === 'RED') ? 'RED' : 'PARTIAL';
  return { dialMonotone, pointAtLogPrimes, primeSelective, explicitWeights, repulsion, sampler, samplerBeatsHalton, samplerBeatsRng, overall };
}
return { PLASTIC, RULES2, params2, pearson, auc, spectrum, look2, verdicts2 };
})();

// ── vendor/fifth-number/src/look3.mjs
const M10 = (() => {
// ROUND 3 — views. (1) a designed signed window that suppresses the composite peaks, tested IN and OUT of the designed
// range; (2) the stochastic repulsion layer as a Pareto front of (gap law vs peak height). Round-2's recorded numbers are the
// bar this round has to beat (R2): selectivity 0.802, best KS-GUE 0.161 (at 20% peak retention).
const P = M3;
const R = M7;
const D = M4;
const { spectrum, auc, RULES2 } = M9;

const R2 = { selectivity: 0.802, ksBest: 0.161, retentionAtBest: 0.202 };
const RULES3 = { generalises: 0.95, negativeCeiling: 0.5 };

function params3(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  return {
    X: Number.isFinite(o.X) ? o.X : 1500,
    k: Number.isInteger(o.k) ? o.k : 8,
    bound: Number.isInteger(o.bound) ? o.bound : 30,
    ridge: Number.isFinite(o.ridge) ? o.ridge : 1e-6,
    kRepel: Number.isInteger(o.kRepel) ? o.kRepel : 6,
    kappas: Array.isArray(o.kappas) ? o.kappas : [0.5, 0.2, 0.1, 0.05],
    noises: Array.isArray(o.noises) ? o.noises : [0, 0.03, 0.06, 0.1, 0.15, 0.2],
    seeds: Array.isArray(o.seeds) ? o.seeds : [1, 2, 3],
  };
}

const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const medianOf = (v) => { const s = v.slice().sort((a, b) => a - b); return s[s.length >> 1]; };

// peaks of a (xs, ws) set at the smooth numbers in (lo, hi]: prime powers vs the rest, relative to the background
const anyNull = (list) => list.some((x) => x === null);

const lowestKS = (list) => list.reduce((a, b) => (b.ksGUE < a.ksGUE ? b : a));

// the strict winner (GUE-shaped AND >= 50% of the peak height), else the lowest KS overall; plus the POST-HOC detectable winner
function pickBest(front) {
  if (!Array.isArray(front) || front.length < 1) return null;
  const ok = front.filter((f) => f.ksGUE <= RULES2.gueMatch && f.peakRetention >= RULES2.retention);
  const det = front.filter((f) => f.ksGUE <= RULES2.gueMatch && f.minPeakOverBg >= RULES2.detect);
  return { best: lowestKS(ok.length ? ok : front), bestDetectable: det.length ? lowestKS(det) : null, full: ok.length > 0 };
}

function band(c, k, lo, hi) {
  if (!c) return null;                                              // a malformed xs / ws makes the background null below
  const T = D.targets(k, hi);
  if (T === null) return null;
  const half = Math.min(0.01, 0.35 / (2 * hi)), bg = P.background(c.xs, c.ws, 0.3, 3, 0.0137);
  const sel = T.filter((t) => t.n > lo);
  if (sel.length < 2 || !(bg > 0)) return null;                       // null > 0 is false: a missing background is refused here too
  const peak = (n) => P.peakNear(c.xs, c.ws, Math.log(n), half, half / 10);
  const pp = sel.filter((t) => t.prime !== 0).map((t) => peak(t.n)), co = sel.filter((t) => t.prime === 0).map((t) => peak(t.n));
  return { prime: pp.length, composite: co.length, auc: auc(pp, co), maxCompositeOverBg: co.length ? Math.max(...co) / bg : 0, minPrimePowerOverBg: pp.length ? Math.min(...pp) / bg : 0 };
}

function look3(opts) {
  if (opts === null || typeof opts !== 'object' || !Number.isFinite(opts.X)) return null;
  const p = params3(opts);
  const base = P.cutPrime(p.k, { X: p.X });
  if (base === null) return null;
  const des = D.designWeights(base.xs, p.k, p.bound, { ridge: p.ridge });
  if (des === null) return null;
  const designed = { xs: base.xs, ws: des.ws, r: base.r };
  const sBase = spectrum(base, p.k, p.bound), sDes = spectrum(designed, p.k, p.bound);
  const inBand = band(designed, p.k, 1, p.bound), outBand = band(designed, p.k, p.bound, 2 * p.bound);
  if (anyNull([sBase, sDes, inBand, outBand])) return null;
  const design = {
    bound: p.bound, targets: des.targets.length, residual: des.residual, negativeFraction: des.ws.filter((w) => w < 0).length / des.ws.length,
    base: sBase, designed: sDes, inSample: inBand, outOfSample: outBand,
  };

  const rep = P.cutPrime(p.kRepel, { X: p.X });
  if (rep === null || rep.xs.length < 8) return null;
  const primesN = P.PRIMES.slice(0, p.kRepel).filter((q) => q <= p.bound), ones = rep.xs.map(() => 1);
  const peakSet = (xs) => primesN.map((q) => P.peakNear(xs, ones.slice(0, xs.length), Math.log(q), 0.01, 0.001) / xs.length);
  const bgOf = (xs) => P.background(xs, ones.slice(0, xs.length), 0.3, 3, 0.0137) / xs.length;
  const p0 = peakSet(rep.xs), prof0 = R.profile(rep.xs);
  const front = [];
  for (const kappa of p.kappas) for (const noise of p.noises) {
    const runs = p.seeds.map((seed) => {
      const y = R.relax(rep.xs, { kappa, noise, seed });
      if (y === null) return null;
      const pr = R.profile(y), pk = peakSet(y), bg = bgOf(y);
      return { ks: pr.ksGUE, variance: pr.variance, below025: pr.below025, retention: medianOf(pk.map((v, i) => v / p0[i])), minPeakOverBg: Math.min(...pk) / bg };
    });
    if (runs.length < 1 || anyNull(runs)) return null;
    front.push({ kappa, noise, ksGUE: mean(runs.map((r) => r.ks)), variance: mean(runs.map((r) => r.variance)), below025: mean(runs.map((r) => r.below025)), peakRetention: mean(runs.map((r) => r.retention)), minPeakOverBg: mean(runs.map((r) => r.minPeakOverBg)) });
  }
  const picked = pickBest(front);
  if (picked === null) return null;
  const { best, bestDetectable } = picked;
  const m = { kPrimes: primesN, design, front, best, bestDetectable, unrelaxed: { ...prof0, minPeakOverBg: Math.min(...p0) / bgOf(rep.xs) } };
  return { params: p, ...m, verdicts: verdicts3(m) };
}

function verdicts3(m) {
  if (!m || !m.design || !m.design.designed || !m.design.inSample || !m.design.outOfSample || !Array.isArray(m.front) || m.front.length < 1 || !m.best) return null;
  const d = m.design;
  const inSample = d.designed.auc >= RULES2.selective && d.inSample.maxCompositeOverBg <= RULES2.detect ? 'HOLDS' : 'RED';
  const generalises = d.outOfSample.auc !== null && d.outOfSample.auc >= RULES3.generalises ? 'HOLDS' : 'RED';
  const improvedSelectivity = d.designed.auc > R2.selectivity;
  const signed = d.negativeFraction > 0;
  const full = m.front.some((f) => f.ksGUE <= RULES2.gueMatch && f.peakRetention >= RULES2.retention);
  const improved = m.best.ksGUE < R2.ksBest;
  const gueDetectable = m.bestDetectable !== undefined && m.bestDetectable !== null;
  const repulsion = full ? 'HOLDS' : improved || gueDetectable ? 'PARTIAL' : 'RED';
  const all = [inSample, generalises, repulsion];
  const overall = all.every((v) => v === 'HOLDS') ? 'HOLDS' : all.every((v) => v === 'RED') ? 'RED' : 'PARTIAL';
  return { inSample, generalises, improvedSelectivity, signedMeasure: signed, repulsion, improvedRepulsion: improved, gueDetectable, overall };
}
return { R2, RULES3, params3, anyNull, pickBest, band, look3, verdicts3 };
})();

// ── vendor/fifth-number/src/train.mjs
const M11 = (() => {
// ROUND 4 — TRAINING. Round 3's red: a window fitted to a list of targets interpolates but does not extrapolate.
// The geometric fix: composites are OFF the axes of the exponent lattice (m has two or more non-zero entries), prime powers are ON them
// (m = j e_i). With a smooth Gaussian window the leakage from an axis peak to an off-axis peak is the window's Fourier transform at
// the internal-space distance between them, which is bounded below by the geometry — not by how many targets were fitted.
// So the weights are   w_j = G(n_perp_j) * sum_{prime powers p^e, any e} amp(p^e) cos(ln(p^e) x_j)      (axis modulation only; no composite is
// ever listed) and the one thing TRAINED is the window width sigma, selected on a validation band and reported on a test band.
const P = M3;
const D = M4;
const { band } = M10;

// axis-modulated weights for a Gaussian-windowed set c (from cutPrime with sigma): every prime power of the k generators up to bound B
function axisWeights(c, k, B) {
  if (!c || !Array.isArray(c.xs) || !Array.isArray(c.ws) || c.xs.length !== c.ws.length || c.xs.length < 8) return null;
  const T = D.targets(k, B);
  if (T === null) return null;
  const axes = T.filter((t) => t.prime !== 0).map((t) => ({ u: Math.log(t.n), a: D.amplitude(t) }));
  const ws = c.xs.map((x, j) => c.ws[j] * axes.reduce((s, t) => s + t.a * Math.cos(t.u * x), 0));
  return { xs: c.xs, ws, r: c.r, axes: axes.length };
}

// train: for each candidate sigma build the set (radius 3 sigma), modulate, and measure the three bands
function evaluateSigma(k, sigma, X, bands, B) {
  if (!Array.isArray(bands) || bands.length < 1) return null;                  // a bad sigma is refused by cutPrime below
  const c = P.cutPrime(k, { X, sigma, radius: 3 * sigma });
  if (c === null) return null;
  const m = axisWeights(c, k, B);
  if (m === null) return null;
  const out = bands.map(([lo, hi]) => band(m, k, lo, hi));
  if (out.some((b) => b === null)) return null;
  return { sigma, N: c.xs.length, r: c.r, set: m, bands: out };
}

// the selection rule, fixed in advance: highest AUC on the validation band, ties broken by the smaller composite leakage there
function selectSigma(rows, valIndex) {
  if (!Array.isArray(rows) || rows.length < 1) return null;                     // a bad valIndex finds no band, which is refused below
  if (rows.some((r) => !r || !Array.isArray(r.bands) || !r.bands[valIndex])) return null;
  let best = rows[0];
  for (const r of rows.slice(1)) {
    const a = r.bands[valIndex], b = best.bands[valIndex];
    if (a.auc > b.auc || (a.auc === b.auc && a.maxCompositeOverBg < b.maxCompositeOverBg)) best = r;
  }
  return best;
}
return { axisWeights, evaluateSigma, selectSigma };
})();

// ── src/calm.mjs
const M12 = (() => {
// calm.mjs — no function of the instrument throws. Given something it cannot work with, it answers null.
//   calm(f)         → f, answering null wherever f would throw
//   whole(n, most)  → n itself when it is a whole number from 0 to most; anything else is thrown, for calm to catch
//   size(list)      → its length, when it is a list of at most MOST things; anything else is thrown the same way
const MOST = 1 << 22;
const calm = (f) => (...given) => { try { return f(...given); } catch { return null; } };
function whole(n, most) {
  if (Number.isInteger(n) && n >= 0 && n <= most) return n;
  throw new RangeError('not a whole number in range');
}
const size = (list) => whole(list.length, MOST);
return { MOST, calm, whole, size };
})();

// ── src/round.mjs
const M13 = (() => {
// round.mjs — six significant digits: what every number in a receipt is written to. The trial is decided on the rounded
// numbers, so whoever holds the receipt can decide it again and get the same answer to the last copy.
const { calm } = M12;

const DIGITS = 6;
const sig = calm((x) => Number(Number(x).toPrecision(DIGITS)));
return { DIGITS, sig };
})();

// ── src/clock.mjs
const M14 = (() => {
// clock.mjs — the series' own units. Years, quarters and months are counted as they are named, so twelve months is twelve,
// whatever their lengths; everything shorter is measured on the true clock, so a weekend is two days wide.
//   clock(ms) → { unit, step, x }: the axis the periods are read on, and the usual spacing on it. Rows are counted instead
//               when there are no dates, or when the gaps between them would swamp the clock
const { calm } = M12;

const HOUR = 3600000, DAY = 24 * HOUR;
const date = (ms) => new Date(ms);
const LADDER = [                                                               // the longest spacing first: [at least, unit, position]
  [360 * DAY, 'year', (ms) => date(ms).getUTCFullYear()],
  [85 * DAY, 'quarter', (ms) => date(ms).getUTCFullYear() * 4 + Math.floor(date(ms).getUTCMonth() / 3)],
  [27 * DAY, 'month', (ms) => date(ms).getUTCFullYear() * 12 + date(ms).getUTCMonth()],
  [6 * DAY, 'week', (ms) => ms / (7 * DAY)],
  [DAY / 2, 'day', (ms) => ms / DAY],
  [HOUR / 4, 'hour', (ms) => ms / HOUR],
  [HOUR / 240, 'minute', (ms) => ms / 60000],
  [0, 'second', (ms) => ms / 1000],
];
const WIDEST = 16;                                                             // a trading day's bars, nights and weekends out, need about 5
const middle = (list) => { const s = Float64Array.from(list).sort(); return s[s.length >> 1]; };
const gaps = (list) => list.slice(1).map((x, i) => x - list[i]);

const clock = calm((ms) => {
  const rows = { unit: 'row', step: 1, x: ms.map((_, i) => i) };
  if (ms.some((x) => x === null)) return rows;
  const usual = middle(gaps(ms)), [, unit, place] = LADDER.find(([least]) => usual >= least), x = ms.map(place), step = middle(gaps(x));
  return x[x.length - 1] - x[0] > WIDEST * step * x.length ? rows : { unit, step, x };
});
return { clock };
})();

// ── src/moves.mjs
const M15 = (() => {
// moves.mjs — levels to moves. A price that is always above zero becomes log returns; one that can go below zero becomes
// differences; a column that already is returns stays as it is.
//   guess(values)       → 'log' | 'diff' | 'asis'
//   moves(values, how)  → { how, v, at }: the moves, and the row each one lands on
const { calm } = M12;

const guess = calm((values) => {
  const n = values.length, mean = values.reduce((s, x) => s + x, 0) / n;
  let energy = 0, held = 0;
  values.forEach((x, i) => { energy += (x - mean) ** 2; if (i !== 0) held += (x - mean) * (values[i - 1] - mean); });
  if (values.every((x) => x > 0)) return 'log';
  return held > energy / 2 ? 'diff' : 'asis';                                  // a level remembers where it was; a return does not
});
const moves = calm((values, how) => {
  const kind = ['log', 'diff', 'asis'].includes(how) ? how : guess(values), f = kind === 'log' ? Math.log : (x) => x;
  if (kind === 'asis') return { how: kind, v: values.slice(), at: values.map((_, i) => i) };
  return { how: kind, v: values.slice(1).map((x, i) => f(x) - f(values[i])), at: values.slice(1).map((_, i) => i + 1) };
});
return { guess, moves };
})();

// ── src/wall.mjs
const M16 = (() => {
// wall.mjs — the two windows and the wall between them. The later window ends at the last move; the earlier one, of the
// same length, ends where the later one starts. Nothing chosen in the earlier window is ever scored in it.
//   wall(n, rule) → { size, parts, validation: [from, to], test: [from, to] }, or null when n moves are too few to read
const { calm } = M12;

const wall = calm((n, rule) => {
  const half = Math.min(rule.cap, Math.floor(n / 2)), parts = half >= 256 ? 8 : 4, long = Math.floor(half / parts);
  const size = parts * (long > 70 ? long - (long % 8) : long);                 // whole segments, of a length the transform is quick at
  return size >= rule.least ? { size, parts, validation: [n - 2 * size, n - size], test: [n - size, n] } : null;
});
return { wall };
})();

// ── src/spectrum.mjs
const M17 = (() => {
// spectrum.mjs — the reading. The engine's own structure factor (fifth-number, primecut.structureW) is a tapered
// spectrum when the points are the series' own time stamps and the weights are its moves under a Gaussian window: one
// dial, sigma, sets the window's width. Weekends, holidays and irregular ticks need no filling in, because the points
// are where the data really is. White noise averages 1.
//   taper(xs, sigma)                    → the window's weights
//   scan(xs, vs, sigma, step, rule)     → the engine's spectrum over every period the window can hold
//   level(scan, u)                      → the background at u: the median of the octave around it
//   floor(scan)                         → the height above background that pure noise of this length shows about once
//   peaks(scan, rule)                   → the peaks taller than that (never fewer than rule.few, never more than
//                                         rule.peaks), each pinned to its exact period
const { structureW } = M3;
const { calm, whole } = M12;

const TAU = 2 * Math.PI;

const taper = calm((xs, sigma) => {
  const a = xs[0], z = xs[xs.length - 1], mid = (a + z) / 2, reach = (sigma * (z - a)) / 2;
  return xs.map((x) => Math.exp(-0.5 * ((x - mid) / reach) ** 2));
});

const scan = calm((xs, vs, sigma, step, rule) => {
  const ws = taper(xs, sigma).map((w, j) => w * vs[j]), bin = TAU / (xs[xs.length - 1] - xs[0]), du = bin / rule.over, lo = bin * rule.cycles;
  const us = Array.from({ length: whole(Math.max(0, Math.ceil((Math.PI / step - lo) / du)), 64 * xs.length) }, (_, i) => lo + i * du);
  return { xs, ws, us, S: us.map((u) => structureW(xs, ws, u)), bin, du, levels: new Map() };
});

const level = calm((sc, u) => {
  const eighth = Math.round(8 * Math.log2(u));                                  // one background per eighth of an octave
  if (!sc.levels.has(eighth)) {
    const v = Float64Array.from(sc.S.filter((_, i) => Math.abs(8 * Math.log2(sc.us[i]) - eighth) <= 4)).sort();
    sc.levels.set(eighth, v[v.length >> 1]);
  }
  return sc.levels.get(eighth);
});

/** climb(f, lo, hi, rounds) → where f peaks between lo and hi, found by thirds */
const climb = calm((f, lo, hi, rounds) => {
  for (let r = whole(rounds, 1000); r !== 0; r--) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) < f(b)) lo = a; else hi = b; }
  return (lo + hi) / 2;
});

/** Noise heights fall off as 2^-(height over the median), and the scan holds (its width / bin) independent periods */
const floor = calm((sc) => Math.log2((sc.us.length * sc.du) / sc.bin));

const peaks = calm((sc, rule) => {
  const { us, S, xs, ws, bin, du } = sc, out = [], noise = floor(sc);
  const tops = us.map((u, i) => ({ u, i })).filter(({ i }) => S[i] > S[i - 1] && S[i] > S[i + 1]).map(({ u, i }) => ({ u, height: S[i] / level(sc, u) }));
  tops.sort((a, b) => b.height - a.height);
  for (const t of tops) if ((t.height > noise || out.length < rule.few) && out.length < rule.peaks && out.every((q) => Math.abs(q.u - t.u) > rule.guard * bin)) out.push(t);
  return out.map((t) => {
    const u = climb((q) => structureW(xs, ws, q), t.u - du, t.u + du, rule.climbs);
    return { u, period: TAU / u, height: structureW(xs, ws, u) / level(sc, t.u) };
  });
});
return { taper, scan, level, climb, floor, peaks };
})();

// ── vendor/fifth-number/src/primes.mjs
const M18 = (() => {
// THE PRIMES, locally: sieve, additive spectrum, gap statistics, and the integer-relation check on ln p.

const MAX_LIMIT = 2000000;
const MAX_N = 1e9;

function sieve(limit) {
  if (!Number.isInteger(limit) || limit < 2 || limit > MAX_LIMIT) return null;
  const comp = new Uint8Array(limit + 1);
  const out = [];
  for (let i = 2; i <= limit; i++) {
    if (comp[i] === 0) { out.push(i); for (let j = i * i; j <= limit; j += i) comp[j] = 1; }
  }
  return out;
}

// prime factorisation by trial division: [[p, exponent], ...]
function factor(n) {
  const out = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    let e = 0;
    while (m % p === 0) { m /= p; e++; }
    if (e > 0) out.push([p, e]);
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

function mobius(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_N) return null;
  const f = factor(n);
  return f.some((t) => t[1] > 1) ? 0 : (f.length % 2 === 0 ? 1 : -1);
}

function totient(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_N) return null;
  return factor(n).reduce((acc, t) => acc * (t[0] - 1) * Math.pow(t[0], t[1] - 1), 1);
}

// S(k) = |sum_p exp(i k p)|^2 / pi(X) for the primes ps
function primeStructure(ps, k) {
  if (!Array.isArray(ps) || ps.length < 1 || typeof k !== 'number' || !Number.isFinite(k)) return null;
  let c = 0, s = 0;
  for (const p of ps) { c += Math.cos(k * p); s += Math.sin(k * p); }
  return (c * c + s * s) / ps.length;
}

// Hardy-Littlewood / Vinogradov major arcs: sum_{p<=X} e(a p / q) ~ mu(q)/phi(q) pi(X)  (gcd(a,q)=1),
// so S(2 pi a/q) ~ (mu(q)/phi(q))^2 pi(X). Returns the predicted S.
function majorArcPrediction(q, count) {
  const mu = mobius(q), ph = totient(q);
  if (mu === null || !(count > 0)) return null;      // totient is null exactly when mobius is
  return ((mu / ph) ** 2) * count;
}

// prime gaps scaled by ln p (mean ~ 1)
function normalisedGaps(ps) {
  if (!Array.isArray(ps) || ps.length < 3) return null;
  const out = [];
  for (let i = 1; i < ps.length; i++) out.push((ps[i] - ps[i - 1]) * (1 / Math.log(ps[i - 1])));
  return out;
}

// search small integer relations c1 ln p1 + ... + ck ln pk = 0 with |c| <= H (exhaustive). Returns the first, or null.
function relation(ps, H, tol) {
  if (!Array.isArray(ps) || ps.length < 2 || ps.length > 4 || !Number.isInteger(H) || H < 1 || H > 40) return null;
  const L = ps.map(Math.log), k = ps.length;
  const c = new Array(k).fill(-H);
  for (;;) {
    if (c.some((v) => v !== 0) && Math.abs(c.reduce((s, v, i) => s + v * L[i], 0)) < tol) return c.slice();
    let i = 0;
    while (c[i] === H) { c[i] = -H; i++; }            // c[k] is undefined: the odometer stops there
    if (i === k) return null;
    c[i]++;
  }
}
return { MAX_LIMIT, MAX_N, sieve, mobius, totient, primeStructure, majorArcPrediction, normalisedGaps, relation };
})();

// ── vendor/fifth-number/src/explicit.mjs
const M19 = (() => {
// ROUND 6 — training a CORRELATED displacement field. Round 5's red: at the zeros' own density, independent kicks and a gap rescale are
// uncorrelated with the arithmetic and smear the log-prime peaks. The zeros' displacement from a smooth lattice is not independent:
//     N(t) = Nbar(t) + S(t),   Nbar(t) = theta(t)/pi + 1,   S(t) = (1/pi) arg zeta(1/2 + it)
// and S is a sum of prime-power sinusoids (the explicit formula; CITED):   S(t) ~ - sum_{p^k} sin(t ln p^k) / (pi k p^(k/2)).
// This module LEARNS that field from data: least squares for a cos and a sin coefficient at every prime-power frequency, fitted on one
// set of computed zeros and tested on another, then inverts N = Nbar + S_fit to place points. Nothing about the theory coefficients is used
// in the fit; they are used only to ask whether the fit found them.
const { sieve } = M18;
const { smoothCount } = M5;
const { solve } = M4;

const MAX_TERMS = 99;     // 2 unknowns per term: solve() takes at most 200

// prime powers p^k <= B as { n, p, k } in increasing n
function powersUpTo(B) {
  if (!Number.isInteger(B) || B < 2 || B > 2000000) return null;
  const out = [];
  for (const p of sieve(B)) for (let n = p, k = 1; n <= B; n *= p, k++) out.push({ n, p, k });
  return out.sort((a, b) => a.n - b.n);
}

// the explicit-formula coefficient of sin(t ln n) in S(t): -1/(pi k sqrt(n))
function theorySin(f) {
  if (!f || !(f.n > 1) || !(f.k >= 1)) return null;
  return -1 / (Math.PI * f.k * Math.sqrt(f.n));
}

// the data: at the i-th zero (i = first, first+1, ...) the counting function is first-1/2... so S = (i - 1/2) - Nbar(t)
function fluctuation(gs, firstIndex) {
  const i0 = firstIndex === undefined ? 1 : firstIndex;
  if (!Array.isArray(gs) || gs.length < 1 || !Number.isInteger(i0) || i0 < 1 || gs.some((g) => !(g > 1) || !Number.isFinite(g))) return null;
  return gs.map((t, i) => ({ t, s: i0 + i - 0.5 - smoothCount(t) }));
}

function basis(F, t) {
  const b = [];
  for (const f of F) { const u = t * Math.log(f.n); b.push(Math.cos(u), Math.sin(u)); }
  return b;
}

// ridge least squares for the 2F coefficients (cos, sin per term); null if singular or malformed
function fitField(rows, F, ridge) {
  if (!Array.isArray(rows) || rows.length < 2) return null;
  if (!Array.isArray(F) || F.length < 1 || F.length > MAX_TERMS) return null;
  if (!(typeof ridge === 'number' && ridge >= 0)) return null;        // a string would coerce; an infinite ridge makes the system NaN, which solve() refuses
  const m = 2 * F.length, A = Array.from({ length: m }, () => new Array(m).fill(0)), y = new Array(m).fill(0);
  for (const r of rows) {
    const b = basis(F, r.t);
    for (let i = 0; i < m; i++) { y[i] += b[i] * r.s; for (let j = 0; j < m; j++) A[i][j] += b[i] * b[j]; }
  }
  for (let i = 0; i < m; i++) A[i][i] += ridge;
  return solve(A, y);
}

function evalField(c, F, t) {
  if (!Array.isArray(c) || !Array.isArray(F) || c.length !== 2 * F.length || typeof t !== 'number' || !Number.isFinite(t)) return null;
  const b = basis(F, t);
  return b.reduce((s, v, i) => s + v * c[i], 0);
}

// 1 - SSres/SStot of the field against the data rows
function rSquared(rows, c, F) {
  if (!Array.isArray(rows) || rows.length < 2) return null;
  const mean = rows.reduce((s, r) => s + r.s, 0) / rows.length;
  let tot = 0, res = 0;
  for (const r of rows) { const e = evalField(c, F, r.t); if (e === null) return null; tot += (r.s - mean) ** 2; res += (r.s - e) ** 2; }
  return tot > 0 ? 1 - res / tot : null;
}

// invert Nbar(x) = y by Newton from x0
function invertSmooth(y, x0) {
  if (typeof y !== 'number' || typeof x0 !== 'number' || !(x0 > 10) || !Number.isFinite(y)) return null;
  let x = x0;
  for (let i = 0; i < 40; i++) {
    const d = (smoothCount(x + 1e-4) - smoothCount(x - 1e-4)) / 2e-4;
    x -= (smoothCount(x) - y) / d;
  }
  return x;
}

function bisect(f, a, b) {
  let fa = f(a);
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
  return (a + b) / 2;
}

// Place point i (i = first .. last) at the root of Nbar(x) + S_fit(x) = i - 1/2 nearest to the smooth inverse; { xs, fallbacks }
// the same placement for ANY field function (the fitted sum, the theory sum, or both)
function predictWith(field, first, last, guess, max) {
  const cap = max === undefined ? 20000 : max;                         // the work bound is a parameter so its boundary can be tested cheaply
  if (typeof field !== 'function' || !Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first || last - first > cap) return null;      // a bad guess is refused by invertSmooth below
  const xs = [];
  let fallbacks = 0, x0 = guess;
  for (let i = first; i <= last; i++) {
    const y = i - 0.5;
    x0 = invertSmooth(y, x0);
    if (x0 === null) return null;
    const spacing = (2 * Math.PI) / Math.log(x0 / (2 * Math.PI)), lo = x0 - 3 * spacing, hi = x0 + 3 * spacing;
    const f = (x) => smoothCount(x) + field(x) - y;
    let prev = f(lo), px = lo, found = null;
    for (let s = 1; s <= 60; s++) {
      const x = lo + ((hi - lo) * s) / 60, v = f(x);
      if (prev * v <= 0) { const r = bisect(f, px, x); if (found === null || Math.abs(r - x0) < Math.abs(found - x0)) found = r; }
      prev = v; px = x;
    }
    if (found === null) { fallbacks++; found = x0; }
    xs.push(found);
  }
  return { xs, fallbacks };
}

function predictZeros(c, F, first, last, guess, max) {
  if (!Array.isArray(c) || !Array.isArray(F)) return null;
  return predictWith((x) => evalField(c, F, x), first, last, guess, max);
}

// ── round 7: the explicit formula as an INPUT (a prior), not only something to be rediscovered ────────────────────────────────
// Selberg-style taper: weight 1 up to sqrt(B), then linear in ln n down to 0 at B (a smooth cutoff of the prime-power sum)
function taper(n, B) {
  if (!Number.isFinite(n) || !Number.isFinite(B) || !(n > 1) || !(B > 1)) return null;     // isFinite first: no string coercion of hostile objects
  return Math.min(1, Math.max(0, 2 * (1 - Math.log(n) / Math.log(B))));          // 1 up to sqrt(B), linear in ln n to 0 at B
}

// the theory terms  -w(n) / (pi k sqrt n)  at frequency ln n, for every prime power n <= Bth;  tapered = false gives the hard cutoff
function theoryTerms(Bth, tapered) {
  const F = powersUpTo(Bth);
  if (F === null) return null;
  return F.map((f) => ({ u: Math.log(f.n), a: (tapered ? taper(f.n, Bth) : 1) * theorySin(f) })).filter((t) => t.a !== 0);
}

function theoryField(terms, t) {
  if (!Array.isArray(terms) || typeof t !== 'number' || !Number.isFinite(t)) return null;
  let s = 0;
  for (const q of terms) s += q.a * Math.sin(t * q.u);
  return s;
}

// least squares for the correction the data wants ON TOP of the theory prior
function fitCorrection(rows, terms, F, ridge) {
  if (!Array.isArray(rows) || !Array.isArray(terms)) return null;
  const res = rows.map((r) => ({ t: r.t, s: r.s - theoryField(terms, r.t) }));
  return fitField(res, F, ridge);
}

// the combined field as a function (theory + correction); correction c may be null for theory only
function combinedField(terms, c, F) {
  return (t) => theoryField(terms, t) + (c === null ? 0 : evalField(c, F, t));
}

// N(t) derived from the field: round(Nbar(t) + S(t))
function derivedCount(field, t) {
  if (typeof field !== 'function' || typeof t !== 'number' || !(t > 10) || !Number.isFinite(t)) return null;
  return Math.round(smoothCount(t) + field(t));
}

// fraction of mid-gap heights between consecutive TRUE zeros (index i .. i+1) at which derivedCount equals the true count i
function countAccuracy(field, gs, firstIndex, every) {
  if (typeof field !== 'function' || !Array.isArray(gs) || gs.length < 2 || !Number.isInteger(firstIndex) || firstIndex < 1 || !Number.isInteger(every) || every < 1) return null;
  let ok = 0, n = 0;
  for (let i = 0; i + 1 < gs.length; i += every) { const t = (gs[i] + gs[i + 1]) / 2; n++; if (derivedCount(field, t) === firstIndex + i) ok++; }
  return ok / n;                                                  // gs.length >= 2 guarantees n >= 1
}

// ── round 8: the far tail of the prime-power sum, tabulated ───────────────────────────────────────────────────────────────────────
// Evaluating S at ~10^5 heights against ~10^5 terms directly is too slow, but the tail terms (large n) are tiny and smooth in t at the scale
// of the table step: tabulate  tail(t) = sum a sin(t u)  on a uniform grid ONCE, then read it back by 4-point Lagrange interpolation.
function tailTable(terms, t0, t1, h, maxPoints) {
  const cap = maxPoints === undefined ? 2000000 : maxPoints;          // a parameter so the boundary can be tested cheaply
  if (!Array.isArray(terms) || !Number.isFinite(t0) || !(t1 > t0)) return null;
  if (!(h > 0)) return null;                                           // h = 0 would already fail the bound below; a negative h would not
  if ((t1 - t0) / h > cap) return null;
  const n = Math.ceil((t1 - t0) / h) + 4;
  return { t0, t1, h, v: Float64Array.from({ length: n }, (_, i) => theoryField(terms, t0 + (i - 1) * h)) };
}

function readTable(tab, t) {
  if (!tab || typeof t !== 'number' || !(t >= tab.t0) || !(t <= tab.t1)) return null;
  const x = (t - tab.t0) / tab.h, i = Math.floor(x), f = x - i;          // value index i + 1 is the grid point at t0 + i h
  const a = tab.v[i], b = tab.v[i + 1], c = tab.v[i + 2], d = tab.v[i + 3];
  return (-f * (f - 1) * (f - 2) * a) / 6 + ((f + 1) * (f - 1) * (f - 2) * b) / 2 - ((f + 1) * f * (f - 2) * c) / 2 + ((f + 1) * f * (f - 1) * d) / 6;
}
return { MAX_TERMS, powersUpTo, theorySin, fluctuation, fitField, evalField, rSquared, invertSmooth, predictWith, predictZeros, taper, theoryTerms, theoryField, fitCorrection, combinedField, derivedCount, countAccuracy, tailTable, readTable };
})();

// ── vendor/fifth-number/src/rival.mjs
const M20 = (() => {
// ROUND 9 — views. The hypothesis the whole build started from (r1): "primes / zeta zeros as a phi-cut quasicrystal".
// A decisive, held-out, same-protocol test of it: replace the learned field's frequency set {ln p^k} by the golden module {c (m + n phi)}
// with the SAME number of terms, the SAME data, the SAME ridge, and ask whether it explains the zeros' fluctuation S(t) on the held-out half.
// Controls: random frequencies (the null) and the log-prime set (the reference). The scale c (and the random seed) get the SAME treatment:
// the best of 40 is chosen on the VALIDATION range, never on the test range, so the rivals get their best fair shot.
const E = M19;
const { rng } = M6;

const PHI = (1 + Math.sqrt(5)) / 2;

// the `count` golden-module frequencies c (m + n phi) in [lo, hi], lowest height max(|m|, |n|) first (ties by value)
function goldenFrequencies(count, c, lo, hi) {
  if (!Number.isInteger(count) || count < 1) return null;
  if (count > E.MAX_TERMS) return null;
  if (!Number.isFinite(c) || !(c > 0)) return null;                    // c = 0 puts every point at 0, outside any band with lo > 0: >= would be equivalent
  if (!(lo > 0) || !(hi > lo)) return null;
  const pts = [];
  for (let m = -40; m <= 40; m++) for (let n = -40; n <= 40; n++) {
    const u = c * (m + n * PHI);
    if (u >= lo && u <= hi) pts.push({ u, h: Math.max(Math.abs(m), Math.abs(n)) });
  }
  pts.sort((a, b) => a.h - b.h || a.u - b.u);
  return pts.length >= count ? pts.slice(0, count).map((p) => p.u).sort((a, b) => a - b) : null;       // distinct (m, n) give distinct u: phi is irrational
}

// `count` frequencies drawn uniformly (seeded) in [lo, hi]: the null
function randomFrequencies(count, seed, lo, hi) {
  if (!Number.isInteger(count) || count < 1) return null;
  if (count > E.MAX_TERMS) return null;
  if (!Number.isFinite(seed)) return null;
  if (!(lo > 0) || !(hi > lo)) return null;
  const R = rng(seed);
  return Array.from({ length: count }, () => lo + (hi - lo) * R()).sort((a, b) => a - b);
}

// the log-prime reference: the same number of lowest prime powers
function logPrimeFrequencies(count) {
  if (!Number.isInteger(count) || count < 1) return null;
  if (count > E.MAX_TERMS) return null;
  return E.powersUpTo(1000).slice(0, count).map((f) => Math.log(f.n));          // 1000 holds far more than MAX_TERMS prime powers
}

// frequencies -> the term list fitField wants (it takes ln n, so n = exp(u))
function asTerms(us) {
  return Array.isArray(us) && us.every((u) => Number.isFinite(u) && u > 0) ? us.map((u) => ({ n: Math.exp(u), p: 0, k: 1 })) : null;
}
return { PHI, goldenFrequencies, randomFrequencies, logPrimeFrequencies, asTerms };
})();

// ── src/carry.mjs
const M21 = (() => {
// carry.mjs — carrying a reading forward over the wall. The engine's least squares (fifth-number, explicit.fitField)
// gives every period found in the earlier window its size and its beat; the same waves are then run on, unchanged, into
// the later window. A phase-randomised copy has exactly the same spectrum as the data, so the height of a peak can never
// beat it. What a copy cannot keep is the beat: whether the wave ARRIVES in the later window where the earlier one said.
//   fit(xs, vs, us, ridge)               → [{ u, a, b }], the waves
//   wave(w, t)                           → that wave's value at time t
//   carriers(xs, weights, waves)         → each wave at the later window's times, under the same taper, at unit size
//   arrive(rows, weights, vs, levels)    → each wave's carried height: the part of its spectral height that arrived on the
//                                          beat, over the background (below zero: it arrived upside down)
//   arrived(xs, weights, vs, waves)      → how much of the size the earlier window gave the waves turned up, on the beat, in
//                                          the later one: 1 is all of it, 0 none, below 0 upside down
//   foretold(xs, vs, waves)              → the share of the window's variance that moves with the waves carried into it
//                                          (their squared correlation; below zero when they run against it)
const { fitField, evalField } = M19;
const { asTerms } = M20;
const { pearson } = M9;
const { calm, size } = M12;

const fit = calm((xs, vs, us, ridge) => {
  const c = fitField(xs.map((t, j) => ({ t, s: vs[j] })), asTerms(us), ridge * xs.length);
  return c === null ? [] : us.map((u, k) => ({ u, a: c[2 * k], b: c[2 * k + 1] }));
});

const wave = calm((w, t) => evalField([w.a, w.b], asTerms([w.u]), t));

const carriers = calm((xs, weights, waves) => {
  return waves.map((w) => { const tall = Math.sqrt(w.a * w.a + w.b * w.b); return Float64Array.from(xs, (t, j) => (weights[j] * wave(w, t)) / tall); });
});

const arrive = calm((rows, weights, vs, levels) => {
  const n = size(vs);
  let energy = 0;
  for (let j = 0; j !== n; j++) { const x = weights[j] * vs[j]; energy += x * x; }
  return rows.map((row, k) => { let c = 0; for (let j = 0; j !== n; j++) c += row[j] * vs[j]; return (c * Math.abs(c)) / energy / levels[k]; });
});

const sumOf = calm((waves, t) => waves.reduce((s, w) => s + wave(w, t), 0));

const arrived = calm((xs, weights, vs, waves) => {
  let met = 0, sent = 0;
  xs.forEach((t, j) => { const f = weights[j] * sumOf(waves, t); met += f * weights[j] * vs[j]; sent += f * f; });
  return sent === 0 ? 0 : met / sent;
});

const foretold = calm((xs, vs, waves) => {
  const r = pearson(xs.map((t) => sumOf(waves, t)), vs);
  return r === null ? 0 : r * Math.abs(r);
});
return { fit, wave, carriers, arrive, sumOf, arrived, foretold };
})();

// ── src/fourier.mjs
const M22 = (() => {
// fourier.mjs — the discrete Fourier transform of any length: blocks as long as the length's odd part are summed
// directly, then doubled up. The surrogates are built on it, two real series at a time.
//   plan(n)                     → the tables for n points, or null
//   transform(plan, re, im, s)  → { re, im }: s = -1 forward, s = +1 back (not divided by n)
//   both(plan, a, b)            → the spectra of two real series from one transform: { ar, ai, br, bi }
//   back(plan, ar, ai, br, bi)  → the two real series those spectra belong to: { a, b }
const { calm, whole } = M12;

const MAX_N = 65536;

const plan = calm((n) => {
  if (whole(n, MAX_N) === 0) return null;
  const cos = new Float64Array(n), sin = new Float64Array(n);
  for (let k = 0; k !== n; k++) { const a = (2 * Math.PI * k) / n; cos[k] = Math.cos(a); sin[k] = Math.sin(a); }
  const twos = n & -n;                                                         // the largest power of two in n
  let first = [0];
  for (let h = 1; h < twos; h *= 2) first = [...first.map((x) => 2 * x), ...first.map((x) => 2 * x + 1)];
  return { n, odd: n / twos, first: Uint32Array.from(first), cos, sin };
});

const transform = calm((p, re, im, sign) => {
  const { n, odd, first, cos, sin } = p, R = new Float64Array(n), I = new Float64Array(n), blocks = first.length;
  for (let b = 0; b !== blocks; b++) {
    for (let k = 0; k !== odd; k++) {
      let x = 0, y = 0;
      for (let j = 0; j !== odd; j++) {
        const q = ((j * k) % odd) * blocks, c = cos[q], s = sign * sin[q], u = re[first[b] + j * blocks], v = im[first[b] + j * blocks];
        x += u * c - v * s; y += u * s + v * c;
      }
      R[b * odd + k] = x; I[b * odd + k] = y;
    }
  }
  for (let h = odd; h !== n; h *= 2) {
    const hop = n / (2 * h);
    for (let at = 0; at !== n; at += 2 * h) {
      for (let k = at, q = 0; q !== h * hop; k++, q += hop) {
        const c = cos[q], s = sign * sin[q], x = R[k + h], y = I[k + h], u = x * c - y * s, v = x * s + y * c;
        R[k + h] = R[k] - u; I[k + h] = I[k] - v; R[k] += u; I[k] += v;
      }
    }
  }
  return { re: R, im: I };
});

const both = calm((p, a, b) => {
  const { re, im } = transform(p, a, b, -1), n = p.n, ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n);
  for (let k = 0; k !== n; k++) {
    const m = (n - k) % n;
    ar[k] = (re[k] + re[m]) / 2; ai[k] = (im[k] - im[m]) / 2; br[k] = (im[k] + im[m]) / 2; bi[k] = (re[m] - re[k]) / 2;
  }
  return { ar, ai, br, bi };
});

const back = calm((p, ar, ai, br, bi) => {
  const n = whole(p.n, MAX_N), x = new Float64Array(n), y = new Float64Array(n);
  for (let k = 0; k !== n; k++) { x[k] = (ar[k] - bi[k]) / n; y[k] = (ai[k] + br[k]) / n; }
  const { re, im } = transform(p, x, y, 1);
  return { a: re, b: im };
});
return { MAX_N, plan, transform, both, back };
})();

// ── vendor/konomi-colony/vendor/world-engine/dice-core.mjs
const M23 = (() => {
// dice-core.mjs — CUT, not written: pcg, hashU taken by name out of vendor/world-engine/planner.mjs (pinned in SOURCE.json).
// Regenerate with node scripts/vendor.mjs; test/vendor.test.mjs fails if this file is anything else.
const pcg = (v0) => { const v = (Math.imul(v0 >>> 0, 747796405) + 2891336453) >>> 0; const w = Math.imul(((v >>> ((v >>> 28) + 4)) ^ v) >>> 0, 277803737) >>> 0; return ((w >>> 22) ^ w) >>> 0; };
function hashU(key, it, n, h) { return (pcg((pcg((pcg((pcg(h) + n) >>> 0) + it) >>> 0) ^ key) >>> 0) >>> 8) / 16777216; }
return { pcg, hashU };
})();

// ── vendor/konomi-colony/kernel/dice.mjs
const M24 = (() => {
// dice.mjs — the colony's dice. A counter hash, not a stream: the draw for (key, frame, ant, stream) is the same number
// wherever it is computed, so the WebGPU kernel and this file draw the SAME noise and the page can check one against the
// other draw for draw. The hash is world-engine's (vendor/world-engine/dice-core.mjs, cut from its planner); uni and tri
// are the only doors to it, and they take anything.
const { hashU } = M23;
const int = (x) => (typeof x === 'number' ? x | 0 : 0);
/** uni(key, frame, ant, stream) → a uniform in [0, 1), 24 bits, exact in f32. Anything that is not a number counts as 0. */
function uni(key, frame, ant, stream) { return hashU(int(key), int(frame), int(ant), int(stream)); }
/** tri(key, frame, ant, stream) → a triangular draw in (-1, 1): the difference of two 24-bit uniforms, so it too is exact in f32. */
function tri(key, frame, ant, stream) { return hashU(int(key), int(frame), int(ant), int(stream)) - hashU(int(key) ^ 0x5bd1e995, int(frame), int(ant), int(stream)); }
return { uni, tri };
})();

// ── src/nulls.mjs
const M25 = (() => {
// nulls.mjs — the strong controls. Each takes the user's own test window and destroys one thing, exactly:
//   phased     phase-randomised: every segment keeps its own power spectrum to the last digit, and loses its phases
//   iaaft      every segment keeps its own values exactly and its own spectrum to about one per cent
//   blocks     real moves, cut into blocks and laid down in a new order
//   shuffled   the user's own moves in a random order
//   walk       a random walk's moves: the same volatility and length, no structure
//   kinds(n)                       → the names of every strong copy a window of n moves is tried against
//   copier(v, parts, key, rounds)  → (name, b) → copy number b of that kind
// The dice are konomi-colony's counter hash: draw (key, surrogate, place, stream) is the same number wherever and in
// whatever order it is computed, so the work can be split over workers and still give one answer.
const { MAX_N, plan, both, back } = M22;
const { uni } = M24;
const { calm, whole, size } = M12;

const TAU = 2 * Math.PI;
const STREAM = Object.freeze({ phase: 1, start: 2, shuffle: 3, radius: 4, angle: 5, block: 100 });

/** segments(v, M) → what the two spectral nulls need: the spectrum, amplitudes and sorted values of each of the M equal
 *  segments (M even: they travel in pairs), or null when v does not split into M whole segments */
const segments = calm((v, M) => {
  const x = Float64Array.from(v), L = x.length / M, p = plan(L);
  if (p === null || M % 2 !== 0) return null;
  const parts = Array.from({ length: M }, (_, s) => {
    const part = x.slice(s * L, (s + 1) * L), f = both(p, part, new Float64Array(L));
    return { re: f.ar, im: f.ai, amp: f.ar.map((a, k) => Math.sqrt(a * a + f.ai[k] * f.ai[k])), sorted: part.sort() };
  });
  return { L, M, p, parts };
});

function turned(S, s, key, b) {
  const L = S.L, re = S.parts[s].re.slice(), im = S.parts[s].im.slice();
  for (let k = 1; k < L - k; k++) {
    const a = TAU * uni(key, b, s * L + k, STREAM.phase), c = Math.cos(a), d = Math.sin(a), x = re[k], y = im[k];
    re[k] = x * c - y * d; im[k] = x * d + y * c; re[L - k] = re[k]; im[L - k] = -im[k];
  }
  if (L % 2 === 0) re[L / 2] *= 1 - 2 * Math.floor(2 * uni(key, b, s * L, STREAM.phase));   // the fastest wave is real: only its sign is free
  return { re, im };
}

const phased = calm((S, key, b) => {
  const out = new Float64Array(S.L * S.M);
  for (let s = 0; s !== S.M; s += 2) {
    const f = turned(S, s, key, b), g = turned(S, s + 1, key, b), r = back(S.p, f.re, f.im, g.re, g.im);
    out.set(r.a, s * S.L); out.set(r.b, (s + 1) * S.L);
  }
  return out;
});

/** rankOnto(shape, sorted) → the sorted values laid out in the order of shape: its smallest place gets the smallest value.
 *  Each place is packed under its value into one whole number, so a plain numeric sort ranks them; places whose values
 *  agree to one part in GRAINS are filled left to right. */
const GRAINS = 2 ** 40;
const rankOnto = calm((shape, sorted) => {
  const n = size(shape), key = new Float64Array(n), out = new Float64Array(n);
  let lo = Infinity, hi = -Infinity;
  for (const x of shape) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
  const grain = (hi - lo || 1) / GRAINS;
  for (let i = 0; i !== n; i++) key[i] = Math.floor((shape[i] - lo) / grain) * n + i;
  key.sort();
  for (let r = 0; r !== n; r++) out[key[r] - Math.floor(key[r] / n) * n] = sorted[r];
  return out;
});

const iaaft = calm((S, key, b, rounds) => {
  const { L, M, p, parts } = S, out = new Float64Array(L * M), passes = whole(rounds, 1000);
  const start = (s) => rankOnto(parts[s].sorted.map((_, i) => uni(key, b, s * L + i, STREAM.start)), parts[s].sorted);
  const fit = (re, im, amp) => { for (let k = 0; k !== L; k++) { const g = amp[k] / (Math.sqrt(re[k] * re[k] + im[k] * im[k]) || 1); re[k] *= g; im[k] *= g; } };
  for (let s = 0; s !== M; s += 2) {
    const A = parts[s], B = parts[s + 1];
    let x = start(s), y = start(s + 1);
    for (let r = 0; r !== passes; r++) {
      const f = both(p, x, y);
      fit(f.ar, f.ai, A.amp); fit(f.br, f.bi, B.amp);
      const g = back(p, f.ar, f.ai, f.br, f.bi);
      x = rankOnto(g.a, A.sorted); y = rankOnto(g.b, B.sorted);
    }
    out.set(x, s * L); out.set(y, (s + 1) * L);
  }
  return out;
});

const blocks = calm((v, len, key, b) => {
  const n = size(v), out = new Float64Array(n);
  let from = 0;
  for (let j = 0; j !== n; j++) {
    if (j % len === 0) from = Math.floor(n * uni(key, b, j / len, STREAM.block + len));
    out[j] = v[(from + (j % len)) % n];
  }
  return out;
});

/** lengths(n) → the block lengths a window of n moves is tested at: the cube root, the square root, an eighth */
const root = (n, power) => { let r = 1; while (r ** power < whole(n, MAX_N)) r++; return r; };   // the smallest whole number whose power reaches n
const lengths = calm((n) => [root(n, 3), root(n, 2), Math.ceil(n / 8)]);

const kinds = calm((n) => ['phase', 'iaaft', ...lengths(n).map((l) => `block ${l}`)]);

const copier = calm((v, parts, key, rounds) => {
  const S = segments(v, parts);
  return (name, b) => (name === 'phase' ? phased(S, key, b) : name === 'iaaft' ? iaaft(S, key, b, rounds) : blocks(v, Number(name.split(' ')[1]), key, b));
});

const shuffled = calm((v, key, b) => {
  const x = Float64Array.from(v);
  for (let i = x.length - 1; i >= 1; i--) { const j = Math.floor((i + 1) * uni(key, b, i, STREAM.shuffle)), t = x[i]; x[i] = x[j]; x[j] = t; }
  return x;
});

const walk = calm((n, sd, key, b) => {
  return Float64Array.from({ length: whole(n, MAX_N) }, (_, i) => sd * Math.sqrt(-2 * Math.log(1 - uni(key, b, i, STREAM.radius))) * Math.cos(TAU * uni(key, b, i, STREAM.angle)));
});
return { STREAM, segments, phased, GRAINS, rankOnto, iaaft, blocks, lengths, kinds, copier, shuffled, walk };
})();

// ── src/dial.mjs
const M26 = (() => {
// dial.mjs — the one dial, sigma, set by the engine's own rule (fifth-number, train.selectSigma) and never by eye. The
// whole trial is run in small inside the validation window: each setting reads one half, carries its periods into the
// other, and faces the same strong copies the test window will; then the halves change places. Each period scores the
// chance that the real wave stands above a copy of itself (the engine's AUC); a slot with no period in it scores a coin
// toss; and a setting is worth what it scores against the kind of copy that is hardest on it. A tie goes to the setting
// whose copies reach least high. The test window is not an argument, so it cannot be looked at.
//   score(heights, sheets, slots)    → { auc, leak }: heights of the real waves, sheets[kind][copy][period] of the copies
//   turn(xs, vs, step, parts, rule)  → { sigma, rows: [{ sigma, auc, leak, periods }] }
//   wrong(sigma, sigmas)             → the setting furthest from the chosen one, in ratio: the dial held wrong
const { selectSigma } = M11;
const { auc } = M9;
const { scan, peaks, level, taper } = M17;
const { fit, carriers, arrive } = M21;
const { kinds, copier } = M25;
const { calm } = M12;

const sum = (list) => list.reduce((s, x) => s + x, 0);

const score = calm((heights, sheets, slots) => {
  const each = sheets.map((sheet) => (sum(heights.map((h, k) => auc([h], sheet.map((row) => row[k])))) + 0.5 * (slots - heights.length)) / slots);
  return { auc: Math.min(...each), leak: Math.max(...sheets.flat(2)) };
});

const turn = calm((xs, vs, step, parts, rule) => {
  const h = vs.length / 2, half = [{ x: xs.slice(0, h), v: vs.slice(0, h) }, { x: xs.slice(h), v: vs.slice(h) }], names = kinds(h);
  const copies = half.map(({ v }) => { const copy = copier(v, parts / 2, rule.seed + 1, rule.rounds); return names.map((name) => Array.from({ length: rule.copies }, (_, b) => copy(name, b))); });
  const rows = rule.sigmas.map((sigma) => {
    const read = half.map(({ x, v }) => scan(x, v, sigma, step, rule));
    const folds = half.map((from, f) => {
      const { x, v } = half[1 - f], waves = fit(from.x, from.v, peaks(read[f], rule).map((p) => p.u), rule.ridge), levels = waves.map((w) => level(read[1 - f], w.u)), weights = taper(x, sigma), at = carriers(x, weights, waves);
      const height = (list) => arrive(at, weights, list, levels);
      return { periods: waves.length, ...score(height(v), copies[1 - f].map((set) => set.map(height)), rule.peaks) };
    });
    return { sigma, periods: sum(folds.map((f) => f.periods)), bands: [{ auc: sum(folds.map((f) => f.auc)) / 2, maxCompositeOverBg: Math.max(...folds.map((f) => f.leak)) }] };
  });
  return { sigma: selectSigma(rows, 0).sigma, rows: rows.map((r) => ({ sigma: r.sigma, auc: r.bands[0].auc, leak: r.bands[0].maxCompositeOverBg, periods: r.periods })) };
});

const wrong = calm((sigma, sigmas) => sigmas.reduce((far, s) => (Math.abs(Math.log(s / sigma)) > Math.abs(Math.log(far / sigma)) ? s : far), sigma));
return { score, turn, wrong };
})();

// ── src/trial.mjs
const M27 = (() => {
// trial.mjs — one null's trial of every peak at once. Each period is measured against what the scrambled copies carry at
// that same period, so a tall wave cannot set the bar for a small one; then a peak must stand above the TALLEST such
// score each copy reaches at any of the periods, so testing twelve peaks costs nothing in false alarms.
//   draw(score, make, from, to)      → the sheet: copies from..to-1, each one's carried height at every period
//   crowd(sheet)                     → { usual, tallest }: the copies' usual height at each period, and every copy's
//                                      tallest score, highest first. All a verifier needs to try the peaks again
//   against(heights, crowd, alpha)   → for each peak { reached, p, bar }: how many copies reached it, the family-wise p
//                                      value, and the carried height it had to pass to live at level alpha
const { sig } = M13;
const { calm, whole } = M12;

const draw = calm((score, make, from, to) => {
  return Array.from({ length: whole(to - from, 100000) }, (_, i) => score(make(from + i)));
});

const crowd = calm((sheet) => {
  const usual = sheet[0].map((_, k) => sig(sheet.reduce((s, row) => s + Math.abs(row[k]), 0) / sheet.length));
  const tallest = Float64Array.from(sheet, (row) => sig(row.reduce((top, x, k) => Math.max(top, x / usual[k]), -Infinity))).sort().reverse();
  return { usual, tallest: Array.from(tallest) };
});

const against = calm((heights, { usual, tallest }, alpha) => {
  const copies = tallest.length + 1, allowed = Math.max(1, Math.floor(alpha * copies + 1e-9));     // p <= alpha lets this many in, the peak itself among them
  return heights.map((h, k) => {
    const score = sig(h) / usual[k], reached = tallest.filter((t) => t >= score).length;
    return { reached, p: sig((reached + 1) / copies), bar: sig(tallest[allowed - 1] * usual[k]) };
  });
});
return { draw, crowd, against };
})();

// ── src/readers.mjs
const M28 = (() => {
// readers.mjs — the three readers. Each looks at a different thing, only at what was known at that bar, and says one of:
// only a rise is supported, only a fall is supported, both sides are open, or nothing is. Its limits are read off the
// validation window and never moved. Evidence is a whole number from 1 to rule.strength.
//   macro   the waves that survived every null: which way are they due next? No surviving wave, no support at all
//   flow    signed volume over the last moves (the file's own sides, else the tick rule; no volume, each move counts once)
//   risk    its limits. Inside them, both sides are open. Too deep a fall and it cannot sign a rise; too steep a climb and
//           it cannot sign a fall; past both, or too wild, and it signs nothing
//   lean(r, lo, hi, most, strength)              → [rise, fall]
//   readers(bars, waves, rule)                   → { macro: [[rise, fall] …], flow: …, risk: … }, one pair per test bar
//     bars: { t, v, volume, side, step, wall }   the moves of both windows in order; the test window starts at index wall
const { sumOf } = M21;
const { calm } = M12;

const quantile = calm((values, q) => { const s = Float64Array.from(values).sort(); return s[Math.floor(q * (s.length - 1))]; });

const lean = calm((r, lo, hi, most, strength) => {
  const k = 1 + Math.floor((strength - 1) * Math.min(1, Math.abs(r) / most));
  return r > hi ? [k, 0] : r < lo ? [0, k] : [1, 1];
});

/** split(readings, wall, rule) → each test reading as evidence, against the thirds of the validation readings */
function split(readings, wall, rule) {
  const seen = readings.slice(0, wall), lo = quantile(seen, rule.middle), hi = quantile(seen, 1 - rule.middle), most = quantile(seen.map(Math.abs), rule.limit) || 1;
  return readings.slice(wall).map((r) => lean(r, lo, hi, most, rule.strength));
}

const macro = calm((bars, waves, rule) => {
  if (waves.length === 0) return bars.t.slice(bars.wall).map(() => [0, 0]);
  return split(bars.t.map((t) => sumOf(waves, t + bars.step)), bars.wall, rule);
});

const last = (list, j, many) => list.slice(Math.max(0, j + 1 - many), j + 1);
const sum = (list) => list.reduce((s, x) => s + x, 0);

const flow = calm((bars, rule) => {
  const signed = bars.v.map((v, j) => (bars.side ? bars.side[j] : Math.sign(v)) * (bars.volume ? bars.volume[j] : 1)), size = signed.map(Math.abs);
  return split(signed.map((_, j) => sum(last(signed, j, rule.flow)) / (sum(last(size, j, rule.flow)) || 1)), bars.wall, rule);
});

const risk = calm((bars, rule) => {
  let at = 0;
  const level = bars.v.map((v) => (at += v)), wide = 8 * rule.flow;
  const now = level.map((x, j) => {
    const seen = last(level, j, wide), near = last(bars.v, j, rule.flow);
    return { wild: Math.sqrt(sum(near.map((v) => v * v)) / near.length), fall: Math.max(...seen) - x, climb: x - Math.min(...seen) };
  });
  const cap = Object.fromEntries(['wild', 'fall', 'climb'].map((k) => [k, quantile(now.slice(0, bars.wall).map((r) => r[k]), rule.limit)]));
  return now.slice(bars.wall).map((r) => {
    const steep = r.climb > cap.climb, deep = r.fall > cap.fall;
    if (r.wild > cap.wild || (steep && deep)) return [0, 0];
    return lean(steep ? r.climb / cap.climb - 1 : deep ? 1 - r.fall / cap.fall : 0, 0, 0, 1, rule.strength);
  });
});

const readers = calm((bars, waves, rule) => ({ macro: macro(bars, waves, rule), flow: flow(bars, rule), risk: risk(bars, rule) }));
return { quantile, lean, macro, flow, risk, readers };
})();

// ── vendor/fifth-number/src/cd.mjs
const M29 = (() => {
// THE NUMBER TOWER — Cayley-Dickson doubling R -> C -> H -> O -> S (sedenions), exact integer arithmetic.
//   (a,b)(c,d) = (ac + g·d*b , da + b·c*)      conj (a,b) = (a*, -b)
// g = -1 at every level is the standard (definite) tower; g = +1 is the split tower. `gs` carries one
// sign per doubling level, top level first, so the tower can be split at any rung.
// Coordinates are integers capped at LIM, so every product/sum stays far inside 2^53: the arithmetic is EXACT.
// Every export is a pure kernel: hostile input returns null, never throws.

const LIM = 2 ** 20;
const STANDARD = -1;

const okVec = (x) => Array.isArray(x) && x.length >= 1 && x.length <= 32 && (x.length & (x.length - 1)) === 0
  && x.every((v) => Number.isSafeInteger(v) && Math.abs(v) <= LIM);

function levels(n) { return Math.log2(n); }

function gsFor(n, g) {
  if (Array.isArray(g)) return g.length === levels(n) && g.every((s) => s === 1 || s === -1) ? g : null;
  const s = g === undefined ? STANDARD : g;
  if (s !== 1 && s !== -1) return null;
  return new Array(levels(n)).fill(s);
}

function conjRaw(x) {
  return x.map((v, i) => (i === 0 ? v : -v) + 0);
}

function mulRaw(x, y, gs, d0) {
  const n = x.length;
  if (n === 1) return [x[0] * y[0] + 0];
  const h = n / 2;
  const a = x.slice(0, h), b = x.slice(h), c = y.slice(0, h), d = y.slice(h);
  const g = gs[d0];
  const ac = mulRaw(a, c, gs, d0 + 1), dsb = mulRaw(conjRaw(d), b, gs, d0 + 1);
  const da = mulRaw(d, a, gs, d0 + 1), bcs = mulRaw(b, conjRaw(c), gs, d0 + 1);
  const left = ac.map((v, i) => v + g * dsb[i] + 0);
  const right = da.map((v, i) => v + bcs[i] + 0);
  return left.concat(right);
}

// Multiply two same-dimension vectors. null on any malformed input (wrong shape, non-integer, out of range).
function mul(x, y, g) {
  if (!okVec(x) || !okVec(y) || x.length !== y.length) return null;
  const gs = gsFor(x.length, g);
  if (gs === null) return null;
  return mulRaw(x, y, gs, 0);
}

// conjugation: the real part kept, every other coordinate negated.
function conj(x) { return okVec(x) ? conjRaw(x) : null; }

function add(x, y) {
  if (!okVec(x) || !okVec(y) || x.length !== y.length) return null;
  return x.map((v, i) => v + y[i] + 0);
}

function sub(x, y) {
  if (!okVec(x) || !okVec(y) || x.length !== y.length) return null;
  return x.map((v, i) => v - y[i] + 0);
}

function scale(k, x) {
  if (!Number.isSafeInteger(k) || Math.abs(k) > LIM || !okVec(x)) return null;
  return x.map((v) => v * k + 0);
}

// squared Euclidean norm (integer, exact). null on bad input.
function norm2(x) {
  if (!okVec(x)) return null;
  return x.reduce((s, v) => s + v * v, 0);
}

function isZero(x) { return okVec(x) && x.every((v) => v === 0); }

function zero(n) { return Number.isInteger(n) && n >= 1 && n <= 32 && (n & (n - 1)) === 0 ? new Array(n).fill(0) : null; }

function unit(n, i) {
  if (!Number.isInteger(i) || i < 0 || i >= n || zero(n) === null) return null;
  const v = zero(n);
  v[i] = 1;
  return v;
}

// A vector from sparse terms [[index, coefficient], ...].
function sparse(n, terms) {
  const v = zero(n);
  if (v === null || !Array.isArray(terms)) return null;
  for (const t of terms) {
    if (!Array.isArray(t) || !Number.isInteger(t[0]) || t[0] < 0 || typeof t[1] !== 'number') return null;   // an index past the end makes NaN; okVec rejects it
    v[t[0]] += t[1];
  }
  return okVec(v) ? v : null;
}

const TOWER = [
  { name: 'R', dim: 1 }, { name: 'C', dim: 2 }, { name: 'H', dim: 4 }, { name: 'O', dim: 8 }, { name: 'S', dim: 16 },
];
return { LIM, STANDARD, mul, conj, add, sub, scale, norm2, isZero, zero, unit, sparse, TOWER };
})();

// ── vendor/fifth-number/src/rat.mjs
const M30 = (() => {
// Exact integer linear algebra (BigInt, no floats): rank and nullspace of an integer matrix by
// fraction-free Gauss-Jordan. Used to count the dimension of a zero-divisor's annihilator EXACTLY.

const abs = (a) => (a < 0n ? -a : a);
const gcd = (a, b) => { a = abs(a); b = abs(b); while (b !== 0n) { [a, b] = [b, a % b]; } return a; };

function okMatrix(M) {
  return Array.isArray(M) && M.length >= 1 && M.length <= 64 && Array.isArray(M[0]) && M[0].length >= 1 && M[0].length <= 64
    && M.every((r) => Array.isArray(r) && r.length === M[0].length && r.every((v) => Number.isSafeInteger(v)));
}

function reduce(M) {
  const A = M.map((r) => r.map((v) => BigInt(v)));
  const rows = A.length, cols = A[0].length;
  const pivots = [];
  let r = 0;
  for (let c = 0; c < cols && r < rows; c++) {
    let p = r;
    while (p < rows && A[p][c] === 0n) p++;
    if (p === rows) continue;
    [A[r], A[p]] = [A[p], A[r]];
    for (let i = 0; i < rows; i++) {
      if (i === r || A[i][c] === 0n) continue;
      const f = A[i][c], g = A[r][c];
      A[i] = A[i].map((v, j) => v * g - A[r][j] * f);
      const d = A[i].reduce((m, v) => gcd(m, v), 0n);
      if (d > 0n) A[i] = A[i].map((v) => v / d);
    }
    pivots.push(c);
    r++;
  }
  return { A, pivots, cols };
}

function rank(M) {
  if (!okMatrix(M)) return null;
  return reduce(M).pivots.length;
}

// Integer basis of { x : M x = 0 }.
function nullspace(M) {
  if (!okMatrix(M)) return null;
  const { A, pivots, cols } = reduce(M);
  const free = [];
  for (let c = 0; c < cols; c++) if (!pivots.includes(c)) free.push(c);
  return free.map((f) => {
    const x = new Array(cols).fill(0n);
    let L = 1n;
    pivots.forEach((c, r) => { const p = abs(A[r][c]); L = L * p / gcd(L, p); });
    x[f] = L;
    pivots.forEach((c, r) => { x[c] = -A[r][f] * L / A[r][c]; });
    const d = x.reduce((m, v) => gcd(m, v), 0n);
    return x.map((v) => Number(v / (d === 0n ? 1n : d)));
  });
}

// ── exact projectors ─────────────────────────────────────────────────────────────────────────────────
// determinant and adjugate of a small BigInt matrix by Laplace expansion (k <= 6)
function detB(A) {
  const n = A.length;
  if (n === 1) return A[0][0];
  let s = 0n;
  for (let j = 0; j < n; j++) s += (j % 2 === 0 ? 1n : -1n) * A[0][j] * detB(A.slice(1).map((r) => r.filter((_, c) => c !== j)));
  return s;
}

function adjB(A) {
  const n = A.length;
  if (n === 1) return [[1n]];
  const cof = (i, j) => (((i + j) % 2 === 0) ? 1n : -1n) * detB(A.filter((_, r) => r !== i).map((r) => r.filter((_, c) => c !== j)));
  return A.map((_, i) => A.map((__, j) => cof(j, i)));
}

// The ORTHOGONAL projector onto span(basis) in R^n, exactly:  P = K (K^T K)^-1 K^T = K adj(G) K^T / det(G).
// Returned as { num: integer n x n matrix, den: positive integer } with P = num / den, in lowest terms.
// null for malformed input, dependent vectors, or entries that would not stay exact in a double.
function projectorOnto(basis, n) {
  if (!Number.isInteger(n) || n < 1 || n > 64 || !Array.isArray(basis) || basis.length > 6) return null;
  if (!basis.every((v) => Array.isArray(v) && v.length === n && v.every((c) => Number.isSafeInteger(c)))) return null;
  if (basis.length === 0) return { num: Array.from({ length: n }, () => new Array(n).fill(0)), den: 1 };
  const B = basis.map((v) => v.map((c) => BigInt(c)));
  const G = B.map((u) => B.map((v) => u.reduce((s, c, i) => s + c * v[i], 0n)));
  const d = detB(G);
  if (d === 0n) return null;
  const adj = adjB(G);
  const raw = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => {
    let s = 0n;
    for (let a = 0; a < B.length; a++) for (let b = 0; b < B.length; b++) s += B[a][i] * adj[a][b] * B[b][j];
    return s;
  }));
  // d = det of a Gram matrix of independent vectors: strictly positive, so no sign to normalise
  const g = raw.reduce((m, r) => r.reduce((mm, v) => gcd(mm, v), m), d);
  const num = raw.map((r) => r.map((v) => v / g));
  const den = d / g;
  // an orthogonal projector has |P_ij| <= 1, so every |num_ij| <= den: if den is exact in a double, so is everything
  return den <= 9007199254740991n ? { num: num.map((r) => r.map(Number)), den: Number(den) } : null;
}
return { rank, nullspace, projectorOnto };
})();

// ── vendor/fifth-number/src/zerodiv.mjs
const M31 = (() => {
// WHAT EACH RUNG LOSES — property taxes of the tower, exhibited by computation (never asserted):
//   C loses order · H loses commutativity · O loses associativity · S loses division (zero-divisors),
// and norm-multiplicativity |ab|^2 = |a|^2|b|^2 (a composition algebra) holds through O and BREAKS at S.
const cd = M29;
const { rng } = M6;
const { nullspace } = M30;

const okDim = (n) => cd.zero(n) !== null;

// Basis product table: e_i e_j = sign * e_k. Built FROM cd.mul, so the table cannot drift from the kernel.
function basisTable(n, g) {
  if (!okDim(n)) return null;
  const k = [], s = [];
  for (let i = 0; i < n; i++) {
    k.push([]); s.push([]);
    for (let j = 0; j < n; j++) {
      const p = cd.mul(cd.unit(n, i), cd.unit(n, j), g);
      if (p === null) return null;
      const at = p.findIndex((v) => v !== 0);
      k[i].push(at); s[i].push(p[at]);
    }
  }
  return { n, k, s };
}

// product of two sparse term lists [[index, coeff], ...] -> dense vector
function mulTerms(T, a, b) {
  const out = new Array(T.n).fill(0);
  for (const [i, x] of a) for (const [j, y] of b) out[T.k[i][j]] += T.s[i][j] * x * y;
  return out.map((v) => v + 0);
}

// every two-term vector e_i + s e_j  (i<j, s = +-1; overall sign is immaterial)
function twoTerm(n) {
  if (!okDim(n) || n < 2) return [];
  const out = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (const s of [1, -1]) out.push([[i, 1], [j, s]]);
  return out;
}

// ENUMERATE the zero-divisor family: all ordered pairs of non-zero two-term vectors with a*b = 0.
function zeroProducts(n, g) {
  const T = basisTable(n, g);
  if (T === null) return null;
  const V = twoTerm(n), found = [];
  for (const a of V) for (const b of V) if (mulTerms(T, a, b).every((v) => v === 0)) found.push({ a, b });
  return found;
}

function familyStats(n, g) {
  const z = zeroProducts(n, g);
  if (z === null) return null;
  const key = (t) => t.map((x) => x.join(':')).join('|');
  const A = new Set(z.map((p) => key(p.a))), B = new Set(z.map((p) => key(p.b)));
  const units = new Set();
  z.forEach((p) => { p.a.forEach((t) => units.add(t[0])); p.b.forEach((t) => units.add(t[0])); });
  return { dim: n, vectors: twoTerm(n).length, orderedPairs: z.length, distinctLeft: A.size, distinctRight: B.size, unitsUsed: units.size, firstPair: z.length > 0 ? z[0] : null };
}

const units = (n) => (okDim(n) ? Array.from({ length: n }, (_, i) => cd.unit(n, i)) : []);

// first pair of basis units with a*b != b*a, or null
function noncommutative(n, g) {
  const U = units(n);
  if (U.length === 0) return null;
  for (const a of U) for (const b of U) {
    const ab = cd.mul(a, b, g), ba = cd.mul(b, a, g);
    if (ab.some((v, i) => v !== ba[i])) return { a, b, ab, ba };
  }
  return null;
}

// first triple of basis units with (ab)c != a(bc), or null
function nonassociative(n, g) {
  const U = units(n);
  if (U.length === 0) return null;
  for (const a of U) for (const b of U) for (const c of U) {
    const l = cd.mul(cd.mul(a, b, g), c, g), r = cd.mul(a, cd.mul(b, c, g), g);
    if (l.some((v, i) => v !== r[i])) return { a, b, c, l, r };
  }
  return null;
}

// norm multiplicativity on N deterministic random integer pairs: returns {tested, failures, firstFailure}
function normTest(n, samples, seed, g) {
  if (!okDim(n) || !Number.isInteger(samples) || samples < 1 || samples > 100000) return null;
  const R = rng(seed), draw = () => Array.from({ length: n }, () => Math.floor(R() * 11) - 5);
  let failures = 0, firstFailure = null;
  for (let t = 0; t < samples; t++) {
    const a = draw(), b = draw();
    const lhs = cd.norm2(cd.mul(a, b, g)), rhs = cd.norm2(a) * cd.norm2(b);
    if (lhs !== rhs) { failures++; if (firstFailure === null) firstFailure = { a, b, lhs, rhs }; }
  }
  return { dim: n, tested: samples, failures, firstFailure };
}

// the norm break AT the seam: a zero-divisor pair has |a|^2 |b|^2 > 0 = |ab|^2
function seamNormBreak(n, g) {
  const z = zeroProducts(n, g);
  if (z === null || z.length === 0) return null;
  const { a, b } = z[0];
  const A = cd.sparse(n, a), B = cd.sparse(n, b);
  return { a: A, b: B, product: cd.mul(A, B, g), normA2: cd.norm2(A), normB2: cd.norm2(B), normProduct2: cd.norm2(cd.mul(A, B, g)) };
}

// dimension of the left annihilator { x : a x = 0 } of a, EXACT (integer nullspace of left-multiplication L_a)
function annihilator(a, g) {
  if (!Array.isArray(a) || cd.norm2(a) === null) return null;
  const n = a.length, cols = [];
  for (let j = 0; j < n; j++) cols.push(cd.mul(a, cd.unit(n, j), g));
  const M = Array.from({ length: n }, (_, r) => cols.map((c) => c[r]));
  const basis = nullspace(M);
  if (basis === null) return null;
  const verified = basis.every((x) => cd.isZero(cd.mul(a, x, g)));
  return { dim: basis.length, basis, verified };
}
return { basisTable, mulTerms, twoTerm, zeroProducts, familyStats, noncommutative, nonassociative, normTest, seamNormBreak, annihilator };
})();

// ── vendor/fifth-number/src/value.mjs
const M32 = (() => {
// THE DECIDABLE VALUE — the 5th number as an estate datatype.
//
// A value is two independent channels, LIT and SHADOW, carried by two idempotents of the split algebra:
//     e1 = (1+j)/2   e2 = (1-j)/2   with  j*j = +1:   e1*e1=e1  e2*e2=e2  e1*e2=0  e1+e2=1
// so  x = l*e1 + s*e2  and  x*y = (l l')e1 + (s s')e2 : the channels never mix.
// A channel is a finite number or NULL; NULL propagates (null op anything = null).
// A value ANSWERS only where it is a unit: both channels supported (non-zero, non-null) <=> l*s != 0, the norm
// of the split algebra. Everything else is the SEAM — zero-divisors and null — and the seam is the ABSTAIN.
// No threshold: predict-or-abstain is "is x invertible?".
//
// Bridge to the tower (core 1): (p + q j) <-> (l, s) = (p+q, p-q) is the same product as cd.mul with g = +1 on
// [p,q]. The 16-D lift splits the sedenion tower at its top rung (gs = [+1,-1,-1,-1]) so e1,e2 are real
// operators on all of S.  Estate targets: konomi-slm's ABSTAIN verdict and the Muzzle's home/husk projectors.
const cd = M29;

const SPLIT_TOP = [1, -1, -1, -1];

const live = (v) => typeof v === 'number' && Number.isFinite(v);
const chan = (v) => (live(v) ? v + 0 : null);

function dv(l, s) { return Object.freeze({ l: chan(l), s: chan(s) }); }
function isDv(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === 2
    && Object.getOwnPropertyDescriptor(x, 'l') !== undefined && Object.getOwnPropertyDescriptor(x, 's') !== undefined
    && (x.l === null || live(x.l)) && (x.s === null || live(x.s));
}

const E1 = dv(1, 0), E2 = dv(0, 1), ONE = dv(1, 1), ZERO = dv(0, 0), NULL = dv(null, null);
// j = e1 - e2 : j*j = 1
const J = dv(1, -1);

const both = (x, y, f) => (isDv(x) && isDv(y)
  ? dv(x.l === null || y.l === null ? null : f(x.l, y.l), x.s === null || y.s === null ? null : f(x.s, y.s))
  : null);

const add = (x, y) => both(x, y, (a, b) => a + b);
const sub = (x, y) => both(x, y, (a, b) => a - b);
const mul = (x, y) => both(x, y, (a, b) => a * b);
function neg(x) { return isDv(x) ? dv(x.l === null ? null : -x.l, x.s === null ? null : -x.s) : null; }

// a channel with no inverse is NULL — the inverse of a zero-divisor answers on one channel and abstains on the other
function inv(x) {
  if (!isDv(x)) return null;
  return dv(1 / x.l, 1 / x.s);                        // 1/0 and 1/null are not finite: dv turns them into NULL
}

function eq(x, y) { return isDv(x) && isDv(y) && x.l === y.l && x.s === y.s; }

// split-algebra coordinates: x = p + q j
function fromSplit(p, q) { return live(p) && live(q) ? dv(p + q, p - q) : null; }
function toSplit(x) { return isDv(x) && x.l !== null && x.s !== null ? { p: (x.l + x.s) / 2, q: (x.l - x.s) / 2 } : null; }

// which channels carry support
function support(x) {
  if (!isDv(x)) return { lit: false, shadow: false };
  return { lit: x.l !== null && x.l !== 0, shadow: x.s !== null && x.s !== 0 };
}

// ANSWER (unit) | LIT | SHADOW (half-answer: one channel speaks) | ABSTAIN (nothing supported)
function verdict(x) {
  const u = support(x);
  if (u.lit && u.shadow) return 'ANSWER';
  if (u.lit) return 'LIT';
  if (u.shadow) return 'SHADOW';
  return 'ABSTAIN';
}

// the seam: not a unit. Exactly the non-invertible values (zero-divisors, zero, null channels).
function isSeam(x) { return isDv(x) && verdict(x) !== 'ANSWER'; }

// the two projections of a value: home (lit) and husk (shadow); home + husk = x
function project(x) { return isDv(x) ? { home: mul(E1, x), husk: mul(E2, x) } : null; }

// independent sources combine by multiplication; the verdict of the product is the algebra's own decision
function combine(list) {
  if (!Array.isArray(list) || list.length === 0 || list.length > 1024 || !list.every(isDv)) return null;
  return list.reduce((acc, v) => mul(acc, v), ONE);
}

// two sources that each have something to say, whose product has nothing: disagreement found with no threshold
function conflict(x, y) {
  const p = mul(x, y);
  return p !== null && verdict(x) !== 'ABSTAIN' && verdict(y) !== 'ABSTAIN' && verdict(p) === 'ABSTAIN';
}

// ── estate mapping ─────────────────────────────────────────────────────────────────────────────
// konomi-slm routes an input to a verified pattern with a membership score and ABSTAINs below ROUTE_MIN (0.35).
// Embedding that evidence is the ONLY place a cut-off lives: score >= min puts the evidence in the LIT channel,
// below it in the SHADOW channel. Everything after the embedding is algebra.
const ROUTE_MIN = 0.35;
function evidence(score, min) {
  const m = live(min) ? min : ROUTE_MIN;
  if (!live(score)) return NULL;
  return score >= m ? dv(score, 0) : dv(0, 1 - score);
}
function slmVerdict(x) {
  const v = verdict(x);
  return v === 'LIT' || v === 'ANSWER' ? 'ANSWER' : 'ABSTAIN';
}

// ── the 16-D lift: e1, e2 as real operators on the split-top sedenions ──────────────────────────
// twice(P_i x) = (1 +- j) x, kept integral. home2 + husk2 = 2x. null on malformed input.
function jTop() { return cd.unit(16, 8); }
function lift(x) {
  const J16 = jTop();
  const jx = cd.mul(J16, x, SPLIT_TOP);
  if (jx === null) return null;
  return { home2: cd.add(x, jx), husk2: cd.sub(x, jx) };
}
return { SPLIT_TOP, dv, isDv, E1, J, add, sub, mul, neg, inv, eq, fromSplit, toSplit, support, verdict, isSeam, project, combine, conflict, ROUTE_MIN, evidence, slmVerdict, jTop, lift };
})();

// ── vendor/fifth-number/src/seam.mjs
const M33 = (() => {
// THE SEAM AS A PROJECTOR (round 2). The 4-D annihilator of a definite-sedenion zero-divisor a is a real subspace;
// its ORTHOGONAL projector P is exact (rational, BigInt) with P^2 = P and P^T = P. Then
//     shadow(x) = P x          lit(x) = (I - P) x          a * x = a * lit(x)     (the shadow is invisible to a)
// so "a answers on x" is an algebraic fact about x's components, not a score: x ABSTAINS iff lit(x) = 0 iff a*x = 0.
const cd = M29;
const { annihilator } = M31;
const { projectorOnto } = M30;
const { dv } = M32;

// the exact projector onto Ann(a) in R^n: { num, den, rank } or null
function shadowProjector(a, g) {
  const A = annihilator(a, g);
  if (A === null || !A.verified) return null;
  const P = projectorOnto(A.basis, a.length);
  return P === null ? null : { num: P.num, den: P.den, rank: A.dim };
}

const okX = (P, x) => P !== null && typeof P === 'object' && Array.isArray(P.num) && Array.isArray(x) && x.length === P.num.length && x.every((v) => Number.isSafeInteger(v));

// shadow and lit components of an integer vector, scaled by den so they stay integral:  den*P x  and  den*(I-P) x
function split(P, x) {
  if (!okX(P, x)) return null;
  const shadow = P.num.map((row) => row.reduce((s, c, k) => s + c * x[k], 0) + 0);
  const lit = x.map((v, i) => P.den * v - shadow[i] + 0);
  return { den: P.den, shadow, lit };
}

const zero = (v) => v.every((c) => c === 0);

// ABSTAIN: nothing outside the shadow (a*x = 0) · ANSWER: nothing in the shadow · PARTIAL: both live
function gateVerdict(P, x) {
  const s = split(P, x);
  if (s === null) return 'ABSTAIN';
  if (zero(s.lit)) return 'ABSTAIN';
  return zero(s.shadow) ? 'ANSWER' : 'PARTIAL';
}

// the left-multiplication matrix of a (columns a*e_j), integer, for tests and for the symmetric-operator check
function leftMatrix(a, g) {
  if (!Array.isArray(a) || cd.norm2(a) === null) return null;
  const n = a.length, cols = [];
  for (let j = 0; j < n; j++) cols.push(cd.mul(a, cd.unit(n, j), g));
  return Array.from({ length: n }, (_, r) => cols.map((c) => c[r]));
}

function isSymmetric(M) {
  return Array.isArray(M) && M.every((r, i) => Array.isArray(r) && r.length === M.length && r.every((v, j) => M[j] !== undefined && M[j][i] === v));
}

// the 16-D split-top operators 2*e1 = 1 + L_j and 2*e2 = 1 - L_j as integer matrices (round 1's lift)
function splitOperators(gs) {
  const n = 16, J = cd.unit(n, 8), cols = [];
  for (let c = 0; c < n; c++) {
    const col = cd.mul(J, cd.unit(n, c), gs);
    if (col === null) return null;
    cols.push(col);
  }
  const Lj = Array.from({ length: n }, (_, r) => cols.map((col) => col[r]));
  const I = (r, c) => (r === c ? 1 : 0);
  return { home2: Lj.map((row, r) => row.map((v, c) => I(r, c) + v)), husk2: Lj.map((row, r) => row.map((v, c) => I(r, c) - v)) };
}

// ── the seam as the Value's channel source (round 3) ──────────────────────────────────────────────────
// A gate (a, P) turns a vector into a two-channel Value: lit = |lit(x)|^2, shadow = |shadow(x)|^2 (both over den^2, exact for
// integer input). Then the Value's own algebra decides: slmVerdict(toValue) is ANSWER exactly when a*x != 0, and independent
// gates combine by the Value product: two gates answer together iff BOTH a*x != 0 and b*x != 0.
function toValue(P, x) {
  const s = split(P, x);
  if (s === null) return null;
  const sq = (v) => v.reduce((t, c) => t + c * c, 0) / (s.den * s.den);
  return dv(sq(s.lit), sq(s.shadow));
}
return { shadowProjector, split, gateVerdict, leftMatrix, isSymmetric, splitOperators, toValue };
})();

// ── src/gate.mjs
const M34 = (() => {
// gate.mjs — the refusal. Each reader's evidence is two whole numbers, for a rise and for a fall, and it takes a seat in
// the sixteen-dimensional numbers (the sedenions) at two of their units:
//        x = (rise + fall) e_i  +  (rise - fall) e_j          macro (1, 10) · order flow (4, 15) · risk (6, 13)
// These three seats are one of the fourteen triples in which opposite one-sided readings multiply to exactly zero for
// EVERY pair, and like readings never do. So two readers share support if and only if their product is not zero, and a
// contradiction is a fact about the algebra: there is no threshold anywhere in this file. The products, the shadow
// projector and the voter are the engine's (fifth-number: cd, seam, zerodiv, value).
//   vector(who, [rise, fall])  → the reader's sixteen numbers
//   shadow(who, evidence)      → the exact projector onto everything that reader's vector destroys, and that subspace
//   decide(evidence)           → { verdict, vectors, pairs, value }     evidence: { macro, flow, risk }, each [rise, fall]
//   along(evidence)            → the verdict at every bar: evidence { macro, flow, risk }, each a list of [rise, fall]
//     verdict  RISING · FALLING · OPEN (neither side is excluded) · NO READ
//     pairs    [{ who: [a, b], silent, why, space }]: silent when the product is zero; why 'opposed' or 'empty'
const cd = M29;
const { annihilator } = M31;
const { shadowProjector, gateVerdict } = M33;
const { dv, combine, verdict } = M32;
const { calm } = M12;

const READERS = Object.freeze(['macro', 'flow', 'risk']);
const SEATS = Object.freeze({ macro: Object.freeze([1, 10]), flow: Object.freeze([4, 15]), risk: Object.freeze([6, 13]) });
const PAIRS = Object.freeze([['macro', 'flow'], ['macro', 'risk'], ['flow', 'risk']]);
const WORDS = Object.freeze({ ANSWER: 'OPEN', LIT: 'RISING', SHADOW: 'FALLING', ABSTAIN: 'NO READ' });

const vector = calm((who, [rise, fall]) => {
  const x = new Array(16).fill(0), [i, j] = SEATS[who];
  x[i] = rise + fall; x[j] = rise - fall;
  return x;
});

const product = calm((a, b) => cd.mul(a, b));
const silent = calm((a, b) => cd.isZero(cd.mul(a, b)));
/** refuses(a, b) → the same question asked the engine's other way: does b lie wholly in the space a destroys? */
const refuses = calm((a, b) => gateVerdict(shadowProjector(a), b) === 'ABSTAIN');
const space = calm((a) => annihilator(a).basis);

const none = ([rise, fall]) => rise + fall === 0;

const decide = calm((evidence) => {
  const vectors = Object.fromEntries(READERS.map((who) => [who, vector(who, evidence[who])]));
  const pairs = PAIRS.map(([a, b]) => {
    const quiet = silent(vectors[a], vectors[b]);
    return { who: [a, b], silent: quiet, why: quiet ? (none(evidence[a]) || none(evidence[b]) ? 'empty' : 'opposed') : null, product: product(vectors[a], vectors[b]) };
  });
  const value = combine(READERS.map((who) => dv(evidence[who][0], evidence[who][1])));
  return { verdict: pairs.some((p) => p.silent) ? 'NO READ' : WORDS[verdict(value)], vectors, pairs, value };
});

const along = calm((evidence) => {
  const known = new Map();                                                     // the readers have few distinct things to say: each is decided once
  return evidence.macro.map((m, j) => {
    const now = { macro: m, flow: evidence.flow[j], risk: evidence.risk[j] }, key = READERS.map((who) => now[who].join()).join(' ');
    if (!known.has(key)) known.set(key, decide(now).verdict);
    return known.get(key);
  });
});
return { READERS, SEATS, PAIRS, vector, product, silent, refuses, space, decide, along };
})();

// ── src/instrument.mjs
const M35 = (() => {
// instrument.mjs — the whole reading, end to end, in three pure steps, so a page can share the middle one out over workers
// and still get the answer one machine would:
//   begin(series, rule)               → a job, or { refused, why, have, need }
//   sheet(job, name, from, to, rule)  → surrogates from..to-1 of one null, scored at every period
//   end(job, sheets, rule)            → the result: every peak with its trial, the readers, the gate at every bar
//   read(series, rule)                → all three at once, on this machine
// series: { ms: [ms or null], values, volume, side, how }     one entry per row, in time order
const { clock } = M14;
const { moves } = M15;
const { wall } = M16;
const { turn } = M26;
const { scan, peaks, level, taper } = M17;
const { fit, carriers, arrive, arrived, foretold } = M21;
const { kinds, copier } = M25;
const { draw, crowd, against } = M27;
const { readers } = M28;
const { along } = M34;
const { structureW } = M3;
const { calm } = M12;

const NULLS = Object.freeze(['phase', 'iaaft', 'block']);
const centred = (v) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return v.map((x) => x - m); };
const still = (v) => v.every((x) => x === v[0]);

/** carryOver(early, late, step, sigma, us, rule) → periods us fitted in the early window and run into the late one */
const carryOver = calm((early, late, step, sigma, us, rule) => {
  const waves = fit(early.x, early.v, us, rule.ridge), sc = scan(late.x, late.v, sigma, step, rule), weights = taper(late.x, sigma);
  const levels = waves.map((w) => level(sc, w.u)), rows = carriers(late.x, weights, waves);
  return { waves, sc, weights, levels, rows, carried: arrive(rows, weights, late.v, levels), later: waves.map((w, k) => structureW(late.x, sc.ws, w.u) / levels[k]) };
});

const begin = calm((series, rule) => {
  const m = moves(series.values, series.how), w = wall(m.v.length, rule);
  if (w === null) return { refused: 'TOO SHORT', why: `the dial needs a window to choose in and a later one to report in, of at least ${rule.least} moves each`, have: m.v.length, need: 2 * rule.least };
  const c = clock(series.ms), at = m.at.slice(w.validation[0]), x0 = c.x[m.at[w.test[0]]], x = at.map((i) => c.x[i] - x0), v = m.v.slice(w.validation[0]);
  const before = v.slice(0, w.size), after = v.slice(w.size), early = { x: x.slice(0, w.size), v: centred(before) }, late = { x: x.slice(w.size), v: centred(after) };
  if (still(before) || still(after)) return { refused: 'FLAT', why: 'nothing moves in one of the two windows', have: m.v.length, need: 2 * rule.least };
  const pick = (list) => (list ? at.map((i) => list[i]) : null);
  const dial = turn(early.x, early.v, c.step, w.parts, rule), first = scan(early.x, early.v, dial.sigma, c.step, rule), found = peaks(first, rule);
  const base = { how: m.how, unit: c.unit, step: c.step, size: w.size, parts: w.parts, at, x, v, volume: pick(series.volume), side: pick(series.side), early, late, dial, first };
  return { ...base, ...aim(base, dial.sigma, found, rule) };
});

/** aim(base, sigma, found, rule) → the same two windows with another set of periods carried over the wall: how every rival
 *  that picks its periods some other way is given exactly the instrument's own treatment from there on */
const aim = calm((base, sigma, found, rule) => ({ found, ...carryOver(base.early, base.late, base.step, sigma, found.map((p) => p.u), rule) }));

const sheet = calm((job, name, from, to, rule) => {
  const copy = copier(job.late.v, job.parts, rule.seed, rule.rounds);
  return draw((v) => arrive(job.rows, job.weights, v, job.levels), (b) => copy(name, b), from, to);
});

/** trials(job, crowds, rule) → every peak with its trial: against each null, the hardest version of it counts */
const trials = calm((job, crowds, rule) => {
  return judge(job.found.map((p, k) => ({ u: p.u, period: p.period, early: p.height, later: job.later[k], carried: job.carried[k] })), crowds, rule.alpha);
});

/** judge(peaks, crowds, alpha) → the same peaks, each with its trial and whether it lives: what a verifier runs again */
const judge = calm((peaks, crowds, alpha) => {
  const heights = peaks.map((p) => p.carried), each = Object.keys(crowds).map((name) => ({ name, rows: against(heights, crowds[name], alpha) }));
  return peaks.map((p, k) => {
    const hardest = (kind) => each.filter((t) => t.name.startsWith(kind)).map((t) => ({ name: t.name, ...t.rows[k] })).reduce((a, b) => (b.p > a.p ? b : a));
    const trial = Object.fromEntries(NULLS.map((kind) => [kind, hardest(kind)]));
    return { ...p, trial, alive: NULLS.every((kind) => trial[kind].p <= alpha) };
  });
});

const end = calm((job, sheets, rule) => {
  const crowds = Object.fromEntries(kinds(job.size).map((name) => [name, crowd(sheets[name])])), list = trials(job, crowds, rule), lives = job.waves.filter((_, k) => list[k].alive);
  const evidence = readers({ t: job.x, v: job.v, volume: job.volume, side: job.side, step: job.step, wall: job.size }, lives, rule);
  return { peaks: list, crowds, alive: lives.length, foretold: foretold(job.late.x, job.late.v, lives), arrived: lives.length ? arrived(job.late.x, job.weights, job.late.v, lives) : null, evidence, strip: along(evidence) };
});

/** quick(job, rule) → which peaks live, found with fewer copies: a peak that rule.hint of the first rule.first copies of any
 *  null reach is dead there and then, and only a job with a peak still standing is given the full trial */
const quick = calm((job, rule) => {
  let standing = job.found.map(() => true);
  for (const draws of [rule.first, rule.draws]) {
    for (const name of kinds(job.size)) {
      if (!standing.includes(true)) return standing;
      const t = against(job.carried, crowd(sheet(job, name, 0, draws, rule)), rule.alpha);
      standing = standing.map((up, k) => up && (draws === rule.draws ? t[k].p <= rule.alpha : t[k].reached < rule.hint));
    }
  }
  return standing;
});

const read = calm((series, rule) => {
  const job = begin(series, rule);
  if (job.refused) return { job, result: null };
  return { job, result: end(job, Object.fromEntries(kinds(job.size).map((name) => [name, sheet(job, name, 0, rule.draws, rule)])), rule) };
});
return { NULLS, carryOver, begin, aim, sheet, trials, judge, end, quick, read };
})();

// ── src/receipt.mjs
const M36 = (() => {
// receipt.mjs — a reading as a file its owner keeps. Everything the verdict rests on is in it: the dial's table, both
// windows, every peak, every scrambled copy's own score, every reader at every bar, and the gate. Two SHA-256 hashes hold
// it still (dual-map's shape and hash), a quantum-safe signature says whose it is (ML-DSA-44), and derive() decides every
// ruling in it again from the numbers it rests on.
//   ofSeries(file, series, job, result, rule)  → the body for a series, read or refused
//   ofFiling(file, pages, found, rule)         → the body for a filing
//   seal(body)                                 → the body with its derivationHash and its receiptHash
//   sign(receipt, seed)                        → the sealed receipt, signed with the key that 32-byte seed makes
//   signer(receipt)                            → the fingerprint of the key that signed it, or null
//   derive(receipt)                            → what is wrong with what it decides, as [text]; [] when all of it follows
//   verify(receipt, expect)                    → { valid, why, signer, checks }
//   bar(receipt, j)                            → test bar j's own receipt, with its own hash
const { canon, sha256 } = M0;
const { ML_DSA_44 } = M1;
const { selectSigma } = M11;
const { sig } = M13;
const { judge } = M35;
const { READERS, decide, along, space } = M34;
const { calm } = M12;

const VERSION = 'alpha-sieve/1';
const RISE = 'ABCDEFGH', FALL = 'abcdefgh', LETTER = Object.freeze({ RISING: 'R', FALLING: 'F', OPEN: 'O', 'NO READ': 'N' });
const TAU = 2 * Math.PI;

/** letter([rise, fall]) → a reader's evidence as one letter: A..H a rise, a..h a fall, = both sides open, . nothing */
const letter = calm(([rise, fall]) => (rise + fall === 0 ? '.' : fall === 0 ? RISE[rise - 1] : rise === 0 ? FALL[fall - 1] : '='));
const unletter = calm((c) => {
  if (c === '.') return [0, 0];
  if (c === '=') return [1, 1];
  const up = RISE.indexOf(c), down = FALL.indexOf(c);
  return up >= 0 ? [up + 1, 0] : down >= 0 ? [0, down + 1] : null;
});

const stamp = calm((ms) => (ms === null ? null : new Date(ms).toISOString().replace(/T00:00:00\.000Z$/, '').replace(/\.000Z$/, 'Z')));

/** told(evidence) → a decision with everything needed to check it by hand: the vectors, the products, and for a pair that
 *  cancelled, the space the first of the two destroys */
const told = calm((evidence) => {
  const d = decide(evidence);
  return { evidence, vectors: d.vectors, verdict: d.verdict, pairs: d.pairs.map((p) => ({ ...p, ...(p.why === 'opposed' ? { space: space(d.vectors[p.who[0]]) } : {}) })) };
});
const tally = (strip) => Object.fromEntries(Object.entries(LETTER).map(([word, c]) => [word, strip.split(c).length - 1]));
const strip = (codes) => along(Object.fromEntries(READERS.map((who) => [who, Array.from(codes[who], unletter)]))).map((word) => LETTER[word]).join('');

const ofSeries = calm((file, series, job, result, rule) => {
  const base = { v: VERSION, kind: 'series', file, series: { column: series.column, dates: series.dates, rows: series.rows, skipped: series.skipped, bar: series.bar }, rules: rule };
  if (job.refused) return { ...base, refused: { word: job.refused, why: job.why, have: job.have, need: job.need } };
  const at = (j) => { const row = job.at[j]; return stamp(series.ms[row]) ?? row + 1; }, n = job.size;
  const readers = Object.fromEntries(READERS.map((who) => [who, result.evidence[who].map(letter).join('')])), verdicts = result.strip.map((w) => LETTER[w]).join('');
  return {
    ...base,
    series: { ...base.series, moves: job.how, unit: job.unit, step: sig(job.step) },
    windows: { moves: n, segments: job.parts, validation: [at(0), at(n - 1)], test: [at(n), at(2 * n - 1)] },
    dial: { sigma: job.dial.sigma, rows: job.dial.rows.map((r) => ({ sigma: r.sigma, auc: sig(r.auc), leak: sig(r.leak), periods: r.periods })) },
    nulls: result.crowds,
    peaks: result.peaks.map((p) => ({ u: sig(p.u), period: sig(TAU / sig(p.u)), early: sig(p.early), later: sig(p.later), carried: sig(p.carried), trial: p.trial, alive: p.alive })),
    forward: { alive: result.alive, foretold: sig(result.foretold), arrived: result.arrived === null ? null : sig(result.arrived) },
    readers,
    gate: { strip: verdicts, counts: tally(verdicts), last: told(Object.fromEntries(READERS.map((who) => [who, result.evidence[who][n - 1]]))) },
  };
});

const ofFiling = calm((file, pages, found, rule) => {
  const { lines, ...readers } = found;
  return {
    v: VERSION, kind: 'filing', file, pages: { count: pages.length, unread: pages.filter((p) => p.state !== 'text').map((p) => ({ page: p.n, state: p.state })) },
    lines, readers, gate: { last: told(readers) }, refused: { word: 'TOO SHORT', why: 'a filing holds this year and last year: the gate reads it, the spectrum has nothing to read', have: 1, need: 2 * rule.least },
  };
});

const hash = (v) => sha256(canon(v)).hash;
const derivation = ({ file, series, rules, windows, dial, nulls, pages, lines }) => ({ file, series, rules, windows, dial, nulls, pages, lines });
const plain = (o) => JSON.parse(JSON.stringify(o));

const seal = calm((body) => {
  const b = plain(body), first = { ...b, derivationHash: hash(plain(derivation(b))) };
  return { ...first, receiptHash: hash(first) };
});

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const bytes = (text) => Uint8Array.from(text.match(/../g) || [], (h) => parseInt(h, 16));
const CONTEXT = { context: new TextEncoder().encode(VERSION) }, message = (receipt) => new TextEncoder().encode(`receipt ${receipt.receiptHash}`);
const print = (key) => sha256(key).hash.slice(0, 16);

const sign = calm((receipt, seed) => {
  const key = ML_DSA_44.keygen(seed);
  return { ...receipt, signature: { by: 'ML-DSA-44', key: hex(key.publicKey), value: hex(ML_DSA_44.sign(message(receipt), key.secretKey, { ...CONTEXT, extraEntropy: false })) } };
});
const signer = calm((receipt) => (receipt.signature ? print(receipt.signature.key) : null));

const same = (a, b) => canon(plain(a)) === canon(plain(b));
const derive = calm((r) => {
  const wrong = [], check = (ok, text) => { if (!ok) wrong.push(text); };
  if (r.kind === 'filing') {
    for (const [who, [rise, fall]] of Object.entries(r.readers)) check(['rise', 'fall'].every((_, side) => r.lines.filter((l) => l.reader === who && l.way === 1 - 2 * side).length === [rise, fall][side]), `the ${who} reader does not count what its lines say`);
    check(same(r.gate.last, told(r.readers)), 'the gate does not follow from the readers');
    return wrong;
  }
  if (r.refused) return wrong;
  const again = judge(r.peaks, r.nulls, r.rules.alpha), last = Object.fromEntries(READERS.map((who) => [who, unletter(r.readers[who][r.windows.moves - 1])])), verdicts = strip(r.readers);
  check(selectSigma(r.dial.rows.map((x) => ({ sigma: x.sigma, bands: [{ auc: x.auc, maxCompositeOverBg: x.leak }] })), 0).sigma === r.dial.sigma, 'the dial is not the setting its own table picks');
  check(r.peaks.every((p) => p.period === sig(TAU / p.u)), 'a period does not match its frequency');
  check(Object.values(r.nulls).every((c) => c.tallest.length === r.rules.draws), 'a null has the wrong number of copies');
  check(same(again, r.peaks), 'a peak does not get this trial from these copies');
  check(r.forward.alive === again.filter((p) => p.alive).length, 'the count of surviving peaks is wrong');
  check(READERS.every((who) => r.readers[who].length === r.windows.moves), 'a reader is missing bars');
  check(r.gate.strip === verdicts && same(r.gate.counts, tally(verdicts)), 'the verdicts do not follow from the readers');
  check(same(r.gate.last, told(last)), 'the last bar does not follow from the readers');
  return wrong;
});

/** verify(receipt, { signer }) → the checks in turn, stopping at the first that fails, which says why. It never throws */
const verify = calm((receipt, expect = {}) => {
  const checks = [], step = (name, f) => {
    if (checks.some((c) => !c.ok)) return;
    let why;
    try { why = f(); } catch { why = 'it cannot be read'; }
    checks.push({ name, ok: why === null, why });
  };
  const r = receipt === null || typeof receipt !== 'object' ? {} : receipt;
  step('form', () => (r.v === VERSION && ['series', 'filing'].includes(r.kind) ? null : 'this is not an alpha-sieve receipt'));
  step('derivation hash', () => (hash(plain(derivation(r))) === r.derivationHash ? null : 'something the reading was worked out from has been changed'));
  step('receipt hash', () => { const { receiptHash, signature, ...body } = r; return hash(plain(body)) === receiptHash ? null : 'something in the receipt has been changed'; });
  step('signature', () => (ML_DSA_44.verify(bytes(r.signature.value), message(r), bytes(r.signature.key), CONTEXT) && hex(bytes(r.signature.value)) === r.signature.value && hex(bytes(r.signature.key)) === r.signature.key ? null : 'the signature does not belong to this receipt'));
  if (expect.signer) step('signer', () => (signer(r) === expect.signer ? null : `signed by ${signer(r)}, not by ${expect.signer}`));
  step('derivation', () => derive(r)[0] ?? null);
  const bad = checks.find((c) => !c.ok);
  return { valid: bad === undefined, why: bad === undefined ? null : `${bad.name}: ${bad.why}`, signer: checks[0].ok ? signer(r) : null, checks };
});

const bar = calm((receipt, j) => {
  const body = { of: receipt.derivationHash, bar: j, ...told(Object.fromEntries(READERS.map((who) => [who, unletter(receipt.readers[who][j])]))) };
  return { ...body, hash: hash(plain(body)) };
});
return { VERSION, letter, unletter, stamp, told, ofSeries, ofFiling, seal, sign, signer, derive, verify, bar };
})();

// ── vendor/fifth-number/src/pin.mjs
const M37 = (() => {
// THE COUNTING-FUNCTION PIN (round 5). Round 4's red: number variance at L = 20 was 2.55 against GUE's 0.52, because nothing
// constrains the counting function N(x) at long wavelengths; local kicks cannot create rigidity.
// The pin works in GAP space, which makes it monotone by construction. Let g_i = x_{i+1} - x_i and gbar the mean gap. The local mean gap
//     m_i = (box average of g over indices i-W .. i+W)
// drifts away from gbar on long scales; that drift IS the long-wavelength density fluctuation. Rescale every gap by the factor
//     g_i' = g_i * (1 - gamma * (m_i - gbar) / m_i)        so that the local mean gap is pulled toward gbar
// and rebuild positions by cumulative sum (then rescale so the total length is unchanged). g_i' > 0 whenever gamma <= 1, so points can
// never reorder; gap RATIOS inside a window are untouched, so the local statistics and the Bragg peaks are preserved.
// gamma = 0 is the identity; gamma = 1 flattens the density at scales >= W.

const MAX_N = 200000;

// centred box mean over indices [i-W, i+W], clipped at the ends (prefix sums: O(N))
function movingAverage(v, W) {
  if (!Array.isArray(v) || v.length < 1 || v.length > MAX_N || !Number.isInteger(W) || W < 0 || v.some((x) => !Number.isFinite(x))) return null;
  const n = v.length, pre = new Array(n + 1).fill(0);
  v.forEach((x, i) => { pre[i + 1] = pre[i] + x; });
  return v.map((_, i) => { const a = Math.max(0, i - W), b = Math.min(n - 1, i + W); return (pre[b + 1] - pre[a]) / (b - a + 1); });
}

// the pinned positions; null if the input is malformed
function pinCounting(xs, o) {
  const p = o && typeof o === 'object' ? o : {};
  const W = p.W === undefined ? 20 : p.W, gamma = p.gamma === undefined ? 1 : p.gamma;
  if (!Array.isArray(xs) || xs.length < 3 || xs.length > MAX_N || xs.some((v) => !Number.isFinite(v))) return null;
  if (!(typeof gamma === 'number' && gamma >= 0 && gamma <= 1)) return null;
  for (let i = 1; i < xs.length; i++) if (!(xs[i] > xs[i - 1])) return null;
  const n = xs.length, g = xs.slice(1).map((x, i) => x - xs[i]), gbar = (xs[n - 1] - xs[0]) / (n - 1);
  const m = movingAverage(g, W);
  if (m === null) return null;
  const g2 = g.map((v, i) => v * (1 - (gamma * (m[i] - gbar)) / m[i]));
  const total = g2.reduce((s, v) => s + v, 0), scale = (xs[n - 1] - xs[0]) / total;
  const y = [xs[0]];
  for (let i = 0; i < g2.length; i++) y.push(y[i] + g2[i] * scale);
  return y;
}
return { MAX_N, movingAverage, pinCounting };
})();

// ── vendor/fifth-number/src/numvar.mjs
const M38 = (() => {
// NUMBER VARIANCE — the test that separates "GUE-shaped nearest-neighbour gaps" from GUE rigidity.
// Sigma^2(L) = variance of the number of points in an interval of L mean spacings. Poisson: L. GUE (beta = 2), large L:
// (1/pi^2) (ln(2 pi L) + gamma + 1 - pi^2/8). A lattice with local noise saturates; a Poisson set grows like L.
const EULER = 0.5772156649015329;

function gueNumberVariance(L) {
  if (typeof L !== 'number' || !(L > 0.5) || !Number.isFinite(L)) return null;
  return (Math.log(2 * Math.PI * L) + EULER + 1 - (Math.PI * Math.PI) / 8) / (Math.PI * Math.PI);
}

// number variance of a point set at interval length L (in units of the mean spacing), sampling `windows` evenly spaced interval starts
function numberVariance(xs, L, windows) {
  if (!Array.isArray(xs) || xs.length < 20 || !(L > 0) || !Number.isFinite(L) || !Number.isInteger(windows) || windows < 2 || windows > 100000) return null;
  const n = xs.length, mean = (xs[n - 1] - xs[0]) / (n - 1), len = L * mean;
  const span = xs[n - 1] - xs[0] - len;
  if (!(span > 0)) return null;
  const counts = [];
  let lo = 0, hi = 0;
  for (let w = 0; w < windows; w++) {
    const a = xs[0] + (span * w) / (windows - 1), b = a + len;
    while (xs[lo] < a) lo++;                                  // xs[n] is undefined: the comparison is false and the scan stops
    if (hi < lo) hi = lo;
    while (xs[hi] < b) hi++;
    counts.push(hi - lo);
  }
  const m = counts.reduce((s, v) => s + v, 0) / counts.length;
  return counts.reduce((s, v) => s + (v - m) * (v - m), 0) / counts.length;
}
return { EULER, gueNumberVariance, numberVariance };
})();

// ── vendor/fifth-number/src/look5.mjs
const M39 = (() => {
// ROUND 5 — topology: the counting-function pin under the local kick. Success rule fixed BEFORE the run (RULES5):
//   rigid          : number variance at L = 20 within a factor 2 of the GUE value (round 4: 2.55 vs 0.52 -> red)
//   and the round-4 results still hold: KS-GUE <= 0.1 · every prime peak >= 100x background · test-band AUC >= 0.95.
// (W, gamma) are selected on the FIRST seed's kick and reported on the OTHER seeds, so the reported numbers are held-out kicks.
const P = M3;
const R = M7;
const T = M11;
const N = M38;
const PN = M37;
const { band } = M10;

const RULES5 = { rigidityFactor: 2, ks: 0.1, peaks: 100, extrapolate: 0.95, L: 20 };
const R4 = { numberVarianceAt20: 2.554, ksGUE: 0.037 };

function params5(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  return {
    X: Number.isFinite(o.X) ? o.X : 1600,
    k: Number.isInteger(o.k) ? o.k : 4,
    sigma: Number.isFinite(o.sigma) ? o.sigma : 0.85,
    axisBound: Number.isInteger(o.axisBound) ? o.axisBound : 1000,
    kappa: Number.isFinite(o.kappa) ? o.kappa : 0.1,
    noise: Number.isFinite(o.noise) ? o.noise : 0.15,
    seeds: Array.isArray(o.seeds) ? o.seeds : [1, 2, 3],
    Ws: Array.isArray(o.Ws) ? o.Ws : [3, 5, 10, 20, 50],
    gammas: Array.isArray(o.gammas) ? o.gammas : [0.5, 1],
    testBand: Array.isArray(o.testBand) ? o.testBand : [100, 200],
    windows: Number.isInteger(o.windows) ? o.windows : 300,
  };
}

const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;

// the score a configuration is selected on: distance (in logs) of Sigma^2(L=20) from the GUE value
function rigidityGap(nv20, gue20) {
  if (typeof nv20 !== 'number' || typeof gue20 !== 'number' || !(nv20 > 0) || !(gue20 > 0)) return null;
  return Math.abs(Math.log(nv20 / gue20));
}

// pick the configuration: among those whose FIRST-seed kick still satisfies the round-4 rules (KS and peaks), the one whose Sigma^2(20)
// is closest to GUE in logs; if none satisfies them, the closest overall. A tie keeps the earlier configuration.
function selectConfig(grid, gue20) {
  if (!Array.isArray(grid) || grid.length < 1 || grid.some((g) => !g || !Array.isArray(g.rows) || !g.rows[0] || !g.rows[0].m || !Array.isArray(g.rows[0].m.nv))) return null;
  const ok = (m) => m.ks <= RULES5.ks && m.minPeakOverBg >= RULES5.peaks;
  const eligible = grid.filter((g) => ok(g.rows[0].m));
  const pool = eligible.length ? eligible : grid;
  const score = (g) => rigidityGap(g.rows[0].m.nv[2], gue20);
  let chosen = pool[0];
  for (const g of pool.slice(1)) if (score(g) < score(chosen)) chosen = g;
  return chosen;
}

function look5(opts) {
  if (opts === null || typeof opts !== 'object' || !Number.isFinite(opts.X)) return null;
  const p = params5(opts);
  if (p.seeds.length < 2) return null;                                  // held-out kicks need at least two; an empty grid is refused by selectConfig
  const c = P.cutPrime(p.k, { X: p.X, sigma: p.sigma, radius: 3 * p.sigma });
  if (c === null) return null;
  const set = T.axisWeights(c, p.k, p.axisBound);
  if (set === null) return null;
  const primes = P.PRIMES.slice(0, p.k);
  const peakSet = (xs) => primes.map((q) => P.peakNear(xs, set.ws, Math.log(q), 0.01, 0.002));
  const bgOf = (xs) => P.background(xs, set.ws, 0.3, 3, 0.0137);
  const gue20 = N.gueNumberVariance(RULES5.L);
  const p0 = peakSet(set.xs);
  const measure = (xs) => {
    const pr = R.profile(xs), pk = peakSet(xs), bg = bgOf(xs);
    return { ks: pr.ksGUE, variance: pr.variance, below025: pr.below025, minPeakOverBg: Math.min(...pk) / bg, retention: mean(pk.map((v, i) => v / p0[i])), nv: [1, 5, RULES5.L].map((L) => N.numberVariance(xs, L, p.windows)) };
  };
  const relaxed = p.seeds.map((seed) => R.relax(set.xs, { kappa: p.kappa, noise: p.noise, seed }));
  if (relaxed.some((y) => y === null)) return null;
  const unpinned = relaxed.map(measure);

  const grid = [];
  for (const W of p.Ws) for (const gamma of p.gammas) {
    const rows = relaxed.map((y) => { const z = PN.pinCounting(y, { W, gamma }); return z === null ? null : { z, m: measure(z) }; });
    if (rows.some((r) => r === null)) return null;
    grid.push({ W, gamma, rows });
  }
  const chosen = selectConfig(grid, gue20);
  if (chosen === null) return null;
  const held = chosen.rows.slice(1);
  const heldOut = {
    ks: mean(held.map((r) => r.m.ks)), variance: mean(held.map((r) => r.m.variance)), below025: mean(held.map((r) => r.m.below025)),
    minPeakOverBg: mean(held.map((r) => r.m.minPeakOverBg)), retention: mean(held.map((r) => r.m.retention)),
    numberVariance: [0, 1, 2].map((i) => mean(held.map((r) => r.m.nv[i]))),
  };
  const tb = band({ xs: held[0] ? chosen.rows[1].z : chosen.rows[0].z, ws: set.ws }, p.k, p.testBand[0], p.testBand[1]);
  const table = grid.map((g) => ({ W: g.W, gamma: g.gamma, selectionNv20: g.rows[0].m.nv[2], heldKs: mean(g.rows.slice(1).map((r) => r.m.ks)), heldNv: [0, 1, 2].map((i) => mean(g.rows.slice(1).map((r) => r.m.nv[i]))), heldMinPeak: mean(g.rows.slice(1).map((r) => r.m.minPeakOverBg)) }));
  const m = {
    N: set.xs.length, chosen: { W: chosen.W, gamma: chosen.gamma }, heldOut, testAuc: tb === null ? null : tb.auc,
    unpinned: { ks: mean(unpinned.map((u) => u.ks)), numberVariance: [0, 1, 2].map((i) => mean(unpinned.map((u) => u.nv[i]))), minPeakOverBg: mean(unpinned.map((u) => u.minPeakOverBg)) },
    gueNumberVariance: [1, 5, RULES5.L].map(N.gueNumberVariance), table,
  };
  return { params: p, ...m, verdicts: verdicts5(m) };
}

function verdicts5(m) {
  if (!m || !m.chosen || !m.heldOut || !Array.isArray(m.heldOut.numberVariance) || !Array.isArray(m.gueNumberVariance) || !m.unpinned || !Array.isArray(m.unpinned.numberVariance)) return null;
  const nv20 = m.heldOut.numberVariance[2], g20 = m.gueNumberVariance[2];
  const within = typeof nv20 === 'number' && typeof g20 === 'number' && nv20 <= RULES5.rigidityFactor * g20 && nv20 >= g20 / RULES5.rigidityFactor;
  const rigid = within ? 'HOLDS' : 'RED';
  const gueKept = m.heldOut.ks <= RULES5.ks ? 'HOLDS' : 'RED';
  const peaksKept = m.heldOut.minPeakOverBg >= RULES5.peaks ? 'HOLDS' : 'RED';
  const extrapolationKept = typeof m.testAuc === 'number' && m.testAuc >= RULES5.extrapolate ? 'HOLDS' : 'RED';
  const all = [rigid, gueKept, peaksKept, extrapolationKept];
  const overall = all.every((v) => v === 'HOLDS') ? 'HOLDS' : all.every((v) => v === 'RED') ? 'RED' : 'PARTIAL';
  return { rigid, gueKept, peaksKept, extrapolationKept, improvedRigidity: typeof nv20 === 'number' && nv20 < R4.numberVarianceAt20, numberVarianceAt20: nv20, gueNumberVarianceAt20: g20, overall };
}
return { RULES5, R4, params5, rigidityGap, selectConfig, look5, verdicts5 };
})();

// ── src/rigid.mjs
const M40 = (() => {
// rigid.mjs — the engine's rigidity layer, asked the engine's own question on a market's own clock. The market is made
// into points: a tick of that clock falls each time the running total of its moves, sizes only, crosses one more equal
// step. The engine's pin (fifth-number, pin.pinCounting) then straightens the count, its setting picked on the validation
// window by the engine's rule (look5.selectConfig), and the test window is judged by the engine's four rules, unchanged
// (look5.verdicts5): number variance at twenty within a factor two of the target, gaps within 0.1 of the target law,
// every peak at 100 times background or more, and the peaks told from the rest with an AUC of 0.95.
//   events(xs, vs, step)       → the points
//   gauge(points, us, job, rule) → { ks, nv, minPeakOverBg, auc }
//   rigidity(job, us, rule)    → { chosen, test, unpinned, verdicts }: us are the periods the reading found
const { pinCounting } = M37;
const { profile } = M7;
const { numberVariance, gueNumberVariance } = M38;
const { selectConfig, verdicts5 } = M39;
const { structureW } = M3;
const { auc } = M9;
const { scan, level, taper } = M17;
const { calm } = M12;

const GRID = Object.freeze([3, 5, 10, 20, 50].flatMap((W) => [0.5, 1].map((gamma) => Object.freeze({ W, gamma }))));   // look5, params5
const SPANS = [1, 5, 20], WINDOWS = 300;

/** events(xs, vs, step) → one point per move on average, at the moments the activity crosses equal steps */
const events = calm((xs, vs, step) => {
  const n = vs.length, each = vs.reduce((s, v) => s + Math.abs(v), 0) / n, out = [];
  let done = 0;
  vs.forEach((v, j) => {
    const size = Math.abs(v), from = j === 0 ? xs[0] - step : xs[j - 1];
    while (out.length !== n && (out.length + 0.5) * each < done + size) out.push(from + ((xs[j] - from) * ((out.length + 0.5) * each - done)) / size);
    done += size;
  });
  return out;
});

/** gauge(points, us, job, rule) → what the engine's rules are read from: how a set of points is spaced, how evenly it is
 *  counted, and how far the periods us stand out of its own spectrum */
const gauge = calm((points, us, job, rule) => {
  const sc = scan(points, points.map(() => 1), job.dial.sigma, job.step, rule), ws = taper(points, job.dial.sigma), tall = us.map((u) => structureW(points, ws, u) / level(sc, u));
  return { ks: profile(points).ksGUE, nv: SPANS.map((L) => numberVariance(points, L, WINDOWS)), minPeakOverBg: Math.min(...tall), auc: auc(tall, sc.S.map((s, i) => s / level(sc, sc.us[i]))) };
});

const rigidity = calm((job, us, rule) => {
  const measure = (points) => gauge(points, us, job, rule);
  const target = SPANS.map(gueNumberVariance), early = events(job.early.x, job.early.v, job.step), late = events(job.late.x, job.late.v, job.step);
  const chosen = selectConfig(GRID.map((o) => ({ ...o, rows: [{ m: measure(pinCounting(early, o)) }] })), target[2]);
  const test = measure(pinCounting(late, chosen)), unpinned = measure(late);
  const verdicts = verdicts5({ chosen, heldOut: { ks: test.ks, numberVariance: test.nv, minPeakOverBg: test.minPeakOverBg }, unpinned: { numberVariance: unpinned.nv }, gueNumberVariance: target, testAuc: test.auc });
  return { chosen: { W: chosen.W, gamma: chosen.gamma }, target: target[2], test, unpinned, verdicts };
});
return { GRID, events, gauge, rigidity };
})();

// ── src/calendar.mjs
const M41 = (() => {
// calendar.mjs — the hands of the calendar: which hour it was, which weekday, which day of the month, which month. They are
// read off the date itself, so a month is as long as it is. A hand is tried only when the earlier window sees it go round
// often enough to be learned from.
//   hands(ms, unit, size, rule) → [{ name, bins, at }]: at is the place of the hand at every move, bins how many it has.
//                                 size is how many of the moves are the earlier window's
const { calm } = M12;

const HOUR = 3600000, DAY = 24 * HOUR, YEAR = 365.25 * DAY, date = (ms) => new Date(ms);
const HANDS = Object.freeze([
  { name: 'minute', bins: 60, turn: HOUR, units: ['second', 'minute'], of: (ms) => date(ms).getUTCMinutes() },
  { name: 'hour', bins: 24, turn: DAY, units: ['second', 'minute', 'hour'], of: (ms) => date(ms).getUTCHours() },
  { name: 'weekday', bins: 7, turn: 7 * DAY, units: ['minute', 'hour', 'day'], of: (ms) => (date(ms).getUTCDay() + 6) % 7 },     // Monday first
  { name: 'monthday', bins: 31, turn: YEAR / 12, units: ['day'], of: (ms) => date(ms).getUTCDate() - 1 },
  { name: 'month', bins: 12, turn: YEAR, units: ['day', 'week', 'month'], of: (ms) => date(ms).getUTCMonth() },
  { name: 'quarter', bins: 4, turn: YEAR, units: ['quarter'], of: (ms) => Math.floor(date(ms).getUTCMonth() / 3) },
].map(Object.freeze));

const hands = calm((ms, unit, size, rule) => {
  const seen = ms[size - 1] - ms[0];
  return HANDS.filter((h) => h.units.includes(unit) && seen >= rule.cycles * h.turn).map((h) => ({ name: h.name, bins: h.bins, at: ms.map(h.of) }));
});
return { HANDS, hands };
})();

// ── src/even.mjs
const M42 = (() => {
// even.mjs — the rigidity layer, rebuilt. Round one let the engine's pin move a market's points, and the calendar lost its
// beat with them. Here every move stays where the market put it. The pin's stretch is read as a pace, how quiet the market
// was just then, and each move's size is weighed by it. The calendar's own shape is lifted out before the pin runs, so the
// pin cannot take it for drift, and it is all still there afterwards.
//   shapes(a, hands)     → for each hand, how big the moves at each of its places are against the usual move (1 is usual),
//                          measured on what the hands before it left
//   lift(a, hands, by)   → the sizes a with the shapes of by (a itself, if by is left out) taken out of them
//   pace(a, pin)         → { pace, clock }: how far the engine's pin stretches the time around each move, and the ticks of
//                          the evened clock, to ten digits: they are counted next, and two machines that differ in the
//                          sixteenth must not count a tick on the edge of a window two ways
//   own(a, hands)        → the ticks of the market's own clock, with nothing done to it but the calendar's shape lifted out
//   average(a, wide)     → the pin's strong rival in its place, what any desk would do first: each move against the mean of
//                          the moves within wide of it, on both sides. It has no clock
//   even(a, hands, pin)  → { a, clock, pace }: the sizes with the busy and quiet spells weighed out of them. pin is a
//                          setting of the pin { W, gamma }, or of its rival { wide }, or null, which changes nothing
//   spread(clock)        → how unevenly the clock ticks: the variance of its count over twenty ticks (0 a metronome, 20 chance)
//   apart(one, other)    → how far apart two clocks' laws of spacing are: the widest gap between the two (0 the same, 1 disjoint)
const { pinCounting } = M37;
const { numberVariance } = M38;
const { events } = M40;
const { calm } = M12;

const SPAN = 20, LOOKS = 300, FLOOR = 0.2;                              // FLOOR: no place of a hand is taken to be quieter than a fifth of usual
const mean = (l) => l.reduce((s, x) => s + x, 0) / l.length, settled = (x) => Number(x.toPrecision(10));

const shapes = calm((a, hands) => {
  let rest = Array.from(a);
  return hands.map((h) => {
    const whole = mean(rest), sum = new Array(h.bins).fill(0), count = new Array(h.bins).fill(0);
    rest.forEach((x, j) => { sum[h.at[j]] += x; count[h.at[j]]++; });
    const shape = sum.map((s, b) => (count[b] >= 2 ? s / count[b] / whole : 1));
    rest = rest.map((x, j) => x / Math.max(FLOOR, shape[h.at[j]]));
    return shape;
  });
});

const lift = calm((a, hands, by = a) => { const own = shapes(by, hands); return a.map((x, j) => hands.reduce((r, h, k) => r / Math.max(FLOOR, own[k][h.at[j]]), x)); });

const tick = (a) => events(a.map((_, j) => j), a, 1);
const own = calm((a, hands) => tick(lift(a, hands)).map(settled));

const pace = calm((a, pin) => {
  const ticks = tick(a), clock = pinCounting(ticks, pin);
  const stretch = ticks.slice(1).map((t, i) => (t - ticks[i]) / (clock[i + 1] - clock[i])), middle = ticks.slice(1).map((t, i) => (t + ticks[i]) / 2);
  let i = 0;
  return { clock: Array.from(clock, settled), pace: a.map((_, j) => {
    const at = j - 0.5;                                                         // a move fills the bar that ends at its own row
    while (i !== middle.length - 2 && Math.sign(at - middle[i + 1]) === 1) i++;
    const f = Math.min(1, Math.max(0, (at - middle[i]) / (middle[i + 1] - middle[i])));
    return stretch[i] + f * (stretch[i + 1] - stretch[i]);
  }) };
});

const average = calm((a, wide) => {
  const upTo = [0], usual = mean(a);
  for (const x of a) upTo.push(upTo[upTo.length - 1] + x);
  return { clock: null, pace: a.map((_, j) => {
    const from = Math.max(0, j - wide), to = Math.min(a.length, j + wide + 1), here = (upTo[to] - upTo[from]) / (to - from);
    return here > 0 ? usual / here : 1;
  }) };
});

const even = calm((a, hands, pin) => {
  if (pin === null) return { a, clock: null, pace: null };
  const go = (sizes) => (pin.wide ? average(sizes, pin.wide) : pace(sizes, pin));
  const first = go(lift(a, hands)), again = go(lift(a, hands, a.map((x, j) => x * first.pace[j])));   // the second time round the calendar's shape is read with the spells already out
  return { a: a.map((x, j) => x * again.pace[j]), clock: again.clock, pace: again.pace };
});

const spread = calm((clock) => numberVariance(clock, SPAN, LOOKS));

const apart = calm((one, other) => {
  const law = (clock) => { const g = clock.slice(1).map((t, i) => t - clock[i]), m = mean(g); return Float64Array.from(g, (x) => x / m).sort(); };
  const A = law(one), B = law(other);
  let i = 0, j = 0, widest = 0;
  for (const next of Float64Array.from([...A, ...B]).sort()) {
    while (A[i] === next) i++;
    while (B[j] === next) j++;
    widest = Math.max(widest, Math.abs(i / A.length - j / B.length));
  }
  return widest;
});
return { SPAN, shapes, lift, own, pace, average, even, spread, apart };
})();

// ── src/pulse.mjs
const M43 = (() => {
// pulse.mjs — when it moves. The spectrum says which way a series is due to go; this says when it moves most. The earlier
// window teaches each hand of the calendar the shape of the sizes round it, with the busy and quiet spells weighed out by
// the rebuilt layer (even.mjs); the shapes are carried over the wall, unchanged; and they are tried in the later window
// against the same strong copies the peaks face, by the same judge.
//   lay(shapes, hands)              → each hand's shape laid along the moves, about its mean and at unit length
//   meet(rows, a)                   → how far the sizes a move with each row: a correlation, 1 all the way, 0 not at all
//   crossed(a, hands, pin)          → how well each half of the earlier window foretells the other, hand by hand
//   choose(a, hands, pins)          → { pin, none, tried }: every setting of the pin tried on the earlier window alone
//   pick(none, tried, half)         → the pin that table picks: a setting that costs any hand more than one standard error
//                                     of what it carries with no pin is out; of the rest the evenest clock wins; if none is
//                                     left there is no pin
//   rival(a, hands)                 → the running average whose halves foretell each other best
//   open(series, job, rule, fixed)  → the pulse of a job, ready for its trial, or null when there is no calendar to try.
//                                     fixed holds the layer at one setting of the pin or of its rival, or at null. own is
//                                     how the market's own clock ticks in the two windows, clocks how the evened one does
//   sheet(P, name, from, to, rule)  → copies from..to-1 of one kind, met by every hand
//   foretells(living)               → how much of the later sizes' variance those hands foretell between them
//   close(P, sheets, rule)          → { hands: [{ name, shape, later, carried, trial, alive }], crowds, alive, share }
//   quick(P, rule)                  → which hands live, found with fewer copies: a hand that rule.hint of the first
//                                     rule.first copies of any kind reach is dead there and then
const { GRID } = M40;
const { hands: find } = M41;
const { shapes, even, own, spread, apart } = M42;
const { kinds, copier } = M25;
const { draw, crowd, against } = M27;
const { judge } = M35;
const { sig } = M13;
const { calm } = M12;

const WIDTHS = Object.freeze([1, 2, 3, 5, 10, 20, 50]);
const mean = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const cut = calm((hands, from, to) => hands.map((h) => ({ ...h, at: h.at.slice(from, to) })));

const lay = calm((shape, hands) => hands.map((h, k) => {
  const row = h.at.map((b) => shape[k][b]), m = mean(row), long = Math.sqrt(row.reduce((s, x) => s + (x - m) ** 2, 0));
  return row.every((x) => x === row[0]) ? new Float64Array(row.length) : Float64Array.from(row, (x) => (x - m) / long);
}));

const meet = calm((rows, a) => {
  const n = a.length;
  if (a.every((x) => x === a[0])) return rows.map(() => 0);                    // sizes that never differ move with nothing
  let sum = 0, square = 0;
  for (let j = 0; j !== n; j++) { sum += a[j]; square += a[j] * a[j]; }
  const long = Math.sqrt(square - (sum * sum) / n);
  return rows.map((row) => { let s = 0; for (let j = 0; j !== n; j++) s += row[j] * a[j]; return s / long; });
});

const crossed = calm((a, hands, pin) => {
  const h = a.length / 2, half = [0, h].map((from) => { const own = cut(hands, from, from + h); return { own, ...even(a.slice(from, from + h), own, pin) }; });
  const way = (from, to) => meet(lay(shapes(from.a, from.own), to.own), to.a), there = way(half[0], half[1]), back = way(half[1], half[0]);
  return there.map((r, k) => sig((r + back[k]) / 2));
});

const pick = calm((none, tried, half) => {
  const keeps = (t) => t.halves.every((r, k) => Math.max(0, r) >= Math.max(0, none[k]) - 1 / Math.sqrt(half));
  const best = tried.filter(keeps).reduce((top, t) => (top === null || t.spread < top.spread ? t : top), null);
  return best === null ? null : { W: best.W, gamma: best.gamma };
});

const fits = (reach, half) => 4 * reach + 2 < half;                            // twice the engine's own need, in half a window
const choose = calm((a, hands, pins) => {
  const half = a.length / 2, none = crossed(a, hands, null), tried = pins.filter((pin) => fits(pin.W, half)).map((pin) => ({ ...pin, halves: crossed(a, hands, pin), spread: sig(spread(even(a, hands, pin).clock)) }));
  return { pin: pick(none, tried, half), none, tried };
});

const rival = calm((a, hands) => {
  const worth = (wide) => crossed(a, hands, { wide }).reduce((s, r) => s + Math.max(0, r) ** 2, 0);
  return WIDTHS.filter((wide) => fits(wide, a.length / 2)).map((wide) => ({ wide, worth: worth(wide) })).reduce((top, t) => (t.worth > top.worth ? t : top)).wide;
});

const beside = (one, other) => (one === null ? null : { early: spread(one), late: spread(other), apart: apart(one, other) });
const open = calm((series, job, rule, fixed) => {
  const n = job.size, all = find(job.at.map((row) => series.ms[row]), job.unit, n, rule);
  if (all.length === 0) return null;
  const early = cut(all, 0, n), late = cut(all, n, 2 * n), was = job.early.v.map(Math.abs), is = job.late.v.map(Math.abs);
  const chosen = fixed === undefined ? choose(was, early, GRID) : { pin: fixed, none: [], tried: [] }, A = even(was, early, chosen.pin), B = even(is, late, chosen.pin), learned = shapes(A.a, early), arrived = shapes(B.a, late), rows = lay(learned, late);
  return {
    hands: all.map((h, k) => ({ name: h.name, shape: learned[k], later: arrived[k] })), chosen, parts: job.parts, size: n, act: is, late, rows, carried: meet(rows, B.a).map(sig),
    own: beside(own(was, early), own(is, late)), clocks: beside(A.clock, B.clock),
  };
});

const sheet = calm((P, name, from, to, rule) => {
  const m = mean(P.act), copy = copier(P.act.map((x) => x - m), P.parts, rule.seed + 2, rule.rounds);
  const through = (b) => even(Array.from(copy(name, b), (x) => Math.max(0, x + m)), P.late, P.chosen.pin).a;   // a copy goes through the layer as the data did: what the layer leaves behind in noise is in both
  return draw((a) => meet(P.rows, a), through, from, to);
});

const foretells = calm((living) => sig(living.reduce((s, h) => s + h.carried ** 2, 0)));
const close = calm((P, sheets, rule) => {
  const crowds = Object.fromEntries(kinds(P.size).map((name) => [name, crowd(sheets[name])])), hands = judge(P.hands.map((h, k) => ({ ...h, carried: P.carried[k] })), crowds, rule.alpha), living = hands.filter((h) => h.alive);
  return { hands, crowds, alive: living.length, share: foretells(living) };
});

const quick = calm((P, rule) => {
  let standing = P.hands.map(() => true);
  for (const draws of [rule.first, rule.beats]) {
    for (const name of kinds(P.size).reverse()) {
      if (!standing.includes(true)) return standing;
      const t = against(P.carried, crowd(sheet(P, name, 0, draws, rule)), rule.alpha);
      standing = standing.map((up, k) => up && (draws === rule.beats ? t[k].p <= rule.alpha : t[k].reached < rule.hint));
    }
  }
  return standing;
});
return { WIDTHS, cut, lay, meet, crossed, pick, choose, rival, open, sheet, foretells, close, quick };
})();

// ── src/receipt2.mjs
const M44 = (() => {
// receipt2.mjs — round two's receipt: everything round one's holds, and the pulse. Round one's sealed run altered 88,112
// digits and two got through, both in the name written beside the signature, which was under neither hash. Here the
// signature is made over that name and over the key as well as over the hash, so there is nothing in the file that nobody
// signed; and a receipt is checked as the text it was saved as, so there is nothing in it that nobody looked at.
//   second(body, P, R)         → round one's body as round two's, with the pulse P and its trial R when there is one
//   sign(receipt, seed)        → the sealed receipt (round one's seal), signed with the key that 32-byte seed makes
//   derive(receipt)            → what is wrong with what it decides, as [text]; [] when all of it follows
//   bare(text)                 → the text without the white space between its fields, which means nothing. All the rest does
//   verify(text, { signer })   → { receipt, valid, why, signer, checks }: the checks in turn, stopping at the first that fails
const { canon, sha256 } = M0;
const { ML_DSA_44 } = M1;
const { seal, signer, derive: before } = M36;
const { judge } = M35;
const { pick, foretells } = M43;
const { HANDS } = M41;
const { sig } = M13;
const { calm } = M12;

const VERSION = 'alpha-sieve/2';
const LABEL = 'ML-DSA-44', BINS = Object.fromEntries(HANDS.map((h) => [h.name, h.bins]));

const short = (clocks) => (clocks === null ? null : Object.fromEntries(Object.entries(clocks).map(([k, x]) => [k, sig(x)])));
const beat = (P, R) => ({
  pin: P.chosen.pin, none: P.chosen.none, tried: P.chosen.tried, own: short(P.own), clocks: short(P.clocks),
  hands: R.hands.map((h) => ({ ...h, shape: h.shape.map(sig), later: h.later.map(sig) })), nulls: R.crowds, alive: R.alive, share: R.share,
});
const second = calm((body, P, R) => ({ ...body, v: VERSION, ...(P ? { pulse: beat(P, R) } : {}) }));

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const bytes = (text) => Uint8Array.from(text.match(/../g), (h) => parseInt(h, 16));
const CONTEXT = { context: new TextEncoder().encode(VERSION) }, message = (r) => new TextEncoder().encode(`receipt ${r.receiptHash} signed ${r.signature.by} by ${r.signature.key}`);

const sign = calm((receipt, seed) => {
  const key = ML_DSA_44.keygen(seed), signature = { by: LABEL, key: hex(key.publicKey) };
  return { ...receipt, signature: { ...signature, value: hex(ML_DSA_44.sign(message({ ...receipt, signature }), key.secretKey, { ...CONTEXT, extraEntropy: false })) } };
});

const same = (a, b) => canon(a) === canon(b);
const derive = calm((r) => {
  const wrong = before(r), p = r.pulse, check = (ok, text) => { if (!ok) wrong.push(text); };
  if (p === undefined) return wrong;
  const again = judge(p.hands, p.nulls, r.rules.alpha), living = p.hands.filter((h) => h.alive);
  check(p.hands.every((h) => h.shape.length === BINS[h.name] && h.later.length === BINS[h.name]), 'a hand of the calendar has the wrong number of places');
  check(Object.values(p.nulls).every((c) => c.tallest.length === r.rules.beats), 'the calendar was tried against the wrong number of copies');
  check(same(pick(p.none, p.tried, r.windows.moves / 2), p.pin), 'the pin is not the one its own table picks');
  check(same(again, p.hands), 'a hand of the calendar does not get this trial from these copies');
  check(p.alive === living.length && p.share === foretells(living), 'what the calendar foretells is not what its living hands add up to');
  return wrong;
});

const parsed = calm((text) => JSON.parse(text));
const bare = calm((text) => text.replace(/("[^"\\]*(?:\\.[^"\\]*)*")|\s+/g, '$1'));

const verify = calm((text, expect = {}) => {
  const receipt = parsed(text), r = receipt === null || typeof receipt !== 'object' ? {} : receipt, checks = [], step = (name, f) => {
    if (checks.some((c) => !c.ok)) return;
    let why;
    try { why = f(); } catch { why = 'it cannot be read'; }
    checks.push({ name, ok: why === null, why });
  };
  step('form', () => (r.v === VERSION && ['series', 'filing'].includes(r.kind) ? null : 'this is not a receipt from round two of Alpha Sieve'));
  step('written once', () => (bare(text) === JSON.stringify(r) ? null : 'something in the file is there twice, or is not written the way the receipt was saved'));
  step('hashes', () => { const { derivationHash, receiptHash, signature, ...body } = r, again = seal(body); return again.derivationHash === derivationHash && again.receiptHash === receiptHash ? null : 'something in the receipt has been changed'; });
  step('signature', () => { const { by, key, value } = r.signature; return by === LABEL && same(r.signature, { by, key, value }) && ML_DSA_44.verify(bytes(value), message(r), bytes(key), CONTEXT) && hex(bytes(key)) === key && hex(bytes(value)) === value ? null : 'the signature does not belong to this receipt'; });
  if (expect.signer) step('signer', () => (signer(r) === expect.signer ? null : `signed by ${signer(r)}, not by ${expect.signer}`));
  step('derivation', () => derive(r)[0] ?? null);
  const bad = checks.find((c) => !c.ok);
  return { receipt, valid: bad === undefined, why: bad === undefined ? null : `${bad.name}: ${bad.why}`, signer: checks[0].ok ? signer(r) : null, checks };
});
return { VERSION, second, sign, derive, bare, verify };
})();

// ── src/size.mjs
const M45 = (() => {
// size.mjs — what was promised, and how much of it came. The earlier window gives every cycle a size, and round two's sealed
// run held the later window to that size as it stood. On the US Treasury's cash a quarter of it came. The balance had grown,
// so every move of it was a third of what it had been, the cycles' with the rest. What the earlier window can promise is how
// much of its market's movement a cycle is; so it is measured in each window's own usual move.
//   usual(v)                  → a window's usual move: the mean size of its moves about their mean
//   promise(job, came)        → { early, late, arrived }: the usual move in each window, and how much of the promised size came
//                               once the later one is allowed for: 1 is all of it. came is that as it stood, or null when
//                               nothing lives
//   sized(body, job)          → the body of a receipt with its promise in it. A refusal promises nothing
//   follows(receipt)          → true when what arrived is what the receipt's own numbers make it. A receipt made before this
//                               was measured has nothing to follow from
const { sig } = M13;
const { calm } = M12;

const usual = calm((v) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return sig(v.reduce((s, x) => s + Math.abs(x - m), 0) / v.length); });
const met = (came, early, late) => (came === null ? null : sig((came * early) / late));
const promise = calm((job, came) => { const early = usual(job.early.v), late = usual(job.late.v); return { early, late, arrived: met(came, early, late) }; });
const sized = calm((body, job) => (body.forward ? { ...body, size: promise(job, body.forward.arrived) } : body));
const follows = calm(({ size, forward }) => size === undefined || size.arrived === met(forward.arrived, size.early, size.late));
return { usual, promise, sized, follows };
})();

// ── src/strict.mjs
const M46 = (() => {
// strict.mjs — the check the page, the replay and verify.mjs make on a receipt, whichever round it is from: the sealed
// verifier of its own round first, and then what the sealed runs found those two did not ask.
//   strict(text, { signer }) → { receipt, valid, why, signer, checks }. After round two's sealed verifier:
//     size              how much of the promised size arrived is what the two usual moves beside it make it
//   after round one's, whose sealed run found (ruling 11) that the name written beside its signature is under neither hash, so
//   that a digit changed in it was accepted, and a note added there would have been too:
//     signature label   the signature is marked ML-DSA-44, and carries its key, its value and nothing else
//     written once      no field is in the file twice, and nothing in it is written any way but the receipt's own
const { verify } = M36;
const { VERSION, bare, verify: second } = M44;
const { follows } = M45;
const { calm } = M12;

const LABEL = 'ML-DSA-44';
const parsed = calm((text) => JSON.parse(text));

const strict = calm((text, expect) => {
  const receipt = parsed(text), two = receipt !== null && receipt.v === VERSION, sealed = two ? second(text, expect) : verify(receipt, expect), checks = [...sealed.checks];
  const step = (name, f, why) => { if (checks.every((c) => c.ok)) { const ok = f(); checks.push({ name, ok, why: ok ? null : why }); } };
  if (two) step('size', () => follows(receipt), 'how much arrived is not what the two usual moves make it');
  else {
    step('signature label', () => receipt.signature.by === LABEL && Object.keys(receipt.signature).length === 3, 'the signature is marked as something it is not, or carries a note that nobody signed');
    step('written once', () => bare(text) === JSON.stringify(receipt), 'something in the file is there twice, or is not written the way the receipt was saved');
  }
  const bad = checks.find((c) => !c.ok);
  return { receipt, valid: bad === undefined, why: bad === undefined ? null : `${bad.name}: ${bad.why}`, signer: sealed.signer, checks };
});
return { strict };
})();

// ── src/table.mjs
const M47 = (() => {
// table.mjs — any delimited text file as a table: commas, semicolons, tabs, bars or runs of spaces; quoted cells; notes
// above the header; a decimal comma where the file uses one.
//   table(text)          → { header: [names], rows: [[cells]], comma } or null when there is no table in it
//   number(cell, comma)  → the number in a cell, or NaN: 1,234.5 · 1.234,5 · (12.3) · $4 · 5% · 1e-3
const { calm } = M12;

const MARKS = ['|', '\t', ';', ','];                                          // on a tie the comma gives way: it may be a decimal one

const cells = calm((line, mark) => {
  if (mark === ' ') return line.trim().split(/\s+/);
  const out = [];
  let cell = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (quoted && line[i + 1] === '"') { cell += c; i++; } else quoted = !quoted; } else if (c === mark && !quoted) { out.push(cell.trim()); cell = ''; } else cell += c;
  }
  return [...out, cell.trim()];
});

/** number(cell, comma): comma true when the file writes one and a half as 1,5 */
const number = calm((cell, comma) => {
  const bare = cell.replace(/[\s$£€¥%]/g, ''), plain = comma ? bare.replace(/\./g, '').replace(',', '.') : bare.replace(/,(?=\d{3}(?:\D|$))/g, ''), m = /^\((.+)\)$/.exec(plain);
  const text = m ? `-${m[1]}` : plain;
  return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(text) ? Number(text) : NaN;
});

const most = (counts) => { const seen = new Map(); for (const c of counts) seen.set(c, (seen.get(c) || 0) + 1); return [...seen].reduce((a, b) => (b[1] > a[1] ? b : a)); };

const table = calm((text) => {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).filter((l) => l.trim() !== '' && !l.startsWith('#')), some = lines.slice(0, 200);
  if (lines.length < 2) return null;
  let mark = ' ', best = 0;
  for (const m of MARKS) { const [width, times] = most(some.map((l) => cells(l, m).length)); if (width > 1 && times > best) { best = times; mark = m; } }
  const all = lines.map((l) => cells(l, mark)), [width] = most(all.map((r) => r.length)), comma = mark !== ',' && all.some((r) => r.some((c) => /^-?\d+,\d+$/.test(c))) && !all.some((r) => r.some((c) => /^-?\d+\.\d+$/.test(c)));
  const holds = (r) => r.length === width && r.some((c) => !Number.isNaN(number(c, comma))), start = all.findIndex((r, i) => holds(r) && holds(all[Math.min(i + 1, all.length - 1)]));
  if (start < 0) return null;
  const top = /^title$/i.test(all[0][0]) ? all[0] : all[start - 1] || [], above = all[start].map((_, i) => (top.length === width && top[i] !== '' ? top[i] : `column ${i + 1}`));   // a statistics office names the series on its first line
  return { header: above, rows: all.slice(start).filter((r) => r.length === width), comma };
});
return { cells, number, table };
})();

// ── src/when.mjs
const M48 = (() => {
// when.mjs — reading a column of dates the way the file's author wrote them. The whole column is read under one
// pattern: the first that fits every filled cell. Day-first and month-first are settled by the column itself (a 25 can
// only be a day; failing that, the reading that keeps time moving one way, then the one with the more even spacing).
//   when(cells, named) → { how, ms: [milliseconds UTC, or null for an empty cell] }, or null when it is not a column of dates
//     named: the heading says it is a date, so bare numbers (a year, 20240131, seconds since 1970) may be read as one
const { calm } = M12;

const MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec';
const month = (word) => MONTHS.indexOf(word.slice(0, 3).toLowerCase()) / 3;
const CLOCK = String.raw`(?:(?:T|,? +)(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)? ?(am|pm)?(?: ?(z|utc|gmt|[+-]\d{2}:?\d{2}))?)?`;
const year = (text) => (text.length === 2 ? (Number(text) < 70 ? 2000 : 1900) + Number(text) : Number(text));

function at(y, m, d, clock) {
  const [h = 0, min = 0, s = 0, part = 0, half = '', zone = ''] = clock, day = Date.UTC(y, m, d), back = new Date(day);
  if (back.getUTCMonth() !== m || back.getUTCDate() !== Number(d)) return NaN;  // the 31st of February
  const hour = half ? (Number(h) % 12) + (half.toLowerCase() === 'pm' ? 12 : 0) : Number(h), z = /([+-])(\d{2}):?(\d{2})/.exec(zone);
  return day + hour * 3600000 + min * 60000 + s * 1000 + Math.floor(Number(`0.${part}`) * 1000) - (z ? Number(`${z[1]}1`) * (z[2] * 3600000 + z[3] * 60000) : 0);
}

const rule = (how, pattern, read, bare = false) => ({ how, pattern: new RegExp(`^${pattern}$`, 'i'), read, bare });
const THREE = String.raw`(\d{1,2})[-/ ](\d{1,2})[-/ ](\d{4}|\d{2})`, DOTTED = String.raw`(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})`;
const PATTERNS = [
  rule('year, month, day', String.raw`(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})${CLOCK}`, ([y, m, d, ...c]) => at(year(y), m - 1, d, c)),
  rule('day.month.year', DOTTED + CLOCK, ([d, m, y, ...c]) => at(year(y), m - 1, d, c)),
  rule('month, day, year', THREE + CLOCK, ([m, d, y, ...c]) => at(year(y), m - 1, d, c)),
  rule('day, month, year', THREE + CLOCK, ([d, m, y, ...c]) => at(year(y), m - 1, d, c)),
  rule('day, month name, year', String.raw`(\d{1,2})[- ]([a-z]{3})[a-z]*[-, ]+(\d{4}|\d{2})${CLOCK}`, ([d, m, y, ...c]) => at(year(y), month(m), d, c)),
  rule('month name, day, year', String.raw`([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})${CLOCK}`, ([m, d, y, ...c]) => at(year(y), month(m), d, c)),
  rule('year, month', String.raw`(\d{4})[-/ ](\d{1,2})`, ([y, m]) => at(year(y), m - 1, 1, [])),
  rule('year, month name', String.raw`(\d{4})[- ]([a-z]{3})[a-z]*`, ([y, m]) => at(year(y), month(m), 1, [])),
  rule('month name, year', String.raw`([a-z]{3})[a-z]*[- ](\d{4}|\d{2})`, ([m, y]) => at(year(y), month(m), 1, [])),
  rule('year, quarter', String.raw`(\d{4})[- ]?q([1-4])`, ([y, q]) => at(year(y), 3 * q - 3, 1, [])),
  rule('quarter, year', String.raw`q([1-4])[- ]?(\d{4})`, ([q, y]) => at(year(y), 3 * q - 3, 1, [])),
  rule('yyyymmdd', String.raw`((?:19|20)\d{2})(\d{2})(\d{2})`, ([y, m, d]) => at(year(y), m - 1, d, []), true),
  rule('yyyymm', String.raw`((?:19|20)\d{2})(\d{2})`, ([y, m]) => at(year(y), m - 1, 1, []), true),
  rule('year', String.raw`(1[6-9]\d{2}|20\d{2})`, ([y]) => at(year(y), 0, 1, []), true),
  rule('seconds since 1970', String.raw`(\d{9,10}(?:\.\d+)?)`, ([s]) => Math.round(s * 1000), true),
  rule('milliseconds since 1970', String.raw`(\d{12,13})`, ([s]) => Number(s), true),
  rule('microseconds since 1970', String.raw`(\d{15,16})`, ([s]) => Math.floor(s / 1000), true),
  rule('nanoseconds since 1970', String.raw`(\d{18,19})`, ([s]) => Math.floor(s / 1000000), true),
];

/** turns(ms) → how many runs in one direction time falls into: one, in a file that is in order either way up */
const turns = (ms) => { let way = 0, runs = 0; ms.slice(1).forEach((x, i) => { const d = Math.sign(x - ms[i]); if (d !== 0 && d !== way) { way = d; runs++; } }); return runs; };
/** ragged(ms) → the widest gap over the usual one: a month read as a day leaves a hole at every year's end */
const ragged = (ms) => { const g = Float64Array.from(ms.slice(1), (x, i) => Math.abs(x - ms[i])).sort(); return g[g.length - 1] / g[g.length >> 1] || 0; };

const when = calm((cells, named) => {
  const filled = cells.filter((c) => c !== '');
  if (filled.length === 0) return null;
  const fits = [];
  for (const p of PATTERNS) {
    if (p.bare && !named) continue;
    const ms = filled.map((c) => { const m = p.pattern.exec(c); return m ? p.read(m.slice(1)) : NaN; });
    if (!ms.some(Number.isNaN)) fits.push({ how: p.how, ms, turns: turns(ms), ragged: ragged(ms) });
  }
  if (fits.length === 0) return null;
  const best = fits.reduce((a, b) => ((b.turns - a.turns || b.ragged - a.ragged) < 0 ? b : a));
  let i = 0;
  return { how: best.how, ms: cells.map((c) => (c === '' ? null : best.ms[i++])) };
});
return { PATTERNS, when };
})();

// ── src/series.mjs
const M49 = (() => {
// series.mjs — what the stranger dropped, as one series: which column is time, which is the price, whether there is
// volume and a side, and, when the file is ticks, the bars they make.
//   series(text, name, choice) → { ok, name, column, columns, dates, ms, values, volume, side, how, rows, skipped, bar }
//                                or { ok: false, why }
//     choice.column  the column to read (a name from columns); choice.how 'log' | 'diff' | 'asis'
const { table, number } = M47;
const { when } = M48;
const { calm } = M12;

const TIME = /date|time|period|month|quarter|year|stamp|day|week/i, VOLUME = /vol|qty|quantity|size|amount/i, SIDE = /side|direction|aggressor|taker|maker/i;
const PRICE = [/^(adj|adjusted)?[ _.]*close/i, /close|settle|last/i, /price|mid|rate|yield|value|index/i], RETURN = /\bret\b|returns?\b|\bchg\b|change/i;
const SIGNS = { buy: 1, b: 1, bid: 1, 1: 1, '+1': 1, up: 1, sell: -1, s: -1, ask: -1, '-1': -1, down: -1 };
const no = (why) => ({ ok: false, why });

/** BARS: seconds. A tick file is read in the shortest bar that, at least half the time, is followed straight on by another */
const BARS = [1, 5, 15, 30, 60, 300, 900, 1800, 3600, 14400, 86400];
const bars = calm((ms, values, volume, side) => {
  const made = (seconds) => {
    const out = new Map();
    ms.forEach((t, i) => {
      const slot = Math.floor(t / (1000 * seconds)), size = volume ? volume[i] : 1, tick = side ? side[i] : Math.sign(i === 0 ? 0 : values[i] - values[i - 1]);
      const bar = out.get(slot) || { ms: slot * 1000 * seconds, value: 0, volume: 0, net: 0 };
      bar.value = values[i]; bar.volume += size; bar.net += tick * size; out.set(slot, bar);
    });
    const list = [...out.values()], runs = list.filter((b, i) => i !== 0 && b.ms - list[i - 1].ms === 1000 * seconds).length;
    return { seconds, list, steady: runs * 2 >= list.length };
  };
  let best = null;
  for (const seconds of BARS) { best = made(seconds); if (best.steady) break; }
  return { seconds: best.seconds, ms: best.list.map((b) => b.ms), values: best.list.map((b) => b.value), volume: best.list.map((b) => b.volume), side: best.list.map((b) => b.net / (b.volume || 1)) };
});

const usual = (ms) => { const s = Float64Array.from(ms.slice(1), (x, i) => x - ms[i]).sort(); return s[s.length >> 1]; };

const series = calm((text, name, choice = {}) => {
  const t = typeof text === 'string' ? table(text) : null;
  if (t === null) return no('no table of numbers was found in this file');
  const col = (k) => t.rows.map((r) => r[k]), share = (k) => col(k).filter((c) => !Number.isNaN(number(c, t.comma))).length / t.rows.length;
  let clock = null;
  const timeAt = t.header.length === 1 ? -1 : t.header.findIndex((h, k) => { clock = when(col(k), k === 0 || TIME.test(h)); return clock !== null; });   // a lone column is the numbers
  const beside = timeAt + 1, hours = col(beside), second = timeAt >= 0 && hours.every((c) => /^\d{1,2}:\d{2}/.test(c)) ? beside : -1;
  if (second >= 1) clock = when(col(timeAt).map((c, i) => `${c} ${hours[i]}`), true);
  if (second >= 1 && clock === null) return no(`the times of day in the column “${t.header[second]}” could not be read`);
  const find = (test) => t.header.findIndex((h, k) => k !== timeAt && k !== second && test.test(h) && share(k) > 0.5), volumeAt = find(VOLUME), sideAt = t.header.findIndex((h) => SIDE.test(h));
  const numeric = t.header.map((_, k) => k).filter((k) => k !== timeAt && k !== second && k !== volumeAt && k !== sideAt && share(k) > 0.5);
  if (numeric.length === 0) return no('no column of numbers was found beside the dates');
  const named = numeric.find((k) => t.header[k] === choice.column), guess = PRICE.map((p) => numeric.find((k) => p.test(t.header[k]))).find((k) => k !== undefined), at = named ?? guess ?? numeric[0];
  const all = t.rows.map((r, i) => ({ ms: clock === null ? null : clock.ms[i], value: number(r[at], t.comma), volume: volumeAt < 0 ? 1 : number(r[volumeAt], t.comma), side: sideAt < 0 ? 0 : SIGNS[r[sideAt].toLowerCase()] ?? 0 }));
  const kept = all.filter((r) => !Number.isNaN(r.value) && !Number.isNaN(r.volume) && (clock === null || r.ms !== null));
  if (clock !== null) kept.sort((a, b) => a.ms - b.ms);
  if (kept.length < 2) return no('fewer than two rows hold both a date and a number');
  const pick = (k) => kept.map((r) => r[k]), base = { ok: true, name, column: t.header[at], columns: numeric.map((k) => t.header[k]), dates: clock === null ? null : clock.how, how: choice.how || (RETURN.test(t.header[at]) ? 'asis' : null), rows: t.rows.length, skipped: t.rows.length - kept.length };
  const ms = pick('ms'), values = pick('value'), volume = volumeAt < 0 ? null : pick('volume'), side = sideAt < 0 ? null : pick('side');
  if (clock === null || usual(ms) >= 30000) return { ...base, ms, values, volume, side, bar: null };
  const b = bars(ms, values, volume, side);
  return { ...base, ms: b.ms, values: b.values, volume: b.volume, side: b.side, bar: b.seconds };
});
return { BARS, bars, series };
})();

// ── src/open.mjs
const M50 = (() => {
// open.mjs — the loader, for a file whose only numbers are amounts. Beside a price, a column called volume, amount, size or
// quantity is how much changed hands, and series.mjs keeps it for that. When it is all there is, it is what the file is
// about: the third run's own list has one such file, and it was turned away for having no column of numbers.
//   open(text, name, choice)   → series.mjs's answer, and that column as the series when it is the only one there is
const { series } = M49;
const { table } = M47;
const { calm } = M12;

const VOLUME = /vol|qty|quantity|size|amount/i, PLAIN = 'value';
const open = calm((text, name, choice) => {
  const s = series(text, name, choice);
  if (s === null || s.ok) return s;
  const found = table(text), only = found === null ? undefined : found.header.find((h) => VOLUME.test(h));
  if (only === undefined) return s;
  const again = series(text.replace(only, PLAIN), name, { ...choice, column: PLAIN });
  return again.ok ? { ...again, column: only, columns: [only] } : s;
});
return { open };
})();

// ── src/apart.mjs
const M51 = (() => {
// apart.mjs — a file as a stranger has it, laid out as the series reader wants it: one row a date, one column a series.
// Offices and banks put several series into one column, years over quarters over months, the hour beside the date, or the
// dates across the page. Read as it stands, such a file gives a series that never was, and its reading looks like any other.
//   open(text, name, choice)  → open.mjs's answer, with laid: null when the file stood right already, or { way, held, kinds }:
//                               its columns are the series the file holds, and the one with the most numbers is read first
//   apart(text)               → { way, how, head, kinds, held: [{ label, kind, rows }] } or null for a file that stands right
//     way 'apart' several series in one column · 'across' a date to a column · 'joined' a date in parts, or a name put right
//         'alone' a column read by itself: it has gaps, or commas between its thousands
const { open: plain } = M50;
const { table, cells, number } = M47;
const { when } = M48;
const { calm } = M12;

const TIME = /date|time|period|month|quarter|year|stamp|day|week/i, CLOCK = /^(date|time|time[ _]?period|timestamp|datetime)$/i, SIDE = /side|direction|aggressor|taker|maker/i, WAY = /^(buy|sell|b|s|bid|ask|up|down|[-+]?1|)$/i, WHO = /symbol|ticker|instrument|isin/i;
const MONTH = /^(month|mon|mm|period|quarter|qtr)$/i, DATE = /^(day|dd)$/i, PART = /hour|period|interval|slot/i, RETURN = /\bret\b|returns?\b|\bchg\b|change/i;
const VOLUME = /vol|qty|quantity|size|amount/i, PRICE = [/^(adj|adjusted)?[ _.]*close/i, /close|settle|last/i, /price|mid|rate|yield|value|index/i];               // as series.mjs has them
const COUNTED = /\b(trades|count|open|high|low|bid|ask)\b/i;
const NONE = /^(n\/?a|n\.a\.|nan|null|none|\.+|:|-+|x|c)?$/i, VALUE = /^(obs_?value|value|valor)$/i;                                                      // how a gap is written; the one column that holds the values
const MARKS = ['|', '\t', ';', ',', ' '], DAY = 86400000, NAMES = 'janfebmaraprmayjunjulaugsepoctnovdec';
/** two numbers are no series, and two dates in a row no heading; a heading stands among the first lines of a file */
const FEW = 3, TOP = 100;
const count = (list) => new Set(list).size, iso = (ms) => new Date(ms).toISOString().replace('T00:00:00.000Z', ''), share = (list, test) => list.filter(test).length / list.length, is = (n) => !Number.isNaN(n), lined = (text) => text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
/** what stands most often in a list, and how often */
const usual = (list) => { const seen = new Map(); for (const x of list) seen.set(x, (seen.get(x) ?? 0) + 1); return [...seen].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]; };
/** a number, whichever way the file writes its decimals */
const figure = (c) => is(number(c, true)) || is(number(c, false));

const first = (y, m) => (m >= 1 && m <= 12 ? Date.UTC(y, m - 1, 1) : NaN), named = (word) => NAMES.indexOf(word.toLowerCase()) / 3 + 1;
const monday = (y, w) => { const d = Date.UTC(y, 0, 4); return d - ((new Date(d).getUTCDay() + 6) % 7) * DAY + (w - 1) * 7 * DAY; };   // the week with 4 January in it is the first
/** how a period is written, what it is, and the day it begins */
const KINDS = [
  ['years', /^(\d{4})$/, (y) => first(y, 1)],
  ['years', /^(\d{4})[-/](\d{4})$/, (y, z) => (z - y === 1 ? first(y, 1) : NaN)],
  ['half-years', /^(\d{4})[- ]?[BHS]([12])$/i, (y, h) => first(y, 6 * h - 5)],
  ['quarters', /^(\d{4})[- ]?Q([1-4])$/i, (y, q) => first(y, 3 * q - 2)],
  ['quarters', /^Q([1-4])[- ]?(\d{4})$/i, (q, y) => first(y, 3 * q - 2)],
  ['months', /^(\d{4})[- ]?M(\d{1,2})$/i, first],
  ['months', /^(\d{4})[-/ ](\d{1,2})$/, first],
  ['months', /^((?:19|20)\d{2})(\d{2})$/, first],
  ['months', /^(\d{4})[- ]([a-z]{3})[a-z]*$/i, (y, m) => first(y, named(m))],
  ['months', /^([a-z]{3})[a-z]*[- ](\d{4})$/i, (m, y) => first(y, named(m))],
  ['weeks', /^(\d{4})[- ]?W(\d{1,2})$/i, monday],
];
const period = (cell) => { for (const [kind, pattern, day] of KINDS) { const m = pattern.exec(cell); if (m !== null) return { kind, ms: day(...m.slice(1)) }; } return null; };
/** when.mjs on a whole column, once: it tries every pattern there is on every cell */
const SEEN = { true: new WeakMap(), false: new WeakMap() }, stamped = (list, sure) => { const seen = SEEN[sure]; if (!seen.has(list)) seen.set(list, when(list, sure)); return seen.get(list); };
/** a year that ends in the next, 2010-11 or 2010/11, all the way down a column: by itself such a cell reads as a month */
const taxed = (c) => c === '' || (/^\d{4}[-/]\d\d$/.test(c) && (c.slice(0, 4) - c.slice(5) + 1) % 100 === 0);
/** dated(cells, sure) → the date of every cell and what kind of period it is, or null when one of them is none. An empty cell has none.
 *  The first cell says at once whether the rest are worth reading */
const dated = (given, sure) => {
  const tax = given.every(taxed), list = tax ? given.map((c) => c.slice(0, 4)) : given, read = (c) => (sure ? period(c) : null), one = list.find((c) => c !== '') ?? '';
  if (read(one) === null && when([one], sure) === null) return null;
  const own = list.map(read), days = stamped(own.find(Boolean) ? list.map((c, i) => (own[i] ? '' : c)) : list, sure) ?? { how: null, ms: [] };
  const all = list.map((c, i) => own[i] ?? (c === '' ? { kind: '', ms: null } : { kind: 'days', ms: days.ms[i] ?? NaN }));
  return all.some((d) => Number.isNaN(d.ms)) ? null : { all, how: days.how, tax };
};
const day = (cell) => cell !== '' && dated([cell], true) !== null;

/** the fewest of these columns that still tell the rows of one date apart; what reads as words is kept before what reads as a code */
const telling = (rows, labels, date) => {
  const apart = (ks) => count(rows.map((r, i) => [date(i), ...ks.map((k) => r[k].replace(/\s+/g, ' '))].join('\n'))) === rows.length, words = (k) => share(rows, (r) => /[a-z]{3}/.test(r[k]));
  if (!apart(labels)) return null;
  let keep = labels;
  for (const k of [...labels].sort((a, b) => words(a) - words(b) || b - a)) { const less = keep.filter((x) => x !== k); if (apart(less)) keep = less; }
  return keep;
};
const gather = (rows, name) => { const out = new Map(); rows.forEach((r, i) => { const k = name(r, i); if (!out.has(k)) out.set(k, []); out.get(k).push(i); }); return [...out.values()]; };

/** the dates stand in one row, a column to each: every row under it is a series */
const across = (all, comma) => {
  const ends = (r) => r.findLastIndex((c) => c !== '') + 1, starts = (r) => r.findIndex((_, k) => dated(r.slice(k, ends(r)), true) !== null);
  const at = all.slice(0, TOP).findIndex((r, j) => { const from = starts(r), below = all.slice(j + 1, j + TOP); return from > 0 && ends(r) - from >= FEW && share(below, (b) => !is(number(b[0], comma))) > 0.5; });
  if (at < 0) return null;
  const top = all[at], from = starts(top), dates = dated(top.slice(from, ends(top)), true).all, rows = all.slice(at + 1), kinds = [...new Set(dates.map((d) => d.kind))];
  const keys = telling(rows, top.slice(0, from).map((_, k) => k), () => ''), name = (r, i) => (keys === null ? `row ${i + 1}` : keys.map((k) => r[k]).join(' · '));
  const ms = [], values = [], held = [];
  rows.forEach((r, i) => kinds.forEach((kind) => {
    const at = []; dates.forEach((d, k) => { const v = number(r[from + k].replace(/^(\S*\d) ?[a-z]{1,3}$/i, '$1'), comma); if (d.kind === kind && is(v)) { at.push(ms.length); ms.push(d.ms); values.push(v); } });
    if (at.length >= FEW) held.push({ label: name(r, i), kind: kinds.length > 1 ? kind : '', at });
  }));
  return { way: 'across', how: kinds.join(' and '), kinds, ms, held, cols: [{ name: 'value', values, said: (i) => String(values[i]) }] };
};

/** the numbers of a column. Beside a semicolon a comma is a decimal one, unless it always has three digits after it and the file shows it is not: a whole number without it, a second comma, a point after it, or its own count of decimals */
const numbers = (list, comma, decimals) => {
  const some = list.filter((c) => c.includes(',')), grouped = comma && some.length !== 0 && some.every((c) => /^[-+]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(c)) && (!['', '3'].includes(decimals) || list.some((c) => /^[-+]?\d{1,3}$/.test(c) || /,.*[,.]/.test(c)));
  return { grouped, values: list.map((c) => number(grouped ? c.replace(/,/g, '') : c, comma && !grouped)) };
};
/** the rows of a table's width that stand over its first one: its names, and whatever else was put there */
const above = (text, [top]) => {
  const same = (r) => r.length === top.length && r.every((c, k) => c === top[k]), over = [];
  for (const l of lined(text).filter((x) => x.trim() !== '' && !x.startsWith('#'))) { const mark = MARKS.find((m) => same(cells(l, m))); if (mark !== undefined) return over.map((x) => cells(x, mark)).filter((r) => r.length === top.length); over.push(l); }
};

/** a file with no names at all, whose rows begin with a year, a month and a day, and then the hour where a day has several */
const christened = ({ header, rows }) => {
  if (!header.every((h, k) => h === `column ${k + 1}`) || !rows.every((r) => /^\d{4}$/.test(r[0]) && when([r.slice(0, 3).join('-')], true) !== null)) return header;
  return header.map((h, k) => ['year', 'month', 'day', count(rows.map((r) => r.slice(0, 3).join())) * 2 <= rows.length ? 'hour' : h][k] ?? h);
};
const standing = (text, t) => {
  const { comma } = t, over = above(text, t.rows), header = christened(t), columns = header.map((_, k) => t.rows.map((r) => r[k])), sure = (k) => k === 0 || TIME.test(header[k]);
  const tally = (cs) => cs.map((c) => (c === null ? 0 : count(c.all.map((d) => d.ms)))); let clocks = columns.map((c, k) => dated(c, sure(k)));
  // the day a file was made may stand on every row of it: the first column with three dates in it is the date, or with two in a short file, and one that is called just that comes before a date of something else
  const many = tally(clocks), least = (n) => { const good = many.map((_, k) => k).filter((k) => many[k] >= n); return good.find((k) => CLOCK.test(header[k])) ?? good[0]; };
  let at = least(3) ?? least(2); const alone = at === undefined;
  if (alone) {                                                                                                                             // or they stand across the page, or it is one year or one day in all, or a column whose name does not say so
    const wide = across([...over, ...t.rows], comma); if (wide !== null) return wide;
    at = least(1); if (at === undefined) { clocks = columns.map((c) => dated(c, true)); at = tally(clocks).findIndex((d, k) => d >= FEW && clocks[k].all.every((x) => /^(1[7-9]|2[01])\d\d-/.test(iso(x.ms ?? 0)))); }
  }
  // table.mjs begins at two rows of numbers one under the other: a date with a number that stands alone above them belongs to the series too
  const early = over.filter((r) => day(r[at]) && r.some((c, k) => k !== at && figure(c))), more = early.length === 0 ? null : dated([...early.map((r) => r[at]), ...columns[at]], true), all = more === null ? t.rows : [...early, ...t.rows];
  let date = (more ?? clocks[at]).all, used = [at], joined = more !== null || clocks[at].tax; const of = (k) => all.map((r) => r[k]);
  // the name of a column is lost when its first rows hold dates and no numbers: the row before them has it
  const says = (c) => !day(c) && !is(number(c, comma)), names = header.every(says) ? [] : over.filter((r) => r.every(says) && r.some((c, k) => k !== at && c !== '')), head = names.findLast((r) => r[at] === '') ?? names.findLast((r) => TIME.test(r[at])) ?? names[0] ?? header;
  // the rest of the date in columns of its own: the time of day, the month of a year, the number of the hour
  const hours = of(at + 1), month = head.findIndex((h, k) => k !== at && MONTH.test(h)), dd = head.findIndex((h, k) => k !== at && DATE.test(h));
  if (hours.every((c) => /^\d{1,2}:\d{2}/.test(c))) { const both = when(of(at).map((c, i) => `${c} ${hours[i]}`), true); if (both !== null) { date = both.ms.map((ms) => ({ kind: 'days', ms })); used = [at, at + 1]; } }
  if (month >= 0 && date.every((d) => d.kind === 'years')) {
    const quarter = /^q/i.test(head[month]) ? 'Q' : '', parts = all.map((r) => period(`${r[at]}-${/^\d$/.test(r[month]) ? quarter : ''}${r[month]}`)), days = dd >= 0 ? of(dd).map((c) => (Number(c) - 1) * DAY) : null;
    date = parts.map((p, i) => (p === null || !is(p.ms) ? { kind: '', ms: null } : days === null ? p : { kind: 'days', ms: p.ms + days[i] })); used = days === null ? [at, month] : [at, month, dd]; joined = true;
  }
  const parts = head.map((_, k) => k).filter((k) => !used.includes(k) && PART.test(head[k]) && of(k).every((c) => /^\d{1,3}$/.test(c)));
  if (parts.length !== 0 && date.every((d) => d.kind === 'days') && count(date.map((d) => d.ms)) * 2 <= date.length) {
    const spans = parts.map((k) => { const n = of(k).map(Number), low = n.reduce((a, b) => Math.min(a, b)); return { n, low, wide: n.reduce((a, b) => Math.max(a, b)) - low + 1 }; });
    const slot = date.map((_, i) => spans.reduce((s, p) => s * p.wide + p.n[i] - p.low, 0)), longest = new Map(); date.forEach((d, i) => longest.set(d.ms, Math.max(longest.get(d.ms) ?? 0, slot[i] + 1)));
    const most = [...longest.values()].sort((a, b) => a - b)[longest.size >> 1];                                                       // the day the clocks go back has an hour more
    date = date.map((d, i) => ({ kind: 'days', ms: d.ms + Math.round((slot[i] * DAY) / Math.max(most, longest.get(d.ms))) })); used = [...used, ...parts]; joined = true;
  }
  if (alone && count(date.map((d) => d.ms)) === 1) return null;
  const kept = date.map((d, i) => (d.ms === null ? -1 : i)).filter((i) => i >= 0), rows = kept.map((i) => all[i]), stamps = kept.map((i) => `${date[i].kind} ${date[i].ms}`), kind = (i) => date[kept[i]].kind;
  // whose numbers they are: words that tell the rows of a date apart, or a symbol, or as many codes as it takes, where they have half of the dates or more. What a trade was worth is no code, nor how many there were
  const sided = (k) => SIDE.test(head[k]) && rows.every((r) => WAY.test(r[k])), free = head.map((_, k) => k).filter((k) => count(rows.map((r) => r[k])) > 1), digits = (k) => share(rows, (r) => is(number(r[k], comma))) > 0.5;
  const labels = free.filter((k) => !digits(k) && !sided(k)), who = labels.filter((k) => WHO.test(head[k])), code = free.filter((k) => ![VOLUME, COUNTED, ...PRICE].some((p) => p.test(head[k])) && rows.every((r) => /^\d+$/.test(r[k])));
  const tell = (ks) => telling(rows, ks, (i) => stamps[i]), groups = (ks) => count(rows.map((r) => ks.map((k) => r[k]).join('\n'))), full = (ks) => ks !== null && groups(ks) * count(stamps) <= rows.length * 2;
  const found = tell(labels) ?? (who.length !== 0 ? who : code.map((_, i) => tell([...labels, ...code.slice(0, i + 1)])).find(full)) ?? [], keys = groups(found) * 3 > rows.length ? [] : [...found].sort((a, b) => a - b);      // a name to every row or so names no series
  const kinds = [...new Set(rows.map((_, i) => kind(i)))], places = head.findIndex((h) => /^decimals$/i.test(h)), mixed = kinds.length > 1;
  // the date once more, in seconds since 1970 or as 20240131, is no series: it is never a week from the date
  const echo = (k) => clocks[k] !== null && clocks[k].all.every((d, i) => d.ms === null || Math.trunc((d.ms - clocks[at].all[i].ms) / (7 * DAY)) === 0);
  const cols = head.map((_, k) => k).filter((k) => !used.includes(k) && !keys.includes(k) && !echo(k) && rows.some((r) => r[k] !== '')).map((k) => { const n = numbers(rows.map((r) => r[k]), comma, rows[0][places] ?? ''); return { ...n, name: head[k], side: sided(k), said: (i) => (is(n.values[i]) ? String(n.values[i]) : NONE.test(rows[i][k]) ? '' : rows[i][k].replace(/\t/g, ' ')) }; });
  const held = gather(rows, (r, i) => [...keys.map((k) => r[k]), mixed ? kind(i) : ''].join('\n')).map((at) => ({ label: keys.map((k) => rows[at[0]][k]).join(' · '), kind: mixed ? kind(at[0]) : '', at }));
  // it stands right when the sealed reader would take this column for the date, and every cell of it as it is
  const reads = (c, k) => when([c.find((x) => x !== '') ?? ''], sure(k)) !== null && stamped(c, sure(k)) !== null, right = () => !joined && head === t.header && columns.findIndex(reads) === at;
  return { way: held.length > 1 ? 'apart' : right() ? 'whole' : 'joined', how: kinds.map((k) => (k === 'days' ? clocks[at].how ?? 'year, month, day' : k)).join(' and '), kinds, ms: kept.map((i) => date[i].ms), held, cols };
};
/** a table that table.mjs cannot see, for it wants two rows of numbers one under the other: the rows that hold a date and a number, wherever they stand, and the last line of words above the first of them */
const picked = (text) => {
  const lines = lined(text), dates = (c) => /\d{4}/.test(c) && day(c);
  const [best] = ['\t', ';', ','].map((mark) => {
    const all = lines.map((l) => cells(l, mark)), good = all.map((r) => dates(r[0]) && r.slice(1).some(figure)), [width, n] = usual(all.filter((_, i) => good[i]).map((r) => r.length)), at = all.findIndex((r, i) => good[i] && r.length === width);
    const words = all.slice(0, Math.max(0, at)).filter((r) => r.length === width && r.slice(1).some((c) => c !== '') && r.every((c) => !day(c) && !figure(c)));
    const lost = all.slice(at).filter((r) => r.length === width && !dates(r[0]) && r.slice(1).some(figure)).length;
    return lost * 20 > n ? { n: 0 } : { n, rows: [words.findLast((r) => r[0] === '' || TIME.test(r[0])) ?? words[0] ?? new Array(width).fill('value'), ...all.filter((r, i) => good[i] && r.length === width)] };
  }).sort((a, b) => b.n - a.n);
  return best.n < FEW ? null : best.rows.map((r, i) => r.map((c, k) => (i === 0 && k === 0 ? 'date' : c.replace(/\t/g, ' '))).join('\t')).join('\n');
};
/** or a table of dates across the page in which every number carries a letter: that is how an office flags an estimate, and table.mjs sees no number there */
const flagged = (text) => {
  for (const mark of ['\t', ';', ',']) {
    const all = lined(text).map((l) => cells(l, mark)), [width] = usual(all.map((r) => r.length)), rows = all.filter((r) => r.length === width), has = (test) => rows.some((r) => r.some((c) => test.test(c)));
    const a = across(rows, mark !== ',' && has(/^-?\d+,\d+\b/) && !has(/^-?\d+\.\d+\b/)); if (a !== null && a.held.length !== 0) return a;
  }
  return null;
};
/** the last file laid out: its series are chosen one after the other, and the file is the same */
const LAST = { text: null, a: null };
const laidOut = (text) => { if (text !== LAST.text) { LAST.a = spread(text); LAST.text = text; } return LAST.a; };
const spread = calm((text) => {
  const seen = calm((x) => { const t = table(x); return t.rows.length < 2 ? null : standing(x, t); }), a = seen(text);
  if (a !== null && a.held.some((h) => h.at.length >= FEW)) return a;
  const b = calm(() => seen(picked(text)))(); return b === null ? calm(flagged)(text) ?? a : { ...b, way: b.way === 'whole' ? 'joined' : b.way };
});
const apart = calm((text) => {
  const a = laidOut(text); if (a === null || a.way === 'whole') return null;
  return { way: a.way, how: a.how, head: ['date', ...a.cols.map((c) => c.name)], kinds: a.kinds, held: a.held.map(({ label, kind, at }) => ({ label, kind, rows: at.map((i) => [iso(a.ms[i]), ...a.cols.map((c) => c.said(i))]) })) };
});

const dull = (v) => v.every((x, i) => i < 2 || x - v[i - 1] === v[1] - v[0]), still = (v) => count(v) <= 1;
/** what changed hands stands beside a price under a short name; “Annual amounts outstanding of …” is a series like any other */
const traded = (x) => VOLUME.test(x.name) && x.name.length <= 24 && !/amounts/i.test(x.name);
/** the columns of a file that are series. One that only counts is none, while there is another, nor one that says the date over again: it begins with the year, or on every date it is the same for all the series there are. Where one column is there for the values, the others are notes on them; in a stack one that never moves is a note, and in a table with a column to a series it is a series that stood still */
const worth = (a) => {
  const stack = a.held.length > 1, cols = a.cols.map((c) => ({ ...c, of: a.held.map((h) => h.at.map((i) => c.values[i]).filter(is)) })).filter((x) => x.side !== true && x.of.some((v) => v.length !== 0)), moves = (x) => !x.of.every(dull);
  const again = (x) => {
    const said = a.held.flatMap((h) => h.at.filter((i) => is(x.values[i]))), on = new Map(); let shared = 0;
    return said.every((i) => x.said(i).startsWith(iso(a.ms[i]).slice(0, 4))) || (stack && said.every((i) => { const d = a.ms[i]; if (on.has(d)) shared++; else on.set(d, x.values[i]); return on.get(d) === x.values[i]; }) && shared * 3 > on.size);
  };
  const most = cols.filter((x) => a.held.reduce((s, h, j) => s + x.of[j].length * 2 - h.at.filter((i) => x.said(i) !== '').length, 0) > 0 && (moves(x) || (!stack && x.of.every(still)))), only = cols.filter((x) => VALUE.test(x.name));
  const real = only.length === 1 ? only : [most.filter((x) => !again(x)), most, cols].find((l) => l.length !== 0) ?? [], prices = real.filter((x) => !traded(x)), value = prices.length !== 0 ? prices : real.slice(0, 1), beside = real.filter((x) => !value.includes(x));
  // a day's volume is a series as well, and stands last; the size of one trade is none
  return { value, moving: value.filter(moves), volume: prices.length !== 0 ? beside[0] : undefined, beside: a.held.every((h) => count(h.at.map((i) => a.ms[i])) === h.at.length) ? beside : [], side: a.cols.find((c) => c.side === true) };
};
/** one series as the sealed reader wants it: its dates, its numbers without the gaps, and what changed hands where every row says it */
const lay = (a, { h, x }, volume, side) => {
  const at = h.at.filter((i) => is(x.values[i])), put = [['value', x], ...(volume !== undefined && at.every((i) => is(volume.values[i])) ? [['volume', volume]] : []), ...(side !== undefined ? [['side', side]] : [])];
  return [['date', ...put.map(([name]) => name)], ...at.map((i) => [iso(a.ms[i]), ...put.map(([, c]) => c.said(i))])].map((r) => r.join('\t')).join('\n');
};
/** a column called “Exchange rate” holds no changes */
const way = (choice, name) => choice.how || (RETURN.test(name.replace(/exchange/gi, '')) ? 'asis' : null);

const open = calm((text, name, given) => {
  const choice = given ?? {}, a = laidOut(text), stands = a === null || a.way === 'whole', as = (x) => (x === null || !x.ok ? x : { ...x, how: way(choice, x.column), laid: null }), whole = () => as(plain(text, name, choice)), w = a === null ? { value: [] } : worth(a);
  if (w.value.length === 0) return stands ? whole() : { ok: false, why: 'no column of numbers was found beside the dates' };
  const from = w.moving.length !== 0 ? w.moving : w.value, lead = PRICE.map((p) => from.find((x) => p.test(x.name))).find((x) => x !== undefined) ?? from[0], order = [...(stands ? w.value : [lead, ...w.value.filter((x) => x !== lead)]), ...w.beside];
  const offers = order.flatMap((x) => a.held.map((h) => ({ h, x, n: h.at.filter((i) => is(x.values[i])).length, name: [h.label, h.label === '' || x !== lead ? x.name : '', h.kind].filter((c) => c !== '').join(' · ') }))).filter((o) => o.n >= FEW), columns = offers.map((o) => o.name);
  if (offers.length === 0) return stands ? whole() : { ok: false, why: 'fewer than three rows of any series in it hold both a date and a number' };
  const best = offers.filter((o) => o.x === lead).reduce((x, y) => (y.n > x.n ? y : x), { n: 0 }), one = offers.find((o) => o.name === choice.column) ?? (best.n === 0 ? offers[0] : best), apart = w.beside.includes(one.x);
  // a file that stands right is read as it always was, unless the column has gaps, commas between its thousands, or a neighbour taken for what changed hands
  const own = !stands || apart || one.x.grouped ? null : plain(text, name, { ...choice, column: one.name });
  if (own !== null && own.ok && own.column === one.name && (own.bar !== null || (own.values.length === one.n && (own.volume === null || w.volume !== undefined)))) return { ...as(own), columns };
  const r = plain(lay(a, one, apart ? undefined : w.volume, w.side), name, { ...choice, column: 'value' });
  return !r.ok ? r : { ...r, name, column: one.name, columns, rows: one.h.at.length, skipped: one.h.at.length - one.n, how: way(choice, one.name), dates: a.kinds.length > 1 ? one.h.kind : a.how, laid: { way: stands ? 'alone' : a.way, held: a.held.length, kinds: a.kinds } };
});
return { apart, open };
})();

// ── src/enough.mjs
const M52 = (() => {
// enough.mjs — long enough, whichever way it is taken. A file does not always say whether its numbers are levels or moves,
// and then the instrument judges from the numbers themselves. Round two's sealed run cut UK public borrowing down to its
// first 128 rows and got an answer: that much of it is judged to be moves, 128 of them and just enough, though the whole
// of it is judged to be levels, which would have made 127. So a series whose way nobody has named is answered only when it
// is long enough for either judgement.
//   sure(series, rule)   → the series, taken as levels when nobody named a way and it is too short to be taken as either
//   start(series, rule)  → instrument.begin of that: the job, or the refusal
const { begin } = M35;
const { wall } = M16;
const { calm } = M12;

const WAYS = ['log', 'diff', 'asis'];
const sure = calm((series, rule) => (WAYS.includes(series.how) || wall(series.values.length - 1, rule) !== null ? series : { ...series, how: 'diff' }));
const start = calm((series, rule) => begin(sure(series, rule), rule));
return { sure, start };
})();

// ── src/control.mjs
const M53 = (() => {
// control.mjs — the low-discrepancy controls: the comparison the engine's own ledger says was missed. Each one replaces
// the instrument's reading of the spectrum with periods laid down by a Halton sequence (fifth-number, sampling.halton),
// the evenest way known to spread points over a band, and leaves everything after that untouched.
//   searched(job, rule)  → the strong one: the same number of looks at the spectrum the instrument spent, spread evenly,
//                          and the tallest peaks among them
//   blind(job, rule)     → the same number of periods, spread evenly without looking; the best of rule.shifts spreads,
//                          chosen on the validation window alone
// Below them, the made series the instrument is tried on: the user's own moves with their order destroyed, a random walk,
// a wave planted in noise at a known strength, and a wave that keeps its beat for a while and then lets go.
const { halton } = M8;
const { structureW } = M3;
const { uni } = M24;
const { peaks } = M17;
const { fit, foretold } = M21;
const { moves } = M15;
const { shuffled, walk } = M25;
const { calm } = M12;

const TAU = 2 * Math.PI;
/** spread(count, shift, lo, hi) → count frequencies, evenly over the band, in rising order */
const spread = calm((count, shift, lo, hi) => halton(count, [2]).map(([h]) => lo + ((h + shift) % 1) * (hi - lo)).sort((a, b) => a - b));

const band = (job) => [job.first.us[0], job.first.us[job.first.us.length - 1]];
/** looks(job, rule) → how many times the instrument evaluated the spectrum to find its periods */
const looks = calm((job, rule) => job.first.us.length + 2 * rule.climbs * job.found.length);

const searched = calm((job, rule) => {
  const { xs, ws, bin, du } = job.first, us = spread(looks(job, rule), 0, ...band(job));
  return peaks({ xs, ws, bin, du, us, S: us.map((u) => structureW(xs, ws, u)), levels: new Map() }, { ...rule, climbs: 0 });
});

const blind = calm((job, rule) => {
  const { x, v } = job.early, h = v.length / 2;
  let best = { score: -Infinity, us: [] };
  for (let s = 0; s !== rule.shifts; s++) {
    const us = spread(job.found.length, uni(rule.seed, s, 0, 6), ...band(job)), score = foretold(x.slice(h), v.slice(h), fit(x.slice(0, h), v.slice(0, h), us, rule.ridge));
    if (score > best.score) best = { score, us };
  }
  return best.us.map((u) => ({ u, period: TAU / u, height: structureW(job.first.xs, job.first.ws, u) }));
});

/** scramble(series, kind, b, rule) → the same series with its order destroyed ('shuffle'), or a random walk with the same
 *  volatility, length and dates ('walk'). Number b of as many as anyone wants */
const scramble = calm((series, kind, b, rule) => {
  const { v, at } = moves(series.values, series.how), power = v.reduce((s, x) => s + x * x, 0) / v.length;
  const made = kind === 'shuffle' ? shuffled(v, rule.seed + 2, b) : walk(v.length, Math.sqrt(power), rule.seed + 3, b), pick = (list) => (list ? at.map((i) => list[i]) : null);
  return { ...series, how: 'asis', ms: pick(series.ms), values: Array.from(made), volume: pick(series.volume), side: pick(series.side) };
});

/** planted(n, period, share, b, rule) → white noise with a steady wave carrying that share of the variance */
const planted = calm((n, period, share, b, rule) => {
  const turn = TAU * uni(rule.seed, b, 0, 7), size = Math.sqrt((2 * share) / (1 - share));
  return Array.from(walk(n, 1, rule.seed + 4, b), (x, t) => x + size * Math.cos((TAU * t) / period + turn));
});

/** drifting(n, period, memory, b, rule) → half white noise, half a resonance that keeps its beat for about memory moves
 *  and then lets go: the hardest thing to tell from a real cycle */
const drifting = calm((n, period, memory, b, rule) => {
  const keep = Math.exp(-1 / memory), a = 2 * keep * Math.cos(TAU / period), lead = 4096, kicks = walk(n + lead, 1, rule.seed + 5, b), white = walk(n, 1, rule.seed + 6, b);
  let y = 0, before = 0;
  const ring = Array.from(kicks, (e) => { const next = a * y - keep * keep * before + e; before = y; y = next; return next; }).slice(lead), size = Math.sqrt(ring.reduce((s, x) => s + x * x, 0) / n);
  return ring.map((x, t) => x / size + white[t]);
});
return { spread, looks, searched, blind, scramble, planted, drifting };
})();

// ── src/filing.mjs
const M54 = (() => {
// filing.mjs — a filing as evidence. The document reader (docdec) hands over each page's lines; this finds the three
// statements, every line that carries this year's figure beside last year's, and the few lines each reader stands on.
//   html(text)         → the lines of a filing saved as a web page (the form the SEC publishes)
//   items(pages)       → [{ page, statement, label, now, before }]       pages: [{ n, lines }]
//   evidence(items)    → { macro, flow, risk, lines }: what supports a rise and what a fall, and the lines it was counted on
//     macro  the income statement · flow  the cash-flow statement · risk  the balance sheet
//     No line is counted by two readers: they are independent, or their agreement would mean nothing.
//     A statement the filing does not carry gives [0, 0]: no support at all, and the gate says NO READ
const { calm } = M12;

const MONEY = String.raw`(?:[$£€] ?)?\(?(?:[$£€] ?)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)? ?\)?%?|[—–-]`;
const TITLES = [
  ['flow', /\bcash flows?\b/i],
  ['risk', /\bbalance sheets?\b|\b(?:financial|of) (?:position|condition)\b/i],
  ['macro', /\bstatements? of (?:[a-z]+ ){0,3}(?:income|operations|earnings|profit)\b|\bincome statements?\b|\bprofit (?:and|or|&) loss\b/i],
];
const KEYS = {
  macro: [
    ['what came in', 1, /^(?:total )?(?:net |operating )*(?:revenues?|sales|turnover|interest income)$/],
    ['what it cost', -1, /^total (?:operating |other )*(?:costs?|expenses?)(?: and (?:expenses?|losses))?$/],
    ['what operations made', 1, /^(?:operating (?:income|profit|loss)|(?:net )?(?:income|profit|loss) from operations)$/],
    ['what was left', 1, /^(?:net (?:income|earnings|profit|loss)\b|profit for the (?:year|period)|(?:profit|loss) after tax)/],
    ['what was left, all told', 1, /^(?:total )?comprehensive (?:income|loss|earnings)\b/],
  ],
  flow: [
    ['cash from operations', 1, /^net cash.*operating activities$|^(?:net )?cash (?:generated|provided|used|flows?).*operati/],
    ['change in cash', 1, /^(?:net )?(?:increase|decrease|change)(?: or (?:increase|decrease))? in cash/],
    ['cash at the end', 1, /^cash.*\b(?:end|ending|close)\b/],
  ],
  risk: [
    ['what is owed', -1, /^total liabilities$/],
    ['what is owned outright', 1, /^total (?!.*liabilities)(?:.* )?(?:equity|capital|fund balance|net assets)$/],
    ['borrowings', -1, /^(?:total |net )?(?:long-term )?(?:debt|borrowings)$/],
  ],
};

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '\x22', mdash: '—', ndash: '–', rsquo: '\x27', '#160': ' ', '#8212': '—', '#8211': '–', '#8217': '\x27', '#36': '$' };
const html = calm((text) => {
  const bare = text.replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/\s+/g, ' ').replace(/<(?:\/(?:tr|p|div|h\d|li)|br\b[^>]*)>/gi, '\n').replace(/<[^>]*>/g, ' ');
  return bare.replace(/&(#?\w+);/g, (m, name) => ENTITIES[name] ?? ' ').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '');
});

/** years(line) → the years a column heading names, or [] when the line is anything else */
const years = calm((line) => {
  const n = line.match(/\d[\d,.]*/g) || [], y = n.map((x) => x.replace(/[,.]+$/, ''));
  return y.every((x) => /^(?:19|20)\d\d$/.test(x) || /^\d{1,2}$/.test(x)) ? y.filter((x) => x.length === 4).map(Number) : [];
});

const amount = (t) => (/\d/.test(t) ? Number(t.replace(/[^\d.]/g, '')) * (t.includes('(') ? -1 : 1) : 0);
const plain = (label) => label.replace(/\([^)]*\)/g, ' ').replace(/\bnotes? [\d, and]+$/i, ' ').replace(/[.:$\s]+$/, '').replace(/\s+/g, ' ').trim();

const items = calm((pages) => {
  const out = [];
  for (const { n, lines } of pages) {
    let statement = null, columns = [];
    lines.forEach((raw, i) => {
      const line = raw.replace(/\s+/g, ' ').trim(), title = TITLES.find(([, test]) => test.test(line)), heads = years(line);
      if (title && [line, ...lines.slice(i + 1, i + 5)].some((l) => years(l).length >= 2)) statement = title[0];
      if (heads.length >= 2) { columns = heads; return; }
      if (/accompanying notes/i.test(line)) statement = null;
      if (statement === null || columns.length < 2) return;
      const m = line.length > 400 ? null : new RegExp(`^(.*?[a-z].*?)((?: (?:${MONEY})){${columns.length}})$`, 'i').exec(line);
      if (m === null) return;
      const figures = m[2].match(new RegExp(MONEY, 'g')).map(amount), newest = Math.max(...columns), last = Math.max(...columns.filter((y) => y !== newest));
      if (Number.isFinite(last)) out.push({ page: n, statement, label: plain(m[1]), now: figures[columns.indexOf(newest)], before: figures[columns.indexOf(last)] });
    });
  }
  return out;
});

const evidence = calm((list) => {
  const out = { lines: [] };
  for (const [reader, keys] of Object.entries(KEYS)) {
    out[reader] = [0, 0];
    for (const [what, sign, test] of keys) {
      const hit = list.find((x) => x.statement === reader && test.test(x.label.toLowerCase()));
      if (hit === undefined) continue;
      const same = Math.sign(hit.now) === Math.sign(hit.before), size = (x) => (sign === -1 && same ? Math.abs(x) : x);   // a cost is a cost with or without brackets
      const way = sign * Math.sign(size(hit.now) - size(hit.before));
      if (way === 1) out[reader][0]++;
      if (way === -1) out[reader][1]++;
      out.lines.push({ reader, what, way, ...hit });
    }
  }
  return out;
});
return { html, years, items, evidence };
})();

// ── src/accounts.mjs
const M55 = (() => {
// accounts.mjs — a set of accounts as evidence, whoever drew it up. filing.mjs was built on American and government
// statements. Given one day's real UK accounts it found a line it could use in 17 of 2,092: the cells of a row came apart, a
// bracket with a space in it lost its minus sign, 5.4.26 was not a year, and the names were not the ones they use here. This
// reads both.
//   rows(text)       → the lines of a filing saved as a web page: a row of a table is one line, however its cells are built, and
//                      what the page's style hides is left out: it reads what a person sees
//   heads(line)      → the year of each column a heading names, or [] when the line is anything else
//   figures(line)    → { label, list }: the words of a line, and the figures it ends in
//   items(pages)     → [{ page, row, table, statement, label, now, before }]   pages: [{ n, lines }], a row counted from 1
//                      a line is taken when it ends in one figure for every column; one that could be read two ways is left out.
//                      A total printed with no name is given its heading's, when the lines under that heading come to it
//   evidence(items)  → { macro, flow, risk, lines }, as filing.mjs gives it: what supports a rise, what a fall, and where. A
//                      report prints many tables: the first with two of the lines wanted is the statement, and another is read
//                      only when it repeats one of them, or carries on within two tables of one that does, so that no part of a
//                      company, and no other company, is taken for the whole
const { html } = M54;
const { calm } = M12;

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*', DATE = String.raw`(?:\d{4}-\d\d-\d\d|(?:\d{1,2}\.\d{1,2}\.|\d{1,2}/\d{1,2}/|\d{1,2}-\d{1,2}-|\d{1,2}(?:st|nd|rd|th)?[ ./-]+${MONTH}[ ,./-]+)(?:\d{4}|\d\d)\b|${MONTH}\.? \d{1,2},? \d{4}\b)`;
const YEAR = new RegExp(`${DATE}|\\b(?:19|20)\\d\\d\\b`, 'gi'), SPAN = new RegExp(`(?:${DATE}) ?(?:to|until|[-–—]) ?(?=${DATE})`, 'gi');
const FIGURE = /^(?:-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\))$/, NIL = /^(?:[-–—]|nil)$/i, NOTE = /^[1-9]\d?$/, MARK = /^\(?[1-9]\d?(?:\.\d)?\)?$/, LONE = /^(?:[£$€]|\(? ?[£$€]? ?[\d,.]+ ?\)?|[-–—])$/;
const TITLES = [
  ['flow', /(?<!\bfree )\bcash ?flows?\b(?! hedg)/i],
  ['risk', /\bbalance sheets?\b|\b(?:financial|of) (?:position|condition)\b|\bcapitali[sz]ation and liabilities\b/i],
  ['macro', /\bstatements? of (?:[a-z]+ ){0,3}(?:income|loss(?:es)?|operations|earnings|profit|activities)\b|\bincome (?:statements?|and expenditure)\b|\bprofit (?:and|or|&) loss\b/i],
];
const OTHER = /\bnotes (?:to|forming)\b|\baccompanying notes\b|\bchanges in (?:[a-z’']+ )?equity\b|\baccounting policies\b/i;
/** a part of the company shown by itself, or a digest: no statement of the company's */
const ASIDE = /\bparent[- ](?:company[- ])?only\b|\bparent[- ]company statements?\b|\bcondensed financial information\b|\bsummari[sz]ed\b|\baverage (?:consolidated )?balance/i;
/** a part of the year, beside the year */
const PART = /\b(?:three|six|nine) months\b|\bquarters?\b/i;
/** two companies side by side, and what may stand in a heading beside two dates */
const BOTH = /(?=.*\b(?:group|consolidated)\b).*\b(?:company|parent|charity)\b/i, DATED = /\b(?:notes?|as|at|the|for|period|year|months?|ended|ending|from|to|restated|unaudited)\b/gi;
/** the lines of a balance sheet that sum others up: they have no note */
const SUM = /^(?:net|total|capital and|shareholders?|members|equity)\b/i;
const KEYS = {
  macro: [
    ['what came in', 1, /^(?:total |net |operating |group )*(?:revenues?|sales|turnover)(?:,? net)?$|^(?:total|net) interest income$|^(?:total |group )*(?:income|incoming resources)(?: and endowments)?$|^total investment income$/],
    ['what it cost', -1, /^total (?:(?:benefits|claims|losses|costs? of (?:sales|revenues?|goods sold))(?:,? and |, ))*(?:operating |other |non-?interest )*(?:costs?|expenses?|expenditure|resources expended)(?: and (?:operating )?(?:expenses?|losses)(?:, net)?)?$|^expenditure$/],
    ['what operations made', 1, /^(?:group |total )?(?:operating (?:income|profit|loss|earnings|surplus|deficit)|(?:net )?(?:income|earnings|profit|loss) from operations)$/],
    ['what was left', 1, /^(?!.*(?:attributable|applicable|available|allocated|allocable) to (?:[a-z-]+ )?(?:non-?controlling|minority))(?:net (?:income|earnings|profit|loss|surplus)(?:$| (?:for|after|including|attributable|applicable|available|and (?:total )?comprehensive)\b| before (?!.*tax))|(?:retained )?(?:profit|loss|surplus|deficit) (?:for the (?:financial )?(?:year|period)|after tax)|net increase in net assets (?:resulting )?from operations)/],
    ['what was left, all told', 1, /^(?:total )?comprehensive (?:net )?(?:income|loss|earnings)\b(?!.*(?:controlling|minority))/],
  ],
  flow: [
    ['cash from operations', 1, /^(?:total )?net (?:cash.*)?operating activities$|^net operating cash$|^(?:total |net )*cash (?:generated|provided|used|absorbed|from|flows?|inflow|outflow)(?!.*(?:investing|financing|discontinued|by continuing)).*operati/],
    ['change in cash', 1, /^(?:net )?(?:cash )?(?:increase|decrease|changes?|movement)(?: (?:or )?(?:increase|decrease))? (?:in|to) (?:unrestricted |restricted |and )*cash(?! flow)(?!.*(?:discontinued|held (?:for sale|by)|surrender|collateral|consolidation))|^net (?:increase|decrease|change)$/],
    ['cash at the end', 1, /^(?:(?:unrestricted |restricted |and |total )*cash\b.*|balances?,?(?: at)? )?\b(?:end|ending|close)\b/],
  ],
  risk: [
    ['what is owed', -1, /^total liabilities$/],
    ['what is owed within a year', -1, /^(?:total )?(?:creditors ?[:–—-]? ?)?(?:amounts? )?(?:falling )?due within (?:one|1) year$|^(?:total )?current liabilities$/],
    ['what is owed later', -1, /^(?:total )?(?:creditors ?[:–—-]? ?)?(?:amounts? )?(?:falling )?due after (?:more than )?(?:one|1) year$|^(?:total )?(?:non-?current|long-term) liabilities$/],
    ['what is owned outright', 1, /^net (?:assets|liabilities)(?: attributable to [a-z ’']+)?$|^(?:total |equity )*(?:shareholders?|members|stockholders?)[’']?s?[’']? (?:funds|equity|deficit|investment)$|^total (?!.*(?:liabilities|mezzanine|temporary|redeemable|accumulated|borrowed))(?:.* )?(?:equity|deficit|capital|fund balance|funds|net assets)$|^(?:total )?capital and reserves$|^(?:total )?equity attributable to (?!.*(?:controlling|minority))/],
    ['borrowings', -1, /^(?:total |net )?(?:long-term )?(?:debt(?: obligations)?|borrowings|borrowed funds)(?:,? ?[–—-]? ?(?:net|less|excluding)\b.*)?$/],
  ],
};
/** where a statement has several lines of a kind: the total before its parts, and the debt still owed after a year before what falls due within it */
const BEST = { 'what came in': /^total (?!interest)/, 'what it cost': /non-?interest/, borrowings: /long-term|\bcurrent\b/, 'what is owed within a year': /within/, 'what is owed later': /after/ };
const LOSS = /^(?:net |operating |retained |cash |flows? )*(?:loss|liabilities|deficit|decrease|outflow|used|absorbed)\b/;

/** a page is what a person sees on it: an element its style hides is not read, nor anything inside it. One that never ends hides nothing */
const HIDES = /\bstyle\s*=\s*(?:"[^"]*|'[^']*)\bdisplay\s*:\s*none\b/i, ALONE = /^(?:br|hr|img|input|col)$/i;
const seen = (text) => {
  let out = '', from = 0, at = 0, name = null, deep = 0;
  for (const m of text.matchAll(/<(\/?)([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const what = m[2].toLowerCase(); if (m[3].endsWith('/')) continue;
    if (name === null) { if (!m[1] && HIDES.test(m[3]) && !ALONE.test(what)) { name = what; deep = 1; at = m.index; } continue; }
    if (what !== name) continue;
    if (m[1]) deep--; else deep++;
    if (deep === 0) { out += `${text.slice(from, at)} `; from = m.index + m[0].length; name = null; }
  }
  return out + text.slice(from);
};
const ROW = '\u0001';
/** a block inside a row of a table ends nothing; the row does. A tag inside a word does not break it, nor a > inside a quoted attribute end it */
const rows = calm((text) => {
  let deep = 0;
  const laid = seen(text).replace(/<ix:header\b[\s\S]*?<\/ix:header>/gi, ' ').replace(/<(\/?[a-z][\w:-]*)(?:"[^"]*"|'[^']*'|[^'">])*>/gi, '<$1>').replace(/(?<=[a-z])(?:<\/?(?:span|font|a|b|i|u|em|strong|ix:[a-z]+)>)+(?=[a-z])/gi, '').replace(/<(\/?)(tr|p|div|h\d|li|br)>/gi, (tag, end, name) => {
    if (name.toLowerCase() !== 'tr') return deep > 0 ? ' ' : tag;
    deep = Math.max(0, deep + (end ? -1 : 1));
    return end ? `${ROW}</tr>` : '</tr>';
  });
  // where every cell has a line of its own, a lone figure, year or money sign belongs to the line before it; after a row that
  // has its figures already it is the page's number
  let open = false; const out = [];
  for (const line of html(laid)) {
    const text = line.replaceAll(ROW, '').trim();
    if (text === '') continue;
    if (open && LONE.test(text)) { out[out.length - 1] += ` ${text}`; continue; }
    out.push(text); open = !line.endsWith(ROW) || figures(text).list.length === 0;
  }
  return out;
});

/** the day a date names, however it is written */
const day = (date) => date.match(/\d+|[a-z]{3,}/gi).map((x) => (/\d/.test(x) ? Number(x) % 100 : 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(x.slice(0, 3).toLowerCase()) / 3 + 1)).sort().join();
const heads = calm((line) => {
  const bare = line.replace(/\b(?:company|registered|registration)?(?: registration)? ?(?:no\b\.?|number)[ :.]*[a-z]{0,2}\d+/gi, ' ').replace(SPAN, ' '), left = bare.replace(YEAR, ' ').replace(/[£$€] ?[’']?000s?\b/g, ' ');
  if (/\d{3}|\d[.,]\d|\.$|respectively|(?:increase|decrease|change).*\bfrom\b/i.test(left) || /\d (?:vs\b|versus)/i.test(bare) || left.split(/[^a-z]+/i).filter((w) => w.length > 1).length > 14) return [];
  const dates = bare.match(YEAR) || [], list = dates.map((d) => { const y = /^\d{4}-/.test(d) ? d.slice(0, 4) : d.match(/(\d{4}|\d\d)$/)[1]; return Number(y.length === 2 ? `20${y}` : y); });
  // a line of two years, or of two days, and nothing else, both in one year, is two periods that ended in it
  const twin = list.length === 2 && !/[a-z]/i.test(left.replace(DATED, '')) && (dates[0].length === 4 ? dates[1].length === 4 : dates[1].length === 4 ? !/[a-z]/i.test(bare) : day(dates[0]) !== day(dates[1]));
  return twin || new Set(list).size > 1 ? list : [];
});

const amount = (t) => (NIL.test(t) ? 0 : Number(t.replace(/[^\d.]/g, '')) * (/[(-]/.test(t) ? -1 : 1));
const figures = calm((line) => {
  const words = line.replace(/[£$€]/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim().split(/\s+/), list = [];
  while (FIGURE.test(words[words.length - 1]) || NIL.test(words[words.length - 1])) list.unshift(words.pop());
  if (list.length > 1 && /\d and$/.test(words.join(' '))) words.push(list.shift());                          // "net of discounts of 10 and 12": both are part of the name
  return { label: words.join(' '), list };
});

/** (loss)/profit, profit/(loss) and profit/loss are the first of the two; a (loss) by itself is a loss; a note's number is no part of a name */
const plain = (label) => label.replace(/(?<!(?:increase|profit|surplus|income|assets) ?\/? ?)\((loss|deficit|decrease)\)(?= (?:in|for|before|after|on|from)\b)/gi, '$1').replace(/ ?\/ ?\([^)]*\)|\([^)]*\) ?\/ ?|\([^)]*\)/g, ' ').replace(/\b([a-z]+) ?\/ ?[a-z]+\b/gi, '$1').replace(/\s*\bnotes?\b[\d, and]*$/i, '').replace(/(?: \d{1,2}[a-z]?(?: ?[,/&] ?\d{1,2}[a-z]?)*)+$/i, '').replace(/[.:$\s]+$/, '').replace(/ ?& ?/g, ' and ').replace(/\s+/g, ' ').trim();

/** a date with a line to itself, or a period ended on one: a heading that gives each column a line */
const alone = (line) => line !== undefined && line.replace(YEAR, '').replace(/\b(?:notes?|for|the|\d+ (?:months|weeks|days)|years?|period|ended|ending|unaudited)\b|[£$€\s]/gi, '') === '';
/** two days over two years: a heading whose rows are the day of each column, and then its year */
const OVER = new RegExp(`^(\\d\\d? ${MONTH}) (\\d\\d? ${MONTH}) (\\d{4}) (\\d{4})[£$€ ]*$`, 'i');
/** where a year's column is: the last of its first run, so that of three funds and their total it is the total */
const seat = (columns, y) => { let k = columns.indexOf(y); while (columns[k + 1] === y) k++; return k; };

const items = calm((pages) => {
  const out = []; let table = 0;
  for (const { n, lines } of pages) {
    let statement = null, columns = [], noted = false, reached = 0, above = '', aside = -9, parts = [], filled = false;
    const at = (i) => { const own = heads(lines[i]), two = `${lines[i - 1]} ${lines[i]}`; return own.length > 0 ? own : OVER.test(two) ? heads(two.replace(OVER, '$1 $3 $2 $4')) : alone(lines[i]) && alone(lines[i - 1]) ? heads(two) : own; };
    lines.forEach((raw, i) => {
      const titled = (l) => TITLES.find(([, test]) => test.test(l.replace(/[()]/g, ''))), line = raw.replace(/\s+/g, ' ').trim(), row = figures(line), years = at(i);
      let { label, list } = row;
      const sum = years.length === 0 && (list.length > 1 || list.some((t) => t.includes(','))), short = line.length < 160 && !/[.;]$/.test(line) && !(line.endsWith(':') && line.split(' ').length > 8), title = short && !sum && i - aside > 4 && (titled(line) || (titled(above) ? undefined : titled(`${above} ${line}`)));                                      // a title may run over two lines
      if (ASIDE.test(line)) { if (list.length > 0) return; statement = null; aside = i; } else if (!sum && OTHER.test(line)) statement = null;                    // a row of figures is no title
      else if (title && lines.slice(i, i + 9).some((_, k) => at(i + k).length > 0)) { statement = title[0]; reached = 0; table++; filled = false; }
      if (years.length > 0) {
        if (filled) { table++; filled = false; }                                                            // another heading of years is another table
        const near = lines.slice(Math.max(0, i - 2), i + 1), twin = years.length === 2 && years[0] === years[1];
        columns = new Set(years).size < years.length && near.some((l) => PART.test(l) || (twin && BOTH.test(l))) ? [] : twin ? [years[0], years[0] - 1] : years; parts = []; noted = lines.slice(Math.max(0, i - 1), i + 2).some((l) => /\bnotes?\b/i.test(l)); above = ''; return;
      }
      if (list.length === 0) {
        const funds = line.split(' ').filter((w) => !/^funds?$/i.test(w));                                  // a column for each fund, then the total of each year
        if (/ total total$/i.test(funds.join(' ')) && columns.length === 2) columns = [...funds.slice(1).map(() => columns[0]), columns[1]];
        if (short && statement !== null && /[a-z]/i.test(line)) parts = [{ name: plain(line).replace(/ (?:from|on)$/i, ''), sums: [] }, ...parts].slice(0, 9);
        above = short ? line : ''; return;                                                                  // a sentence is no part of a title or a name
      }
      const was = above; above = '';
      if (statement === null || columns.length === 0 || line.length > 400) return;
      // last year | name | this year: a year on either side of the name
      const first = label.split(' ')[0], each = [...new Set(columns)], fit = () => [each, columns].find((c) => list.length === c.length || (list.length === c.length + 1 && MARK.test(list[0])));
      if (columns.length === 2 && columns[0] === Math.min(...columns) && FIGURE.test(first)) { label = label.slice(first.length + 1); list = [...list.slice(0, -1), first, list[list.length - 1]]; }
      // the same figures twice on a row: the line, and what the lines come to so far
      if (fit() === undefined && list.slice(-each.length).join() === list.slice(-2 * each.length, -each.length).join()) list = list.slice(0, -each.length);
      const wide = fit();
      if (wide === undefined) return;
      const own = list.slice(list.length - wide.length), sums = own.map(amount);
      const unnamed = !/[a-z]/i.test(label) || /^total$/i.test(label);
      if (unnamed) {                                                // a total with no name of its own is its heading's, when what stands under that heading comes to it
        const whole = parts.find((p) => p.sums.length === sums.length && p.sums.every((x, k) => Math.abs(x - sums[k]) < 1.5 * places(sums[k])));
        if (whole === undefined || /^other\b/i.test(whole.name)) return;
        label = `Total ${whole.name}`;
      } else if (!/^total\b/i.test(label)) for (const p of parts) p.sums = p.sums.length === 0 ? sums : p.sums.map((x, k) => x + sums[k]);
      const newest = Math.max(...each), last = Math.max(...each.filter((y) => y !== newest)), name = plain(/^(?:creditors|debtors)/i.test(was) ? `${was} ${label}` : label);     // whose amounts they are is on the line above
      if (list.length > wide.length) reached = parseInt(list[0].replace('(', ''), 10);
      // a small number first may be a note's, with a year left blank: it is only when the notes have not got near it that it is a figure
      else if (noted && !(statement === 'risk' && SUM.test(name)) && NOTE.test(own[0]) && Number(own[0]) < reached + 10 && (Math.abs(sums[1]) > 99 || (statement === 'risk' && sums[1] < 0))) return;
      const lost = LOSS.test(name.toLowerCase()) && own.every((t) => amount(t) >= 0) ? -1 : 1, of = (y) => lost * amount(own[seat(wide, y)]) || 0;     // a loss with no bracket on its row is a loss, and cash used is cash gone
      out.push({ page: n, row: i + 1, table, statement, label: name, now: of(newest), before: of(last), ...(unnamed ? { unnamed } : {}) }); filled = true;
    });
  }
  return out;
});

/** the same two amounts, or the same printed in thousands or in millions */
const places = (x) => 10 ** -(String(x).split('.')[1] || '').length;
const alike = (a, b) => [1e-6, 1e-3, 1, 1e3, 1e6].some((k) => [[a.now, b.now], [a.before, b.before]].every(([x, y]) => Math.abs(Math.abs(x) - k * Math.abs(y)) <= 0.6 * (k === 1 ? 0 : Math.max(places(x), k * places(y)))));
/** the line of its kind a statement is known by. Debt by itself, twice, is what falls due within a year and then the rest */
const known = (what, hits) => {
  const name = (x) => x.label.toLowerCase(), named = hits.filter((x) => !x.unnamed), made = hits.filter((x) => x.unnamed), best = (l) => l.filter((x) => BEST[what]?.test(name(x)));
  return best(named)[0] || best(made).pop() || (what === 'borrowings' ? named.filter((x) => name(x) === name(named[0])).pop() : named[0]) || made.pop();     // a total with no name may be one on the way: the last is the one
};
const evidence = calm((list) => {
  const out = { lines: [] };
  for (const [reader, keys] of Object.entries(KEYS)) {
    out[reader] = [0, 0];
    const tables = new Map();
    for (const x of list) if (x.statement === reader) for (const [what, , test] of keys) if (test.test(x.label.toLowerCase().replace(/^consolidated /, ''))) { if (!tables.has(x.table)) tables.set(x.table, {}); (tables.get(x.table)[what] ||= []).push(x); }
    const all = [...tables].filter(([, t]) => !(t['what came in'] || []).some((x) => x.now === 100 && x.before === 100));                 // a table of percentages
    // the first table with two of the lines is the statement. Another is the company's own when it repeats one of them, or when it has
    // none of them and stands no more than two tables from one that does: a statement may run over three pages
    const [, first] = all.find(([, t]) => Object.keys(t).length > 1) || all[0] || [], both = (t) => Object.keys(t).filter((what) => what in first), own = all.filter(([, t]) => both(t).some((what) => t[what].some((a) => first[what].some((b) => alike(a, b)))));
    const kept = all.filter((x) => own.includes(x) || (both(x[1]).length === 0 && own.some(([at]) => Math.abs(at - x[0]) < 3))).map(([, t]) => t).sort((a, b) => Object.keys(b).length - Object.keys(a).length);
    for (const [what, sign] of keys) {
      const from = kept.find((t) => what in t);
      if (from === undefined) continue;
      const { table, unnamed, ...line } = known(what, from[what]);
      const same = Math.sign(line.now) === Math.sign(line.before), size = (x) => (sign === -1 && same ? Math.abs(x) : x);   // a cost is a cost with or without brackets
      const way = sign * Math.sign(size(line.now) - size(line.before)) || 0;
      if (way === 1) out[reader][0]++;
      if (way === -1) out[reader][1]++;
      out.lines.push({ reader, what, way, ...line });
    }
  }
  return out;
});
return { rows, heads, figures, items, evidence };
})();

// ── src/printed.mjs
const M56 = (() => {
// printed.mjs — a printed set of accounts, as the line reader wants it. On a web page a row of a table is one line, however long
// its name, and so is a paragraph. On paper both wrap: "Creditors: amounts falling due within one" stands on one line, the figures
// on the next and "year" on a third, and one line in nine of a British filing was lost that way. This undoes what paper did:
//   a row has its whole name again, from the lines above and below its figures
//   a sentence is one line again: in pieces, one of them may pass for a title or for a heading of years
//   a heading that wraps is one line again, and a title too far above its years is said again beside them
//   the pages are one run of lines, so that a statement is not cut where the paper ends
//   a statement whose title was not printed is known by lines that stand in no other table
//   a page that runs off the paper is not read, and is named: half a figure looks like a whole one
// The line reader itself, accounts.mjs, is asked what it has a use for, so there is one list of names.
//   known(name)    → whether the line reader has a use for a line of that name
//   spaced(name)   → a name in capitals with the space back that was set too close to be seen: CAPITALAND RESERVES
//   sound(pages)   → the pages, those that run off the paper with no lines and with that for their state
//   whole(pages)   → { lines, page, row }: the lines, and for each the page it is on and which line of that page it was
//   taken(pages)   → what the line reader makes of it, each line with its page and its place on that page
const { items, evidence, figures, heads } = M55;
const { calm } = M12;

const TITLES = ['Income statement', 'Cash flow statement', 'Balance sheet'], REACH = 30, LONG = 160;
/** a name is wrapped only where its next word had no room. How wide a name is on paper, near enough: a small letter 2, a capital 2.5, a thin one 1. This much of the widest near by is taken for the edge */
const EDGE = 0.8, wide = (name) => 2 * name.length + (name.match(/[A-Z]/g) || []).length / 2 - (name.match(/[fijlrtI .,:;'’()/-]/g) || []).length;
/** a line that starts in the middle of something: with a small letter, with a word that starts nothing, or as the one word a name still lacked. "(Loss)/profit" is a start */
const OPENS = /^[a-z&]|^\([^A-Z]|^\d{1,2}\)|^(?:AND|OR|OF|TO|BY|THAN|WITH|FOR|FROM|IN|BEFORE|AFTER|ATTRIBUTABLE|AMONG|(?:SHARES )?AVAILABLE)\b/, LASTS = /^(?:(?:year|period):?|equivalents|activities|operations|liabilities|income|shares|corporation|company|limited|inc|plc)\.?$/i;
/** and one that stops there. "Income from" stops nowhere, it is the heading of what stands under it; and "OPERATING PROFIT and" is one caption of two */
const HANGS = /(?:\b(?:and|or|of|in|for|to|by|the|an?|at|with|before|after|less|over|than|per|its|among|restricted|discretionary|the financial|and total)|s['’]|[,(&/–—-])$/i, CAPTION = /(?:^|[A-Z]{2} )and$/;
/** after one of these a name goes on whether or not there was room */
const STOPS = /\b(?:the|for|of|than)$/i;
/** what goes on with one of these is the rest of a name even where there was room, when the reader knows the whole and not what it has so far: "of year", "within one year" */
const RESTS = /^(?:of|in|at|for|to|from|and|or|by|the|than|within|after|before|falling|due|year|period)\b/;
/** a heading of columns wraps as well: "Unrestricted Restricted" over "funds funds Total funds", and a date before its month or its year. A year that was restated has that word under it, and stands higher than the years beside it: "2024 2023" over "2025 as restated as restated", with a line of raised marks between or without. And over the change in a year stands that word: "Increase" over "2025 from 2024", which is no two years */
const KINDS = /^(?:(?:unrestricted|restricted|designated|general|endowment|total) ?)+$/i, FUNDS = /^funds?\b/i, BROKEN = /(?<![./\d-])\b(?:\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)$/i, AGAIN = /\(?\b(?:(?:as )?(?:revised|restated)|as (?:adjusted|recast))\b\)?/gi, ONCE = /^\(?(?:as )?(?:revised|restated)\)?$/i, RAISED = /^(?:\(?[1-9a-z]\)?(?: |$))+$/i, CHANGE = /\b(?:increase|decrease|change)s?\)?$/i, SINCE = /\bfrom (?:19|20)\d\d\b/i, YEARS = /^(?:(?:\d{1,2}[./]\d{1,2}[./]\d\d|(?:19|20)\d\d)(?: |$))+$/;
/** the lines that together stand in no table but that statement, whether or not its title was printed */
const MARKS = [['risk', TITLES[2], [/^(?:total assets less current liabilities|capital and reserves)\b/i]], ['macro', TITLES[0], [/^administrative expenses\b/i, /^(?:gross|operating) (?:profit|loss)\b/i]], ['flow', TITLES[1], [/^net cash\b.*\boperating activities\b/i, /^cash flows? from investing activities\b/i]]];
/** the number of a note: 5, 12, 5.1 */
const NOTE = /^[1-9]\d?(?:\.\d)?$/;

const known = calm((name) => TITLES.some((title) => evidence(items([{ n: 1, lines: [title, '2026 2025', `${name} 20 10`] }])).lines.length > 0));

/** a line that names a statement */
const title = calm((text) => evidence(items([{ n: 1, lines: [text, '2026 2025', 'Turnover 20 10', 'Net assets 20 10', 'Net cash from operating activities 20 10'] }])).lines.length > 0);

const spaced = calm((label) => {
  // last year's figure may stand before the name
  const first = label.split(' ')[0], lead = figures(first).list.length === 1 ? `${first} ` : '', name = label.slice(lead.length);
  return lead + ([...name.matchAll(/(?<=[A-Z])(?=(?:AND|AFTER|ASSETS|AT|ACTIVITIES)\b)/g)].map(({ index: k }) => `${name.slice(0, k)} ${name.slice(k)}`).find((two) => (!known(name) && known(two)) || (!title(name) && title(two))) || name);
});

/** what stands with no gap on paper: 2025December, Note20262025, year 5(502,368)(491,002), year 4(668)(668); or with one too many: (20,586 ). In "42,487,0552,487,055" the 4 may be a note's, so
 *  figures with no brackets are parted only where no note can stand: after the name of a sum, or with no name at all */
const SUM = /^(?:(?:net|total|capital and|shareholders?|members|equity)\b[^\d(]*)?$/i, PAIR = /(?<![\d,])(\d{1,3}(?:,\d{3})+)(?=\d{1,3}(?:,\d{3})+(?![\d,]))/g;
const parted = (text) => {
  const apart = text.replace(/(?<=\(\d[\d,.]*) \)/g, ')').replace(/(\(\d{1,3}\))(\(\d{1,3}\))$/, ' $1 $2').replace(/((?:19|20)\d\d)(?=(?:19|20)\d\d\b)/g, ' $1 ').replace(/\b((?:19|20)\d\d)(?=[A-Z][a-z])/g, '$1 ').replace(/(?<=[a-z\d)])(?=\(\d{1,3}(?:,\d{3})+\))/g, ' ').trim(), k = apart.search(/\d/), name = apart.slice(0, k);
  return k >= 0 && SUM.test(name) ? name.replace(/[a-z’']$/i, '$& ') + apart.slice(k).replace(PAIR, '$1 ') : apart;
};

/** a row that breaks off inside its last figure: 570,062 473,96 or (395,402) 357,271 (1. Or before its decimals, when it is a line the reader wants: no company gives this year as 30,418.0 and last year as 29,913 */
const broken = (text) => { const row = text.replace(/[£$€]|\.$/g, ' ').trim(), [last, end] = row.split(/\s+/).slice(-2); return end !== undefined && figures(last).list.length === 1 && (/^\(?\d{1,3}(?:,\d{3})*,\d{0,2}$|^\((?!(?:19|20)\d\d$)\d[\d,]*$/.test(end) || (/\.\d+\)?$/.test(last) && /^[1-9][\d,]*$/.test(end) && known(figures(row).label))); };
const sound = calm((pages) => pages.map((p) => (p.lines.filter(broken).length > 1 ? { ...p, state: 'cut off', lines: [] } : p)));

const YEAR = /\b(?:19|20)\d\d\b/;
/** in a table with last year on the left the name stands between the two figures: what stands before it */
const leads = (label) => (label.match(/^\(?\d[\d,]*\)? (?=.*[a-z])|^[-–—] (?=.*[a-z])/i) || [''])[0];
/** one line of a page: its name and its figures, and whether it is a row of a table, words that may belong to one, words with
 *  their note's number behind them, or the end of a name with two years in it: "shares outstanding at 2026 and 2025" */
const line = (page, row, text, two) => {
  const { label: said, list } = figures(text), lead = two ? leads(said) : '', label = said.slice(lead.length);
  const short = label.length < LONG, years = heads(text).length > 0, full = short && list.length > (lead === '' ? 1 : 0) && (!years || (YEAR.test(label) && !list.some((x) => YEAR.test(x)))), name = full || !years ? spaced(label) : text, free = short && !years && /[a-z]|^\d{1,2}\)$/i.test(name) && !/^\((?:[a-z]|continued)\)$/i.test(name);
  return { page, row, text: name === text || name === label ? text : [lead + name, ...list].join(' '), lead, name, list, full, words: free && lead === '' && list.length === 0, noted: free && list.length === 1 && NOTE.test(list[0]), tail: short && years && !full && /^[a-z]/.test(text) };
};

/** running text: eight words or more, and more than half of them start with a small letter */
const prose = (text) => { const list = text.split(' '); return list.length > 7 && 2 * list.filter((w) => /^[a-z]/.test(w)).length > list.length; };
const goes = (upper, lower, edge) => prose(upper) && !/[.:;]$/.test(upper) && ![upper, lower].some((l) => /\d{4} \d{4}$/.test(l)) && lower !== '' && (prose(lower) || heads(lower).length === 0) && wide(`${upper} ${lower.split(' ')[0]}`) > edge;

/** over narrow columns each date of a heading wraps by itself: "30 31 March" over "September 2025" over "2026". Two years on one line stand in the order of their columns;
 *  on two lines nothing says which is on the left. But every line has a piece of the left column's date and then a piece of the right one's. So the words are dealt out in
 *  every way there is, and a way counts when it leaves two whole dates. Where several do, it is one with a date that is printed above, the sheet's own; and where years
 *  stand one over the other, as a restated one does, this year comes first */
const AUDIT = '\\(?(?:un)?audited\\)?', MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[.,]?', NTH = '\\d{1,2}(?:st|nd|rd|th)?,?', WORD = `(?:for|the|from|to|years?|periods?|months|weeks|days|ended|ending|end|${AUDIT})`, DATE = `(?:${NTH} ${MONTH} |${MONTH} ${NTH} )?(?:19|20)\\d\\d|\\d{1,2}[./]\\d{1,2}[./](?:\\d{4}|\\d\\d)`;
const REST = '\\(?(?:as )?(?:revised|restated)\\)?', PIECE = new RegExp(`^(?:(?:[£$€]\\S*|notes?|\\(?as|${REST}|${NTH}|${MONTH}|${WORD}|[-–—]|${DATE})(?: |$))+$`, 'i'), COLUMN = new RegExp(`^(?:(?:\\d{1,2} )?${WORD} )*(?:(?:${DATE}) (?:to|[-–—]) )?(${DATE})(?: (?:${REST}|${AUDIT}))?$`, 'i'), DATES = new RegExp(DATE, 'gi');
/** the date of a column's heading, or '' when it is no heading of one */
const dated = (words) => (words.join(' ').match(COLUMN) || ['', ''])[1];
const when = (date) => { const [d, m, y] = /[./]/.test(date) ? date.split(/[./]/) : [(date.match(/\b\d{1,2}(?!\d)/) || [0])[0], 1 + 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf((date.match(/[a-z]{3}/i) || ['-'])[0].toLowerCase()) / 3, date.slice(-4)]; return 1e4 * `20${y}`.slice(-4) + 100 * m + Number(d); };
const dealt = (lines) => {
  const out = [...lines];
  lines.forEach((_, from) => {
    // as far as there are pieces of dates. A line with nothing of a date on it is not dealt out: "£ £", "Notes", "as restated"
    const rest = out.slice(from, from + REACH), run = rest.slice(0, rest.findIndex((l) => !PIECE.test(l)) >>> 0).map((l, k) => [from + k, l.replace(/[£$€]\S*|\bnotes?\b/gi, ' ').trim().split(/\s+/)]).filter(([, w]) => w[0] !== '' && !ONCE.test(w.join(' ')));
    if (run.length < 2 || run.some(([, w]) => (w.join(' ').match(DATES) || []).length > 1) || run.reduce((n, [, w]) => n * (w.length + 1), 1) > 5000) return;
    // a whole date on a line of its own, and a lone year on another: that is the date of the page, over a heading of one column
    const page = run.some(([, w]) => dated(w).length > 4), ways = run.reduce((all, [, w]) => all.flatMap(([a, b]) => Array.from({ length: w.length + 1 }, (_, k) => [[...a, ...w.slice(0, k)], [...b, ...w.slice(k)]])), [[[], []]])
      .map((two) => [two.flat().join(' '), ...two.map(dated)]).filter(([, a, b]) => a !== '' && b !== '' && !(page && (a.length > 4) !== (b.length > 4)));
    const above = out.slice(0, from).join(' ').toLowerCase(), own = ways.filter(([, a, b]) => above.includes(a.toLowerCase()) || above.includes(b.toLowerCase())), best = own.length > 0 ? own : ways;
    // one date twice is no heading of two years
    const way = best.find(([, a, b]) => when(a) > when(b)) || best.find(([, a, b]) => when(a) < when(b)); if (!way) return;
    const note = run.some(([k]) => /\bnotes?\b/i.test(out[k])); for (const [k] of run) out[k] = ''; out[run[run.length - 1][0]] = (note ? 'Notes ' : '') + way[0];
  });
  return out;
};

const headed = (lines) => {
  const out = dealt(lines), wraps = (upper, lower) => (KINDS.test(upper) && FUNDS.test(lower)) || (CHANGE.test(upper) && SINCE.test(lower)) || (BROKEN.test(upper) && heads(upper).length + heads(lower).length === 0 && heads(`${upper} ${lower}`).length > 0);
  for (let i = 1; i < out.length; i++) {
    if (YEARS.test(out[i - 1]) && RAISED.test(out[i]) && `${out[i + 1]}`.match(AGAIN)) { out[i] = out[i - 1]; out[i - 1] = ''; }
    const years = YEARS.test(out[i - 1]) ? out[i - 1].split(' ') : [], lifted = years.length > 0 && (out[i].match(AGAIN) || []).length === years.length && !/[a-z]{2} [a-z]/.test(out[i].replace(AGAIN, ''));
    if (lifted || wraps(out[i - 1], out[i])) { out[i] = lifted ? out[i].replace(AGAIN, () => years.shift()) : `${out[i - 1]} ${out[i]}`; out[i - 1] = ''; }
  }
  return out;
};

/** running text with the older year first is no heading: in a sentence years stand in no order of columns. "31, 2024; 5 shares issued and outstanding as of December 31, 2025 and" */
const tale = (text) => { const [first, then] = heads(text); return first < then && text.split(' ').filter((w) => /^[a-z]/.test(w) && !PIECE.test(w)).length > 3; };

/** what a narrow cell leaves behind. Its closing bracket: "(159,237 Amounts falling due" over ")". The number of a note, on a line between the two halves of a name.
 *  And with last year on the left, which the heading says when the older year stands first, half a row on each line: "48,323 TOTAL ASSETS LESS CURRENT" over
 *  "LIABILITIES 45,987". The lines, and of each whether it stands in such a table */
const mended = (lines) => {
  const out = [...lines, '', ''], two = []; let older = false;
  lines.forEach((_, i) => {
    if (/^\(\d[\d,]* /.test(out[i]) && out[i + 1] === ')') { out[i] = out[i].replace(' ', ') '); out[i + 1] = ''; }
    const own = figures(out[i]), k = out[i + 1] === '' ? i + 2 : i + 1, under = figures(out[k]), [first, then] = heads(out[i]);
    if (NOTE.test(out[i + 1]) && own.list.length === 0 && /^[a-z]/.test(out[i + 2]) && figures(out[i + 2]).list.length > 1) { out[i + 1] = `${out[i]} ${out[i + 1]}`; out[i] = ''; }
    if (first !== undefined && !tale(out[i])) older = first < then;
    two[i] = older;
    // half a row, with last year's figure and not this year's: it goes down to the line that has it
    if (older && own.list.length === 0 && under.list.length > 0 && leads(own.label) !== '' && leads(under.label) === '' && (OPENS.test(under.label) || LASTS.test(under.label) || HANGS.test(own.label))) { out[k] = `${out[i]} ${out[k]}`; out[i] = ''; }
  });
  return lines.map((_, i) => [out[i], two[i]]);
};

const whole = calm((pages) => {
  const all = sound(pages).flatMap((p) => mended(headed(p.lines.map(parted))).map(([text, two], k) => line(p.n, k + 1, text, two))), at = (k) => all[k] || { name: '' }, words = (k) => at(k).words;
  const once = (f, said = new Map()) => (x) => { if (!said.has(x)) said.set(x, f(x)); return said.get(x); }, names = once(title);
  // whose amounts they are is on the line above: "Creditors", and under it "Amounts falling due within one year"
  const knows = once((name) => known(/^amounts?\b/i.test(name) ? `Creditors ${name}` : name));
  // a line that stops in the middle of something, or before a colon, belongs to what stands under it; and one with a full stop is a sentence
  const ends = (k) => (words(k) || at(k).tail) && (!/[:.]$/.test(at(k).name) || LASTS.test(at(k).name)) && !(HANGS.test(at(k).name) && at(k + 1).full);
  // words with a note's number behind them have their figures on the next line when the reader has a use for the two together
  const noted = (k, rest) => at(k).noted && rest.some((x) => knows(`${at(k).name} ${x}`.trim()));
  all.forEach((own, i) => {
    if (!own.full) return;
    const edge = EDGE * Math.max(...all.slice(Math.max(0, i - REACH), i + REACH + 1).filter((l) => l.full && l.page === own.page).map((l) => wide(l.name)));
    let from = i, to = i, { name } = own;
    if (!/[a-z]/i.test(name.replace(/^\([a-z]\)$/, ''))) {
      // figures with no name of their own stand beside the middle of theirs; with a raised (1) or (a) before them, just above it
      if (words(i - 1) || noted(i - 1, ['', words(i + 1) ? at(i + 1).name : ''])) from--; else if (/^\([a-z\d]\)$/.test(name || own.list[0]) && words(i + 1)) to++; else return;
      name = all[from === i ? to : from].name;
    }
    let last = name;
    // piece: what is to be added, and both: the name with it
    const runs = (upper, lower, piece, both) => { const only = knows(both) && !knows(name); return (only && RESTS.test(lower)) || STOPS.test(upper) || (wide(`${upper} ${lower.split(' ')[0]}`) > edge && ((only && !knows(piece)) || OPENS.test(lower) || LASTS.test(lower) || (HANGS.test(upper) && !CAPTION.test(upper)))); };
    for (let up = at(from - 1).name; (words(from - 1) || (!knows(name) && noted(from - 1, [name]))) && runs(up, name, up, `${up} ${name}`); up = at(from - 1).name) { from--; name = `${up} ${name}`; }
    // "Total equity" is whole, and "LIABILITIES" under it is the next heading; and so is "EQUITY" under "Total assets"
    const next = (down) => (LASTS.test(down) && knows(name) && !knows(`${name} ${down}`)) || (/^total assets$/i.test(name) && /^(?:equity|liabilities)\b/i.test(down));
    for (let down = at(to + 1).name; ends(to + 1) && !next(down) && runs(last, down, down, `${name} ${down}`); down = at(to + 1).name) { to++; last = down; name = `${name} ${down}`; }
    if (from === to) return;
    const list = all.slice(from, i + 1).flatMap((l) => l.list);
    for (const l of all.slice(from, to + 1)) Object.assign(l, { text: '', words: false, noted: false, tail: false });
    own.text = [own.lead + spaced(name), ...list].join(' ');
  });
  // a row with two years in its name is no heading, and the reader has no use for it
  for (const l of all) if (l.full && heads(l.text).length > 0) l.text = '';
  // a sentence is one line again, as it is on a web page
  const most = new Map(); for (const l of all) if (!l.full && prose(l.text)) most.set(l.page, Math.max(most.get(l.page) || 0, EDGE * wide(l.text)));
  for (let i = 0, k = 0; i < all.length; i = ++k) for (let last = all[i].text; k + 1 in all && all[k + 1].page === all[i].page && !all[k].full && !all[k + 1].full && goes(last, all[k + 1].text, most.get(all[i].page)); all[k].text = '') { last = all[++k].text; all[i].text += ` ${last}`; }
  // what was joined leaves no empty line: how far a title stands from its years is counted in lines
  const left = all.filter((l) => l.text !== '' && !tale(l.text));
  // over narrow columns a heading may stand so tall that its years are out of the title's reach: the title is said again beside them
  left.forEach((l, k) => {
    if (heads(l.text).length === 0) return;
    let i = k - 1; while (i in left && k - i < REACH && left[i].text.split(' ').length < 4 && !names(left[i].text)) i--;
    if (i in left && k - i > 8 && names(left[i].text)) l.text = `${left[i].text} ${l.text}`;
  });
  return { lines: left.map((l) => l.text), page: left.map((l) => l.page), row: left.map((l) => l.row) };
});

const taken = calm((pages) => {
  const { lines, page, row } = whole(pages), read = (l) => evidence(items([{ n: 1, lines: l }])), told = read(lines);
  // no such statement by name: a table with the lines only that one has is it, whatever stands above its years. A table goes as far as
  // the next heading of years; where there is none, −1 >>> 0 is a number no page reaches
  const years = (l) => heads(l).length > 0, table = (k) => { const rest = lines.slice(k + 1, k + REACH); return rest.slice(0, rest.findIndex(years) >>> 0); };
  const lost = MARKS.filter(([reader]) => !told.lines.some((l) => l.reader === reader)), named = (k) => (lost.find(([, , marks]) => marks.every((m) => table(k).some((l) => m.test(l)))) || [])[1];
  const found = lost.length === 0 ? told : read(lines.map((l, k) => (years(l) && named(k) ? `${named(k)} ${l}` : l)));
  return { ...found, lines: found.lines.map((l) => ({ ...l, page: page[l.row - 1], row: row[l.row - 1] })) };
});
return { known, spaced, sound, whole, taken };
})();

// ── vendor/seed-laptop/zip.mjs
const M57 = (() => {
// ════════════════════════════════════════════════════════════════
// src/parse/zip.mjs — read a ZIP archive (and so DOCX and XLSX), only ever inside the sandbox (claim L2b).
//
//   entries(bytes)                  → { ok, entries: [{ name, method, flags, csize, usize, crc, offset }] } | refusal
//       from the central directory; refuses: no end record, an archive that does not start with a local file header or
//       has bytes after its end record (a file glued to another), more than MAX_ENTRIES entries, an encrypted entry,
//       a name that could reach outside the archive, a method other than stored or deflate, a declared total past
//       MAX_TOTAL or a ratio past MAX_RATIO (a zip bomb), and two entries with one name
//   read(bytes, entry, inflateRaw)  → Promise<{ ok, bytes } | refusal>   one entry, its size and CRC-32 checked;
//       inflateRaw(bytes, maxOut) is the platform's raw inflate with an output cap
// Pure apart from the inflate it is handed.
// ════════════════════════════════════════════════════════════════

const MAX_ENTRIES = 10000, MAX_TOTAL = 200 << 20, MAX_RATIO = 200, MAX_NAME = 512;
const no = (why) => ({ ok: false, why });
const u16 = (b, i) => b[i] | (b[i + 1] << 8);
const u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;

let TABLE = null;
function crc32(b) {
  if (!(ArrayBuffer.isView(b) && b instanceof Uint8Array)) return 0;
  if (!TABLE) TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function safeName(n) {
  return typeof n === 'string' && n.length >= 1 && n.length <= MAX_NAME && !n.startsWith('/') && !n.includes('\\') && !/^[A-Za-z]:/.test(n) && !n.split('/').some((s) => s === '..');
}

function entries(bytes) {
  if (!(ArrayBuffer.isView(bytes) && bytes instanceof Uint8Array) || bytes.length < 22) return no('not a zip archive');
  if (u32(bytes, 0) !== 0x04034b50) return no('a zip archive starts with a local file header');
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (u32(bytes, i) === 0x06054b50 && i + 22 + u16(bytes, i + 20) === bytes.length) { end = i; break; }
  }
  if (end === -1) return no('the zip end record is not at the end of the file (bytes after it, or none)');
  const count = u16(bytes, end + 10), cdSize = u32(bytes, end + 12), cdAt = u32(bytes, end + 16);
  if (count > MAX_ENTRIES) return no('more than ' + MAX_ENTRIES + ' entries');
  if (cdAt + cdSize !== end) return no('the central directory is not where the end record says');
  const out = [], names = new Set();
  let at = cdAt, usum = 0, csum = 0;
  const td = new TextDecoder('utf-8', { fatal: true }), latin = new TextDecoder('latin1');
  for (let k = 0; k < count; k++) {
    if (at + 46 > end || u32(bytes, at) !== 0x02014b50) return no('central directory entry ' + k + ' is broken');
    const flags = u16(bytes, at + 8), method = u16(bytes, at + 10), crc = u32(bytes, at + 16), csize = u32(bytes, at + 20), usize = u32(bytes, at + 24);
    const nlen = u16(bytes, at + 28), xlen = u16(bytes, at + 30), clen = u16(bytes, at + 32), offset = u32(bytes, at + 42);
    if (at + 46 + nlen + xlen + clen > end) return no('central directory entry ' + k + ' runs past its directory');
    let name;
    try { name = flags & 0x800 ? td.decode(bytes.subarray(at + 46, at + 46 + nlen)) : latin.decode(bytes.subarray(at + 46, at + 46 + nlen)); } catch { return no('an entry name is not text'); }
    if (flags & 1) return no('an encrypted entry: ' + name.slice(0, 60));
    if (!safeName(name)) return no('an entry name that could reach outside the archive: ' + name.slice(0, 60));
    if (names.has(name)) return no('two entries named ' + name.slice(0, 60));
    if (method !== 0 && method !== 8) return no('entry ' + name.slice(0, 60) + ' uses compression method ' + method);
    if (offset + 30 > cdAt) return no('entry ' + name.slice(0, 60) + ' starts past the data');
    names.add(name);
    usum += usize; csum += csize;
    if (usum > MAX_TOTAL) return no('the archive would unpack to more than ' + MAX_TOTAL + ' bytes');
    out.push({ name, method, flags, csize, usize, crc, offset });
    at += 46 + nlen + xlen + clen;
  }
  if (usum > Math.max(csum, 1) * MAX_RATIO && usum > 1 << 20) return no('the archive unpacks ' + Math.round(usum / Math.max(csum, 1)) + ' times its size (a zip bomb)');
  return { ok: true, entries: out };
}

async function read(bytes, e, inflateRaw) {
  if (!(ArrayBuffer.isView(bytes) && bytes instanceof Uint8Array) || !e || typeof e.offset !== 'number') return no('not an entry');
  if (typeof inflateRaw !== 'function') return no('no inflate to read it with');
  const at = e.offset;
  if (at + 30 > bytes.length || u32(bytes, at) !== 0x04034b50) return no('entry ' + String(e.name).slice(0, 60) + ': no local header');
  const start = at + 30 + u16(bytes, at + 26) + u16(bytes, at + 28);
  if (start + e.csize > bytes.length) return no('entry ' + String(e.name).slice(0, 60) + ' runs past the file');
  const raw = bytes.subarray(start, start + e.csize);
  let data;
  if (e.method === 0) data = raw.slice();
  else {
    try { data = await inflateRaw(raw, e.usize); } catch { return no('entry ' + String(e.name).slice(0, 60) + ' does not inflate to its declared size'); }
    if (!(data instanceof Uint8Array)) return no('entry ' + String(e.name).slice(0, 60) + ' did not inflate');
  }
  if (data.length !== e.usize) return no('entry ' + String(e.name).slice(0, 60) + ' is not its declared size');
  if (crc32(data) !== e.crc) return no('entry ' + String(e.name).slice(0, 60) + ' fails its CRC-32');
  return { ok: true, bytes: data };
}
return { MAX_ENTRIES, crc32, safeName, entries, read };
})();

// ── vendor/seed-laptop/xml.mjs
const M58 = (() => {
// ════════════════════════════════════════════════════════════════
// src/parse/xml.mjs — the XML inside DOCX and XLSX, read only ever inside the sandbox (claim L2b).
//
// A deliberately small, non-validating reader: elements, attributes, text, CDATA, comments, processing instructions.
// A document type declaration is REFUSED, so no entity is ever defined or expanded (the billion-laughs and external
// entity tricks have nothing to stand on); only the five predefined entities and numeric character references are
// decoded. Depth and size are capped.
//
//   tree(text, caps?) → { ok, root } | { ok: false, why }   node = { name, attrs: { name: value }, kids: [node | text] }
//       caps { text, nodes, depth } lowers the caps (the tests check each cap at its exact edge with small ones); the
//       office reads with the defaults
//   walk(node, fn)        every element, depth first;  textIn(node) → the text under a node
// Pure and total.
// ════════════════════════════════════════════════════════════════

const MAX_DEPTH = 256, MAX_TEXT = 64 << 20, MAX_NODES = 2000000;
const no = (why) => ({ ok: false, why });
const capOf = (c, k, d) => { try { const x = c[k]; return Number.isSafeInteger(x) && x > 0 ? x : d; } catch { return d; } };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(s) {
  if (typeof s !== 'string') return '';
  return s.replace(/&(#x[0-9A-Fa-f]{1,6}|#[0-9]{1,7}|[A-Za-z]+);/g, (m, e) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : '�';
    }
    return Object.prototype.hasOwnProperty.call(ENT, e) ? ENT[e] : m;
  });
}

function tree(text, caps) {
  const c = Object(caps);
  const maxText = capOf(c, 'text', MAX_TEXT), maxNodes = capOf(c, 'nodes', MAX_NODES), maxDepth = capOf(c, 'depth', MAX_DEPTH);
  if (typeof text !== 'string' || text.length > maxText) return no('XML is text of at most ' + maxText + ' characters');
  const root = { name: '#document', attrs: {}, kids: [] };
  const stack = [root];
  let i = 0, nodes = 0;
  for (;;) {   // every pass moves i on, or ends
    const lt = text.indexOf('<', i);
    if (lt === -1) { const t = text.slice(i); if (t.trim()) stack[stack.length - 1].kids.push(decode(t)); break; }
    if (lt > i) { const t = text.slice(i, lt); if (stack.length > 1) stack[stack.length - 1].kids.push(decode(t)); }
    if (text.startsWith('<!--', lt)) { const e = text.indexOf('-->', lt + 4); if (e === -1) return no('a comment never ends'); i = e + 3; continue; }
    if (text.startsWith('<![CDATA[', lt)) { const e = text.indexOf(']]>', lt + 9); if (e === -1) return no('a CDATA section never ends'); stack[stack.length - 1].kids.push(text.slice(lt + 9, e)); i = e + 3; continue; }
    if (text.startsWith('<!', lt)) return no('a document type declaration is refused: no entities are ever defined');
    if (text.startsWith('<?', lt)) { const e = text.indexOf('?>', lt + 2); if (e === -1) return no('a processing instruction never ends'); i = e + 2; continue; }
    const gt = text.indexOf('>', lt + 1);
    if (gt === -1) return no('a tag never ends');
    const body = text.slice(lt + 1, gt);
    if (body[0] === '/') {
      const name = body.slice(1).trim();
      const top = stack.pop();
      if (!top || top.name !== name || stack.length === 0) return no('a closing tag </' + name.slice(0, 40) + '> does not match');
      i = gt + 1; continue;
    }
    const selfClose = body.endsWith('/');
    const m = /^([A-Za-z_][\w.:-]*)/.exec(body);
    if (!m) return no('a tag has no name');
    const node = { name: m[1], attrs: {}, kids: [] };
    const re = /([A-Za-z_][\w.:-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
    let a;
    const rest = body.slice(m[1].length, selfClose ? -1 : undefined);
    while ((a = re.exec(rest))) node.attrs[a[1]] = decode(a[3] !== undefined ? a[3] : a[4]);
    if (++nodes > maxNodes) return no('more than ' + maxNodes + ' elements');
    stack[stack.length - 1].kids.push(node);
    if (!selfClose) { stack.push(node); if (stack.length - 1 > maxDepth) return no('nested deeper than ' + maxDepth); }
    i = gt + 1;
  }
  if (stack.length !== 1) return no('an element never closes');
  return { ok: true, root };
}

function walk(node, fn) {
  if (typeof fn !== 'function') return;
  const todo = [node];
  while (todo.length) {
    const n = todo.pop();
    if (!n || typeof n !== 'object' || !Array.isArray(n.kids)) continue;
    fn(n);
    for (const k of [...n.kids].reverse()) todo.push(k);   // text and anything else is passed over above
  }
}

function textIn(node) {
  let s = '';
  const go = (n) => { if (!Array.isArray(n.kids)) throw new TypeError('not a node'); for (const k of n.kids) { if (typeof k === 'string') s += k; else go(k); } };   // never s += go(): s would be read before the recursion adds to it
  try { go(node); } catch { return ''; }
  return s;
}

const local = (name) => (typeof name === 'string' ? name.replace(/^.*:/, '') : '');
return { MAX_DEPTH, decode, tree, walk, textIn, local };
})();

// ── vendor/seed-laptop/office.mjs
const M59 = (() => {
// ════════════════════════════════════════════════════════════════
// src/parse/office.mjs — DOCX and XLSX, read only ever inside the sandbox (claims L2a, L2b).
//
//   macroOf(names, contentTypes) → why, or null: a macro part (vbaProject.bin) or a macro-enabled content type.
//                                   Office macros are REFUSED as a rule, whatever they hold.
//   docx(bytes, inflateRaw)      → { ok, paragraphs: [text], tables: [[[cell text]]] } | refusal
//   xlsx(bytes, inflateRaw)      → { ok, sheets: [{ name, cells: { A1: text | number | boolean } }] } | refusal
// ════════════════════════════════════════════════════════════════
const { entries, read } = M57;
const { tree, walk, textIn, local } = M58;

const no = (why) => ({ ok: false, why });
const td = new TextDecoder('utf-8');
const kidsNamed = (n, name) => n.kids.filter((k) => local(k.name) === name);   // a text kid has no name
/** The text of a rich string (a shared string, an inline string): its t, and the t of each run; a phonetic guide is not shown. */
const richText = (n) => n.kids.map((k) => (local(k.name) === 't' ? textIn(k) : local(k.name) === 'r' ? richText(k) : '')).join('');

function macroOf(names, contentTypes) {
  if (!Array.isArray(names) || typeof contentTypes !== 'string') return 'the file cannot be checked for macros, so it is refused';
  if (names.some((n) => typeof n === 'string' && (/(^|\/)vbaProject\.bin$/i.test(n) || /(^|\/)vbaData\.xml$/i.test(n)))) return 'the file carries an Office macro (vbaProject.bin): macros are refused as a rule';
  if (/macroEnabled|vbaProject/i.test(contentTypes)) return 'the file is macro-enabled: macros are refused as a rule';
  return null;
}

async function open(bytes, inflateRaw, want) {
  const z = entries(bytes);
  if (!z.ok) return z;
  const byName = new Map(z.entries.map((e) => [e.name, e]));
  const ct = byName.get('[Content_Types].xml');
  if (!ct) return no('an Office file has [Content_Types].xml');
  const ctr = await read(bytes, ct, inflateRaw);
  if (!ctr.ok) return ctr;
  const why = macroOf([...byName.keys()], td.decode(ctr.bytes));
  if (why) return no(why);
  if (!byName.has(want)) return no('this is not the Office file it says: no ' + want);
  const xml = async (name) => {
    const e = byName.get(name);
    if (!e) return null;
    const r = await read(bytes, e, inflateRaw);
    if (!r.ok) return r;
    const t = tree(td.decode(r.bytes));
    return t.ok ? t.root : t;
  };
  return { ok: true, xml };
}

function paragraphText(p) {
  let s = '';
  walk(p, (n) => {
    const l = local(n.name);
    if (l === 't') s += textIn(n);
    else if (l === 'tab') s += '\t';
    else if (l === 'br' || l === 'cr') s += '\n';
  });
  return s;
}

async function docx(bytes, inflateRaw) {
  if (typeof inflateRaw !== 'function') return no('no inflate to read it with');
  const o = await open(bytes, inflateRaw, 'word/document.xml');
  if (!o.ok) return o;
  const doc = await o.xml('word/document.xml');
  if (doc.ok === false) return no('word/document.xml does not read: ' + doc.why);   // open() found it, so it is there
  const paragraphs = [], tables = [];
  const visit = (node) => {
    for (const k of node.kids) {
      if (typeof k !== 'object') continue;
      const l = local(k.name);
      if (l === 'p') paragraphs.push(paragraphText(k));
      else if (l === 'tbl') {
        const t = [];
        for (const tr of kidsNamed(k, 'tr')) t.push(kidsNamed(tr, 'tc').map((tc) => kidsNamed(tc, 'p').map(paragraphText).join('\n')));
        tables.push(t);
      } else visit(k);   // a wrapper (sdt, customXml, ins, smartTag…): its paragraphs are the document's too
    }
  };
  visit(doc);   // from the root down: w:document, w:body, and every wrapper in them
  return { ok: true, paragraphs, tables };
}

function cellIndex(ref) {
  const m = typeof ref === 'string' ? /^([A-Z]{1,3})([0-9]{1,7})$/.exec(ref) : null;
  if (!m) return null;
  let col = 0;
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { col, row: Number(m[2]) };
}

async function xlsx(bytes, inflateRaw) {
  if (typeof inflateRaw !== 'function') return no('no inflate to read it with');
  const o = await open(bytes, inflateRaw, 'xl/workbook.xml');
  if (!o.ok) return o;
  const wb = await o.xml('xl/workbook.xml');
  if (wb.ok === false) return no('xl/workbook.xml does not read: ' + wb.why);   // open() found it, so it is there
  const rels = await o.xml('xl/_rels/workbook.xml.rels');
  const target = {};
  walk(rels, (n) => { if (local(n.name) === 'Relationship') target[n.attrs.Id] = n.attrs.Target; });   // walk passes over a missing or refused part
  const shared = [];
  walk(await o.xml('xl/sharedStrings.xml'), (n) => { if (local(n.name) === 'si') shared.push(richText(n)); });
  const sheets = [];
  const list = [];
  walk(wb, (n) => { if (local(n.name) === 'sheet') list.push(n); });
  for (const s of list) {
    const rid = Object.entries(s.attrs).find(([k]) => local(k) === 'id');
    let path = rid ? target[rid[1]] : null;
    if (!path) continue;
    path = path.startsWith('/') ? path.slice(1) : 'xl/' + path.replace(/^\.\//, '');
    const sh = await o.xml(path);
    if (sh === null || sh.ok === false) return no('sheet ' + String(s.attrs.name).slice(0, 40) + ' does not read');
    const cells = {};
    walk(sh, (c) => {
      if (local(c.name) !== 'c' || !cellIndex(c.attrs.r)) return;
      const t = c.attrs.t || 'n';
      const vt = kidsNamed(c, 'v').map(textIn).join('');
      let value;
      if (t === 's') value = shared[Number(vt)];
      else if (t === 'inlineStr') value = kidsNamed(c, 'is').map(richText).join('');
      else if (t === 'str' || t === 'e') value = vt;
      else if (t === 'b') value = vt === '1';
      else value = vt === '' ? undefined : Number(vt);
      if (value !== undefined && !Number.isNaN(value)) cells[c.attrs.r] = value;
    });
    sheets.push({ name: String(s.attrs.name || ''), cells });
  }
  if (!sheets.length) return no('the workbook names no sheet it holds');
  return { ok: true, sheets };
}
return { macroOf, docx, cellIndex, xlsx };
})();

// ── vendor/docdec/inflate.mjs
const M60 = (() => {
// inflate.mjs — DEFLATE (RFC 1951) and zlib (RFC 1950) decoding in whole-number arithmetic. It is the one decompressor the PDF reader stands on: a PDF's pages are
// stored squeezed, and a reader that cannot unsqueeze them can read nothing. Written here, not fetched, so the same bytes decode the same way in a browser tab, a worker
// and the offline runner, with no package and no network. Pure and total: junk in is { ok:false, why }, never a throw; a stream may not claim more than `max` bytes.
//   inflateRaw(bytes, max?)  → { ok, bytes } | { ok:false, why }     the bare DEFLATE stream
//   zlib(bytes, max?)        → { ok, bytes } | { ok:false, why }     two header bytes, DEFLATE, the Adler-32 of the output (it must match)
//   adler32(bytes)           → the Adler-32 checksum, a whole number
const MAX_OUT = 512 * 1024 * 1024;
const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** adler32(bytes) → the Adler-32 of the bytes, an unsigned whole number */
function adler32(bytes) {
  let a = 1, b = 0;
  const n = bytes && bytes.length ? bytes.length : 0;
  for (let i = 0; i < n; i++) { a = (a + bytes[i]) % 65521; b = (b + a) % 65521; }
  return ((b << 16) | a) >>> 0;
}

// a canonical Huffman code from its code lengths: how many codes of each length, and the symbols in code order. null when the lengths over-subscribe the code.
function huffman(lengths, n) {
  const count = new Uint16Array(16), symbol = new Uint16Array(n);
  for (let i = 0; i < n; i++) count[lengths[i]]++;
  let left = 1;
  for (let len = 1; len < 16; len++) { left <<= 1; left -= count[len]; if (left < 0) return null; }
  const offs = new Uint16Array(16);
  for (let len = 1; len < 15; len++) offs[len + 1] = offs[len] + count[len];
  for (let i = 0; i < n; i++) if (lengths[i] !== 0) symbol[offs[lengths[i]]++] = i;
  return { count, symbol };
}

let FIXED = null;
function fixedTables() {
  if (FIXED) return FIXED;
  const l = new Uint8Array(288);
  for (let i = 0; i < 144; i++) l[i] = 8;
  for (let i = 144; i < 256; i++) l[i] = 9;
  for (let i = 256; i < 280; i++) l[i] = 7;
  for (let i = 280; i < 288; i++) l[i] = 8;
  const d = new Uint8Array(32).fill(5);
  FIXED = { lit: huffman(l, 288), dist: huffman(d, 32) };
  return FIXED;
}

/** inflateRaw(bytes, max) → { ok:true, bytes } | { ok:false, why }: the DEFLATE stream decoded; "why" names what is wrong with it */
function inflateRaw(src, max = MAX_OUT) {
  if (!(src instanceof Uint8Array)) return { ok: false, why: 'not bytes' };
  const cap = Number.isInteger(max) && max > 0 ? Math.min(max, MAX_OUT) : MAX_OUT;
  let pos = 0, bitBuf = 0, bitCnt = 0, out = new Uint8Array(Math.min(Math.max(src.length * 4, 1024), cap)), o = 0;
  const fail = (why) => ({ ok: false, why });
  const bits = (need) => {
    while (bitCnt < need) {
      if (pos >= src.length) return -1;
      bitBuf |= src[pos++] << bitCnt;
      bitCnt += 8;
    }
    const v = bitBuf & ((1 << need) - 1);
    bitBuf >>>= need; bitCnt -= need;
    return v;
  };
  const decode = (h) => {
    let code = 0, first = 0, index = 0;
    for (let len = 1; len < 16; len++) {
      const b = bits(1);
      if (b < 0) return -1;
      code |= b;
      const c = h.count[len];
      if (code - c < first) return h.symbol[index + (code - first)];
      index += c; first += c; first <<= 1; code <<= 1;
    }
    return -2;
  };
  const room = (n) => {
    if (o + n <= out.length) return true;
    if (o + n > cap) return false;
    let size = out.length;
    while (size < o + n) size *= 2;
    const grown = new Uint8Array(Math.min(size, cap));
    grown.set(out.subarray(0, o));
    out = grown;
    return true;
  };
  let last = 0;
  while (!last) {
    last = bits(1);
    const type = bits(2);
    if (last < 0 || type < 0) return fail('the stream ends inside a block header');
    if (type === 0) {
      bitBuf = 0; bitCnt = 0;                                    // a stored block starts on a byte boundary
      if (pos + 4 > src.length) return fail('a stored block is cut short');
      const len = src[pos] | (src[pos + 1] << 8), nlen = src[pos + 2] | (src[pos + 3] << 8);
      pos += 4;
      if ((len ^ 0xffff) !== nlen) return fail('a stored block length does not match its check');
      if (pos + len > src.length) return fail('a stored block is cut short');
      if (!room(len)) return fail('the stream holds more than it may');
      out.set(src.subarray(pos, pos + len), o);
      o += len; pos += len;
    } else if (type === 1 || type === 2) {
      let lit, dist;
      if (type === 1) ({ lit, dist } = fixedTables());
      else {
        const nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4;
        if (nlen < 257 || ndist < 1 || ncode < 4) return fail('the stream ends inside a block header');
        if (nlen > 286 || ndist > 30) return fail('a code claims too many symbols');
        const lens = new Uint8Array(320);
        for (let i = 0; i < ncode; i++) { const v = bits(3); if (v < 0) return fail('the stream ends inside a block header'); lens[ORDER[i]] = v; }
        const lencode = huffman(lens.subarray(0, 19), 19);
        if (!lencode) return fail('the code lengths over-subscribe a code');
        const all = new Uint8Array(320);
        let idx = 0;
        while (idx < nlen + ndist) {
          const sym = decode(lencode);
          if (sym < 0) return fail(sym === -1 ? 'the stream ends inside a code' : 'a code is not in its table');
          if (sym < 16) all[idx++] = sym;
          else {
            if (sym === 16 && idx === 0) return fail('a length repeat has nothing to repeat');
            const extra = bits(sym === 16 ? 2 : sym === 17 ? 3 : 7);
            if (extra < 0) return fail('the stream ends inside a code');
            let rep = (sym === 18 ? 11 : 3) + extra;
            const val = sym === 16 ? all[idx - 1] : 0;
            if (idx + rep > nlen + ndist) return fail('a length repeat runs past the code');
            while (rep--) all[idx++] = val;
          }
        }
        if (all[256] === 0) return fail('a block has no end-of-block code');
        lit = huffman(all.subarray(0, nlen), nlen);
        dist = huffman(all.subarray(nlen, nlen + ndist), ndist);
        if (!lit || !dist) return fail('the code lengths over-subscribe a code');
      }
      for (;;) {
        const sym = decode(lit);
        if (sym < 0) return fail(sym === -1 ? 'the stream ends inside a block' : 'a code is not in its table');
        if (sym < 256) { if (!room(1)) return fail('the stream holds more than it may'); out[o++] = sym; continue; }
        if (sym === 256) break;
        const li = sym - 257;
        if (li >= 29) return fail('a length symbol is out of range');
        const eb = bits(LEXT[li]);
        if (eb < 0) return fail('the stream ends inside a block');
        const len = LBASE[li] + eb;
        const ds = decode(dist);
        if (ds < 0) return fail(ds === -1 ? 'the stream ends inside a block' : 'a code is not in its table');
        if (ds >= 30) return fail('a distance symbol is out of range');
        const db = bits(DEXT[ds]);
        if (db < 0) return fail('the stream ends inside a block');
        const d = DBASE[ds] + db;
        if (d > o) return fail('a copy reaches back before the start');
        if (!room(len)) return fail('the stream holds more than it may');
        for (let i = 0; i < len; i++) { out[o] = out[o - d]; o++; }
      }
    } else return fail('a block has a type that does not exist');
  }
  return { ok: true, bytes: out.slice(0, o) };
}

/** zlib(bytes, max) → { ok:true, bytes } | { ok:false, why }: a zlib stream (RFC 1950) decoded and held to its Adler-32 */
function zlib(src, max = MAX_OUT) {
  if (!(src instanceof Uint8Array)) return { ok: false, why: 'not bytes' };
  if (src.length < 6) return { ok: false, why: 'too short for a zlib stream' };
  const cmf = src[0], flg = src[1];
  if ((cmf & 15) !== 8) return { ok: false, why: 'not the deflate method' };
  if (((cmf * 256) + flg) % 31 !== 0) return { ok: false, why: 'the zlib header check fails' };
  if (flg & 32) return { ok: false, why: 'a preset dictionary is not supported' };
  const r = inflateRaw(src.subarray(2, src.length - 4), max);
  if (!r.ok) return r;
  const want = ((src[src.length - 4] << 24) | (src[src.length - 3] << 16) | (src[src.length - 2] << 8) | src[src.length - 1]) >>> 0;
  if (adler32(r.bytes) !== want) return { ok: false, why: 'the checksum does not match' };
  return r;
}

const DEFAULT = { MAX_OUT, adler32, inflateRaw, zlib };
return { MAX_OUT, adler32, inflateRaw, zlib, default: DEFAULT };
})();

// ── src/drop.mjs
const M61 = (() => {
// drop.mjs — what was dropped on the page, told by its own bytes and never by its name, and turned into what the readers
// take: text for the series reader, pages of lines for the filing reader.
//   kind(bytes)       → { kind: 'table' | 'web' | 'pdf' | 'word' | 'excel' | 'zip' | 'replay' | 'receipt' } or { kind: null, why }
//   text(bytes)       → the text, whichever way it was written down (UTF-8, UTF-16 as Excel saves it, or Windows-1252)
//   excel(bytes)      → { ok, text }: the sheet with the most numbers in it, as a table the series reader takes
//   word(bytes)       → { ok, pages }: a Word document as one page of lines, a table row to a line, in the order it is printed
//   inside(bytes)     → { ok, files: [{ name, bytes }] }: what a zip archive holds that can be read here, for the World Bank and
//                       many a statistics office hand out their tables in one; the tables that hold no series are left out
//                       each of these three answers { ok: false, why } for a file it cannot read, and never rejects
//   book(sheets)      → the text of the fullest sheet        sheet(cells) → one sheet, Excel's day numbers written as dates
//   pages(document)   → the lines of { paragraphs, tables, order }
const { cellIndex, docx, xlsx } = M59;
const { entries, read } = M57;
const { tree, local } = M58;
const { inflateRaw } = M60;
const { open } = M51;
const { calm } = M12;

const MARKS = [
  ['25504446', 'pdf'], ['4c565431', 'replay'], ['504b0304', 'zip'],
  ['d0cf11e0', null, 'this is the old Office format: open it, save it as .xlsx or .docx, and drop that'],
  ['1f8b', null, 'this is a gzip file: unpack it, and drop what is inside'],
  ['50415231', null, 'this is a Parquet file: export the table as CSV, and drop that'],
  ['377abcaf', null, 'this is a 7-Zip archive: unpack it, and drop what is inside'],
];
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const latin = (bytes) => new TextDecoder('windows-1252').decode(bytes);

const text = calm((bytes) => {
  const mark = hex(bytes.slice(0, 2));
  if (mark === 'fffe' || mark === 'feff') return new TextDecoder(mark === 'fffe' ? 'utf-16le' : 'utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return latin(bytes); }
});

const kind = calm((bytes) => {
  if (bytes.length === 0) return { kind: null, why: 'this file is empty' };
  const head = hex(bytes.slice(0, 4)), known = MARKS.find(([mark]) => head.startsWith(mark));
  if (known && known[1] === 'zip') {
    // by the archive's own directory: one that holds a Word document has these names among its bytes too
    const z = entries(bytes), holds = (name) => z.ok && z.entries.some((e) => e.name === name);
    return { kind: holds('word/document.xml') ? 'word' : holds('xl/workbook.xml') ? 'excel' : 'zip' };
  }
  if (known) return known[1] ? { kind: known[1] } : { kind: null, why: known[2] };
  const start = text(bytes.slice(0, 4096));
  if (start.includes('\u0000')) return { kind: null, why: 'this is not a table, a filing or a receipt this page can read' };
  if (/"alpha-sieve\/\d+"/.test(start)) return { kind: 'receipt' };
  if (/^\s*[[{]/.test(start)) return { kind: null, why: 'this is JSON: save the table as CSV, and drop that' };
  return { kind: /<html\b|<!doctype html/i.test(start) ? 'web' : 'table' };
});

const TIME = /date|time|period|month|quarter|year|stamp|day|week/i, DAY = 86400000, ZERO = Date.UTC(1899, 11, 30);
const iso = (serial) => new Date(ZERO + Math.round(serial * 86400) * 1000).toISOString().replace('T00:00:00.000Z', '').replace('.000Z', 'Z');
const quoted = (v) => { const s = v === undefined ? '' : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

const sheet = calm((cells) => {
  const at = Object.entries(cells).map(([ref, value]) => ({ ...cellIndex(ref), value })), rows = [...new Set(at.map((c) => c.row))].sort((a, b) => a - b), cols = [...new Set(at.map((c) => c.col))].sort((a, b) => a - b);
  const grid = new Map(at.map((c) => [`${c.row} ${c.col}`, c.value])), get = (row, col) => grid.get(`${row} ${col}`);
  const dated = cols.filter((col) => {
    const list = rows.map((row) => get(row, col)), numbers = list.filter((v) => typeof v === 'number');
    return list.some((v) => typeof v === 'string' && TIME.test(v)) && numbers.every((v) => v > 14000 && v < 80000);   // 1938 to 2119, as Excel counts days: no year and no price list of dates falls in it by accident
  });
  return rows.map((row) => cols.map((col) => { const v = get(row, col); return quoted(dated.includes(col) && typeof v === 'number' ? iso(v) : v); }).join(',')).join('\n');
});

const numbers = (cells) => Object.values(cells).filter((v) => typeof v === 'number').length;
const book = calm((sheets) => sheet(sheets.reduce((best, s) => (numbers(s.cells) > numbers(best.cells) ? s : best)).cells));

const pages = calm(({ paragraphs, tables, order }) => {
  const said = paragraphs.map((p) => p.split('\n')), set = tables.map((t) => t.map((cells) => cells.join(' ')));
  return [{ n: 1, state: 'text', lines: order.flatMap((what) => (what === 'p' ? said : set).shift()).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '') }];
});

// the Office reader takes its unpacker as bytes or nothing; the document reader's own says more than that
const unpack = (raw, size) => inflateRaw(raw, size).bytes;
const safely = (f) => async (bytes) => { try { return await f(bytes); } catch { return { ok: false, why: 'this file could not be opened' }; } };

const excel = safely(async (bytes) => {
  const x = await xlsx(bytes, unpack);
  if (!x.ok) return x;
  const table = book(x.sheets);
  return table === null || table === '' ? { ok: false, why: 'there is nothing on any sheet of this workbook' } : { ok: true, text: table };
});

const word = safely(async (bytes) => {
  const d = await docx(bytes, unpack);
  if (!d.ok) return d;
  // the reader hands over the paragraphs and then the tables; a statement's title has to stay above its own table
  const part = await read(bytes, entries(bytes).entries.find((e) => e.name === 'word/document.xml'), unpack), order = [];
  const visit = (node) => { for (const k of node.kids) { const what = local(k.name); if (what === 'p' || what === 'tbl') order.push(what); else if (k.kids) visit(k); } };
  visit(tree(new TextDecoder().decode(part.bytes)).root);
  return { ok: true, pages: pages({ ...d, order }) };
});

const inside = safely(async (bytes) => {
  const z = entries(bytes);
  if (!z.ok) return z;
  const files = [];
  for (const e of z.entries.filter((x) => !/\/$|(^|\/)(\.|__MACOSX\/)/.test(x.name))) {
    const f = await read(bytes, e, unpack), name = e.name.split('/').pop();
    if (!f.ok) return f;                                                                                                                                 // a damaged archive says so, and is not half read
    const of = kind(f.bytes).kind; if (of !== null && of !== 'zip' && (of !== 'table' || open(text(f.bytes), name)?.ok)) files.push({ name, bytes: f.bytes });
  }
  const about = files.filter((f) => !/meta[ _-]?data/i.test(f.name));                                                                                   // Canada puts a file about the table beside the table
  return files.length !== 0 ? { ok: true, files: about.length !== 0 ? about : files } : { ok: false, why: 'there is no series and no filing in this zip archive that can be read here' };
});
return { text, kind, sheet, book, pages, excel, word, inside };
})();

// ── vendor/light/codec.mjs
const M62 = (() => {
// ════════════════════════════════════════════════════════════════
// light/codec.mjs — LIGHT's codec: any bytes ⇄ LIGHT bytes, lossless. The one codec the estate's organs import.
//
// A context-mixing arithmetic coder. Each bit of the input is predicted from what came before it at seven depths —
// the bit's place in its byte; the last 1, 2, 3 and 4 bytes; the current word; and the longest earlier stretch that
// matches the last few bytes (the match model, which carries long repeats) — the seven guesses are mixed by weights
// that learn as they go, and the mixed probability drives a 32-bit binary arithmetic coder. Prediction IS the
// compression: the better the model knows the material, the fewer bits it spends. A shared dictionary primes the model
// (its tables AND its match history) before the first byte, so a short message that both sides partly know costs little.
// That is what "a language both sides speak" means, measured in bytes.
//
// Integers only. No Math.exp, no Math.log, no float that could round differently in another engine: the encoder in
// Node and the decoder in a browser must make the same prediction for every bit, or the stream is noise. Every value
// stays a whole number below 2^53. Pure and total: junk in is { ok:false, why }, never a throw.
//
//   prime(dictBytes)          → a model that has read the dictionary (a snapshot; encode and decode copy it, never change it)
//   encode(bytes, primed?, opts?)  → { ok, bytes }   varint length · 4-byte check of the input · the arithmetic code
//   decode(light, primed?, opts?)  → { ok, bytes } | { ok:false, why }   the check must match, or nothing is returned;
//                                   opts.max bounds what a stream may claim to hold (callers decoding a stranger's
//                                   bytes pass their own small bound)
//   squash(d), stretch(p)     → the integer logistic and its inverse (exported for the tests)
// ════════════════════════════════════════════════════════════════

const MAX_BYTES = 64 * 1024 * 1024;
const fits = (n) => n <= MAX_BYTES;
const TBITS = 20;                                       // each hashed context table: 2^20 bit-states
const INPUTS = 7;                                       // o0, o1, o2, o3, o4, word, match
const T = 1 << TBITS;
const OFF = [0, 256, 65792, 65792 + T, 65792 + 2 * T, 65792 + 3 * T, 65792 + 4 * T];
const MATCH = OFF[6], TOTAL = MATCH + 64;                      // match states: 32 length buckets × the bit it expects
const HBITS = 18, MINLEN = 6;                                  // the match model's index: 2^18 contexts of 6 bytes
// the table sizes are fixed. Pinned so that a mutation to the constants above throws at load — a killed mutant — rather
// than computing a vast TOTAL and allocating gigabytes (which would OOM a small CI runner instead of failing a test).
if (TOTAL !== 4260160) throw new RangeError('codec TOTAL out of range');
if (HBITS !== 18) throw new RangeError('codec HBITS out of range');
const LIMIT = 20, W_INIT = 16384, W_MAX = 1 << 19, LR = 14;

// the logistic 4096/(1+e^(-d/256)), as 33 fixed points and straight-line interpolation between them
const SQ = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094];
function squash(d) {
  const c = Math.max(-2047, Math.min(2047, Math.trunc(Number(d)) || 0));
  const w = c & 127, i = (c >> 7) + 16;
  return (SQ[i] * (128 - w) + SQ[i + 1] * w + 64) >> 7;
}
const ST = new Int16Array(4096);
{
  let at = 0;
  for (let x = -2047; x <= 2047; x++) { const v = squash(x); for (let j = at; j <= v; j++) ST[j] = x; at = v + 1; }
  ST.fill(2047, at);
}
const stretch = (p) => ST[p];
// how far a state moves towards each new bit, in 1/32768ths: 2/(2n+3) of the way, fast while young, slower with age
const DT = new Int32Array(LIMIT + 1);
for (let n = 0; n <= LIMIT; n++) DT[n] = Math.floor(65536 / (2 * n + 3));

function freshModel(room) {
  return { P: new Uint16Array(TOTAL).fill(32768), N: new Uint8Array(TOTAL), W: new Int32Array(512 * INPUTS).fill(W_INIT),
    ht: new Int32Array(1 << HBITS), buf: new Uint8Array(room), len: 0, hist: 0, hist2: 0, word: 0, mptr: 0, mlen: 0 };
}
function copyModel(m, room) {
  const buf = new Uint8Array(m.len + room); buf.set(m.buf.subarray(0, m.len));
  return { P: m.P.slice(), N: m.N.slice(), W: m.W.slice(), ht: m.ht.slice(), buf, len: m.len, hist: m.hist, hist2: m.hist2, word: m.word, mptr: m.mptr, mlen: m.mlen };
}

// LENDING a primed model to one message, so a short message does not pay for copying 14 MB of tables: the message
// writes straight into the primed tables, the first write to each slot records what the slot held, and giveBack puts
// every one of them back before encode or decode returns. The weights (14 KB) and the history are copied as before.
// A message over IN_PLACE copies the whole model instead. Both paths make the same predictions bit for bit (tested).
const IN_PLACE = 1 << 20;
function lend(m, room) {
  if (!m.E) { m.E = new Uint32Array(TOTAL); m.EH = new Uint32Array(1 << HBITS); m.ep = 0; }
  m.ep = (m.ep + 1) >>> 0;
  if (m.ep === 0) { m.E.fill(0); m.EH.fill(0); m.ep = 1; }        // the stamp wrapped after 2^32 messages: start clean
  const buf = new Uint8Array(m.len + room); buf.set(m.buf.subarray(0, m.len));
  return { model: { P: m.P, N: m.N, W: m.W.slice(), ht: m.ht, buf, len: m.len, hist: m.hist, hist2: m.hist2, word: m.word, mptr: m.mptr, mlen: m.mlen },
    log: { ep: m.ep, E: m.E, EH: m.EH, J: new Int32Array(4096), jn: 0, H: new Int32Array(1024), hn: 0 } };
}
function giveBack(m, log) {
  for (let i = 0; i !== log.jn; i += 2) { const v = log.J[i + 1]; m.P[log.J[i]] = v & 0xffff; m.N[log.J[i]] = v >>> 16; }
  for (let i = 0; i !== log.hn; i += 2) m.ht[log.H[i]] = log.H[i + 1];
}
const block = (x, salt) => ((Math.imul(x, 0x9E3779B1) ^ Math.imul(salt, 0x85EBCA77)) >>> (32 - TBITS + 8)) << 8;   // a 256-slot block per context

// One model walking one stream: p() is the probability that the next bit is 1; learn(y, p) takes the bit in; save()
// writes the walker's running state back into the model (prime keeps it; encode and decode throw their copy away).
// Written out input by input: this loop runs eight times a byte, and every name below is a local.
function walker(m, log) {
  const P = m.P, N = m.N, W = m.W, buf = m.buf, ht = m.ht, E = log ? log.E : null, EH = log ? log.EH : null, ep = log ? log.ep : 0;
  let hist = m.hist, hist2 = m.hist2, word = m.word, mptr = m.mptr, mlen = m.mlen, len = m.len;
  let c0 = 1, k = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, bw = 0, ws = 0;
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, s5 = 0, s6 = -1, t0 = 0, t1 = 0, t2 = 0, t3 = 0, t4 = 0, t5 = 0, t6 = 0;
  const bases = () => {
    b1 = OFF[1] + ((hist & 0xff) << 8); b2 = OFF[2] + block(hist & 0xffff, 2); b3 = OFF[3] + block(hist & 0xffffff, 3);
    b4 = OFF[4] + block(hist, 4); bw = OFF[5] + block(word, 5);
  };
  bases();
  const keep = (s) => {                                            // a lent model: what this slot held, the first time only
    E[s] = ep;
    if (log.jn === log.J.length) { const g = new Int32Array(log.J.length * 2); g.set(log.J); log.J = g; }
    log.J[log.jn] = s; log.J[log.jn + 1] = P[s] | (N[s] << 16); log.jn += 2;
  };
  const state = (s, y) => { if (E && E[s] !== ep) keep(s); const n = N[s]; P[s] += ((y ? 65535 - P[s] : -P[s]) * DT[n]) >> 15; if (n < LIMIT) N[s] = n + 1; };
  const weight = (i, t, err) => { W[ws + i] = Math.max(-W_MAX, Math.min(W_MAX, W[ws + i] + ((t * err + 32768) >> 16))); };
  return {
    p() {
      s0 = c0; s1 = b1 | c0; s2 = b2 | c0; s3 = b3 | c0; s4 = b4 | c0; s5 = bw | c0; s6 = -1;
      if (mlen !== 0) { const e = buf[mptr]; if (((e | 256) >> (8 - k)) === c0) s6 = MATCH + Math.min(mlen, 31) * 2 + ((e >> (7 - k)) & 1); }
      ws = (c0 + (s6 !== -1 ? 256 : 0)) * INPUTS;
      t0 = ST[P[s0] >>> 4]; t1 = ST[P[s1] >>> 4]; t2 = ST[P[s2] >>> 4]; t3 = ST[P[s3] >>> 4]; t4 = ST[P[s4] >>> 4]; t5 = ST[P[s5] >>> 4];
      t6 = s6 !== -1 ? ST[P[s6] >>> 4] : 0;
      const dot = t0 * W[ws] + t1 * W[ws + 1] + t2 * W[ws + 2] + t3 * W[ws + 3] + t4 * W[ws + 4] + t5 * W[ws + 5] + t6 * W[ws + 6];
      const d = Math.max(-2047, Math.min(2047, Math.floor(dot / 65536)));   // squash, inlined: 1..4094
      const f = d & 127, i = (d >> 7) + 16;
      return (SQ[i] * (128 - f) + SQ[i + 1] * f + 64) >> 7;
    },
    learn(y, q) {
      const err = ((y << 12) - q) * LR;                                // |t·err| < 2^26: each shift below is an exact floor
      weight(0, t0, err); weight(1, t1, err); weight(2, t2, err); weight(3, t3, err); weight(4, t4, err); weight(5, t5, err); weight(6, t6, err);
      state(s0, y); state(s1, y); state(s2, y); state(s3, y); state(s4, y); state(s5, y);
      if (s6 !== -1) state(s6, y);
      c0 = (c0 << 1) | y; k++;
      if (k === 8) {
        const byte = c0 & 255;
        buf[len] = byte; len++;
        if (mlen !== 0 && buf[mptr] === byte) { mlen = Math.min(mlen + 1, 65535); mptr++; } else mlen = 0;
        hist2 = ((hist2 << 8) | (hist >>> 24)) & 0xffff;
        hist = ((hist << 8) | byte) >>> 0;
        const wordy = (byte >= 48 && byte <= 57) || (byte >= 65 && byte <= 90) || (byte >= 97 && byte <= 122) || byte >= 128;
        word = wordy ? Math.imul(word ^ byte, 0x01000193) >>> 0 : 0;
        if (len >= MINLEN) {
          const h = ((Math.imul(hist, 0x9E3779B1) ^ Math.imul(hist2, 0x85EBCA77)) >>> 0) >>> (32 - HBITS);
          if (mlen === 0) {
            const at = ht[h];
            if (at !== 0) {
              const top = Math.min(32, at);                               // compare back at most 32 bytes, never before 0
              let L = 0;
              while (L !== top && buf[at - 1 - L] === buf[len - 1 - L]) L++;
              if (L >= MINLEN) { mlen = L; mptr = at; }
            }
          }
          if (EH && EH[h] !== ep) {
            EH[h] = ep;
            if (log.hn === log.H.length) { const g = new Int32Array(log.H.length * 2); g.set(log.H); log.H = g; }
            log.H[log.hn] = h; log.H[log.hn + 1] = ht[h]; log.hn += 2;
          }
          ht[h] = len;
        }
        c0 = 1; k = 0; bases();
      }
    },
    save() { m.hist = hist; m.hist2 = hist2; m.word = word; m.mptr = mptr; m.mlen = mlen; m.len = len; },
  };
}

/** A model that has read `dict`: pass it to encode and decode as the shared dictionary. */
function prime(dict) {
  const d = dict instanceof Uint8Array ? dict : new Uint8Array(0);
  const m = freshModel(d.length), w = walker(m);
  for (let i = 0; i < d.length; i++) for (let b = 7; b >= 0; b--) { const y = (d[i] >> b) & 1; w.learn(y, w.p()); }
  w.save();
  return m;
}

// FNV-1a over the input: four bytes that let decode refuse a stream it did not read correctly
function check(bytes) {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193);
  return h >>> 0;
}
const isPrimed = (m) => !!m && m.P instanceof Uint16Array && m.P.length === TOTAL && m.N instanceof Uint8Array && m.buf instanceof Uint8Array;
// the model a message is coded with: a lent primed model (short), a copy of it (long), or a fresh one (no dictionary)
function start(primed, room, copy) {
  if (!isPrimed(primed)) return { model: freshModel(room), log: null };
  return room <= IN_PLACE && copy !== true ? lend(primed, room) : { model: copyModel(primed, room), log: null };
}
const opt = (o) => (o && typeof o === 'object' ? o : {});

/** bytes → LIGHT bytes. opts.copy: code with a copy of the primed model even when short (the tests use it) */
function encode(bytes, primed, opts) {
  if (!(bytes instanceof Uint8Array)) return { ok: false, why: 'not bytes' };
  if (!fits(bytes.length)) return { ok: false, why: 'more than ' + MAX_BYTES + ' bytes' };
  const out = [];
  for (let n = bytes.length; ; ) { const b = n % 128; n = Math.floor(n / 128); if (n === 0) { out.push(b); break; } out.push(b | 128); }
  const c = check(bytes);
  out.push(c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255, c & 255);
  const run = start(primed, bytes.length, opt(opts).copy), w = walker(run.model, run.log);
  let x1 = 0, x2 = 0xffffffff;
  try {
    for (let i = 0; i < bytes.length; i++) {
      for (let b = 7; b >= 0; b--) {
        const y = (bytes[i] >> b) & 1, q = w.p(), r = x2 - x1;
        const mid = x1 + (r >>> 12) * q + (((r & 4095) * q) >>> 12);
        if (y) x2 = mid; else x1 = mid + 1;
        w.learn(y, q);
        for (let g = 0; g < 32 && ((x1 ^ x2) & 0xff000000) === 0; g++) { out.push(x2 >>> 24); x1 = (x1 << 8) >>> 0; x2 = ((x2 << 8) | 255) >>> 0; }   // the cap (max valid renorm is 2) only bounds a runaway, so no kernel can hang
      }
    }
  } finally { if (run.log) giveBack(primed, run.log); }
  out.push(x1 >>> 24, (x1 >>> 16) & 255, (x1 >>> 8) & 255, x1 & 255);
  return { ok: true, bytes: Uint8Array.from(out) };
}

/** LIGHT bytes → bytes, or a reason. opts.max: refuse a stream that says it holds more (default MAX_BYTES); opts.copy as encode */
function decode(light, primed, opts) {
  if (!(light instanceof Uint8Array)) return { ok: false, why: 'not bytes' };
  let n = 0, at = 0, scale = 1, done = false;
  for (let k = 0; k !== 5 && !done; k++) {
    if (at === light.length) return { ok: false, why: 'no length' };
    const b = light[at++];
    n += (b & 127) * scale; scale *= 128;
    done = b < 128;
  }
  if (!done) return { ok: false, why: 'no length' };
  const o = opt(opts), max = Number.isSafeInteger(o.max) && o.max >= 0 ? Math.min(o.max, MAX_BYTES) : MAX_BYTES;
  if (n > max) return { ok: false, why: 'more than ' + max + ' bytes' };
  if (light.length < at + 4) return { ok: false, why: 'no check' };
  const want = ((light[at] << 24) | (light[at + 1] << 16) | (light[at + 2] << 8) | light[at + 3]) >>> 0;
  at += 4;
  const run = start(primed, n, o.copy), w = walker(run.model, run.log);
  let x1 = 0, x2 = 0xffffffff, x = 0;
  for (let j = 0; j !== 4; j++) x = ((x << 8) | (light[at++] | 0)) >>> 0;
  const out = new Uint8Array(n);
  try {
    for (let i = 0; i !== n; i++) {
      let c = 0;
      for (let b = 0; b < 8; b++) {
        const q = w.p(), r = x2 - x1;
        const mid = x1 + (r >>> 12) * q + (((r & 4095) * q) >>> 12);
        const y = x <= mid ? 1 : 0;
        if (y) x2 = mid; else x1 = mid + 1;
        w.learn(y, q);
        c = (c << 1) | y;
        for (let g = 0; g < 32 && ((x1 ^ x2) & 0xff000000) === 0; g++) { x1 = (x1 << 8) >>> 0; x2 = ((x2 << 8) | 255) >>> 0; x = ((x << 8) | (light[at++] | 0)) >>> 0; }   // same cap as encode, so the two stay in step
      }
      out[i] = c;
    }
  } finally { if (run.log) giveBack(primed, run.log); }
  if (check(out) !== want) return { ok: false, why: 'the check does not match: wrong dictionary, or the bytes were changed' };
  return { ok: true, bytes: out };
}
return { MAX_BYTES, fits, TBITS, INPUTS, squash, stretch, IN_PLACE, prime, encode, decode };
})();

// ── vendor/light/sha256.mjs
const M63 = (() => {
// light/sha256.mjs — SHA-256 (FIPS 180-4), pure and synchronous, so a dictionary's id and a vault entry's hash are the
// same bytes in Node and in a browser tab. Total: anything that is not a Uint8Array is hashed as no bytes.
//   sha256(bytes) → Uint8Array(32)      hex(bytes) → lowercase hex
const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb,
  0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f,
  0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
const rotr = (x, n) => (x >>> n) | (x << (32 - n));

function sha256(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(0);
  const l = bytes.length, blocks = Math.floor((l + 8) / 64) + 1, buf = new Uint8Array(blocks * 64);
  buf.set(bytes); buf[l] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, Math.floor(l / 0x20000000)); dv.setUint32(buf.length - 4, (l * 8) >>> 0);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  for (let o = 0; o < buf.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  const out = new Uint8Array(32), ov = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) ov.setUint32(i * 4, H[i]);
  return out;
}
const hex = (u8) => Array.from(u8 instanceof Uint8Array ? u8 : [], (b) => b.toString(16).padStart(2, '0')).join('');
return { sha256, hex };
})();

// ── vendor/light/vault.mjs
const M64 = (() => {
// ════════════════════════════════════════════════════════════════
// light/vault.mjs — many files as one LIGHT vault: how a store (the memory, a ledger, a folder of records) is kept in
// LIGHT. One solid stream, so what files share — headings, keys, whole lines — is paid for once. Every entry carries the
// SHA-256 of its bytes, and unpack refuses the vault unless every one matches; a path that could reach outside its
// folder is refused too. Pure and total.
//
//   'LVT1' · version 1 · dictionary id (u32, 0 = none) · LIGHT codec bytes of:
//      varint count · count × (varint path length · UTF-8 path · varint size · 32-byte SHA-256) · the files' bytes, in order
//
//   pack(entries, { dictId, primed })  → { ok, bytes, files, in }     entries = [{ path, bytes }]
//   unpack(vault, dictFor, { max })    → { ok, entries } | { ok:false, why }
//   safePath(path)                     → whether a path stays inside the folder it is unpacked into
// ════════════════════════════════════════════════════════════════
const { encode, decode, MAX_BYTES } = M62;
const { sha256 } = M63;

const VMAGIC = Object.freeze([0x4c, 0x56, 0x54, 0x31]);  // 'LVT1'
const VVERSION = 1, VHEADER = 9, MAX_FILES = 100000, MAX_PATH = 1024;
const te = new TextEncoder();

/** A relative path of plain segments: no root, no drive, no '..', no backslash, no control characters. */
function safePath(p) {
  if (typeof p !== 'string' || p.length === 0 || p.length > MAX_PATH) return false;
  if (p.startsWith('/') || p.includes('\\') || /^[a-zA-Z]:/.test(p) || /[\u0000-\u001f]/.test(p)) return false;
  return p.split('/').every((seg) => seg.length > 0 && seg !== '.' && seg !== '..');
}

function varint(out, n) { for (;;) { const b = n % 128; n = Math.floor(n / 128); if (n === 0) { out.push(b); return; } out.push(b | 128); } }

function pack(entries, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const dictId = Number.isInteger(o.dictId) && o.dictId >= 0 && o.dictId <= 0xffffffff ? o.dictId : 0;
  if (dictId !== 0 && !o.primed) return { ok: false, why: 'a dictionary id needs its primed model' };
  if (!Array.isArray(entries) || entries.length > MAX_FILES) return { ok: false, why: 'entries is a list of at most ' + MAX_FILES };
  const seen = new Set(), head = [];
  let size = 0;
  varint(head, entries.length);
  for (const e of entries) {
    if (!e || !safePath(e.path)) return { ok: false, why: 'a path is not safe: ' + String(e && e.path).slice(0, 80) };
    if (seen.has(e.path)) return { ok: false, why: 'a path appears twice: ' + e.path };
    if (!(e.bytes instanceof Uint8Array)) return { ok: false, why: 'not bytes: ' + e.path };
    seen.add(e.path);
    const p = te.encode(e.path);
    varint(head, p.length); for (const b of p) head.push(b);
    varint(head, e.bytes.length); for (const b of sha256(e.bytes)) head.push(b);
    size += e.bytes.length;
  }
  if (head.length + size > MAX_BYTES) return { ok: false, why: 'more than ' + MAX_BYTES + ' bytes' };
  const plain = new Uint8Array(head.length + size);
  plain.set(head, 0);
  let at = head.length;
  for (const e of entries) { plain.set(e.bytes, at); at += e.bytes.length; }
  const c = encode(plain, dictId === 0 ? undefined : o.primed);
  if (!c.ok) return c;
  const out = new Uint8Array(VHEADER + c.bytes.length), dv = new DataView(out.buffer);
  out.set(VMAGIC, 0); out[4] = VVERSION; dv.setUint32(5, dictId); out.set(c.bytes, VHEADER);
  return { ok: true, bytes: out, files: entries.length, in: size };
}

function unpack(vault, dictFor, opts) {
  try {
    if (!(vault instanceof Uint8Array) || vault.length < VHEADER) return { ok: false, why: 'not a LIGHT vault' };
    for (let i = 0; i < 4; i++) if (vault[i] !== VMAGIC[i]) return { ok: false, why: 'not a LIGHT vault: it does not begin with LVT1' };
    if (vault[4] !== VVERSION) return { ok: false, why: 'vault version ' + vault[4] + ' is not spoken here' };
    const dictId = new DataView(vault.buffer, vault.byteOffset, vault.byteLength).getUint32(5);
    const primed = dictId === 0 ? undefined : typeof dictFor === 'function' ? dictFor(dictId) : null;
    if (primed === null || primed === false) return { ok: false, why: 'dictionary ' + dictId.toString(16).padStart(8, '0') + ' is not held here' };
    const o = opts && typeof opts === 'object' ? opts : {};
    const d = decode(vault.subarray(VHEADER), primed, { max: o.max });
    if (!d.ok) return { ok: false, why: 'the vault does not decode: ' + d.why };
    const b = d.bytes;
    let at = 0;
    const num = () => {
      let n = 0, scale = 1;
      for (let k = 0; k < 6; k++) { if (at >= b.length) return -1; const x = b[at++]; n += (x & 127) * scale; scale *= 128; if (x < 128) return n; }
      return -1;
    };
    const count = num();
    if (count < 0 || count > MAX_FILES) return { ok: false, why: 'the file count is not readable' };
    const heads = [], td = new TextDecoder('utf-8', { fatal: true });
    for (let i = 0; i < count; i++) {
      const pl = num();
      if (pl < 1 || pl > MAX_PATH * 4 || at + pl > b.length) return { ok: false, why: 'entry ' + i + ': the path is not readable' };
      let path;
      try { path = td.decode(b.subarray(at, at + pl)); } catch { return { ok: false, why: 'entry ' + i + ': the path is not UTF-8' }; }
      at += pl;
      if (!safePath(path)) return { ok: false, why: 'entry ' + i + ': the path is not safe' };
      const size = num();
      if (size < 0 || at + 32 > b.length) return { ok: false, why: 'entry ' + i + ': the size is not readable' };
      heads.push({ path, size, sha: b.subarray(at, at + 32) });
      at += 32;
    }
    const entries = [], seen = new Set();
    for (const h of heads) {
      if (seen.has(h.path)) return { ok: false, why: 'a path appears twice: ' + h.path };
      seen.add(h.path);
      if (at + h.size > b.length) return { ok: false, why: h.path + ': the vault ends early' };
      const bytes = b.slice(at, at + h.size);
      at += h.size;
      const got = sha256(bytes);
      for (let k = 0; k < 32; k++) if (got[k] !== h.sha[k]) return { ok: false, why: h.path + ': its SHA-256 does not match' };
      entries.push({ path: h.path, bytes });
    }
    if (at !== b.length) return { ok: false, why: 'bytes after the last file' };
    return { ok: true, entries, dictId };
  } catch {
    return { ok: false, why: 'the vault failed closed' };
  }
}
return { VMAGIC, VVERSION, safePath, pack, unpack };
})();

// ── src/export.mjs
const M65 = (() => {
// export.mjs — everything on the screen as a file that belongs to whoever loaded the data. What is drawn and what is saved
// are the same rows, so nothing is shown that cannot leave with its owner.
//   curve(job)                     → [[period, earlier, later]]: the height above background at every period tried
//   path(series, job)              → [[move, value]]: the series through both windows, thinned to what a screen can show
//   csv(head, rows) · rows(text)   → rows as a CSV, and back
//   pack(receipt, curve, path)     → the replay: one LIGHT vault holding the signed receipt and the two drawings
//   reopen(bytes)                  → { receipt, curve, path } when the receipt verifies and the spectrum is the one its peaks
//                                    were measured on, or { why }
//   named(file, what)              → 'prices.receipt.json'
//   folder([{ name, receipt, why }]) → the files dropped together, as files to save: every reading's receipt, and one table
//                                    of what was said of each of them, the ones that could not be read included
//   zip([{ name, bytes }])         → one zip any computer opens: every file whole, and the same bytes every time (the shape of
//                                    seed-laptop's own writer, on the crc32 pinned here)
const { structureW } = M3;
const { pack: vault, unpack } = M64;
const { crc32 } = M57;
const { level } = M17;
const { strict } = M46;
const { sig } = M13;
const { calm } = M12;

const TAU = 2 * Math.PI, SHOWN = 700;

const curve = calm(({ first, sc, late }) => first.us.map((u, i) => [sig(TAU / u), sig(first.S[i] / level(first, u)), sig(structureW(late.x, sc.ws, u) / level(sc, u))]));

const path = calm((series, job) => {
  const all = job.at.map((row, j) => [j, series.values[row]]), wide = Math.ceil(all.length / SHOWN), out = [];
  for (let a = 0; a < all.length; a += wide) {
    const some = all.slice(a, a + wide), low = some.reduce((p, q) => (q[1] < p[1] ? q : p)), high = some.reduce((p, q) => (q[1] > p[1] ? q : p));
    out.push(...[low, high].sort((p, q) => p[0] - q[0]).filter((p, i, two) => i === 0 || p !== two[0]));
  }
  return out;
});

const csv = calm((head, list) => [head, ...list].map((r) => r.join(',')).join('\n') + '\n');
const rows = calm((text) => text.trim().split('\n').slice(1).map((l) => l.split(',').map(Number)));

const te = new TextEncoder(), td = new TextDecoder();
const FILES = ['receipt.json', 'spectrum.csv', 'path.csv'];
const pack = calm((receipt, spectrum, line) => {
  const parts = [JSON.stringify(receipt), csv(['period', 'earlier', 'later'], spectrum), csv(['move', 'value'], line)];
  const made = vault(FILES.map((p, i) => ({ path: p, bytes: te.encode(parts[i]) })));
  return made.ok ? made.bytes : null;
});

/** on(spectrum, peak) → beside the peak's own frequency the spectrum comes up to the height the receipt gives it */
const on = (spectrum, p) => { const u = (r) => TAU / r[0], step = u(spectrum[1]) - u(spectrum[0]); return spectrum.some((r) => Math.round((u(r) - p.u) / (2 * step)) === 0 && Math.round((4 * r[1]) / p.early) === 4); };

const reopen = calm((bytes) => {
  const u = unpack(bytes);
  if (!u.ok) return { why: `this replay cannot be opened: ${u.why}` };
  if (u.entries.map((e) => e.path).join() !== FILES.join()) return { why: 'this is a LIGHT file, and not a replay from this instrument' };
  const [first, second, third] = u.entries.map((e) => td.decode(e.bytes)), { receipt, ...v } = strict(first), spectrum = rows(second), line = rows(third);
  if (!v.valid) return { why: `the receipt inside it does not verify: ${v.why}` };
  return (receipt.peaks || []).every((p) => on(spectrum, p)) ? { receipt, curve: spectrum, path: line } : { why: 'the spectrum inside it is not the one its receipt was measured on' };
});

const named = calm((file, what) => `${file.replace(/\.[^.]*$/, '').replace(/[^\w.-]+/g, '-') || 'series'}.${what}`);

const cell = (x) => `"${String(x).split('"').join('""')}"`, HEAD = ['file', 'verdict', 'cycles_tried', 'cycles_alive', 'periods_alive', 'unit', 'share_foretold', 'receipt', 'receipt_sha256', 'why_not'];
// what a receipt has to say of its file: a filing has a verdict and no spectrum, and a series too short for one has a reason
const said = (r) => {
  if (r.kind === 'filing') return [r.gate.last.verdict, '', '', '', '', '', ''];
  if (r.refused) return [r.refused.word, '', '', '', '', '', r.refused.why];
  return [r.gate.last.verdict, r.peaks.length, r.forward.alive, r.peaks.filter((p) => p.alive).map((p) => p.period).join(' '), r.series.unit, r.forward.foretold, ''];
};
const folder = calm((list) => {
  const kept = list.map(({ receipt: r }, i) => r && { name: `receipts/${i + 1}-${named(r.file.name, 'receipt.json')}`, bytes: te.encode(JSON.stringify(r, null, 1) + '\n') });
  const told = list.map(({ name, receipt: r, why }, i) => {
    const [reason, ...rest] = (r ? said(r) : ['NOT READ', '', '', '', '', '', why]).reverse();
    return [cell(name), ...rest.reverse(), ...(r ? [kept[i].name, r.receiptHash] : ['', '']), cell(reason)];
  });
  return [{ name: 'summary.csv', bytes: te.encode(csv(HEAD, told)) }, ...kept.filter(Boolean)];
});

const le = (n, width) => Array.from({ length: width }, (_, i) => (n >>> (8 * i)) & 255), sizes = (parts) => parts.reduce((s, p) => s + p.length, 0);
const zip = calm((files) => {
  const body = [], list = [];
  for (const { name, bytes } of files) {
    const n = te.encode(name), about = [20, 0, 0, 8, ...le(0, 4), ...le(33, 2), ...le(crc32(bytes), 4), ...le(bytes.length, 4), ...le(bytes.length, 4), ...le(n.length, 2), 0, 0];
    list.push([80, 75, 1, 2, 20, 0, ...about, ...le(0, 10), ...le(sizes(body), 4)], n);
    body.push([80, 75, 3, 4, ...about], n, bytes);
  }
  const parts = [...body, ...list, [80, 75, 5, 6, ...le(0, 4), ...le(files.length, 2), ...le(files.length, 2), ...le(sizes(list), 4), ...le(sizes(body), 4), 0, 0]], out = new Uint8Array(sizes(parts));
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
});
return { curve, path, csv, rows, pack, reopen, named, folder, zip };
})();

// ── src/rules.mjs
const M66 = (() => {
// rules.mjs — every number the instrument is allowed to know in advance, in one frozen place. Nothing here is tuned on a
// series the sealed run reports. The one trained number, the dial, is not here: it is chosen on each series' own
// validation window, from the engine's own grid.
const RULES = Object.freeze({
  sigmas: Object.freeze([0.3, 0.45, 0.6, 0.8, 1.2]),   // the engine's grid (look2, params2): the window's width, in half-windows
  cap: 2048,          // the most moves in one window
  least: 64,          // the fewest: a shorter window is refused, never answered
  cycles: 4,          // a period must fit at least this many times inside the validation window
  over: 3,            // frequency steps per independent frequency
  guard: 3,           // two peaks closer than this many independent frequencies are one peak
  peaks: 12,          // the most periods carried forward
  few: 3,             // the fewest: the tallest three are always tried, so there is always something to be wrong about
  climbs: 24,         // steps that pin a peak's exact period between two grid frequencies
  ridge: 1e-6,        // per move: keeps the engine's least squares solvable, and moves nothing
  copies: 40,         // strong copies of each kind behind each dial setting's score
  draws: 1999,        // surrogates per null
  alpha: 0.01,        // family-wise level of each null: a peak must beat every one of them
  first: 199,         // for the thousands of noise readings: copies in the first, short trial
  hint: 6,            // ... and how many of them may reach a peak before it is called dead there
  rounds: 8,          // amplitude-adjustment rounds of an IAAFT surrogate
  flow: 20,           // moves the order-flow and risk readers look back over
  strength: 8,        // evidence is a whole number from 1 to this
  middle: 1 / 3,      // the share of validation readings a reader calls neither way, on each side of the middle
  limit: 0.95,        // the risk reader's limits: this quantile of the validation window
  shifts: 40,         // spreads the blind low-discrepancy control may choose from
  seed: 20261228,     // the dice
});
return { RULES };
})();

// ── src/rules2.mjs
const M67 = (() => {
// rules2.mjs — round two's rules: every one of round one's, as it was sealed, and one more.
const { RULES } = M66;

const RULES2 = Object.freeze({
  ...RULES,
  beats: 999,         // copies of each kind that every hand of the calendar is tried against
});
return { RULES2 };
})();

// ── src/ladder.mjs
const M68 = (() => {
// ladder.mjs — how hard this machine should work. The rungs are the ones the Konomi device ladder already runs on
// (konomi-mesh: laptop, phone, tiny node). Every rung keeps the whole trial, every null and the same bar; what changes is
// how many copies stand against a peak and against a hand of the calendar, and how long a window may be. A receipt carries
// its own rules, so a phone's reading says it was read by a phone's rules, and verifies like any other.
//   rung(rungs, machine)  → { id, title, workers, rule }     machine: { touch, cores, memory (GB), small }
//   LOAD                  → what each rung asks of a machine
const { RULES2 } = M67;
const { calm } = M12;

const LOAD = Object.freeze({
  laptop: Object.freeze({ cap: 2048, draws: 1999, beats: 999, most: 8 }),
  phone: Object.freeze({ cap: 1024, draws: 999, beats: 499, most: 4 }),
  node: Object.freeze({ cap: 512, draws: 499, beats: 199, most: 1 }),
});

const rung = calm((rungs, { touch, cores, memory, small }) => {
  const id = cores <= 2 || memory < 2 ? 'node' : touch && small ? 'phone' : 'laptop', { cap, draws, beats, most } = LOAD[id];
  return { id, title: rungs.rungs[id].title, workers: Math.max(1, Math.min(most, cores - 1)), rule: { ...RULES2, cap, draws, beats } };
});
return { LOAD, rung };
})();

// ── src/whose.mjs
const M69 = (() => {
// whose.mjs — which of a report's tables are the company's own statements, for a whole year. The fifth run read American annual
// reports off paper and got one line in twenty-eight wrong, most of them the right line of the wrong table: a summary, one quarter,
// a parent company by itself, a joint venture, the next company in the same file. Each has lines of the same names. This stands
// between accounts.mjs, which finds the tables, and its choice among them.
//   sheets(items)         → where each balance sheet that adds up begins and ends: from its total assets to a total that comes to the same
//   spans(heading, years)  → how many months the column of each of those years covers, as their heading tells it: 12 for a year, NaN for a
//                           period it does not measure
//   own(lines, items)     → { items, broken }: the items of the company's own statements. broken is null, or the months this year's column
//                           covers and last year's where the two differ: they cannot be compared, and what came in and out is left out
//   read(pages)           → { macro, flow, risk, lines, broken }: what accounts.mjs makes of those alone
//   tidy(pages)           → the lines of a print as printed.mjs has them, less a footnote that ran into the name of a row
//   taken(pages)          → the same as read, off a print
const { items, evidence, figures, heads } = M55;
const { whole, known, taken: untitled } = M56;
const { when } = M48;
const { calm } = M12;

/** the statements stand together round the balance sheet. This many letters of prose between two rows of figures end them; a line shorter than SHORT is a heading or a note */
const PROSE = 2500, SHORT = 80;
/** a balance sheet has fewer lines than this from its total assets to its last total, a table's heading no more than this many, and its title stands no further above its years */
const FAR = 120, ABOVE = 9, REACH = 7;
const TITLES = { macro: 'Income statement', flow: 'Cash flow statement', risk: 'Balance sheet' }, KINDS = Object.keys(TITLES);

const sheets = calm((list) => {
  const risk = list.filter((x) => x.statement === 'risk');
  return risk.filter((a) => /^total assets$/i.test(a.label) && a.now !== 0).flatMap((a) => risk.filter((x) => x.row > a.row && x.row - a.row < FAR && /^total\b/i.test(x.label) && x.now === a.now && x.before === a.before).slice(0, 1).map((x) => ({ from: a.row, to: x.row })));
});

const ONES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['twenty', 'thirty', 'forty', 'fifty'];
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*', DAY = String.raw`(\d{1,2}[./]\d{1,2}[./]\d{2,4}|\d{1,2}(?:st|nd|rd|th)? ${MONTH}(?:,? \d{4})?|${MONTH}\.? \d{1,2}(?:,? \d{4})?)`;
/** what a heading says of time: so many months or weeks, one day to another, a year, a quarter, a period */
const TIME = new RegExp(String.raw`\b(\d{1,2}|(?:(?:${TENS.join('|')})[- ])?(?:${ONES.join('|')}))[- ](month|week)s?\b(?:[- ]periods?\b)?|(?:\bperiods?\b[^\d]{0,40}?)?\b${DAY}\)?(?: ?\([^)]*\))? ?(?:to|through|until|[-–—]) ?${DAY}|\b(years?|quarters?|periods?)\b`, 'gi');
const count = (word) => word.toLowerCase().split(/[- ]/).reduce((n, w) => n + (Number(w) || ONES.indexOf(w) + 1 || 10 * TENS.indexOf(w) + 20), 0);
/** the months from one day to another. A first day with no year is in the year of the last, or in the year before it */
const between = (days) => {
  const years = days.map((d) => (/\d{4}$|[./]\d\d$/.exec(d) || [''])[0]), dates = years[0] !== '' && years[1] === '' ? null : when(days.map((d, i) => `${d.replace(/(?<=\d)(?:st|nd|rd|th)/i, '')}${years[i] === '' ? `, ${years[1] || 2001}` : ''}`), true);
  if (dates === null) return NaN;
  const long = (dates.ms[1] - dates.ms[0]) / 86400000 + 1;
  return Math.round((long < 1 ? long + 365 : long) / 30.44);
};
const spans = calm((heading, years) => {
  const said = [...heading.matchAll(TIME)].map(([, many, unit, from, to, word]) => (many ? (/^w/i.test(unit) ? Math.round((count(many) * 12) / 52) : count(many)) : from ? between([from, to]) : { y: 12, q: 3, p: NaN }[word[0].toLowerCase()]));
  if (said.every((x) => Object.is(x, said[0]))) return years.map(() => (said.length === 0 ? 12 : said[0]));
  // one year's name may stand over the columns of several; part of a year has a column to itself
  while (said.length < years.length) said.splice(Math.max(0, said.indexOf(12)), 0, 12);
  return said.slice(-years.length);
});

const what = (x) => evidence([x]).lines[0]?.what;
/** the tables of a list of items in their order, each with the lines the reader has a use for */
const tables = (list) => {
  const all = new Map();
  for (const x of list) { if (!all.has(x.table)) all.set(x.table, { id: x.table, statement: x.statement, first: x.row, lines: [] }); const t = all.get(x.table), is = what(x); t.last = x.row; if (is !== undefined) t.lines.push({ ...x, is }); }
  return [...all.values()].filter((t) => t.lines.length > 0);
};
/** where the prose begins above a sheet, and below it: at the last row of figures before it on either side */
const ends = (lines, sheet) => [[sheet.from, -1, 1], [sheet.to, 1, lines.length]].map(([start, step, edge]) => {
  let at = start, prose = 0;
  for (let row = start; lines[row - 1] !== undefined; row += step) {
    const line = lines[row - 1];
    if (figures(line).list.length > 1) { prose = 0; at = row; } else if (line.length >= SHORT && (prose += line.length) > PROSE) return at;
  }
  return edge;
});
/** the first statements of all three kinds that stand together round a balance sheet; where none do, every table there is.
 *  A kind that comes round again after another is another company's */
const together = (lines, list, all) => {
  for (const sheet of sheets(list)) {
    const [top, bottom] = ends(lines, sheet), near = all.filter((t) => t.first >= top && t.last <= bottom);
    if (KINDS.every((k) => near.some((t) => t.statement === k))) return near.filter((t, i) => { const j = near.findIndex((u) => u.statement === t.statement); return near.slice(j, i).every((u) => u.statement === t.statement); });
  }
  return all;
};

const titled = (line) => items([{ n: 1, lines: [line, '2026 2025', 'A 2 1'] }]).length > 0;
/** the months that this year's column of a table covers, and last year's */
const covered = (lines, t) => {
  const end = t.first - 1, over = lines.slice(Math.max(0, end - ABOVE), end), above = over.slice(Math.max(0, over.findLastIndex(titled))).filter((l) => !/[.:;]$/.test(l)), years = above.map((l, k) => [heads(l), heads(`${above[k - 1]} ${l}`)].find((y) => y.length > 0)).findLast((y) => y !== undefined) || [], [a, b] = [...new Set(years)].sort((x, y) => y - x);
  const long = spans(above.join('\n'), years);
  if (b === undefined) return years.length === 2 ? long : [12, 12];                                    // two periods that ended in one year
  // of three columns for one year the last, as the line reader has it
  const seat = (y) => { let k = years.indexOf(y); while (years[k + 1] === y) k++; return k; };
  return [long[seat(a)], long[seat(b)]];
};

/** a change in cash that is not the company's: what the rate of exchange did, an overdraft, cash held for others or for sale, a business bought or sold */
const NARROW = /\b(?:due to|overdraft|held (?:at|by|for)|held-for|classified|dispos|divest|deconsolidat|businesses)/i;
/** the lines of a table that have the name of a line wanted and are something else */
const others = (lines) => {
  const of = (is, some = lines) => some.filter((x) => x.is === is), over = (x) => lines.slice(0, lines.indexOf(x)), under = (x) => lines.slice(lines.indexOf(x));
  const [[owed], [soon], cash, made, cost, later] = ['what is owed', 'what is owed within a year', 'change in cash', 'what operations made', 'what it cost', 'what is owed later'].map((is) => of(is));
  const debt = of('borrowings', owed === undefined ? lines : over(owed)), early = soon === undefined ? [] : debt.filter((x) => over(soon).includes(x));
  return [
    ...cash.filter((x) => NARROW.test(x.label) && (!/^net\b/i.test(x.label) || cash.some((y) => !NARROW.test(y.label)))),
    // "total operating income" over the costs is what came in; "total other expense" under what operations made is no cost of theirs
    ...made.filter((x) => /^total operating income$/i.test(x.label) && of('what it cost', under(x)).length !== 0), ...cost.filter((x) => /^total other\b/i.test(x.label) && of('what operations made', over(x)).length !== 0),
    // what is owed later and what is owed within a year come to all that is owed, or it is one line of the later part
    ...later.filter((x) => owed && soon && Math.abs(owed.now - soon.now - x.now) > 0.01 * Math.abs(owed.now)),
    // debt over the total of what falls due within a year is part of it, when there is more below; and debt of one name twice, with no such total between, is two parts of the company's
    ...(soon !== undefined ? (early.length === debt.length ? [] : early) : owed !== undefined && debt.length > 1 && debt.every((y) => y.label === debt[0].label) ? debt : []),
  ];
};
const own = calm((lines, list) => {
  const mine = together(lines, list, tables(list)), flows = ['macro', 'flow'].map((k) => mine.find((t) => t.statement === k && t.lines.length > 1)).filter((t) => t !== undefined);
  const broken = flows.map((t) => covered(lines, t)).find(([a, b]) => !Object.is(a, b)) || null, left = mine.filter((t) => broken === null || t.statement === 'risk');
  const ids = new Set(left.map((t) => t.id)), out = new Set(left.flatMap((t) => others(t.lines)).map((x) => `${x.row} ${x.label}`));
  return { items: list.filter((x) => ids.has(x.table) && !out.has(`${x.row} ${x.label}`)), broken };
});

/** what is made of a run of lines, each with the page it is on and its place there */
const told = (run) => { const lines = run.map((l) => l.text), { items: list, broken } = own(lines, items([{ n: 1, lines }])), found = evidence(list); return { ...found, broken, lines: found.lines.map((l) => ({ ...l, page: run[l.row - 1].page, row: run[l.row - 1].row })) }; };
const read = calm((pages) => told(pages.flatMap((p) => p.lines.map((text, i) => ({ text, page: p.n, row: i + 1 })))));

const tidy = calm((pages) => {
  const all = whole(pages);
  return { ...all, lines: all.lines.map((l) => { const { list } = figures(l), name = (/^(.+?) \([\da-z]\) [A-Z]/.exec(l) || [])[1]; return list.length > 1 && name !== undefined && known(name) ? [name, ...list].join(' ') : l; }) };
});
const taken = calm((pages) => {
  const { lines, page, row } = tidy(pages), run = lines.map((text, i) => ({ text, page: page[i], row: row[i] })), found = evidence(items([{ n: 1, lines }])), lost = KINDS.filter((k) => !found.lines.some((l) => l.reader === k));
  if (lost.length === 0) return told(run);
  // a statement whose title was not printed printed.mjs knows by its lines: the title is put back, over what stands above its years
  const above = (l) => l.length < SHORT && !/[.:;]$/.test(l) && figures(l).list.length < 2, titles = new Map();
  for (const l of untitled(pages).lines.filter((x) => lost.includes(x.reader))) {
    const at = run.findIndex((x) => x.page === l.page && x.row === l.row), years = lines.slice(0, at).findLastIndex((x) => heads(x).length !== 0), over = lines.slice(Math.max(0, years - REACH), Math.max(0, years));
    titles.set(years - over.length + over.findLastIndex((x) => !above(x)) + 1, TITLES[l.reader]);
  }
  return told(run.flatMap((x, i) => (titles.has(i) ? [{ ...x, text: titles.get(i) }, x] : [x])));
});
return { sheets, spans, own, read, tidy, taken };
})();

// ── vendor/docdec/pdfsyntax.mjs
const M70 = (() => {
// pdfsyntax.mjs — the grammar of a PDF file, read on this computer with nothing fetched: its objects (numbers, names, strings, arrays, dictionaries, references,
// streams), the table of every object in the file, the compressed object streams, and the filters that unsqueeze a stream. A PDF's object table is rebuilt by reading the
// file itself, not by trusting its cross-reference table, so a file whose table is damaged, or that was edited by appending, still opens: where an object is defined twice,
// the one nearer the end of the file is the live one. A file that is encrypted, or not a PDF, is said to be so and is not guessed at.
//   Name, Op, Ref, Str                              the kinds of value
//   parseValue(buf, i, refs?)  → { v, i } | null    one value starting at i (an Op for a bare word; null at the end)
//   load(bytes)                → { ok, doc } | { ok:false, why }
//   doc.get(n)                 → the value of object n (a stream is { dict, raw })
//   doc.deref(x)               → x, or the object it points at
//   doc.decode(stream)         → { ok, bytes } | { ok:false, why }      the stream's bytes through every filter it names
//   doc.trailer, doc.encrypted, doc.numbers (every live object number, ascending)
// Pure and total: hostile input never throws.
const { zlib, inflateRaw } = M60;

class Name { constructor(v) { this.v = v; } }
class Op { constructor(v) { this.v = v; } }
class Ref { constructor(n, g) { this.n = n; this.g = g; } }
class Str { constructor(b) { this.b = b; } }

const WS = new Uint8Array(256), DELIM = new Uint8Array(256);
for (const c of [0, 9, 10, 12, 13, 32]) WS[c] = 1;
for (const ch of '()<>[]{}/%') DELIM[ch.charCodeAt(0)] = 1;
const isReg = (c) => c !== undefined && WS[c] === 0 && DELIM[c] === 0;
const isDigit = (c) => c >= 48 && c <= 57;
const hexVal = (c) => (c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1);
const MAX_DEPTH = 64;

/** skipWs(buf, i) → the first index at or after i that is not white space or a comment */
function skipWs(buf, i) {
  for (;;) {
    while (WS[buf[i]] === 1) i++;
    if (buf[i] !== 37) return i;                                  // % starts a comment that runs to the end of the line
    while (buf[i] !== undefined && buf[i] !== 10 && buf[i] !== 13) i++;
  }
}

const token = (buf, i) => { let j = i; while (isReg(buf[j])) j++; return j; };
const text = (buf, a, b) => { let s = ''; for (let k = a; k < b; k++) s += String.fromCharCode(buf[k]); return s; };
const isInt = (s) => /^[+-]?\d+$/.test(s);

function literalString(buf, i) {                                    // i is just after the opening (
  let depth = 1, out = '';
  while (i < buf.length) {
    const c = buf[i++];
    if (c === 92) {                                                // backslash
      const e = buf[i++];
      if (e === undefined) break;
      if (e === 110) out += '\n'; else if (e === 114) out += '\r'; else if (e === 116) out += '\t'; else if (e === 98) out += '\b'; else if (e === 102) out += '\f';
      else if (e >= 48 && e <= 55) {
        let v = e - 48, n = 1;
        while (n < 3 && buf[i] >= 48 && buf[i] <= 55) { v = v * 8 + (buf[i++] - 48); n++; }
        out += String.fromCharCode(v & 255);
      } else if (e === 13) { if (buf[i] === 10) i++; } else if (e === 10) { /* a line continuation */ } else out += String.fromCharCode(e);
    } else if (c === 40) { depth++; out += '('; } else if (c === 41) { if (--depth === 0) return { s: out, i }; out += ')'; } else out += String.fromCharCode(c);
  }
  return { s: out, i };
}

/** parseValue(buf, i, refs = true) → { v, i } | null: the value starting at or after i. A bare word is an Op; ] and >> come back as Ops so a caller can see them close. */
function parseValue(buf, i, refs = true, depth = 0) {
  if (!(buf instanceof Uint8Array) || !Number.isInteger(i) || depth > MAX_DEPTH) return null;
  i = skipWs(buf, i);
  if (i >= buf.length) return null;
  const c = buf[i];
  if (c === 47) {                                                  // /Name
    const j = token(buf, i + 1);
    let s = '';
    for (let k = i + 1; k < j; k++) {
      if (buf[k] === 35 && hexVal(buf[k + 1]) >= 0 && hexVal(buf[k + 2]) >= 0) { s += String.fromCharCode(hexVal(buf[k + 1]) * 16 + hexVal(buf[k + 2])); k += 2; } else s += String.fromCharCode(buf[k]);
    }
    return { v: new Name(s), i: j };
  }
  if (c === 40) { const r = literalString(buf, i + 1); return { v: new Str(r.s), i: r.i }; }
  if (c === 60) {
    if (buf[i + 1] === 60) {                                       // << dictionary >>
      const d = new Map();
      let k = i + 2;
      for (;;) {
        const key = parseValue(buf, k, refs, depth + 1);
        if (!key) return { v: d, i: buf.length };
        if (key.v instanceof Op && key.v.v === '>>') return { v: d, i: key.i };
        k = key.i;
        if (!(key.v instanceof Name)) continue;                    // junk where a key belongs is stepped over
        const val = parseValue(buf, k, refs, depth + 1);
        if (!val) return { v: d, i: buf.length };
        if (val.v instanceof Op && val.v.v === '>>') return { v: d, i: val.i };
        d.set(key.v.v, val.v); k = val.i;
      }
    }
    let k = i + 1, hi = -1, out = '';                              // <hex string>
    while (buf[k] !== undefined && buf[k] !== 62) {
      const h = hexVal(buf[k++]);
      if (h < 0) continue;
      if (hi < 0) hi = h; else { out += String.fromCharCode(hi * 16 + h); hi = -1; }
    }
    if (hi >= 0) out += String.fromCharCode(hi * 16);
    return { v: new Str(out), i: k + 1 };
  }
  if (c === 62) return buf[i + 1] === 62 ? { v: new Op('>>'), i: i + 2 } : { v: new Op('>'), i: i + 1 };
  if (c === 91) {                                                  // [ array ]
    const a = [];
    let k = i + 1;
    for (;;) {
      const x = parseValue(buf, k, refs, depth + 1);
      if (!x) return { v: a, i: buf.length };
      if (x.v instanceof Op && x.v.v === ']') return { v: a, i: x.i };
      a.push(x.v); k = x.i;
    }
  }
  if (c === 93) return { v: new Op(']'), i: i + 1 };
  if (c === 41 || c === 123 || c === 125) return parseValue(buf, i + 1, refs, depth);   // a stray ) { } is stepped over
  const j = token(buf, i), w = text(buf, i, j);
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)) {
    if (refs && isInt(w) && w[0] !== '-' && w[0] !== '+') {
      const a = skipWs(buf, j), b = token(buf, a), g = text(buf, a, b);
      if (isInt(g) && g[0] !== '-' && g[0] !== '+') {
        const c2 = skipWs(buf, b), d = token(buf, c2);
        if (d === c2 + 1 && buf[c2] === 82) return { v: new Ref(Number(w), Number(g)), i: d };
      }
    }
    return { v: Number(w), i: j };
  }
  if (w === 'true') return { v: true, i: j };
  if (w === 'false') return { v: false, i: j };
  if (w === 'null') return { v: null, i: j };
  return { v: new Op(w), i: j };
}

const find = (buf, pat, from) => {                                // the first index of the bytes `pat` at or after `from`, or -1
  const first = pat.charCodeAt(0), n = pat.length;
  for (let i = buf.indexOf(first, from); i !== -1; i = buf.indexOf(first, i + 1)) {
    let k = 1;
    while (buf[i + k] === pat.charCodeAt(k)) k++;                   // past the end of the pattern charCodeAt is NaN, past the end of the bytes they are undefined: either stops it
    if (k === n) return i;
  }
  return -1;
};

// the value of the object whose "obj" ends just before `at`: the value, or a stream { dict, raw }
function parseObjectAt(buf, at) {
  const val = parseValue(buf, at, true);
  if (!val) return null;
  if (!(val.v instanceof Map)) return val.v;
  const k = skipWs(buf, val.i);
  if (text(buf, k, k + 6) !== 'stream') return val.v;
  let s = k + 6;
  if (buf[s] === 13 && buf[s + 1] === 10) s += 2; else if (buf[s] === 10 || buf[s] === 13) s += 1;
  // the declared Length is trusted only when "endstream" really follows it; otherwise the stream ends at the first "endstream"
  const L = val.v.get('Length');
  let e;
  if (Number.isInteger(L) && L >= 0 && text(buf, skipWs(buf, s + L), skipWs(buf, s + L) + 9) === 'endstream') e = s + L;
  else {
    const end = find(buf, 'endstream', s);
    e = end === -1 ? buf.length : end;
    if (buf[e - 1] === 10) e--;                                   // the end of line before "endstream" is not data (an empty stream gives e < s, which subarray reads as empty)
    if (buf[e - 1] === 13) e--;
  }
  return { dict: val.v, raw: buf.subarray(s, e) };
}

// ---- the filters --------------------------------------------------------------------------------------------------
function ascii85(b) {
  const out = [];
  let grp = [], i = 0;
  const s = b;
  if (s[0] === 60 && s[1] === 126) i = 2;
  for (; i < s.length; i++) {
    const c = s[i];
    if (WS[c] === 1) continue;
    if (c === 126) break;                                          // ~> ends the data
    if (c === 122 && grp.length === 0) { out.push(0, 0, 0, 0); continue; }
    if (c < 33 || c > 117) return null;
    grp.push(c - 33);
    if (grp.length === 5) { let v = 0; for (const d of grp) v = v * 85 + d; out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); grp = []; }
  }
  if (grp.length === 1) return null;
  if (grp.length) { const n = grp.length; while (grp.length < 5) grp.push(84); let v = 0; for (const d of grp) v = v * 85 + d; const four = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]; out.push(...four.slice(0, n - 1)); }
  return Uint8Array.from(out);
}
function asciiHex(b) {
  const out = [];
  let hi = -1;
  for (const c of b) {
    if (c === 62) break;
    const h = hexVal(c);
    if (h < 0) continue;
    if (hi < 0) hi = h; else { out.push(hi * 16 + h); hi = -1; }
  }
  if (hi >= 0) out.push(hi * 16);
  return Uint8Array.from(out);
}
function runLength(b) {
  const out = [];
  for (let i = 0;;) {
    const n = b[i++];                                              // undefined at the end of the data
    if (n === undefined) break;
    if (n < 128) { for (let k = 0; k <= n && i < b.length; k++) out.push(b[i++]); }
    else if (n > 128) { const v = b[i++]; for (let k = 0; k < 257 - n; k++) out.push(v); }
    else break;                                                    // 128 ends the data
  }
  return Uint8Array.from(out);
}
// a PNG predictor (10..15): each row begins with its filter byte
function pngPredictor(b, columns, colors, bpc) {
  const bpp = Math.max(1, Math.ceil((colors * bpc) / 8)), rowLen = Math.ceil((columns * colors * bpc) / 8), stride = rowLen + 1;
  const rows = Math.floor(b.length / stride);
  const out = new Uint8Array(rows * rowLen);
  for (let r = 0; r < rows; r++) {
    const f = b[r * stride], o = r * rowLen, p = o - rowLen;
    for (let x = 0; x < rowLen; x++) {
      const v = b[r * stride + 1 + x], left = x >= bpp ? out[o + x - bpp] : 0, up = r > 0 ? out[p + x] : 0, ul = r > 0 && x >= bpp ? out[p + x - bpp] : 0;
      let add = 0;
      if (f === 1) add = left; else if (f === 2) add = up; else if (f === 3) add = (left + up) >> 1;
      else if (f === 4) {
        const pp = left + up - ul, pa = Math.abs(pp - left), pb = Math.abs(pp - up), pc = Math.abs(pp - ul);
        const nearerThanUp = pa <= pb;
        add = nearerThanUp && pa <= pc ? left : pb <= pc ? up : ul;
      }
      out[o + x] = (v + add) & 255;
    }
  }
  return out;
}

const NAMES = { Fl: 'FlateDecode', AHx: 'ASCIIHexDecode', A85: 'ASCII85Decode', RL: 'RunLengthDecode', LZW: 'LZWDecode', CCF: 'CCITTFaxDecode', DCT: 'DCTDecode' };

/** load(bytes) → { ok:true, doc } | { ok:false, why } */
function load(bytes) {
  if (!(bytes instanceof Uint8Array)) return { ok: false, why: 'not bytes' };
  const buf = bytes;
  const head = find(buf.subarray(0, Math.min(buf.length, 2048)), '%PDF-', 0);
  if (head < 0) return { ok: false, why: 'not a PDF file' };
  // every "N G obj" in the file, in file order
  const defs = [];
  for (let j = buf.indexOf(111, 0); j !== -1; j = buf.indexOf(111, j + 1)) {
    if (buf[j + 1] !== 98 || buf[j + 2] !== 106 || isReg(buf[j + 3]) || WS[buf[j - 1]] !== 1) continue;      // not "obj" standing alone after a space
    let k = j - 1;                                                // (before the start of the file buf[k] is undefined: not a space, not a digit, not a regular byte)
    while (WS[buf[k]] === 1) k--;
    while (isDigit(buf[k])) k--;
    if (WS[buf[k]] !== 1) continue;                               // the generation is a run of digits with a space before it (with no digits the byte here is the one before "obj", which is not a space)
    while (WS[buf[k]] === 1) k--;
    const last = k;                                               // the last digit of the number
    while (isDigit(buf[k])) k--;
    if (k === last || isReg(buf[k])) continue;                    // the number is a run of digits that stands alone
    const start = k + 1;                                          // where the number's digits begin
    defs.push({ n: Number(text(buf, start, last + 1)), pos: start, at: j + 3 });
  }
  const direct = new Map();                                       // n → the last definition in the file
  for (const d of defs) direct.set(d.n, d);
  const cache = new Map();
  const compressed = new Map();                                   // n → { stm, idx, pos } for objects inside object streams
  const doc = { buf, trailer: null, encrypted: false, numbers: [], version: text(buf, head + 5, Math.min(buf.length, head + 8)) };
  const raw = (n) => { const d = direct.get(n); if (!d) return undefined; if (!cache.has(n)) { cache.set(n, parseObjectAt(buf, d.at)); } return cache.get(n); };
  const deref = (x, depth = 0) => { while (x instanceof Ref && depth++ < 32) x = doc.get(x.n); return x instanceof Ref ? undefined : x; };
  const count = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
  doc.deref = deref;
  doc.decode = (s) => {
    if (!s || !s.dict || !(s.raw instanceof Uint8Array)) return { ok: false, why: 'not a stream' };
    let f = deref(s.dict.get('Filter')), p = deref(s.dict.get('DecodeParms') ?? s.dict.get('DP'));
    const filters = f === undefined || f === null ? [] : Array.isArray(f) ? f.map((x) => deref(x)) : [f];
    const parms = Array.isArray(p) ? p.map((x) => deref(x)) : [p];
    let b = s.raw;
    for (let k = 0; k < filters.length; k++) {
      const nm = filters[k] instanceof Name ? NAMES[filters[k].v] || filters[k].v : '', prm = parms[k] instanceof Map ? parms[k] : null;
      if (nm === 'FlateDecode') {
        let r = zlib(b);
        if (!r.ok && b.length > 2) r = inflateRaw(b.subarray(2));        // a bad checksum or header: take the bytes the stream does give
        if (!r.ok) return { ok: false, why: `FlateDecode: ${r.why}` };
        b = r.bytes;
        const pred = prm ? count(deref(prm.get('Predictor'))) : 1;
        if (pred >= 10) b = pngPredictor(b, count(deref(prm.get('Columns'))) || 1, count(deref(prm.get('Colors'))) || 1, count(deref(prm.get('BitsPerComponent'))) || 8);
        else if (pred !== 1 && pred !== 0) return { ok: false, why: `predictor ${pred} is not supported` };
      } else if (nm === 'ASCII85Decode') { const r = ascii85(b); if (!r) return { ok: false, why: 'ASCII85Decode: bad data' }; b = r; }
      else if (nm === 'ASCIIHexDecode') b = asciiHex(b);
      else if (nm === 'RunLengthDecode') b = runLength(b);
      else return { ok: false, why: `the ${nm || 'unnamed'} filter is not supported` };
    }
    return { ok: true, bytes: b };
  };
  // object streams: the objects they hold take part, in the order of their stream's place in the file; and the cross-reference streams, which carry a trailer
  const stms = [], xrefs = [];
  for (const d of defs) {
    const win = buf.subarray(d.pos, Math.min(buf.length, d.pos + 400));
    if (find(win, '/ObjStm', 0) !== -1) stms.push(d);
    if (find(win, '/XRef', 0) !== -1) xrefs.push(d);
  }
  for (const d of stms) {
    if (direct.get(d.n) !== d) continue;
    const o = raw(d.n);
    if (!o || !o.dict || !(o.dict.get('Type') instanceof Name) || o.dict.get('Type').v !== 'ObjStm') continue;
    const dec = doc.decode(o);
    if (!dec.ok) continue;
    const N = count(deref(o.dict.get('N'))), first = count(deref(o.dict.get('First')));
    if (N > 1000000 || first < 1) continue;
    let k = 0;
    const nums = [];
    for (let m = 0; m < N; m++) {
      const a = parseValue(dec.bytes, k, false), b = a && parseValue(dec.bytes, a.i, false);
      if (!b || typeof a.v !== 'number' || typeof b.v !== 'number') break;      // (b is null when a is)
      nums.push([a.v, b.v]); k = b.i;
    }
    nums.forEach(([n, off]) => { const was = direct.get(n); if (!was || was.pos < d.pos) compressed.set(n, { off, first, pos: d.pos, dec: dec.bytes }); });
  }
  doc.get = (n) => {
    const c = compressed.get(n);
    if (c) {
      const key = `c${n}`;
      if (!cache.has(key)) { const r = parseValue(c.dec, c.first + c.off, true); cache.set(key, r ? r.v : undefined); }
      return cache.get(key);
    }
    return raw(n);
  };
  doc.numbers = [...new Set([...direct.keys(), ...compressed.keys()])].sort((a, b) => a - b);
  // the trailer: the last trailer dictionary, or cross-reference stream dictionary, that names a Root
  let best = null, bestPos = -1;
  for (let t = find(buf, 'trailer', 0); t !== -1; t = find(buf, 'trailer', t + 7)) {
    const r = parseValue(buf, t + 7, true);
    if (r && r.v instanceof Map && r.v.has('Root')) { best = r.v; bestPos = t; }
  }
  for (const d of xrefs) {
    if (d.pos < bestPos) continue;
    const o = raw(d.n);
    if (o && o.dict instanceof Map && o.dict.get('Type') instanceof Name && o.dict.get('Type').v === 'XRef' && o.dict.has('Root')) { best = o.dict; bestPos = d.pos; }
  }
  if (!best) for (const n of doc.numbers) { const o = doc.get(n); if (o instanceof Map && o.get('Type') instanceof Name && o.get('Type').v === 'Catalog') best = new Map([['Root', new Ref(n, 0)]]); }
  doc.trailer = best;
  doc.encrypted = !!(best && best.has('Encrypt'));
  if (!best) return { ok: false, why: 'no document catalog could be found' };
  return { ok: true, doc };
}

const DEFAULT = { Name, Op, Ref, Str, skipWs, parseValue, load };
return { Name, Op, Ref, Str, skipWs, parseValue, load, default: DEFAULT };
})();

// ── vendor/docdec/pdffont.mjs
const M71 = (() => {
// pdffont.mjs — what the bytes of a PDF's text mean. A PDF does not store letters; it stores codes, and each font says which letter a code stands for and how far to move
// along after drawing it. This reads that out of a font dictionary: the ToUnicode map the producer left for exactly this purpose, else the font's named encoding with its
// listed differences, and the width of every code so the reader can tell a gap between words from a gap between letters. A code it cannot turn into a letter is counted,
// never guessed, so a page of unreadable codes is known to be unreadable.
//   parseCMap(bytes)        → { spaces: [{ lo, hi, n }], chars: Map code → string, ranges: [{ lo, hi, units }] }
//   loadFont(doc, fontDict) → { kind, name, decode(str) → { glyphs: [{ u, w, space }], unmapped } }
// Pure and total: hostile input never throws.
const { parseValue, Name, Str, Op, Ref } = M70;

const WIN = '\u20ac\ufffd\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\ufffd\u017d\ufffd\ufffd\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\ufffd\u017e\u0178';
const MAC = '\u00c4\u00c5\u00c7\u00c9\u00d1\u00d6\u00dc\u00e1\u00e0\u00e2\u00e4\u00e3\u00e5\u00e7\u00e9\u00e8\u00ea\u00eb\u00ed\u00ec\u00ee\u00ef\u00f1\u00f3\u00f2\u00f4\u00f6\u00f5\u00fa\u00f9\u00fb\u00fc\u2020\u00b0\u00a2\u00a3\u00a7\u2022\u00b6\u00df\u00ae\u00a9\u2122\u00b4\u00a8\u2260\u00c6\u00d8\u221e\u00b1\u2264\u2265\u00a5\u00b5\u2202\u2211\u220f\u03c0\u222b\u00aa\u00ba\u03a9\u00e6\u00f8\u00bf\u00a1\u00ac\u221a\u0192\u2248\u2206\u00ab\u00bb\u2026\u00a0\u00c0\u00c3\u00d5\u0152\u0153\u2013\u2014\u201c\u201d\u2018\u2019\u00f7\u25ca\u00ff\u0178\u2044\u20ac\u2039\u203a\ufb01\ufb02\u2021\u00b7\u201a\u201e\u2030\u00c2\u00ca\u00c1\u00cb\u00c8\u00cd\u00ce\u00cf\u00cc\u00d3\u00d4\uf8ff\u00d2\u00da\u00db\u00d9\u0131\u02c6\u02dc\u00af\u02d8\u02d9\u02da\u00b8\u02dd\u02db\u02c7';
const GLYPHS = {
  space: ' ', exclam: '!', quotedbl: '"', numbersign: '#', dollar: '$', percent: '%', ampersand: '&', quotesingle: "'", parenleft: '(', parenright: ')', asterisk: '*', plus: '+', comma: ',', hyphen: '-', minus: '\u2212',
  period: '.', slash: '/', colon: ':', semicolon: ';', less: '<', equal: '=', greater: '>', question: '?', at: '@', bracketleft: '[', backslash: '\\', bracketright: ']', asciicircum: '^', underscore: '_', grave: '`',
  braceleft: '{', bar: '|', braceright: '}', asciitilde: '~', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  quoteright: '\u2019', quoteleft: '\u2018', quotedblleft: '\u201c', quotedblright: '\u201d', quotesinglbase: '\u201a', quotedblbase: '\u201e', endash: '\u2013', emdash: '\u2014', bullet: '\u2022', periodcentered: '\u00b7',
  ellipsis: '\u2026', fi: '\ufb01', fl: '\ufb02', ff: '\ufb00', ffi: '\ufb03', ffl: '\ufb04', copyright: '\u00a9', registered: '\u00ae', trademark: '\u2122', degree: '\u00b0', section: '\u00a7', paragraph: '\u00b6',
  Euro: '\u20ac', sterling: '\u00a3', yen: '\u00a5', cent: '\u00a2', currency: '\u00a4', nbspace: '\u00a0', nonbreakingspace: '\u00a0', multiply: '\u00d7', divide: '\u00f7', plusminus: '\u00b1', onehalf: '\u00bd',
  onequarter: '\u00bc', threequarters: '\u00be', guillemotleft: '\u00ab', guillemotright: '\u00bb', dagger: '\u2020', daggerdbl: '\u2021', germandbls: '\u00df', exclamdown: '\u00a1', questiondown: '\u00bf',
  agrave: '\u00e0', aacute: '\u00e1', acircumflex: '\u00e2', atilde: '\u00e3', adieresis: '\u00e4', aring: '\u00e5', ae: '\u00e6', ccedilla: '\u00e7', egrave: '\u00e8', eacute: '\u00e9', ecircumflex: '\u00ea', edieresis: '\u00eb',
  igrave: '\u00ec', iacute: '\u00ed', icircumflex: '\u00ee', idieresis: '\u00ef', ntilde: '\u00f1', ograve: '\u00f2', oacute: '\u00f3', ocircumflex: '\u00f4', otilde: '\u00f5', odieresis: '\u00f6', oslash: '\u00f8',
  ugrave: '\u00f9', uacute: '\u00fa', ucircumflex: '\u00fb', udieresis: '\u00fc', Agrave: '\u00c0', Aacute: '\u00c1', Adieresis: '\u00c4', Eacute: '\u00c9', Odieresis: '\u00d6', Udieresis: '\u00dc', Ccedilla: '\u00c7', Ntilde: '\u00d1',
};
const STD = { 39: '\u2019', 96: '\u2018', 161: '\u00a1', 162: '\u00a2', 163: '\u00a3', 164: '\u2044', 165: '\u00a5', 166: '\u0192', 167: '\u00a7', 168: '\u00a4', 169: "'", 170: '\u201c', 171: '\u00ab', 174: '\ufb01', 175: '\ufb02', 177: '\u2013', 178: '\u2020', 179: '\u2021', 180: '\u00b7', 182: '\u00b6', 183: '\u2022', 184: '\u201a', 185: '\u201e', 186: '\u201d', 187: '\u00bb', 188: '\u2026', 191: '\u00bf', 208: '\u2014' };

// Helvetica and Times-Roman widths of the characters 32..126, in thousandths of an em: used only when a font gives none of its own
const HELV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const TIMES = [250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444, 921, 722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500, 333, 444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541];

const str = (x) => (x instanceof Str ? x.b : '');
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const code = (s) => { let v = 0; for (let i = 0; i < s.length; i++) v = v * 256 + s.charCodeAt(i); return v; };
const utf16 = (s) => { let out = ''; for (let i = 0; i + 1 < s.length; i += 2) out += String.fromCharCode(s.charCodeAt(i) * 256 + s.charCodeAt(i + 1)); return out; };

/** parseCMap(bytes) → { spaces, chars, ranges }: the code-space ranges, the single-code mappings and the ranges of a CMap or ToUnicode stream */
function parseCMap(bytes) {
  const out = { spaces: [], chars: new Map(), ranges: [] };
  if (!(bytes instanceof Uint8Array)) return out;
  const toks = [];
  for (let i = 0, guard = 0; guard < 2000000; guard++) { const r = parseValue(bytes, i, false); if (!r || r.i <= i) break; toks.push(r.v); i = r.i; }
  const isOp = (t, v) => t instanceof Op && t.v === v;
  // the tokens after toks[i] up to the word that ends the section (past the last token toks[i] is undefined): { body, next } with next the index of that word
  const section = (i, end) => { const body = []; for (i++; toks[i] !== undefined && !isOp(toks[i], end); i++) body.push(toks[i]); return { body, next: i }; };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (isOp(t, 'begincodespacerange')) {
      const { body, next } = section(i, 'endcodespacerange'); i = next;
      for (let k = 0; body[k] !== undefined; k += 2) {
        if (body[k] instanceof Str && body[k + 1] instanceof Str) out.spaces.push({ lo: code(body[k].b), hi: code(body[k + 1].b), n: body[k].b.length });
      }
    } else if (isOp(t, 'beginbfchar')) {
      const { body, next } = section(i, 'endbfchar'); i = next;
      for (let k = 0; body[k] !== undefined; k += 2) {
        if (body[k] instanceof Str && body[k + 1] instanceof Str) out.chars.set(code(body[k].b), utf16(body[k + 1].b));
      }
    } else if (isOp(t, 'beginbfrange')) {
      const { body, next } = section(i, 'endbfrange'); i = next;
      for (let k = 0; body[k] !== undefined; k += 3) {
        if (!(body[k] instanceof Str) || !(body[k + 1] instanceof Str)) continue;
        const lo = code(body[k].b), hi = code(body[k + 1].b), d = body[k + 2];
        if (d instanceof Str) out.ranges.push({ lo, hi, units: Array.from(utf16(d.b), (c) => c.charCodeAt(0)) });
        else if (Array.isArray(d)) d.forEach((x, j) => { if (x instanceof Str && lo + j <= hi) out.chars.set(lo + j, utf16(x.b)); });
      }
    }
  }
  return out;
}

const lookup = (cm, c) => {
  const direct = cm.chars.get(c);
  if (direct !== undefined) return direct;
  for (const r of cm.ranges) if (c >= r.lo && c <= r.hi && r.units.length) { const u = r.units.slice(); u[u.length - 1] += c - r.lo; return String.fromCharCode(...u); }
  return undefined;
};

const named = (nm) => {
  if (GLYPHS[nm] !== undefined) return GLYPHS[nm];
  if (/^[A-Za-z]$/.test(nm)) return nm;
  let m = /^uni([0-9A-Fa-f]{4})/.exec(nm) || /^u([0-9A-Fa-f]{4,6})$/.exec(nm);
  if (m) return String.fromCodePoint(parseInt(m[1], 16));
  m = /^([A-Za-z]+)\.\w+$/.exec(nm);
  return m ? named(m[1]) : undefined;
};

// the letter a byte stands for in a named base encoding
const baseChar = (enc, b) => {
  if (b < 32) return undefined;
  if (b < 127) return enc === 'StandardEncoding' && STD[b] ? STD[b] : String.fromCharCode(b);
  if (enc === 'MacRomanEncoding') return b >= 128 ? MAC[b - 128] : undefined;
  if (enc === 'StandardEncoding') return STD[b];
  if (b >= 128 && b < 160) { const c = WIN[b - 128]; return c === '\ufffd' ? undefined : c; }
  return b >= 160 ? String.fromCharCode(b) : undefined;
};

const stdWidths = (base) => {
  const n = base.replace(/^[A-Z]{6}\+/, '').toLowerCase();
  if (/courier|mono|consolas/.test(n)) return () => 600;
  const t = /times|serif|georgia|garamond|palatino|book/.test(n) && !/sans/.test(n) ? TIMES : HELV;
  return (c) => (c >= 32 && c <= 126 ? t[c - 32] : 500);
};

/** loadFont(doc, fontDict) → { kind, name, decode(str) }: str is a binary string; the glyphs are { u: the letters, w: the advance in thousandths of an em, space: whether Tw applies } */
function loadFont(doc, dict) {
  const d = doc.deref(dict);
  const get = (k) => (d instanceof Map ? doc.deref(d.get(k)) : undefined);
  const nm = (x) => (x instanceof Name ? x.v : '');
  const kind = nm(get('Subtype')), base = nm(get('BaseFont')), font = { kind, name: base };
  let cmap = null;
  const tu = get('ToUnicode');
  if (tu && tu.raw) { const dec = doc.decode(tu); if (dec.ok) cmap = parseCMap(dec.bytes); }
  const memo = new Map();
  if (kind === 'Type0') {
    const enc = get('Encoding');
    let spaces = [];
    if (enc && enc.raw) { const dec = doc.decode(enc); if (dec.ok) spaces = parseCMap(dec.bytes).spaces; }
    const desc = get('DescendantFonts');
    const cid = doc.deref(Array.isArray(desc) ? desc[0] : desc);
    const cget = (k) => (cid instanceof Map ? doc.deref(cid.get(k)) : undefined);
    const dw = cget('DW') === undefined ? 1000 : num(cget('DW'));
    const W = new Map();
    const w = cget('W');
    if (Array.isArray(w)) {
      for (let i = 0; i < w.length;) {
        const a = doc.deref(w[i]), b = doc.deref(w[i + 1]);
        if (Array.isArray(b)) { b.forEach((x, k) => W.set(num(a) + k, num(doc.deref(x)))); i += 2; } else { const e = num(b), v = num(doc.deref(w[i + 2])); for (let c = num(a); c <= e && c - num(a) < 70000; c++) W.set(c, v); i += 3; }
      }
    }
    const pair = (s, i) => (i + 1 < s.length ? s.charCodeAt(i) * 256 + s.charCodeAt(i + 1) : s.charCodeAt(i));          // two bytes make a code; a last byte on its own is one
    const within = (r, len, v) => r.n === len && v >= r.lo && v <= r.hi;                                                  // a code of len bytes and value v, in the code-space range r
    font.decode = (s) => {
      const glyphs = [];
      let unmapped = 0;
      for (let i = 0; i < s.length;) {
        let n = 2, c = pair(s, i);
        if (spaces.length) {
          n = 0;
          for (let len = 1; len <= 4 && i + len <= s.length; len++) {
            const v = code(s.slice(i, i + len));
            if (spaces.some((r) => within(r, len, v))) { n = len; c = v; break; }
          }
          if (!n) { n = 1; c = s.charCodeAt(i); }
        }
        i += n;
        if (!memo.has(c)) memo.set(c, cmap ? lookup(cmap, c) : undefined);
        const u = memo.get(c);
        if (u === undefined) unmapped++;
        glyphs.push({ u: u === undefined ? '' : u, w: W.has(c) ? W.get(c) : dw, space: false });
      }
      return { glyphs, unmapped };
    };
    return font;
  }
  // a simple font: one byte is one code
  const enc = get('Encoding');
  let baseEnc = kind === 'TrueType' ? 'WinAnsiEncoding' : 'StandardEncoding';
  const diff = new Map();
  if (enc instanceof Name) baseEnc = enc.v;
  else if (enc instanceof Map) {
    const be = doc.deref(enc.get('BaseEncoding'));
    if (be instanceof Name) baseEnc = be.v;
    const df = doc.deref(enc.get('Differences'));
    if (Array.isArray(df)) { let at = 0; for (const x of df) { const v = doc.deref(x); if (typeof v === 'number') at = v; else if (v instanceof Name) { const u = named(v.v); if (u !== undefined) diff.set(at, u); at++; } } }
  }
  const first = num(get('FirstChar')), widths = get('Widths'), fd = get('FontDescriptor');
  const missing = fd instanceof Map ? num(doc.deref(fd.get('MissingWidth'))) : 0;
  const fm = Array.isArray(get('FontMatrix')) ? num(doc.deref(get('FontMatrix')[0])) : 0.001;
  const std = stdWidths(base);
  const width = (c) => {
    if (Array.isArray(widths)) { const x = doc.deref(widths[c - first]); if (typeof x === 'number') return kind === 'Type3' ? x * fm * 1000 : x; return missing; }
    return std(c);
  };
  font.decode = (s) => {
    const glyphs = [];
    let unmapped = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (!memo.has(c)) {
        let u = cmap ? lookup(cmap, c) : undefined;
        if (u === undefined && diff.has(c)) u = diff.get(c);
        if (u === undefined && !(cmap && kind === 'Type3')) u = baseChar(baseEnc, c);
        memo.set(c, u);
      }
      const u = memo.get(c);
      if (u === undefined) unmapped++;
      glyphs.push({ u: u === undefined ? '' : u, w: width(c), space: c === 32 });
    }
    return { glyphs, unmapped };
  };
  return font;
}

const DEFAULT = { parseCMap, loadFont };
return { parseCMap, loadFont, default: DEFAULT };
})();

// ── vendor/docdec/pdftext.mjs
const M72 = (() => {
// pdftext.mjs — the words on every page of a PDF, as the lines a person sees. A PDF page is a program that draws letters at positions; this runs that program (the text
// operators, the matrices that move and scale it, the forms it calls) without drawing anything, keeps where each run of letters lands, and joins the runs into lines: runs
// on one baseline are one line, left to right, with a space where the gap between them is as wide as a space. Nothing is guessed: a page that holds a picture and next to no
// text is a SCAN (it needs reading by eye or by OCR), a page whose letters it cannot decode is GARBLED, a page it cannot run is an ERROR, and each is named, so no page is
// ever silently read as empty. A file that is encrypted is said to be encrypted.
//   extract(bytes) → { ok, pageCount, pages: [{ n, state, lines, chars, images, unmapped, why? }] } | { ok:false, encrypted?, why }
//     state: text | scan | empty | garbled | error
//   buildLines(runs) → [string]     runs: [{ x, y, xEnd, size, text }]
//   mult(a, b)       → the matrix a then b (six numbers each)
// Pure and total: hostile input never throws.
const { load, parseValue, Name, Op, Str } = M70;
const { loadFont } = M71;

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const SCAN_CHARS = 25, GARBLED_SHARE = 0.2, MAX_PAGES = 100000, MAX_OPS = 3000000, MAX_FORM_DEPTH = 6, SPACE_EM = 0.15, KERN_SPACE = 140, DOUBLE_EM = 0.1;
const LIGATURES = { '\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\ufb05': 'st', '\ufb06': 'st' };

/** mult(a, b) → a then b, as PDF composes them: [x y 1] a b */
const mult = (a, b) => [
  a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5],
];

const clean = (s) => s.replace(/[\ufb00-\ufb06]/g, (c) => LIGATURES[c]).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\ufeff]/g, '').replace(/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000\t]/g, ' ').replace(/ {2,}/g, ' ').trim();

/** buildLines(runs) → the page's lines, top to bottom: runs on one baseline are one line, left to right, a space where the gap is as wide as a space */
function buildLines(runs) {
  const rs = runs.filter((r) => r && typeof r.text === 'string' && r.text.trim() !== '' && Number.isFinite(r.x) && Number.isFinite(r.y)).slice();
  rs.sort((a, b) => (b.y - a.y) || (a.x - b.x));
  const groups = [];
  for (const r of rs) {
    const cur = groups[groups.length - 1];
    if (cur && Math.abs(r.y - cur.y) <= Math.max(0.5, 0.4 * Math.min(r.size || 10, cur.size))) cur.runs.push(r);
    else groups.push({ y: r.y, size: r.size || 10, runs: [r] });
  }
  const lines = [];
  for (const g of groups) {
    g.runs.sort((a, b) => a.x - b.x);
    let text = '', prev = null;
    for (const r of g.runs) {
      if (prev && r.text === prev.text && Math.abs(r.x - prev.x) < DOUBLE_EM * (r.size || 10)) continue;          // the same word drawn twice, almost on itself, to look bold
      if (prev) {
        const gap = r.x - prev.xEnd, size = r.size || 10;
        if (gap > SPACE_EM * size && !text.endsWith(' ') && !r.text.startsWith(' ')) text += ' ';
      }
      text += r.text;
      prev = r;
    }
    const line = clean(text);
    if (line !== '') lines.push(line);
  }
  return lines;
}

// the pages in reading order, each with the resources it inherits
function pageList(doc) {
  const out = [], seen = new Set();
  const root = doc.trailer ? doc.deref(doc.trailer.get('Root')) : null;
  const walk = (node, res, depth) => {
    const d = doc.deref(node);
    if (!(d instanceof Map) || depth > 64 || seen.has(d)) return;
    seen.add(d);
    const resources = d.has('Resources') ? d.get('Resources') : res;
    const kids = doc.deref(d.get('Kids'));
    const type = doc.deref(d.get('Type'));
    if (Array.isArray(kids) && !(type instanceof Name && type.v === 'Page')) for (const k of kids) walk(k, resources, depth + 1);
    else out.push({ dict: d, resources });
  };
  if (root instanceof Map) walk(root.get('Pages'), undefined, 0);
  if (!out.length) {                                               // a page tree that cannot be walked: every page object, in object order
    for (const n of doc.numbers) { const d = doc.get(n); if (d instanceof Map && d.get('Type') instanceof Name && d.get('Type').v === 'Page') out.push({ dict: d, resources: d.get('Resources') }); }
  }
  return out.slice(0, MAX_PAGES);
}

const space = (b, i) => b[i] === 10 || b[i] === 13 || b[i] === 32 || b[i] === 9 || b[i] === 12 || b[i] === 0;
// where the data of an inline image ends: the "EI" that has white space on both sides (the data begins after the one white-space byte that follows ID)
const skipInlineImage = (b, i) => {
  for (let k = i; k < b.length; k++) if (b[k] === 69 && b[k + 1] === 73 && space(b, k + 2) && space(b, k - 1)) return k + 2;
  return b.length;
};

function interpret(doc, content, resources, start, out, depth, fonts, budget) {
  const gs = { ctm: start, font: null, size: 0, tc: 0, tw: 0, th: 1, tl: 0, rise: 0, tm: [1, 0, 0, 1, 0, 0], tlm: [1, 0, 0, 1, 0, 0] };
  const stack = [];
  const res = doc.deref(resources);
  const sub = (kind, name) => { const m = res instanceof Map ? doc.deref(res.get(kind)) : null; return m instanceof Map ? m.get(name) : undefined; };
  const trm = () => mult(mult([gs.size * gs.th, 0, 0, gs.size, 0, gs.rise], gs.tm), gs.ctm);
  const move = (tx, ty) => { gs.tlm = mult([1, 0, 0, 1, tx, ty], gs.tlm); gs.tm = gs.tlm.slice(); };
  const show = (pieces) => {
    if (!gs.font) return;
    const t0 = trm();
    let text = '';
    for (const p of pieces) {
      if (typeof p === 'number') {
        gs.tm = mult([1, 0, 0, 1, (-p / 1000) * gs.size * gs.th, 0], gs.tm);
        if (-p >= KERN_SPACE && text !== '' && !text.endsWith(' ')) text += ' ';
        continue;
      }
      const { glyphs, unmapped } = gs.font.decode(p);
      out.unmapped += unmapped;
      for (const g of glyphs) {
        text += g.u;
        out.mapped += g.u === '' ? 0 : 1;
        gs.tm = mult([1, 0, 0, 1, ((g.w / 1000) * gs.size + gs.tc + (g.space ? gs.tw : 0)) * gs.th, 0], gs.tm);
      }
    }
    const t1 = trm();
    if (text !== '') out.runs.push({ x: t0[4], y: t0[5], xEnd: t1[4], size: Math.hypot(t0[2], t0[3]) || 1, text });
  };
  let i = 0, args = [];
  while (i < content.length) {
    if (++budget.ops > budget.max) { out.why = 'the page runs more operations than a reader will'; return; }
    const r = parseValue(content, i, false);
    if (!r || r.i <= i) break;
    i = r.i;
    if (!(r.v instanceof Op)) { args.push(r.v); if (args.length > 64) args.shift(); continue; }
    const op = r.v.v, a = args, last = a[a.length - 1];
    args = [];
    switch (op) {
      case 'q': stack.push({ ...gs, ctm: gs.ctm.slice(), tm: gs.tm.slice(), tlm: gs.tlm.slice() }); break;
      case 'Q': if (stack.length) { const s = stack.pop(); Object.assign(gs, s); } break;
      case 'cm': if (a.length >= 6) gs.ctm = mult(a.slice(-6).map(num), gs.ctm); break;
      case 'BT': gs.tm = [1, 0, 0, 1, 0, 0]; gs.tlm = [1, 0, 0, 1, 0, 0]; break;
      case 'Tf': {
        const nm = a[a.length - 2], ref = nm instanceof Name ? sub('Font', nm.v) : undefined;
        gs.size = num(last);
        const key = doc.deref(ref);
        if (key instanceof Map) { if (!fonts.has(key)) fonts.set(key, loadFont(doc, key)); gs.font = fonts.get(key); } else gs.font = null;
        break;
      }
      case 'Tc': gs.tc = num(last); break;
      case 'Tw': gs.tw = num(last); break;
      case 'Tz': gs.th = num(last) / 100; break;
      case 'TL': gs.tl = num(last); break;
      case 'Ts': gs.rise = num(last); break;
      case 'Td': move(num(a[a.length - 2]), num(last)); break;
      case 'TD': gs.tl = -num(last); move(num(a[a.length - 2]), num(last)); break;
      case 'Tm': if (a.length >= 6) { gs.tm = a.slice(-6).map(num); gs.tlm = gs.tm.slice(); } break;
      case 'T*': move(0, -gs.tl); break;
      case 'Tj': if (last instanceof Str) show([last.b]); break;
      case "'": move(0, -gs.tl); if (last instanceof Str) show([last.b]); break;
      case '"': gs.tw = num(a[a.length - 3]); gs.tc = num(a[a.length - 2]); move(0, -gs.tl); if (last instanceof Str) show([last.b]); break;
      case 'TJ': if (Array.isArray(last)) show(last.filter((x) => x instanceof Str || typeof x === 'number').map((x) => (x instanceof Str ? x.b : x))); break;
      case 'BI': {
        for (;;) { const k = parseValue(content, i, false); if (!k) { i = content.length; break; } i = k.i; if (k.v instanceof Op && k.v.v === 'ID') break; }
        i = skipInlineImage(content, i);
        out.images++;
        break;
      }
      case 'Do': {
        const x = last instanceof Name ? doc.deref(sub('XObject', last.v)) : undefined;
        if (x && x.dict instanceof Map) {
          const st = doc.deref(x.dict.get('Subtype'));
          if (st instanceof Name && st.v === 'Image') out.images++;
          else if (st instanceof Name && st.v === 'Form' && depth < MAX_FORM_DEPTH) {
            const dec = doc.decode(x), m = doc.deref(x.dict.get('Matrix'));
            if (dec.ok) interpret(doc, dec.bytes, x.dict.has('Resources') ? x.dict.get('Resources') : resources, mult(Array.isArray(m) && m.length >= 6 ? m.slice(0, 6).map((v) => num(doc.deref(v))) : [1, 0, 0, 1, 0, 0], gs.ctm), out, depth + 1, fonts, budget);
          }
        }
        break;
      }
      default: break;
    }
  }
}

/** extract(bytes, maxOps) → { ok, pageCount, pages } | { ok:false, why, encrypted? }; maxOps is the most operations ONE page may run (it keeps a hostile page from running for ever; a long file of ordinary pages is never short of it) */
function extract(bytes, maxOps = MAX_OPS) {
  try {
    const r = load(bytes);
    if (!r.ok) return { ok: false, why: r.why };
    const doc = r.doc;
    if (doc.encrypted) return { ok: false, encrypted: true, why: 'the file is encrypted' };
    const list = pageList(doc);
    if (!list.length) return { ok: false, why: 'the file holds no pages' };
    const fonts = new Map(), pages = [];
    list.forEach(({ dict, resources }, k) => {
      const page = { n: k + 1, state: 'error', lines: [], chars: 0, images: 0, unmapped: 0 };
      try {
        const c = doc.deref(dict.get('Contents'));
        const parts = (Array.isArray(c) ? c : c ? [c] : []).map((x) => doc.deref(x));
        const chunks = [];
        let bad = '';
        for (const p of parts) { const d = doc.decode(p); if (d.ok) { chunks.push(d.bytes, Uint8Array.of(10)); } else bad = d.why; }
        const total = chunks.reduce((s, x) => s + x.length, 0), content = new Uint8Array(total);
        let at = 0;
        for (const x of chunks) { content.set(x, at); at += x.length; }
        const out = { runs: [], images: 0, unmapped: 0, mapped: 0, why: '' }, budget = { ops: 0, max: maxOps };           // one budget for each page, shared by the forms it draws
        if (parts.length && !chunks.length) { page.why = bad || 'the page content cannot be decoded'; pages.push(page); return; }
        interpret(doc, content, resources, [1, 0, 0, 1, 0, 0], out, 0, fonts, budget);
        // images that sit in the page's own resources but are drawn through a form already counted above; a page with only an image drawn by Do is counted there
        page.lines = buildLines(out.runs);
        page.chars = page.lines.reduce((s, l) => s + l.replace(/\s/g, '').length, 0);
        page.images = out.images;
        page.unmapped = out.unmapped;
        if (out.why) { page.state = 'error'; page.why = out.why; }
        else if (out.unmapped >= 5 && out.unmapped / (out.unmapped + out.mapped) > GARBLED_SHARE) { page.state = 'garbled'; page.why = 'the letters of this page cannot be decoded'; }
        else if (out.images > 0 && page.chars < SCAN_CHARS) page.state = 'scan';
        else if (page.chars === 0) page.state = 'empty';
        else page.state = 'text';
      } catch (e) { page.state = 'error'; page.why = 'the page could not be read'; }
      pages.push(page);
    });
    return { ok: true, pageCount: pages.length, pages };
  } catch (e) {
    return { ok: false, why: 'the file could not be read' };
  }
}

const DEFAULT = { SCAN_CHARS, GARBLED_SHARE, MAX_PAGES, MAX_OPS, mult, buildLines, extract };
return { SCAN_CHARS, mult, buildLines, extract, default: DEFAULT };
})();

// ── page/reading.mjs
const M73 = (() => {
// reading.mjs — from a file to its receipt, one way for both of the things that read: the page's workers and the offline
// verifier's own --read. Nothing is decided here: it puts the kernels in their order.
//   load({ text, name, choice, noise, rule })                  → a table as a series, shuffled when noise is asked for
//   written(file, s, job, result, beats, P, rule)              → the body of its receipt, once its copies are in
//   lines(lineReader, pages)                                   → { on, found, said } of a set of accounts, as line reader 4 or 5 has them
//   filing({ kind, bytes, text, pages, file, rule, seed })     → { receipt } of a set of accounts, or { ok: false, why }
const { open } = M51;
const { sure } = M52;
const { moves } = M15;
const { scramble } = M53;
const { ofSeries, ofFiling, seal } = M36;
const { second, sign } = M44;
const pulse = M43;
const { rows } = M55;
const { sound } = M56;
const whose = M69;
const { extract } = M72;

/** read: what a receipt must say about the file so that it can be read again. tableReader 2 is apart.mjs, for a file that did not stand right as it was */
const load = ({ text, name, choice, noise, rule }) => {
  const s = open(text, name, choice);
  if (!s || !s.ok) return { ok: false, why: s ? s.why : 'this file could not be read as a table' };
  const t = sure(s, rule), read = { ...(s.laid ? { tableReader: 2 } : {}), ...(noise || (choice && choice.how) ? { moves: moves(t.values, t.how).how } : {}), ...(noise ? { shuffled: noise } : {}) };
  return { ...s, ...(noise ? scramble(t, 'shuffle', noise, rule) : {}), read };
};

const written = (file, s, job, result, beats, P, rule) => second(ofSeries({ ...file, ...s.read }, s, job, result, rule), P, P ? pulse.close(P, beats, rule) : null);

/** lineReader says which line reader it was, so that a receipt made with an earlier one can still be repeated: 4 reads a web page and a Word file; 5 a PDF, whose names
 *  it puts back together first, and of which it leaves out a page that runs off the paper. Both read the company's own statements and no others, and a year of another
 *  length than the one before it is named and not compared: that goes into the receipt beside the file */
const lines = (lineReader, pages) => {
  const { broken, ...found } = lineReader === 5 ? whose.taken(pages) : whose.read(pages);
  return { on: lineReader === 5 ? sound(pages) : pages, found, said: broken === null ? {} : { broken } };
};
const filing = ({ kind, bytes, text, pages, file, rule, seed }) => {
  const doc = kind === 'pdf' ? extract(bytes) : { ok: true, pages: pages || [{ n: 1, state: 'text', lines: rows(text) }] };
  if (!doc || !doc.ok) return { ok: false, why: `this PDF could not be read: ${doc ? doc.why : 'it is damaged'}` };
  const lineReader = kind === 'pdf' ? 5 : 4, { on, found, said } = lines(lineReader, doc.pages);
  return { receipt: sign(seal(second(ofFiling({ ...file, lineReader, ...said }, on, found, rule))), seed) };
};
return { load, written, lines, filing };
})();

// verify.mjs — checks an Alpha Sieve receipt on any machine with Node 18 or later. One file, no packages, no network.
//
//   node verify.mjs receipt.json                      the hashes, the signature, and every decision worked out again from
//                                                     the numbers the receipt carries
//   node verify.mjs receipt.json data.csv             all of that, then the whole reading again from the data itself
//   node verify.mjs receipt.json --signer <print>     and refuse a receipt signed by anyone else
//
//   node verify.mjs --read prices.csv accounts/       reads files and whole folders as the page does, with no browser: a signed
//                                                     receipt for each and one table of them all, in a new folder; a zip
//                                                     archive is read as the files it holds
//        --out <folder>                               its name (readings; a folder that is there already is never written in)
//        --key <file>                                 the signing key, made the first time (alpha-sieve.key)
//        --column <name>, --moves log|diff|asis       which column, and how its moves are taken, when it should not choose
//
// It takes a receipt from any round. It ends with 0 when the receipt is good, or when every file was read, and 1 when not. The
// kernels below are the page's own: only their import and export lines are rewritten, to fit in one file.



const { ofSeries, ofFiling, seal, signer: printOf } = M36;
const { VERSION, second, sign } = M44;
const pulse = M43;
const { strict } = M46;
const { open: plain } = M50;
const { open: laid } = M51;
const { begin, sheet, end } = M35;
const { start } = M52;
const { sized } = M45;
const { kinds } = M25;
const { scramble } = M53;
const first = M54;
const accounts = M55;
const { sound, taken } = M56;
const { kind, text, excel, word, inside } = M61;
const { folder } = M65;
const { LOAD } = M68;
const { RULES2 } = M67;
const { load, written, filing, lines } = M73;
const { extract } = M72;
const { sha256, hex } = M63;

const args = process.argv.slice(2), option = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
/** every scrambled copy of one kind of trial, on this one processor */
const copies = (job, many, draw) => Object.fromEntries(kinds(job.size).map((name) => { process.stdout.write(`  ${many} copies, ${name}        \r`); return [name, draw(name)]; }));
const trial = (job, P, rule) => ({ sheets: copies(job, rule.draws, (name) => sheet(job, name, 0, rule.draws, rule)), beats: P && copies(job, rule.beats, (name) => pulse.sheet(P, name, 0, rule.beats, rule)) });

/** one file as the page reads it on a laptop: { receipt } or { why } */
async function reading(name, bytes, seed, choice) {
  const k = kind(bytes) || { kind: null, why: 'this file could not be opened' }, file = { name, bytes: bytes.length, sha256: hex(sha256(bytes)) }, { cap, draws, beats } = LOAD.laptop, rule = { ...RULES2, cap, draws, beats };
  if (k.kind === null) return { why: k.why };
  if (k.kind === 'receipt' || k.kind === 'replay') return { why: 'this is a reading already: check it without --read' };
  const opened = k.kind === 'word' ? await word(bytes) : k.kind === 'excel' ? await excel(bytes) : { ok: true, text: k.kind === 'pdf' ? null : text(bytes) };
  if (!opened.ok) return { why: opened.why };
  if (k.kind !== 'table' && k.kind !== 'excel') return filing({ kind: k.kind, bytes, text: opened.text, pages: opened.pages, file, rule, seed });
  const s = load({ text: opened.text, name, choice, rule }); if (!s.ok) return { why: s.why };
  const job = start(s, rule), P = job.refused ? null : pulse.open(s, job, rule), { sheets, beats: rows } = job.refused ? {} : trial(job, P, rule);
  return { receipt: sign(seal(sized(written(file, s, job, job.refused ? null : end(job, sheets, rule), rows, P, rule), job)), seed) };
}
/** what is at a path: the file, or the files a zip archive there holds */
async function held(path) {
  const name = basename(path), bytes = new Uint8Array(readFileSync(path)), z = kind(bytes)?.kind === 'zip' ? await inside(bytes) : null;
  return z === null ? [{ name, bytes }] : z.ok ? z.files.map((f) => ({ ...f, from: `${name}, ` })) : [{ name, why: z.why }];
}
async function readAll() {
  args.splice(args.indexOf('--read'), 1);
  const [out, key, column, how] = ['--out', '--key', '--column', '--moves'].map(option), hold = key || 'alpha-sieve.key', no = (why) => { console.error(why); process.exit(2); };
  if (args.length === 0) no('node verify.mjs --read <file or folder> …  [--out <folder>] [--key <file>] [--column <name>] [--moves log|diff|asis]');
  if (how !== undefined && !['log', 'diff', 'asis'].includes(how)) no('--moves is log, diff or asis');
  const all = (path) => { if (!existsSync(path)) no(`${path} is not here`); return statSync(path).isDirectory() ? readdirSync(path).filter((f) => !/^(\.|desktop\.ini$|thumbs\.db$)/i.test(f)).sort().flatMap((f) => all(join(path, f))) : [path]; }, files = args.flatMap(all);
  if (!existsSync(hold)) { writeFileSync(hold, randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 }); console.log(`A signing key was made: ${hold}. Whoever has it can sign as you.`); }
  const own = readFileSync(hold, 'utf8').trim(); if (!/^[0-9a-f]{64}$/.test(own)) no(`${hold} is not a signing key`);
  let to = out || 'readings'; if (out && existsSync(out)) no(`${out} is there already, and nothing in it will be written over`); for (let n = 2; existsSync(to); n++) to = `readings-${n}`;
  const seed = Uint8Array.from(own.match(/../g), (h) => parseInt(h, 16)), list = [];
  for (const [i, path] of files.entries()) for (const { name, bytes, why, from = '' } of await held(path)) {
    const t0 = Date.now(), got = why ? { why } : await reading(name, bytes, seed, column || how ? { column, how } : undefined).catch((e) => ({ why: String((e && e.message) || e) })), r = got.receipt;
    list.push({ name, ...got });
    console.log(`${i + 1} of ${files.length}  ${from}${name}: ${!r ? `not read, ${got.why}` : r.kind === 'filing' ? `${r.gate.last.verdict}, from ${r.lines.length} lines` : r.refused ? `refused, ${r.refused.why}` : `${r.gate.last.verdict}, ${r.forward.alive} of ${r.peaks.length} cycles live`}${' '.repeat(12)}${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  mkdirSync(join(to, 'receipts'), { recursive: true }); for (const f of folder(list)) writeFileSync(join(to, f.name), f.bytes);
  const signed = list.find((x) => x.receipt), bad = list.filter((x) => !x.receipt).length;
  console.log(`${list.length - bad} of ${list.length} read. ${join(to, 'summary.csv')} names every one${signed ? `, and each receipt is signed by ${printOf(signed.receipt)}` : ''}.`);
  process.exit(bad ? 1 : 0);
}
if (args.includes('--read')) await readAll();
const signer = option('--signer'), [paper, data] = args;
const say = (ok, name, more = '') => console.log(`${ok ? '  pass ' : '  FAIL '} ${name}${more ? `: ${more}` : ''}`);
const stop = (why) => { console.log(`\nREJECTED. ${why}`); process.exit(1); };
if (!paper) { console.log('node verify.mjs receipt.json [data file] [--signer <print>]\nnode verify.mjs --read <file or folder> …'); process.exit(2); }

const open = (path) => { try { return new Uint8Array(readFileSync(path)); } catch { return stop(`${path} could not be opened`); } };
const v = strict(text(open(paper)), signer ? { signer } : {}), { receipt } = v;
console.log(`${basename(paper)}: ${receipt && receipt.file ? receipt.file.name : 'no file named'}`);
for (const c of v.checks || []) say(c.ok, c.name, c.ok ? '' : c.why);
if (!v.valid) stop(v.why);
console.log(`  signed by ${v.signer}`);
const good = () => console.log(receipt.kind === 'series' && receipt.refused ? `\nVALID. The instrument refused: ${receipt.refused.word}.` : `\nVALID. The verdict is ${receipt.gate.last.verdict}.`);
if (!data) { good(); console.log('Give it the data file as well and it repeats the whole reading.'); process.exit(0); }

// the reading again, from the data, by the receipt's own rules
const mine = (b) => hex(sha256(b)) === receipt.file.sha256, given = open(data), z = kind(given)?.kind === 'zip' ? await inside(given) : { ok: false };      // the archive it came in will do
const bytes = (z.ok && z.files.find((f) => mine(f.bytes))?.bytes) || given, print = hex(sha256(bytes)), rule = receipt.rules || { least: receipt.refused.need / 2 };
say(print === receipt.file.sha256, 'the data file is the one that was read', print === receipt.file.sha256 ? '' : `its SHA-256 is ${print}`);
if (print !== receipt.file.sha256) stop('This is not the file the receipt was made from.');
// round two's receipt says when it moves as well, and since its sealed run how much of the promised size arrived; round one's has neither
const what = kind(bytes), two = receipt.v === VERSION, paper_ = two ? second : (body) => body;
const again = async () => {
  if (receipt.kind === 'filing') {
    const { broken: _, ...file } = receipt.file, { lineReader } = file, { rows, items, evidence } = lineReader > 1 ? accounts : { ...first, rows: first.html };                  // the line reader it was made with
    const doc = what.kind === 'pdf' ? extract(bytes).pages : what.kind === 'word' ? (await word(bytes)).pages : [{ n: 1, state: 'text', lines: rows(text(bytes)) }];
    if (lineReader > 3) { const { on, found, said } = lines(lineReader, doc); return seal(paper_(ofFiling({ ...file, ...said }, on, found, rule))); }
    return seal(paper_(lineReader === 3 ? ofFiling(receipt.file, sound(doc), taken(doc), rule) : ofFiling(receipt.file, doc, evidence(items(doc)), rule)));
  }
  const table = what.kind === 'excel' ? (await excel(bytes)).text : text(bytes);
  let s = (receipt.file.tableReader === 2 ? laid : plain)(table, receipt.file.name, { column: receipt.series.column, how: receipt.file.moves || receipt.series.moves });
  if (receipt.file.shuffled) s = { ...s, ...scramble(s, 'shuffle', receipt.file.shuffled, rule) };
  const job = (two ? start : begin)(s, rule);
  if (job.refused) return seal(paper_(ofSeries(receipt.file, s, job, null, rule)));
  const P = receipt.pulse ? pulse.open(s, job, rule) : null, { sheets, beats } = trial(job, P, rule);
  process.stdout.write(`${' '.repeat(60)}\r`);
  const body = paper_(ofSeries(receipt.file, s, job, end(job, sheets, rule), rule), P, P && pulse.close(P, beats, rule));
  return seal(receipt.size ? sized(body, job) : body);
};
const made = await again();
say(made.receiptHash === receipt.receiptHash, 'the whole reading, made again from the data, has the same hash', made.receiptHash === receipt.receiptHash ? made.receiptHash.slice(0, 16) : `${made.receiptHash.slice(0, 16)}, not ${receipt.receiptHash.slice(0, 16)}`);
if (made.receiptHash !== receipt.receiptHash) stop('The data does not give this reading.');
good();
