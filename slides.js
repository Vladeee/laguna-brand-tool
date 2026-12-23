'use strict';
// The brandbook. Every section is a set of 1920 x 1080 slides whose parts can be selected and edited in place.
const pics = new Set(); // canvases on screen, repainted when the brand changes
function pic(W, H, paint, label, cls = '') { const c = h('canvas' + cls, { role: 'img', 'aria-label': label, style: { aspectRatio: W + '/' + H } }); pics.add({ c, W, paint }); return c; }
const draw2 = (W, H, fn, label, cls) => pic(W, H, (c, px) => Engine.custom(c, W, H, px, fn), label, cls);
const mat = (id, get = () => st.style, data = content, extra) => { const M = Engine.MATERIALS[id]; return pic(M.W, M.H, (c, px) => Engine.render(c, id, get(), data(), images, px, extra), M.title + ', ' + M.format); };
const sel = (key, el, label) => { el.dataset.sel = key; if (label) el.dataset.name = label; return el; };
function vars(el, s) { for (const k in ROLES) { el.style.setProperty('--' + k, s.colors[k]); el.style.setProperty('--on-' + k, Engine.ink(s, k, true)); el.style.setProperty('--small-' + k, Engine.ink(s, k, false)); } el.style.setProperty('--hot', Engine.ink(s, 'light', true, 'main')); }
// Text that is edited right on the slide.
function ed(tag, key, label) {
  const e = h(tag, { contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': label, spellcheck: 'false' }); if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'; e.classList.add('ed');
  e.addEventListener('input', () => change(s => s.text[key] = e.textContent.replace(/\s+/g, ' ').trim().slice(0, 400), 't' + key));
  e.addEventListener('paste', ev => { ev.preventDefault(); document.execCommand('insertText', false, ev.clipboardData.getData('text/plain').replace(/\s+/g, ' ')); });
  e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); e.blur(); } }); e.addEventListener('blur', () => { e.textContent = st.style.text[key]; });
  follow(() => { if (document.activeElement !== e) e.textContent = st.style.text[key]; }); return sel('text', e);
}
const mark = (cls = '') => { const s = svg('<svg viewBox="33 14 334 77" aria-label="laguna" role="img"><path fill="currentColor"/></svg>'); s.firstChild.setAttribute('d', LOGO_PATH); if (cls) s.setAttribute('class', cls); return s; };
// Every slide has the same quiet frame: a small title, one or two short captions, and the way back to the overview.
const slide = (name, cls, caps, ...kids) => ({ name, el: h('section.slide.' + cls, { 'aria-label': name }, ...kids, h('header.hd', null, h('h2', null, name), (caps || []).map(c => h('p', null, c)), h('button.idx', { type: 'button' }, 'Overview'))) });
const fullPhoto = (k, W, H, fy, shade) => draw2(W, H, x => { Engine.photo(x, st.style, images[k], 0, 0, W, H, { fy }); if (shade) Engine.tint(x, st.style, W, H * 0.3, H, '#000000', shade); }, Engine.PHOTOS[k].name, '.bg');
const field2 = bg => draw2(1920, 1080, x => Engine.ground(x, st.style, bg, 1920, 1080), 'Brand colour', '.bg');

/* ---- core and voice ---- */
function coreSlides() {
  const box = (k, t) => h('div', null, h('h3', null, t), ed('p', k, t));
  return [
    { name: 'Cover', el: h('section.slide.cover', { 'aria-label': 'Cover' }, field2('main'), ed('p.tag', 'tagline', 'Tagline'), h('button.idx', { type: 'button' }, 'Overview'), sel('logo', h('div.mark', null, mark()), 'Logo')) },
    slide('What we stand for', 'stand', null, h('div.half', null, fullPhoto('cappuccino', 760, 1080, 0.5)), ed('p.big', 'stand', 'What we stand for')),
    slide('Core', 'core', null, h('div.four', null, box('believe', 'What we believe in'), box('people', 'Who we are for'), box('differ', 'What sets us apart'), box('offer', 'What we offer')))
  ];
}
function voiceSlides() {
  return [slide('Voice', 'voice', null, h('div.three', null, [1, 2, 3].map(n => h('article', null, ed('h3', 'v' + n, 'Trait'), ed('p', `v${n}yes`, 'We say'), h('div.no', null, h('span', null, 'Not like this'), ed('p', `v${n}no`, 'We do not say'))))))];
}
/* ---- logo ---- */
function logoSlides() {
  const tile = bg => sel('bg:' + bg, h('div.' + bg, null, mark()), 'On ' + bg);
  return [
    slide('Logo', 'onelogo', null, mark('one'), h('p.note', null, 'The wordmark is our only logo. Do not redraw it, outline it, stretch it or set it in another font.')),
    slide('Clear space', 'clear', null, h('div.zonebox', null, h('i'), mark()), h('p.note', null, 'Keep other things at least one letter “n” away from the logo on every side.')),
    slide('Logo colours', 'logos', null, h('div.quad', null, tile('main'), tile('second'), tile('light'), h('div.photo', null, draw2(960, 540, x => { Engine.photo(x, st.style, images.focaccia, 0, 0, 960, 540, { fy: 0.24 }); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 960, 540); }, 'Photo', '.bg'), mark())))
  ];
}
/* ---- colour ---- */
function colourSlides() {
  const options = h('div.options', null, [0, 1, 2].map(i => {
    const own = () => { const P = i === st.style.pal ? { colors: st.style.colors, depth: st.style.art.depth } : st.style.palettes[i]; return { ...st.style, colors: P.colors, art: { ...st.style.art, depth: P.depth } }; }, cap = h('span');
    const b = h('button.use', { type: 'button', onclick: () => usePalette(i) }, draw2(640, 1080, x => { const s = own(); Engine.ground(x, s, 'main', 640, 1080); Engine.logo(x, 120, 450, 400, Engine.ink(s, 'main', true), true); }, 'Main colour ' + (i + 1), '.bg'), cap);
    follow(() => { const s = own(); b.style.color = Engine.ink(s, 'main', true); b.setAttribute('aria-pressed', String(i === st.style.pal)); cap.replaceChildren(h('b', null, String(i + 1)), s.colors.main, h('em', null, i === st.style.pal ? 'In use' : 'Click to use')); }); return b;
  }));
  const pal = h('div.pal', null, Object.keys(ROLES).map(k => { const hexT = h('span'); follow(() => hexT.textContent = st.style.colors[k]); return sel('role:' + k, h('div.' + k, { tabindex: 0, role: 'button', 'aria-label': 'Edit ' + ROLES[k][0] }, h('h3', null, ROLES[k][0]), hexT, h('p', null, ROLES[k][1])), ROLES[k][0]); }));
  const tones = h('div.tones'); let tk = '';
  follow(() => { const c = st.style.colors, k = c.main + c.second + c.accent + c.dark; if (k === tk) return; tk = k; tones.replaceChildren(...['main', 'second', 'accent', 'dark'].map(r => h('div', null, Color.mono(c[r]).map(v => h('button', { type: 'button', 'data-sel': 'swatch:' + v, 'data-name': v, 'aria-label': `${ROLES[r][0]} tone ${v}`, style: { background: v, color: inkOn(v) } }, v))))); });
  const pairs = h('div.pairs'); let pk = ''; follow(() => { const c = st.style.colors, k = JSON.stringify([c, st.style.pairsOff]); if (k === pk) return; pk = k; pairs.replaceChildren(...Engine.pairs(st.style).filter(p => p.level !== 'no').map(p => h('div' + (p.on ? '' : '.off'), { 'data-sel': 'pair:' + p.key, 'data-name': `${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}`, tabindex: 0, role: 'button', style: { background: c[p.bg], color: c[p.ink] } }, h('b', null, 'lunch of the week'), h('span', { style: { color: inkOn(c[p.bg]) } }, p.ratio.toFixed(1), h('em', null, !p.on ? 'Switched off' : p.level === 'large' ? 'Headlines and logo' : 'Any text'))))); });
  return [
    slide('Main colour', 'optional', null, options),
    slide('Palette', 'palette', null, pal),
    slide('Tones', 'toning', ['Lighter and darker steps of each colour, for charts, forms and the website.'], tones),
    slide('Colour pairs', 'pairing', ['Only pairs that can be read. Small text needs a contrast of 4.5.', 'Click a pair to switch it off.'], pairs)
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
  const big = h('div.huge'); follow(() => big.textContent = st.style.text.typeHead);
  const face = (cls, name, use) => h('p.' + cls, null, name, h('span', null, use));
  return [slide('Fonts', 'fonts', null, h('div.names', null, face('heavy', 'Block Heavy', 'Menu and short names'), face('reg', 'Block Berthold', 'Headlines, dishes, prices'), face('arial', 'Arial', 'Details, lists, everything small'))),
    slide('Hierarchy', 'levels', null, h('div.lv', null, h('span', null, 'Headline. Block Berthold, line height 0.9'), ed('p.h1', 'typeHead', 'Headline'), h('span', null, 'Lead. Arial, line height 1.2'), ed('p.h2', 'typeText', 'Text'), h('span', null, 'Body. Arial, line height 1.4'), h('div.h3', null, h('p', null, 'No meat, no fish. Eggs and dairy are on the menu. Ask us about anything else.'), h('p', null, 'Coworking passes run from one day to a month. Coffee is not included, but it is close.')))),
    slide('Headline', 'crop', null, field2('main'), big)];
}
/* ---- photo ---- */
function photoSlides() {
  const plain = { ...DEFAULT, photo: DEFAULT.photo }, one = (s, k, w, hh, label) => draw2(w, hh, x => Engine.photo(x, s(), images[k()], 0, 0, w, hh, { fy: Engine.PHOTOS[k()].fy ?? 0.55 }), label);
  const cell = k => sel('shot:' + k, h('div', null, one(() => st.style, () => k, 480, 540, Engine.PHOTOS[k].name)), Engine.PHOTOS[k].name);
  return [slide('Photo direction', 'overphoto', null, fullPhoto('bananabread', 1920, 1080, 0.68, 0.9), ed('p.big', 'photo', 'Photo direction')),
    slide('Our photos', 'mosaic', null, h('div.cols', null, ['icedlatte', 'caponata', 'mangochia', 'focaccia', 'oats', 'cappuccino'].map(cell)), h('p.note', null, 'Daylight, wood and woven textures, hands in the frame. One dish per photo.')),
    slide('Photo treatment', 'treat', null, h('div.two', null, sel('photo', h('figure', null, one(() => plain, () => st.shot, 960, 1080, 'Original'), h('figcaption', null, 'Original')), 'Original'), sel('photo', h('figure', null, one(() => st.style, () => st.shot, 960, 1080, 'Treated'), h('figcaption', null, 'Ours')), 'Treated')))];
}
/* ---- layout ---- */
function layoutSlides() {
  const guide = id => { const M = Engine.MATERIALS[id], g = h('i.guide'), d = sel('grid', h('div.' + id, null, mat(id), g), M.title); follow(() => { const m = Math.max(st.style.grid.margin, id === 'banner' ? 2.5 : 0); g.hidden = !st.guides; g.style.inset = `${m * M.W / M.H}% ${m}%`; }); return d; };
  return [slide('Grid', 'grid', ['One set of margins, spacing and alignment for every format.'], h('div.mats', null, guide('dish'), guide('event'), guide('banner')))];
}
/* ---- instagram ---- */
function instagramSlides() {
  return [
    scene('hand', 'Story in hand', sel('mat:event', h('div.scrbox', null, storyScreen(null)), 'Announcement'), 393, 852),
    slide('Instagram', 'trio', null, field2('main'), h('div.phones', null, device(1.12, postScreen()), device(1.12, profileScreen()), device(1.12, storyScreen('B')))),
    slide('Profile grid', 'feedwall', ['Photos and colour take turns. The grid crops every post to 3:4.', 'Post at 1080 × 1350 and keep text away from the left and right edges.'], h('div.wall', null, Engine.FEED.map((f, i) => tileOf(i, 'Post ' + (i + 1))))),
    slide('Post', 'onepost', null, h('div.left', null, device(1.12, postScreen())), sel('mat:dish', h('div.right', null, mat('dish')), 'Dish of the week')),
    slide('Stories', 'stories', null, h('div.phones', null, [['A', 'Name only'], ['B', 'Logo and name'], ['C', 'Colour fade'], [null, 'Announcement']].map(([l, t]) => storyPhone(l, t, 0.98)))),
    scene('table', 'Profile on the table', h('div.scrbox', null, profileScreen()), 393, 852)
  ];
}
/* ---- materials ---- */
function useSlides() {
  const m = id => sel('mat:' + id, h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title);
  return [scene('wall', 'Poster on the wall', sel('mat:notice', h('div', null, draw2(1240, 1930, x => Engine.MATERIALS.notice.draw(x, st.style, content().notice, 1240, 1930), 'Poster')), 'Text notice'), 1240, 1930), slide('Print', 'useb', null, h('div.mats', null, ['notice', 'menu', 'price'].map(m))), slide('Post, story, banner', 'usea', null, h('div.mats', null, ['dish', 'event', 'banner'].map(m)))];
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

// The whole book on one board: a row per section.
const boardSlides = () => SECTIONS.flatMap(([id, , make]) => make().map((f, i) => ({ ...f, at: i, row: id })));

const SECTIONS = [['core', 'Core', coreSlides], ['voice', 'Voice', voiceSlides], ['logo', 'Logo', logoSlides], ['colour', 'Colour', colourSlides], ['type', 'Type', typeSlides], ['photo', 'Photo', photoSlides], ['layout', 'Layout', layoutSlides], ['instagram', 'Instagram', instagramSlides], ['use', 'Materials', useSlides]];
const HOME = ['overview', 'Overview', boardSlides];
const EXTRA = [['compare', 'Compare', compareSlides], ['versions', 'Versions', versionSlides]];
