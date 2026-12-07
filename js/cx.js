/* Pure crypto helpers for the explainer. No DOM. Exposes globalThis.CX */
(function (G) {
  'use strict';
  const enc = new TextEncoder();
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  const unhex = h => { h = h.replace(/^0x/, ''); const o = new Uint8Array(h.length / 2); for (let i = 0; i < o.length; i++) o[i] = parseInt(h.substr(i * 2, 2), 16); return o; };
  const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const b2n = b => BigInt('0x' + (hex(b) || '0'));
  const n2b = (n, len = 32) => unhex(n.toString(16).padStart(len * 2, '0'));

  /* ---------- SHA-256 (synchronous, small and readable) ---------- */
  const K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  function sha256(msg) {
    if (typeof msg === 'string') msg = enc.encode(msg);
    const l = msg.length, nb = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(nb);
    m.set(msg); m[l] = 0x80; const bits = l * 8;
    m[nb - 4] = bits >>> 24; m[nb - 3] = bits >>> 16; m[nb - 2] = bits >>> 8; m[nb - 1] = bits; m[nb - 5] = Math.floor(bits / 2 ** 32);
    const H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]), W = new Uint32Array(64);
    const r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < nb; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = (W[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + W[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) | 0; }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = new Uint8Array(32);
    for (let i = 0; i < 8; i++) { out[i * 4] = H[i] >>> 24; out[i * 4 + 1] = H[i] >>> 16; out[i * 4 + 2] = H[i] >>> 8; out[i * 4 + 3] = H[i]; }
    return out;
  }
  const sha256hex = m => hex(sha256(m));

  /* ---------- secp256k1 with BigInt (affine, readable, not constant-time) ---------- */
  const P = 2n ** 256n - 2n ** 32n - 977n;
  const N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
  const GX = 0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n;
  const GY = 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n;
  const md = (a, m = P) => { const r = a % m; return r >= 0n ? r : r + m; };
  function inv(a, m = P) { let [x, y, u, v] = [0n, 1n, m, md(a, m)]; while (v) { const q = u / v; [x, y] = [y, x - q * y]; [u, v] = [v, u - q * v]; } return md(x, m); }
  function add(A, B) {
    if (!A) return B; if (!B) return A;
    if (A[0] === B[0]) { if (md(A[1] + B[1]) === 0n) return null; const l = md(3n * A[0] * A[0] * inv(2n * A[1])); const x = md(l * l - 2n * A[0]); return [x, md(l * (A[0] - x) - A[1])]; }
    const l = md((B[1] - A[1]) * inv(B[0] - A[0])); const x = md(l * l - A[0] - B[0]); return [x, md(l * (A[0] - x) - A[1])];
  }
  function mul(k, Pt = [GX, GY]) { let R = null, Q = Pt; k = md(k, N); while (k > 0n) { if (k & 1n) R = add(R, Q); Q = add(Q, Q); k >>= 1n; } return R; }
  const compress = Q => cat(new Uint8Array([Q[1] & 1n ? 3 : 2]), n2b(Q[0]));
  const uncompressed = Q => cat(n2b(Q[0]), n2b(Q[1]));

  /* ---------- toy curve arithmetic over small primes (Numbers) ---------- */
  const tm = (a, p) => ((a % p) + p) % p;
  const tinv = (a, p) => { a = tm(a, p); for (let x = 1; x < p; x++) if ((a * x) % p === 1) return x; return 0; };
  function tadd(A, B, p) {
    if (!A) return B; if (!B) return A;
    let l;
    if (A[0] === B[0]) { if (tm(A[1] + B[1], p) === 0) return null; l = tm(3 * A[0] * A[0] * tinv(2 * A[1], p), p); }
    else l = tm((B[1] - A[1]) * tinv(B[0] - A[0], p), p);
    const x = tm(l * l - A[0] - B[0], p); return [x, tm(l * (A[0] - x) - A[1], p)];
  }
  function tmul(k, A, p) { let R = null; for (let i = 0; i < k; i++) R = tadd(R, A, p); return R; }
  function tpoints(p, b) { const o = []; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y) % p === (x * x * x + b) % p) o.push([x, y]); return o; }

  /* ---------- BIP-39 seed -> BIP-32 path -> Ethereum address ---------- */
  const keccakHex = b => (G.keccak256 ? G.keccak256(b) : null);
  function eip55(addrHex) { const h = keccakHex(enc.encode(addrHex)); if (!h) return '0x' + addrHex; return '0x' + [...addrHex].map((c, i) => parseInt(h[i], 16) >= 8 ? c.toUpperCase() : c).join(''); }
  function ethAddress(Q) { const h = keccakHex(uncompressed(Q)); return h ? eip55(h.slice(24)) : null; }
  async function hmac512(key, data) {
    const k = await G.crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
    return new Uint8Array(await G.crypto.subtle.sign('HMAC', k, data));
  }
  async function mnemonicToSeed(words, pass = '') {
    const k = await G.crypto.subtle.importKey('raw', enc.encode(words.normalize('NFKD')), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await G.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: enc.encode(('mnemonic' + pass).normalize('NFKD')), iterations: 2048 }, k, 512));
  }
  async function derive(words, path = "m/44'/60'/0'/0/0") {
    const seed = await mnemonicToSeed(words);
    let I = await hmac512(enc.encode('Bitcoin seed'), seed);
    let k = b2n(I.slice(0, 32)), c = I.slice(32);
    const steps = [{ label: 'm', priv: k, cc: c, hard: true }];
    for (const seg of path.split('/').slice(1)) {
      const hard = seg.endsWith("'"); const i = parseInt(seg) + (hard ? 2 ** 31 : 0);
      const ib = new Uint8Array([i >>> 24, (i >>> 16) & 255, (i >>> 8) & 255, i & 255]);
      const data = hard ? cat(new Uint8Array([0]), n2b(k), ib) : cat(compress(mul(k)), ib);
      I = await hmac512(c, data);
      k = md(b2n(I.slice(0, 32)) + k, N); c = I.slice(32);
      steps.push({ label: seg, priv: k, cc: c, hard });
    }
    const Q = mul(k);
    return { seed, steps, pub: Q, address: ethAddress(Q) };
  }

  G.CX = { hex, unhex, cat, b2n, n2b, sha256, sha256hex, P, N, GX, GY, md, inv, add, mul, compress, uncompressed, tm, tinv, tadd, tmul, tpoints, ethAddress, derive, mnemonicToSeed };
})(typeof window !== 'undefined' ? window : globalThis);

