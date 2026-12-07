{
const $ = id => document.getElementById(id);
const C = window.CX;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f2 = (x, d = 2) => Number(x).toFixed(d);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const randHex = n => C.hex(crypto.getRandomValues(new Uint8Array(n)));
const h8 = s => C.sha256hex(s).slice(0, 8);
const svgPt = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
const arrowDefs = (id, col) => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:${col}"/></marker></defs>`;

/* ---------- expand all ---------- */
$('expandAll').addEventListener('click', e => {
  const ds = [...document.querySelectorAll('details.deep')]; const open = ds.some(d => !d.open);
  ds.forEach(d => d.open = open); e.target.textContent = open ? 'Fold all Expert parts' : 'Open all Expert parts';
});

/* ---------- real-number curve ---------- */
(function real() {
  const svg = $('realSvg'), X = x => (x + 2.5) / 8.5 * 400, Y = y => 200 - y / 16 * 185, x0 = -Math.cbrt(7);
  const yAt = x => Math.sqrt(Math.max(0, x ** 3 + 7));
  let top = [], bot = [];
  for (let x = x0; x <= 6.2; x += 0.02) { top.push(`${X(x)},${Y(yAt(x))}`); bot.unshift(`${X(x)},${Y(-yAt(x))}`); }
  const curve = `<polyline points="${bot.concat(top).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.5"/>`;
  function draw() {
    const dbl = $('dbl').checked; $('qx').disabled = dbl; $('qneg').disabled = dbl;
    const x1 = +$('px').value, y1 = yAt(x1) * ($('pneg').checked ? -1 : 1);
    const x2 = dbl ? x1 : +$('qx').value, y2 = dbl ? y1 : yAt(x2) * ($('qneg').checked ? -1 : 1);
    let o = `<g style="color:var(--ink)"><line x1="0" y1="${Y(0)}" x2="400" y2="${Y(0)}" stroke="var(--line)"/><line x1="${X(0)}" y1="0" x2="${X(0)}" y2="400" stroke="var(--line)"/>${curve}</g>`;
    o += arrowDefs('ra', 'var(--risk)');
    let msg;
    const same = Math.abs(x1 - x2) < 1e-9;
    if (same && (dbl ? Math.abs(y1) < 1e-9 : Math.abs(y1 + y2) < 1e-9)) {
      o += `<line x1="${X(x1)}" y1="0" x2="${X(x1)}" y2="400" stroke="var(--risk)" stroke-width="2" stroke-dasharray="6 4"/>`;
      msg = 'The line is vertical, so it never meets the curve a third time. The answer is the <b>point at infinity</b>, the "zero" of this addition: P + (−P) = 0.';
    } else {
      const l = same ? 3 * x1 * x1 / (2 * y1) : (y2 - y1) / (x2 - x1);
      const x3 = l * l - x1 - x2, y3r = l * (x1 - x3) - y1; // P+Q = (x3, y3r); third intersection = (x3, -y3r)
      const xa = -2.5, xb = 6;
      o += `<line x1="${X(xa)}" y1="${Y(y1 + l * (xa - x1))}" x2="${X(xb)}" y2="${Y(y1 + l * (xb - x1))}" stroke="var(--acc)" stroke-width="2"/>`;
      const on = Math.abs(x3) < 6.1 && Math.abs(y3r) < 17;
      if (on) {
        o += `<line x1="${X(x3)}" y1="${Y(-y3r)}" x2="${X(x3)}" y2="${Y(y3r)}" stroke="var(--risk)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#ra)"/>`;
        o += `<circle cx="${X(x3)}" cy="${Y(-y3r)}" r="6" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/><text x="${X(x3) + 9}" y="${Y(-y3r) + (y3r > 0 ? 16 : -8)}" font-size="15">${same ? '−2P' : '−(P+Q)'}</text>`;
        o += `<circle cx="${X(x3)}" cy="${Y(y3r)}" r="8" fill="var(--risk)"/><text x="${X(x3) + 11}" y="${Y(y3r) + 5}" font-size="17" font-weight="700">${same ? '2P' : 'P+Q'}</text>`;
      }
      msg = `${same ? 'Tangent slope' : 'Slope'} λ = ${f2(l)}. The line's third hit is ${same ? '−2P' : '−(P+Q)'}; its mirror image is the answer: ${same ? '2P' : 'P + Q'} = (${f2(x3)}, ${f2(y3r)})${on ? '' : ' (off the chart; the line is steep, so the third hit is far away)'}.<br><span class="small mute">Formulas: x₃ = λ² − x₁ − x₂, y₃ = λ(x₁ − x₃) − y₁. In step 2 the same algebra runs mod a prime, where dividing means multiplying by a modular inverse.</span>`;
    }
    o += `<circle cx="${X(x1)}" cy="${Y(y1)}" r="7" fill="var(--acc)"/><text x="${X(x1) - 22}" y="${Y(y1) - 10}" font-size="17" font-weight="700">P</text>`;
    if (!dbl) o += `<circle cx="${X(x2)}" cy="${Y(y2)}" r="7" fill="var(--acc)"/><text x="${X(x2) + 10}" y="${Y(y2) - 10}" font-size="17" font-weight="700">Q</text>`;
    svg.innerHTML = o; $('realOut').innerHTML = msg;
  }
  ['px', 'qx', 'pneg', 'qneg', 'dbl'].forEach(id => $(id).addEventListener('input', draw)); draw();
})();

/* ---------- toy finite field curve, ECDSA ---------- */
const TP = 97, TN = 79, TG = [1, 28];
const MULT = [null]; for (let i = 1; i < TN; i++) MULT.push(C.tadd(MULT[i - 1], TG, TP));
const TPTS = C.tpoints(TP, 7);
const tm = (a) => C.tm(a, TN), ti = a => C.tinv(a, TN);
const tz = msg => Number(C.b2n(C.sha256(msg)) % BigInt(TN));
const ptMul = k => { k = tm(k); return k === 0 ? null : MULT[k]; };
function drawFF() {
  const k = +$('kk').value, s = 380 / TP, X = x => 30 + x * s + s / 2, Y = y => 400 - y * s - s / 2;
  let o = `<rect x="30" y="20" width="380" height="380" fill="none" stroke="var(--line)"/>`;
  [0, 48, 96].forEach(v => o += `<text x="${X(v)}" y="416" font-size="12" text-anchor="middle" fill="var(--mute)">${v}</text><text x="24" y="${Y(v) + 4}" font-size="12" text-anchor="end">${v}</text>`);
  TPTS.forEach(([x, y]) => o += `<circle cx="${X(x)}" cy="${Y(y)}" r="3.2" fill="var(--mute)" opacity=".55"/>`);
  const path = MULT.slice(1, k + 1).map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
  o += `<polyline points="${path}" fill="none" stroke="var(--acc)" stroke-width="1.4" opacity=".45"/>`;
  MULT.slice(1, k).forEach(([x, y]) => o += `<circle cx="${X(x)}" cy="${Y(y)}" r="3.6" fill="var(--acc)" opacity=".7"/>`);
  o += `<circle cx="${X(TG[0])}" cy="${Y(TG[1])}" r="7" fill="var(--bg)" stroke="var(--acc)" stroke-width="3"/><text x="${X(TG[0]) + 10}" y="${Y(TG[1]) + 5}" font-size="16" font-weight="700">G</text>`;
  const P = MULT[k];
  o += `<circle cx="${X(P[0])}" cy="${Y(P[1])}" r="9" fill="var(--risk)"/><text x="${X(P[0]) + (P[0] > 70 ? -14 : 14)}" y="${Y(P[1]) - 10}" font-size="16" font-weight="700" text-anchor="${P[0] > 70 ? 'end' : 'start'}">${k}·G</text>`;
  if (window.ecTarget) { const [tx, ty] = window.ecTarget; o += `<circle cx="${X(tx)}" cy="${Y(ty)}" r="15" fill="none" stroke="var(--warn)" stroke-width="3" stroke-dasharray="5 4"><animate attributeName="r" values="13;17;13" dur="1.6s" repeatCount="indefinite"/></circle>`; }
  $('ffSvg').innerHTML = o;
  $('ffOut').innerHTML = `Private key <b>k = ${k}</b> (secret)<br>Public key <b>k·G = (${P[0]}, ${P[1]})</b> (published)<br><span class="small mute">Faded dots trace G, 2G, 3G, …: each step is one point addition. Real wallets use double-and-add, so a 256-bit key takes about 256 doublings, not 2²⁵⁶ additions.</span>`;
  drawECDSA();
  if (window.ecqDraw) window.ecqDraw();
}
let playT = null;
$('kk').addEventListener('input', () => { clearInterval(playT); playT = null; $('crackOut').textContent = ''; drawFF(); });
$('play').addEventListener('click', () => {
  if (playT) { clearInterval(playT); playT = null; return; }
  const target = +$('kk').value; if (reduced) return drawFF();
  let i = 1; $('kk').value = 1; drawFF();
  playT = setInterval(() => { i++; $('kk').value = i; drawFF(); if (i >= target) { clearInterval(playT); playT = null; } }, Math.max(25, 1600 / target));
});
$('crack').addEventListener('click', () => {
  const P = MULT[+$('kk').value]; let tries = 0, found = 0;
  for (let i = 1; i < TN; i++) { tries++; if (MULT[i][0] === P[0] && MULT[i][1] === P[1]) { found = i; break; } }
  $('crackOut').innerHTML = `Found k = <b>${found}</b> after ${tries} tries, in microseconds.<br>At full scale the best classical attack needs about 2¹²⁸ ≈ 3.4 × 10³⁸ steps. A billion machines each doing a trillion steps per second would need about 11 billion years, roughly the age of the universe. Shor's algorithm doesn't search; it finds k directly.`;
});

function drawECDSA() {
  const d = +$('kk').value, Q = MULT[d], msg = $('msg').value, vmsg = $('vmsg').value;
  let n = Math.max(1, Math.min(78, Math.round(+$('nonce').value) || 1));
  const z = tz(msg), R = ptMul(n), r = R[0] % TN, s = tm(ti(n) * (z + r * d));
  const v = (R[1] & 1) + (R[0] >= TN ? 2 : 0);   // recovery value: is R's y odd, plus 2 if reducing x mod 79 lost anything
  window.ECSIG = r && s ? { r, s, z, v, R, Q } : null; if (window.onECSIG) window.onECSIG();
  let o = `<b>Signing</b> (uses secrets d = ${d} and nonce ${n})<br>hash(message) mod 79 → z = ${z}<br>R = nonce·G = (${R[0]}, ${R[1]}), r = R.x mod 79 = <b>${r}</b><br>s = nonce⁻¹ · (z + r·d) mod 79 = <b>${s}</b><br>Signature = (r, s) = <b>(${r}, ${s})</b>, with recovery value v = <b>${v}</b> (<a href="#recid">step 4</a>)`;
  if (r === 0 || s === 0) { $('ecdsaOut').innerHTML = o + '<br><span class="warn">r or s came out 0; real ECDSA retries with a new nonce. Pick another.</span>'; return; }
  const z2 = tz(vmsg), w = ti(s), u1 = tm(z2 * w), u2 = tm(r * w);
  const X = C.tadd(ptMul(u1), u2 === 0 ? null : C.tmul(u2, Q, TP), TP);
  const ok = X && X[0] % TN === r;
  o += `<br><br><b>Verifying</b> (uses only public key (${Q[0]}, ${Q[1]}))<br>z′ = ${z2}, w = s⁻¹ = ${w}, u₁ = z′w = ${u1}, u₂ = rw = ${u2}<br>u₁·G + u₂·PublicKey = ${X ? `(${X[0]}, ${X[1]})` : 'point at infinity'} → x mod 79 = ${X ? X[0] % TN : '—'}<br>`;
  o += ok ? `<span class="chip s">Valid: matches r = ${r}</span>` : `<span class="chip r">Invalid: doesn't match r = ${r}</span>`;
  if (ok && vmsg !== msg) o += `<br><span class="small warn">The edited message still verified. ${z2 === z ? 'It hashes to the same value, which happens about 1 time in 79 here' : 'It hashes to a different value, but on a curve this small a different point can give the same r'}. At full size both accidents are negligibly unlikely.</span>`;
  $('ecdsaOut').innerHTML = o;
}
['msg', 'vmsg', 'nonce'].forEach(id => $(id).addEventListener('input', drawECDSA));
$('msg').addEventListener('input', () => { $('vmsg').value = $('msg').value; drawECDSA(); });
$('rndNonce').addEventListener('click', () => { $('nonce').value = 1 + Math.floor(Math.random() * 78); drawECDSA(); });
$('reuse').addEventListener('click', () => {
  const d = +$('kk').value; let n = +$('nonce').value || 17, out = '';
  for (let tries = 0; tries < 78; tries++, n = n % 78 + 1) {
    const m1 = 'pay alice 1', m2 = 'pay bob 2', z1 = tz(m1), z2 = tz(m2), r = ptMul(n)[0] % TN;
    const s1 = tm(ti(n) * (z1 + r * d)), s2 = tm(ti(n) * (z2 + r * d));
    if (!r || !s1 || !s2 || s1 === s2) continue;
    const kRec = tm((z1 - z2) * ti(s1 - s2)), dRec = tm((s1 * kRec - z1) * ti(r));
    out = `Signed "${m1}" → (r=${r}, s=${s1}) and "${m2}" → (r=${r}, s=${s2}). Same r gives the reuse away.<br>nonce = (z₁ − z₂) / (s₁ − s₂) mod 79 = <b>${kRec}</b><br>private key = (s₁·nonce − z₁) / r mod 79 = <b>${dRec}</b> ${dRec === d ? '<span class="chip r">key recovered</span>' : ''}`;
    break;
  }
  $('reuseOut').innerHTML = out || 'Try a different nonce.';
});
$('genKey').addEventListener('click', () => {
  let k = 0n; while (k === 0n || k >= C.N) k = C.b2n(crypto.getRandomValues(new Uint8Array(32)));
  const t0 = performance.now(), Q = C.mul(k), ms = performance.now() - t0, addr = C.ethAddress(Q);
  $('realKey').innerHTML = `<table class="stack"><tbody>
    <tr><td>Private key (32 bytes)</td><td class="mono risk">${k.toString(16).padStart(64, '0')}</td></tr>
    <tr><td>Public key, compressed (33 bytes)</td><td class="mono">${C.hex(C.compress(Q))}</td></tr>
    <tr><td>Ethereum address (last 20 bytes of Keccak-256 of the 64-byte public key)</td><td class="mono">${addr || '(Keccak library unavailable)'}</td></tr>
    </tbody></table><p class="small mute">k·G took ${f2(ms, 1)} ms here with plain, unoptimized code. Going backward is the 2¹²⁸ problem.</p>`;
});
drawFF();
window.drawFF = drawFF;

/* ---------- lattice basics ---------- */
const GB = [[5, 1], [-1, 6]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], nrm = a => Math.hypot(a[0], a[1]);
const lin = (B, c) => [c[0] * B[0][0] + c[1] * B[1][0], c[0] * B[0][1] + c[1] * B[1][1]];
function coords(B, t) { const det = B[0][0] * B[1][1] - B[1][0] * B[0][1]; return [(t[0] * B[1][1] - B[1][0] * t[1]) / det, (B[0][0] * t[1] - t[0] * B[0][1]) / det]; }
const babai = (B, t) => lin(B, coords(B, t).map(Math.round));
function scrambleBasis() {
  for (; ;) {
    let U = [[1, 0], [0, 1]];
    for (let r = 0; r < 4; r++) { const a = (1 + Math.floor(Math.random() * 3)) * (Math.random() < .5 ? -1 : 1), i = r % 2; U[i] = [U[i][0] + a * U[1 - i][0], U[i][1] + a * U[1 - i][1]]; }
    const B = [lin(GB, U[0]), lin(GB, U[1])], m = Math.min(nrm(B[0]), nrm(B[1])), M = Math.max(nrm(B[0]), nrm(B[1]));
    if (m > 22 && M < 70) return B;
  }
}
let BB = scrambleBasis();
const LPTS = []; for (let i = -16; i <= 16; i++) for (let j = -16; j <= 16; j++) { const p = lin(GB, [i, j]); if (Math.abs(p[0]) < 40 && Math.abs(p[1]) < 40) LPTS.push(p); }
const closest = t => LPTS.reduce((b, p) => nrm([p[0] - t[0], p[1] - t[1]]) < nrm([b[0] - t[0], b[1] - t[1]]) ? p : b);
let tgt = [7.3, 11.6];
function latBase(show, B2, p = '') {
  let o = arrowDefs(p + 'lg', 'var(--safe)') + arrowDefs(p + 'lb', 'var(--risk)');
  LPTS.forEach(([x, y]) => { if (Math.abs(x) < 32 && Math.abs(y) < 32) o += `<circle cx="${x}" cy="${-y}" r=".55" fill="var(--ink)" opacity=".7"/>`; });
  const par = (B, col) => `<polygon points="0,0 ${B[0][0]},${-B[0][1]} ${B[0][0] + B[1][0]},${-(B[0][1] + B[1][1])} ${B[1][0]},${-B[1][1]}" fill="${col}" fill-opacity=".1" stroke="none"/>`;
  if (show !== 'good') { o += par(B2, 'var(--risk)'); B2.forEach(b => o += `<line x1="0" y1="0" x2="${b[0]}" y2="${-b[1]}" stroke="var(--risk)" stroke-width=".55" marker-end="url(#${p}lb)"/>`); }
  if (show !== 'bad') { o += par(GB, 'var(--safe)'); GB.forEach(b => o += `<line x1="0" y1="0" x2="${b[0]}" y2="${-b[1]}" stroke="var(--safe)" stroke-width=".7" marker-end="url(#${p}lg)"/>`); }
  return o;
}
const cross = ([x, y], col = 'var(--ink)') => `<path d="M${x - 1.3},${-y - 1.3}L${x + 1.3},${-y + 1.3}M${x - 1.3},${-y + 1.3}L${x + 1.3},${-y - 1.3}" stroke="${col}" stroke-width=".6"/>`;
function drawLat() {
  const show = $('basisShow').value; let o = latBase(show, BB);
  const vg = babai(GB, tgt), vb = babai(BB, tgt), vt = closest(tgt), dg = nrm([vg[0] - tgt[0], vg[1] - tgt[1]]), db = nrm([vb[0] - tgt[0], vb[1] - tgt[1]]), dt = nrm([vt[0] - tgt[0], vt[1] - tgt[1]]);
  if (show !== 'good') o += `<line x1="${tgt[0]}" y1="${-tgt[1]}" x2="${vb[0]}" y2="${-vb[1]}" stroke="var(--risk)" stroke-width=".4" stroke-dasharray="1 .7"/><circle cx="${vb[0]}" cy="${-vb[1]}" r="1.6" fill="none" stroke="var(--risk)" stroke-width=".6"/>`;
  if (show !== 'bad') o += `<line x1="${tgt[0]}" y1="${-tgt[1]}" x2="${vg[0]}" y2="${-vg[1]}" stroke="var(--safe)" stroke-width=".5"/><circle cx="${vg[0]}" cy="${-vg[1]}" r="1.3" fill="none" stroke="var(--safe)" stroke-width=".7"/>`;
  o += cross(tgt);
  $('latSvg').innerHTML = o;
  $('latOut').innerHTML = `Target ✕ at (${f2(tgt[0], 1)}, ${f2(tgt[1], 1)}). Truly nearest point is ${f2(dt)} away.<br>
    <span class="safe"><b>Good basis</b></span> b₁ = (${GB[0]}), b₂ = (${GB[1]}): found a point ${f2(dg)} away ${Math.abs(dg - dt) < 1e-6 ? '<span class="chip s">nearest</span>' : '<span class="chip w">close</span>'}<br>
    <span class="risk"><b>Bad basis</b></span> b₁ = (${BB[0]}), b₂ = (${BB[1]}): found a point ${f2(db)} away ${Math.abs(db - dt) < 1e-6 ? '<span class="chip s">lucky</span>' : '<span class="chip r">' + f2(db / Math.max(dt, .01), 1) + '× farther</span>'}
    <br><span class="small mute">Both bases make the same grid: the shaded parallelograms have identical area (31). That area is the lattice's determinant.</span>`;
}
$('latSvg').addEventListener('click', e => { const p = svgPt($('latSvg'), e); tgt = [p.x, -p.y]; drawLat(); });
$('basisShow').addEventListener('input', drawLat);
$('scramble').addEventListener('click', () => { BB = scrambleBasis(); drawLat(); });
drawLat();
window.LAT = { GB, LPTS, lin, nrm, dot, coords, babai, closest, cross, latBase, arrowDefs, svgPt, get BB() { return BB; } };

/* ---------- toy LWE ---------- */
const LQ = 97; let LWE;
const cm = a => { a = C.tm(a, LQ); return a > LQ / 2 ? a - LQ : a; };
function lweNew() {
  const s = Array.from({ length: 4 }, () => Math.floor(Math.random() * LQ));
  const A = Array.from({ length: 6 }, () => Array.from({ length: 4 }, () => Math.floor(Math.random() * LQ)));
  const e = A.map(() => Math.floor(Math.random() * 5) - 2);
  LWE = { s, A, e }; $('lweOut').textContent = ''; lweDraw();
}
function lweB() { const nz = $('lweNoise').checked; return LWE.A.map((row, i) => C.tm(row.reduce((t, a, j) => t + a * LWE.s[j], 0) + (nz ? LWE.e[i] : 0), LQ)); }
function lweDraw() {
  const b = lweB();
  $('lweTable').innerHTML = LWE.A.map((r, i) => `${r.map((a, j) => `${String(a).padStart(2, ' ')}·s${j + 1}`).join(' + ')} ≡ ${b[i]}`.replace(/ /g, '&nbsp;')).join('<br>') + `<br><span class="mute">secret s = (${LWE.s.join(', ')}), noise e = (${$('lweNoise').checked ? LWE.e.join(', ') : '0, 0, 0, 0, 0, 0'})</span>`;
}
$('lweSolve').addEventListener('click', () => {
  const b = lweB(), M = LWE.A.slice(0, 4).map((r, i) => [...r, b[i]]);
  for (let c = 0; c < 4; c++) {
    const p = M.findIndex((r, i) => i >= c && r[c] % LQ); if (p < 0) { $('lweOut').textContent = 'Singular system; make a new problem.'; return; }
    [M[c], M[p]] = [M[p], M[c]]; const iv = C.tinv(M[c][c], LQ); M[c] = M[c].map(v => C.tm(v * iv, LQ));
    for (let r = 0; r < 4; r++) if (r !== c) { const f = M[r][c]; M[r] = M[r].map((v, j) => C.tm(v - f * M[c][j], LQ)); }
  }
  const sh = M.map(r => r[4]), res = [4, 5].map(i => cm(b[i] - LWE.A[i].reduce((t, a, j) => t + a * sh[j], 0)));
  const ok = sh.every((v, i) => v === LWE.s[i]);
  $('lweOut').innerHTML = `Elimination on the first 4 equations gives s = (${sh.join(', ')}) ${ok ? '<span class="chip r">secret recovered</span>' : '<span class="chip s">wrong</span>'}<br>Leftover error on equations 5 and 6: ${res.join(', ')} ${ok ? '(all zero: consistent)' : '(should be within ±2 if s were right; it isn\'t)'}`;
});
$('lweNoise').addEventListener('input', () => { $('lweOut').textContent = ''; lweDraw(); });
$('lweNew').addEventListener('click', lweNew);
lweNew();

/* ---------- toy Falcon ---------- */
const GS = (() => { const b1 = GB[0], mu = dot(GB[1], b1) / dot(b1, b1), b2 = [GB[1][0] - mu * b1[0], GB[1][1] - mu * b1[1]]; return [b1, b2]; })();
const SIG = 1.3 * Math.max(nrm(GS[0]), nrm(GS[1])), BETA = 1.6 * Math.SQRT2 * SIG;
function dgauss(c, s) { for (; ;) { const z = Math.round(c + (Math.random() * 2 - 1) * 6 * s); if (Math.random() < Math.exp(-((z - c) ** 2) / (2 * s * s))) return z; } }
function klein(t) { t = [...t]; const v = [0, 0]; for (const i of [1, 0]) { const bs = GS[i], ci = dot(t, bs) / dot(bs, bs), z = dgauss(ci, SIG / nrm(bs)); t[0] -= z * GB[i][0]; t[1] -= z * GB[i][1]; v[0] += z * GB[i][0]; v[1] += z * GB[i][1]; } return v; }
function h2p(m) { const h = C.sha256('toy-falcon|' + m); return [((h[0] << 8 | h[1]) % 45) - 22, ((h[2] << 8 | h[3]) % 45) - 22]; }
function falcon(mode) {
  const m = $('fmsg').value, c = h2p(m); let v, s, tries = 0;
  if (mode === 'sign') { do { v = klein(c); s = [c[0] - v[0], c[1] - v[1]]; tries++; } while (nrm(s) > BETA && tries < 50); }
  else { v = babai(BB, c); s = [c[0] - v[0], c[1] - v[1]]; }
  const vv = [c[0] - s[0], c[1] - s[1]], k = coords(BB, vv), onL = k.every(x => Math.abs(x - Math.round(x)) < 1e-6), short = nrm(s) <= BETA;
  let o = latBase(mode === 'sign' ? 'good' : 'bad', BB, 'f');
  o += `<circle cx="0" cy="0" r="${BETA}" fill="none" stroke="var(--mute)" stroke-width=".3" stroke-dasharray="1 1" transform="translate(${c[0]},${-c[1]})"/>`;
  o += arrowDefs('fs', mode === 'sign' ? 'var(--safe)' : 'var(--risk)');
  o += `<line x1="${v[0]}" y1="${-v[1]}" x2="${c[0]}" y2="${-c[1]}" stroke="${mode === 'sign' ? 'var(--safe)' : 'var(--risk)'}" stroke-width=".8" marker-end="url(#fs)"/><circle cx="${v[0]}" cy="${-v[1]}" r="1.3" fill="${mode === 'sign' ? 'var(--safe)' : 'var(--risk)'}"/>${cross(c)}`;
  o += `<text x="${c[0] + 1.8}" y="${-c[1] - 1.6}" font-size="3">c = H(m)</text><text x="${v[0] + 1.8}" y="${-v[1] + 3.4}" font-size="3">v</text>`;
  $('falSvg').innerHTML = o;
  $('falOut').innerHTML = `Message hashes to target <b>c = (${c})</b>.<br>${mode === 'sign' ? `Signer used the secret basis to sample lattice point v = (${v})${tries > 1 ? ` (took ${tries} tries; Falcon also restarts when s is too long)` : ''}.` : `Forger rounded with the public basis and got v = (${v}).`}<br>Signature <b>s = c − v = (${s})</b>, length ${f2(nrm(s))}.<br><br><b>Verifier</b>, with the public basis only:<br>c − s on the lattice? ${onL ? '<span class="chip s">yes</span>' : '<span class="chip r">no</span>'} &nbsp; length ≤ ${f2(BETA, 1)} (dashed circle)? ${short ? '<span class="chip s">yes</span>' : '<span class="chip r">no</span>'}<br>${onL && short ? (mode === 'sign' ? '<span class="chip s">Signature accepted</span>' : '<span class="chip w">Accepted: lucky forgery. In 2-D a bad basis is sometimes good enough; in 1,024-D the odds are negligible.</span>') : '<span class="chip r">Signature rejected</span>'}`;
}
$('fsign').addEventListener('click', () => falcon('sign')); $('fforge').addEventListener('click', () => falcon('forge'));
$('fmsg').addEventListener('input', () => falcon('sign')); falcon('sign');



/* ---------- Lamport ---------- */
let LK;
function lampNew() { LK = [0, 1].map(() => Array.from({ length: 8 }, () => randHex(3))); LK.rev = [null, null]; LK.msg = [null, null]; lampDraw(); }
const bits = m => { const b = C.sha256(m)[0]; return Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1); };
function lampDraw() {
  let o = '<div class="h"></div>' + Array.from({ length: 8 }, (_, i) => `<div class="h">bit ${i + 1}</div>`).join('');
  const r1 = LK.rev[0], r2 = LK.rev[1]; let both = 0;
  for (let b = 0; b < 2; b++) {
    o += `<div class="h">${b}</div>`;
    for (let i = 0; i < 8; i++) {
      const in1 = r1 && r1[i] === b, in2 = r2 && r2[i] === b, colBoth = r1 && r2 && r1[i] !== r2[i];
      o += `<div class="${colBoth ? 'both' : in1 ? 'm1' : in2 ? 'm2' : ''}" title="${in1 || in2 ? 'revealed secret' : 'public hash; its secret is still private'}">${in1 || in2 ? LK[b][i] : h8(LK[b][i]).slice(0, 6)}</div>`;
    }
  }
  if (r1 && r2) for (let i = 0; i < 8; i++) if (r1[i] !== r2[i]) both++;
  $('lampGrid').innerHTML = o;
  let t = '';
  if (r1) t += `Message 1 hash bits: <b class="mono">${r1.join('')}</b> → revealed 8 secrets. Verifier hashes each and matches the public row. <span class="chip s">valid</span>`;
  if (r2) t += `<br>Message 2 hash bits: <b class="mono">${r2.join('')}</b>. Now ${both} column${both === 1 ? ' has' : 's have'} both secrets public, so an attacker can sign any message whose hash bits match in the other columns: <b>${Math.max(0, 2 ** both - 2)}</b> new forgeable 8-bit hashes.<br><span class="small mute">At real scale: 256 bits × 2 secrets × 32 bytes = 16 KB public key and 8 KB signature, usable exactly once.</span>`;
  $('lampOut').innerHTML = t || 'Sign message 1 to reveal one secret per bit.';
}
const lampSign = i => { LK.msg[i] = $('lm' + (i + 1)).value; LK.rev[i] = bits(LK.msg[i]); };
$('ls1').addEventListener('click', () => { lampSign(0); lampDraw(); });
$('ls2').addEventListener('click', () => { if (!LK.rev[0]) lampSign(0); lampSign(1); lampDraw(); });
$('lreset').addEventListener('click', lampNew);
lampNew();
window.LKget = () => LK; window.lampBits = bits;

/* ---------- Winternitz ---------- */
const WC = [randHex(4), randHex(4)].map(x0 => { const c = [x0]; for (let i = 1; i < 16; i++) c.push(h8(c[i - 1])); return c; });
function wDraw() {
  const d = +$('wd').value, atk = $('watk').checked && d < 15; $('wdv').textContent = d;
  const row = (c, pos, bad) => c.map((_, i) => `<div class="${i === pos ? 'rv' : i > pos ? 'vf' : ''} ${bad === i ? 'bad' : ''} ${i === 15 ? 'end' : ''}" title="${c[i]}">${i}</div>`).join('');
  $('wc1').innerHTML = row(WC[0], atk ? d + 1 : d); $('wc2').innerHTML = row(WC[1], 15 - d, atk ? 14 - d : -1);
  $('wOut').innerHTML = atk
    ? `The attacker hashes the revealed message value once more, so the message chain now claims digit ${d + 1}. Fine so far. But the checksum must drop to ${14 - d}, which sits <i>before</i> the revealed value ${15 - d} in its chain. Getting it means inverting SHA-256. <span class="chip s">forgery blocked</span>`
    : `Signature reveals message value <span class="mono">${WC[0][d]}</span> (position ${d}) and checksum value <span class="mono">${WC[1][15 - d]}</span> (position ${15 - d}). Verifier hashes ${15 - d} and ${d} more times and compares with the public chain ends (bold rings). Total: always 15 hashes. <span class="small mute">Real WOTS+ with w = 16 signs a 256-bit hash with 64 message chains plus 3 checksum chains: about 2 KB, versus 8 KB for Lamport.</span>`;
}
['wd', 'watk'].forEach(id => $(id).addEventListener('input', wDraw)); wDraw();

/* ---------- Merkle tree ---------- */
let MK;
function mkNew() {
  const leaves = Array.from({ length: 8 }, () => h8('ots-pk|' + randHex(8)));
  const L = [leaves]; while (L[L.length - 1].length > 1) { const p = L[L.length - 1], n = []; for (let i = 0; i < p.length; i += 2) n.push(h8(p[i] + p[i + 1])); L.push(n); }
  MK = { L, used: new Set(), sel: -1, warn: false }; mkDraw();
}
function mkDraw() {
  const { L, sel } = MK, pos = (lv, i) => [40 + (i + .5) * (560 / L[lv].length) * 1, 220 - lv * 62];
  const onPath = new Set(), sib = new Set();
  if (sel >= 0) { let i = sel; for (let lv = 0; lv < L.length; lv++) { onPath.add(lv + ':' + i); if (lv < L.length - 1) sib.add(lv + ':' + (i ^ 1)); i >>= 1; } }
  let o = '';
  for (let lv = 1; lv < L.length; lv++) L[lv].forEach((_, i) => { const [x, y] = pos(lv, i); [2 * i, 2 * i + 1].forEach(c => { const [cx, cy] = pos(lv - 1, c); const hot = onPath.has(lv + ':' + i) && onPath.has((lv - 1) + ':' + c); o += `<line x1="${x}" y1="${y + 14}" x2="${cx}" y2="${cy - 14}" stroke="${hot ? 'var(--acc)' : 'var(--line)'}" stroke-width="${hot ? 3 : 1.5}"/>`; }); });
  L.forEach((row, lv) => row.forEach((h, i) => {
    const [x, y] = pos(lv, i), k = lv + ':' + i, isS = sib.has(k), isP = onPath.has(k), used = lv === 0 && MK.used.has(i);
    o += `<g ${lv === 0 ? `data-leaf="${i}" style="cursor:pointer"` : ''}><rect x="${x - 34}" y="${y - 14}" width="68" height="28" rx="6" fill="${isS ? 'var(--warn)' : isP ? 'var(--green)' : 'var(--bg)'}" stroke="${used ? 'var(--risk)' : 'var(--line)'}" stroke-width="${used ? 2.5 : 1.5}"/><text x="${x}" y="${y + 4.5}" font-size="12.5" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" style="fill:${isS || isP ? '#fff' : 'var(--ink)'}">${h.slice(0, 6)}</text></g>`;
  }));
  o += `<text x="320" y="252" text-anchor="middle" font-size="13" fill="var(--mute)">8 one-time public keys (leaves) → one public key (the root). Toy hashes are shortened; real ones are 16 to 32 bytes</text>`;
  $('mkSvg').innerHTML = o;
  let t = sel < 0 ? 'No signature yet.' : `Signed with leaf ${sel}. The signature carries the one-time signature, the index ${sel}, and <b>3 sibling hashes</b> (amber). The verifier hashes up the green path and checks it reaches the root <span class="mono">${L[L.length - 1][0].slice(0, 6)}</span>. <span class="chip s">valid</span>`;
  if (MK.warn) t += `<br><span class="chip r">Leaf reused</span> That one-time key has now signed twice, which can leak enough secrets to forge (see Lamport above). A stateful signer must never let this happen, even after restoring a backup.`;
  t += `<br><span class="small mute">Used ${MK.used.size} of 8 leaves. Real XMSS trees have 2¹⁰ to 2²⁰ leaves; the auth path grows by one hash per level.</span>`;
  $('mkOut').innerHTML = t;
}
function mkSign(i) { MK.warn = MK.used.has(i); MK.used.add(i); MK.sel = i; mkDraw(); }
$('mkSvg').addEventListener('click', e => { const g = e.target.closest('[data-leaf]'); if (g) mkSign(+g.dataset.leaf); });
$('mkNext').addEventListener('click', () => { const i = [...Array(8).keys()].find(i => !MK.used.has(i)); if (i === undefined) { MK.warn = false; $('mkOut').innerHTML = '<span class="chip r">Out of keys</span> All 8 leaves are spent. This key pair can never sign again; you need a new one.'; return; } mkSign(i); });
$('mkReset').addEventListener('click', mkNew);
mkNew();

/* ---------- SPHINCS+ hypertree ---------- */
let SPX = { n: 0, seen: new Map(), idx: -1 };
function spxDraw() {
  const idx = SPX.idx, sel = idx < 0 ? [] : [Math.floor(idx / 16), Math.floor(idx / 4), idx];
  const tri = (cx, top, w, h, hot) => `<polygon points="${cx},${top} ${cx - w / 2},${top + h} ${cx + w / 2},${top + h}" fill="${hot ? 'var(--green)' : 'var(--panel)'}" stroke="${hot ? 'var(--green)' : 'var(--mute)'}" stroke-width="1.2" opacity="${hot ? 1 : .7}"/>`;
  let o = '';
  const layers = [{ n: 1, y: 12, w: 120, h: 46 }, { n: 4, y: 92, w: 92, h: 40 }, { n: 16, y: 170, w: 32, h: 34 }];
  const cxOf = (n, i) => 20 + (i + .5) * (600 / n);
  layers.forEach((L, li) => { for (let i = 0; i < L.n; i++) o += tri(cxOf(L.n, i), L.y, L.w, L.h, sel.length && (li === 0 || Math.floor(idx / [64, 16, 4][li]) === i)); });
  if (idx >= 0) {
    const pts = [[cxOf(1, 0), 58, cxOf(4, sel[0]), 92], [cxOf(4, sel[0]), 132, cxOf(16, sel[1]), 170], [cxOf(16, sel[1]), 204, cxOf(64, idx), 236]];
    pts.forEach(([x1, y1, x2, y2]) => o += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--risk)" stroke-width="2.5"/>`);
  }
  for (let i = 0; i < 64; i++) { const x = cxOf(64, i); o += `<rect x="${x - 3.6}" y="236" width="7.2" height="16" rx="1.5" fill="${i === idx ? 'var(--risk)' : SPX.seen.has(i) ? 'var(--warn)' : 'var(--line)'}"/>`; }
  o += `<text x="20" y="282" font-size="13" fill="var(--mute)">Top root = public key · each layer signs the roots below · bottom: 64 FORS keys</text>`;
  $('spxSvg').innerHTML = o;
}
$('spxGo').addEventListener('click', () => {
  const R = randHex(8), h = C.sha256(R + '|' + $('spxMsg').value), idx = h[0] % 64;
  SPX.idx = idx; SPX.n++; SPX.seen.set(idx, (SPX.seen.get(idx) || 0) + 1); spxDraw();
  const reuse = SPX.seen.get(idx);
  $('spxOut').innerHTML = `Randomness R = <span class="mono">${R}</span><br>H(R ‖ message) picks bottom position <b>${idx}</b>: top-tree leaf ${Math.floor(idx / 16)}, middle tree ${Math.floor(idx / 16)} leaf ${Math.floor(idx / 4) % 4}, bottom tree ${Math.floor(idx / 4)} leaf ${idx % 4}.<br>The signature holds: R, a FORS signature of the message, and for each of the 3 layers a Winternitz signature plus an authentication path. ${reuse > 1 ? `<br><span class="chip w">Position ${idx} used ${reuse}×</span> In the toy that happens quickly. FORS is designed to survive a few reuses, and real parameter sets have 2⁶³+ positions so it stays rare.` : ''}<br><span class="small mute">${SPX.n} signature${SPX.n > 1 ? 's' : ''}, ${SPX.seen.size} distinct positions. The signer stored nothing between signatures.</span>`;
});
spxDraw();

/* ---------- size comparison & throughput ---------- */
const SZ = [
  { n: 'ECDSA secp256k1', d: 'Ethereum, Base, Bitcoin', pk: 33, sig: 65, q: 0 },
  { n: 'BLS12-381', d: 'Ethereum validators', pk: 48, sig: 96, q: 0 },
  { n: 'Falcon-512', d: 'FN-DSA, category 1', pk: 897, sig: 666, q: 1 },
  { n: 'Falcon-1024', d: 'FN-DSA, category 5', pk: 1793, sig: 1280, q: 1 },
  { n: 'ML-DSA-44', d: 'category 2', pk: 1312, sig: 2420, q: 1 },
  { n: 'ML-DSA-65', d: 'category 3', pk: 1952, sig: 3309, q: 1 },
  { n: 'ML-DSA-87', d: 'category 5', pk: 2592, sig: 4627, q: 1 },
  { n: 'SLH-DSA-128s', d: 'small, slow to sign', pk: 32, sig: 7856, q: 1 },
  { n: 'SLH-DSA-128f', d: 'fast to sign', pk: 32, sig: 17088, q: 1 },
];
window.SZ = SZ;
const nf = n => n.toLocaleString('en-US');
function bars() {
  const lg = $('logScale').checked, mx = 17088, w = v => lg ? Math.log10(v) / Math.log10(mx) * 82 : v / mx * 82;
  $('sizeBars').innerHTML = SZ.map(s => `<div class="br"><div class="nm">${s.n}<small>${s.d}</small></div><div class="bt"><div style="width:${w(s.pk)}%;background:var(--ink);opacity:.35"><span style="opacity:1">${nf(s.pk)} B</span></div><div style="width:${w(s.sig)}%;background:${s.q ? 'var(--acc)' : 'var(--coral)'}"><span>${nf(s.sig)} B</span></div></div></div>`).join('');
}
$('logScale').addEventListener('input', bars); bars();
function tpsCalc() {
  const tps = Math.round(10 ** +$('tps').value), ms = Math.max(50, +$('btime').value || 200), bt = ms / 1000, pk = $('withPk').checked; $('tpsv').textContent = nf(tps);
  const per = s => s.sig + (pk && s.n !== 'ECDSA secp256k1' ? s.pk : 0), base = per(SZ[0]);
  const rows = SZ.filter(s => s.n !== 'BLS12-381' && s.n !== 'Schnorr BIP-340'), mx = Math.max(...rows.map(per));
  const human = b => b >= 1e9 ? f2(b / 1e9, 1) + ' GB' : b >= 1e6 ? f2(b / 1e6, 1) + ' MB' : b >= 1e3 ? f2(b / 1e3, 1) + ' KB' : nf(b) + ' B';
  $('tpsOut').innerHTML = `<table><thead><tr><th>Scheme</th><th class="n">Per block</th><th class="n">Per day</th><th class="n">vs ECDSA</th></tr></thead><tbody>` +
    rows.map(s => `<tr><td>${s.n}</td><td class="n">${human(per(s) * tps * bt)}</td><td class="n">${human(per(s) * tps * 86400)}</td><td class="n ${s.q ? '' : 'risk'}">${f2(per(s) / base, 0)}×</td></tr>`).join('') + `</tbody></table><p class="small mute" style="margin-bottom:0">Signature${pk ? ' plus public key' : ''} bytes only, at ${nf(tps)} tx/s and ${nf(ms)} ms blocks.</p>`;
}
['tps', 'btime', 'withPk'].forEach(id => $(id).addEventListener('input', tpsCalc)); tpsCalc();

/* ---------- HD derivation pipeline ---------- */
const short = (h, n = 16) => h.length > 2 * n ? `${h.slice(0, n)}…${h.slice(-8)}` : h;
let pipeRun = 0;
async function pipe() {
  const run = ++pipeRun, words = $('mnem').value, i = Math.max(0, Math.min(99, parseInt($('acct').value) || 0));
  $('pipe').innerHTML = '<p class="mute">Deriving… (PBKDF2 runs 2,048 rounds of HMAC-SHA512)</p>';
  try {
    const t0 = performance.now(), r = await C.derive(words, `m/44'/60'/0'/0/${i}`), ms = performance.now() - t0;
    if (run !== pipeRun) return;
    const S = (t, v, note = '') => `<div class="st"><div><b>${t}</b>${note ? `<div class="small mute">${note}</div>` : ''}</div><div class="mono" title="${esc(v)}">${esc(v)}</div></div>`;
    const A = (cls, t) => `<div class="ar ${cls}"><span class="bar"></span><span>${t}</span></div>`;
    let o = S('Seed phrase', words, '12 words = 128 bits of entropy + checksum');
    o += A('s', 'PBKDF2-HMAC-SHA512, 2,048 rounds <span class="chip s">one-way</span>');
    o += S('Seed (64 bytes)', short(C.hex(r.seed), 20));
    o += A('s', 'HMAC-SHA512 with key "Bitcoin seed" <span class="chip s">one-way</span>');
    o += S('Master key m', short(r.steps[0].priv.toString(16).padStart(64, '0')), 'plus a 32-byte chain code');
    let pth = 'm';
    r.steps.slice(1).forEach(st => {
      pth += '/' + st.label;
      o += A(st.hard ? 's' : 'w', st.hard ? `Hardened child ${st.label}: HMAC-SHA512 of the parent <i>private</i> key <span class="chip s">one-way</span>` : `Non-hardened child ${st.label}: HMAC-SHA512 of the parent <i>public</i> key <span class="chip w">reversible if the xpub leaked</span>`);
      o += S(`Key ${pth}`, short(st.priv.toString(16).padStart(64, '0')));
    });
    o += A('r', 'Elliptic-curve multiply: k·G <span class="chip r">Shor reverses this</span>');
    o += S('Public key (64 bytes)', short(C.hex(C.uncompressed(r.pub)), 20), 'revealed by your first signed transaction');
    o += A('s', 'Keccak-256, keep last 20 bytes <span class="chip s">one-way</span>');
    o += S('Address', r.address || '(Keccak library unavailable)');
    o += `<p class="small mute">Derived in ${f2(ms, 0)} ms. On Q-day, an attacker who sees the public key walks back across the coral arrow to the leaf private key, and can sign as you. They cannot cross any green arrow, so only you can produce the seed. A STARK lets you prove you have it without revealing it.</p>`;
    $('pipe').innerHTML = o;
  } catch (e) { $('pipe').innerHTML = `<p class="risk">Derivation failed in this browser: ${esc(e.message)}</p>`; }
}
$('mnem').addEventListener('input', pipe); $('acct').addEventListener('input', pipe); pipe();

/* ---------- STARK spot check ---------- */
function tDraw(run) {
  const k = +$('tbad').value, q = +$('tq').value, enc = $('tenc').checked; $('tbadv').textContent = k; $('tqv').textContent = q;
  const f = enc ? .75 : k / 256, slip = (1 - f) ** q;
  const bad = new Set(); const nb = enc ? 192 : k; while (bad.size < nb) bad.add(Math.floor(Math.random() * 256));
  const qs = new Set(); if (run) for (let i = 0; i < q; i++) qs.add(Math.floor(Math.random() * 256));
  $('tgrid').innerHTML = Array.from({ length: 256 }, (_, i) => `<div class="${bad.has(i) ? 'x' : ''} ${qs.has(i) ? 'q' : ''}"></div>`).join('');
  const caught = [...qs].some(i => bad.has(i));
  const odds = slip < 1e-300 ? 'less than 1 in 10³⁰⁰' : slip > .01 ? `${f2(slip * 100, 1)}%` : (1 / slip > 1e12 ? `about 1 in 10<sup>${Math.round(-Math.log10(slip))}</sup>` : `about 1 in ${nf(Math.round(1 / slip))}`);
  $('tOut').innerHTML = `${enc ? `With stretching, this toy assumes the cheat shows up in 75% of positions. The real fraction depends on how far the table is stretched.` : `Without the code, only ${k} of 256 cells are wrong.`}<br>Chance a cheater survives ${q} checks: <b>${odds}</b>` + (run ? `<br>${caught ? '<span class="chip s">Caught</span> A check landed on an inconsistent cell.' : '<span class="chip r">Missed</span> The cheater got lucky this time.'}` : '') + `<br><span class="small mute">Real STARKs make the checks non-interactive by deriving them from a hash of the commitment (Fiat–Shamir), and use folding (FRI) to test "is this a low-degree polynomial?" with logarithmically many openings. Typical proofs are tens to hundreds of kilobytes.</span>`;
}
['tbad', 'tq', 'tenc'].forEach(id => $(id).addEventListener('input', () => tDraw(false)));
$('tgo').addEventListener('click', () => tDraw(true)); tDraw(false);
}
{
const $ = id => document.getElementById(id);
const C = window.CX;
const f2 = (x, d = 2) => Number(x).toFixed(d);
const nf = n => n.toLocaleString('en-US');
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const powm = (a, e, n) => { let r = 1; a %= n; for (let i = 0; i < e; i++) r = r * a % n; return r; };
const colorOf = v => { const s = document.createElement('span'); s.style.color = `var(${v})`; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; };
const human = b => b >= 1e9 ? f2(b / 1e9, 1) + ' GB' : b >= 1e6 ? f2(b / 1e6, 1) + ' MB' : b >= 1e3 ? f2(b / 1e3, 1) + ' KB' : Math.round(b) + ' B';

/* ---------- Shor: period finding ---------- */
const SH = {}; window.SH = SH;
function shSetup(newA) {
  const N = +$('shN').value;
  if (newA || SH.N !== N) { const c = []; for (let a = 2; a < N - 1; a++) if (gcd(a, N) === 1) c.push(a); SH.a = c[Math.floor(Math.random() * c.length)]; }
  SH.N = N; let r = 1, v = SH.a % N; while (v !== 1) { v = v * SH.a % N; r++; } SH.r = r;
  let Q = 1; while (Q < N * N) Q *= 2; SH.Q = Q;
  const M = Math.floor(Q / r), long = Q % r, P = new Float64Array(Q); let tot = 0;
  const comb = (m, t, s) => Math.abs(s) < 1e-12 ? m * m : (Math.sin(m * t) / s) ** 2;
  for (let k = 0; k < Q; k++) { const t = Math.PI * r * k / Q, s = Math.sin(t); P[k] = long * comb(M + 1, t, s) + (r - long) * comb(M, t, s); tot += P[k]; }
  for (let k = 0; k < Q; k++) P[k] /= tot; SH.P = P; SH.hits = [];
  $('shInfo').innerHTML = `a = <b>${SH.a}</b>, register size Q = ${nf(Q)} (≥ N²). The hidden period is r = <b>${r}</b>, but the algorithm doesn't know that yet.`;
  $('shOut').innerHTML = 'Press Measure to run the circuit once.'; shDraw();
}
function shDraw() {
  const { N, a, r, Q, P } = SH, L = Math.min(48, Math.max(3 * r + 2, 16)), bw = 600 / L;
  let o = `<rect x="0" y="0" width="${r * bw}" height="130" fill="var(--acc)" opacity=".12"/>`;
  for (let x = 0; x < L; x++) { const v = powm(a, x, N), h = v / N * 112 + 4; o += `<rect x="${x * bw + 1}" y="${126 - h}" width="${Math.max(1, bw - 2)}" height="${h}" rx="1" fill="${x < r ? 'var(--acc)' : 'var(--mute)'}"/>`; }
  o += `<text x="0" y="145" font-size="12" fill="var(--mute)">x = 0</text><text x="600" y="145" font-size="12" text-anchor="end">x = ${L - 1}</text>`;
  $('shF').innerHTML = o;
  const B = 200, bwh = 600 / B, bins = new Array(B).fill(0); for (let k = 0; k < Q; k++) { const b = Math.floor(k / Q * B); bins[b] = Math.max(bins[b], P[k]); }
  const mx = Math.max(...bins); let h = '';
  bins.forEach((v, i) => { const hh = v / mx * 150; if (hh > .3) h += `<rect x="${i * bwh}" y="${158 - hh}" width="${Math.max(1, bwh - .6)}" height="${hh}" fill="var(--safe)"/>`; });
  SH.hits.forEach(k => h += `<line x1="${k / Q * 600}" y1="4" x2="${k / Q * 600}" y2="158" stroke="var(--risk)" stroke-width="2"/>`);
  h += `<text x="0" y="178" font-size="12" fill="var(--mute)">k = 0</text><text x="600" y="178" font-size="12" text-anchor="end">${nf(Q - 1)}</text><text x="300" y="178" font-size="12" text-anchor="middle" fill="var(--mute)">${r} peaks, spaced Q/r ≈ ${f2(Q / r, 1)}</text>`;
  $('shH').innerHTML = h;
}
function convergents(num, den) { const out = []; let h0 = 0, h1 = 1, k0 = 1, k1 = 0, a = num, b = den; while (b) { const q = Math.floor(a / b); [a, b] = [b, a - q * b]; const h2 = q * h1 + h0, k2 = q * k1 + k0; out.push([h2, k2]); [h0, h1, k0, k1] = [h1, h2, k1, k2]; } return out; }
$('shM').addEventListener('click', () => {
  const { N, a, Q, P } = SH; let u = Math.random(), k = 0; for (; k < Q - 1; k++) { u -= P[k]; if (u <= 0) break; }
  SH.hits.push(k); shDraw();
  let o = `Measured <b>k = ${nf(k)}</b>. `;
  if (k === 0) { $('shOut').innerHTML = o + 'k = 0 carries no information. Measure again.'; return; }
  const cv = convergents(k, Q).filter(([, d]) => d < N); let rr = 0, frac = '';
  for (const [n, d] of cv) { if (d < 2) continue; for (let m = 1; m <= 3 && d * m < N && !rr; m++) if (powm(a, d * m, N) === 1) { rr = d * m; frac = m > 1 ? `${n}/${d} (denominator × ${m})` : `${n}/${d}`; } if (rr) break; }
  o += `Continued fractions turn k/Q = ${f2(k / Q, 4)} into simple fractions: ${cv.map(([n, d]) => `${n}/${d}`).join(', ')}. `;
  if (!rr) { $('shOut').innerHTML = o + 'None of their denominators is a period. Measure again; a few tries are normal.'; return; }
  for (let p = 2; p <= rr; p++) while (rr % p === 0 && powm(a, rr / p, N) === 1) rr /= p;   // a multiple of the order also gives 1; strip it down
  o += `From ${frac}, the period is <b>r = ${rr}</b> (check: ${a}<sup>${rr}</sup> mod ${N} = 1).<br>`;
  if (rr % 2) { $('shOut').innerHTML = o + `r is odd, so this a can't split N. Pick a new a.`; return; }
  const y = powm(a, rr / 2, N);
  if (y === N - 1) { $('shOut').innerHTML = o + `a<sup>r/2</sup> ≡ −1 mod N, an unlucky a. Pick a new a.`; return; }
  const p = gcd(y - 1, N), q = gcd(y + 1, N);
  $('shOut').innerHTML = o + `a<sup>r/2</sup> mod N = ${y}; gcd(${y} − 1, ${N}) = <b>${p}</b>, gcd(${y} + 1, ${N}) = <b>${q}</b>. <span class="chip r">${N} = ${p} × ${N / p}</span>`;
});
$('shN').addEventListener('input', () => shSetup(true)); $('shA').addEventListener('click', () => shSetup(true));
shSetup(true);

/* ---------- Shor on the toy curve ---------- */
const EN = 79, cv = $('ecq'); let ecqHits = [];
window.ecqDraw = function () {
  const k = +$('kk').value, Q = C.tmul(k, [1, 28], 97), ctx = cv.getContext('2d'), s = cv.width / EN;
  $('ecqPk').textContent = `(${Q[0]}, ${Q[1]})`;
  const ink = colorOf('--line'), hot = colorOf('--safe'), red = colorOf('--risk');
  ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = ink;
  for (let u = 0; u < EN; u++) for (let v = 0; v < EN; v++) ctx.fillRect(u * s + 1, (EN - 1 - v) * s + 1, s - 2, s - 2);
  ctx.fillStyle = hot; for (let u = 0; u < EN; u++) { const v = (k * u) % EN; ctx.fillRect(u * s, (EN - 1 - v) * s, s, s); }
  ctx.strokeStyle = red; ctx.lineWidth = 3; ecqHits.forEach(([u, v]) => ctx.strokeRect(u * s - 2, (EN - 1 - v) * s - 2, s + 4, s + 4));
};
$('ecqGo').addEventListener('click', () => {
  const k = +$('kk').value, u = Math.floor(Math.random() * EN), v = (k * u) % EN; ecqHits = [[u, v]]; window.ecqDraw();
  $('ecqOut').innerHTML = u === 0 ? 'Measured (0, 0): no information. Run again.' :
    `Measured <b>(u, v) = (${u}, ${v})</b>.<br>Private key = v · u⁻¹ mod 79 = ${v} · ${C.tinv(u, EN)} mod 79 = <b>${(v * C.tinv(u, EN)) % EN}</b> <span class="chip r">key recovered</span><br><span class="small mute">Green cells are the only possible outcomes: a wrapped line of slope k. Brute force needed up to 78 guesses; Shor needs one lucky measurement.</span>`;
});
new MutationObserver(() => window.ecqDraw()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.ecqDraw());
window.ecqDraw();

/* ---------- Grover ---------- */
let GR;
function grReset() { const N = +$('grN').value; GR = { N, amp: new Array(N).fill(1 / Math.sqrt(N)), m: Math.floor(Math.random() * N), it: 0, half: false }; grDraw(); }
function grDraw() {
  const { N, amp, m } = GR, bw = 620 / N, z = 130, sc = 118, mean = amp.reduce((a, b) => a + b, 0) / N;
  let o = `<line x1="10" y1="${z}" x2="630" y2="${z}" stroke="var(--line)"/>`;
  amp.forEach((a, i) => { const h = a * sc; o += `<rect data-i="${i}" x="${10 + i * bw + .5}" y="${h > 0 ? z - h : z}" width="${Math.max(1, bw - 1)}" height="${Math.max(.8, Math.abs(h))}" fill="${i === m ? 'var(--risk)' : 'var(--mute)'}" style="cursor:pointer"/>`; });
  o += `<line x1="10" y1="${z - mean * sc}" x2="630" y2="${z - mean * sc}" stroke="var(--acc)" stroke-dasharray="5 4"/><text x="630" y="${z - mean * sc - 6}" font-size="12" text-anchor="end">mean</text>`;
  $('grSvg').innerHTML = o;
  const opt = Math.floor(Math.PI / 4 * Math.sqrt(N)), p = amp[m] ** 2;
  $('grOut').innerHTML = `Marked item (red, tap a bar to move it): ${m}. Iterations: <b>${GR.it}</b>${GR.half ? ' + oracle' : ''}.<br>Chance of measuring it now: <b>${f2(p * 100, 1)}%</b> (random guess: ${f2(100 / N, 1)}%).<br><span class="small mute">Best at about π/4·√N = ${opt} iterations. Classical search averages N/2 = ${N / 2} guesses.${GR.it > opt ? ' You went past the optimum, so the probability is falling again.' : ''}</span>`;
}
const grO = () => { GR.amp[GR.m] *= -1; GR.half = true; grDraw(); };
const grD = () => { const mean = GR.amp.reduce((a, b) => a + b, 0) / GR.N; GR.amp = GR.amp.map(a => 2 * mean - a); if (GR.half) GR.it++; GR.half = false; grDraw(); };
$('grO').addEventListener('click', grO); $('grD').addEventListener('click', grD);
$('grS').addEventListener('click', () => { if (!GR.half) grO(); grD(); });
$('grR').addEventListener('click', grReset); $('grN').addEventListener('input', grReset);
$('grSvg').addEventListener('click', e => { const r = e.target.closest('[data-i]'); if (r) { GR.m = +r.dataset.i; GR.amp.fill(1 / Math.sqrt(GR.N)); GR.it = 0; GR.half = false; grDraw(); } });
grReset();
window.GRget = () => GR;

/* ---------- STARK: execution trace ---------- */
const TQ = 97, TX0 = 3; let TR;
const step = (x, i) => (x * x * x + i) % TQ;
function trHonest() { TR = [TX0]; for (let i = 0; i < 7; i++) TR.push(step(TR[i], i)); trDraw(); }
function trDraw() {
  let o = '<thead><tr><th>Row i</th><th>x<sub>i</sub></th><th>Rule</th></tr></thead><tbody>', bad = 0;
  TR.forEach((x, i) => {
    const ok = i === 0 ? x === TX0 : x === step(TR[i - 1], i - 1); if (!ok) bad++;
    o += `<tr><td>${i}</td><td><input type="number" min="0" max="96" data-r="${i}" value="${x}" aria-label="x${i}"></td><td>${i === 0 ? 'x₀ = input 3' : `x${i} = x${i - 1}³ + ${i - 1}`} ${ok ? '<span class="chip s">✓</span>' : '<span class="chip r">✗</span>'}</td></tr>`;
  });
  $('trTable').innerHTML = o + '</tbody>';
  $('trOut').innerHTML = bad ? `<b>${bad}</b> rule${bad > 1 ? 's' : ''} broken. To make a fake output pass, the cheater must change the row before it, then the row before that, all the way back until the fixed input breaks. Every consistent trace computes the true result: x₇ = ${(() => { let x = TX0; for (let i = 0; i < 7; i++) x = step(x, i); return x; })()}.` : `All rules hold. Claimed output x₇ = <b>${TR[7]}</b>.`;
}
$('trTable').addEventListener('input', e => { const i = e.target.dataset.r; if (i !== undefined) { TR[+i] = C.tm(Math.round(+e.target.value || 0), TQ); const pos = e.target.selectionStart; trDraw(); const el = $('trTable').querySelector(`[data-r="${i}"]`); el.focus(); } });
$('trCheat').addEventListener('click', () => { TR[7] = (TR[7] + 1 + Math.floor(Math.random() * 90)) % TQ; trDraw(); });
$('trReset').addEventListener('click', trHonest); trHonest();

/* ---------- STARK: FRI folding ---------- */
const FP = 97, W = 28, inv = a => C.tinv(a, FP), md = a => C.tm(a, FP);
let FRI = { coef: null, edit: 0 };
function friNew() { const mode = $('friMode').value, deg = mode === 'deg' ? 12 : 8; FRI.coef = Array.from({ length: deg }, () => Math.floor(Math.random() * FP)); if (mode === 'deg') FRI.coef[11] = FRI.coef[11] || 1; FRI.edit = Math.floor(Math.random() * 32); friRun(); }
function friRun() {
  const mode = $('friMode').value, D = Array.from({ length: 32 }, (_, i) => C.tm(Number(BigInt(W) ** BigInt(i) % 97n), FP));
  let f = D.map(x => FRI.coef.reduce((s, c, j) => md(s + c * Number(BigInt(x) ** BigInt(j) % 97n)), 0)), taint = new Set();
  if (mode === 'edit') { f[FRI.edit] = md(f[FRI.edit] + 1 + Math.floor(Math.random() * 90)); taint.add(FRI.edit); }
  let dom = D, rows = '', bound = 8, layers = [];
  const show = (vals, t, b, lbl) => `<div class="small mute">${lbl}: ${vals.length} values, degree must be below ${b}</div><div class="fri">${vals.map((v, i) => `<span class="${t.has(i) ? 't' : ''}">${v}</span>`).join('')}</div>`;
  rows += show(f, taint, bound, 'Committed layer');
  for (let r = 0; r < 3; r++) {
    const beta = 1 + Math.floor(Math.random() * 96), h = f.length / 2, nf_ = [], nt = new Set();
    for (let i = 0; i < h; i++) {
      const x = dom[i], a = f[i], b = f[i + h], ev = md((a + b) * inv(2)), od = md((a - b) * inv(2 * x));
      nf_.push(md(ev + beta * od)); if (taint.has(i) || taint.has(i + h)) nt.add(i);
    }
    f = nf_; taint = nt; dom = dom.slice(0, h).map(x => md(x * x)); bound /= 2;
    rows += show(f, taint, bound, `Fold ${r + 1} with β = ${beta}`);
  }
  const constant = f.every(v => v === f[0]);
  $('friRows').innerHTML = rows;
  $('friOut').innerHTML = constant ? `<span class="chip s">Final layer is constant (${f[0]})</span> Consistent with a low-degree polynomial.` : `<span class="chip r">Final layer isn't constant</span> The committed values can't come from a polynomial of degree below 8.${mode === 'edit' ? ' One altered value spread into every later layer (red).' : ''}`;
  $('friOut').innerHTML += `<br><span class="small mute">Each fold: g(x²) = (f(x) + f(−x))/2 + β·(f(x) − f(−x))/(2x). The real verifier doesn't recompute layers; it spot-checks a few positions per fold against Merkle commitments.</span>`;
}
$('friGo').addEventListener('click', friRun); $('friMode').addEventListener('input', friNew); friNew();
}

{
const $ = id => document.getElementById(id);
const C = window.CX;
const nf = n => Math.round(n).toLocaleString('en-US');

/* modular inverse with Euclid */
function invDraw() {
  const a = Math.round(+$('invA').value || 0), m = Math.round(+$('invM').value || 0);
  if (m < 2 || a < 1) { $('invOut').textContent = 'Enter a ≥ 1 and a modulus ≥ 2.'; return; }
  let [r0, r1, s0, s1, steps] = [m, ((a % m) + m) % m, 0, 1, 0];
  while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; steps++; }
  if (r0 !== 1) { $('invOut').innerHTML = `${a} and ${m} share the factor ${r0}, so ${a} has no inverse mod ${m}. That's one reason cryptographic moduli are prime: then every non-zero number has one.`; return; }
  const x = ((s0 % m) + m) % m, prod = a * x;
  $('invOut').innerHTML = `${a}⁻¹ mod ${m} = <b>${x}</b>. Check: ${a} × ${x} = ${nf(prod)} = ${nf(Math.floor(prod / m))} × ${m} + 1. Euclid took ${steps} step${steps > 1 ? 's' : ''}.`;
}
['invA', 'invM'].forEach(id => $(id).addEventListener('input', invDraw)); invDraw();

/* point negation on the toy curve */
const PTS = C.tpoints(97, 7);
function negDraw() {
  const k = +$('negK').value, P = C.tmul(k, [1, 28], 97), N = [P[0], 97 - P[1]];
  const X = x => 14 + x * 4.0, Y = y => 286 - y * 2.8;
  let o = `<line x1="10" y1="${Y(48.5)}" x2="410" y2="${Y(48.5)}" stroke="var(--mute)" stroke-dasharray="5 4"/><text x="14" y="${Y(48.5) - 6}" font-size="13" fill="var(--mute)">mirror line y = 48.5</text>`;
  PTS.forEach(([x, y]) => o += `<circle cx="${X(x)}" cy="${Y(y)}" r="3" fill="var(--mute)" opacity=".5"/>`);
  o += `<line x1="${X(P[0])}" y1="${Y(P[1])}" x2="${X(N[0])}" y2="${Y(N[1])}" stroke="var(--acc)" stroke-width="2"/>`;
  [[P, 'P', 'var(--acc)'], [N, '−P', 'var(--risk)']].forEach(([q, l, c]) => o += `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="8" fill="${c}"/><text x="${X(q[0]) + (q[0] > 80 ? -12 : 12)}" y="${Y(q[1]) + 5}" font-size="16" font-weight="700" text-anchor="${q[0] > 80 ? 'end' : 'start'}">${l}</text>`);
  $('negSvg').innerHTML = o;
  $('negKv').innerHTML = `P = ${k}·G = (${P[0]}, ${P[1]}), so −P = (${P[0]}, 97 − ${P[1]}) = (${N[0]}, ${N[1]}), which is also ${79 - k}·G. Their sum is O.`;
}
$('negK').addEventListener('input', negDraw); negDraw();

/* double-and-add */
function daDraw() {
  let k; try { k = BigInt(String($('daK').value).trim() || '1'); } catch (e) { $('daOut').textContent = 'Enter a whole number.'; return; }
  if (k < 1n) { $('daOut').textContent = 'Enter k ≥ 1.'; return; }
  const bits = k.toString(2); let acc = 1n, d = 0, ad = 0; const chain = ['1'];
  for (const b of bits.slice(1)) { acc *= 2n; d++; let t = acc.toString(); if (b === '1') { acc += 1n; ad++; t += ' + 1 = ' + acc; } chain.push(t); }
  const showChain = bits.length <= 16 ? `<br><span class="mono small">${chain.map(c => c.includes('+') ? c : c).join(' → ')}</span> (multiples of G)` : '';
  $('daOut').innerHTML = `k = ${k.toLocaleString('en-US')} = <span class="mono">${bits.length > 40 ? bits.slice(0, 40) + '…' : bits}</span>₂ (${bits.length} bits)${showChain}<br><b>${d}</b> doublings + <b>${ad}</b> additions = ${d + ad} operations, instead of ${(k - 1n).toLocaleString('en-US')} additions.`;
}
$('daK').addEventListener('input', daDraw); daDraw();

/* hash-count calculator */
const SETS = {
  s128: { hp: 9, d: 7, a: 12, k: 14, len: 35, w: 16, name: 'SLH-DSA-128s' },
  f128: { hp: 3, d: 22, a: 6, k: 33, len: 35, w: 16, name: 'SLH-DSA-128f' },
  s256: { hp: 8, d: 8, a: 14, k: 22, len: 67, w: 16, name: 'SLH-DSA-256s' },
};
const t = s => s >= 1 ? `${(s).toFixed(s < 10 ? 2 : 1)} s` : s >= 1e-3 ? `${(s * 1e3).toFixed(s < 0.01 ? 2 : 1)} ms` : `${(s * 1e6).toFixed(1)} µs`;
function hc() {
  const P = SETS[$('hcSet').value], rate = +$('hcHw').value, leaf = P.len * P.w + 1;
  const kg = 2 ** P.hp * leaf, sg = P.d * 2 ** P.hp * leaf + P.k * 2 ** P.a * 3, vf = P.k * (P.a + 1) + P.d * (P.len * (P.w - 1) / 2 + 1 + P.hp);
  const row = (l, h, r, note) => `<tr><td>${l}</td><td class="n">${nf(h)}</td><td class="n">${t(h / r)}</td><td class="small mute">${note}</td></tr>`;
  $('hcOut').innerHTML = `<table><thead><tr><th></th><th class="n">Hashes</th><th class="n">Time</th><th></th></tr></thead><tbody>` +
    row('Key generation', kg, rate, 'top subtree only') +
    row('Sign', sg, rate, `${P.d} subtrees of ${nf(2 ** P.hp)} leaves + ${P.k} FORS trees`) +
    row('Verify', vf, 9e6, 'one path, single lane') + `</tbody></table>` +
    `<p class="small mute" style="margin-bottom:0">${P.name}: each leaf is a Winternitz key of ${P.len} chains × ${P.w - 1} hashes. The model counts hash calls only. Signing and key generation land close to measured single-core times; measured verification runs a few times slower than this, because overhead dominates such a short computation.</p>`;
}
['hcSet', 'hcHw'].forEach(id => $(id).addEventListener('input', hc)); hc();
}
