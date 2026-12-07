/* Shor Thing: lattice maths with no DOM, so it also runs under Node. A toy ML-DSA, LLL reduction, the LWE attack, 3D lattice helpers. */
(function (G) {
  const mod = (a, q) => ((a % q) + q) % q;
  const cen = (a, q) => { a = mod(a, q); return a > q / 2 ? a - q : a; };
  function inv(a, q) { let [r0, r1, s0, s1] = [q, mod(a, q), 0, 1]; while (r1) { const k = Math.floor(r0 / r1);[r0, r1, s0, s1] = [r1, r0 - k * r1, s1, s0 - k * s1]; } return r0 === 1 ? mod(s0, q) : 0; }
  const maxAbs = v => Math.max(...v.map(Math.abs));

  /* ---------- toy ML-DSA: plain vectors mod 257 standing in for polynomials mod 8,380,417 ---------- */
  const T = { q: 257, k: 3, gamma1: 20, beta: 1, alpha: 32 };               // alpha = 2·gamma2 divides q − 1, as in the real scheme
  const matVec = (A, v) => A.map(r => mod(r.reduce((t, a, j) => t + a * v[j], 0), T.q));
  /* split r into a high part (a multiple of alpha) and a small remainder, exactly as FIPS 204's Decompose does */
  function decompose(r) { r = mod(r, T.q); let r0 = r % T.alpha; if (r0 > T.alpha / 2) r0 -= T.alpha; return r - r0 === T.q - 1 ? [0, r0 - 1] : [(r - r0) / T.alpha, r0]; }
  /* solve A·x = b mod q, or null if A is singular */
  function solveMod(A, b, q) {
    const n = A.length, M = A.map((r, i) => [...r.map(x => mod(x, q)), mod(b[i], q)]);
    for (let c = 0; c < n; c++) {
      const p = M.findIndex((r, i) => i >= c && r[c]); if (p < 0) return null;
      [M[c], M[p]] = [M[p], M[c]]; const iv = inv(M[c][c], q); M[c] = M[c].map(x => x * iv % q);
      for (let i = 0; i < n; i++) if (i !== c && M[i][c]) { const f = M[i][c]; M[i] = M[i].map((x, j) => mod(x - f * M[c][j], q)); }
    }
    return M.map(r => r[n]);
  }
  /* every part of the key is hashed out of one seed; H maps a string to a 16-bit number */
  function keygen(seed, H) {
    const rho = H('rho|' + seed); let A;
    for (let ctr = 0; ; ctr++) { A = Array.from({ length: T.k }, (_, i) => Array.from({ length: T.k }, (_, j) => H(`A|${rho}|${ctr}|${i}|${j}`) % T.q)); if (solveMod(A, [1, 0, 0], T.q)) break; }
    const small = tag => Array.from({ length: T.k }, (_, i) => H(`${tag}|${seed}|${i}`) % 3 - 1);
    const s1 = small('s1'), s2 = small('s2'), t = matVec(A, s1).map((v, i) => mod(v + s2[i], T.q));
    return { seed, rho, A, s1, s2, t };
  }
  const challenge = (msg, w1, H) => H(`c|${msg}|${w1.join(',')}`);
  const cOf = ch => ch & 1 ? -1 : 1;                                        // the toy reads one ±1 off the hash; ML-DSA-44 reads 39 of them
  function sign(key, msg, H, rnd = Math.random) {
    const attempts = [];
    for (; ;) {
      const y = Array.from({ length: T.k }, () => Math.floor(rnd() * (2 * T.gamma1 + 1)) - T.gamma1);
      const w = matVec(key.A, y), w1 = w.map(x => decompose(x)[0]), ch = challenge(msg, w1, H), c = cOf(ch);
      const z = y.map((v, i) => v + c * key.s1[i]), low = w.map((v, i) => decompose(v - c * key.s2[i])[1]);
      const why = maxAbs(z) > T.gamma1 - T.beta ? 'z' : maxAbs(low) >= T.alpha / 2 - T.beta ? 'low' : '';
      attempts.push({ y, w, w1, ch, c, z, why });
      if (!why) return { attempts, sig: { ch, z } };
    }
  }
  /* uses only the public half of the key: A (from rho) and t */
  function verify(pub, msg, sig, H) {
    const c = cOf(sig.ch), zmax = maxAbs(sig.z), sizeOk = zmax <= T.gamma1 - T.beta;
    const wv = matVec(pub.A, sig.z).map((v, i) => mod(v - c * pub.t[i], T.q)), w1 = wv.map(x => decompose(x)[0]), ch2 = challenge(msg, w1, H);
    return { c, zmax, sizeOk, wv, w1, ch2, hashOk: ch2 === sig.ch, ok: sizeOk && ch2 === sig.ch };
  }
  /* a forger without s₁: pick the commitment first, then solve the linear equations for z. The equations hold; z is not short. */
  function forge(pub, msg, H, rnd = Math.random) {
    const w = matVec(pub.A, Array.from({ length: T.k }, () => Math.floor(rnd() * T.q))), w1 = w.map(x => decompose(x)[0]), ch = challenge(msg, w1, H), c = cOf(ch);
    return { ch, z: solveMod(pub.A, w.map((v, i) => v + c * pub.t[i]), T.q).map(x => cen(x, T.q)) };
  }

  /* ---------- LLL reduction of an integer basis (rows). shortcut: double-precision Gram-Schmidt, fine for the small entries used here ---------- */
  function gso(B) {
    const n = B.length, m = B[0].length, mu = B.map(() => new Float64Array(n)), bn = new Float64Array(n), bs = [];
    for (let i = 0; i < n; i++) {
      const v = Float64Array.from(B[i]);
      for (let j = 0; j < i; j++) { let d = 0; for (let t = 0; t < m; t++) d += B[i][t] * bs[j][t]; mu[i][j] = bn[j] ? d / bn[j] : 0; for (let t = 0; t < m; t++) v[t] -= mu[i][j] * bs[j][t]; }
      bs.push(v); let s = 0; for (let t = 0; t < m; t++) s += v[t] * v[t]; bn[i] = s;
    }
    return { mu, bn };
  }
  /* reduces B in place; onStep(B) is called after every change, for animation. Returns the number of swaps. */
  function lll(B, delta = 0.99, onStep) {
    const n = B.length, m = B[0].length; let swaps = 0;
    for (let pass = 0; pass < 6; pass++) {
      const { mu, bn } = gso(B); let k = 1, dirty = false;
      while (k < n) {
        let moved = false;
        for (let j = k - 1; j >= 0; j--) {
          const q = Math.round(mu[k][j]); if (!q) continue;
          for (let t = 0; t < m; t++) B[k][t] -= q * B[j][t];
          mu[k][j] -= q; for (let i = 0; i < j; i++) mu[k][i] -= q * mu[j][i]; moved = true;
        }
        if (moved && onStep) onStep(B);
        const mk = mu[k][k - 1];
        if (bn[k] >= (delta - mk * mk) * bn[k - 1]) { k++; continue; }
        const bt = bn[k] + mk * mk * bn[k - 1];
        mu[k][k - 1] = mk * bn[k - 1] / bt; bn[k] = bn[k - 1] * bn[k] / bt; bn[k - 1] = bt;
        [B[k], B[k - 1]] = [B[k - 1], B[k]]; swaps++; dirty = true; if (onStep) onStep(B);
        for (let j = 0; j < k - 1; j++) [mu[k][j], mu[k - 1][j]] = [mu[k - 1][j], mu[k][j]];
        for (let i = k + 1; i < n; i++) { const t = mu[i][k]; mu[i][k] = mu[i][k - 1] - mk * t; mu[i][k - 1] = t + mu[k][k - 1] * mu[i][k]; }
        k = Math.max(k - 1, 1);
      }
      if (!dirty) break;                                                    // a clean pass on freshly computed Gram-Schmidt: the basis is reduced
    }
    return swaps;
  }
  /* Make noisy equations b = A·s + e mod q (n unknowns, m equations) and try to recover the noise e by reducing the lattice
     { A·x mod q } with the target b embedded in it. (e, 1) is a short vector of that lattice, though not always the shortest. */
  function lweAttack(n, m, q, noise, rnd = Math.random) {
    const R = k => Math.floor(rnd() * k);
    for (; ;) {
      const s = Array.from({ length: n }, () => R(q)), A = Array.from({ length: m }, () => Array.from({ length: n }, () => R(q)));
      const e = A.map(() => R(2 * noise + 1) - noise), b = A.map((r, i) => mod(r.reduce((t, a, j) => t + a * s[j], 0) + e[i], q));
      const M = A.map(r => r.slice()); let ok = true;                       // column-reduce A so its top n rows are the identity; the lattice is unchanged
      for (let c = 0; c < n && ok; c++) {
        if (!M[c][c]) { const p = M[c].findIndex((v, j) => j > c && v); if (p < 0) { ok = false; break; } for (const r of M) [r[c], r[p]] = [r[p], r[c]]; }
        const iv = inv(M[c][c], q); for (const r of M) r[c] = r[c] * iv % q;
        for (let j = 0; j < n; j++) if (j !== c && M[c][j]) { const f = M[c][j]; for (const r of M) r[j] = mod(r[j] - f * r[c], q); }
      }
      if (!ok) continue;
      const B = [];
      for (let j = 0; j < n; j++) B.push([...M.map(r => r[j]), 0]);
      for (let i = n; i < m; i++) { const v = new Array(m + 1).fill(0); v[i] = q; B.push(v); }
      B.push([...b, 1]);
      const swaps = lll(B);
      /* The attacker's answer is chosen with public information only: of the reduced vectors that look like (noise, ±1), with
         every entry inside the known noise range, take the shortest. Only that one choice is then compared with the truth.
         A right noise vector gives the secret by ordinary elimination, because the top block of A is invertible. */
      const len2 = v => v.reduce((t, x) => t + x * x, 0);
      const pick = B.filter(v => Math.abs(v[m]) === 1 && v.slice(0, m).every(x => Math.abs(x) <= noise)).sort((u, w) => len2(u) - len2(w))[0];
      return { hit: !!pick && pick.slice(0, m).every((x, i) => x * pick[m] === e[i]), swaps, dim: m + 1 };
    }
  }

  /* ---------- a lattice in three dimensions ---------- */
  const G3 = [[5, 1, 0], [-1, 5, 1], [1, -1, 6]];                           // the short "private" basis; rows are vectors
  const len3 = v => Math.hypot(v[0], v[1], v[2]);
  const lin3 = (B, c) => [0, 1, 2].map(t => c[0] * B[0][t] + c[1] * B[1][t] + c[2] * B[2][t]);
  const det3 = B => B[0][0] * (B[1][1] * B[2][2] - B[1][2] * B[2][1]) - B[0][1] * (B[1][0] * B[2][2] - B[1][2] * B[2][0]) + B[0][2] * (B[1][0] * B[2][1] - B[1][1] * B[2][0]);
  /* the coefficients c with c₀b₀ + c₁b₁ + c₂b₂ = t, by Cramer's rule */
  function coords3(B, t) { const d = det3(B); return [0, 1, 2].map(i => det3(B.map((r, j) => j === i ? t : r)) / d); }
  const babai3 = (B, t) => lin3(B, coords3(B, t).map(Math.round));
  function closest3(t) {
    const c0 = coords3(G3, t).map(Math.round); let best = null, bd = Infinity;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) { const p = lin3(G3, [c0[0] + a, c0[1] + b, c0[2] + c]), d = len3(p.map((x, i) => x - t[i])); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  /* the same lattice described by three long vectors: G3 multiplied by a random whole-number matrix of determinant ±1 */
  function scramble3(rnd = Math.random) {
    for (; ;) {
      const U = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      for (let r = 0; r < 7; r++) { const i = r % 3, j = (i + 1 + Math.floor(rnd() * 2)) % 3, a = (1 + Math.floor(rnd() * 2)) * (rnd() < .5 ? -1 : 1); U[i] = U[i].map((x, t) => x + a * U[j][t]); }
      const B = U.map(u => lin3(G3, u)), L = B.map(len3);
      if (Math.min(...L) > 16 && Math.max(...L) < 31) return B;
    }
  }
  function points3(R) { const P = []; for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) for (let c = -8; c <= 8; c++) { const p = lin3(G3, [a, b, c]); if (len3(p) <= R) P.push(p); } return P; }

  /* ---------- a lattice in 2N dimensions with short private vectors, built the way NTRU-style schemes build theirs ----------
     Private: N rows (F_i | G_i) with entries −1, 0, 1. Public: H with F·H = G mod q, and the basis rows (e_i | H_i) and (0 | q·e_j). */
  function planted(N, q, rnd = Math.random) {
    for (; ;) {
      const small = () => Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(rnd() * 3) - 1)), F = small(), G = small(), cols = [];
      for (let j = 0; j < N; j++) { const c = solveMod(F, G.map(r => r[j]), q); if (!c) break; cols.push(c); }
      if (cols.length < N) continue;                                          // F was not invertible mod q; draw again
      const pub = [];
      for (let i = 0; i < N; i++) pub.push([...F.map((_, j) => +(i === j)), ...cols.map(c => c[i])]);
      for (let j = 0; j < N; j++) { const v = new Array(2 * N).fill(0); v[N + j] = q; pub.push(v); }
      const priv = F.map((r, i) => [...r, ...G[i]]), len = v => Math.hypot(...v);
      // now and then the public basis already contains a vector as short as the private ones (a private row can land in it unchanged); that would make the benchmark meaningless, so draw again
      if (Math.min(...pub.map(len)) <= Math.max(...priv.map(len))) continue;
      return { pub, priv };
    }
  }

  const LX = { planted, mod, cen, inv, T, decompose, keygen, sign, verify, forge, matVec, solveMod, lll, gso, lweAttack, G3, len3, lin3, det3, coords3, babai3, closest3, scramble3, points3 };
  if (typeof module !== 'undefined') module.exports = LX; else G.LX = LX;
})(typeof window !== 'undefined' ? window : globalThis);
