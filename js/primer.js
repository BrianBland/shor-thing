/* Shor Thing: the toys and challenges added on top of js/toys.js. Depends on window.CX and the hooks toys.js exports. */
{
const $ = id => document.getElementById(id);
const C = window.CX, LAT = window.LAT;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = n => Math.round(n).toLocaleString('en-US');
const f2 = (x, d = 2) => Number(x).toFixed(d);
const rnd = n => Math.floor(Math.random() * n);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
/* run fn(t) for t from 0 to 1 over ms; jumps to the end under reduced motion */
function tween(ms, fn, done) {
  if (reduced) { fn(1); if (done) done(); return; }
  const t0 = performance.now();
  (function step(now) { const t = Math.min(1, (now - t0) / ms); fn(t * t * (3 - 2 * t)); if (t < 1) requestAnimationFrame(step); else if (done) done(); })(t0);
}
const SYL = ['ba', 'ko', 'mi', 'ru', 'te', 'la', 'zo', 'ne', 'shi', 'qua', 'vex', 'dor', 'pim', 'gul', 'fen', 'tac', 'ob', 'yu'];
const word = () => Array.from({ length: 2 + rnd(2) }, () => SYL[rnd(SYL.length)]).join('');

/* ---------- challenge tracker ---------- */
const KEY = 'shor-thing:solved:v1';
const games = [...document.querySelectorAll('.game[data-game]')];
let solved = new Set();
try { solved = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { /* private mode: progress just isn't saved */ }
function paintScore() {
  const n = games.filter(g => solved.has(g.dataset.game)).length;
  $('score').textContent = `${n} / ${games.length}`; $('navScore').textContent = `${n} / ${games.length} challenges`;
  $('scoreBar').style.width = `${n / games.length * 100}%`;
  games.forEach(g => {
    const d = solved.has(g.dataset.game); g.classList.toggle('done', d);
    let tag = g.querySelector('.gdone'); if (!tag) { tag = document.createElement('span'); tag.className = 'gdone'; g.querySelector('.gh').append(tag); }
    tag.textContent = d ? 'Solved' : 'Not solved yet';
  });
}
function solve(id) {
  if (solved.has(id)) return; solved.add(id);
  try { localStorage.setItem(KEY, JSON.stringify([...solved])); } catch (e) { /* see above */ }
  paintScore();
}
paintScore();

/* multiple-choice rows; calls done() once every row has been answered correctly */
function quiz(host, items, options, done) {
  const state = items.map(() => false); let firstTry = 0, answered = 0;
  host.innerHTML = items.map((it, i) => `<div class="q" data-i="${i}"><div>${it.q}</div><div class="a">${options.map((o, j) => `<button type="button" data-j="${j}">${o}</button>`).join('')}</div><div class="why" aria-live="polite"></div></div>`).join('');
  host.addEventListener('click', e => {
    const b = e.target.closest('button[data-j]'); if (!b) return;
    const row = b.closest('.q'), i = +row.dataset.i, it = items[i], ok = +b.dataset.j === it.a;
    if (!row.dataset.tried) { row.dataset.tried = 1; answered++; if (ok) firstTry++; }
    row.querySelectorAll('button').forEach(x => x.classList.remove('no'));
    b.classList.add(ok ? 'ok' : 'no');
    row.querySelector('.why').innerHTML = ok ? it.why : (it.hint || 'Not that one. Try again.');
    if (ok) { state[i] = true; row.querySelectorAll('button').forEach(x => x.disabled = x !== b); }
    if (state.every(Boolean)) done(firstTry, items.length);
  });
}

/* ---------- hash avalanche ---------- */
(function avalanche() {
  let prev = null;
  const bitsOf = s => { const h = C.sha256(s), o = []; for (const b of h) for (let i = 7; i >= 0; i--) o.push((b >> i) & 1); return o; };
  function draw() {
    const s = $('avIn').value, b = bitsOf(s); let fl = 0;
    $('avBits').innerHTML = b.map((v, i) => { const f = prev && prev[i] !== v; if (f) fl++; return `<div class="${v ? 'on' : ''}${f ? ' fl' : ''}"></div>`; }).join('');
    $('avHex').textContent = C.sha256hex(s);
    $('avOut').innerHTML = prev ? `<b>${fl}</b> of 256 bits flipped (${f2(fl / 2.56, 0)}%). A good hash flips about half, whichever character you change.` : 'Change one character and watch.';
    prev = b;
  }
  on('avIn', 'input', draw); draw();
})();

/* ---------- collision board ---------- */
(function collide() {
  let cells, star, throws, firstCol, starAt, timer;
  const hv = s => C.sha256(s)[0];
  function reset() { clearInterval(timer); cells = new Array(256).fill(null); star = rnd(256); throws = 0; firstCol = null; starAt = 0; draw(); }
  function draw(last) {
    $('coBoard').innerHTML = cells.map((w, i) => `<div class="${w ? 'hit' : ''}${i === star ? ' star' : ''}${firstCol && firstCol.i === i ? ' col' : ''}" title="hash ${i}${w ? ': ' + esc(w) : ''}">${i === star ? '★' : ''}</div>`).join('');
    let t = throws ? `Throws: <b>${throws}</b>.` : 'Nothing thrown yet.';
    if (last !== undefined) t += ` "${esc(last)}" hashes to ${hv(last)}.`;
    if (firstCol) t += `<br><span class="chip r">Collision</span> "${esc(firstCol.a)}" and "${esc(firstCol.b)}" both hash to ${firstCol.i}, after <b>${firstCol.n}</b> throws. With 256 squares the typical number is about 20, which is roughly √256 × 1.25.`;
    if (starAt) t += `<br><span class="chip w">★ hit</span> after <b>${starAt}</b> throws. The typical number is 256: one square in 256, no shortcut.`;
    else if (firstCol) t += `<br>Now hit ★. It takes a lot longer.`;
    if (firstCol && starAt) t += `<br><span class="small mute">Scale it up: a 256-bit hash has 2²⁵⁶ squares, so a preimage takes about 2²⁵⁶ tries and a collision about 2¹²⁸.</span>`;
    $('coOut').innerHTML = t;
    if (firstCol && starAt) solve('collide');
  }
  function toss(w) {
    const i = hv(w); throws++;
    if (cells[i] !== null && cells[i] !== w && !firstCol) firstCol = { i, a: cells[i], b: w, n: throws };
    if (cells[i] === null) cells[i] = w;
    if (i === star && !starAt) starAt = throws;
  }
  on('coIn', 'keydown', e => { if (e.key !== 'Enter') return; const w = $('coIn').value.trim(); if (!w) return; toss(w); $('coIn').value = ''; draw(w); });
  on('coRnd', 'click', () => { let w; for (let i = 0; i < 5; i++) toss(w = word() + rnd(1000)); draw(w); });
  on('coStar', 'click', () => {
    clearInterval(timer); if (starAt) return;
    const batch = () => { let w; for (let i = 0; i < 6 && !starAt; i++) toss(w = word() + rnd(100000)); draw(w); if (starAt) clearInterval(timer); };
    if (reduced) { while (!starAt) toss(word() + rnd(100000)); draw(); } else timer = setInterval(batch, 40);
  });
  on('coReset', 'click', reset); reset();
})();

/* ---------- elliptic curve: land on the target ---------- */
(function ecland() {
  const G = [1, 28]; let target = 0, tried;
  function fresh() { do target = 1 + rnd(78); while (target === +$('kk').value); tried = new Set(); window.ecTarget = C.tmul(target, G, 97); window.drawFF(); $('elOut').innerHTML = `Target public key: <b>(${window.ecTarget[0]}, ${window.ecTarget[1]})</b>.`; }
  on('kk', 'input', () => {
    if (!target) return; const k = +$('kk').value; tried.add(k);
    if (k === target) {
      $('elOut').innerHTML = `<span class="chip s">Found it</span> k = <b>${k}</b>, after trying ${tried.size} of 78 positions. On secp256k1 there are about 10⁷⁷ positions to try.`;
      target = 0; window.ecTarget = null; window.drawFF(); solve('ecland');
    } else $('elOut').innerHTML = `Target public key: <b>(${window.ecTarget[0]}, ${window.ecTarget[1]})</b>. Positions tried: ${tried.size}.`;
  });
  on('elNew', 'click', fresh); fresh();
})();

/* ---------- ECDSA: the recovery value v ---------- */
(function recid() {
  const N = 79, P = 97, G = [1, 28], PTS = C.tpoints(P, 7), svg = $('rvSvg');
  const neg = A => A && [A[0], P - A[1]], same = (A, B) => A && B && A[0] === B[0] && A[1] === B[1];
  /* every point whose x could have produced r, the v that names it, and the public key it implies: Q = r⁻¹·(s·R − z·G) */
  const recover = (r, s, z) => PTS.filter(p => p[0] % N === r).map(R => ({
    v: (R[1] & 1) + (R[0] >= N ? 2 : 0), R,
    Q: C.tmul(C.tinv(r, N), C.tadd(C.tmul(s, R, P), neg(C.tmul(z, G, P)), P), P),
  })).sort((a, b) => a.v - b.v);
  window.ecRecover = recover;
  const X = x => 14 + x * 4.0, Y = y => 286 - y * 2.8;
  let sel = 0, cs = [], anim = 0;
  function frame(t) {
    const S = window.ECSIG, c = cs.find(k => k.v === sel);
    if (!S || !c) { svg.innerHTML = ''; return; }
    const lab = (q, txt, col, dy = 5) => `<text x="${X(q[0]) + (q[0] > 48 ? -13 : 13)}" y="${Y(q[1]) + dy}" font-size="14" font-weight="700" text-anchor="${q[0] > 48 ? 'end' : 'start'}" style="fill:${col};paint-order:stroke;stroke:var(--panel);stroke-width:5px;stroke-linejoin:round">${txt}</text>`;
    const keyLab = (q, from, txt, col) => `<text x="${Math.max(62, Math.min(358, X(q[0])))}" y="${Y(q[1]) + (Y(from[1]) > Y(q[1]) ? -15 : 25)}" font-size="14" font-weight="700" text-anchor="middle" style="fill:${col};paint-order:stroke;stroke:var(--panel);stroke-width:5px;stroke-linejoin:round">${txt}</text>`;
    let o = LAT.arrowDefs('rvA', 'var(--acc)');
    PTS.forEach(([x, y]) => o += `<circle cx="${X(x)}" cy="${Y(y)}" r="3" fill="var(--mute)" opacity=".45"/>`);
    [...new Set(cs.map(k => k.R[0]))].forEach(x => o += `<line x1="${X(x)}" y1="6" x2="${X(x)}" y2="294" stroke="var(--warn)" stroke-width="2" stroke-dasharray="5 4"/>`);
    const hit = same(c.Q, S.Q);
    if (!hit) o += `<circle cx="${X(S.Q[0])}" cy="${Y(S.Q[1])}" r="10" fill="none" stroke="var(--safe)" stroke-width="2.5"/>` + keyLab(S.Q, S.R, 'the wallet\'s key', 'var(--safe)');
    if (c.Q) {
      const x1 = X(c.R[0]), y1 = Y(c.R[1]), x2 = X(c.Q[0]), y2 = Y(c.Q[1]);
      o += `<line x1="${x1}" y1="${y1}" x2="${x1 + (x2 - x1) * t}" y2="${y1 + (y2 - y1) * t}" stroke="var(--acc)" stroke-width="2" marker-end="url(#rvA)"/>`;
      if (t === 1) o += `<circle cx="${x2}" cy="${y2}" r="8" fill="${hit ? 'var(--safe)' : 'var(--risk)'}"/>` + keyLab(c.Q, hit ? S.R : c.R, hit ? 'the wallet\'s key' : 'a different key', hit ? 'var(--safe)' : 'var(--risk)');
    }
    cs.forEach(k => o += `<circle cx="${X(k.R[0])}" cy="${Y(k.R[1])}" r="8" fill="${k === c ? 'var(--acc)' : 'var(--bg)'}" stroke="var(--acc)" stroke-width="2.5"/>` + lab(k.R, `v = ${k.v}`, 'var(--ink)'));
    svg.innerHTML = o;
  }
  function say() {
    const S = window.ECSIG, c = cs.find(k => k.v === sel);
    if (!S || !c) { $('rvOut').textContent = 'Step 3 has no valid signature right now. Pick another nonce there.'; return; }
    const hit = same(c.Q, S.Q), pt = q => `(${q[0]}, ${q[1]})`;
    $('rvOut').innerHTML = `The signature says r = <b>${S.r}</b>, which is only an x-coordinate. ${cs.length} points fit it: ${cs.map(k => pt(k.R)).join(', ')}. v = ${c.v} picks <b>${pt(c.R)}</b>, the one with ${c.v & 1 ? 'odd' : 'even'} y.<br>` +
      `Public key = r⁻¹ · (s·R − z·G) = ${c.Q ? `<b>${pt(c.Q)}</b> <span class="chip ${hit ? 's' : 'r'}">${hit ? 'the wallet\'s key' : 'a different key'}</span>` : 'no point at all'}<br>` +
      (hit ? `This is the v the signer sent. A node hashes this key to get the sender's address. Now try ${cs.length > 2 ? 'another' : 'the other'} value.`
        : c.Q ? 'A real key, but not this wallet\'s. A node would hash it into a different address and treat the transaction as coming from that account.'
          : 'With this v the arithmetic gives no point, so a node would reject the signature.') +
      (cs.some(k => k.v > 1) ? '<br><span class="small mute">v = 2 and 3 mean the x-coordinate was 79 or more before it was reduced mod 79. This toy hits that case often because 97 is well above 79. On secp256k1 the two numbers are so close that it happens about once in 2¹²⁸ signatures, and Ethereum accepts only 0 and 1.</span>' : '');
  }
  const go = () => { say(); const id = ++anim; tween(500, t => { if (id === anim) frame(t); }); };
  function refresh() {                      // step 3 produced a new signature: start from the v the signer sent
    const S = window.ECSIG; cs = S ? recover(S.r, S.s, S.z) : []; sel = S ? S.v : 0;
    $('rvPick').innerHTML = cs.map(k => `<button type="button" data-v="${k.v}" aria-pressed="${k.v === sel}">v = ${k.v}</button>`).join('');
    go();
  }
  on('rvPick', 'click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return; sel = +b.dataset.v;
    $('rvPick').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));   // in place, so keyboard focus stays on the button
    go();
  });
  window.onECSIG = refresh; refresh();
})();

/* ---------- ECDSA: spot the reused nonce ---------- */
(function nonce() {
  const N = 79, P = 97, G = [1, 28], m = a => ((a % N) + N) % N, inv = a => C.tinv(m(a), N);
  const z = s => Number(C.b2n(C.sha256(s)) % BigInt(N));
  const MSGS = ['pay alice 1', 'pay bob 2', 'pay carol 5', 'swap 3 ETH', 'mint badge'];
  let sigs, d, picked;
  function make() {
    for (;;) {
      d = 2 + rnd(76);
      const ks = []; const rs = new Set();
      while (ks.length < 4) { const k = 1 + rnd(78), r = C.tmul(k, G, P)[0] % N; if (!r || rs.has(r)) continue; rs.add(r); ks.push(k); }
      const order = [0, 1, 2, 3, rnd(4)].sort(() => Math.random() - .5);       // one nonce appears twice
      sigs = order.map((ki, i) => { const k = ks[ki], r = C.tmul(k, G, P)[0] % N, zz = z(MSGS[i]); return { msg: MSGS[i], z: zz, r, s: m(inv(k) * (zz + r * d)), k }; });
      const dup = sigs.filter(a => sigs.filter(b => b.r === a.r).length === 2);
      if (sigs.every(s => s.s) && dup.length === 2 && dup[0].s !== dup[1].s) break;
    }
    picked = []; draw();
  }
  function draw() {
    $('nrList').innerHTML = sigs.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${picked.includes(i)}">"${s.msg}"<br><span class="mono">r = ${s.r}, s = ${s.s}</span></button>`).join('');
  }
  on('nrList', 'click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i;
    picked = picked.includes(i) ? picked.filter(x => x !== i) : [...picked, i].slice(-2); draw();
    if (picked.length < 2) { $('nrOut').textContent = 'Pick one more.'; return; }
    const [a, b2] = picked.map(i => sigs[i]);
    if (a.r !== b2.r) { $('nrOut').innerHTML = `Those have different <i>r</i> values (${a.r} and ${b2.r}), so they used different nonces. Remember r comes from nonce·G alone.`; return; }
    const k = m((a.z - b2.z) * inv(a.s - b2.s)), key = m((a.s * k - a.z) * inv(a.r));
    $('nrOut').innerHTML = `Both have r = ${a.r}. In this wallet that means the same nonce was used twice.<br>Message hashes: z₁ = ${a.z}, z₂ = ${b2.z}.<br>nonce = (z₁ − z₂) / (s₁ − s₂) mod 79 = <b>${k}</b><br>private key = (s₁ · nonce − z₁) / r mod 79 = <b>${key}</b> ${key === d ? '<span class="chip r">key recovered</span>' : ''}<br><span class="small mute">Two signatures and four lines of arithmetic. No quantum computer needed. <button type="button" class="ghost small" id="nrAgain">Another wallet</button></span>`;
    if (key === d) solve('nonce');
    on('nrAgain', 'click', () => { $('nrOut').textContent = ''; make(); });
  });
  make();
})();

/* ---------- HD wallet as a graph ---------- */
(function hd() {
  const svg = $('hdSvg'), W = 62, H = 30, GAP = 14;
  const cx = i => 98 + 176 * i;
  const N = { m: { x: 450, y: 150, label: 'm · master key' }, acct: { x: 450, y: 220, label: "m/44'/60'/0' · account" }, chain: { x: 450, y: 290, label: '…/0 · receiving chain' } };
  for (let i = 0; i < 5; i++) N['c' + i] = { x: cx(i), y: 352, child: i };
  let sent, xpub, shor, priv, crossed, busy, runId = 0;
  const visible = id => N[id].child !== undefined ? (xpub || sent.has(N[id].child)) : id !== 'm' && xpub;
  function reset() { runId++; sent = new Set([0, 2]); xpub = $('hdXpub').checked = false; shor = null; priv = new Set(); crossed = new Set(); busy = false; draw(); say(); }
  function edge(x1, y1, x2, y2, col, id, label, lx, ly) {
    const hot = crossed.has(id);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hot ? 'var(--risk)' : col}" stroke-width="${hot ? 4 : 2.2}" ${hot ? 'stroke-dasharray="7 4"' : ''} marker-end="url(#hd${hot ? 'r' : col === 'var(--safe)' ? 's' : col === 'var(--warn)' ? 'w' : 'r'})"/>` +
      (label ? `<text x="${lx}" y="${ly}" font-size="12.5" fill="var(--mute)">${label}</text>` : '');
  }
  function pair(id) {
    const n = N[id], x0 = n.x - W - GAP / 2, x1 = n.x + GAP / 2, y = n.y, pk = priv.has(id), vis = visible(id), can = vis && !shor && !pk;
    return `<g class="hdn"><rect x="${x0}" y="${y}" width="${W}" height="${H}" rx="6" fill="${pk ? 'var(--risk)' : 'var(--bg)'}" stroke="${pk ? 'var(--risk)' : 'var(--line)'}" stroke-width="2"/><text x="${x0 + W / 2}" y="${y + 20}" text-anchor="middle" font-size="13" style="fill:${pk ? '#fff' : 'var(--mute)'}">priv</text></g>` +
      `<line x1="${x0 + W}" y1="${y + H / 2}" x2="${x1 - 1}" y2="${y + H / 2}" stroke="var(--risk)" stroke-width="2.2" marker-end="url(#hdr)"/>` +
      `<g class="hdn ${can ? 'click' : ''}" data-pub="${id}" ${can ? 'tabindex="0" role="button"' : ''} aria-label="Public key of ${id}${vis ? ', visible' : ', hidden'}"><rect x="${x1}" y="${y}" width="${W}" height="${H}" rx="6" fill="${pk ? 'var(--risk)' : vis ? 'color-mix(in srgb,var(--warn) 22%,var(--bg))' : 'var(--bg)'}" stroke="${pk ? 'var(--risk)' : vis ? 'var(--warn)' : 'var(--line)'}" stroke-width="${vis ? 2.6 : 2}" ${vis ? '' : 'stroke-dasharray="4 3"'}/><text x="${x1 + W / 2}" y="${y + 20}" text-anchor="middle" font-size="13" font-weight="${vis ? 700 : 400}" style="fill:${pk ? '#fff' : vis ? 'var(--ink)' : 'var(--mute)'}">pub</text></g>` +
      (n.label ? `<text x="${x0 - 10}" y="${y + 20}" text-anchor="end" font-size="13.5">${n.label}</text>` : '');
  }
  function draw() {
    const S = 'var(--safe)', Wn = 'var(--warn)';
    let o = LAT.arrowDefs('hds', S) + LAT.arrowDefs('hdw', Wn) + LAT.arrowDefs('hdr', 'var(--risk)');
    const box = (x, y, w, t) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${H}" rx="6" fill="var(--bg)" stroke="var(--line)" stroke-width="2"/><text x="${x}" y="${y + 20}" text-anchor="middle" font-size="13.5">${t}</text>`;
    o += box(450, 14, 250, 'Seed phrase (12 words)') + box(450, 82, 250, 'Seed (64 bytes)');
    o += edge(450, 44, 450, 80, S, 'e0', 'PBKDF2, 2,048 rounds of hashing', 462, 67);
    o += edge(450, 112, 450, 148, S, 'e1', 'HMAC-SHA512', 462, 135);
    o += edge(450, 180, 450, 218, S, 'e2', 'three hardened steps', 462, 204);
    o += edge(450, 250, 450, 288, Wn, 'acct>chain', 'normal step', 462, 274);
    for (let i = 0; i < 5; i++) o += edge(450 + (i - 2) * 22, 320, cx(i), 350, Wn, 'chain>c' + i, i === 4 ? 'normal steps' : '', 700, 334);
    ['m', 'acct', 'chain', 'c0', 'c1', 'c2', 'c3', 'c4'].forEach(id => o += pair(id));
    for (let i = 0; i < 5; i++) {
      const taken = priv.has('c' + i), x = cx(i);
      o += `<line x1="${x + GAP / 2 + W / 2}" y1="382" x2="${x + 8}" y2="396" stroke="${S}" stroke-width="2.2" marker-end="url(#hds)"/>`;
      o += `<g class="hdn click" data-addr="${i}" tabindex="0" role="button" aria-label="Address ${i}, ${sent.has(i) ? 'has sent a transaction' : 'never sent'}"><rect x="${x - 76}" y="398" width="152" height="28" rx="6" fill="${taken ? 'var(--risk)' : 'var(--bg)'}" stroke="${taken ? 'var(--risk)' : 'var(--line)'}" stroke-width="2"/><text x="${x}" y="417" text-anchor="middle" font-size="12.5" style="fill:${taken ? '#fff' : 'var(--ink)'}">address ${i} · ${taken ? 'taken' : sent.has(i) ? 'has sent a tx' : 'never sent'}</text></g>`;
    }
    if (xpub) o += `<text x="${450 + W + GAP / 2 + 10}" y="240" font-size="12.5" font-weight="700" style="fill:var(--warn)">xpub shared: this pub + its chain code</text>`;
    svg.innerHTML = o;
  }
  function say(extra) {
    const taken = [0, 1, 2, 3, 4].filter(i => priv.has('c' + i)).length;
    let t = shor ? `<b>${taken} of 5</b> addresses taken with one run of Shor. ` : `Public keys the attacker can see are outlined in amber: <b>${Object.keys(N).filter(visible).length}</b> right now. Click one to run Shor on it. `;
    $('hdOut').innerHTML = t + (extra || '');
  }
  function attack(id) {
    if (busy) return;
    if (!visible(id)) { say(`<br>The attacker can't see that public key. ${id === 'm' ? 'The master public key is never published, and every step below it is hardened.' : 'Only its hash (the address) is on chain.'}`); return; }
    if (shor) { say('<br>You have used your one run. Reset to try a different key.'); return; }
    shor = id; busy = true;
    const steps = [[id, null]];
    if (xpub) {                                     // with the chain codes, private keys move both up and down the normal steps
      const have = new Set([id]), add = (n, e) => { if (!have.has(n)) { have.add(n); steps.push([n, e]); } };
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < 5; i++) if (have.has('c' + i)) add('chain', 'chain>c' + i);
        if (have.has('chain')) add('acct', 'acct>chain');
        if (have.has('acct')) add('chain', 'acct>chain');
        if (have.has('chain')) for (let i = 0; i < 5; i++) add('c' + i, 'chain>c' + i);
      }
    }
    let k = 0; const my = runId;
    const next = () => {
      if (my !== runId) return;
      const [n, e] = steps[k++]; priv.add(n); if (e) crossed.add(e); draw();
      if (k < steps.length) { reduced ? next() : setTimeout(next, 380); return; }
      busy = false;
      const all = [0, 1, 2, 3, 4].every(i => priv.has('c' + i));
      say(all
        ? `<br>Shor gave one private key. The xpub gave the chain codes, so the attacker subtracted their way <i>up</i> the amber arrows to the account key, then derived every child back <i>down</i>. That is ordinary arithmetic, with no further quantum work. The account key controls every address this account will ever have. <span class="chip r">all taken</span><br><span class="small mute">The three hardened steps above still hold: the master key and the seed are safe.</span>`
        : `<br>Shor gave that one private key and nothing else. Without the chain codes the attacker can't move along the amber arrows, so the other addresses are untouched. Reset, tick the xpub box, and try again.`);
      if (all) solve('hd');
    };
    next();
  }
  function click(e) {
    const p = e.target.closest('[data-pub]'), a = e.target.closest('[data-addr]');
    if (p) attack(p.dataset.pub);
    else if (a && !shor) { const i = +a.dataset.addr; sent.has(i) ? sent.delete(i) : sent.add(i); draw(); say(); }
  }
  svg.addEventListener('click', click);
  svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(e); } });
  on('hdXpub', 'input', () => { if (shor) { $('hdXpub').checked = xpub; return; } xpub = $('hdXpub').checked; draw(); say(); });
  on('hdReset', 'click', reset); reset();
})();

/* ---------- where the cryptography sits in a rollup ---------- */
(function stack() {
  const R = 'r', S = 's', Wn = 'w';
  const ST = [
    ['Wallet', R, 'ECDSA', 'Signs the transaction with ECDSA on secp256k1. A smart wallet may instead check a passkey signature (P-256) in contract code.', 'With the public key, an attacker computes the private key and signs as the user.'],
    ['RPC connection', Wn, 'TLS', 'TLS: an elliptic-curve key exchange (often already hybrid with ML-KEM), and certificates signed with ECDSA or RSA.', 'Recorded traffic can be decrypted later if the exchange was not hybrid. Forging a certificate needs the quantum computer at connection time.'],
    ['Sequencer', R, 'ecrecover', 'Recovers the sender from each signature (ecrecover) and checks the nonce and balance.', 'It cannot tell a forged signature from a real one.'],
    ['Execution', R, 'precompiles', 'Contracts call built-in curve operations: ecrecover, P256VERIFY, BN254 pairings for SNARK verifiers, BLS12-381.', 'Every permit, multisig and on-chain proof verifier that uses them inherits the weakness.'],
    ['Block gossip', R, 'secp256k1', 'The sequencer signs each new block with a secp256k1 key. Nodes identify each other with secp256k1 keys and encrypt sessions with an elliptic-curve key exchange.', 'A forged sequencer signature lets an attacker feed nodes fake unsafe blocks until L1 data corrects them.'],
    ['State', S, 'Keccak', 'Accounts and storage are committed in a Merkle tree built with Keccak-256.', 'Nothing useful. Grover only halves the effective bits of a 256-bit hash.'],
    ['Batch to L1', R, 'ECDSA + KZG', 'The batcher posts data to Ethereum in an ECDSA-signed transaction; blob data is committed with KZG, which is built on pairings.', 'Forge batcher transactions, or open a blob commitment to different data.'],
    ['Proofs', R, 'SNARK, TEE', 'Depends on the proof system. Interactive fault proofs rely mostly on hashes. Validity proofs are usually wrapped in a pairing-based SNARK for cheap checking on L1, and TEE attestations are signed with elliptic-curve keys.', 'Where the proof or the attestation relies on elliptic curves, forge one for a state that never happened.'],
    ['Ethereum L1', R, 'BLS', 'Validators sign with BLS. The rollup\'s bridge and upgrade contracts are controlled by ECDSA multisigs.', 'Forged validator signatures are a problem for Ethereum\'s own migration to solve. The multisig keys are the rollup\'s to replace.'],
  ];
  const chip = { r: ['r', 'Shor breaks it'], s: ['s', 'Holds'], w: ['w', 'Partly protected'] };
  let sel = 0, timer;
  function draw() {
    $('stStops').innerHTML = ST.map((s, i) => `<button type="button" class="${s[1]}" data-i="${i}" aria-pressed="${i === sel}">${i + 1}. ${s[0]}<small>${s[2]}</small></button>`).join('');
    const s = ST[sel];
    $('stOut').innerHTML = `<b class="bh">${s[0]}</b> <span class="chip ${chip[s[1]][0]}">${chip[s[1]][1]}</span><p><b>Today:</b> ${s[3]}</p><p style="margin-bottom:0"><b>With a quantum computer:</b> ${s[4]}</p>`;
  }
  on('stStops', 'click', e => { const b = e.target.closest('[data-i]'); if (b) { clearInterval(timer); sel = +b.dataset.i; draw(); } });
  on('stPlay', 'click', () => { clearInterval(timer); sel = 0; draw(); if (reduced) return; timer = setInterval(() => { if (sel === ST.length - 1) return clearInterval(timer); sel++; draw(); }, 1700); });
  $('stTable').innerHTML = '<thead><tr><th>Stop</th><th>Cryptography today</th><th>With a quantum computer</th><th>Status</th></tr></thead><tbody>' +
    ST.map(s => `<tr><td>${s[0]}</td><td>${s[3]}</td><td>${s[4]}</td><td><span class="chip ${chip[s[1]][0]}">${chip[s[1]][1]}</span></td></tr>`).join('') + '</tbody>';
  draw();
})();

/* ---------- one qubit on a dial ---------- */
(function qubit() {
  const svg = $('qbSvg'), CX = 150, CY = 160, R = 110;
  let th = 0, clean = true, hist = [], anim = 0;
  const amp = t => [Math.cos(t), Math.sin(t)];
  function draw(t = th) {
    const [a, b] = amp(t), x = CX + R * a, y = CY - R * b, p0 = a * a, p1 = b * b;
    let o = LAT.arrowDefs('qba', 'var(--acc)');
    o += `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="var(--line)" stroke-width="2"/><line x1="${CX - R - 14}" y1="${CY}" x2="${CX + R + 14}" y2="${CY}" stroke="var(--line)"/><line x1="${CX}" y1="${CY - R - 14}" x2="${CX}" y2="${CY + R + 14}" stroke="var(--line)"/>`;
    const hx = Math.cos(Math.PI / 8) * (R + 18), hy = Math.sin(Math.PI / 8) * (R + 18);
    o += `<line x1="${CX - hx}" y1="${CY + hy}" x2="${CX + hx}" y2="${CY - hy}" stroke="var(--mute)" stroke-dasharray="5 5"/><text x="${CX + hx - 4}" y="${CY - hy - 6}" font-size="12" fill="var(--mute)" text-anchor="end">H mirror</text>`;
    o += `<text x="${CX + R + 6}" y="${CY + 18}" font-size="14" font-weight="700">0</text><text x="${CX + 8}" y="${CY - R - 4}" font-size="14" font-weight="700">1</text>`;
    o += `<line x1="${x}" y1="${y}" x2="${x}" y2="${CY}" stroke="var(--mute)" stroke-dasharray="3 3"/><line x1="${x}" y1="${y}" x2="${CX}" y2="${y}" stroke="var(--mute)" stroke-dasharray="3 3"/>`;
    o += `<line x1="${CX}" y1="${CY}" x2="${x}" y2="${y}" stroke="var(--acc)" stroke-width="4" marker-end="url(#qba)"/>`;
    const bar = (yy, p, lbl) => `<text x="300" y="${yy - 6}" font-size="13">chance of ${lbl}</text><rect x="300" y="${yy}" width="100" height="16" rx="3" fill="var(--panel)" stroke="var(--line)"/><rect x="300" y="${yy}" width="${100 * p}" height="16" rx="3" fill="var(--acc)"/><text x="400" y="${yy + 32}" font-size="13" text-anchor="end" font-weight="700">${f2(p * 100, 0)}%</text>`;
    svg.innerHTML = o + bar(96, p0, '0') + bar(176, p1, '1');
  }
  function say(msg) {
    const [a, b] = amp(th), s = v => (v >= 0 ? '+' : '−') + f2(Math.abs(v));
    $('qbOut').innerHTML = `Amplitude for 0: <b>${s(a)}</b>. Amplitude for 1: <b>${s(b)}</b>.${msg ? '<br>' + msg : ''}`;
    $('qbHist').textContent = hist.length ? 'Measured so far: ' + hist.slice(-24).join(' ') : '';
    const won = clean && Math.abs(b) > 0.999;
    $('qbGame').innerHTML = won ? '<span class="chip s">Done</span> H, Z, H. The first H split the arrow into equal parts of 0 and 1. Z flipped the sign of the 1 part. The second H then added the two routes to 1 and subtracted the two routes to 0. No ordinary coin can do that: flipping a fair coin again never makes it certain.'
      : clean ? 'Three gates will do it.' : 'You measured, so the arrow snapped to an answer. Reset and try without measuring.';
    if (won) solve('qubit');
  }
  function go(to, msg) { const from = th, id = ++anim; th = to; tween(450, t => { if (id === anim) draw(from + (to - from) * t); }, () => { if (id === anim) { th = Math.atan2(Math.sin(to), Math.cos(to)); draw(); } }); say(msg); }
  on('qbH', 'click', () => go(Math.PI / 4 - th, 'H mirrored the arrow across the dashed line.'));
  on('qbZ', 'click', () => go(-th, 'Z flipped the sign of the 1-amplitude. The odds did not change.'));
  on('qbM', 'click', () => { const [a] = amp(th), r = Math.random() < a * a ? 0 : 1; hist.push(r); clean = false; go(r ? Math.PI / 2 : 0, `Measured <b>${r}</b>. The arrow now points at ${r}, and whatever it was before is gone.`); });
  on('qbR', 'click', () => { clean = true; hist = []; go(0, 'Reset.'); });
  draw(); say();
})();

/* ---------- how many amplitudes ---------- */
(function qcount() {
  function draw() {
    const n = +$('qbN').value, bytes = 2 ** n * 16; $('qbNv').textContent = n;
    const U = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']; let u = Math.min(8, Math.floor(Math.log2(bytes) / 10));
    const size = n <= 86 ? `${f2(bytes / 2 ** (10 * u), bytes / 2 ** (10 * u) < 10 ? 1 : 0)} ${U[u]}` : `about 10<sup>${Math.round(Math.log10(bytes))}</sup> bytes`;
    const cmp = n <= 30 ? 'A laptop can hold that.' : n <= 40 ? 'That needs a large server or a cluster.' : n <= 49 ? 'That is the territory of the largest supercomputers.' : n <= 73 ? 'No computer ever built has that much memory.' : n <= 265 ? 'That is more than all the data storage on Earth.' : 'That is more numbers than there are atoms in the observable universe.';
    $('qbNOut').innerHTML = `${n} qubit${n > 1 ? 's' : ''} → ${n <= 40 ? '<b>' + nf(2 ** n) + '</b>' : 'about <b>10<sup>' + Math.round(n * Math.log10(2)) + '</sup></b>'} amplitudes. Writing them down takes ${size}. ${cmp}<br><span class="small mute">Shor's algorithm on secp256k1 needs about 1,200 error-corrected qubits.</span>`;
  }
  on('qbN', 'input', draw); draw();
})();

/* ---------- Shor: count the period ---------- */
(function period() {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; }, powm = (a, e, n) => { let r = 1; for (let i = 0; i < e; i++) r = r * a % n; return r; };
  on('spGo', 'click', () => {
    const { N, a, r } = window.SH, g = +$('spR').value;
    if (g !== r) { $('spOut').innerHTML = `Not quite. ${a}<sup>${g || '?'}</sup> mod ${N} = ${g > 0 ? powm(a, g, N) : '?'}; the period is the first power that gives 1. Count the bars in the shaded band.`; return; }
    let o = `Right: r = <b>${r}</b>, because ${a}<sup>${r}</sup> mod ${N} = 1.<br>`;
    if (r % 2) { $('spOut').innerHTML = o + 'This r is odd, so this value of a can\'t split N. That happens. Press <b>New a</b> and count again.'; return; }
    const y = powm(a, r / 2, N);
    if (y === N - 1) { $('spOut').innerHTML = o + `Here a<sup>r/2</sup> is −1 on this clock, which is the other unlucky case. Press <b>New a</b> and count again.`; return; }
    const p = gcd(y - 1, N);
    $('spOut').innerHTML = o + `Halve it: ${a}<sup>${r / 2}</sup> mod ${N} = ${y}. Then gcd(${y} − 1, ${N}) = <b>${p}</b> and gcd(${y} + 1, ${N}) = <b>${gcd(y + 1, N)}</b>. <span class="chip r">${N} = ${p} × ${N / p}</span><br><span class="small mute">You just did everything in Shor's algorithm except find r. For a 2,048-bit N the period has about 600 digits, and counting bars would take longer than the age of the universe. The quantum Fourier transform finds it in hours.</span>`;
    solve('period');
  });
})();

/* ---------- Grover: stop at the right moment ---------- */
(function grover() {
  let hi = false;
  const check = () => {
    const G = window.GRget(), p = G.amp[G.m] ** 2;
    if (G.it === 0 && !G.half) hi = false;
    if (p > .95) hi = true;
    const lo = hi && p < .5;
    $('grGame').innerHTML = lo ? '<span class="chip s">Done</span> The amplitudes rotate. Past the peak, each round moves amplitude away from the marked item. A real run has to know how many rounds to use before it starts, because looking at the state to check would collapse it.'
      : hi ? `Peak reached at ${G.it} round${G.it === 1 ? '' : 's'}. Now keep going and watch it fall.` : `Chance now: ${f2(p * 100, 0)}%. Press Full step.`;
    if (lo) solve('grover');
  };
  ['grO', 'grD', 'grS', 'grR'].forEach(id => on(id, 'click', check)); on('grN', 'input', check); on('grSvg', 'click', check); check();
})();

/* ---------- complexity classes ---------- */
(function classes() {
  const svg = $('ccSvg');
  /* ellipses are [cx, cy, rx, ry]; dots are [x, y, label side: r(ight) or b(elow)] */
  const BASE = { NP: [285, 196, 265, 170], BQP: [370, 302, 255, 78], P: [210, 302, 88, 46] };
  const DOTS = {
    mult: ['Multiplying, sorting', 'Ordinary computers do these quickly, so they are in P, and therefore in BQP and NP as well.'],
    fact: ['Factoring', 'Easy to check (multiply the factors), so it is in NP. Shor puts it in BQP. No fast classical method is known after centuries of trying, so it is believed to sit outside P. RSA relies on that.'],
    ecdl: ['Discrete log (curves)', 'Finding k from k·G on an elliptic curve. Same position as factoring: in NP, in BQP because of Shor, believed outside P. Every key on today\'s chains relies on it.'],
    latt: ['Lattice problems (LWE, SIS)', 'In NP. No quantum algorithm is known that does much better than classical ones, so they are drawn outside BQP. That is a belief backed by decades of failed attempts. It is not a theorem.'],
    hash: ['Inverting a hash', 'In NP, since a guessed input is easy to check. The only quantum attack known is Grover\'s square-root speed-up, which still takes exponential time, so it is drawn outside BQP.'],
    sat: ['Scheduling, routing puzzles', 'The NP-complete problems: the hardest in NP. If one of them is easy, all of NP is. Quantum computers are not believed to solve them quickly.'],
    sim: ['Quantum simulation', 'Simulating quantum physics is what quantum computers were first proposed for. It is in BQP, and it may not even be in NP: there might be no short proof that an answer is right.'],
  };
  const POS = { mult: [212, 296, 'b'], fact: [320, 270, 'r'], ecdl: [320, 304, 'r'], latt: [300, 170, 'r'], hash: [130, 170, 'r'], sat: [190, 82, 'r'], sim: [558, 296, 'b'] };
  const SC = [
    ['Mainstream belief', {}, {}, 'Quantum computers solve some problems that ordinary ones can\'t (the part of BQP outside P), including the two that today\'s public-key cryptography rests on. They don\'t solve everything in NP. Post-quantum schemes are built from problems in the part of NP that is believed to be outside BQP.'],
    ['What if P = BQP?', { P: [285, 300, 165, 60], BQP: [285, 300, 165, 60] }, { fact: [200, 284, 'r'], sim: [330, 284, 'r'], mult: [285, 304, 'b'], ecdl: [196, 344, 'r'] }, '<b>Anything a quantum computer can do quickly, an ordinary computer could do quickly too.</b> That sounds reassuring and isn\'t: factoring and elliptic-curve discrete log are in BQP, so they would be in P. Fast classical attacks on RSA and elliptic-curve keys would exist, with no quantum hardware needed. The equality alone doesn\'t say how practical they would be. Lattice and hash-based schemes would be unaffected by this alone. Most researchers consider it unlikely, but nothing rules it out, because nobody has proved that factoring is hard for ordinary computers.'],
    ['What if lattices fall?', {}, { latt: [330, 242, 'r'] }, '<b>Someone finds a fast quantum algorithm for the lattice problem behind the standards.</b> ML-KEM and ML-DSA rest on closely related problems (module-LWE, and for ML-DSA also module-SIS). A general enough attack would break both; a narrower one would break one and put the other under suspicion. FN-DSA uses a different kind of lattice (NTRU), so it might not fall with them, but it would be under suspicion too. SLH-DSA is untouched, since it needs only a hash function. That is why NIST standardized a hash-based signature as well, and picked a code-based key exchange (HQC) as a second option. A claimed algorithm of this kind appeared in 2024 and was withdrawn within days when a flaw was found.'],
    ['What if NP ⊆ BQP?', { BQP: [305, 200, 300, 195] }, {}, '<b>Quantum computers could solve everything that is easy to check.</b> Recovering any key from its public key is such a problem, and so is inverting any hash. No public-key scheme of any kind would survive, post-quantum ones included. The evidence is against this: for plain search with no structure, Grover\'s square root is provably the best a quantum computer can do.'],
    ['What if P = NP?', { P: [285, 196, 265, 170], BQP: [305, 200, 300, 195] }, {}, '<b>Finding answers would be as easy as checking them, on any computer.</b> Every scheme on this page would lose its security argument, with or without quantum computers, although a fast algorithm in theory need not be a practical one. Almost no one expects this, and it is the most famous open problem in computer science.'],
  ];
  const xy = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.slice(0, 2)])), side = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v[2]]));
  let cur = { e: JSON.parse(JSON.stringify(BASE)), d: xy(POS) }, POS_SIDE = side(POS), sel = 0, dot = null, anim = 0;
  function draw() {
    const el = (k, col, dash) => `<ellipse cx="${cur.e[k][0]}" cy="${cur.e[k][1]}" rx="${cur.e[k][2]}" ry="${cur.e[k][3]}" fill="${col}" fill-opacity=".1" stroke="${col}" stroke-width="2.5" ${dash ? 'stroke-dasharray="7 5"' : ''}/>`;
    const cap = (x, y, t, col, anchor = 'start', size = 15) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="${anchor}" style="fill:${col}">${t}</text>`;
    const { NP, BQP, P } = cur.e;
    let o = el('NP', 'var(--mute)') + cap(NP[0] - NP[2] + 76, NP[1] - NP[3] + 86, 'NP: quick to check', 'var(--mute)');
    o += `<ellipse cx="285" cy="70" rx="150" ry="30" fill="none" stroke="var(--mute)" stroke-dasharray="3 4"/><text x="285" y="59" font-size="12.5" text-anchor="middle" fill="var(--mute)">NP-complete: the hardest of these</text>`;
    o += el('BQP', 'var(--risk)', 1) + cap(BQP[0], BQP[1] + BQP[3] + 18, 'BQP: quick on a quantum computer', 'var(--risk)', 'middle');
    o += el('P', 'var(--safe)') + cap(P[0] - P[2] + 14, P[1] + 6, 'P', 'var(--safe)', 'start', 17);
    Object.keys(DOTS).forEach(k => {
      const [x, y] = cur.d[k], below = POS_SIDE[k] === 'b', bold = dot === k;
      o += `<g class="dot" data-k="${k}" tabindex="0" role="button" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${bold ? 9 : 6.5}" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/><text x="${below ? x : x + 11}" y="${below ? y + 21 : y + 5}" font-size="14" text-anchor="${below ? 'middle' : 'start'}" font-weight="${bold ? 700 : 400}">${DOTS[k][0]}</text></g>`;
    });
    svg.innerHTML = o;
  }
  function say() { $('ccOut').innerHTML = dot ? `<b>${DOTS[dot][0]}.</b> ${sel ? '<span class="small mute">Where it sits in the mainstream picture:</span> ' : ''}${DOTS[dot][1]}` : SC[sel][3]; }
  function pick(i) {
    sel = i; dot = null; const from = JSON.parse(JSON.stringify(cur)), to = { e: { ...BASE, ...SC[i][1] }, d: xy({ ...POS, ...SC[i][2] }) }, id = ++anim;
    POS_SIDE = side({ ...POS, ...SC[i][2] });
    const mix = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t);
    tween(700, t => { if (id !== anim) return; for (const k in to.e) cur.e[k] = mix(from.e[k], to.e[k], t); for (const k in to.d) cur.d[k] = mix(from.d[k], to.d[k], t); draw(); });
    $('ccWhat').innerHTML = SC.map((s, j) => `<button type="button" data-j="${j}" aria-pressed="${j === sel}">${s[0]}</button>`).join(''); say();
  }
  on('ccWhat', 'click', e => { const b = e.target.closest('[data-j]'); if (b) pick(+b.dataset.j); });
  const hit = e => { const g = e.target.closest('[data-k]'); if (g) { dot = g.dataset.k; draw(); say(); } };
  svg.addEventListener('click', hit); svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(e); } });
  pick(0);
  quiz($('ccGame'), [
    { q: 'Multiply two 1,000-digit numbers', a: 0, why: 'Easy for any computer. Schoolbook multiplication is already fast enough.' },
    { q: 'Split a 2,048-bit number into its two prime factors', a: 1, why: 'Shor\'s algorithm. This is RSA.' },
    { q: 'Find k, given G and k·G on secp256k1', a: 1, why: 'Shor again. This is every wallet key today.' },
    { q: 'Find an input whose SHA-256 hash is a given value', a: 2, why: 'Grover gives a square root: 2¹²⁸ rounds in place of 2²⁵⁶ guesses. Still out of reach.' },
    { q: 'Check that a signature is valid', a: 0, why: 'Verifying is the easy direction in every scheme, by design.' },
    { q: 'Find a short vector in a 1,000-dimensional lattice', a: 2, why: 'Believed hard for both. ML-DSA, ML-KEM and FN-DSA depend on it.' },
    { q: 'Find the shortest route through 1,000 cities', a: 2, why: 'NP-hard. Quantum computers are not believed to solve these quickly, despite what the headlines say.' },
  ], ['Easy for any computer', 'Easy only with a quantum computer', 'Hard for both, as far as anyone knows'], (first, n) => { $('ccGameOut').innerHTML = `<span class="chip s">All sorted</span> ${first} of ${n} right first time. The middle column is short, and today's public-key cryptography happens to sit in it.`; solve('classes'); });
})();

/* ---------- exposed or hidden ---------- */
quiz($('exQuiz'), [
  { q: 'An account on Base or Ethereum that has sent at least one transaction', a: 0, why: 'The public key can be recovered from any signature it has made. This is nearly every active account.' },
  { q: 'An account that has only ever received funds', a: 1, why: 'Only the address, a hash of the public key, is on chain. The key appears with the first transaction it sends.' },
  { q: 'An account that never sent a transaction but signed a "sign in with your wallet" message', a: 0, why: 'A signature is a signature. Whoever received that message can recover the public key from it.' },
  { q: 'A smart-contract wallet whose owner is a passkey', a: 0, why: 'The passkey\'s P-256 public key is stored in the contract, where anyone can read it. The difference is that the owner can be swapped for a post-quantum key without moving the account.' },
  { q: 'A fresh address in a wallet whose account xpub was uploaded to a tax tool', a: 0, why: 'The xpub is enough to compute the public key of every address under it. See the key-tree challenge above.' },
  { q: 'Bitcoin in an older-style address (P2PKH or P2WPKH) that has never spent', a: 1, why: 'These address types commit to a hash of the public key. Spending reveals it.' },
  { q: 'Bitcoin in a Taproot output', a: 0, why: 'A Taproot output is a public key, so it is visible as soon as coins arrive.' },
], ['Public key visible', 'Hidden behind a hash'], (first, n) => { $('exOut').innerHTML = `<span class="chip s">Done</span> ${first} of ${n} right first time. The rule of thumb: if it has ever signed anything, treat the public key as known.`; solve('exposed'); });

/* ---------- the gap chart ---------- */
(function gap() {
  const svg = $('gapSvg'), X = y => 70 + (y - 2010) * 39, Y = v => 340 - Math.log10(v) * 31;
  /* [year, qubits, label, dx, dy, anchor] */
  const need = [[2012, 1e9, 'RSA-2048: about 1 billion', 9, -9, 'start'], [2019, 2e7, 'RSA-2048: 20 million', 9, -9, 'start'], [2025, 1e6, 'RSA-2048: under 1 million', -9, 19, 'end'], [2026, 5e5, 'secp256k1: under 500,000', 10, 4, 'start']];
  const built = [[2019, 53, 'Google Sycamore: 53', 9, 17, 'start'], [2021, 127, 'IBM Eagle: 127', 9, 17, 'start'], [2022, 433, 'IBM Osprey: 433', 9, 17, 'start'], [2023, 1180, 'IBM Condor, Atom Computing: about 1,100', 9, 17, 'start'], [2025, 6100, 'Caltech atom array: 6,100', -9, -9, 'end']];
  let o = '';
  for (let e = 1; e <= 9; e++) o += `<line x1="70" y1="${Y(10 ** e)}" x2="870" y2="${Y(10 ** e)}" stroke="var(--line)"/><text x="62" y="${Y(10 ** e) + 4}" font-size="12" text-anchor="end" fill="var(--mute)">${['', '10', '100', '1,000', '10,000', '100,000', '1 million', '10 million', '100 million', '1 billion'][e]}</text>`;
  for (let y = 2010; y <= 2030; y += 5) o += `<text x="${X(y)}" y="362" font-size="12" text-anchor="middle" fill="var(--mute)">${y}</text>`;
  o += `<text x="70" y="22" font-size="13" fill="var(--mute)">Physical qubits (log scale)</text>`;
  o += `<line x1="${X(2026.9)}" y1="${Y(5e5) + 12}" x2="${X(2026.9)}" y2="${Y(6100) - 4}" stroke="var(--warn)" stroke-width="2" stroke-dasharray="4 4" class="pt"/><text x="${X(2026.9) + 8}" y="${(Y(5e5) + Y(6100)) / 2 + 8}" font-size="13" font-weight="700" class="pt" style="fill:var(--warn)">the gap: about 80×</text>`;
  const line = (pts, col) => `<path class="draw" pathLength="1" d="M${pts.map(p => `${X(p[0])},${Y(p[1])}`).join('L')}" fill="none" stroke="${col}" stroke-width="3"/>` + pts.map((p, i) => `<g class="pt" style="transition-delay:${.3 + i * .25}s"><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5.5" fill="${col}"/><text x="${X(p[0]) + p[3]}" y="${Y(p[1]) + p[4]}" font-size="12.5" text-anchor="${p[5]}">${p[2]}</text></g>`).join('');
  o += line(need, 'var(--risk)') + line(built, 'var(--safe)');
  o += `<text x="${X(2011)}" y="114" font-size="13.5" font-weight="700" style="fill:var(--risk)">needed to break a key</text><text x="${X(2011)}" y="${Y(53) + 4}" font-size="13.5" font-weight="700" style="fill:var(--safe)">largest built</text>`;
  svg.innerHTML = o;
  if (reduced || !('IntersectionObserver' in window)) svg.classList.add('in');
  else new IntersectionObserver((es, ob) => es.forEach(e => { if (e.isIntersecting) { svg.classList.add('in'); ob.disconnect(); } }), { threshold: .4 }).observe(svg);
})();

/* ---------- Mosca's inequality ---------- */
(function mosca() {
  function draw() {
    const z = +$('moZ').value, b = +$('moB').value, m = +$('moM').value, tot = b + m, W = 25, pc = v => v / W * 100;
    $('moZv').textContent = z; $('moBv').textContent = b; $('moMv').textContent = m;
    const late = tot - z;
    const row = (lbl, left, w, col) => `<div class="mor"><span>${lbl}</span><div><i style="margin-left:${pc(left)}%;width:${pc(w)}%;background:${col}"></i></div></div>`;
    $('moOut').innerHTML = row('Until the machine', 0, z, 'var(--risk)') + row('Ship support', 0, b, 'var(--green)') + row('Users migrate', b, m, 'var(--safe)') +
      (late > 0 ? `<span class="chip r">Exposed for ${f2(late, 1)} years</span><p>Shipping and migrating take ${f2(tot, 1)} years, and the machine arrives in ${z}. Any key not moved by then can be taken.</p>`
        : `<span class="chip s">${f2(-late, 1)} years of margin</span><p>Everyone is moved ${f2(-late, 1)} years before the machine arrives, if the estimate of ${z} years is right.</p>`) +
      `<p class="small mute" style="margin-bottom:0">The top slider is the one nobody can set with confidence. The other two are the only ones a team controls.</p>`;
  }
  ['moZ', 'moB', 'moM'].forEach(id => on(id, 'input', draw)); draw();
})();

/* ---------- names ---------- */
quiz($('nmQuiz'), [
  { q: 'Kyber', a: 0, why: 'CRYSTALS-Kyber became ML-KEM (FIPS 203).' },
  { q: 'Dilithium', a: 1, why: 'CRYSTALS-Dilithium became ML-DSA (FIPS 204).' },
  { q: 'SPHINCS+', a: 2, why: 'SPHINCS+ became SLH-DSA (FIPS 205).' },
  { q: 'Falcon', a: 3, why: 'Falcon is becoming FN-DSA (FIPS 206, not final yet).' },
  { q: 'The one that is not a signature scheme', a: 0, why: 'ML-KEM agrees on a shared secret. It can\'t sign.' },
  { q: 'The one that is secure as long as its hash function is', a: 2, why: 'SLH-DSA uses nothing but hashes.' },
  { q: 'The one with the smallest signatures', a: 3, why: 'FN-DSA: 666 bytes at the smallest setting.' },
  { q: 'NIST\'s general-purpose default for signing', a: 1, why: 'ML-DSA.' },
], ['ML-KEM', 'ML-DSA', 'SLH-DSA', 'FN-DSA'], (first, n) => { $('nmOut').innerHTML = `<span class="chip s">Done</span> ${first} of ${n} right first time.`; solve('names'); });

/* ---------- lattice: walk to the pin ---------- */
(function walk() {
  const svg = $('lwSvg'); let pin, pos, path, mode, steps, goodDone = false, badSteps = 0, anim = 0;
  const basis = () => mode === 'good' ? LAT.GB : LAT.BB, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function draw(p = pos) {
    const B = basis(), goal = LAT.closest(pin), col = mode === 'good' ? 'var(--safe)' : 'var(--risk)';
    let o = LAT.latBase(mode, LAT.BB, 'w');
    ['a', 'b'].forEach((n, i) => o += `<text x="${B[i][0] * .55 + 1.2}" y="${-B[i][1] * .55 - 1}" font-size="3.2" font-weight="700" style="fill:${col}">${n}</text>`);
    o += `<circle cx="${goal[0]}" cy="${-goal[1]}" r="2" fill="none" stroke="var(--warn)" stroke-width=".55"><animate attributeName="r" values="1.7;2.4;1.7" dur="1.6s" repeatCount="indefinite"/></circle>` + LAT.cross(pin);
    o += `<polyline points="${[...path, p].map(q => `${q[0]},${-q[1]}`).join(' ')}" fill="none" stroke="${col}" stroke-width=".35" opacity=".7"/>`;
    o += `<circle cx="${p[0]}" cy="${-p[1]}" r="1.4" fill="${col}" stroke="var(--bg)" stroke-width=".4"/>`;
    svg.innerHTML = o;
  }
  function say() {
    const goal = LAT.closest(pin), at = d(pos, goal) < 1e-6, off = Math.abs(pos[0]) > 32 || Math.abs(pos[1]) > 32;
    let t;
    if (at && mode === 'good') { goodDone = true; t = `<span class="chip s">There</span> ${steps} step${steps === 1 ? '' : 's'} with the short basis. Each step moved you a little, so you could see where to go next. Now switch to the long basis and reach the same dot.`; }
    else if (at) { t = `<span class="chip s">There</span> You reached it with the long basis in ${steps} steps. In two dimensions that's possible with patience. In 1,000 dimensions it isn't.`; if (goodDone) solve('walk'); }
    else {
      t = `Step ${steps}. Marker at (${pos[0]}, ${pos[1]})${off ? ', <b>off the chart</b>' : ''}, ${f2(d(pos, pin), 1)} from the pin. The ringed dot is ${f2(d(goal, pin), 1)} from the pin.`;
      if (mode === 'bad' && badSteps >= 8) {
        if (!goodDone) t += '<br>Try the short basis first, to see how easy this is meant to be.';
        else { const k = LAT.coords(LAT.BB, goal).map(Math.round); t += `<br>Every step throws you clear across the grid. The combination that works is <b>${k[0]} × a and ${k[1]} × b</b>: ${Math.abs(k[0]) + Math.abs(k[1])} steps that almost cancel. Both bases reach the same dots. Only one of them tells you how to get to a particular one. <span class="chip r">that is the hard problem</span>`; solve('walk'); }
      }
    }
    $('lwOut').innerHTML = t;
  }
  function restart() { mode = $('lwMode').value; pos = [0, 0]; path = []; steps = 0; draw(); $('lwOut').textContent = 'Use the buttons to step. The ring marks the dot nearest the pin.'; }
  function newPin() { do pin = [rnd(28) - 14 + Math.random(), rnd(28) - 14 + Math.random()]; while (d(LAT.closest(pin), [0, 0]) < 6); restart(); }
  document.querySelectorAll('[data-lw]').forEach(b => b.addEventListener('click', () => {
    const [i, s] = b.dataset.lw.split(',').map(Number), B = basis(), from = pos, to = [pos[0] + s * B[i][0], pos[1] + s * B[i][1]], id = ++anim;
    path.push(from); pos = to; steps++; if (mode === 'bad') badSteps++;
    tween(300, t => { if (id === anim) draw([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]); }); say();
  }));
  on('lwMode', 'input', restart); on('lwNew', 'click', newPin); on('scramble', 'click', () => restart()); newPin();
})();

/* ---------- LWE: clean, then noisy ---------- */
(function lwe() {
  let clean = false, noisy = false;
  on('lweSolve', 'click', () => {            // runs after the solver in toys.js has written its result
    const t = $('lweOut').textContent, nz = $('lweNoise').checked;
    if (!nz && t.includes('recovered')) clean = true; if (nz && t.includes('wrong')) noisy = true;
    if (clean && noisy) solve('lwe');
    else $('lweOut').insertAdjacentHTML('beforeend', `<br><span class="small mute">${clean ? 'Now tick "Add noise" and solve again.' : noisy ? 'Now untick "Add noise" and solve again.' : ''}</span>`);
  });
})();

/* ---------- ML-DSA: why signers throw attempts away ---------- */
(function mldsa() {
  const svg = $('mdSvg'), GAM = 20, BET = 5, NSIG = 10000, X = z => 40 + (z + 26) * (560 / 52); let s, sawLeak = false, anim = 0;
  function frame(zs, rej, final) {
    let o = '';
    [[1, 134, 'c = +1'], [-1, 278, 'c = −1']].forEach(([c, y0, lbl]) => {
      const h = new Map(); zs.forEach(([cc, z]) => { if (cc === c) h.set(z, (h.get(z) || 0) + 1); });
      const ks = [...h.keys()], range = final && ks.length ? `: lowest <tspan font-weight="700">${Math.min(...ks)}</tspan>, highest <tspan font-weight="700">${Math.max(...ks)}</tspan>` : '';
      o += `<line x1="30" y1="${y0}" x2="610" y2="${y0}" stroke="var(--line)"/><text x="34" y="${y0 - 100}" font-size="14"><tspan font-weight="700">${lbl}</tspan>${range}</text>`;
      for (let z = -20; z <= 20; z += 10) o += `<text x="${X(z)}" y="${y0 + 15}" font-size="12" text-anchor="middle" fill="var(--mute)">${z}</text>`;
      h.forEach((n, z) => o += `<rect x="${X(z) - 4.4}" y="${y0 - n * .45}" width="8.8" height="${n * .45}" fill="${rej ? 'var(--safe)' : 'var(--risk)'}"/>`);
      if (rej) [-15, 15].forEach(b => o += `<line x1="${X(b) + (b > 0 ? 5.5 : -5.5)}" y1="${y0 - 88}" x2="${X(b) + (b > 0 ? 5.5 : -5.5)}" y2="${y0}" stroke="var(--mute)" stroke-dasharray="4 4"/>`);
    });
    svg.innerHTML = o;
  }
  function run() {
    const rej = $('mdRej').checked, zs = []; let tries = 0;
    while (zs.length < NSIG) { tries++; const y = rnd(2 * GAM + 1) - GAM, c = Math.random() < .5 ? 1 : -1, z = y + c * s; if (rej && Math.abs(z) > GAM - BET) continue; zs.push([c, z]); }
    const id = ++anim; tween(900, t => { if (id === anim) frame(zs.slice(0, Math.ceil(zs.length * t)), rej, t === 1); });
    if (!rej) sawLeak = true;
    $('mdOut').innerHTML = rej
      ? `10,000 signatures took <b>${nf(tries)}</b> attempts (${f2(tries / NSIG, 2)} each). Both blocks run from −15 to 15 whatever the secret is. <span class="chip s">nothing to read</span>`
      : `10,000 signatures from 10,000 attempts. The two blocks are the same shape, shifted apart by twice the secret. <span class="chip r">the edges leak s</span>`;
  }
  const fresh = () => { do s = rnd(11) - 5; while (!s); sawLeak = false; frame([], $('mdRej').checked); $('mdOut').textContent = 'A new secret s has been chosen, somewhere from −5 to 5.'; $('mdGame').textContent = ''; };
  on('mdGo', 'click', run); on('mdNew', 'click', fresh); on('mdRej', 'input', run);
  on('mdCheck', 'click', () => {
    const g = Math.round(+$('mdGuess').value);
    if (!sawLeak) { $('mdGame').textContent = 'Untick the discard rule and sign some messages first. With the rule on there is nothing to read.'; return; }
    if (g === s) { $('mdGame').innerHTML = `<span class="chip r">Secret recovered</span> s = ${s}. In the real scheme s is a vector of small polynomials, and the same shift shows up in every coefficient. Now tick the rule and sign again.`; solve('mldsa'); }
    else $('mdGame').textContent = 'Not it. In the c = +1 chart, the lowest value is s − 20 and the highest is s + 20.';
  });
  fresh(); run();   // start with the rule on, as ML-DSA does, so the figure is not empty on load
})();

/* ---------- ML-KEM: one bit through noise ---------- */
(function mlkem() {
  const Q = 97, n = 4, HALF = 48, md = a => ((a % Q) + Q) % Q, cen = a => { a = md(a); return a > Q / 2 ? a - Q : a; };
  const small = e => rnd(2 * e + 1) - e, vec = f => Array.from({ length: n }, f), dotp = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
  const keygen = eta => { const A = vec(() => vec(() => rnd(Q))), s = vec(() => small(2)); return { A, s, t: A.map(r => md(dotp(r, s) + small(eta))) }; };
  const enc = (K, m, eta) => { const r = vec(() => small(1)); return { u: vec((_, j) => md(K.A.reduce((t, row, i) => t + row[j] * r[i], 0) + small(eta))), v: md(dotp(K.t, r) + small(eta) + m * HALF) }; };
  const dec = (K, ct) => md(ct.v - dotp(K.s, ct.u)), read = dd => Math.abs(cen(dd)) < Q / 4 ? 0 : 1;
  const svg = $('mkDial'), CX = 150, CY = 152, R = 112, at = (v, r = R) => [CX + r * Math.sin(2 * Math.PI * v / Q), CY - r * Math.cos(2 * Math.PI * v / Q)];
  let K, eta, pts = [], anim = 0;
  function draw(moving) {
    let o = `<path d="M${CX - R},${CY} A${R},${R} 0 0 1 ${CX + R},${CY} Z" fill="var(--safe)" fill-opacity=".12"/><path d="M${CX - R},${CY} A${R},${R} 0 0 0 ${CX + R},${CY} Z" fill="var(--warn)" fill-opacity=".14"/>`;
    o += `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="var(--line)" stroke-width="2"/><line x1="${CX - R - 10}" y1="${CY}" x2="${CX + R + 10}" y2="${CY}" stroke="var(--mute)" stroke-dasharray="5 5"/>`;
    o += `<text x="${CX}" y="${CY - R - 10}" font-size="13" text-anchor="middle">0</text><text x="${CX}" y="${CY + R + 20}" font-size="13" text-anchor="middle">48</text><text x="${CX + R + 14}" y="${CY - 6}" font-size="12" fill="var(--mute)">24</text><text x="${CX - R - 14}" y="${CY - 6}" font-size="12" text-anchor="end" fill="var(--mute)">73</text>`;
    o += `<text x="${CX}" y="${CY - 36}" font-size="15" text-anchor="middle" font-weight="700">reads as 0</text><text x="${CX}" y="${CY + 46}" font-size="15" text-anchor="middle" font-weight="700">reads as 1</text>`;
    pts.forEach(p => { const [x, y] = at(p.d, R - 9 - (p.j || 0)); o += `<circle cx="${x}" cy="${y}" r="3.2" fill="${p.ok ? 'var(--safe)' : 'var(--risk)'}" opacity=".8"/>`; });
    if (moving) { const [x, y] = at(moving.v); o += `<circle cx="${x}" cy="${y}" r="8" fill="${moving.ok ? 'var(--safe)' : 'var(--risk)'}" stroke="var(--bg)" stroke-width="2"/>`; }
    const bad = pts.filter(p => !p.ok).length;
    o += `<text x="300" y="60" font-size="13">sent</text><text x="300" y="84" font-size="22" font-weight="700">${pts.length}</text><text x="300" y="124" font-size="13">read wrong</text><text x="300" y="148" font-size="22" font-weight="700" style="fill:${bad ? 'var(--risk)' : 'var(--ink)'}">${bad}</text>`;
    svg.innerHTML = o;
  }
  function setNoise() { eta = +$('kmNoise').value; $('kmNoiseV').textContent = eta ? `each error is between −${eta} and +${eta}` : 'none'; K = keygen(eta); pts = []; draw(); $('kmOut').innerHTML = eta ? 'New key pair made with this noise. Send some bits.' : 'With no noise the public key is t = A·s exactly: four equations in four unknowns, which anyone can solve for the private key. <span class="chip r">no security</span>'; }
  function send(m) {
    const ct = enc(K, m, eta), dd = dec(K, ct), ok = read(dd) === m, ideal = m * HALF, noise = cen(dd - ideal), id = ++anim;
    tween(600, t => { if (id === anim) draw({ v: ideal + noise * t, ok }); }, () => { if (id === anim) { pts.push({ d: dd, ok, j: 0 }); draw({ v: dd, ok }); } });
    $('kmOut').innerHTML = `Sent <b>${m}</b>. On the wire: u = (${ct.u.join(', ')}), v = ${ct.v}. Without the key those are five numbers that look random.<br>The receiver computes v − s·u = <b>${dd}</b>. That is ${Math.abs(noise)} away from ${ideal}, so it reads as <b>${read(dd)}</b>. ${ok ? '<span class="chip s">correct</span>' : '<span class="chip r">wrong bit</span>'}`;
  }
  on('kmNoise', 'input', setNoise); on('kmSend0', 'click', () => send(0)); on('kmSend1', 'click', () => send(1));
  on('kmMany', 'click', () => {
    ++anim; pts = []; for (let i = 0; i < 200; i++) { const m = rnd(2), dd = dec(K, enc(K, m, eta)); pts.push({ d: dd, ok: read(dd) === m, j: rnd(22) }); }
    draw(); const bad = pts.filter(p => !p.ok).length;
    $('kmOut').innerHTML = `200 bits sent. <b>${bad}</b> read wrong (${f2(bad / 2, 1)}%).` + (eta === 0 ? ' Perfect, and worthless: with no noise anyone can solve for the private key.' : bad ? ' The noise pushed those across the dashed line. Real parameters keep the noise small enough that this essentially never happens.' : ' Every point stayed on its own side of the dashed line.');
  });
  setNoise();

  /* the eavesdropper game uses its own key at a noise level that always decrypts */
  const host = $('kmGame'); let G, guesses, right;
  function start() {
    for (;;) { const K2 = keygen(2), cts = vec(() => 0).concat(vec(() => 0)).map(() => { const m = rnd(2); return { m, ct: enc(K2, m, 2) }; }); if (cts.every(c => read(dec(K2, c.ct)) === c.m)) { G = { K: K2, cts }; break; } }
    guesses = 0; right = 0;
    host.innerHTML = '<div id="kmP1">' + G.cts.map((c, i) => `<div class="q" data-i="${i}"><div class="mono">u = (${c.ct.u.join(', ')}), v = ${c.ct.v}</div><div class="a"><button type="button" data-b="0">0</button><button type="button" data-b="1">1</button></div><div class="why"></div></div>`).join('') + '</div><div id="kmP2"></div>';
    $('kmGameOut').textContent = 'No key yet. Guess each bit.';
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('#kmP1 button[data-b]'); if (!b) return;
    const row = b.closest('.q'), c = G.cts[+row.dataset.i], ok = +b.dataset.b === c.m;
    b.classList.add(ok ? 'ok' : 'no'); row.querySelectorAll('button').forEach(x => x.disabled = true); row.querySelector('.why').textContent = `It was ${c.m}.`;
    guesses++; if (ok) right++;
    if (guesses < G.cts.length) return;
    $('kmGameOut').innerHTML = `Without the key: <b>${right} of ${G.cts.length}</b>. Coin flips would average ${G.cts.length / 2}. Now the private key arrives: s = (${G.K.s.join(', ')}).`;
    quiz($('kmP2'), G.cts.map(c => { const dd = dec(G.K, c.ct); return { q: `<span class="mono">v − s·u = <b>${dd}</b></span> on a clock of 97`, a: c.m, why: `${dd} is ${Math.abs(cen(dd - c.m * HALF))} away from ${c.m * HALF}.`, hint: 'Near 0 (or 97) reads as 0. Near 48 reads as 1.' }; }), ['0', '1'],
      () => { $('kmGameOut').innerHTML = `<span class="chip s">Done</span> With the key: ${G.cts.length} of ${G.cts.length}. Without it: ${right} of ${G.cts.length}, which is guessing. The key turns each ciphertext into one number near 0 or near 48.`; solve('mlkem'); });
  });
  start();
})();

/* ---------- Falcon: the leak, with the basis hidden ---------- */
(function leak() {
  const svg = $('leakSvg'), CAND = [[[5, 1], [-1, 6]], [[5, 1], [4, 7]], [[-1, 6], [6, -5]]], NAME = ['A', 'B', 'C'];
  let secret = rnd(3), seenRound = false, revealed = false, anim = 0, last = [];
  const box = (B, sc = 1, cx = 0, cy = 0) => { const [a, b] = B, h = (p, q) => `${cx + (p * a[0] + q * b[0]) / 2 * sc},${cy - (p * a[1] + q * b[1]) / 2 * sc}`; return `${h(1, 1)} ${h(1, -1)} ${h(-1, -1)} ${h(-1, 1)}`; };
  function bell(c) {                          // bell-curve weights over nearby lattice points (cut off at distance² 200): the same for every basis. A model of the idea, not Falcon's sampler
    const w = []; let tot = 0;
    for (const p of LAT.LPTS) { const d2 = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; if (d2 < 200) { const x = Math.exp(-d2 / 26); w.push([p, x]); tot += x; } }
    let u = Math.random() * tot; for (const [p, x] of w) { u -= x; if (u <= 0) return p; } return w[w.length - 1][0];
  }
  function frame(pts, mode) {
    let o = `<line x1="-12" y1="0" x2="12" y2="0" stroke="var(--line)" stroke-width=".1"/><line x1="0" y1="-12" x2="0" y2="12" stroke="var(--line)" stroke-width=".1"/>`;
    pts.forEach(s => o += `<circle cx="${s[0]}" cy="${-s[1]}" r=".2" fill="${mode === 'round' ? 'var(--risk)' : 'var(--safe)'}" opacity=".75"/>`);
    if (revealed && mode === 'round') { o += `<polygon points="${box(CAND[secret])}" fill="none" stroke="var(--ink)" stroke-width=".18" stroke-dasharray=".5 .4"/>` + LAT.arrowDefs('lk', 'var(--ink)'); CAND[secret].forEach(v => o += `<line x1="0" y1="0" x2="${v[0]}" y2="${-v[1]}" stroke="var(--ink)" stroke-width=".25" marker-end="url(#lk)"/>`); }
    svg.innerHTML = o;
  }
  function run() {
    const mode = $('leakMode').value, pts = [];
    for (let i = 0; i < 600; i++) { const c = [Math.random() * 40 - 20, Math.random() * 40 - 20], v = mode === 'round' ? LAT.babai(CAND[secret], c) : bell(c); pts.push([c[0] - v[0], c[1] - v[1]]); }
    last = [pts, mode]; if (mode === 'round') seenRound = true;
    const id = ++anim; tween(1100, t => { if (id === anim) frame(pts.slice(0, Math.ceil(600 * t)), mode); });
    $('leakOut').innerHTML = mode === 'round'
      ? 'Each dot is one signature: the gap between a target and the point the signer chose. The dots fill a slanted box, and the box has the shape of the signer\'s secret basis. <span class="chip r">the key is leaking</span>'
      : 'The signatures form a round cloud. The same cloud comes out whichever basis the signer holds, so watching signatures tells an attacker nothing. <span class="chip s">no leak</span>';
  }
  $('leakPicks').innerHTML = CAND.map((B, i) => `<button type="button" data-i="${i}" aria-label="Basis ${NAME[i]}"><svg viewBox="0 0 70 70" width="70" height="70" aria-hidden="true">${LAT.arrowDefs('lp' + i, 'currentColor')}<polygon points="${box(B, 4.4, 35, 35)}" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.5"/></svg><br>Basis ${NAME[i]}</button>`).join('');
  on('leakPicks', 'click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i;
    if (!seenRound) { $('leakGame').textContent = 'Sign 600 messages in the "round in the secret basis" mode first, then compare the cloud with these shapes.'; return; }
    if (i !== secret) { $('leakGame').textContent = `Not ${NAME[i]}. Compare the slant of the cloud's edges with each shape.`; return; }
    revealed = true; if (last[1] === 'round') frame(...last);
    $('leakGame').innerHTML = `<span class="chip r">Private key identified</span> Basis ${NAME[i]}, from nothing but public signatures. Now switch to the bell-curve mode and sign again: all three bases would give the same round cloud.`; solve('leak');
  });
  on('leakGo', 'click', run); on('leakMode', 'input', run); run();
})();

/* ---------- Lamport: forge a third signature ---------- */
(function lamport() {
  function attempt(m) {
    const LK = window.LKget(), [r1, r2] = LK.rev; if (!r1 || !r2) return { err: 'Sign both messages above first.' };
    if (LK.msg.includes(m)) return { err: 'That message is already signed. Pick a new one.' };
    const diff = r1.filter((b, i) => b !== r2[i]).length;
    const b = window.lampBits(m), ok = b.every((v, i) => v === r1[i] || v === r2[i]), replay = b.every((v, i) => v === r1[i]) || b.every((v, i) => v === r2[i]);
    if (!replay && diff < 2) return { err: `Those two messages' hashes differ in only ${diff} bit${diff === 1 ? '' : 's'}, so no new hash value can be assembled from them yet. Change one of the messages above and sign both again.` };
    return { b, ok: ok && !replay, replay, need: b.map((v, i) => v === r1[i] ? 1 : v === r2[i] ? 2 : 0), diff };
  }
  function show(m, r, tries) {
    if (r.err) { $('lfOut').textContent = r.err; return; }
    const bits = `<b class="mono">${r.b.join('')}</b>`;
    if (r.ok) { $('lfOut').innerHTML = `${tries ? `Found after ${tries} tries. ` : ''}"${esc(m)}" hashes to ${bits}. Every secret it needs is already public: ${r.need.map((s, i) => `bit ${i + 1} from message ${s}`).join(', ')}. <span class="chip r">forged without the key</span><br><span class="small mute">That is why a one-time key must sign once. Everything else in this section is machinery for getting many one-time keys out of one public key.</span>`; solve('lamport'); }
    else if (r.replay) $('lfOut').innerHTML = `"${esc(m)}" hashes to ${bits}, the same 8 bits as a message that is already signed, so that signature is valid for it as it stands. That counts as a forgery, and it is easy here only because an 8-bit hash makes matching messages easy to find. Find one that needs secrets from <i>both</i> signatures.`;
    else $('lfOut').innerHTML = `"${esc(m)}" hashes to ${bits}. It needs a secret that hasn't been revealed at bit ${r.need.indexOf(0) + 1 || '?'}. About ${2 ** r.diff - 2} of the 256 possible hashes are forgeable right now. Try another, or let the search do it.`;
  }
  on('lfTry', 'click', () => { const m = $('lfIn').value.trim(); if (m) show(m, attempt(m)); });
  on('lfIn', 'keydown', e => { if (e.key === 'Enter') $('lfTry').click(); });
  on('lfAuto', 'click', () => { let r, m; for (let i = 1; i <= 2000; i++) { m = word() + rnd(1000); r = attempt(m); if (r.err || r.ok) { show(m, r, r.ok ? i : 0); return; } } show(m, r); });
})();

/* ---------- pack a block ---------- */
(function pack() {
  const SPACE = 65000, pq = window.SZ.filter(s => s.q);
  $('pkScheme').innerHTML = pq.map(s => `<option>${s.n}</option>`).join(''); $('pkScheme').value = 'ML-DSA-44';
  let guessed = false;
  function draw(animate) {
    const s = pq.find(x => x.n === $('pkScheme').value), per = s.sig + s.pk, fit = Math.floor(SPACE / per), g = Math.round(+$('pkGuess').value);
    $('pkStrip').innerHTML = `<div class="small mute">1,000 ECDSA transactions: 1,000 × 65 bytes</div><div class="pack ref"></div><div class="small mute">${s.n} in the same space: ${nf(per)} bytes each</div><div class="pack">${Array.from({ length: fit }, (_, i) => `<i style="width:${per / SPACE * 100}%;${animate ? `animation-delay:${i * 35}ms` : 'animation:none'}"></i>`).join('')}</div>`;
    $('pkOut').innerHTML = `<b>${fit}</b> fit${guessed ? ` (you guessed ${nf(g)})` : ''}. Each carries a ${nf(s.sig)}-byte signature and a ${nf(s.pk)}-byte public key: ${nf(per)} bytes, <b>${Math.round(per / 65)} times</b> an ECDSA signature.` + (s.pk < 100 ? ' The public key is tiny here; the signature is the whole cost.' : ` Store the public key once and the signature alone would be ${Math.round(s.sig / 65)} times.`);
  }
  on('pkGo', 'click', () => { if (!$('pkGuess').value) { $('pkOut').textContent = 'Type a guess first. It is more fun.'; return; } guessed = true; draw(true); solve('pack'); });
  on('pkScheme', 'input', () => { if (guessed) draw(true); });
  $('pkStrip').innerHTML = '<div class="small mute">1,000 ECDSA transactions: 1,000 × 65 bytes</div><div class="pack ref"></div>';
})();

/* ---------- STARK: smallest safe number of checks ---------- */
on('tgo', 'click', () => {
  const q = +$('tq').value, enc = $('tenc').checked, slip = .25 ** q;
  if (!enc) { $('tGame').textContent = 'Tick the stretching box. Without it, a cheater who fakes one row is caught by one check in 256, and no reasonable number of checks is enough.'; return; }
  if (q === 15) { $('tGame').innerHTML = '<span class="chip s">Exactly</span> 15 checks: each one catches the cheater three times in four, so the chance of surviving all 15 is (¼)¹⁵, about 1 in 1.07 billion. Each check costs a Merkle path in the proof, so real systems pick the number to hit a target like 2⁻¹⁰⁰ and no more.'; solve('stark'); }
  else $('tGame').textContent = q > 15 ? `${q} checks is safe, but more than needed, and every check makes the proof bigger. Find the smallest number that works.` : `With ${q} checks a cheater survives about 1 time in ${nf(1 / slip)}. Not enough.`;
});

/* ---------- glossary ---------- */
$('gloss').innerHTML = [
  ['Amplitude', 'The number a quantum state attaches to each possible outcome. Its size squared is the chance of that outcome. Unlike a probability it can be negative (in general it is a complex number), so amplitudes can cancel.'],
  ['Basis', 'A set of vectors whose whole-number combinations make up a lattice. Many bases describe the same lattice; short ones are useful, long ones aren\'t.'],
  ['BQP', 'The class of problems a quantum computer can solve in a reasonable time.'],
  ['Category (NIST)', 'A security level from 1 to 5, defined by comparison with breaking AES-128, SHA-256, AES-192, SHA-384 and AES-256.'],
  ['Discrete logarithm', 'Given G and k·G, find k. The problem behind ECDSA, Schnorr, BLS and elliptic-curve key exchange. Shor\'s algorithm solves it.'],
  ['ecrecover', 'The built-in EVM operation that computes the signer\'s address from an ECDSA signature. It is why sending a transaction reveals your public key.'],
  ['Fiat–Shamir', 'Turning an interactive proof into a signature by deriving the verifier\'s challenge from a hash.'],
  ['HashML-DSA', 'The pre-hash mode of ML-DSA: it signs a hash of the message with a marker in front. A signature made this way does not verify as plain ML-DSA, and the other way round.'],
  ['Hybrid', 'Using a classical and a post-quantum scheme together, so the result is safe if either one holds.'],
  ['KEM', 'Key encapsulation mechanism: one side uses the other\'s public key to produce a shared secret and a ciphertext that carries it.'],
  ['Lattice', 'A regular grid of points in many dimensions.'],
  ['leanSPHINCS', 'A hash-based signature proposed for Ethereum accounts. It has SLH-DSA\'s structure with Keccak and a one-time signature that is cheap to check, and it is meant to be aggregated into a proof and kept off chain. It is a research candidate and its parameters are not final.'],
  ['Logical qubit', 'An error-corrected qubit built from many noisy physical ones.'],
  ['LWE', 'Learning with errors: solving linear equations that have had small random errors added.'],
  ['Nonce', 'A number used once. Repeating one in ECDSA reveals the private key.'],
  ['NP', 'The class of problems whose answers can be checked quickly.'],
  ['Precompile', 'A contract built into the EVM that runs native code, used for cryptography that would be too slow in bytecode.'],
  ['Preimage, collision', 'A preimage is an input that hashes to a given output. A collision is any two inputs with the same hash. Collisions are much easier to find.'],
  ['Q-day', 'The day a quantum computer can break the public-key cryptography in use.'],
  ['Recovery value (v)', 'The third part of an Ethereum signature: one bit saying which of two possible nonce points the signer used. With it, anyone can compute the signer\'s public key from the signature.'],
  ['Rejection sampling', 'Discarding outputs that would leak the secret, and trying again. ML-DSA\'s "aborts".'],
  ['SHRINCS', 'An experimental hash-based signature for Bitcoin with two paths behind one public key: a small one that needs a count of used one-time keys, and a large one that doesn\'t.'],
  ['Stateful', 'A signer that must remember which one-time keys are spent (XMSS, LMS). SLH-DSA is stateless.'],
  ['Stateful signature', 'A signature scheme whose signer must remember something between signatures, usually which one-time keys are spent. XMSS, LMS and the small path of SHRINCS are stateful; SLH-DSA, ML-DSA and FN-DSA are not.'],
  ['Toffoli gate', 'A three-qubit gate. Counting them is the usual way to cost a quantum algorithm.'],
  ['WOTS+C', 'A one-time hash-chain signature with no checksum chains. The message digits must add up to a fixed target, and the signer searches for a counter that makes them.'],
  ['xpub', 'Extended public key: a public key plus a chain code, enough to derive the public key of every descendant reached by normal (non-hardened) steps.'],
  ['Zero-knowledge proof', 'A proof that a statement is true which reveals nothing else, such as the secret that makes it true.'],
].map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');

/* ---------- ML-DSA: one whole signature, with numbers ---------- */
(function toySig() {
  const X = window.LX, T = X.T, H = s => parseInt(C.sha256hex(s).slice(0, 4), 16), hx = n => n.toString(16).padStart(4, '0');
  const v = a => `(${a.map(n => String(n).replace('-', '−')).join(', ')})`, lim = T.gamma1 - T.beta;
  const tick = ok => ok ? '<span class="chip s">passes</span>' : '<span class="chip r">fails</span>';
  let key, real, sig, last, attempts, signedMsg, forged = false;
  const pub = () => ({ A: key.A, t: key.t });
  function drawKey() {
    $('tsKey').innerHTML = `<span class="chip r">private</span> s₁ = <b>${v(key.s1)}</b>, s₂ = <b>${v(key.s2)}</b><br><span class="small mute">Small numbers: each is −1, 0 or 1.</span><br>
      <span class="chip s">public</span> ρ = <b>${hx(key.rho)}</b>, which regenerates the table A:<br><span class="mono">${key.A.map(r => r.map(n => String(n).padStart(4, ' ')).join('').replace(/ /g, '&nbsp;')).join('<br>')}</span><br>
      <span class="chip s">public</span> t = A·s₁ + s₂ = <b>${v(key.t)}</b><br><span class="small mute">The public key is (ρ, t). The same seed gives the same key every time.</span>`;
  }
  function drawSig() {
    const rej = attempts.slice(0, -1).map((a, i) => `<span class="small mute">Attempt ${i + 1}: y = ${v(a.y)} ${a.why === 'z' ? `gave z = ${v(a.z)}, too close to the edge` : 'gave a w too close to a rounding boundary'}. Discarded and never shown.</span><br>`).join('');
    $('tsSig').innerHTML = `${rej}<b>1. Mask.</b> Random y = ${v(last.y)}<br><b>2. Commit.</b> w = A·y = ${v(last.w)}, high parts w₁ = ${v(last.w1)}<br>
      <b>3. Challenge.</b> c̃ = hash(message, w₁) = <b>${hx(last.ch)}</b>, which says c = ${last.c > 0 ? '+1' : '−1'}<br><b>4. Respond.</b> z = y + c·s₁ = <b>${v(last.z)}</b><br>
      <span class="chip s">signature</span> (c̃, z) = <b>(${hx(real.ch)}, ${v(real.z)})</b><br><span class="small mute">Only the challenge hash and the response are sent. y and w are thrown away. ML-DSA-44 sends 32 bytes of c̃, 1,024 numbers of z and a short hint, 2,420 bytes in all.</span>`;
  }
  function drawVer() {
    const msg = $('tsVmsg').value, r = X.verify(pub(), msg, sig, H), sameMsg = msg === signedMsg;
    const why = forged
      ? (r.ok ? 'This forgery got lucky. With three numbers on a clock of 257, a solution found by algebra happens to be small about once in 290 tries. At ML-DSA\'s sizes this strategy has no realistic chance. That is a statement about this one strategy; the case against cleverer ones is the <a href="#lattice">lattice section</a>.'
        : !r.sizeOk && r.hashOk ? 'The forger chose w first, hashed it to get c̃, then solved A·z = w + c·t with school algebra. The equations hold, so check 2 passes. But for that w and c the equation has exactly one solution, and it is far over the limit. All the forger can do is pick another w and hope. The signer starts from a small y and uses s₁, so z comes out small by construction.'
          : 'The forgery was made for a different message, so the hash no longer matches either.')
      : (r.ok ? `Why check 2 works: z = y + c·s₁ and t = A·s₁ + s₂, so A·z − c·t = A·y − c·s₂. That is the signer's w = ${v(last.w)} moved by at most 1 in each place. A move of 1 could tip a number over a rounding boundary, and the signer's second discard rule is there to prevent it: a signature is only released when no number sits that close to a boundary. So the high parts match, and the verifier has rebuilt w₁ without ever seeing y.`
        : sameMsg ? '' : 'z still fits and the verifier rebuilt the same w₁. But hashing it with a different message gives a different c̃. That hash is what ties a signature to its message.');
    $('tsVer').innerHTML = `The verifier holds the message, the public key (ρ, t) and a signature. It never sees s₁, s₂ or y.<br>
      Signature being checked: (c̃, z) = <b>(${hx(sig.ch)}, ${v(sig.z)})</b> ${forged ? '<span class="chip w">forged</span>' : '<span class="chip s">from the signer</span>'}<br>
      <b>Check 1: is z small?</b> Its largest entry is ${r.zmax} and the limit is ${lim}. ${tick(r.sizeOk)}<br>
      <b>Check 2: does the hash come out the same?</b> c̃ says c = ${r.c > 0 ? '+1' : '−1'}. A·z − c·t = ${v(r.wv)}, high parts ${v(r.w1)}. hash(message, ${v(r.w1)}) = <b>${hx(r.ch2)}</b> and the signature says <b>${hx(sig.ch)}</b>. ${tick(r.hashOk)}<br>
      ${r.ok ? '<span class="chip s">Signature accepted</span>' : '<span class="chip r">Signature rejected</span>'}<br><span class="small mute">${why}</span>`;
  }
  function sign() {
    const msg = $('tsMsg').value, out = X.sign(key, msg, H); attempts = out.attempts; last = attempts[attempts.length - 1]; real = sig = out.sig; forged = false; signedMsg = msg; $('tsVmsg').value = msg;
    drawSig(); drawVer();
  }
  function newKey() { key = X.keygen($('tsSeed').value, H); drawKey(); sign(); }
  on('tsSeed', 'input', newKey); on('tsMsg', 'input', sign); on('tsSign', 'click', sign); on('tsVmsg', 'input', drawVer);
  on('tsForge', 'click', () => { sig = X.forge(pub(), $('tsVmsg').value, H); forged = true; drawVer(); });
  on('tsReal', 'click', () => { sig = real; forged = false; drawVer(); });
  newKey();

  /* the challenge: four doctored or honest signatures, judged by the same verifier */
  const qk = X.keygen('correct horse', H), qp = { A: qk.A, t: qk.t }, m = 'pay bob 5', show = s => `<br><span class="mono" style="white-space:nowrap">(c̃, z) = (${hx(s.ch)}, ${v(s.z)})</span>`;
  let S, S2, F, Bz;
  for (; ;) {
    S = X.sign(qk, m, H).sig; S2 = X.sign(qk, m, H).sig; F = X.forge(qp, m, H);
    const i = rnd(3), d = S.z[i] < lim ? 1 : -1; Bz = { ch: S.ch, z: S.z.map((x, j) => j === i ? x + d : x), i, d };
    const b = X.verify(qp, m, Bz, H), f = X.verify(qp, m, F, H);
    if (S2.z.join() !== S.z.join() && !f.sizeOk && b.sizeOk && !b.hashOk && !X.verify(qp, 'pay bob 500', S, H).hashOk) break;
  }
  const items = [
    { q: `The signer signed "pay bob 5". On the way, the message was changed to "pay bob 500". ${show(S)}`, a: 1, why: 'z was not touched and is still small, so check 1 passes. The verifier rebuilds the same w₁ but hashes it with a different message, and c̃ no longer matches.' },
    { q: `A forger without the key picked w, then solved A·z = w + c·t exactly. ${show(F)}`, a: 0, why: 'The equations hold, so the hash would match. But this solution, found by algebra, is far over the limit. Knowing s₁ is what lets the signer stay under it on purpose.' },
    { q: `Someone ${Bz.d > 0 ? 'added 1 to' : 'subtracted 1 from'} the ${['first', 'second', 'third'][Bz.i]} number of z in a genuine signature. ${show(Bz)}`, a: 1, why: 'z is still small. But A·z moved by a whole column of A, the high parts changed, and the hash no longer matches.' },
    { q: `The signer signed "pay bob 5" a second time and got a different result. ${show(S2)}`, a: 2, why: 'Signing starts from a fresh random mask y, so one key and one message have many valid signatures.' },
  ].sort(() => Math.random() - .5);
  quiz($('tsQuiz'), items, ['z is too big', "The hash doesn't match", 'Nothing: it is valid'], (first, n) => { $('tsQuizOut').innerHTML = `<span class="chip s">Done</span> ${first} of ${n} right first time. Check 1 stopped the solution found by algebra, and check 2 stopped the changed message and the changed number.`; solve('sigcheck'); });
})();

/* ---------- real ML-DSA and Falcon byte layouts ---------- */
(function keyBytes() {
  // name, colour class, strength, meaning
  const F = {
    k: ['k', 'sec', 70, 'the private number'], pt: ['point', 'pub', 65, 'x-coordinate plus one sign bit'], r: ['r', 'sig', 85, ''], s: ['s', 'sig', 50, ''], v: ['v', 'etc', 60, ''],
    xi: ['seed ξ', 'sec', 70, 'the 32 random bytes everything else is derived from'], rho: ['ρ', 'seed', 70, 'a seed that regenerates the public table A'], K: ['K', 'sec', 45, 'a secret mixed into each signature\'s randomness'],
    tr: ['tr', 'etc', 55, 'a hash of the public key'], s1: ['s₁', 'sec', 80, 'small secret numbers, 3 bits each'], s2: ['s₂', 'sec', 55, 'small secret numbers, 3 bits each'], t0: ['t₀', 'sec', 30, 'the remainders from that division, each between −4,095 and 4,096: 13 bits per number'],
    t1: ['t₁', 'pub', 65, 'each of t\'s 1,024 numbers divided by 8,192 and rounded: 10 bits apiece'], ct: ['c̃', 'sig', 90, 'the challenge hash'], z: ['z', 'sig', 50, 'the response: 1,024 numbers of 18 bits each'],
    hint: ['hint', 'etc', 55, 'marks where a carry is needed, to make up for the t₀ that the public key leaves out'], hd: ['header', 'etc', 80, ''], f: ['f', 'sec', 80, ''], g: ['g', 'sec', 55, ''], FF: ['F', 'sec', 35, ''],
    h: ['h', 'pub', 65, ''], salt: ['salt', 'seed', 70, ''], sc: ['s₂ compressed, then padding', 'sig', 50, ''],
  };
  const GROUPS = [
    ['ECDSA on secp256k1, for scale', [['Private key', [['k', 32]]], ['Public key', [['pt', 33]]], ['Signature, with Ethereum\'s recovery byte', [['r', 32], ['s', 32], ['v', 1]]]]],
    ['ML-DSA-44', [['Private key, as a seed', [['xi', 32]]], ['Private key, expanded', [['rho', 32], ['K', 32], ['tr', 64], ['s1', 384], ['s2', 384], ['t0', 1664]]], ['Public key', [['rho', 32], ['t1', 1280]]], ['Signature', [['ct', 32], ['z', 2304], ['hint', 84]]]]],
    ['Falcon-512', [['Private key', [['hd', 1], ['f', 384], ['g', 384], ['FF', 512]]], ['Public key', [['hd', 1], ['h', 896]]], ['Signature, padded format', [['hd', 1], ['salt', 40], ['sc', 625]]]]],
  ];
  const cls = k => `kf kf-${F[k][1]}" style="--fs:${F[k][2]}%`, MAX = 2560;
  $('kbBars').innerHTML = GROUPS.map(([g, rows]) => `<p class="small"><b>${g}</b></p>` + rows.map(([lab, fs]) => {
    const tot = fs.reduce((a, f) => a + f[1], 0), parts = fs.map(([k, n]) => `${F[k][0]} ${nf(n)}`).join(' · ');
    return `<div class="kbr"><div>${lab} <span class="mute">${nf(tot)} B</span></div><div><div class="kbb" role="img" aria-label="${lab}, ${nf(tot)} bytes: ${parts}">${fs.map(([k, n]) => `<i class="${cls(k)};width:${n / MAX * 100}%" title="${F[k][0]}: ${nf(n)} bytes"></i>`).join('')}</div>${fs.length > 1 ? `<div class="kbc">${parts}</div>` : ''}</div></div>`;
  }).join('')).join('');
  const S = window.MLDSA_SAMPLE, bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const VIEW = { pk: [bytes(S.pk), [['rho', 32], ['t1', 1280]]], sig: [bytes(S.sig), [['ct', 32], ['z', 2304], ['hint', 84]]] };
  function draw() {
    const [b, fs] = VIEW[$('kbShow').value]; let o = 0;
    $('kbHex').innerHTML = fs.map(([k, n]) => { const part = Array.from(b.subarray(o, o + n), x => x.toString(16).padStart(2, '0')).join(' '); o += n; return `<span class="kf-${F[k][1]}" style="--hs:${Math.round(F[k][2] * .42)}%">${part}</span>`; }).join(' ');
    $('kbLegend').innerHTML = fs.map(([k, n]) => `<span><i class="${cls(k)}"></i><b>${F[k][0]}</b>, ${nf(n)} bytes: ${F[k][3]}</span>`).join('');
    $('kbHex').scrollTop = 0;
  }
  on('kbShow', 'input', draw); draw();
})();

/* ---------- a lattice in three dimensions ---------- */
(function lattice3d() {
  const X = window.LX, svg = $('l3Svg'), P = X.points3(24), v3 = a => `(${a.map(n => String(Math.round(n)).replace('-', '−')).join(', ')})`, lens = B => B.map(b => f2(X.len3(b), 1)).join(', ');
  let yaw = .7, pitch = .32, BB, shown, pin, busy = false, reducedIn = 0, drag = null, vis = false, raf = 0, dim = 3, K, privMax = 0, pubMin = 0, outcome = null;
  svg.innerHTML = LAT.arrowDefs('l3g', 'var(--safe)') + LAT.arrowDefs('l3b', 'var(--risk)') + `<g id="l3D">${P.map(() => '<circle fill="var(--ink)"/>').join('')}</g>`
    + '<line class="b" stroke="var(--risk)" stroke-width=".5" marker-end="url(#l3b)"/>'.repeat(3) + '<line class="g" stroke="var(--safe)" stroke-width=".65" marker-end="url(#l3g)"/>'.repeat(3)
    + '<line id="l3Lb" stroke="var(--risk)" stroke-width=".4" stroke-dasharray="1 .7"/><circle id="l3Rb" r="1.6" fill="none" stroke="var(--risk)" stroke-width=".6"/><line id="l3Lg" stroke="var(--safe)" stroke-width=".5"/><circle id="l3Rg" r="1.3" fill="none" stroke="var(--safe)" stroke-width=".7"/><path id="l3X" stroke="var(--ink)" stroke-width=".6"/>';
  const dots = [...svg.querySelectorAll('#l3D circle')], lb = [...svg.querySelectorAll('line.b')], lg = [...svg.querySelectorAll('line.g')];
  /* turn, tilt, then a mild perspective so near dots look bigger */
  function proj(p) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cp - z * sp, d = p[1] * sp + z * cp, k = 95 / (95 - d); return [x * k, -y * k, d]; }
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const line = (e, a, b) => { const p = proj(a), q = proj(b); set(e, { x1: p[0], y1: p[1], x2: q[0], y2: q[1] }); };
  function draw() {
    P.forEach((p, i) => { const q = proj(p), n = (q[2] + 24) / 48; set(dots[i], { cx: q[0], cy: q[1], r: .28 + .42 * n, opacity: .22 + .68 * n }); });
    shown.forEach((b, i) => line(lb[i], [0, 0, 0], b)); X.G3.forEach((b, i) => line(lg[i], [0, 0, 0], b));
    const g = X.babai3(X.G3, pin), b = X.babai3(BB, pin), x = proj(pin), pg = proj(g), pb = proj(b);
    line($('l3Lg'), pin, g); line($('l3Lb'), pin, b); set($('l3Rg'), { cx: pg[0], cy: pg[1] }); set($('l3Rb'), { cx: pb[0], cy: pb[1] });
    set($('l3X'), { d: `M${x[0] - 1.3},${x[1] - 1.3}L${x[0] + 1.3},${x[1] + 1.3}M${x[0] - 1.3},${x[1] + 1.3}L${x[0] + 1.3},${x[1] - 1.3}` });
  }
  function say() {
    const d = p => X.len3(p.map((x, i) => x - pin[i])), dt = d(X.closest3(pin)), dg = d(X.babai3(X.G3, pin)), db = d(X.babai3(BB, pin));
    $('l3Out').innerHTML = `Pin ✕ at ${v3(pin)}. The nearest dot is ${f2(dt)} away.<br>
      <span class="safe"><b>Short basis</b></span>, lengths ${lens(X.G3)}: lands ${f2(dg)} away ${dg - dt < 1e-6 ? '<span class="chip s">nearest</span>' : '<span class="chip w">close</span>'}<br>
      <span class="risk"><b>${reducedIn ? 'Public basis after the attack' : 'Long basis'}</b></span>, lengths ${lens(BB)}: lands ${f2(db)} away ${db - dt < 1e-6 ? `<span class="chip s">${reducedIn ? 'nearest' : 'lucky'}</span>` : db - dg < 1e-6 ? '<span class="chip w">close</span>' : `<span class="chip r">${f2(db / Math.max(dt, .01), 1)}× farther</span>`}
      ${reducedIn ? `<br><span class="small mute">Reduced in ${reducedIn} moves to ${BB.map(v3).join(', ')}: as short as the private basis. The line above shows how its rounding does for this pin. Now raise the dimensions and attack again.</span>` : '<br><span class="small mute">Both bases describe the same dots. The long one is the public key.</span>'}`;
  }
  const newPin = () => { pin = [0, 1, 2].map(() => (Math.random() - .5) * 18); draw(); say(); };
  const newBasis = () => { BB = X.scramble3(); shown = BB; reducedIn = 0; $('l3Red').disabled = false; draw(); say(); };
  function reduce() {
    if (busy || reducedIn) return; busy = true;
    const frames = [BB.map(r => r.slice())], work = BB.map(r => r.slice()); X.lll(work, .99, B => frames.push(B.map(r => r.slice())));
    let i = 0;
    (function next() {
      if (i === frames.length - 1) { BB = work; shown = BB; reducedIn = frames.length - 1; busy = false; $('l3Red').disabled = true; draw(); say(); return; }
      const a = frames[i], b = frames[++i];
      $('l3Out').textContent = `Move ${i} of ${frames.length - 1}: lengths ${lens(b)}`;
      tween(280, t => { shown = a.map((r, j) => r.map((x, k) => x + (b[j][k] - x) * t)); draw(); }, next);
    })();
  }
  /* ---- more than three dimensions: nothing to draw, so show how long each basis vector is ---- */
  const DIMS = [3, 10, 20, 40, 60, 80, 100], QN = 23, bars = $('l3Bars'), BW = 440, BH = 300, bl = 40, br = 10, bt = 28, bb = 38;
  const ly = v => bt + (1 - Math.log10(Math.max(v, 1)) / Math.log10(200)) * (BH - bt - bb), sortedLens = B => B.map(r => Math.hypot(...r)).sort((a, b) => a - b);
  function drawBars(L) {
    const w = (BW - bl - br) / L.length;
    bars.innerHTML = [1, 10, 100].map(v => `<line x1="${bl}" x2="${BW - br}" y1="${ly(v)}" y2="${ly(v)}" stroke="var(--line)"/><text x="${bl - 8}" y="${ly(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${v}</text>`).join('')
      + L.map((v, i) => `<rect x="${bl + i * w + w * .1}" y="${ly(v)}" width="${w * .8}" height="${BH - bb - ly(v)}" fill="var(--risk)" opacity="${v <= privMax + 1e-9 ? 1 : .5}"/>`).join('')
      + `<line x1="${bl}" x2="${BW - br}" y1="${ly(privMax)}" y2="${ly(privMax)}" stroke="var(--safe)" stroke-width="2" stroke-dasharray="6 4"/>`
      + `<text x="${BW - br - 4}" y="${ly(privMax) + 17}" text-anchor="end" font-size="13" font-weight="600" fill="var(--safe)" stroke="var(--panel)" stroke-width="3" paint-order="stroke">private key: up to ${f2(privMax, 1)} long</text>`
      + `<text x="${bl}" y="16" font-size="12.5" fill="var(--ink)">length of each vector (log scale)</text><text x="${(bl + BW - br) / 2}" y="${BH - 12}" text-anchor="middle" font-size="12.5" fill="var(--ink)">the ${L.length} public basis vectors, shortest first</text>`;
  }
  const sayN = extra => { $('l3Out').innerHTML = `${dim} dimensions can't be drawn, so each bar is one vector of the public basis and its height is that vector's length. The dashed line is the length of the private key's longest vector. The benchmark: does the attack end with a vector at least that short?<br>${extra}`; };
  function newLattice() {
    K = X.planted(dim / 2, QN); privMax = Math.max(...K.priv.map(r => Math.hypot(...r))); outcome = null; $('l3Red').disabled = false;
    const L = sortedLens(K.pub); pubMin = L[0]; drawBars(L);
    sayN(`Public basis: ${dim} vectors, the shortest ${f2(L[0], 1)} long. Private key: ${dim / 2} vectors, the longest ${f2(privMax, 1)}.`);
  }
  function reduceN() {
    if (busy || outcome) return; busy = true; $('l3Out').textContent = `Reducing a ${dim}-dimensional basis…`;
    setTimeout(() => {                                                        // let the message paint before the work starts
      const W = K.pub.map(r => r.slice()); let frames = [sortedLens(W)], stride = 1, moves = 0;
      // keep at most 160 snapshots however long the reduction runs: when full, drop every other one and sample half as often
      X.lll(W, .99, B => { if (++moves % stride) return; frames.push(sortedLens(B)); if (frames.length > 160) { frames = frames.filter((_, i) => i % 2 === 0); stride *= 2; } });
      const end = sortedLens(W); frames.push(end);
      tween(Math.min(3200, 600 + moves / 4), t => drawBars(frames[Math.round(t * (frames.length - 1))]), () => {
        const best = end[0], won = best <= privMax + 1e-9; outcome = won ? 'won' : 'lost'; busy = false; $('l3Red').disabled = true;
        sayN(`Reduced in ${nf(moves)} moves. The shortest vector it ended with is <b>${f2(best, 1)}</b> long, ${won
          ? `no longer than the private key's longest (${f2(privMax, 1)}). <span class="chip r">the attack reached private-key length</span><br><span class="small mute">That is this toy's benchmark. It is not the same as recovering the key. Try more dimensions.</span>`
          : `which is <b>${f2(best / privMax, 1)}×</b> the private key's longest (${f2(privMax, 1)}). <span class="chip s">the attack fell short</span><br><span class="small mute">${best >= pubMin - 1e-9 ? 'It ended with nothing shorter than the public basis started with. ' : ''}This run is finished. A different starting order or stronger reduction can do better; the strongest known methods cost exponentially more as their block size grows.</span>`}`);
      });
    });
  }
  function setDim(d) {
    if (busy) return; dim = d; const flat = d !== 3;
    svg.style.display = flat ? 'none' : ''; bars.style.display = flat ? '' : 'none'; $('l3Pin').style.display = $('l3SpinL').style.display = flat ? 'none' : '';
    $('l3New').textContent = flat ? 'New lattice' : 'New public basis';   // above 3D the button draws a fresh lattice and key, not another basis of the same one
    $('l3Dims').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === d));
    if (flat) newLattice(); else { newBasis(); kick(); }
  }
  $('l3Dims').innerHTML = DIMS.map(d => `<button type="button" data-d="${d}" aria-pressed="${d === 3}">${d}</button>`).join('');
  $('l3Dims').addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (b) setDim(+b.dataset.d); });
  on('l3Pin', 'click', () => { if (!busy) newPin(); }); on('l3New', 'click', () => { if (!busy) (dim === 3 ? newBasis : newLattice)(); }); on('l3Red', 'click', () => (dim === 3 ? reduce : reduceN)());
  svg.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; svg.setPointerCapture(e.pointerId); svg.style.cursor = 'grabbing'; });
  svg.addEventListener('pointermove', e => { if (!drag) return; yaw += (e.clientX - drag[0]) * .01; if (e.pointerType === 'mouse') pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - drag[1]) * .01)); drag = [e.clientX, e.clientY]; draw(); });
  const drop = () => { drag = null; svg.style.cursor = 'grab'; }; svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
  /* slow turn while on screen; off under reduced motion */
  if (reduced) $('l3Spin').checked = false;
  function spin() { raf = 0; if (!vis || dim !== 3 || !$('l3Spin').checked) return; if (!drag && !busy) { yaw += .0035; draw(); } raf = requestAnimationFrame(spin); }
  const kick = () => { if (!raf) raf = requestAnimationFrame(spin); };
  new IntersectionObserver(es => { vis = es[0].isIntersecting; kick(); }).observe(svg); on('l3Spin', 'input', kick);
  BB = X.scramble3(); shown = BB; newPin();
})();

/* ---------- the reduction attack against growing problems ---------- */
(function cliff() {
  const X = window.LX, SIZES = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40], TRIALS = 12, W = 640, Ht = 290, L = 58, R = 18, Tp = 40, B = 50;
  const x = n => L + (n - 4) / 36 * (W - L - R), y = p => Tp + (1 - p) * (Ht - Tp - B);
  let res = [], running = false;
  function draw(guess) {
    let o = [0, .5, 1].map(p => `<line x1="${L}" x2="${W - R}" y1="${y(p)}" y2="${y(p)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(p) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${p * 100}%</text>`).join('');
    o += [4, 10, 20, 30, 40].map(n => `<text x="${x(n)}" y="${Ht - B + 18}" text-anchor="middle" font-size="12" fill="var(--mute)">${n}</text>`).join('');
    o += `<text x="${(L + W - R) / 2}" y="${Ht - 8}" text-anchor="middle" font-size="12.5" fill="var(--ink)">unknowns (the lattice has twice as many dimensions, plus one)</text><text x="${L}" y="16" font-size="12.5" fill="var(--ink)">share of problems the attack solved</text>`;
    if (res.length > 1) o += `<path d="${res.map((r, i) => `${i ? 'L' : 'M'}${x(r.n)},${y(r.p)}`).join('')}" fill="none" stroke="var(--acc)" stroke-width="2"/>`;
    o += res.map((r, i) => `<circle ${i === res.length - 1 ? 'class="cl-pt" ' : ''}cx="${x(r.n)}" cy="${y(r.p)}" r="4.5" fill="${r.p >= .5 ? 'var(--risk)' : 'var(--safe)'}"><title>${r.n} unknowns: ${r.hits} of ${TRIALS} solved</title></circle>`).join('');
    if (guess >= 4 && guess <= 40) o += `<line x1="${x(guess)}" x2="${x(guess)}" y1="${Tp}" y2="${Ht - B}" stroke="var(--warn)" stroke-dasharray="4 3" stroke-width="1.5"/><text x="${x(guess) + (guess > 30 ? -6 : 6)}" y="${y(.72)}" text-anchor="${guess > 30 ? 'end' : 'start'}" font-size="12" font-weight="600" fill="var(--warn)" stroke="var(--panel)" stroke-width="5" paint-order="stroke">your guess</text>`;
    $('clSvg').innerHTML = o;
  }
  async function run() {
    if (running) return; const guess = Math.round(+$('clGuess').value);
    if (!$('clGuess').value || !(guess >= 1)) { $('clOut').textContent = 'Type a guess first.'; return; }
    running = true; res = []; draw(guess);
    for (const n of SIZES) {
      $('clOut').textContent = `Attacking ${n} unknowns, a ${2 * n + 1}-dimensional lattice…`;
      let hits = 0; for (let i = 0; i < TRIALS; i++) { hits += X.lweAttack(n, 2 * n, 97, 2).hit; if (i % 3 === 2) await new Promise(r => setTimeout(r)); }
      res.push({ n, hits, p: hits / TRIALS }); draw(guess);
    }
    const half = res.find(r => r.p < .5), zero = res.find((r, i) => res.slice(i).every(q => q.hits === 0)), firstMiss = res.findIndex(r => r.hits < TRIALS - 1), sure = res[(firstMiss < 0 ? res.length : firstMiss) - 1];
    $('clOut').innerHTML = `At the red points the attack solved at least half of the problems. ${sure ? `It solved at least ${TRIALS - 1} of ${TRIALS} at every size up to <b>${sure.n}</b> unknowns, ` : 'It missed more than one problem even at the smallest size, '}${half ? `first failed more often than it succeeded at <b>${half.n}</b>` : 'and never dropped below half'}${zero ? `, and solved none of the ${TRIALS} from <b>${zero.n}</b> up in this run` : ''}. You guessed ${nf(guess)}.
      <br><span class="small mute">The numbers move by a size or two between runs, because the problems are random. Each added unknown adds two dimensions.</span>`;
    running = false; solve('cliff');
  }
  on('clGo', 'click', run); draw(0);
})();
/* ---------- SHRINCS: a counted path and an uncounted fallback under one key ---------- */
(function shrincs() {
  // sizes follow the draft spec: 531 bytes of fixed parts, 16 per level of depth d, and an index of ceil(min(d, 64) / 8) bytes; 5,777 for the stateless path
  const N = 10, SL = 5777, X = k => 40 + k * 62, depth = q => Math.min(q, N - 1), size = q => { const d = depth(q); return 531 + 16 * d + Math.ceil(Math.min(d, 64) / 8); };
  const REF = [['ECDSA today', 65], ['Falcon-512', 666], ['ML-DSA-44', 2420], ['SHRINCS, uncounted path', SL], ['SLH-DSA-128s', 7856]];
  let S;
  function draw() {
    const q = S.last && S.last.mode === 'sf' ? S.last.q : 0, pq = Math.min(q - 1, N - 2);
    const line = (x1, y1, x2, y2, hot) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hot ? 'var(--green)' : 'var(--line)'}" stroke-width="${hot ? 3 : 1.5}"/>`;
    let o = '';
    for (let k = 0; k <= N - 2; k++) {
      o += line(X(k), 40, X(k + 1), 40, q && (k < pq || (q === N && k === N - 2)));
      o += line(X(k), 40, X(k), 112, q === k + 1);
    }
    for (let k = 0; k <= N - 2; k++) {
      const hot = q && k <= pq, sib = q && q <= N - 2 && k === q;
      o += `<circle cx="${X(k)}" cy="40" r="9" fill="${hot ? 'var(--green)' : sib ? 'var(--warn)' : 'var(--bg)'}" stroke="var(--line)" stroke-width="1.5"/>`;
    }
    for (let j = 1; j <= N; j++) {
      const x = X(Math.min(j, N) - 1), y = j === N ? 40 : 112, hot = q === j, sib = q && j !== q && (j < q || (q === N - 1 && j === N)), used = S.used.has(j);
      o += `<rect x="${x - 19}" y="${y - 13}" width="38" height="26" rx="6" fill="${hot ? 'var(--green)' : sib ? 'var(--warn)' : 'var(--bg)'}" stroke="${used ? 'var(--risk)' : 'var(--line)'}" stroke-width="${used ? 2.5 : 1.5}"/>`
        + `<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="13" font-weight="600" style="fill:${hot ? '#fff' : sib ? 'var(--bg)' : 'var(--ink)'}">${j}</text>`
        + `<text x="${x}" y="${j === N ? y - 20 : y + 30}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${size(j)} B</text>`;
    }
    o = `<g opacity="${S.lost && !S.last ? .5 : 1}">${o}</g><text x="31" y="20" font-size="12" style="fill:var(--mute)">root, part of the public key</text>`
      + `<text x="320" y="164" text-anchor="middle" font-size="12.5" style="fill:${S.lost ? 'var(--risk)' : 'var(--mute)'}">${S.lost ? 'Restored from backup: the keys are back, the count of spent ones is not' : 'Numbered boxes are one-time keys. A red outline means spent'}</text>`;
    $('shrSvg').innerHTML = o;
    const cur = S.last ? (S.last.mode === 'sf' ? size(S.last.q) : SL) : 0;
    $('shrMe').style.width = `${cur / 80}%`; $('shrMeV').textContent = cur ? `${nf(cur)} B` : '';
  }
  function say() {
    const L = S.last; let t;
    if (!L) t = S.lost ? 'The wallet was restored from its backup. It can rebuild every one-time key, and it has no way to know which ones were already used.' : 'No signature yet. The first will use one-time key 1.';
    else if (L.mode === 'sl') t = `Signed on the uncounted path: <b>${nf(SL)} bytes</b>, the same every time. ${L.why === 'lost' ? 'This is the only safe choice once the count is uncertain.' : 'The counted keys in this toy are all spent.'}`;
    else {
      const d = depth(L.q);
      t = `Signed with one-time key <b>${L.q}</b>, ${d} step${d > 1 ? 's' : ''} below the root. The signature carries the one-time signature and <b>${d} sibling hash${d > 1 ? 'es' : ''}</b> of 16 bytes (amber): <b>${nf(size(L.q))} bytes</b> in all.`;
      if (L.unsafe) t += L.reuse ? ' <span class="chip r">One-time key reused</span> Key 1 has now signed two different messages, which can give an observer enough to forge others, as in the Lamport toy at the top of this section. It must never happen.' : ' <span class="chip w">Lucky</span> Key 1 happened to be unused. The wallet had no way to know that.';
    }
    $('shrOut').innerHTML = t + `<br><span class="small mute">${S.used.size} of ${N} counted keys spent. The draft's lopsided tree goes up to 256.</span>`;
    $('shrUnsafe').style.display = S.lost ? '' : 'none';
  }
  const paint = () => { draw(); say(); };
  on('shrSign', 'click', () => {
    if (!S.lost && S.next <= N) { const q = S.next++; S.used.add(q); S.last = { mode: 'sf', q }; } else S.last = { mode: 'sl', why: S.lost ? 'lost' : 'spent' };
    paint();
  });
  on('shrRestore', 'click', () => { S.lost = true; S.last = null; paint(); });
  on('shrUnsafe', 'click', () => { const reuse = S.used.has(1); S.used.add(1); S.last = { mode: 'sf', q: 1, unsafe: true, reuse }; paint(); });
  on('shrNew', 'click', () => { S = { next: 1, used: new Set(), lost: false, last: null }; paint(); });
  $('shrBars').innerHTML = `<div class="me">This signature</div><div><i id="shrMe" style="width:0"></i></div><div class="n" id="shrMeV"></div>` + REF.map(([n, v]) => `<div>${n}</div><div><i style="width:${v / 80}%"></i></div><div class="n">${nf(v)} B</div>`).join('');
  $('shrNew').click();

  quiz($('shrQuiz'), [
    { q: 'A new wallet with a lopsided tree makes its first signature. Its counter lives in the phone\'s secure storage.', a: 0, why: 'The count is known: 548 bytes.' },
    { q: 'The phone is lost. The owner types the seed phrase into a new phone.', a: 1, why: 'The seed regenerates the keys and not the count. The draft says a signer whose counter is lost or uncertain must refuse the counted path.' },
    { q: 'The seed is typed into a second device, a laptop, while the phone keeps signing. What should the laptop make?', a: 1, why: 'The laptop can\'t know the phone\'s count, so it would reuse keys the phone has spent. Only the device holding the one trusted counter may use the counted path. A follow-up design called SHRIMPS is aimed at several devices.' },
    { q: 'The wallet reloads its counter from last night\'s cloud backup of the app.', a: 1, why: 'A backed-up counter can be older than the last signature. The draft says counters must not be backed up and restored.' },
    { q: 'A hardware wallet has made 40 counted signatures from a lopsided tree of 256 keys, and its counter has never left the device.', a: 0, why: 'The count is known and keys remain. Signature 41 is 1,193 bytes.' },
    { q: 'The app crashed while signing and can\'t tell whether the counter was saved.', a: 1, why: 'Uncertain counts as lost.' },
  ], ['Small counted signature', 'Large uncounted signature'], (first, n) => { $('shrQuizOut').innerHTML = `<span class="chip s">Done</span> ${first} of ${n} right first time. The rule is one line: if there is any doubt about the count, don't use it.`; solve('shrincs'); });
})();

/* ---------- ML-DSA variants: which signing choices a standard verifier notices ---------- */
(function variants() {
  const SZ = { 44: [1312, 2420], 65: [1952, 3309], 87: [2592, 4627] };
  // [select id, value a standard ML-DSA-44 verifier expects (null = it can't tell), what to say otherwise]
  const ROWS = [
    ['mvSet', '44', v => `ML-DSA-${v} keys and signatures are ${nf(SZ[v][0])} and ${nf(SZ[v][1])} bytes. An ML-DSA-44 verifier can't parse them.`],
    ['mvMode', 'pure', () => 'HashML-DSA signs the message\'s hash with a marker byte and the hash function\'s identifier in front, so a pure verifier derives a different challenge. Two HashML-DSA users also have to pick the same pre-hash.'],
    ['mvCtx', 'empty', () => 'The context string is part of what gets signed. Both sides have to use the same one.'],
    ['mvXof', 'shake', () => 'ML-DSA-ETH swaps SHAKE256 for a Keccak-based generator, which is cheaper to compute in contract code. The values derived by hashing come out different, so a FIPS 204 verifier rejects.'],
    ['mvRnd', null, v => v === 'hedged' ? 'Fresh randomness mixed with the key and message. This is the default.' : 'No fresh randomness: the same key and message always give the same signature. Easier to test, with less protection against fault attacks.'],
    ['mvMu', null, v => v === 'in' ? 'The signing module hashes the message itself.' : 'The message digest μ is computed outside the module, as some hardware requires. That moves the work and changes nothing about the signature.'],
  ];
  function paint() {
    let bad = 0;
    ROWS.forEach(([id, want, why]) => {
      const v = $(id).value, ok = want === null || v === want; if (!ok) bad++;
      $(id + 'S').innerHTML = want === null ? `<span class="chip">Verifier can't tell</span> ${why(v)}` : ok ? '<span class="chip s">Matches</span>' : `<span class="chip r">Mismatch</span> ${why(v)}`;
    });
    const [pk, sig] = SZ[$('mvSet').value], eth = $('mvXof').value === 'keccak';
    if (eth && (bad > 1)) { $('mvOut').innerHTML = '<span class="chip w">Not defined</span> The draft defines ML-DSA-ETH only at the ML-DSA-44 size, in pure mode, with no context string. Nobody has specified this combination, so there is no signature to check.'; return; }
    $('mvOut').innerHTML = `Public key ${nf(pk)} bytes and signature ${nf(sig)} bytes in the standard encoding. ${eth ? 'The proposed ML-DSA-ETH verifier takes the key expanded to 20,512 bytes. ' : ''}` + (bad ? `<span class="chip r">Rejected</span> ${bad} setting${bad > 1 ? 's' : ''} the verifier depends on ${bad > 1 ? 'differ' : 'differs'}.` : '<span class="chip s">Verifies</span> Every setting the verifier depends on matches.');
  }
  ROWS.forEach(([id]) => on(id, 'input', paint)); paint();

  quiz($('mvQuiz'), [
    { q: 'The signer\'s library uses hedged signing. The verifier\'s own library signs deterministically.', a: 0, why: 'Verification is the same for both.' },
    { q: 'The signer used HashML-DSA with SHA-512. The verifier calls plain ML-DSA verify on the same message.', a: 1, why: 'The two modes sign differently framed input. FIPS 204 keeps them apart on purpose.' },
    { q: 'The signer holds an ML-DSA-65 key. The contract calls an ML-DSA-44 verifier.', a: 1, why: 'Different sizes: 1,952 and 3,309 bytes against 1,312 and 2,420.' },
    { q: 'The signer\'s hardware module was handed the digest μ, computed by the host.', a: 0, why: 'Same signature format, same verifier.' },
    { q: 'The signer used a Keccak-based ML-DSA-ETH library. The verifier is a FIPS 204 library.', a: 1, why: 'The hashes inside differ, so the challenge does too.' },
    { q: 'The signer used a "Dilithium3" library from 2022. The verifier is ML-DSA-65.', a: 1, why: 'The final standard changed details from the competition version, so the two don\'t interoperate.' },
    { q: 'The signer set the context string to "my-app-v1". The verifier uses the default, empty one.', a: 1, why: 'The context is part of the signed input.' },
  ], ['Verifies', 'Rejected'], (first, n) => { $('mvQuizOut').innerHTML = `<span class="chip s">Done</span> ${first} of ${n} right first time. "We both use ML-DSA" is the start of the conversation: also agree on the parameter set, the mode and its pre-hash, the context and the hash inside.`; solve('mlvariants'); });
})();

/* ---------- WOTS+C: fix the digit sum and let the signer search for a counter ---------- */
(function grind() {
  const V = 8, MAX = 3 * V, X = i => 68 + i * 52, Y = p => 172 - p * 42;
  // eight base-4 digits from the first two bytes of SHA-256(message | counter)
  const digits = (msg, c) => { const h = C.sha256(`${msg}|${c}`), o = []; for (let i = 0; i < V; i++) o.push((h[i >> 2] >> (6 - 2 * (i & 3))) & 3); return o; };
  const sum = d => d.reduce((a, b) => a + b, 0);
  // the chance that v independent digits, each 0 to 3, add up to each possible total
  const pmf = v => { let p = [1]; for (let i = 0; i < v; i++) { const q = new Array(p.length + 3).fill(0); p.forEach((x, s) => { for (let d = 0; d < 4; d++) q[s + d] += x / 4; }); p = q; } return p; };
  const P8 = pmf(V), P64 = pmf(64);
  let S = { d: null, busy: false };
  const T = () => +$('wcT').value;
  function draw(d, forged = -1) {
    let o = `<text x="6" y="${Y(3) + 5}" font-size="14" style="fill:var(--mute)">public</text><text x="6" y="${Y(0) + 5}" font-size="14" style="fill:var(--mute)">secret</text>`;
    for (let i = 0; i < V; i++) {
      o += `<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(3)}" stroke="var(--line)" stroke-width="2"/>`;
      if (d) o += `<line x1="${X(i)}" y1="${Y(d[i])}" x2="${X(i)}" y2="${Y(3)}" stroke="var(--warn)" stroke-width="4"/>`;
      for (let p = 0; p < 4; p++) {
        const hot = d && p === d[i], up = d && p > d[i];
        o += `<circle cx="${X(i)}" cy="${Y(p)}" r="${hot ? 11 : 7}" fill="${hot ? (i === forged ? 'var(--risk)' : 'var(--green)') : up ? 'var(--warn)' : 'var(--bg)'}" stroke="var(--line)" stroke-width="1.5"/>`;
      }
      o += `<text x="${X(i)}" y="205" text-anchor="middle" font-size="16" font-weight="600" style="fill:${i === forged ? 'var(--risk)' : 'var(--ink)'}">${d ? d[i] : '·'}</text>`;
    }
    o += `<text x="${X(V - 1) + 26}" y="205" font-size="14" style="fill:var(--mute)">${d ? `sum ${sum(d)}` : ''}</text>`;
    const sv = $('wcSvg'); sv.innerHTML = o; sv.dataset.sum = d ? sum(d) : ''; sv.dataset.steps = d ? MAX - sum(d) : '';
  }
  function reset() {
    S = { d: null, busy: false }; draw(null); $('wcForge').disabled = true; $('wcTv').textContent = T();
    $('wcOut').innerHTML = `Target <b>${T()}</b>: the verifier will hash ${MAX - T()} steps, and the signer should expect about ${nf(1 / P8[T()])} tries. Press Grind.`;
  }
  function finish(c) {
    const d = digits($('wcMsg').value, c); S = { d, c, busy: false }; draw(d); $('wcForge').disabled = false; $('wcSvg').dataset.counter = c;
    $('wcOut').innerHTML = `Counter <b>${nf(c)}</b> works, after ${nf(c + 1)} ${c ? 'tries' : 'try'}: the digits add up to <b>${T()}</b>. The signature reveals the green value on each chain. The verifier hashes each one up to the top, <b>${MAX - T()} steps</b> in all (amber), and checks the sum.<br><span class="small mute">Random digits add up to 12 on average, which would leave the verifier 12 steps.</span>`;
  }
  on('wcGo', 'click', () => {
    if (S.busy) return; const msg = $('wcMsg').value, t = T(); let c = 0;
    const hit = () => sum(digits(msg, c)) === t;
    if (reduced) { while (!hit()) c++; finish(c); return; }
    S.busy = true; $('wcForge').disabled = true;
    (function step() {
      if ($('wcMsg').value !== msg || T() !== t) return;   // the reader changed the inputs mid-search; reset() has already run
      for (let k = 0, per = 5 + (c >> 5); k < per; k++) { if (hit()) { finish(c); return; } c++; }
      const d = digits(msg, c - 1); draw(d); $('wcOut').textContent = `Tried counter ${nf(c - 1)}: the digits add up to ${sum(d)}, not ${t}.`;
      requestAnimationFrame(step);
    })();
  });
  on('wcForge', 'click', () => {
    if (!S.d || S.busy) return; const open = S.d.map((x, i) => x < 3 ? i : -1).filter(i => i >= 0), i = open[rnd(open.length)], d = S.d.slice(); d[i]++;
    draw(d, i);
    $('wcOut').innerHTML = `The forger wants to sign a different message, one whose digit on chain ${i + 1} is ${d[i]} where the signed one had ${S.d[i]}. Hashing that chain one step up is easy. But those digits add up to <b>${sum(d)}</b>, and no valid message has digits that add up to anything but ${T()}. <span class="chip r">Rejected</span> A message that does add up to ${T()} with a higher digit here needs a lower digit somewhere else, which means undoing a hash.` + (T() >= 18 ? '' : '<br><span class="small mute">For the challenge, raise the target to 18 or more and grind again.</span>');
    if (T() >= 18) solve('grind');
  });
  on('wcT', 'input', reset); on('wcMsg', 'input', reset); reset();
  $('wcReal').textContent = nf(Math.round(1 / P64[128] / 100) * 100);
})();

/* ---------- leanSPHINCS: signatures in the block against one proof for all of them ---------- */
(function aggregate() {
  // 7,740-byte signature and 32-byte key (leanVM's current parameters), a 96-byte dependency (EIP-8288), and the 282.9 KiB proof leanVM reports for 500 signatures
  const SIG = 7740, PK = 32, DEP = 96, PROOF = Math.round(282.9 * 1024), even = Math.ceil(PROOF / (SIG + PK - DEP));
  const kb = b => b >= 1e6 ? `${f2(b / 1e6, 1)} MB` : `${nf(b / 1e3)} KB`;
  function paint() {
    const n = +$('agN').value, inl = n * (SIG + PK), agg = PROOF + n * DEP, mx = Math.max(inl, agg);
    $('agNv').textContent = nf(n);
    $('agInl').style.width = `${inl / mx * 100}%`; $('agAgg').style.width = `${agg / mx * 100}%`;
    $('agInlV').textContent = kb(inl); $('agAggV').textContent = kb(agg);
    $('agOut').innerHTML = inl <= agg ? `At ${nf(n)} signature${n > 1 ? 's' : ''} the proof is the bigger option. This figure holds it at the 283 KiB measured for 500 signatures.` : `One proof is <b>${f2(inl / agg, 1)}× smaller</b> than carrying ${nf(n)} signatures. Each signature keeps its 96-byte note.`;
  }
  on('agN', 'input', paint); paint();
  on('agGo', 'click', () => {
    const g = Math.round(+$('agGuess').value); if (!$('agGuess').value || g < 1) { $('agGameOut').textContent = 'Type a guess first.'; return; }
    $('agN').value = even; paint();
    $('agGameOut').innerHTML = `<b>${even}</b> signatures (you guessed ${nf(g)}): ${even} × 7,772 bytes is the first total above 289,690 + ${even} × 96. Below that, carrying them is cheaper, and the slider now sits on the crossover. Real proofs change size with the batch and the prover's settings. One client experiment measured crossovers from 17 to 35.`;
    solve('aggregate');
  });
})();

}
/* links into a folded Expert part open it */
const openTarget = () => { const d = document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true; };
addEventListener('hashchange', openTarget); openTarget();
if (new URLSearchParams(location.search).has('selfcheck')) document.head.append(Object.assign(document.createElement('script'), { src: 'test/selfcheck.js' }));
