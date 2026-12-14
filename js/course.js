// Keep one live copy of each experiment. Return it to its lesson on departure.
(() => {
  const byId = id => document.getElementById(id);
  const pages = [...document.querySelectorAll('#library, .part, .band')];
  const steps = [];
  const placeholder = new Option('Choose a step', '');
  placeholder.disabled = true;
  byId('jump').append(placeholder);
  let group, part;
  for (const page of pages) {
    if (page.matches('.part')) {
      part = page.querySelector('h2').textContent;
      const label = document.createElement('h2');
      label.textContent = part;
      byId('map').append(label);
      group = document.createElement('optgroup');
      group.label = part;
      byId('jump').append(group);
      byId('library').append(page);
    }
    let labs = [];
    for (const node of page.querySelectorAll('[data-exercise], .game')) {
      if (node.hasAttribute('data-exercise')) {
        const marker = document.createComment('experiment');
        node.before(marker);
        labs.push({ node, marker });
        continue;
      }
      const title = node.querySelector('.gh b').textContent;
      node.id = 'step-' + node.dataset.game;
      const hash = '#' + node.id;
      const number = String(steps.length + 1).padStart(2, '0');
      const link = document.createElement('a');
      link.href = hash;
      link.textContent = title;
      link.dataset.number = number;
      byId('map').append(link);
      const option = new Option(title, hash);
      group.append(option);
      const start = link.cloneNode();
      start.className = 'start';
      start.textContent = `Step ${number} · ${title} →`;
      node.before(start);
      node.hidden = true;
      steps.push({ game: node, title, hash, number, link, option, start, labs, page, part });
      labs = [];
    }
  }

  const done = step => step.game.classList.contains('done');
  const saved = sessionStep();
  let current = steps.find(s => s.hash === saved) || steps.find(s => !done(s)) || steps[0];
  function sessionStep() {
    try { return localStorage.getItem('shor-thing:step'); } catch { return null; }
  }
  function progress() {
    for (const step of steps) {
      const tick = done(step) ? '✓' : step.number;
      step.link.dataset.number = tick;
      step.link.classList.toggle('complete', done(step));
      step.option.textContent = `${tick}  ${step.title}`;
    }
    const remaining = steps.find(s => !done(s));
    byId('status').textContent = !remaining ? 'All steps solved!' : done(current) ? '✓ Solved' : '';
    const next = steps[steps.indexOf(current) + 1];
    byId('next').href = next?.hash || (remaining !== current && remaining?.hash) || '#library';
    byId('next').textContent = next ? 'Next step →' : remaining && remaining !== current ? 'Unsolved step →' : 'Lessons →';
  }

  function show() {
    const target = byId(location.hash.slice(1));
    const step = steps.find(s => s.hash === location.hash);
    const reading = !step && target?.closest('.band, #library');
    const previous = current;
    previous.game.hidden = true;
    previous.start.after(previous.game);
    for (const { node, marker } of previous.labs) marker.after(node);
    previous.link.removeAttribute('aria-current');
    for (const page of pages) page.hidden = !page.matches('.part') && page !== reading;
    byId('pager').hidden = byId('stage').hidden = !!reading;
    const read = byId('read');
    if (reading) {
      byId('position').textContent = 'Lessons';
      read.href = current.hash;
      read.textContent = `Return to step ${current.number} →`;
      byId('jump').value = '';
      document.title = reading.querySelector('h1,h2').textContent + ' · Shor Thing';
      if (target !== reading) {
        target.closest('details')?.setAttribute('open', '');
        target.scrollIntoView();
      } else window.scrollTo(0, 0);
      return;
    }
    current = step || current;
    const { game, number, part, page, title, link, hash, labs } = current;
    try { localStorage.setItem('shor-thing:step', hash); } catch { /* Storage is optional. */ }
    const index = steps.indexOf(current);
    byId('position').textContent = `Step ${number} / ${steps.length}`;
    read.href = '#' + page.id;
    read.textContent = 'Read lesson ↗';
    byId('jump').value = hash;
    byId('prev').hidden = !index;
    byId('prev').href = steps[index - 1]?.hash || '#library';
    link.setAttribute('aria-current', 'step');
    link.scrollIntoView({ block: 'nearest' });
    byId('stage').append(game);
    game.hidden = false;
    const heading = game.querySelector('.gh b');
    heading.setAttribute('role', 'heading');
    heading.setAttribute('aria-level', '1');
    heading.tabIndex = -1;
    game.querySelector('.gh').dataset.part = part;
    game.querySelector('p').after(...labs.map(lab => lab.node));
    document.title = `${title} · Shor Thing`;
    progress();
    window.scrollTo(0, 0);
    heading.focus({ preventScroll: true });
  }
  byId('jump').onchange = e => { location.hash = e.target.value; };
  document.addEventListener('progresschange', progress);
  window.addEventListener('hashchange', show);
  if (!location.hash) history.replaceState(null, '', current.hash);
  progress();
  show();
})();
