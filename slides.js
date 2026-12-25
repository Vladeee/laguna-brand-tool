'use strict';
// The work surfaces. Every view is one 1920 x 1080 artboard; its settings are in panels.js.
const pics = new Set(); // canvases on screen, repainted when the brand changes
function pic(W, H, paint, label, cls = '') { const c = h('canvas' + cls, { role: 'img', 'aria-label': label, style: { aspectRatio: W + '/' + H } }); pics.add({ c, W, paint }); return c; }
const draw2 = (W, H, fn, label, cls) => pic(W, H, (c, px) => Engine.custom(c, W, H, px, fn), label, cls);
const mat = (id, kind, quiet) => { const M = Engine.MATERIALS[id], c = pic(M.W, M.H, (c, px) => { Engine.render(c, id, st.style, content(), images, px, kind, !quiet && gridOn()); if (!quiet) outline(c); }, M.title + ', ' + M.format); if (!quiet) c.dataset.mat = id; return c; };
// Shows for a moment where a text style stands, after a click on it.
function outline(c) { if (Date.now() > st.lit) return; const x = c.getContext('2d'); x.strokeStyle = '#0D99FF'; x.lineWidth = 4; for (const m of c.marks) if (m.key === st.text) x.strokeRect(m.x - 12, m.y - 12, m.w + 24, m.h + 24); }
const sel = (key, el, label) => { el.dataset.sel = key; if (label) el.dataset.name = label; return el; };
function vars(el, s) { for (const k in ROLES) { el.style.setProperty('--' + k, s.colors[k]); el.style.setProperty('--on-' + k, Engine.ink(s, k, true)); el.style.setProperty('--small-' + k, Engine.ink(s, k, false)); } el.style.setProperty('--hot', Engine.ink(s, 'light', true, 'main')); const a = s.tHead; for (const [k, v] of [['hfont', a.font === 'arial' ? 'Arial,Arimo,sans-serif' : a.font === 'heavy' ? '"Block Berthold Heavy"' : '"Block Berthold"'], ['hlh', a.lh], ['htr', a.track / 100 + 'em'], ['hws', a.word / 100 + 'em'], ['hcase', { typed: 'none', lower: 'lowercase', upper: 'uppercase' }[a.case]]]) el.style.setProperty('--' + k, v); }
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

const link = (id, el, label) => sel('go:' + id, el, label);

/* ---- brand ---- */
const allView = () => { const open = id => link(Engine.MATERIALS[id].view, h('div.' + id, null, mat(id)), Engine.MATERIALS[id].title), of = g => Engine.LIST.filter(id => Engine.MATERIALS[id].group === g).map(open);
  return board('all', h('h3', null, 'Print, A4'), h('div', null, of('print')), h('h3', null, 'Instagram'), h('div', null, of('digital'), [2, 5].map(i => link('profile', h('div.tile', null, tileOf(i, 'Instagram post')), 'Profile grid')))); };
const messageView = () => board('message', ed('p.blk', 'stand', 'What we stand for'), h('div.four', null, [['believe', 'We believe'], ['people', 'We are for'], ['differ', 'What sets us apart'], ['offer', 'We offer']].map(([k, t]) => h('div', null, h('h3', null, t), ed('p', k, t)))));
const voiceView = () => board('voice', [1, 2, 3].map(n => h('article', null, ed('h3', 'v' + n, 'Trait'), ed('p.blk', `v${n}yes`, 'We say'), h('div.no', null, h('span', null, 'Not like this'), ed('p', `v${n}no`, 'We do not say')))));

/* ---- materials ---- */
// Shown in a real setting or as a flat design.
const mocked = () => st.show === 'mock';
const flat = (...ids) => board('flat', ids.map(id => h('div.' + id, null, mat(id))));
const postView = () => mocked() ? board('onepost', h('div.left', null, device(1.12, postScreen())), h('div.right', null, mat('dish'))) : flat('dish');
const storyView = () => board('stories', [['A', 'Name only'], ['B', 'Logo and name'], ['C', 'Name on top']].map(([l, t]) => { const cap = h('p.capt'); follow(() => { const on = st.style.story === l; cap.classList.toggle('on', on); cap.textContent = t + (on ? ', in use' : ''); }); return sel('story:' + l, h('div', null, mocked() ? device(1.1, storyScreen(l)) : h('div.st0', null, mat('story', l)), cap), t); }));
const eventView = () => mocked() ? scene('hand', storyScreen(null), 393, 852) : flat('event');
const profileView = () => mocked() ? scene('table', profileScreen(), 393, 852) : board('wall', device(1.12, profileScreen()), h('div.tiles', null, Engine.FEED.map((f, i) => sel('tile:' + i, h('div', null, tileOf(i, 'Post ' + (i + 1))), 'Post ' + (i + 1)))));
const posterView = id => mocked() ? scene('wall', mat(id), 1240, 1754) : flat(id);

// Darkened yellow turns into muddy olive, so yellows stay golden and carry dark text instead.
const fitText = c => { const [L, C, H] = Color.lch(c); if (H > 65 && H < 125 && C > 0.04) return L < 0.74 || st.keep ? Color.lchHex(0.8, Math.max(C, 0.12), Math.min(H, 92)) : c; return st.keep ? Color.readable(c, cur().colors.light) : c; };
function schemes() {
  const b = cur().colors[st.base], out = Color.SCHEMES.map(([n, d, t]) => ({ n, t, lead: b, set: d.map(a => fitText(Color.rotate(b, a, st.wheel))) }));
  return [...out, { n: 'Monochrome', t: 'One hue, from deep to pale.', set: Color.mono(b), mono: true }, { n: 'Tinted neutrals', t: 'Light and dark with a hint of the base.', set: Color.neutrals(b), neutral: true }];
}
function useSet(r) {
  change(s => { const put = (k, v) => { if (v && !st.locks[k]) s.colors[k] = v; }, o = ['main', 'second', 'accent'].filter(k => k !== st.base);
    if (r.neutral) { put('light', r.set[0]); put('dark', r.set[3]); } else if (r.mono) { put(o[0], r.set[1]); put(o[1], r.set[0]); } else { put(o[0], r.set[0]); put(o[1], r.set[1] || Color.scale(s.colors[st.base], 0.62)); } });
}
function wheelView() {
  const c = h('canvas.wheel', { width: 704, height: 704, role: 'slider', tabindex: 0, 'aria-label': 'Hue of the base colour', 'aria-valuemin': '0', 'aria-valuemax': '359' });
  follow(() => { const x = c.getContext('2d'), b = cur().colors[st.base], R = 352; x.clearRect(0, 0, 704, 704);
    for (let a = 0; a < 360; a += 2) { x.beginPath(); x.arc(R, R, 340, (a - 91.2) * Math.PI / 180, (a - 88) * Math.PI / 180); x.arc(R, R, 218, (a - 88) * Math.PI / 180, (a - 91.2) * Math.PI / 180, true); x.fillStyle = Color.atAngle('#D0402C', a, st.wheel); x.fill(); }
    const A = Color.angle(b, st.wheel), at = d => { const t = (A + d - 90) * Math.PI / 180; return [R + Math.cos(t) * 279, R + Math.sin(t) * 279]; }, dot = (d, r, f, l) => { const [p, q] = at(d); x.beginPath(); x.arc(p, q, r, 0, 7); x.fillStyle = f; x.fill(); x.lineWidth = l; x.strokeStyle = '#fff'; x.stroke(); };
    c.setAttribute('aria-valuenow', Math.round(A)); c.setAttribute('aria-valuetext', b); new Set(Color.SCHEMES.flatMap(s => s[1])).forEach(d => dot(d, 19, fitText(Color.rotate(b, d, st.wheel)), 6)); dot(0, 50, b, 12); x.beginPath(); x.arc(R, R, 150, 0, 7); x.fillStyle = b; x.fill(); });
  const turn = a => change(s => s.colors[st.base] = Color.atAngle(s.colors[st.base], a, st.wheel), 'wheel');
  const move = e => { const b = c.getBoundingClientRect(); turn(Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI + 90); };
  c.addEventListener('pointerdown', e => { if (st.hand) return; c.setPointerCapture(e.pointerId); move(e); }); c.addEventListener('pointermove', e => { if (c.hasPointerCapture(e.pointerId)) move(e); });
  c.addEventListener('keydown', e => { const d = { ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3 }[e.key]; if (d) { e.preventDefault(); turn(Color.angle(cur().colors[st.base], st.wheel) + d); } }); return c;
}
// The list on the left. One click opens one artboard. A string names the group under it, the last word of an entry is its template.
const VIEWS = [
  ['all', 'Everything', allView],
  'Print, A4', ['poster', 'Poster', () => posterView('notice'), 'notice'], ['dishA4', 'Dish of the week', () => posterView('dishA4'), 'dishA4'], ['eventA4', 'Event', () => posterView('eventA4'), 'eventA4'], ['menu', 'Menu', () => posterView('menu'), 'menu'], ['price', 'Coworking prices', () => posterView('price'), 'price'],
  'Instagram', ['post', 'Dish post', postView, 'dish'], ['story', 'Dish story', storyView, 'story'], ['event', 'Event story', eventView, 'event'], ['profile', 'Profile grid', profileView, 'tile'],
  'Guides', ['message', 'Message', messageView], ['voice', 'Voice', voiceView]
];
