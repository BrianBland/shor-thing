/* In-page self-check. Open index.html?selfcheck and read the console: it plays every challenge and reports. */
(async () => {
  const $ = id => document.getElementById(id);
  // with reduced motion every animation completes synchronously, so the whole check can run without waiting
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, sleep = ms => still ? Promise.resolve() : new Promise(r => setTimeout(r, ms));
  const click = el => (typeof el === 'string' ? $(el) : el).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const set = (id, v) => { const e = $(id); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  const done = g => document.querySelector(`.game[data-game="${g}"]`).classList.contains('done');
  const fail = []; const check = (name, ok, extra = '') => { if (!ok) fail.push(name); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
  const answerQuiz = host => host.querySelectorAll('.q').forEach(row => row.querySelectorAll('button[data-j]').forEach(b => { if (!b.disabled) click(b); }));
  localStorage.removeItem('shor-thing:solved:v1');
  document.querySelectorAll('details').forEach(d => d.open = true);

  check('unsolved steps hide takeaways', [...document.querySelectorAll('.game:not(.done) .takeaway')].every(t => t.hidden));
  click('coStar'); for (let i = 0; i < 400 && !done('collide'); i++) { await sleep(50); if (i % 20 === 19) click('coRnd'); }
  check('collide', done('collide'), $('coOut').textContent.slice(0, 90));

  const target = window.ecTarget; let hit = 0;
  for (let k = 1; k <= 78 && !done('ecland'); k++) { set('kk', k); hit = k; }
  check('ecland', done('ecland') && window.CX.tmul(hit, [1, 28], 97).join() === target.join(), `k=${hit}`);

  const sig = [...$('nrList').querySelectorAll('button')], rs = sig.map(b => b.textContent.match(/r = (\d+)/)[1]);
  const dup = rs.findIndex((r, i) => rs.indexOf(r) !== i); click(sig[rs.indexOf(rs[dup])]); click($('nrList').querySelectorAll('button')[dup]);
  check('nonce', done('nonce'), $('nrOut').textContent.slice(0, 80));

  click(document.querySelector('[data-pub="c0"]')); await sleep(600);
  check('hd: one key without xpub takes one address', !done('hd') && /1 of 5/.test($('hdOut').textContent), $('hdOut').textContent.slice(0, 40));
  click('hdReset'); set('hdXpub', true); click(document.querySelector('[data-pub="c2"]')); await sleep(5000);
  check('hd', done('hd') && /5 of 5/.test($('hdOut').textContent));
  click('hdReset'); click(document.querySelector('[data-pub="m"]'));
  check('hd: master pub is not attackable', /can't see/.test($('hdOut').textContent));
  // Reset must cancel a propagation that is still animating (only observable when animations really run)
  if (!still) {
    click('hdReset'); set('hdXpub', true); click(document.querySelector('[data-pub="c2"]')); await sleep(500); click('hdReset'); await sleep(2500);
    check('hd: reset cancels a running attack', !$('hdSvg').innerHTML.includes('stroke-dasharray="7 4"') && /right now/.test($('hdOut').textContent), $('hdOut').textContent.slice(0, 60));
  }

  click('crack'); click('reuse'); check('brute force and nonce algebra', /Found k/.test($('crackOut').textContent) && /recovered/.test($('reuseOut').textContent));
  {
    // v, pure: over every key and nonce, exactly one candidate recovers the wallet's key, it is the signer's own R, and v means what the text says
    const C = window.CX, N = 79, P = 97, G = [1, 28], m = a => ((a % N) + N) % N; let sigs = 0, wrong = 0, high = 0;
    for (let d = 1; d < N; d++) { const Q = C.tmul(d, G, P).join(); for (let k = 1; k < N; k++) {
      const z = (3 * d + 5 * k) % N, R = C.tmul(k, G, P), r = R[0] % N, s = m(C.tinv(k, N) * (z + r * d)); if (!r || !s) continue; sigs++;
      const cs = window.ecRecover(r, s, z), hits = cs.filter(c => c.Q && c.Q.join() === Q);
      if (hits.length !== 1 || hits[0].R.join() !== R.join() || !cs.every(c => (c.v & 1) === (c.R[1] & 1) && (c.v > 1) === (c.R[0] >= N))) wrong++;
      if (hits[0] && hits[0].v > 1) high++;
    } }
    check('v: recovery finds exactly the signer\'s key', sigs > 5000 && wrong === 0 && high > 0, `${sigs} signatures, ${wrong} wrong, ${high} with v above 1`);
    // v, on the page: the v step 3 reports must select the wallet's key, and every other button must not
    let pageBad = 0, flips = 0;
    for (let k = 1; k < N; k++) {
      set('nonce', k); const S = window.ECSIG; if (!S) continue;
      const pressed = () => $('rvPick').querySelector('[aria-pressed="true"]');
      if (+pressed().dataset.v !== S.v || !new RegExp(`v = <b>${S.v}</b>`).test($('ecdsaOut').innerHTML) || !/the wallet's key/.test($('rvOut').textContent)) pageBad++;
      for (const b of $('rvPick').querySelectorAll('[aria-pressed="false"]')) { click(b); flips++; if (pressed() !== b || /the wallet's key/.test($('rvOut').textContent)) pageBad++; }
    }
    set('nonce', 33);
    check('v: the page starts on the signer\'s v and other values give other keys', pageBad === 0 && flips > 70, `${flips} flips, ${pageBad} wrong`);
  }
  {
    // throughput table: 1,000 tx/s × 0.2 s × 65 bytes = 13 KB per block, and the per-day column must not depend on block time
    const cell = (r, c) => $('tpsOut').querySelectorAll('tbody tr')[r].cells[c].textContent;
    set('tps', 3); set('btime', 200); const day = cell(0, 2);
    const at200 = cell(0, 1); set('btime', 2000); const at2000 = cell(0, 1), day2 = cell(0, 2); set('btime', 200);
    check('throughput: block time is read in milliseconds', at200 === '13.0 KB' && at2000 === '130.0 KB' && day === '5.6 GB' && day2 === day && /200 ms blocks/.test($('tpsOut').textContent), `${at200}, ${at2000}, ${day}`);
  }
  click('stPlay'); check('stack', $('stOut').textContent.includes('Wallet') && $('stTable').rows.length === 10);

  click('qbR'); click('qbH'); check('qubit: H gives 50/50', /\+0\.71.*\+0\.71/.test($('qbOut').textContent), $('qbOut').textContent.slice(0, 60));
  click('qbH'); check('qubit: H twice returns to 0', /0: \+1\.00/.test($('qbOut').textContent));
  click('qbH'); click('qbZ'); click('qbH'); check('qubit', done('qubit'));
  set('qbN', 300); check('qcount', /10/.test($('qbNOut').textContent));

  for (let i = 0; i < 40 && !done('period'); i++) { $('spR').value = window.SH.r; click('spGo'); if (!done('period')) click('shA'); }
  check('period', done('period'), $('spOut').textContent.slice(0, 80));
  for (let i = 0; i < 12; i++) click('shM'); check('shor measure', /Measured/.test($('shOut').textContent));
  {
    // the measurement probabilities must equal a brute-force Fourier transform, including when r does not divide Q
    set('shN', 21); const S = window.SH; for (let i = 0; i < 200 && S.Q % S.r === 0; i++) click('shA');   // need a period that does not divide Q
    const { Q, r, P } = S; let worst = 0, total = 0;
    for (let k = 0; k < Q; k++) {
      let p = 0;
      for (let x0 = 0; x0 < r; x0++) { let re = 0, im = 0; for (let x = x0; x < Q; x += r) { const t = 2 * Math.PI * k * x / Q; re += Math.cos(t); im += Math.sin(t); } p += (re * re + im * im) / (Q * Q); }
      worst = Math.max(worst, Math.abs(p - P[k])); total += P[k];
    }
    check('shor: probabilities match brute force', Q % r !== 0 && worst < 1e-9 && Math.abs(total - 1) < 1e-9, `N=21 r=${r} Q=${Q} worst=${worst.toExponential(1)}`);
    // k = 40 of 512 with a = 2 suggests 12, a multiple of the true period 6: it must be reduced, not reported as "21 x 1"
    S.a = 2; S.r = 6; S.P = new Float64Array(Q); S.P[40] = 1; click('shM');
    const out = $('shOut').textContent;
    check('shor: a multiple of the period is reduced', /r = 6\b/.test(out) && /21 = (3 × 7|7 × 3)/.test(out), out.slice(-60));
    click('shA');
  }
  click('ecqGo'); check('shor on curve', /Measured/.test($('ecqOut').textContent));

  for (let i = 0; i < 14; i++) click('grS'); check('grover', done('grover'));

  for (let j = 0; j < 5; j++) { click($('ccWhat').querySelectorAll('button')[j]); await sleep(60); } click($('ccWhat').querySelectorAll('button')[0]);
  click(document.querySelector('#ccSvg [data-k="latt"]')); check('classes dot', /Lattice/.test($('ccOut').textContent));
  answerQuiz($('ccGame')); check('classes', done('classes'));
  answerQuiz($('exQuiz')); check('exposed', done('exposed'));
  set('moZ', 3); check('mosca exposed', /Exposed/.test($('moOut').textContent)); set('moZ', 20); check('mosca margin', /margin/.test($('moOut').textContent));
  answerQuiz($('nmQuiz')); check('names', done('names'));

  const LAT = window.LAT, walkTo = () => { /* read the ringed goal off the SVG and step there using basis coordinates */
    const ring = document.querySelector('#lwSvg circle[stroke="var(--warn)"]'), goal = [+ring.getAttribute('cx'), -ring.getAttribute('cy')];
    const B = $('lwMode').value === 'good' ? LAT.GB : LAT.BB, k = LAT.coords(B, goal).map(Math.round);
    k.forEach((n, i) => { for (let s = 0; s < Math.abs(n); s++) click(document.querySelector(`[data-lw="${i},${Math.sign(n)}"]`)); });
  };
  walkTo(); check('walk: short basis reaches the goal', /There/.test($('lwOut').textContent), $('lwOut').textContent.slice(0, 40));
  set('lwMode', 'bad'); walkTo(); check('walk', done('walk'), $('lwOut').textContent.slice(0, 60));

  set('lweNoise', false); click('lweSolve'); const cleanOk = /recovered/.test($('lweOut').textContent);
  set('lweNoise', true); for (let i = 0; i < 6 && !done('lwe'); i++) { click('lweSolve'); if (!done('lwe')) { click('lweNew'); } }
  check('lwe', cleanOk && done('lwe'));

  const edges = () => [...$('mdSvg').textContent.matchAll(/lowest (-?\d+), highest (-?\d+)/g)].flatMap(m => [+m[1], +m[2]]);
  set('mdRej', false); await sleep(1100); const tx = edges();
  $('mdGuess').value = (tx[0] + tx[1]) / 2; click('mdCheck'); check('mldsa', done('mldsa'), `edges ${tx.join(',')}`);
  set('mdRej', true); await sleep(1100); const tr = edges();
  check('mldsa: rejection hides the secret', tr.join() === '-15,15,-15,15', tr.join());

  click('kmMany'); const wrong2 = +$('kmOut').textContent.match(/(\d+) read wrong/)[1];
  set('kmNoise', 12); click('kmMany'); const wrong12 = +$('kmOut').textContent.match(/(\d+) read wrong/)[1];
  check('mlkem: default noise decrypts, heavy noise fails', wrong2 === 0 && wrong12 > 0, `${wrong2} vs ${wrong12}`);
  document.querySelectorAll('#kmP1 .q').forEach(r => click(r.querySelector('button'))); answerQuiz($('kmP2')); check('mlkem', done('mlkem'), $('kmGameOut').textContent.slice(0, 60));

  click('fsign'); check('falcon sign valid', /valid|Valid|accept/i.test($('falOut').textContent), $('falOut').textContent.slice(-70));
  click('leakGo'); await sleep(50); for (const b of $('leakPicks').querySelectorAll('button')) if (!done('leak')) click(b);
  check('leak', done('leak'));

  for (let i = 0; i < 12 && !done('lamport'); i++) { $('lm2').value = 'vote no ' + i; click('ls1'); click('ls2'); click('lfAuto'); }
  check('lamport', done('lamport'), $('lfOut').textContent.slice(0, 70));
  // "already signed" is judged against what was signed, not against whatever is in the input boxes now
  $('lm1').value = 'vote yes'; $('lm2').value = 'vote no'; click('ls1'); click('ls2'); $('lm1').value = 'edited afterwards'; $('lfIn').value = 'vote yes'; click('lfTry');
  check('lamport: a signed message stays signed after its input is edited', /already signed/.test($('lfOut').textContent), $('lfOut').textContent.slice(0, 50));
  $('lfIn').value = 'edited afterwards'; click('lfTry');
  check('lamport: an unsigned message is not reported as signed', !/already signed/.test($('lfOut').textContent), $('lfOut').textContent.slice(0, 50));
  $('lm1').value = 'vote yes';
  set('wd', 9); click('mkNext'); click('spxGo'); check('winternitz/merkle/sphincs render', $('wOut').textContent.length > 20 && /leaf/.test($('mkOut').textContent) && $('spxOut').textContent.length > 20);

  $('pkGuess').value = 100; click('pkGo'); check('pack', done('pack') && /^17 fit/.test($('pkOut').textContent), $('pkOut').textContent.slice(0, 30));
  set('tenc', true); set('tq', 14); click('tgo'); const early = done('stark'); set('tq', 15); click('tgo'); check('stark', !early && done('stark'));
  click('trCheat'); click('friGo'); check('stark toys render', $('trOut').textContent.length > 10 && $('friOut').textContent.length > 10);

  // ---- lattice additions ----
  {
    const X = window.LX, H = t => parseInt(CX.sha256hex(t).slice(0, 4), 16), wait = ms => new Promise(r => setTimeout(r, ms));
    let sd = 12345; const rr = () => { sd |= 0; sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    // the toy scheme itself, on a fixed random stream: honest signatures verify with the public half only; tampering and algebra forgeries do not
    let good = 0, tam = 0, eqHolds = 0, small = 0; const N = 600;
    for (let i = 0; i < N; i++) {
      const k = X.keygen('k' + i % 25, H), pub = { A: k.A, t: k.t }, sg = X.sign(k, 'm' + i, H, rr).sig;
      good += X.verify(pub, 'm' + i, sg, H).ok; tam += X.verify(pub, 'm' + i + '!', sg, H).ok;
      const f = X.verify(pub, 'm' + i, X.forge(pub, 'm' + i, H, rr), H); eqHolds += f.hashOk; small += f.sizeOk;
    }
    check('toy ML-DSA: signatures verify, tampering fails, solved-for forgeries satisfy the equations but are not small', good === N && tam === 0 && eqHolds === N && small < 8, `${good}/${N} valid, ${tam} tampered accepted, ${eqHolds} equations hold, ${small} small`);
    const k1 = X.keygen('alice', H), k2 = X.keygen('alice', H), k3 = X.keygen('alicf', H);
    check('toy ML-DSA: one seed gives one key', JSON.stringify(k1) === JSON.stringify(k2) && k1.t.join() !== k3.t.join());

    // the worked-signature panel
    const ver = () => $('tsVer').textContent, sigOf = () => ver().match(/checked: \(c̃, z\) = \(([0-9a-f]{4}, \([^)]*\))\)/)[1];
    check('toy sig UI: the signer\'s signature is accepted', /Signature accepted/.test(ver()) && /from the signer/.test(ver()), ver().slice(-60));
    const keyText = $('tsKey').textContent; set('tsSeed', 'another seed'); const other = $('tsKey').textContent; set('tsSeed', 'correct horse');
    check('toy sig UI: the key depends only on the seed', other !== keyText && $('tsKey').textContent === keyText && /Signature accepted/.test(ver()));
    const seen = new Set(); for (let i = 0; i < 6; i++) { click('tsSign'); seen.add(sigOf()); if (!/Signature accepted/.test(ver())) seen.add('REJECTED'); }
    check('toy sig UI: signing again gives a different valid signature', seen.size > 1 && !seen.has('REJECTED'), `${seen.size} distinct`);
    set('tsVmsg', 'send 9 ETH to alice');
    check('toy sig UI: a changed message is rejected by the hash check', /Signature rejected/.test(ver()) && /limit is 19\. passes/.test(ver()) && /fails/.test(ver()), ver().slice(0, 0));
    set('tsVmsg', $('tsMsg').value); let caught = false; for (let i = 0; i < 6 && !caught; i++) { click('tsForge'); caught = /forged/.test(ver()) && /Signature rejected/.test(ver()) && /limit is 19\. fails/.test(ver()); }
    check('toy sig UI: a forgery made by solving the equations is rejected for size', caught, ver().slice(120, 260));
    click('tsReal'); check('toy sig UI: back to the real signature', /Signature accepted/.test(ver()));
    // the quiz's answer key must agree with the verifier: work out each row's verdict independently and click only that option
    const qk = X.keygen('correct horse', H), qp = { A: qk.A, t: qk.t }, verdicts = [];
    $('tsQuiz').querySelectorAll('.q').forEach(row => {
      const txt = row.firstElementChild.textContent, mm = txt.match(/\(c̃, z\) = \(([0-9a-f]{4}), \(([^)]*)\)\)/), sg = { ch: parseInt(mm[1], 16), z: mm[2].split(',').map(t => +t.trim().replace('−', '-')) };
      const r = X.verify(qp, /changed to "pay bob 500"/.test(txt) ? 'pay bob 500' : 'pay bob 5', sg, H), want = !r.sizeOk ? 'z is too big' : !r.hashOk ? "The hash doesn't match" : 'Nothing: it is valid', b = [...row.querySelectorAll('button[data-j]')].find(x => x.textContent === want);
      if (b) click(b); verdicts.push(b && b.classList.contains('ok') ? want.slice(0, 5) : 'KEY DISAGREES');
    });
    check('sigcheck: every answer in the key is what the verifier reports', done('sigcheck') && verdicts.slice().sort().join() === 'Nothi,The h,The h,z is ', verdicts.join());

    // real bytes
    const hexBytes = () => $('kbHex').textContent.trim().split(/\s+/);
    const pkB = hexBytes(); set('kbShow', 'sig'); const sgB = hexBytes(); set('kbShow', 'pk');
    check('real key bytes: 1,312-byte public key and 2,420-byte signature, fields add up', pkB.length === 1312 && pkB.slice(0, 4).join('') === 'd7b2b472' && sgB.length === 2420 && sgB.slice(0, 4).join('') === '21088807' && $('kbBars').querySelectorAll('.kbr').length === 10, `${pkB.length}, ${sgB.length}`);
    // the bytes on the page are the ones that were checked with OpenSSL (README: the sample key)
    const digest = h => CX.sha256hex(Uint8Array.from(h, x => parseInt(x, 16)));
    check('real key bytes: unchanged since they were verified with OpenSSL', digest(pkB) === '9f107644c1084526af3bc8098680b05499a2325a644e388fb4f970e058d19d46' && digest(sgB) === 'cd9eb5c8ff54d61b0596ef338bd84239d07f58db37daed1ab74aaac0309453e8');
    const sums = [...$('kbBars').querySelectorAll('.kbb')].map(b => b.getAttribute('aria-label').match(/, ([\d,]+) bytes: (.*)$/)).map(m => [+m[1].replace(/,/g, ''), m[2].split(' · ').reduce((a, t) => a + +t.match(/([\d,]+)$/)[1].replace(/,/g, ''), 0)]);
    check('real key bytes: every bar\'s fields sum to its total', sums.every(([a, b]) => a === b) && sums.map(x => x[0]).join() === '32,33,65,32,2560,1312,2420,1281,897,666', sums.map(x => x[0]).join());

    // Open the lesson before measuring its diagram.
    if (location.hash !== '#lattice') {
      const loaded = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }));
      location.hash = '#lattice';
      await loaded;
    }
    // 3D: the attack turns the long public basis into one as short as the private basis
    const lens = () => [...$('l3Out').textContent.matchAll(/lengths ([\d.]+), ([\d.]+), ([\d.]+)/g)].map(m => m.slice(1).map(Number).sort((a, b) => a - b).join());
    const before = lens(); click('l3Red'); for (let i = 0; i < 80 && !/as short as the private basis/.test($('l3Out').textContent); i++) await wait(100);
    const after = lens();
    check('3D lattice: reduction recovers a basis as short as the private one', before[0] === '5.1,5.2,6.2' && before[1] !== before[0] && after[1] === '5.1,5.2,6.2' && /Public basis after the attack/.test($('l3Out').textContent) && $('l3Red').disabled, `${before[1]} -> ${after[1]}`);
    click('l3New'); check('3D lattice: a new public basis is long again', lens()[1] !== '5.1,5.2,6.2' && !$('l3Red').disabled, lens()[1]);

    // more dimensions. First the behaviour, on two fixed lattices so that luck plays no part: the attack reaches private-key length at 20 dimensions and not at 100
    const fixed = (N, sd2) => {
      const g = () => { sd2 |= 0; sd2 = sd2 + 0x6D2B79F5 | 0; let t = Math.imul(sd2 ^ sd2 >>> 15, 1 | sd2); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const Kx = X.planted(N, 23, g), B = Kx.pub.map(r => r.slice()), len = v => Math.hypot(...v); X.lll(B);
      return { best: Math.min(...B.map(len)), target: Math.max(...Kx.priv.map(len)), start: Math.min(...Kx.pub.map(len)) };
    };
    const f20 = fixed(10, 2024), f100 = fixed(50, 2024);
    check('more dimensions: on fixed lattices the attack reaches private-key length at 20 and not at 100', f20.start > f20.target && f20.best <= f20.target && f100.start > f100.target && f100.best > f100.target, `ended at ${(f20.best / f20.target).toFixed(2)}× and ${(f100.best / f100.target).toFixed(2)}× the private length`);
    // then the widget, on whatever lattices it draws: its verdict has to agree with the two lengths it prints
    const dimBtn = d => [...$('l3Dims').querySelectorAll('button')].find(b => b.textContent === String(d));
    const attackAt = async d => { click(dimBtn(d)); const shown = $('l3Bars').querySelectorAll('rect').length, label = $('l3New').textContent; click('l3Red'); for (let i = 0; i < 600 && !/reached private-key length|fell short/.test($('l3Out').textContent); i++) await wait(100); return [$('l3Out').textContent, shown, label]; };
    const agrees = t => { const m = t.match(/ended with is ([\d.]+) long[\s\S]*?longest \(([\d.]+)\)/); return !!m && (Math.abs(m[1] - m[2]) < .06 || /reached private-key length/.test(t) === (+m[1] <= +m[2])); };
    const [lo, loBars, loLabel] = await attackAt(20), [hi, hiBars] = await attackAt(100);
    check('more dimensions: the widget\'s verdict agrees with the lengths it shows', agrees(lo) && agrees(hi) && loBars === 20 && hiBars === 100 && loLabel === 'New lattice' && $('l3Red').disabled, (hi.match(/ended with[\s\S]{0,70}/) || [''])[0]);
    click(dimBtn(3)); const tall = id => $(id).getBoundingClientRect().height;
    check('more dimensions: back to the 3D picture', tall('l3Svg') > 0 && tall('l3Bars') === 0 && tall('l3Pin') > 0 && $('l3New').textContent === 'New public basis' && /Pin/.test($('l3Out').textContent) && !$('l3Red').disabled);

    // the cliff: the attack always wins when small and never when large
    click('clGo'); check('cliff: asks for a guess first', /guess first/i.test($('clOut').textContent) && !done('cliff'));
    set('clGuess', 25); click('clGo'); for (let i = 0; i < 600 && !done('cliff'); i++) await wait(100);
    const pts = [...$('clSvg').querySelectorAll('circle title')].map(t => t.textContent.match(/^(\d+) unknowns: (\d+) of 12/).slice(1).map(Number));
    // small problems are solved nearly always (not always: the planted noise is not guaranteed to be the unique shortest vector) and large ones
    // almost never (about 1 in 100 at 36 unknowns), so the bounds leave room for luck
    check('cliff', done('cliff') && pts.length === 17 && pts[0][0] === 4 && pts.slice(0, 6).every(p => p[1] >= 9) && pts[16][0] === 40 && pts[16][1] <= 2 && pts.slice(-3).reduce((t, p) => t + p[1], 0) <= 6 && /You guessed 25/.test($('clOut').textContent), pts.map(p => p.join(':')).join(' '));
  }

    // SHRINCS: counted signatures grow by 16 bytes, a restore forces the large path, and restarting the count reuses a one-time key
    const answerWith = (host, truth) => [...host.querySelectorAll('.q')].forEach((row, n) => click(row.querySelector(`button[data-j="${truth[n]}"]`)));
    click('shrNew'); click('shrSign'); click('shrSign'); click('shrSign');
    const sh3 = $('shrOut').textContent, bar3 = $('shrMeV').textContent, amber3 = $('shrSvg').querySelectorAll('[fill="var(--warn)"]').length;
    // the index field grows from one byte to two at depth 9, and the last two keys share that depth
    for (let n = 4; n <= 9; n++) click('shrSign'); const bar9 = $('shrMeV').textContent; click('shrSign'); const bar10 = $('shrMeV').textContent; click('shrSign'); const spent = $('shrOut').textContent;
    click('shrNew'); click('shrSign'); click('shrSign'); click('shrSign');
    click('shrRestore'); const offered = $('shrUnsafe').style.display !== 'none'; click('shrSign'); const shSl = $('shrOut').textContent, barSl = $('shrMeV').textContent;
    click('shrUnsafe'); const shRe = $('shrOut').textContent;
    click('shrNew'); click('shrRestore'); click('shrUnsafe'); const shLucky = $('shrOut').textContent; click('shrNew');
    check('shrincs: sizes follow the draft\'s formula, a restore forces the large path, restarting reuses a key', /key 3,/.test(sh3) && /3 sibling hashes/.test(sh3) && bar3 === '580 B' && amber3 === 3 && bar9 === '677 B' && bar10 === '677 B' && /5,777 bytes/.test(spent) && /all spent/.test(spent) && offered && /5,777 bytes/.test(shSl) && barSl === '5,777 B' && /reused/.test(shRe) && /Lucky/.test(shLucky) && !/reused/.test(shLucky) && $('shrUnsafe').style.display === 'none', `${bar3}, ${amber3} siblings, 9th ${bar9}, 10th ${bar10}, then ${barSl}`);
    // the answers below are written out here, apart from the page's own key, so a wrong key on the page fails
    answerWith($('shrQuiz'), [0, 1, 1, 1, 0, 1]); check('shrincs quiz: the page\'s key is the right one', done('shrincs') && /6 of 6 right first time/.test($('shrQuizOut').textContent), $('shrQuizOut').textContent.slice(0, 40));

    // ML-DSA variants: a standard verifier notices four of the signer's six choices
    const mv = () => $('mvOut').textContent, starts = /Verifies/.test(mv()) && /1,312/.test(mv()) && /2,420/.test(mv());
    set('mvRnd', 'det'); set('mvMu', 'out'); const harmless = /Verifies/.test(mv()) && !/Mismatch/.test($('mvRndS').textContent + $('mvMuS').textContent);
    const breaks = [['mvSet', '65', '44'], ['mvMode', 'hash', 'pure'], ['mvCtx', 'app', 'empty'], ['mvXof', 'keccak', 'shake']].map(([id, bad, good]) => {
      set(id, bad); const r = /Rejected 1 setting/.test(mv()) && /Mismatch/.test($(id + 'S').textContent) && (id !== 'mvSet' || (/1,952/.test(mv()) && /3,309/.test(mv()))) && (id === 'mvXof') === /20,512/.test(mv());
      set(id, good); return r && /Verifies/.test(mv()) && /Matches/.test($(id + 'S').textContent);
    });
    // the Keccak variant is drafted for one size, pure mode and no context: anything else is reported as undefined, not as a rejected signature
    set('mvXof', 'keccak'); const undefinedCombos = [['mvSet', '87', '44'], ['mvMode', 'hash', 'pure'], ['mvCtx', 'app', 'empty']].map(([id, bad, good]) => { set(id, bad); const r = /Not defined/.test(mv()) && !/Rejected|Verifies|bytes/.test(mv()); set(id, good); return r && /Rejected 1 setting/.test(mv()); });
    set('mvXof', 'shake'); set('mvRnd', 'hedged'); set('mvMu', 'in');
    check('ml-dsa variants: four choices break verification and two do not', starts && harmless && breaks.every(Boolean) && undefinedCombos.every(Boolean) && /Verifies/.test(mv()), `harmless ${harmless}, breaking ${breaks.join()}, undefined ${undefinedCombos.join()}`);
    answerWith($('mvQuiz'), [0, 1, 1, 0, 1, 1, 1]); check('ml-dsa variants quiz: the page\'s key is the right one', done('mlvariants') && /7 of 7 right first time/.test($('mvQuizOut').textContent), $('mvQuizOut').textContent.slice(0, 40));

    // WOTS+C grinding. The digits are recomputed here from the counter the page reports, so a page that claimed a counter which misses the target would fail
    const grindAt = async t => { set('wcT', t); click('wcGo'); for (let n = 0; n < 900 && !/works/.test($('wcOut').textContent); n++) await sleep(40); const ds = $('wcSvg').dataset, hb = window.CX.sha256(`${$('wcMsg').value}|${ds.counter}`); return { sum: [...Array(8).keys()].reduce((a, i) => a + ((hb[i >> 2] >> (6 - 2 * (i & 3))) & 3), 0), shown: +ds.sum, steps: +ds.steps }; };
    const lowT = await grindAt(14); click('wcForge'); const lowSolved = done('grind'), lowForge = $('wcOut').textContent;
    const hiT = await grindAt(18), hiNote = $('wcOut').textContent; click('wcForge'); const hiForge = $('wcOut').textContent;
    check('grind: the counter found hits the target, a high target shrinks the verifier\'s work, a pushed chain is rejected', lowT.sum === 14 && lowT.shown === 14 && lowT.steps === 10 && !lowSolved && /Rejected/.test(lowForge) && hiT.sum === 18 && hiT.shown === 18 && hiT.steps === 6 && /6 steps/.test(hiNote) && /Rejected/.test(hiForge) && +$('wcSvg').dataset.sum === 19 && done('grind') && $('wcReal').textContent === '14,700', `targets 14 and 18 gave sums ${lowT.sum} and ${hiT.sum}, verifier steps ${lowT.steps} and ${hiT.steps}`);
    // aggregation: 37 carried signatures are still smaller than a proof, 38 are not (37 × 7,772 = 287,564 against 289,690 + 37 × 96 = 293,242; 38 gives 295,336 against 293,338)
    set('agN', 37); const a37 = $('agOut').textContent; set('agN', 38); const a38 = $('agOut').textContent; set('agN', 500);
    $('agGuess').value = 100; click('agGo');
    check('aggregate: one proof overtakes carried signatures at 38', /bigger option/.test(a37) && /smaller/.test(a38) && $('agN').value === '38' && /^38 signatures/.test($('agGameOut').textContent) && $('agGo').textContent === 'Reveal' && done('aggregate'), $('agGameOut').textContent.slice(0, 40));

  const games = document.querySelectorAll('.game').length, solved = document.querySelectorAll('.game.done').length;
  check('every challenge solvable', games === solved && $('score').textContent === `${games} / ${games}`, $('score').textContent);
  const links = [...document.querySelectorAll('#map a')];
  check('all steps marked solved', links.length === 24 && links.every(a => a.classList.contains('complete')));
  for (const link of links) {
    if (location.hash !== link.hash) {
      const changed = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }));
      link.click();
      await changed;
    }
    const visible = [...document.querySelectorAll('.game')].filter(g => g.getClientRects().length);
    const game = visible[0];
    check('inline lesson ' + link.hash, game?.querySelector('h1').textContent === link.textContent &&
      game.querySelector('.hint summary') && game.querySelector('.task') && !game.querySelector('.takeaway').hidden);
    const chapter = $('depth').querySelector('.band:not([hidden])');
    check('chapter ' + link.hash, !$('depth').open && chapter?.querySelector(`a[href="${link.hash}"]`));
    $('depth').open = true;
    check('chapter stays on step ' + link.hash, chapter?.getClientRects().length && game?.getClientRects().length);
    $('depth').open = false;
    check(link.hash, visible.length === 1 && visible[0].id === link.hash.slice(1) && $('jump').value === link.hash);
  }
  const empty = [...document.querySelectorAll('svg[id], [id$="Out"]')].filter(e => !e.innerHTML.trim()).map(e => e.id);
  check('nothing left blank', empty.length === 0, empty.join(','));
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id), dupIds = ids.filter((x, i) => ids.indexOf(x) !== i);
  const dangling = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(h => !$(h));
  check('ids unique, anchors resolve', !dupIds.length && !dangling.length, [...dupIds, ...dangling].join(','));
  console.log(fail.length ? `SELFCHECK FAILED: ${fail.join(', ')}` : 'SELFCHECK PASSED');
})().catch(e => console.log('SELFCHECK CRASHED ' + (e.stack || e)));
