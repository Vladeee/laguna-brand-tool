'use strict';
// The brandbook. Every section is a set of 1920 x 1080 slides whose parts can be selected and edited in place.
const pics = new Set(); // canvases on screen, repainted when the brand changes
function pic(W, H, paint, label, cls = '') { const c = h('canvas' + cls, { role: 'img', 'aria-label': label, style: { aspectRatio: W + '/' + H } }); pics.add({ c, W, paint }); return c; }
const draw2 = (W, H, fn, label, cls) => pic(W, H, (c, px) => Engine.custom(c, W, H, px, fn), label, cls);
const mat = (id, get = () => st.style, data = content, extra) => { const M = Engine.MATERIALS[id]; return pic(M.W, M.H, (c, px) => Engine.render(c, id, get(), data(), images, px, extra), M.title + ', ' + M.format); };
const sel = (key, el, label) => { el.dataset.sel = key; if (label) el.dataset.name = label; return el; };
function vars(el, s) { for (const k in ROLES) { el.style.setProperty('--' + k, s.colors[k]); el.style.setProperty('--on-' + k, Engine.ink(s, k, true)); el.style.setProperty('--small-' + k, Engine.ink(s, k, false)); } el.style.setProperty('--hot', Engine.ink(s, 'light', true, 'main')); el.style.setProperty('--r', Math.min(s.art.radius, 60) + 'px'); }
// Text that is edited right on the slide.
function ed(tag, key, label) {
  const e = h(tag, { contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': label, spellcheck: 'false' }); if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'; e.classList.add('ed');
  e.addEventListener('input', () => change(s => s.text[key] = e.textContent.replace(/\s+/g, ' ').trim().slice(0, 400), 't' + key));
  e.addEventListener('paste', ev => { ev.preventDefault(); document.execCommand('insertText', false, ev.clipboardData.getData('text/plain').replace(/\s+/g, ' ')); });
  e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); e.blur(); } }); e.addEventListener('blur', () => { e.textContent = st.style.text[key]; });
  follow(() => { if (document.activeElement !== e) e.textContent = st.style.text[key]; }); return sel('text', e);
}
const mark = (cls = '') => { const s = svg('<svg viewBox="33 14 334 77" aria-label="laguna" role="img"><path fill="currentColor"/></svg>'); s.firstChild.setAttribute('d', LOGO_PATH); if (cls) s.setAttribute('class', cls); return s; };
// Every slide has the same quiet frame: a small title, one or two short captions, and the way back to the index.
const slide = (name, cls, caps, ...kids) => ({ name, el: h('section.slide.' + cls, { 'aria-label': name }, h('header.hd', null, h('h2', null, name), (caps || []).map(c => h('p', null, c)), h('button.idx', { type: 'button' }, 'Index')), ...kids) });
const divider = (n, name) => ({ name, el: h('section.slide.divider', { 'aria-label': name }, h('h2', null, name), h('footer', null, mark(), h('span', null, 'Brandbook'), h('span', null, String(n)))) });

/* ---- core and voice ---- */
function coreSlides() {
  const box = (k, t) => h('div', null, h('h3', null, t), ed('p', k, t));
  return [
    { name: 'Cover', el: h('section.slide.cover', { 'aria-label': 'Cover' }, ed('p.tag', 'tagline', 'Tagline'), h('button.idx', { type: 'button' }, 'Index'), sel('logo', h('div.mark', null, mark()), 'Logo')) },
    slide('What we stand for', 'stand', null, ed('p.big', 'stand', 'What we stand for')),
    slide('Core', 'core', null, h('div.four', null, box('believe', 'What we believe in'), box('people', 'Who we are for'), box('differ', 'What sets us apart'), box('offer', 'What we offer')))
  ];
}
function voiceSlides() {
  return [slide('Voice', 'voice', ['Short sentences. Lowercase is fine. Facts before adjectives.', 'If a line would fit any other cafe, rewrite it.'], h('div.three', null, [1, 2, 3].map(n => h('article', null, h('div.yes', null, ed('h3', 'v' + n, 'Trait'), ed('p', `v${n}yes`, 'We say')), h('div.no', null, h('span', null, 'Not like this'), ed('p', `v${n}no`, 'We do not say'))))))];
}
/* ---- logo ---- */
function logoSlides() {
  const tile = bg => sel('bg:' + bg, h('div.' + bg, null, mark()), 'On ' + bg);
  const photo = draw2(914, 400, x => { Engine.photo(x, st.style, images.focaccia, 0, 0, 914, 400, { fy: 0.24 }); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, 0, 914, 400); }, 'Photo', '.bg');
  return [
    slide('Logo', 'onelogo', null, mark('one'), h('p.note', null, 'The wordmark is our only logo. Do not redraw it, outline it, stretch it or set it in another font.')),
    slide('Clear space', 'clear', null, h('div.zonebox', null, h('i'), mark()), h('p.note', null, 'Keep other things at least one letter “n” away from the logo on every side.')),
    slide('Logo colours', 'logos', null, h('div.quad', null, tile('main'), tile('second'), tile('light'), h('div.photo', null, photo, mark()))),
    slide('Logo in place', 'place', ['Position and size are shared by every material.'], h('div.mats', null, ['event', 'price', 'banner'].map(id => sel('logo', h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title))))
  ];
}
/* ---- colour ---- */
function colourSlides() {
  const pal = h('div.pal', null, Object.keys(ROLES).map(k => { const hexT = h('span'); follow(() => hexT.textContent = st.style.colors[k]); return sel('role:' + k, h('div.' + k, { tabindex: 0, role: 'button', 'aria-label': 'Edit ' + ROLES[k][0] }, h('h3', null, ROLES[k][0]), hexT, h('p', null, ROLES[k][1])), ROLES[k][0]); }));
  const tones = h('div.tones'); let tk = '';
  follow(() => { const c = st.style.colors, k = c.main + c.second + c.accent + c.dark; if (k === tk) return; tk = k; tones.replaceChildren(...['main', 'second', 'accent', 'dark'].map(r => h('div', null, Color.mono(c[r]).map(v => h('button', { type: 'button', 'data-sel': 'swatch:' + v, 'data-name': v, 'aria-label': `${ROLES[r][0]} tone ${v}`, style: { background: v, color: inkOn(v) } }, v))))); });
  const list = h('div.list'); let key = '';
  follow(() => { const c = st.style.colors, k = [c[st.base], c.light, st.wheel, st.base, st.keep].join(); if (k === key) return; key = k; list.replaceChildren(...schemes().map(r => h('div.sch', null, h('h3', null, r.n), h('div.sws', null, r.lead && h('i', { style: { background: r.lead } }), r.set.map(v => h('button', { type: 'button', 'data-sel': 'swatch:' + v, 'data-name': v, 'aria-label': 'Pick ' + v, style: { background: v, color: inkOn(v) } }, v))), h('button.use', { type: 'button', onclick: () => useSet(r), 'aria-label': 'Use set: ' + r.n }, 'Use')))); });
  const pairs = h('div.pairs'); let pk = ''; follow(() => { const c = st.style.colors, k = JSON.stringify([c, st.style.pairsOff]); if (k === pk) return; pk = k; pairs.replaceChildren(...Engine.pairs(st.style).map(p => h('div' + (p.on ? '' : '.off'), { 'data-sel': 'pair:' + p.key, 'data-name': `${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}`, tabindex: 0, role: 'button', style: { background: c[p.bg], color: c[p.ink] } }, h('b', null, 'lunch of the week'), h('span', { style: { color: inkOn(c[p.bg]) } }, p.ratio.toFixed(1), h('em', null, p.level === 'no' ? 'Too weak' : !p.on ? 'Switched off' : p.level === 'large' ? 'Large text' : 'Any text'))))); });
  return [
    slide('Palette', 'palette', ['One colour leads. Everything else stays quiet so the main colour can be loud.', 'Click a colour to change it.'], pal),
    slide('Matching colours', 'match', ['Drag the wheel to turn the base colour. Click a swatch to use it, or take a whole set.'], sel('wheel', wheelView(), 'Colour wheel'), list),
    slide('Tones', 'toning', ['Lighter and darker steps of each colour, for charts, forms and the website.'], tones),
    slide('Colour pairs', 'pairing', ['Small text needs 4.5, large text 3. Pairs that are too weak are never used.', 'Click a pair to allow it or switch it off.'], pairs)
  ];
}
const fitText = c => st.keep ? Color.readable(c, st.style.colors.light) : c;
function schemes() {
  const b = st.style.colors[st.base], out = Color.SCHEMES.map(([n, d, t]) => ({ n, t, lead: b, set: d.map(a => fitText(Color.rotate(b, a, st.wheel))) }));
  return [...out, { n: 'Monochrome', t: 'One hue, from deep to pale.', set: Color.mono(b), mono: true }, { n: 'Tinted neutrals', t: 'Light and dark with a hint of the base.', set: Color.neutrals(b), neutral: true }];
}
function useSet(r) {
  change(s => { const put = (k, v) => { if (v && !st.locks[k]) s.colors[k] = v; }, o = ['main', 'second', 'accent'].filter(k => k !== st.base);
    if (r.neutral) { put('light', r.set[0]); put('dark', r.set[3]); } else if (r.mono) { put(o[0], r.set[1]); put(o[1], r.set[0]); } else { put(o[0], r.set[0]); put(o[1], r.set[1] || Color.scale(s.colors[st.base], 0.62)); } });
}
function wheelView() {
  const c = h('canvas.wheel', { width: 704, height: 704, role: 'slider', tabindex: 0, 'aria-label': 'Hue of the base colour', 'aria-valuemin': '0', 'aria-valuemax': '359' });
  follow(() => { const x = c.getContext('2d'), b = st.style.colors[st.base], R = 352; x.clearRect(0, 0, 704, 704);
    for (let a = 0; a < 360; a += 2) { x.beginPath(); x.arc(R, R, 340, (a - 91.2) * Math.PI / 180, (a - 88) * Math.PI / 180); x.arc(R, R, 218, (a - 88) * Math.PI / 180, (a - 91.2) * Math.PI / 180, true); x.fillStyle = Color.atAngle('#D0402C', a, st.wheel); x.fill(); }
    const A = Color.angle(b, st.wheel), at = d => { const t = (A + d - 90) * Math.PI / 180; return [R + Math.cos(t) * 279, R + Math.sin(t) * 279]; }, dot = (d, r, f, l) => { const [p, q] = at(d); x.beginPath(); x.arc(p, q, r, 0, 7); x.fillStyle = f; x.fill(); x.lineWidth = l; x.strokeStyle = '#fff'; x.stroke(); };
    c.setAttribute('aria-valuenow', Math.round(A)); c.setAttribute('aria-valuetext', b); new Set(Color.SCHEMES.flatMap(s => s[1])).forEach(d => dot(d, 19, fitText(Color.rotate(b, d, st.wheel)), 6)); dot(0, 50, b, 12); x.beginPath(); x.arc(R, R, 150, 0, 7); x.fillStyle = b; x.fill(); });
  const turn = a => change(s => s.colors[st.base] = Color.atAngle(s.colors[st.base], a, st.wheel), 'wheel');
  const move = e => { const b = c.getBoundingClientRect(); turn(Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI + 90); };
  c.addEventListener('pointerdown', e => { if (st.hand) return; c.setPointerCapture(e.pointerId); move(e); }); c.addEventListener('pointermove', e => { if (c.hasPointerCapture(e.pointerId)) move(e); });
  c.addEventListener('keydown', e => { const d = { ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3 }[e.key]; if (d) { e.preventDefault(); turn(Color.angle(st.style.colors[st.base], st.wheel) + d); } }); return c;
}
/* ---- type ---- */
function typeSlides() {
  const tags = (...t) => h('span.tags', null, t.map(v => h('i', null, v))), big = h('div.huge'); follow(() => big.textContent = st.style.text.typeHead);
  return [slide('Fonts', 'fonts', ['Block Berthold is loud, so it says few words at a large size. Arial does the reading.'], h('div.names', null, h('p.heavy', null, 'Block Heavy', tags('Menu', 'Short names')), h('p.reg', null, 'Block Berthold', tags('Headlines', 'Dishes', 'Prices')), h('p.arial', null, 'Arial', tags('Details', 'Lists', 'Everything small')))),
    slide('Hierarchy', 'levels', null, h('div.lv', null, h('span', null, 'Headline. Block Berthold, line height 0.9'), ed('p.h1', 'typeHead', 'Headline'), h('span', null, 'Lead. Arial, line height 1.2'), ed('p.h2', 'typeText', 'Text'), h('span', null, 'Body. Arial, line height 1.4'), h('div.h3', null, h('p', null, 'No meat, no fish. Eggs and dairy are on the menu. Ask us about anything else.'), h('p', null, 'Coworking passes run from one day to a month. Coffee is not included, but it is close.')))),
    slide('Headline', 'crop', null, big, h('p.note', null, 'Set headlines tight and big. They can run off the edge when the word is still easy to read.'))];
}
/* ---- photo ---- */
function photoSlides() {
  const plain = { ...DEFAULT, photo: DEFAULT.photo }, one = (s, k, w, hh, label) => draw2(w, hh, x => Engine.photo(x, s(), images[k()], 0, 0, w, hh, { fy: Engine.PHOTOS[k()].fy ?? 0.55 }), label);
  const cell = (k, hh) => sel('shot:' + k, h('div', null, one(() => st.style, () => k, 440, hh, Engine.PHOTOS[k].name)), Engine.PHOTOS[k].name);
  return [slide('Photo direction', 'stand', null, ed('p.big', 'photo', 'Photo direction')),
    slide('Our photos', 'mosaic', null, h('p.note', null, 'Daylight, wood and woven textures, hands in the frame. One dish per photo.'), h('div.cols', null, h('div', null, cell('icedlatte', 560), cell('focaccia', 408)), h('div', null, cell('caponata', 408), cell('oats', 560)), h('div', null, cell('bananabread', 484), cell('mangochia', 484)))),
    slide('Photo treatment', 'treat', ['Only light and colour change. The dish is never redrawn.'], h('div.two', null, sel('photo', h('figure', null, one(() => plain, () => st.shot, 914, 800, 'Original'), h('figcaption', null, 'Original')), 'Original'), sel('photo', h('figure', null, one(() => st.style, () => st.shot, 914, 800, 'Treated'), h('figcaption', null, 'Ours')), 'Treated')))];
}
/* ---- graphics ---- */
const PATTERNS = [['none', 'Plain'], ['water', 'Water'], ['pebbles', 'Pebbles'], ['letters', 'Logo']];
function graphicsSlides() {
  const tiles = PATTERNS.map(([v, t]) => { const b = h('button.pat', { type: 'button', onclick: () => change(s => s.art.pattern = v) }, draw2(440, 720, x => Engine.ground(x, { ...st.style, art: { ...st.style.art, pattern: v } }, 'main', 440, 720), t), h('span', null, t)); follow(() => b.setAttribute('aria-pressed', String(st.style.art.pattern === v))); return sel('art', b, t); });
  const icons = draw2(600, 300, x => { const s = st.style, col = Engine.ink(s, 'second', true); Engine.icon.back = s.colors.second; if (s.art.icons === 'none') { x.fillStyle = col; x.font = '34px Arial, Arimo, sans-serif'; x.fillText('No icons, words only', 135, 170); } else ['date', 'time', 'place'].forEach((k, i) => Engine.icon(x, k, 78 + i * 164, 92, 116, col, s.art.icons)); }, 'Icons');
  const shade = draw2(600, 890, x => { const s = st.style; Engine.photo(x, s, images.cappuccino, 0, 0, 600, 890, { fy: 0.45 }); Engine.tint(x, s, 600, 500, 890, '#000000', 0.75); x.fillStyle = s.colors.light; x.font = '84px "Block Berthold"'; x.fillText('cappuccino', 36, 846); }, 'Shade under text');
  return [slide('Backgrounds', 'patterns', ['Click a background to use it everywhere.'], h('div.tiles', null, tiles)),
    slide('Details', 'details', null, h('div.cells', null, sel('art', h('div.icons', null, icons, h('span', null, 'Icons')), 'Icons'), sel('art', h('div.tagcell', null, h('b', null, '2000 rs'), h('span', null, 'Price tag')), 'Price tag'), sel('art', h('div.round', null, h('i'), h('span', null, 'Corner radius')), 'Corner radius'), sel('art', h('div.shade', null, shade), 'Shade under text')))];
}
/* ---- layout ---- */
function layoutSlides() {
  const guide = id => { const M = Engine.MATERIALS[id], g = h('i.guide'), d = sel('grid', h('div.' + id, null, mat(id), g), M.title); follow(() => { const m = Math.max(st.style.grid.margin, id === 'banner' ? 2.5 : 0); g.hidden = !st.guides; g.style.inset = `${m * M.W / M.H}% ${m}%`; }); return d; };
  return [slide('Grid', 'grid', ['One set of margins, spacing and alignment for every format.'], h('div.mats', null, guide('dish'), guide('banner'))),
    slide('Same grid, other formats', 'grid2', null, h('div.mats', null, ['event', 'menu', 'price'].map(id => sel('grid', h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title))))];
}
/* ---- materials ---- */
function useSlides() {
  const m = id => sel('mat:' + id, h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title);
  return [slide('Post, story, banner', 'usea', null, h('div.mats', null, ['dish', 'event', 'banner'].map(m))), slide('Print', 'useb', null, h('div.mats', null, ['notice', 'menu', 'price'].map(m))),
    slide('Stories on a phone', 'phones', null, h('div.mats', null, [['A', 'Name only'], ['B', 'Logo and name'], ['C', 'Colour fade'], [null, 'Announcement']].map(([l, t]) => phone(l, t))))];
}
function phone(l, t) {
  const av = h('i.av', null, mark()), pct = v => v / 19.2 + '%', top = h('div.zone', { style: { top: 0, height: pct(Engine.SAFE_TOP) } }), low = h('div.zone', { style: { bottom: 0, height: pct(Engine.SAFE_BOTTOM) } }, 'keep free of text'), cap = h('p', null, t);
  follow(() => { top.hidden = low.hidden = !st.zones; cap.className = l && st.style.story === l ? 'on' : ''; cap.textContent = t + (cap.className ? ', in use' : ''); });
  return sel(l ? 'story:' + l : 'mat:event', h('div.ph', null, h('div.phone', null, h('div.scr', null, l ? mat('story', () => st.style, () => content(true), l) : mat('event'), top, low, h('div.ig', null, h('div.prog', null, h('i'), h('i'), h('i')), h('div.who', null, av, h('b', null, 'cafelaguna.ahangama'), h('span', null, '2h')))), h('div.reply', null, 'Send message')), cap), t);
}
/* ---- compare and versions ---- */
function column(name, note, get, key) {
  const chips = h('div.chips'), el = h('div.colm', null, h('h3', null, name), h('p', null, note), chips, ['dish', 'event', 'notice', 'menu', 'price', 'banner'].map(id => mat(id, get)));
  follow(() => chips.replaceChildren(...Object.keys(ROLES).map(k => h('i', { style: { background: get().colors[k] } })))); return sel(key, el, name);
}
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
function compareSlides() { return [{ name: 'Same materials, side by side', auto: true, el: h('section.slide.auto', null, column('Draft', 'What you are editing now', () => st.style, 'draft'), st.variants.map(v => { const s = sane(v.style); return column(v.name, 'Saved ' + day(v.at), () => s, 'variant:' + v.id); })) }]; }
function versionSlides() {
  const list = [...st.versions].sort((a, b) => b.n - a.n);
  return [{ name: list.length ? 'Approved versions' : 'No approved version yet', auto: true, el: h('section.slide.auto', null, list.length ? list.map(v => { const s = sane(v.style); return column('Version ' + v.n, (v.id === st.current ? 'In use. ' : '') + 'Approved ' + day(v.at), () => s, 'version:' + v.id); }) : h('p.none', null, 'Press Approve when the style feels right. The approved style is kept here as version 1.')) }];
}

// The whole book on one board: a row per section, each opened by a divider.
function boardSlides() { return SECTIONS.flatMap(([id, name, make], r) => [...(id === 'core' ? [] : [{ ...divider(r + 1, name), at: 0 }]), ...make().map((f, i) => ({ ...f, at: i }))].map(f => ({ ...f, row: id }))); }

const SECTIONS = [['core', 'Core', coreSlides], ['voice', 'Voice', voiceSlides], ['logo', 'Logo', logoSlides], ['colour', 'Colour', colourSlides], ['type', 'Type', typeSlides], ['photo', 'Photo', photoSlides], ['graphics', 'Graphics', graphicsSlides], ['layout', 'Layout', layoutSlides], ['use', 'Materials', useSlides]];
const HOME = ['overview', 'Overview', boardSlides];
const EXTRA = [['compare', 'Compare', compareSlides], ['versions', 'Versions', versionSlides]];
