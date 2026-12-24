(() => {
  'use strict';
  const { $, el, money, SCENES, scene, find, tile, photoOf } = window.Biais;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const HOLD = 5200;

  /* ---------- Opening photographs ---------- */
  const box = $('#scenes'), bar = $('#bar');
  const shows = SCENES.filter((s) => s.label);
  const slides = shows.map((s, i) => {
    const d = el('div', { className: 'scene' }, el('a', { href: s.href }, scene(s, i ? 'lazy' : 'eager')));
    d.hidden = i > 0; /* the opening photograph gets the whole connection to itself */
    box.append(d);
    return d;
  });
  const opening = slides[0].querySelector('img'), others = () => slides.forEach((d) => { d.hidden = false; });
  opening.fetchPriority = 'high';
  if (opening.complete && opening.naturalWidth) others(); else { opening.addEventListener('load', others, { once: true }); opening.addEventListener('error', others, { once: true }); }
  const names = shows.map((s, i) => { const b = el('button', { type: 'button', textContent: s.label }); b.onclick = () => turn(i); return b; });
  const PAUSE = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2h3v14H4zM11 2h3v14h-3z"/></svg>', PLAY = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z"/></svg>';
  const hold = el('button', { type: 'button', className: 'pause' });
  box.append(el('div', { className: 'scenes' }, ...names, ...(shows.length > 1 ? [hold] : [])));
  box.style.setProperty('--hold', HOLD + 'ms');
  const reel = film(box, shows.map((s, i) => ({ img: slides[i].querySelector('img'), mono: s.mono })));
  let now = 0, timer = 0, wanted = !calm.matches, inView = true;
  function run() {
    clearTimeout(timer);
    const go = wanted && inView && !document.hidden && shows.length > 1;
    box.classList.toggle('playing', go);
    hold.innerHTML = wanted ? PAUSE : PLAY;
    hold.setAttribute('aria-label', wanted ? 'Pause the photographs' : 'Play the photographs');
    if (go) timer = setTimeout(() => turn(now + 1), HOLD);
  }
  function turn(i) {
    now = i % shows.length; slides[now].hidden = false;
    slides.forEach((s, k) => s.classList.toggle('on', k === now));
    names.forEach((b, k) => { if (k === now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    reel?.go(now);
    slides[(now + 1) % shows.length].querySelector('img').loading = 'eager';
    tone(); run();
  }
  hold.onclick = () => { wanted = !wanted; run(); };
  document.addEventListener('visibilitychange', run);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }, { threshold: 0.3 }).observe(box);
  function tone() {
    const over = scrollY < box.offsetHeight - 36;
    bar.classList.toggle('past', !over);
  }
  addEventListener('scroll', tone, { passive: true });
  turn(0);

  /* ---------- The line-up ---------- */
  const walk = $('#walk');
  walk.append(...[['satin-slip-dress', 'espresso'], ['tuxedo', 'black'], ['draped-mini-dress', 'oxblood'], ['crossover-coat', 'camel'], ['velvet-gown', 'bottle'], ['wide-pleated-trouser', 'bone'], ['sequin-dress', 'bronze'], ['long-overcoat', 'ink'], ['biker-jacket', 'black'], ['tuxedo-dress', 'chalk'], ['silk-shirt', 'oxblood'], ['halter-jumpsuit', 'black'], ['suede-bomber', 'espresso'], ['twisted-jersey-dress', 'gold'], ['leather-trench', 'black'], ['satin-bias-skirt', 'champagne'], ['crepe-column-gown', 'chalk'], ['wide-wool-coat', 'camel'], ['double-breasted-jacket', 'espresso'], ['hooded-gown', 'bone']].map(([id, colour], i) => {
    const p = find(id), li = el('li', { className: i % 2 ? 'back' : '' }, el('a', { href: `shop.html#/p/${id}/${colour}`, draggable: false },
      el('img', { src: photoOf(p, colour), alt: `${p.name}, ${money(p.price)}`, draggable: false, loading: 'eager' })));
    li.piece = p;
    return li;
  }));
  /* whoever is nearest the pointer (or the middle, on a phone) gets the light */
  const crowd = $('#lineup'), folk = [...walk.children], who = $('#who');
  let aim = null, lit = null, was = 0, lean = 0, going = 0;
  function light() {
    const w = crowd.clientWidth, x = aim ?? w / 2, left = walk.scrollLeft;
    const at = folk.map((li) => { const mid = li.offsetLeft + li.offsetWidth / 2 - left, s = li.className.includes('back') ? (w / 2 - mid) * .16 : 0; li.style.setProperty('--shift', s + 'px'); return mid + s; });
    const best = folk[at.reduce((b, m, i) => Math.abs(m - x) < Math.abs(at[b] - x) ? i : b, 0)];
    crowd.style.setProperty('--x', x / w * 100 + '%');
    if (best !== lit) { lit?.classList.remove('lit'); (lit = best).classList.add('lit'); who.textContent = `${best.piece.name} ${money(best.piece.price)}`; }
    lean += ((left - was) * .35 - lean) * .25; was = left;
    walk.style.setProperty('--lean', Math.max(-14, Math.min(14, lean)).toFixed(2) + 'deg');
    going = Math.abs(lean) > .05 ? requestAnimationFrame(light) : 0;
  }
  const wake = () => { if (!going) going = requestAnimationFrame(light); };
  walk.addEventListener('scroll', wake, { passive: true });
  crowd.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { aim = e.clientX; wake(); } });
  crowd.addEventListener('pointerleave', () => { aim = null; wake(); });
  walk.addEventListener('focusin', (e) => { const li = e.target.closest('li'); if (li && e.target.matches(':focus-visible')) { walk.scrollLeft = li.offsetLeft + li.offsetWidth / 2 - crowd.clientWidth / 2; aim = null; wake(); } });
  addEventListener('resize', wake); addEventListener('load', () => { walk.scrollLeft = walk.scrollWidth * .12; wake(); });
  /* drag it with a mouse; touch and trackpads scroll on their own */
  let from = null, moved = 0;
  walk.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !e.button) { from = [e.clientX, walk.scrollLeft]; moved = 0; } });
  addEventListener('pointermove', (e) => { if (!from) return; moved = Math.abs(e.clientX - from[0]); if (moved > 5) walk.classList.add('drag'); walk.scrollLeft = from[1] - (e.clientX - from[0]); });
  addEventListener('pointerup', () => { from = null; setTimeout(() => walk.classList.remove('drag')); });
  walk.addEventListener('click', (e) => { if (moved > 5) { e.preventDefault(); moved = 0; } }, true);

  /* the light picks the piece, so a click opens the one that is lit */
  crowd.addEventListener('click', (e) => { if (e.target.closest('.walk') && lit && !e.defaultPrevented) { e.preventDefault(); location.href = lit.querySelector('a').href; } });

  /* ---------- Photographs that open a department ---------- */
  const door = (id, href, text) => { const s = SCENES.find((x) => x.id === id), a = el('a', { className: 'photo', href }, scene(s || { id: text.toLowerCase(), alt: '' }, 'lazy', !s), el('span', { textContent: text })); if (s) a.style.setProperty('--at', s.at); return [a]; };
  $('#doors').append(...door('stairs', 'shop.html#/women', 'Women'), ...door('bar', 'shop.html#/men', 'Men'));
  const close = SCENES.find((s) => s.id === 'close');
  if (close) { const a = el('a', { className: 'photo', href: close.href }, scene(close, 'lazy'), el('span', { textContent: 'Black' })); a.dataset.mono = '1'; $('#dark').append(a); }
  const bags = SCENES.find((s) => s.id === 'bags');
  if (bags) $('#bags').append(el('a', { className: 'photo', href: 'shop.html#/women/bags' }, scene(bags, 'lazy'), el('span', { textContent: 'Bags' })),
    el('ul', {}, ...[['hobo-bag', 'espresso'], ['bucket-bag', 'oxblood']].map(([id, colour]) => tile({ p: find(id), colour }))));
  document.querySelectorAll('.photo').forEach((a) => { const img = a.querySelector('img'); film(a, [{ img, mono: a.dataset.mono }]); });
})();
