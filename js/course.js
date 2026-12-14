// Keep each experiment mounted in its step. Shared chapters move into the open step.
(() => {
  const byId = id => document.getElementById(id);
  const pages = [...document.querySelectorAll('#library, .part, .band')];
  const steps = [];
  const depth = byId('depth');
  const stage = byId('stage');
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
      page.hidden = true;
    }
    let labs = [];
    for (const node of page.querySelectorAll('[data-exercise], .game')) {
      if (node.hasAttribute('data-exercise')) {
        labs.push(node);
        continue;
      }
      const title = node.querySelector('h1').textContent;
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
      node.querySelector('.gh').dataset.part = part;
      const takeaway = node.querySelector('.takeaway');
      const prompt = node.querySelector('.task ~ p');
      prompt.after(...labs);
      node.append(takeaway);
      stage.append(node);
      steps.push({ game: node, title, hash, number, link, option, takeaway, page, group });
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
      step.takeaway.hidden = !done(step);
      const tick = done(step) ? '✓' : step.number;
      step.link.dataset.number = tick;
      step.link.classList.toggle('complete', done(step));
      step.option.textContent = `${tick}  ${step.title}`;
    }
    const remaining = steps.find(s => !done(s));
    byId('status').textContent = !remaining ? 'All steps solved!' : done(current) ? '✓ Solved' : '';
    const next = steps[steps.indexOf(current) + 1];
    byId('next').href = next?.hash || (remaining !== current && remaining?.hash) || '#library';
    byId('next').textContent = next ? 'Next step →' : remaining && remaining !== current ? 'Unsolved step →' : 'Resources →';
  }

  function show() {
    const target = byId(location.hash.slice(1));
    const page = target?.closest('.band');
    const related = steps.filter(s => s.page === page);
    const step = steps.find(s => s.hash === location.hash || s.game.contains(target));
    const resource = target === byId('library') || (page && !related.length);
    const read = byId('read');
    current.game.hidden = true;
    current.link.removeAttribute('aria-current');
    depth.open = false;
    for (const item of pages) item.hidden = true;
    byId('pager').hidden = stage.hidden = depth.hidden = !!resource;
    if (resource) {
      const section = page || target;
      section.hidden = false;
      byId('position').textContent = 'Resources';
      read.href = current.hash;
      read.textContent = `Return to step ${current.number} →`;
      byId('jump').value = '';
      document.title = section.querySelector('h1,h2').textContent + ' · Shor Thing';
      if (target === section) window.scrollTo(0, 0);
      else reveal(target);
      return;
    }
    // Original chapter and subsection URLs still open the relevant material inline.
    const sectionStep = page && [...page.querySelectorAll('.start')].find(a =>
      target.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING);
    const part = target?.closest('.part');
    current = step || (part && steps.find(s => s.group.label === part.querySelector('h2').textContent)) ||
      (page === current.page ? current : related.find(s => s.hash === sectionStep?.hash) || related[0]) || current;
    const { game, number, title, link, hash } = current;
    try { localStorage.setItem('shor-thing:step', hash); } catch { /* Storage is optional. */ }
    const index = steps.indexOf(current);
    byId('position').textContent = `Step ${number} / ${steps.length}`;
    read.href = '#more';
    read.textContent = 'Glossary';
    byId('jump').value = hash;
    byId('prev').hidden = !index;
    byId('prev').href = steps[index - 1]?.hash || '#library';
    link.setAttribute('aria-current', 'step');
    link.scrollIntoView({ block: 'nearest' });
    game.hidden = false;
    current.page.hidden = false;
    depth.append(current.page);
    byId('chapter').textContent = current.page.querySelector('h2').textContent.split(':')[0];
    document.title = `${title} · Shor Thing`;
    progress();
    if (page || target?.matches('.hint')) reveal(target);
    else {
      window.scrollTo(0, 0);
      game.querySelector('h1').focus({ preventScroll: true });
    }
  }
  function reveal(target) {
    for (let parent = target; parent; parent = parent.parentElement) {
      if (parent.matches('details')) parent.open = true;
    }
    target.scrollIntoView();
  }
  byId('jump').onchange = e => { location.hash = e.target.value; };
  document.addEventListener('progresschange', progress);
  window.addEventListener('hashchange', show);
  if (!location.hash) history.replaceState(null, '', current.hash);
  progress();
  show();
})();
