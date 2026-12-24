/* Shared by the runway and the shop: catalogue, bag, saved list, size finder.
   Bag, size and saved pieces are written to this browser as they change. */
window.Biais = (() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const money = (n) => '$' + n.toLocaleString('en-US');

  /* name, swatch, then the light and dark of the backdrop that colour is shot on */
  const COLOURS = {
    espresso: ['Espresso', '#4a2e22', '#6b4937', '#1d100a'], black: ['Black', '#17171a', '#9a4c1d', '#140805'], bone: ['Bone', '#d3ccbf', '#8f806c', '#1f1812'],
    oxblood: ['Oxblood', '#4d0914', '#5a0d18', '#150204'], chalk: ['Chalk', '#eae7e0', '#8c7c6a', '#1c1511'], champagne: ['Champagne', '#c4a884', '#8f7350', '#1f140b'],
    bronze: ['Bronze', '#8a5638', '#80523a', '#23110a'], camel: ['Camel', '#b28254', '#7d5330', '#1d0f06'], gold: ['Gold', '#a07832', '#8d6930', '#2a1905'], silver: ['Silver', '#a4a8ae', '#6f737b', '#111317'],
    charcoal: ['Charcoal', '#3b3d42', '#74503c', '#120b08'], ink: ['Ink', '#1b2440', '#35426a', '#0a0e1b'], bottle: ['Emerald', '#0c3e2e', '#1f4d3c', '#05150f'], scarlet: ['Scarlet', '#a80e1a', '#7a0d16', '#1f0306'],
  };

  /* look = photo number, colours[0] leads in the shop.
     view and close = [top, height] of the crop, as shares of the figure. */
  const FULL = [-0.09, 1.16];
  const P = (id, name, kind, who, price, look, colours, text, extra = {}) =>
    ({ id, name, kind, who, price, look, colours, text, view: FULL, close: [-0.03, 0.42], detail: [0.3, 0.3], ...extra });
  const PRODUCTS = [
    P('satin-slip-dress', 'Satin slip dress', 'Dresses', 'Women', 890, 1, ['espresso', 'black', 'oxblood', 'bottle', 'champagne'], 'Silk satin with a cowl neck and shoestring straps. It skims, then pools at the floor.'),
    P('crossover-coat', 'Crossover coat', 'Coats', 'Men', 1980, 8, ['camel', 'black', 'espresso', 'bone', 'scarlet'], 'Dense wool with one oversized lapel that crosses the whole body.'),
    P('crepe-column-gown', 'Crepe column gown', 'Dresses', 'Women', 1380, 3, ['chalk', 'black', 'espresso', 'oxblood'], 'High at the neck, long at the wrist, with a single diagonal seam from shoulder to hem.'),
    P('double-breasted-jacket', 'Double-breasted jacket', 'Tailoring', 'Women', 1290, 4, ['bone', 'charcoal', 'espresso', 'ink'], 'Very wide at the shoulder, very sure at the waist. Made to be worn with nothing under it.', { view: [-0.04, 0.62], close: [-0.02, 0.4], detail: [0.2, 0.28] }),
    P('leather-trench', 'Leather trench', 'Coats', 'Men', 2450, 2, ['black', 'espresso', 'bone'], 'Floor-length leather. Turn the collar up and pull the belt until it holds.'),
    P('twisted-jersey-dress', 'Twisted jersey dress', 'Dresses', 'Women', 1120, 5, ['gold', 'silver'], 'Liquid metallic jersey, twisted once at the waist so the light moves when you do.'),
    P('silk-shirt', 'Silk shirt', 'Tops', 'Men', 480, 6, ['oxblood', 'black', 'espresso', 'bone'], 'Heavy silk with too much sleeve. Leave the first three buttons alone.', { view: [-0.04, 0.6], detail: [0.14, 0.28] }),
    P('hooded-gown', 'Hooded gown', 'Dresses', 'Women', 1240, 7, ['bone', 'black', 'espresso', 'oxblood'], 'Matte jersey from the crown of the head to the floor.'),
    P('pooling-trouser', 'Pooling trouser', 'Trousers', 'Women', 560, 4, ['charcoal', 'espresso', 'ink'], 'Cut wide and long, so the hem breaks over the shoe.', { view: [0.43, 0.63], close: [0.4, 0.4], detail: [0.55, 0.3] }),
    P('pleated-trouser', 'Pleated trouser', 'Trousers', 'Men', 590, 6, ['black'], 'A high waist and deep pleats in black wool.', { view: [0.3, 0.76], close: [0.32, 0.4], detail: [0.36, 0.28] }),
    P('straight-trouser', 'Straight trouser', 'Trousers', 'Men', 540, 8, ['camel', 'black', 'espresso', 'bone', 'scarlet'], 'A narrow, straight leg in the same wool as the coat.', { view: [0.62, 0.44], close: [0.7, 0.32], detail: [0.7, 0.24] }),
    P('silver-boot', 'Silver boot', 'Shoes', 'Women', 690, 5, ['silver'], 'Mirror leather, pointed, and fitted close to the ankle.', { view: [0.66, 0.4], close: [0.74, 0.3], detail: [0.8, 0.22] }),
    P('square-boot', 'Square boot', 'Shoes', 'Men', 640, 2, ['black'], 'Polished black leather with a square toe and a thick sole.', { view: [0.66, 0.4], close: [0.74, 0.3], detail: [0.8, 0.22] }),
    P('chelsea-boot', 'Chelsea boot', 'Shoes', 'Men', 610, 8, ['black'], 'Polished calf with an elastic side, worn under a straight leg.', { view: [0.66, 0.4], close: [0.74, 0.3], detail: [0.8, 0.22] }),
    /* second cast: shot = the colour a piece was photographed in */
    P('draped-mini-dress', 'Draped mini dress', 'Dresses', 'Women', 780, 9, ['oxblood', 'black', 'bottle', 'espresso'], 'One sleeve, one bare shoulder, and jersey wrapped until it holds. Short enough to need no explanation.', { shot: 'black' }),
    P('satin-bias-skirt', 'Satin bias skirt', 'Skirts', 'Women', 520, 11, ['champagne', 'black', 'espresso', 'bottle'], 'Cut on the bias in heavy satin, so it follows the hip and swings at the calf.', { shot: 'black', view: [0.28, 0.76], close: [0.32, 0.36], detail: [0.55, 0.3] }),
    P('wide-wool-coat', 'Wide wool coat', 'Coats', 'Women', 1690, 12, ['camel', 'bone', 'espresso', 'black'], 'Brushed wool with a dropped shoulder and no buttons. Wear it open and walk quickly.', { shot: 'camel' }),
    P('tuxedo', 'Tuxedo', 'Tailoring', 'Men', 2200, 13, ['black', 'bone', 'oxblood'], 'One button, satin lapels, narrow trousers. The shirt is optional.', { shot: 'black' }),
    P('long-overcoat', 'Long overcoat', 'Coats', 'Men', 1890, 16, ['ink', 'camel', 'bone', 'black'], 'Double-faced wool to the calf, with a collar wide enough to disappear into.', { shot: 'ink' }),
    P('wide-pleated-trouser', 'Wide pleated trouser', 'Trousers', 'Men', 620, 14, ['bone', 'espresso', 'camel', 'black'], 'High waist, deep pleats and a leg that moves a second after you do.', { shot: 'bone', view: [0.32, 0.74], close: [0.34, 0.36], detail: [0.6, 0.3] }),
    P('biker-jacket', 'Biker jacket', 'Jackets', 'Women', 1490, 10, ['black'], 'Cropped leather that arrives already broken in.', { shot: 'black', view: [-0.04, 0.56], detail: [0.16, 0.28] }),
    P('suede-bomber', 'Suede bomber', 'Jackets', 'Men', 1350, 15, ['espresso'], 'Soft suede with a ribbed collar and cuffs. It darkens where you touch it.', { shot: 'espresso', view: [-0.04, 0.58], detail: [0.16, 0.28] }),
    P('puddle-jean', 'Puddle jean', 'Denim', 'Women', 340, 10, ['charcoal'], 'Washed grey denim, low on the hip and far too long on purpose.', { shot: 'charcoal', view: [0.36, 0.7], close: [0.38, 0.34], detail: [0.66, 0.32] }),
    P('raw-straight-jean', 'Raw straight jean', 'Denim', 'Men', 320, 15, ['ink'], 'Unwashed indigo denim. The first year is yours to ruin.', { shot: 'ink', view: [0.4, 0.66], close: [0.42, 0.32], detail: [0.66, 0.3] }),
    P('boat-neck-knit', 'Boat-neck knit', 'Knitwear', 'Women', 390, 11, ['espresso'], 'Fine merino that rests on the edge of the shoulder.', { shot: 'espresso', view: [-0.04, 0.54], detail: [0.13, 0.26] }),
    P('knitted-polo', 'Knitted polo', 'Knitwear', 'Men', 360, 15, ['chalk'], 'Cream cotton knit with an open collar and no buttons.', { shot: 'chalk', view: [0.02, 0.46], close: [0.1, 0.3], detail: [0.18, 0.24] }),
    P('fine-roll-neck', 'Fine roll neck', 'Knitwear', 'Men', 380, 16, ['charcoal'], 'Charcoal cashmere, thin enough to disappear under a coat.', { shot: 'charcoal', view: [0, 0.44], close: [0.08, 0.3], detail: [0.16, 0.24] }),
    P('ribbed-tank', 'Ribbed tank', 'Tops', 'Men', 140, 14, ['black'], 'Dense black rib, cut close all the way down.', { shot: 'black', view: [-0.04, 0.48], close: [-0.02, 0.36], detail: [0.12, 0.26] }),
    P('white-tank', 'White tank', 'Tops', 'Women', 120, 10, ['chalk'], 'A plain ribbed tank. Everything else is built around it.', { shot: 'chalk', view: [0.06, 0.4], close: [0.13, 0.28], detail: [0.2, 0.22] }),
    P('slingback', 'Slingback', 'Shoes', 'Women', 590, 11, ['black'], 'A long point, a thin strap and a small sharp heel.', { view: [0.72, 0.34], close: [0.8, 0.24], detail: [0.84, 0.19] }),
    P('ankle-boot', 'Ankle boot', 'Shoes', 'Women', 720, 12, ['black'], 'Smooth calf on a stacked heel, made to sit under a trouser.', { view: [0.72, 0.34], close: [0.8, 0.24], detail: [0.84, 0.19] }),
    P('patent-oxford', 'Patent oxford', 'Shoes', 'Men', 680, 13, ['black'], 'Patent leather with a shine you can check your collar in.', { view: [0.72, 0.34], close: [0.82, 0.22], detail: [0.86, 0.17] }),
    P('velvet-gown', 'Velvet gown', 'Dresses', 'Women', 1980, 17, ['bottle', 'oxblood', 'black', 'ink'], 'Strapless silk velvet, gathered at one hip and open to the thigh.', { shot: 'bottle' }),
    P('sequin-dress', 'Fringed sequin dress', 'Dresses', 'Women', 2350, 19, ['bronze'], 'Thousands of bronze sequins on loose thread. It keeps moving after you stop.', { shot: 'bronze' }),
    P('halter-jumpsuit', 'Halter jumpsuit', 'Dresses', 'Women', 1160, 18, ['black', 'oxblood', 'bottle', 'champagne'], 'Black satin tied high at the neck, bare at the back, and very wide in the leg.', { shot: 'black' }),
    P('tuxedo-dress', 'Tuxedo dress', 'Tailoring', 'Women', 1420, 20, ['chalk', 'black', 'oxblood'], 'A dinner jacket that forgot the trousers. One covered button, satin lapels.', { shot: 'chalk' }),
    ...[
      ['hobo-bag', 'Slouch bag', 'Bags', 'Women', 1180, ['espresso', 'black', 'oxblood'], 'Unlined leather that folds into itself. It holds far more than it admits.'],
      ['top-handle-bag', 'Top-handle bag', 'Bags', 'Women', 1450, ['black', 'espresso', 'oxblood'], 'A small stiff frame with a silver clasp that shuts with a proper click.'],
      ['fold-clutch', 'Fold clutch', 'Bags', 'Women', 690, ['bone', 'black', 'espresso'], 'One long piece of leather, folded once on the diagonal.'],
      ['bucket-bag', 'Bucket bag', 'Bags', 'Women', 980, ['oxblood', 'black'], 'Polished leather, gathered on a cord with silver tips.'],
      ['patent-stiletto', 'Patent stiletto', 'Shoes', 'Women', 650, ['black'], 'Black patent, a long point and a very thin heel.'],
      ['knee-boot', 'Knee boot', 'Shoes', 'Women', 1250, ['black'], 'Soft black leather to the knee, loose enough to crease.'],
      ['angular-sunglasses', 'Angular sunglasses', 'Accessories', 'Women', 340, ['black'], 'Narrow black acetate. For daylight, and for avoiding people.'],
      ['buckle-belt', 'Sculpted belt', 'Accessories', 'Men', 290, ['black'], 'Thick black leather with a poured silver buckle.'],
    ].map(([id, name, kind, who, price, colours, text]) => P(id, name, kind, who, price, id, colours, text, { shot: colours[0], thing: true, view: [0, 1], close: [0.12, 0.7], detail: [0.24, 0.44] })),
  ];
  const find = (id) => PRODUCTS.find((p) => p.id === id);
  /* the colour each look was photographed in; every other colour has its own file */
  const SHOT = { 1: 'oxblood', 2: 'black', 3: 'chalk', 4: 'charcoal', 5: 'silver', 6: 'black', 7: 'black', 8: 'scarlet' };
  const photoOf = (p, colour) => `assets/looks/${String(p.look).padStart(2, '0')}${p.kind === 'Shoes' || colour === (p.shot || SHOT[p.look]) ? '' : '-' + colour}.webp`;

  /* ---------- Campaign photographs (tools/scenes.py makes the files) ---------- */
  const SCENES = [
    { id: 'floor', label: 'The dance floor', href: 'shop.html#/colour/bronze', alt: 'Six models dancing at four in the morning, sequins and satin caught in the flash' },
    { id: 'sofa', label: 'The sofa', href: 'shop.html#/colour/espresso', alt: 'Six models in black and chocolate stretched out on a long leather sofa at night' },
    { id: 'car', label: 'The car', href: 'shop.html#/colour/gold', alt: 'A woman in gold, a man in a tuxedo and a woman in leather in the back of a car in the rain' },
    { id: 'dinner', label: 'The dinner', href: 'shop.html#/colour/oxblood', alt: 'The same six models in oxblood around a candlelit table' },
    { id: 'morning', label: 'The morning', href: 'shop.html#/colour/bone', mono: true, alt: 'The same six models in ivory and bone on a white sofa in hard morning light' },
    { id: 'stairs', at: '50%', href: 'shop.html#/colour/bottle', alt: 'Four women in emerald gowns on a dark marble staircase' },
    { id: 'close', href: 'shop.html#/colour/black', alt: 'Black and white close-up of a woman and a man with wet hair and black leather collars' },
    { id: 'bags', href: 'shop.html#/women/bags', alt: 'A slouchy espresso hobo and an oxblood bucket bag on a leather sofa beside crossed legs in slingback heels' },
    { id: 'bar', at: '84%', href: 'shop.html#/men', alt: 'Three men in dark tailoring in a walnut hotel bar' },
  ];
  /* one tile of film grain, drawn once and shaken by the stylesheet */
  {
    const c = document.createElement('canvas'), n = c.width = c.height = 280, g = c.getContext('2d'), d = g.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() + Math.random() + Math.random() - 1.5; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.abs(v) * 120; }
    g.putImageData(d, 0, 0);
    document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()}) 0 0 / 392px`);
  }
  const scene = (s, loading = 'lazy', tall = false) => {
    const n = el('picture', {}, ...(tall ? [] : [el('source', { media: '(max-aspect-ratio: 1/1)', srcset: `assets/campaign/${s.id}-tall.webp` })]));
    n.append(el('img', { src: `assets/campaign/${s.id}${tall ? '-tall' : ''}.webp`, alt: s.alt, loading, draggable: false }));
    return n;
  };

  /* ---------- Saved on this device ---------- */
  const read = (k, or) => { try { return JSON.parse(localStorage.getItem('biais-' + k)) ?? or; } catch { return or; } };
  const write = (k, v) => { try { localStorage.setItem('biais-' + k, JSON.stringify(v)); } catch { /* private window: keep going without it */ } };
  const known = (x) => { const p = x && find(x.id); return !!p && p.colours.includes(x.colour); };
  const list = (k) => { const v = read(k, []); return Array.isArray(v) ? v.filter(known) : []; };
  const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
  const state = { bag: list('bag').filter((b) => b.qty > 0 && b.size), saved: list('saved'), size: SIZES.includes(read('size')) ? read('size') : 'M', shoe: read('shoe', {}) || {} };
  const oneSize = (p) => p.kind === 'Bags' || p.kind === 'Accessories';
  const sizesOf = (p) => oneSize(p) ? ['One size'] : p.kind !== 'Shoes' ? SIZES : p.who === 'Women' ? ['36', '37', '38', '39', '40', '41'] : ['40', '41', '42', '43', '44', '45'];
  const sizeFor = (p) => oneSize(p) ? 'One size' : p.kind !== 'Shoes' ? state.size : sizesOf(p).includes(state.shoe[p.who]) ? state.shoe[p.who] : p.who === 'Women' ? '38' : '43';
  const setSize = (p, s) => {
    if (p && oneSize(p)) return;
    if (p && p.kind === 'Shoes') { state.shoe[p.who] = s; write('shoe', state.shoe); } else { state.size = s; write('size', s); }
    dispatchEvent(new Event('biais:size'));
  };
  const sizePicker = (p, name) => sizesOf(p).map((s) => {
    const input = el('input', { type: 'radio', name, value: s, checked: s === sizeFor(p) });
    input.onchange = () => setSize(p, s);
    return el('label', {}, input, el('span', { textContent: s }));
  });
  const isSaved = (id, colour) => state.saved.some((s) => s.id === id && s.colour === colour);
  const toggleSaved = (id, colour) => {
    state.saved = isSaved(id, colour) ? state.saved.filter((s) => s.id !== id || s.colour !== colour) : [...state.saved, { id, colour }];
    write('saved', state.saved); dispatchEvent(new Event('biais:saved'));
  };

  const countSaved = () => { const n = $('#saved-count'); if (n) n.textContent = state.saved.length; };
  addEventListener('biais:saved', countSaved); countSaved();

  /* A figure cropped to [top, height], and a frame lit in the garment's own colour. */
  const shot = (p, colour, [top, height], alt = '') => {
    const img = el('img', { src: photoOf(p, colour), alt, draggable: false, loading: 'lazy' });
    img.style.height = 100 / height + '%';
    img.style.top = (-top / height) * 100 + '%';
    return img;
  };
  const frame = (p, colour, crop, cls, alt = '') => {
    const f = el('span', { className: `shot ${cls}` });
    f.style.setProperty('--lit', COLOURS[colour][2]); f.style.setProperty('--dark', COLOURS[colour][3]);
    if (crop === FULL) f.append(el('span', { className: 'floor' }));
    f.append(shot(p, colour, crop, alt));
    return f;
  };
  const tile = ({ p, colour }) => {
    const save = el('button', { type: 'button', className: 'save' });
    save.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z"/></svg>';
    save.setAttribute('aria-label', `Save ${p.name}, ${COLOURS[colour][0].toLowerCase()}`);
    const draw = () => save.setAttribute('aria-pressed', isSaved(p.id, colour));
    save.onclick = () => { toggleSaved(p.id, colour); draw(); };
    draw();
    return el('li', { className: 'tile' },
      el('a', { href: `shop.html#/p/${p.id}/${colour}` },
        el('span', { className: 'pair' }, frame(p, colour, p.view, 'day'), frame(p, colour, p.close, 'night')),
        el('span', { className: 'tag' }, el('span', { textContent: p.name }), el('span', { textContent: money(p.price) }), el('span', { className: 'quiet', textContent: COLOURS[colour][0] }))),
      save);
  };

  /* ---------- Drawers ---------- */
  const X = '<button type="button" class="close" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>';
  document.body.insertAdjacentHTML('beforeend', `
<dialog id="size" aria-labelledby="size-title">${X}
  <form id="size-form">
    <div class="mirror" id="mirror" aria-hidden="true">
      <div class="ruler">${[80, 100, 120, 140, 160, 180, 200].map((n) => `<i style="bottom:calc(var(--cm) * ${n})">${n}</i>`).join('')}</div>
      <div class="shade"></div><img class="person" id="person" alt="" src="assets/looks/09.webp"><div class="mark"><b id="mark"></b></div>
    </div>
    <div class="fitting">
      <h2 id="size-title">Find my size</h2>
      <div class="measure">
        <div><div class="row"><label for="height">Height</label><button type="button" class="unit" id="height-unit"></button></div>
        <output id="height-out" for="height"></output><input type="range" id="height" min="145" max="210" value="172"></div>
        <div><div class="row"><label for="weight">Weight</label><button type="button" class="unit" id="weight-unit"></button></div>
        <output id="weight-out" for="weight"></output><input type="range" id="weight" min="42" max="130" value="64"></div>
      </div>
      <div class="picks">
        <fieldset class="pick"><legend>Cut for</legend><div>
          <label><input type="radio" name="cut" value="w" checked><span>Women</span></label>
          <label><input type="radio" name="cut" value="m"><span>Men</span></label></div></fieldset>
        <fieldset class="pick"><legend>How should it sit?</legend><div>
          <label><input type="radio" name="sit" value="-0.4"><span>Close</span></label>
          <label><input type="radio" name="sit" value="0" checked><span>As cut</span></label>
          <label><input type="radio" name="sit" value="0.6"><span>Loose</span></label></div></fieldset>
      </div>
      <div class="result" aria-live="polite"><strong id="size-result"></strong><p id="size-why"></p></div>
      <button type="submit" class="solid" id="size-use"></button>
      <details><summary>Size chart</summary><table><thead><tr><th scope="col">Size</th><th scope="col">Chest</th><th scope="col">Waist</th><th scope="col">Hip</th></tr></thead><tbody id="chart"></tbody></table></details>
    </div>
  </form>
</dialog>
<dialog id="bag" aria-labelledby="bag-title">${X}
  <h2 id="bag-title">Bag</h2>
  <ul class="bag-items" id="bag-items"></ul>
  <p id="bag-total" class="total"></p>
  <p class="note" id="bag-note"></p>
</dialog>`);
  /* ---------- Motion: one picture travels, everything else gets out of its way ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const GLIDE = 'cubic-bezier(.16, 1, .3, 1)';
  let held = null, tapped = null;
  /* the held picture is the one that morphs from page to page */
  const hold = (n) => { if (held) held.style.viewTransitionName = ''; held = n || null; if (held) held.style.viewTransitionName = 'piece'; };
  const landing = () => document.querySelector('#product:not([hidden]) .main-shot, .has-banner #banner');
  const takeTap = () => { const t = tapped; tapped = null; return t?.isConnected ? t : null; };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.walk') ? document.querySelector('.walk .lit a') : e.target.closest('a[href]');
    tapped = !a || a.closest('dialog') ? null : a.closest('.filmed')?.querySelector('.film') || a.querySelector('.pair, .shot, img');
  }, true);
  addEventListener('pageswap', (e) => { if (e.viewTransition) hold(e.activation?.navigationType === 'traverse' ? landing() : tapped); });
  addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return hold(null);
    hold(landing() || tapped);
    e.viewTransition.finished.catch(() => {}).then(() => hold(null));
  });

  const show = (id) => { const d = $('#' + id); if (d.open) return; d.showModal(); if (id === 'bag') settle(); };
  const settle = () => {
    if (!calm.matches) [$('#bag h2'), ...$('#bag-items').children, $('#bag-total'), $('#bag-note')].forEach((n, i) =>
      n.animate([{ opacity: 0, translate: '56px 0' }, { opacity: 1, translate: '0 0' }], { duration: 900, delay: 80 + Math.min(i, 8) * 55, easing: GLIDE, fill: 'backwards' }));
  };
  /* the piece leaves its photograph and lands in the bag as the bag slides open */
  function addFrom(photo, p, colour) {
    const li = $('#bag-items').children[add(p, colour)], bag = $('#bag'), thumb = li.querySelector('.shot');
    if (calm.matches || !thumb.showPopover) return show('bag');
    const a = photo.getBoundingClientRect();
    bag.showModal();
    bag.scrollTop = Math.max(0, li.offsetTop + li.offsetHeight + 40 - bag.clientHeight);
    const b = thumb.getBoundingClientRect(), edge = bag.getBoundingClientRect();
    const x = bag.offsetLeft + b.left - edge.left, w = a.height * b.width / b.height;
    settle();
    const ghost = thumb.cloneNode(true);
    ghost.classList.add('ghost'); ghost.popover = 'manual'; ghost.style.width = w + 'px'; ghost.style.height = a.height + 'px';
    document.body.append(ghost); ghost.showPopover();
    thumb.style.visibility = 'hidden';
    const land = () => { ghost.remove(); thumb.style.visibility = ''; };
    ghost.animate([
      { transform: `translate(${a.left + (a.width - w) / 2}px, ${a.top}px)`, opacity: 0 },
      { opacity: 1, offset: .12 },
      { transform: `translate(${x}px, ${b.top}px) scale(${b.height / a.height})`, opacity: 1 },
    ], { duration: 950, easing: 'cubic-bezier(.6, 0, .1, 1)', fill: 'both' }).finished.then(land, land);
    bag.addEventListener('close', land, { once: true });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b) { if (b.dataset.open === 'bag') drawBag(); show(b.dataset.open); }
  });
  document.querySelectorAll('dialog').forEach((d) => {
    d.querySelector('[data-close]').onclick = () => d.close();
    d.addEventListener('click', (e) => { if (e.target === d && e.clientX < d.getBoundingClientRect().left) d.close(); });
  });

  /* ---------- Bag ---------- */
  const add = (p, colour, size = sizeFor(p)) => {
    const same = state.bag.find((b) => b.id === p.id && b.colour === colour && b.size === size);
    if (same) same.qty++; else state.bag.push({ id: p.id, colour, size, qty: 1 });
    drawBag();
    return same ? state.bag.indexOf(same) : state.bag.length - 1;
  };
  function drawBag() {
    write('bag', state.bag);
    const n = String(state.bag.reduce((s, b) => s + b.qty, 0)), count = $('#bag-count');
    if (count.textContent !== n && !calm.matches) count.animate([{ opacity: 0, translate: '0 .7em' }, { opacity: 1, translate: '0 0' }], { duration: 700, easing: GLIDE });
    count.textContent = n;
    $('#bag-items').replaceChildren(...state.bag.map((b) => {
      const p = find(b.id), title = `${p.name}, ${COLOURS[b.colour][0].toLowerCase()}, ${b.size}`;
      const change = (sign, by, label) => {
        const n = el('button', { type: 'button', textContent: sign });
        n.setAttribute('aria-label', `${label}: ${title}`);
        n.onclick = async () => {
          const li = n.closest('li');
          if (b.qty + by < 1 && !calm.matches) {
            li.inert = true; li.style.overflow = 'hidden';
            await li.animate([{ height: li.offsetHeight + 'px', opacity: 1 }, { height: 0, marginBottom: '-16px', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.4, 0, .1, 1)', fill: 'forwards' }).finished.catch(() => {});
          }
          b.qty += by; if (b.qty < 1) state.bag = state.bag.filter((o) => o !== b);
          drawBag();
        };
        return n;
      };
      return el('li', {},
        el('a', { href: `shop.html#/p/${p.id}/${b.colour}`, className: 'thumb', tabIndex: -1, onclick: () => $('#bag').close() }, frame(p, b.colour, p.view, 'day')),
        el('div', {}, el('p', { textContent: p.name }), el('p', { className: 'quiet', textContent: `${COLOURS[b.colour][0]}, ${oneSize(p) ? 'one size' : 'size ' + b.size}` }),
          el('div', { className: 'qty' }, change('−', -1, b.qty > 1 ? 'One fewer' : 'Remove'), el('span', { textContent: b.qty }), change('+', 1, 'One more'))),
        el('p', { textContent: money(p.price * b.qty) }));
    }));
    $('#bag-total').textContent = state.bag.length ? `Total ${money(state.bag.reduce((s, b) => s + find(b.id).price * b.qty, 0))}` : '';
    $('#bag-note').textContent = state.bag.length ? 'Your bag is saved on this device. This is a concept store, so checkout is not connected.' : 'Nothing yet. Add a piece and it will wait here for you.';
  }

  /* ---------- Size finder ---------- */
  const CHART = {
    w: [[80, 62, 88], [86, 68, 94], [92, 74, 100], [100, 82, 108], [110, 92, 118]],
    m: [[88, 74, 90], [94, 80, 95], [100, 86, 100], [108, 94, 107], [118, 104, 116]],
  };
  let feet = false, pounds = false;
  function drawSize() {
    const f = $('#size-form'), cm = +f.height.value, kg = +f.weight.value, cut = f.cut.value;
    const inches = Math.round(cm / 2.54);
    $('#height-out').textContent = feet ? `${Math.floor(inches / 12)} ft ${inches % 12} in` : `${cm} cm`;
    $('#weight-out').textContent = pounds ? `${Math.round(kg * 2.2046)} lb` : `${kg} kg`;
    $('#height-unit').textContent = feet ? 'Show in cm' : 'Show in feet';
    $('#weight-unit').textContent = pounds ? 'Show in kilos' : 'Show in pounds';
    const bmi = kg / (cm / 100) ** 2;
    const marks = cut === 'w' ? [17.8, 20.4, 23.6, 27.4, 32] : [19, 21.4, 24.2, 27.6, 32];
    let k = marks.findIndex((m) => bmi < m);
    let idx = k === -1 ? 4 + (bmi - 32) / 5 : k === 0 ? 0 : k - 1 + (bmi - marks[k - 1]) / (marks[k] - marks[k - 1]);
    const tall = cut === 'w' ? 180 : 190, short = cut === 'w' ? 160 : 170;
    if (cm > tall) idx += 0.4 + (cm - tall) / 25; if (cm < short) idx -= 0.4;
    idx += +f.sit.value;
    const best = clamp(Math.round(idx), 0, 4), s = SIZES[best];
    const why = [`${s} is the closest match for your height and weight.`];
    if (+f.sit.value > 0) why.push('It will hang loose.');
    if (+f.sit.value < 0) why.push('It will sit close, and bias-cut cloth gives.');
    if (idx > 4.6) why.push('Our largest size may still be snug.');
    why.push('This is an estimate.');
    $('#size-result').textContent = s;
    $('#size-why').textContent = why.join(' ');
    $('#size-use').textContent = `Use ${s}`;
    $('#chart').replaceChildren(...CHART[cut].map((r, i) => el('tr', { className: i === best ? 'mine' : '' },
      el('td', { textContent: SIZES[i] }), ...r.map((v) => el('td', { textContent: feet ? `${Math.round(v / 2.54)} in` : `${v} cm` })))));
    /* the person in the mirror: as tall as you say, a touch broader or narrower */
    $('#mark').textContent = $('#height-out').textContent;
    $('#mirror').style.setProperty('--tall', cm);
    $('#mirror').style.setProperty('--wide', (0.93 + clamp((bmi - 17) / 15, 0, 1) * 0.2).toFixed(3));
    const who = cut === 'w' ? 'assets/looks/09.webp' : 'assets/looks/13.webp';
    if (!$('#person').src.endsWith(who)) $('#person').src = who;
    return s;
  }
  $('#size-form').addEventListener('input', drawSize);
  $('#height-unit').onclick = () => { feet = !feet; drawSize(); };
  $('#weight-unit').onclick = () => { pounds = !pounds; drawSize(); };
  $('#size-form').addEventListener('submit', (e) => { e.preventDefault(); setSize(null, drawSize()); $('#size').close(); });

  drawSize(); drawBag();
  addEventListener('storage', () => { state.bag = list('bag').filter((b) => b.qty > 0 && b.size); state.saved = list('saved'); drawBag(); dispatchEvent(new Event('biais:saved')); });
  return { $, el, clamp, money, COLOURS, PRODUCTS, find, frame, tile, FULL, SCENES, scene, photoOf, sizePicker, sizeFor, oneSize, addFrom, hold, landing, takeTap, show, state, isSaved, toggleSaved };
})();
