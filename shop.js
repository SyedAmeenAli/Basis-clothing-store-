(() => {
  'use strict';
  const { $, el, money, COLOURS, PRODUCTS, find, frame, tile, FULL, SCENES, scene, sizePicker, sizeFor, oneSize, addFrom, hold, landing, takeTap, show, state, isSaved, toggleSaved } = window.Biais;
  const KINDS = ['Dresses', 'Coats', 'Jackets', 'Tailoring', 'Knitwear', 'Tops', 'Skirts', 'Trousers', 'Denim', 'Shoes', 'Bags', 'Accessories'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const filter = { who: '', kind: '', saved: false, colour: '', text: '', sort: '' };

  /* One tile per colour. First colours first, so a row is a cast, not a paint chart. */
  const LEAD = ['satin-slip-dress', 'tuxedo', 'draped-mini-dress', 'crossover-coat', 'sequin-dress', 'velvet-gown', 'crepe-column-gown', 'long-overcoat', 'hobo-bag', 'double-breasted-jacket', 'wide-pleated-trouser', 'halter-jumpsuit', 'leather-trench', 'wide-wool-coat', 'tuxedo-dress', 'satin-bias-skirt', 'twisted-jersey-dress', 'suede-bomber', 'patent-stiletto', 'biker-jacket', 'silk-shirt', 'bucket-bag', 'hooded-gown'];
  const place = (p, i) => LEAD.includes(p.id) ? LEAD.indexOf(p.id) : 30 + i;
  const TILES = PRODUCTS.flatMap((p, i) => p.colours.map((colour, c) => ({ p, colour, order: c * 100 + place(p, i) }))).sort((a, b) => a.order - b.order);
  const link = (p, colour) => `#/p/${p.id}/${colour}`;
  const label = (p, colour) => `${p.name}, ${COLOURS[colour][0].toLowerCase()}`;

  /* Campaign pictures break up the full list; each one opens its colour. */
  const mark = (who) => document.querySelectorAll('[data-who]').forEach((a) => { if (a.dataset.who === who) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const STORIES = ['espresso', 'black', 'bone', 'oxblood', 'bottle', 'bronze', 'gold'];
  const PHOTO = { espresso: 'sofa', oxblood: 'dinner', bottle: 'stairs', bone: 'morning', black: 'close', bronze: 'floor', gold: 'car' };
  const picture = (c) => scene({ id: SCENES.some((s) => s.id === PHOTO[c]) ? PHOTO[c] : c, alt: '' });
  const still = (c) => el('li', { className: 'still' }, el('a', { href: `#/colour/${c}` }, picture(c), el('span', { textContent: COLOURS[c][0] })));

  function drawList() {
    const { who, kind, saved, colour, text, sort } = filter;
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const base = TILES.filter(({ p, colour: c }) => (!who || p.who.toLowerCase() === who) && (!saved || isSaved(p.id, c)));
    const seen = base.filter(({ p, colour: c }) => (!kind || p.kind === kind) && (!colour || c === colour)
      && words.every((w) => `${p.name} ${p.kind} ${p.who} ${COLOURS[c][0]} ${p.text}`.toLowerCase().includes(w)));
    if (sort) seen.sort((a, b) => (a.p.price - b.p.price) * (sort === 'up' ? 1 : -1));

    const root = saved ? '#/saved' : who ? `#/${who}` : '#/all';
    $('#kinds').replaceChildren(...['', ...KINDS].filter((k) => !k || base.some(({ p }) => p.kind === k)).map((k) => {
      const a = el('a', { href: k ? `${root}/${k.toLowerCase()}` : root, textContent: k || (saved ? 'Saved' : 'Everything') });
      if (k === kind) a.setAttribute('aria-current', 'page');
      return a;
    }));
    const inKind = base.filter(({ p }) => !kind || p.kind === kind);
    $('#colour-filter').replaceChildren(...Object.entries(COLOURS).filter(([c]) => inKind.some((t) => t.colour === c)).map(([c, [name, hex]]) => {
      const b = el('button', { type: 'button', className: 'swatch', title: name });
      b.style.setProperty('--c', hex);
      b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', c === colour);
      b.onclick = () => { filter.colour = c === colour ? '' : c; swap(drawList); $(`#colour-filter [title="${name}"]`)?.focus(); };
      return b;
    }));
    mark(who);
    const title = saved ? 'Saved' : colour && !who && !kind ? COLOURS[colour][0] : who && kind ? `${who[0].toUpperCase()}${who.slice(1)}'s ${kind.toLowerCase()}` : who ? who[0].toUpperCase() + who.slice(1) : kind || 'Everything';
    $('#list-title').textContent = title; $('#list-title').classList.toggle('w', title[0] === 'W');
    const banner = STORIES.includes(colour) && !who && !kind && !saved && !words.length;
    $('#banner').replaceChildren(...(banner ? [picture(colour)] : []));
    if (banner) { const img = $('#banner img'); img.loading = 'eager'; film($('#banner'), [{ img, mono: colour === 'bone' || colour === 'black' }], 1100); }
    $('#list').classList.toggle('has-banner', banner);
    document.title = `${title}, Biais`;

    const items = seen.map(tile);
    items.slice(0, 8).forEach((t) => { const i = t.querySelector('.day img'); if (i) { i.loading = 'eager'; i.decoding = 'sync'; } });
    if (!kind && !saved && !colour && !words.length && !sort) {
      items.splice(8, 0, still(who === 'men' ? 'espresso' : who ? 'bottle' : 'black'));
      items.splice(who ? 17 : 21, 0, still('bone'));
      if (!who) { items.splice(34, 0, still('oxblood')); items.splice(47, 0, still('bottle')); }
    }
    $('#grid').replaceChildren(...items);
    $('#count').textContent = `${seen.length} ${seen.length === 1 ? 'piece' : 'pieces'}`;
    $('#empty').hidden = seen.length > 0;
    $('#empty-text').textContent = saved && !state.saved.length ? 'Nothing saved yet. Tap the bookmark on a piece to keep it here.' : 'No pieces match that.';
  }

  /* ---------- One piece ---------- */
  function drawProduct(p, colour) {
    document.title = `${p.name}, Biais`;
    const note = el('p', { className: 'note', role: 'status' });
    const sizes = el('div', {}, ...sizePicker(p, 'size-pick'));
    const buy = el('button', { type: 'button', className: 'solid', textContent: 'Add to bag' });
    const say = (t) => { buy.textContent = t; if (!calm.matches) buy.animate([{ color: 'transparent' }, {}], { duration: 500, easing: 'ease-out' }); };
    let told;
    buy.onclick = () => {
      addFrom($('.main-shot'), p, colour);
      note.textContent = oneSize(p) ? 'Added to your bag.' : `Added in ${sizeFor(p)}.`;
      say('Added'); clearTimeout(told); told = setTimeout(() => say('Add to bag'), 2200);
    };
    const keep = el('button', { type: 'button', className: 'text' });
    const drawKeep = () => { const on = isSaved(p.id, colour); keep.textContent = on ? 'Saved, remove it' : 'Save for later'; };
    keep.onclick = () => { toggleSaved(p.id, colour); drawKeep(); };
    drawKeep();
    const swatches = p.colours.map((c) => {
      const a = el('a', { href: link(p, c), className: 'swatch', title: COLOURS[c][0] });
      a.style.setProperty('--c', COLOURS[c][1]);
      a.setAttribute('aria-label', COLOURS[c][0]);
      if (c === colour) a.setAttribute('aria-current', 'true');
      return a;
    });
    const same = (o) => ({ p: o, colour: o.colours.includes(colour) ? colour : o.colours[0] });
    const worn = PRODUCTS.filter((o) => o.look === p.look && o !== p).map(same);
    const more = PRODUCTS.filter((o) => o.who === p.who && o.look !== p.look).sort((a, b) => (b.kind === p.kind) - (a.kind === p.kind)).slice(0, 4).map(same);
    const row = (title, tiles) => tiles.length ? [el('section', { className: 'more' }, el('h2', { className: title[0] === 'W' ? 'w' : '', textContent: title }), el('ul', { className: 'grid' }, ...tiles.map(tile)))] : [];
    const finder = el('button', { type: 'button', className: 'text', textContent: 'Find my size' });
    finder.dataset.open = 'size'; finder.hidden = p.kind === 'Shoes' || oneSize(p);
    const back = el('a', { href: listHash, className: 'text back', textContent: 'Back' });

    mark(p.who.toLowerCase());
    const main = frame(p, colour, p.view, 'night main-shot', p.thing ? label(p, colour) : `Model wearing the ${label(p, colour)}`);
    Object.assign(main.querySelector('img'), { loading: 'eager', decoding: 'sync' });
    $('#product').replaceChildren(
      el('div', { className: 'piece' },
        el('div', { className: 'shots' },
          main,
          frame(p, colour, p.close, 'night', ''), frame(p, colour, p.kind === 'Shoes' && !p.thing ? FULL : p.detail, 'day', '')),
        el('div', { className: 'about' }, back,
          el('h1', { className: p.name[0] === 'W' ? 'w' : '', textContent: p.name }), el('p', { className: 'price', textContent: money(p.price) }), el('p', { textContent: p.text }),
          el('div', { className: 'colours' }, el('p', { textContent: COLOURS[colour][0] }), el('div', { className: 'swatches' }, ...swatches)),
          oneSize(p) ? el('p', { className: 'quiet', textContent: 'One size' }) : el('fieldset', { className: 'sizes' }, el('legend', { textContent: p.kind === 'Shoes' ? 'EU size' : 'Size' }), sizes),
          finder, buy, keep, note)),
      ...row('Worn with', worn), ...row('More like this', more));
    redrawSizes = () => { if (!sizes.contains(document.activeElement)) sizes.replaceChildren(...sizePicker(p, 'size-pick')); };
  }
  let redrawSizes = () => {};

  addEventListener('biais:size', () => redrawSizes());

  /* ---------- Routes: #/women/dresses, #/saved, #/p/<piece>/<colour> ---------- */
  let listHash = '#/all', listY = 0, onProduct = false;
  let started = false; /* the first paint never waits for a transition */
  let turn = null;
  /* `from` is the picture on its way out, `to` finds where it lands */
  const swap = (fn, from = null, to = landing) => {
    if (!started || !document.startViewTransition || calm.matches || document.visibilityState !== 'visible') return fn();
    hold(from);
    const t = turn = document.startViewTransition(async () => {
      fn();
      const next = to() || null;
      hold(from && next);
      const img = next?.querySelector('img');
      if (img) await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 250))]);
    });
    t.ready.catch(() => {});
    t.finished.catch(() => {}).then(() => { if (turn === t) hold(null); });
  };
  let lastPiece = '', lastLink = '';
  function route() {
    const [a = '', b = '', c = ''] = location.hash.replace(/^#\/?/, '').split('/');
    const p = a === 'p' ? find(b) : null;
    if (!onProduct) listY = scrollY;
    const y = listY, cameBack = onProduct && !p && (location.hash || '#/all') === listHash;
    const tap = takeTap(), here = landing(), same = p && onProduct && lastPiece === p.id;
    const from = same || (onProduct && !p) ? here : tap, was = lastLink;
    onProduct = !!p; lastLink = location.hash;
    swap(() => {
      $('#list').hidden = !!p;
      $('#product').hidden = !p;
      if (p) {
        drawProduct(p, p.colours.includes(c) ? c : p.colours[0]);
        if (lastPiece !== p.id) scrollTo(0, 0); /* changing colour keeps your place */
        lastPiece = p.id;
        return;
      }
      lastPiece = '';
      listHash = location.hash || '#/all';
      filter.who = ['women', 'men'].includes(a) ? a : '';
      filter.saved = a === 'saved';
      const tone = a === 'colour' && COLOURS[b] ? b : '';
      filter.kind = KINDS.find((k) => k.toLowerCase() === b) || '';
      if (!cameBack || tone) filter.colour = tone;
      drawList();
      scrollTo(0, cameBack ? y : 0);
    }, from, () => landing() || (cameBack && $(`#grid a[href$="${was}"] .pair`)));
  }
  addEventListener('hashchange', route);
  $('#skip').onclick = (e) => { e.preventDefault(); $('#grid').focus(); };

  $('#search').addEventListener('input', (e) => { filter.text = e.target.value; drawList(); });
  $('#sort').onchange = (e) => { filter.sort = e.target.value; swap(drawList); };
  $('#clear').onclick = () => { filter.text = filter.colour = ''; $('#search').value = ''; if (location.hash === '#/all') swap(drawList); else location.hash = '#/all'; };

  const setZoom = (z) => {
    document.body.dataset.zoom = z;
    document.querySelectorAll('[data-zoom]').forEach((b) => { if (b.matches('button')) b.setAttribute('aria-pressed', b.dataset.zoom === z); });
    try { localStorage.setItem('biais-zoom', z); } catch { /* not saved in a private window */ }
  };
  let zoom = 'mid';
  try { zoom = localStorage.getItem('biais-zoom') || zoom; } catch { /* keep the default */ }
  setZoom(['near', 'mid', 'far'].includes(zoom) ? zoom : 'mid');
  document.querySelectorAll('#zoom button').forEach((b) => { b.onclick = () => swap(() => setZoom(b.dataset.zoom)); });

  addEventListener('biais:saved', () => { if (filter.saved && !onProduct) drawList(); });
  history.scrollRestoration = 'manual';
  route();
  started = true;
})();
