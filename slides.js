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
const slide = (name, cls, ...kids) => ({ name, el: h('section.slide.' + cls, { 'aria-label': name }, ...kids) });
const title = (t, note) => h('div.top', null, h('h2', null, t), note && h('p', null, note));
const back2 = (bg, W = 1920, H = 1080) => draw2(W, H, x => Engine.ground(x, st.style, bg, W, H), 'Brand background', '.bg');

/* ---- core and voice ---- */
function coreSlides() {
  const box = (k, t) => h('div', null, h('h3', null, t), ed('p', k, t));
  return [
    slide('Cover', 'cover', sel('art', back2('main'), 'Background'), sel('logo', h('div.mark', null, mark()), 'Logo'), ed('p.tag', 'tagline', 'Tagline')),
    slide('Core', 'core', h('div.big', null, h('h3', null, 'What we stand for'), ed('p', 'stand', 'What we stand for')), h('div.four', null, box('believe', 'What we believe in'), box('people', 'Who we are for'), box('differ', 'What sets us apart'), box('offer', 'What we offer')))
  ];
}
function voiceSlides() {
  return [slide('Voice', 'voice', title('Voice', 'Short sentences. Lowercase is fine. Facts before adjectives.'), h('div.three', null, [1, 2, 3].map(n => h('article', null, ed('h3', 'v' + n, 'Trait'), h('div.yes', null, h('small', null, 'We say'), ed('p', `v${n}yes`, 'We say')), h('div.no', null, h('small', null, 'We do not say'), ed('p', `v${n}no`, 'We do not say'))))))];
}
/* ---- logo ---- */
function logoSlides() {
  const tile = bg => sel('bg:' + bg, h('div.' + bg, null, mark()), 'On ' + bg);
  const photo = draw2(960, 540, x => { Engine.photo(x, st.style, images.focaccia, 0, 0, 960, 540, { fy: 0.2 }); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 0, 960, 540); }, 'Photo', '.bg');
  return [
    slide('Logo on colour', 'logos', tile('main'), tile('second'), tile('light'), h('div.photo', null, photo, mark())),
    slide('Logo in place', 'place', title('Logo in place', 'Position and size are shared by every material.'), h('div.mats', null, ['event', 'price', 'banner'].map(id => sel('logo', h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title))))
  ];
}
/* ---- colour ---- */
const rgbText = c => Color.rgb(c).map(v => Math.round(v * 255)).join(' ');
function colourSlides() {
  const pal = h('div.pal', null, Object.keys(ROLES).map(k => { const hexT = h('b'), rgbT = h('span'); follow(() => { hexT.textContent = st.style.colors[k]; rgbT.textContent = 'RGB ' + rgbText(st.style.colors[k]); }); return sel('role:' + k, h('div.' + k, { tabindex: 0, role: 'button', 'aria-label': 'Edit ' + ROLES[k][0] }, h('h3', null, ROLES[k][0]), h('p', null, ROLES[k][1]), hexT, rgbT), ROLES[k][0]); }));
  const list = h('div.list'); let key = '';
  follow(() => { const c = st.style.colors, k = [c[st.base], c.light, st.wheel, st.base, st.keep].join(); if (k === key) return; key = k; list.replaceChildren(...schemes().map(r => h('div.sch', null, h('div', null, h('h3', null, r.n), h('p', null, r.t)), h('div.sws', null, r.lead && h('i', { style: { background: r.lead } }), r.set.map(v => h('button', { type: 'button', 'data-sel': 'swatch:' + v, 'data-name': v, 'aria-label': 'Pick ' + v, style: { background: v, color: inkOn(v) } }, v))), h('button.use', { type: 'button', onclick: () => useSet(r), 'aria-label': 'Use set: ' + r.n }, 'Use set')))); });
  const pairs = h('div.pairs'); let pk = ''; follow(() => { const c = st.style.colors, k = JSON.stringify([c, st.style.pairsOff]); if (k === pk) return; pk = k; pairs.replaceChildren(...Engine.pairs(st.style).map(p => h('div' + (p.on ? '' : '.off'), { 'data-sel': 'pair:' + p.key, 'data-name': `${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}`, tabindex: 0, role: 'button', style: { background: c[p.bg], color: c[p.ink] } }, h('b', null, 'we are open'), h('span', { style: { color: inkOn(c[p.bg]) } }, `${p.ratio.toFixed(1)} : 1`, h('em', null, p.level === 'no' ? 'too weak' : !p.on ? 'switched off' : p.level === 'large' ? 'large text only' : 'any text'))))); });
  return [
    slide('Palette', 'palette', pal),
    slide('Matching colours', 'match', h('div.side', null, h('h2', null, 'Matching colours'), h('p', null, 'Drag the wheel to turn the base colour. Click any swatch to use it.'), sel('wheel', wheelView(), 'Colour wheel')), list),
    slide('Text and background', 'pairing', title('Text and background', 'Small text needs 4.5 : 1, large text 3 : 1. Click a pair to allow it or switch it off.'), pairs)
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
  const face = (cls, name, use, abc) => h('div.' + cls, null, h('b', null, 'Aa'), h('div', null, h('h3', null, name), h('p', null, use), h('p.abc', null, abc)));
  return [slide('Typefaces', 'type', face('heavy', 'Block Berthold Heavy', 'Menu headings and short lowercase names', 'abcdefghijklmnopqrstuvwxyz 0123456789'), face('reg', 'Block Berthold', 'Headlines, dish names, prices', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789'), face('arial', 'Arial', 'Everything you read: details, menus, price lists', 'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq')),
    slide('Type in use', 'inuse', back2('main'), ed('h2', 'typeHead', 'Headline'), ed('p', 'typeText', 'Text'))];
}
/* ---- photo ---- */
function photoSlides() {
  const plain = { ...DEFAULT, photo: DEFAULT.photo }, W = 640, H = 860, one = (s, k, w, hh, label) => draw2(w, hh, x => Engine.photo(x, s(), images[k()], 0, 0, w, hh, { fy: Engine.PHOTOS[k()].fy ?? 0.55 }), label);
  const rest = ['bananabread', 'icedlatte', 'oats', 'focaccia'];
  return [slide('Photo treatment', 'photos', h('div.txt', null, h('h2', null, 'Photo'), ed('p', 'photo', 'Photo direction')), sel('photo', h('figure', null, one(() => plain, () => st.shot, W, H, 'Original'), h('figcaption', null, 'Original')), 'Original'), sel('photo', h('figure', null, one(() => st.style, () => st.shot, W, H, 'Treated'), h('figcaption', null, 'With our treatment')), 'Treated')),
    slide('Photo set', 'set', rest.map(k => sel('shot:' + k, one(() => st.style, () => k, 480, 1080, Engine.PHOTOS[k].name), Engine.PHOTOS[k].name)))];
}
/* ---- graphics ---- */
const PATTERNS = [['none', 'Plain'], ['water', 'Water'], ['pebbles', 'Pebbles'], ['letters', 'Logo']];
function graphicsSlides() {
  const tiles = PATTERNS.map(([v, t]) => { const b = h('button.pat', { type: 'button', onclick: () => change(s => s.art.pattern = v) }, draw2(480, 760, x => Engine.ground(x, { ...st.style, art: { ...st.style.art, pattern: v } }, 'main', 480, 760), t), h('span', null, t)); follow(() => b.setAttribute('aria-pressed', String(st.style.art.pattern === v))); return sel('art', b, t); });
  const icons = draw2(620, 260, x => { const s = st.style, col = Engine.ink(s, 'second', true); Engine.icon.back = s.colors.second; if (s.art.icons === 'none') { x.fillStyle = col; x.font = '34px Arial, Arimo, sans-serif'; x.fillText('No icons, words only', 60, 142); } else ['date', 'time', 'place'].forEach((k, i) => Engine.icon(x, k, 60 + i * 190, 70, 120, col, s.art.icons)); }, 'Icons');
  const shade = draw2(620, 560, x => { const s = st.style; Engine.photo(x, s, images.cappuccino, 0, 0, 620, 560, { fy: 0.45 }); Engine.tint(x, s, 620, 230, 560, '#000000', 0.75); x.fillStyle = s.colors.light; x.font = '64px "Block Berthold"'; x.fillText('cappuccino', 40, 510); }, 'Shade under text');
  return [slide('Patterns', 'patterns', title('Backgrounds and patterns', 'Click a background to use it everywhere.'), h('div.tiles', null, tiles)),
    slide('Details', 'details', title('Details'), h('div.cells', null, sel('art', h('div.second', null, icons, h('span', null, 'Icons')), 'Icons'), sel('art', h('div.tagcell', null, h('b', null, '2000 rs'), h('span', null, 'Price tag')), 'Price tag'), sel('art', h('div.round', null, h('i'), h('span', null, 'Corner radius')), 'Corner radius'), sel('art', h('div.shade', null, shade), 'Shade under text')))];
}
/* ---- layout ---- */
function layoutSlides() {
  const guide = id => { const M = Engine.MATERIALS[id], g = h('i.guide'), d = sel('grid', h('div.' + id, null, mat(id), g), M.title); follow(() => { const m = Math.max(st.style.grid.margin, id === 'banner' ? 2.5 : 0); g.hidden = !st.guides; g.style.inset = `${m * M.W / M.H}% ${m}%`; }); return d; };
  return [slide('Grid', 'grid', title('Layout', 'One set of margins, spacing and alignment for every format.'), h('div.mats', null, guide('dish'), guide('banner'))),
    slide('Same grid, other formats', 'grid2', h('div.mats', null, ['event', 'menu', 'price'].map(id => sel('grid', h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title))))];
}
/* ---- materials ---- */
function useSlides() {
  const m = id => sel('mat:' + id, h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title);
  return [slide('Materials', 'six', h('div.a', null, ['dish', 'event', 'notice', 'menu'].map(m)), h('div.b', null, ['price', 'banner'].map(m))),
    slide('Stories on a phone', 'phones', [['A', 'Name only'], ['B', 'Logo and name'], ['C', 'Colour fade'], [null, 'Announcement']].map(([l, t]) => phone(l, t)))];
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

const SECTIONS = [['core', 'Core', coreSlides], ['voice', 'Voice', voiceSlides], ['logo', 'Logo', logoSlides], ['colour', 'Colour', colourSlides], ['type', 'Type', typeSlides], ['photo', 'Photo', photoSlides], ['graphics', 'Graphics', graphicsSlides], ['layout', 'Layout', layoutSlides], ['use', 'Materials', useSlides]];
const EXTRA = [['compare', 'Compare', compareSlides], ['versions', 'Versions', versionSlides]];
