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

  const games = document.querySelectorAll('.game').length, solved = document.querySelectorAll('.game.done').length;
  check('every challenge solvable', games === solved && $('score').textContent === `${games} / ${games}`, $('score').textContent);
  const empty = [...document.querySelectorAll('svg[id], [id$="Out"]')].filter(e => !e.innerHTML.trim()).map(e => e.id);
  check('nothing left blank', empty.length === 0, empty.join(','));
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id), dupIds = ids.filter((x, i) => ids.indexOf(x) !== i);
  const dangling = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(h => !$(h));
  check('ids unique, anchors resolve', !dupIds.length && !dangling.length, [...dupIds, ...dangling].join(','));
  console.log(fail.length ? `SELFCHECK FAILED: ${fail.join(', ')}` : 'SELFCHECK PASSED');
})().catch(e => console.log('SELFCHECK CRASHED ' + (e.stack || e)));
