'use strict';
// The work surfaces. Every view is one 1920 x 1080 artboard; its settings are in panels.js under the same id.
const pics = new Set(); // canvases on screen, repainted when the brand changes
function pic(W, H, paint, label, cls = '') { const c = h('canvas' + cls, { role: 'img', 'aria-label': label, style: { aspectRatio: W + '/' + H } }); pics.add({ c, W, paint }); return c; }
const draw2 = (W, H, fn, label, cls) => pic(W, H, (c, px) => Engine.custom(c, W, H, px, fn), label, cls);
const mat = (id, get = () => st.style, data = content, extra) => { const M = Engine.MATERIALS[id]; return pic(M.W, M.H, (c, px) => Engine.render(c, id, get(), data(), images, px, extra), M.title + ', ' + M.format); };
const sel = (key, el, label) => { el.dataset.sel = key; if (label) el.dataset.name = label; return el; };
function vars(el, s) { for (const k in ROLES) { el.style.setProperty('--' + k, s.colors[k]); el.style.setProperty('--on-' + k, Engine.ink(s, k, true)); el.style.setProperty('--small-' + k, Engine.ink(s, k, false)); } el.style.setProperty('--hot', Engine.ink(s, 'light', true, 'main')); const t = s.type; for (const [k, v] of [['hs', t.headSize / 100], ['hlh', t.headLh], ['htr', t.headTrack / 100 + 'em'], ['hws', t.headWord / 100 + 'em'], ['hcase', { typed: 'none', lower: 'lowercase', upper: 'uppercase' }[t.headCase]], ['ts', t.textSize / 100], ['tlh', t.textLh], ['ttr', t.textTrack / 100 + 'em']]) el.style.setProperty('--' + k, v); }
// Text that is edited right on the slide.
function ed(tag, key, label) {
  const e = h(tag, { contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': label, spellcheck: 'false' }); if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'; e.classList.add('ed');
  e.addEventListener('input', () => change(s => s.text[key] = e.textContent.replace(/\s+/g, ' ').trim().slice(0, 400), 't' + key));
  e.addEventListener('paste', ev => { ev.preventDefault(); document.execCommand('insertText', false, ev.clipboardData.getData('text/plain').replace(/\s+/g, ' ')); });
  e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); e.blur(); } }); e.addEventListener('blur', () => { e.textContent = st.style.text[key]; });
  follow(() => { if (document.activeElement !== e) e.textContent = st.style.text[key]; }); return sel('text', e);
}
const mark = (cls = '') => { const s = svg('<svg viewBox="33 14 334 77" aria-label="laguna" role="img"><path fill="currentColor"/></svg>'); s.firstChild.setAttribute('d', LOGO_PATH); if (cls) s.setAttribute('class', cls); return s; };
const board = (cls, ...kids) => h('section.slide.' + cls, null, ...kids);
const ground = bg => draw2(1920, 1080, x => Engine.ground(x, st.style, bg, 1920, 1080), 'Brand colour', '.bg');
const link = (id, el, label) => sel('go:' + id, el, label);

/* ---- brand ---- */
const allView = () => board('all', h('div', null, [['post', 'dish'], ['event', 'event'], ['story', 'story'], ['banner', 'banner']].map(([v, id]) => link(v, h('div.' + id, null, mat(id, () => st.style, () => content(id === 'story'))), Engine.MATERIALS[id].title))),
  h('div', null, [['poster', 'notice'], ['menu', 'menu'], ['price', 'price']].map(([v, id]) => link(v, h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title)), [2, 5].map(i => link('profile', h('div.post', null, tileOf(i, 'Instagram post')), 'Instagram profile'))));
function colourView() {
  const pal = h('div.pal', null, Object.keys(ROLES).map(k => { const hexT = h('span'); follow(() => hexT.textContent = st.style.colors[k]); return sel('role:' + k, h('div.' + k, { tabindex: 0, role: 'button', 'aria-label': 'Edit ' + ROLES[k][0] }, h('h3', null, ROLES[k][0]), hexT, h('p', null, ROLES[k][1])), ROLES[k][0]); }));
  return board('palette', pal);
}
function contrastView() {
  const pairs = h('div.pairs'); let pk = ''; follow(() => { const c = st.style.colors, k = JSON.stringify([c, st.style.pairsOff]); if (k === pk) return; pk = k; const all = Engine.pairs(st.style).filter(p => p.level !== 'no'); pairs.style.gridTemplateColumns = `repeat(${all.length < 10 ? 3 : 4},1fr)`; pairs.replaceChildren(...all.map(p => h('div' + (p.on ? '' : '.off'), { 'data-sel': 'pair:' + p.key, 'data-name': `${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}`, tabindex: 0, role: 'button', style: { background: c[p.bg], color: c[p.ink] } }, h('b', null, 'lunch of the week'), h('span', { style: { color: inkOn(c[p.bg]) } }, p.ratio.toFixed(1), h('em', null, !p.on ? 'Switched off' : p.level === 'large' ? 'Headlines and logo' : 'Any text'))))); });
  return board('pairing', pairs);
}
const sampleText = k => { const e = h('p.blk'); follow(() => e.textContent = st.sample[k]); return e; };
const headlinesView = () => board('heads', h('div.a', null, ground('main'), ed('p.blk', 'typeHead', 'Headline')), h('div.b', null, sampleText('title'), sampleText('name')));
const textView = () => board('texts', ed('p.lead', 'typeText', 'Lead'), h('div.cols', null, h('p', null, 'No meat, no fish. Eggs and dairy are on the menu. Ask us about anything else, we know what is in every dish and we are happy to change it.'), h('p', null, 'Coworking passes run from one day to a month. There is fast wifi, a quiet room for calls and a big table by the window. Coffee is not included, but it is close.'), h('ul', null, [['cappuccino', '900 rs'], ['iced latte', '1000 rs'], ['kombucha', '1100 rs'], ['homemade banana bread', '900 rs']].map(([a, b]) => h('li', null, h('span', null, a), h('span', null, b))))), h('small', null, 'Open every day 8:00–18:00. Ahangama, Sri Lanka.'));
function logoView() {
  const tile = bg => h('div.' + bg, null, mark(), h('i')), el = board('logos', h('div.quad', null, tile('main'), tile('second'), tile('light'), h('div.photo', null, draw2(657, 540, x => { Engine.photo(x, st.style, images.focaccia, 0, 0, 657, 540, { fy: 0.24 }); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 657, 540); }, 'Photo', '.bg'), mark(), h('i'))), h('div.live', null, mat('event')));
  follow(() => el.classList.toggle('space', st.space)); return el;
}
function photoView() {
  const plain = { ...DEFAULT, photo: DEFAULT.photo }, one = (s, label) => h('figure', null, draw2(960, 1080, x => Engine.photo(x, s(), images[st.shot], 0, 0, 960, 1080, { fy: Engine.PHOTOS[st.shot].fy ?? 0.55 }), label), h('figcaption', null, label));
  return board('two', one(() => plain, 'Before'), one(() => st.style, 'After'));
}
function gridView() {
  const guide = id => { const M = Engine.MATERIALS[id], g = h('i.guide'); follow(() => { const m = id === 'banner' ? Math.max(st.style.grid.margin * 0.7, 2.5) : Math.max(st.style.grid.margin, id === 'event' ? 5 : 0); g.hidden = !st.guides; g.style.inset = `${m * M.W / M.H}% ${m}%`; }); return h('div.' + id, null, mat(id), g); };
  return board('grid', guide('dish'), guide('event'), guide('banner'));
}
const messageView = () => board('message', ed('p.blk', 'stand', 'What we stand for'), h('div.four', null, [['believe', 'We believe'], ['people', 'We are for'], ['differ', 'What sets us apart'], ['offer', 'We offer']].map(([k, t]) => h('div', null, h('h3', null, t), ed('p', k, t)))));
const voiceView = () => board('voice', [1, 2, 3].map(n => h('article', null, ed('h3', 'v' + n, 'Trait'), ed('p.blk', `v${n}yes`, 'We say'), h('div.no', null, h('span', null, 'Not like this'), ed('p', `v${n}no`, 'We do not say')))));

/* ---- materials ---- */
// Shown in a real setting or as a flat design.
const mocked = () => st.show === 'mock';
const flat = (...ids) => board('flat', ids.map(id => h('div.' + id, null, mat(id))));
const postView = () => mocked() ? board('onepost', h('div.left', null, device(1.12, postScreen())), h('div.right', null, mat('dish'))) : flat('dish');
const storyView = () => board('stories', [['A', 'Name only'], ['B', 'Logo and name'], ['C', 'Colour fade']].map(([l, t]) => { const cap = h('p.capt'), M = Engine.MATERIALS.story; follow(() => { const on = st.style.story === l; cap.classList.toggle('on', on); cap.textContent = t + (on ? ', in use' : ''); }); return sel('story:' + l, h('div', null, mocked() ? device(1.1, storyScreen(l)) : h('div.st0', null, mat('story', () => st.style, () => content(true), l)), cap), t); }));
const eventView = () => mocked() ? scene('hand', storyScreen(null), 393, 852) : flat('event');
const profileView = () => mocked() ? scene('table', profileScreen(), 393, 852) : board('wall', ground('main'), device(1.12, profileScreen()), h('div.tiles', null, Engine.FEED.map((f, i) => sel('tile:' + i, h('div', null, tileOf(i, 'Post ' + (i + 1))), 'Post ' + (i + 1)))));
const posterView = () => mocked() ? scene('wall', draw2(1240, 1930, x => (Engine.layouts[st.style.layout]?.notice || Engine.MATERIALS.notice.draw)(x, st.style, content().notice, 1240, 1930, undefined, undefined, images), 'Poster'), 1240, 1930) : flat('notice');
// The whole sheet, and its upper part close to printed size.
const sheet = id => board('sheet', h('div.page', null, mat(id)), h('div.zoom', null, mat(id)));
const bannerView = () => board('flat', h('div.banner', null, mat('banner')));

// Darkened yellow turns into muddy olive, so yellows stay golden and carry dark text instead.
const fitText = c => { const [L, C, H] = Color.lch(c); if (H > 65 && H < 125 && C > 0.04) return L < 0.74 || st.keep ? Color.lchHex(0.8, Math.max(C, 0.12), Math.min(H, 92)) : c; return st.keep ? Color.readable(c, st.style.colors.light) : c; };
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
/* ---- compare and versions ---- */
function column(name, note, get, key) {
  const chips = h('div.chips'), el = h('div.colm', null, h('h3', null, name), h('p', null, note), chips, ['dish', 'event', 'notice', 'menu', 'price', 'banner'].map(id => mat(id, get)));
  follow(() => chips.replaceChildren(...Object.keys(ROLES).map(k => h('i', { style: { background: get().colors[k] } })))); return sel(key, el, name);
}
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const compareView = () => h('section.slide.auto', null, column('Draft', 'What you are editing now', () => st.style, 'draft'), st.variants.map(v => { const s = sane(v.style); return column(v.name, 'Saved ' + day(v.at), () => s, 'variant:' + v.id); }));
function versionsView() {
  const list = [...st.versions].sort((a, b) => b.n - a.n);
  return h('section.slide.auto', null, list.length ? list.map(v => { const s = sane(v.style); return column('Version ' + v.n, (v.id === st.current ? 'In use. ' : '') + 'Approved ' + day(v.at), () => s, 'version:' + v.id); }) : h('p.none', null, 'Press Approve when the style feels right. The approved style is kept here as version 1.'));
}

// The list on the left. One click opens one artboard. null draws a line between groups.
const VIEWS = [
  ['all', 'Everything', allView], null,
  ['colour', 'Colour', colourView], ['contrast', 'Contrast', contrastView], ['headlines', 'Headlines', headlinesView], ['text', 'Text', textView], ['logo', 'Logo', logoView], ['photo', 'Photo', photoView], ['grid', 'Grid', gridView], ['message', 'Message', messageView], ['voice', 'Voice', voiceView], null,
  ['post', 'Post', postView], ['story', 'Dish story', storyView], ['event', 'Announcement', eventView], ['profile', 'Instagram profile', profileView], ['poster', 'Poster', posterView], ['menu', 'Menu', () => sheet('menu')], ['price', 'Coworking prices', () => sheet('price')], ['banner', 'Website banner', bannerView], null,
  ['compare', 'Variants', compareView], ['versions', 'Versions', versionsView]
];
