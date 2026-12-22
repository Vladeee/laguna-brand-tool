'use strict';
{
const $ = s => document.querySelector(s), clone = o => JSON.parse(JSON.stringify(o));
// Small element builder. Strings become text, never markup.
function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.assign(e.style, v); else if (k in e && typeof v !== 'string' && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
}
const svg = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }; // fixed drawings only

/* ---- sample content ---- */
const LONG = 'slow-roasted pumpkin and chickpea curry with coconut sambol';
const view = { word: 'Lunch', photo: 'caponata', storyPhoto: 'mangochia', long: false, noPrice: false, cvd: '', zones: false };
function content(photo = view.photo) {
  return {
    dish: { word: view.word, photo, name: view.long ? LONG : Engine.PHOTOS[photo].name, price: view.noPrice ? '' : '2000 rs' },
    event: { title: view.long ? 'Postcard painting for complete beginners' : 'Postcard painting', date: 'Saturday 16 January', time: '16:00 to 18:00', place: 'Laguna, the big platform' },
    notice: { head: 'we are open', body: 'and we have great specialty coffee\nand really good vegetarian food and pastries', small: 'and a super nice private beach\nyou should check it out' },
    menu: { sections: [
      ['food', [[view.long ? LONG : 'caponata topped with eggs', 'with toasted sourdough', '1900 rs'], ['chickpea focaccia sandwich', 'tomato, lettuce, chickpea salad', '1800 rs'], ['pasta caponata', '', '2000 rs'], ['overnight oats', 'with caramelized bananas', '1400 rs'], ['matcha chia mango parfait', '', '1500 rs'], ['homemade banana bread', '', '900 rs']]],
      ['drinks', [['cappuccino', '', '900 rs'], ['iced latte', '', '1000 rs'], ['kombucha', '', '1100 rs']]]], note: 'No meat, no fish. Eggs and dairy are on the menu.' },
    price: { intro: 'Work a little, stay a while.', items: [['Daily pass', '', '2000 rs'], ['Weekday pass', 'Monday to Friday', '9000 rs'], ['Weekend pass', 'Saturday and Sunday', '3500 rs'], ['All week pass', 'Monday to Sunday', '11 000 rs'], ['Month pass', '30 days', '30 000 rs']], note: 'Sample prices' }
  };
}

const SITE = !window.claude; // true on the plain website, where nothing is shared between people

/* ---- state ---- */
const st = { style: clone(Engine.DEFAULT), panel: 'colour', wheel: 'paint', base: 'main', keep: true, photoPal: 'mangochia', pick: null, locks: {}, variants: [], versions: [], current: null, owner: false, db: null, ready: false, saved: '', undo: [], redo: [], loadedFrom: null };
const images = {}, TABS = [['materials', 'Materials'], ['stories', 'Story mockups'], ['compare', 'Compare'], ['versions', 'Versions']];
let tab = 'materials';
const ROLES = { main: ['Main', 'Signs, posters, big fields'], second: ['Second', 'Coworking, alternatives'], accent: ['Accent', 'Price tags, small marks'], light: ['Light', 'Paper and text on colour'], dark: ['Dark', 'Text on paper'] };
const FIGMA = [['Red', '#C53223'], ['Brick', '#9C3632'], ['Blue', '#015FA7'], ['Olive', '#A4AA80'], ['Deep green', '#5D6858'], ['Earth', '#927E6B'], ['Sand', '#D4BFB9'], ['Teal', '#2C7C98']];

// Stored styles are merged over the defaults and checked before use.
function sane(s) {
  const d = clone(Engine.DEFAULT); if (!s || typeof s !== 'object') return d;
  for (const k in d.colors) if (Color.valid(s.colors?.[k])) d.colors[k] = s.colors[k].toUpperCase();
  for (const g of ['grid', 'art', 'photo']) for (const k in d[g]) if (typeof s[g]?.[k] === typeof d[g][k]) d[g][k] = s[g][k];
  for (const k in s.pairsOff || {}) if (s.pairsOff[k] === true) d.pairsOff[k] = true;
  if ('ABC'.includes(s.story) && s.story) d.story = s.story; return d;
}
const same = (a, b) => JSON.stringify(sane(a)) === JSON.stringify(sane(b));
const liveVersion = () => st.versions.find(v => v.id === st.current);

let lastKey = '', lastAt = 0;
function change(fn, key = '') {
  const now = Date.now(); if (!key || key !== lastKey || now - lastAt > 900) { st.undo.push(clone(st.style)); if (st.undo.length > 60) st.undo.shift(); }
  lastKey = key; lastAt = now; st.redo = []; fn(st.style); paint(); acts(); saveDraft();
}
function step(from, to) { if (!st[from].length) return; st[to].push(clone(st.style)); st.style = st[from].pop(); lastKey = ''; draw(); saveDraft(); }

/* ---- saving ---- */
let timer, busy = false, again = false, asked = false;
function saveDraft() {
  if (!st.owner || !st.db || !st.ready) return; clearTimeout(timer); st.saved = 'Saving…'; acts();
  timer = setTimeout(async function run() {
    if (busy) { again = true; return; } busy = true;
    try { await st.db.doc('drafts/main').set({ style: clone(st.style) }); st.saved = 'Draft saved'; } catch (e) { st.saved = 'Draft not saved'; say('The draft could not be saved. Your changes stay on this screen; make another change to try again.'); }
    busy = false; acts(); if (again) { again = false; run(); }
  }, 900);
}
async function write(fn, fail) { if (!st.db) { say('Saving is not available in this view.'); return false; } try { await fn(); return true; } catch (e) { say(e?.code === 'quota_exceeded' ? 'The storage of this page is full.' : fail); return false; } }
let sayT; function say(t) { const n = $('#note'); n.textContent = t; n.hidden = !t; clearTimeout(sayT); if (t) sayT = setTimeout(() => n.hidden = true, 7000); }

/* ---- painting ---- */
const canvases = new Set(); let frame = 0;
function material(id, get, data, o = {}) {
  const M = Engine.MATERIALS[id], c = h('canvas', { role: 'img', 'aria-label': M.title + ', ' + M.format });
  c.style.aspectRatio = M.W + '/' + M.H; const item = { c, id, get, data, extra: o.extra }; canvases.add(item);
  if (o.bare) return c;
  return h('button.mat', { type: 'button', style: { flex: `${M.W / M.H} 1 0` }, onclick: () => zoom(item), 'aria-label': 'Enlarge: ' + M.title }, c, h('span', null, h('b', null, M.title), h('span.fmt', null, M.format)));
}
function paint() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; const dpr = Math.min(devicePixelRatio || 1, 2);
  for (const i of canvases) { if (!i.c.isConnected) { canvases.delete(i); continue; } const w = i.c.clientWidth; if (w) Engine.render(i.c, i.id, i.get(), i.data(), images, w * dpr, i.extra); }
  for (const f of live) f(); }); }
let live = []; // panel parts that follow the style without being rebuilt
new ResizeObserver(() => paint()).observe($('#app'));

function zoom(i) {
  const c = h('canvas.zoom', { role: 'img', 'aria-label': 'Large preview' }), M = Engine.MATERIALS[i.id];
  open(h('div', null, c, h('button.x', { type: 'button', onclick: close }, 'Close')));
  const k = Math.min((innerWidth - 40) / M.W, (innerHeight - 40) / M.H, 1); c.style.width = M.W * k + 'px'; Engine.render(c, i.id, i.get(), i.data(), images, Math.min(M.W, M.W * k * Math.min(devicePixelRatio || 1, 2)), i.extra);
}
let back; function open(el) { back = document.activeElement; const m = $('#modal'); m.replaceChildren(el); m.hidden = false; el.querySelector('button.go,button')?.focus(); }
function close() { $('#modal').hidden = true; $('#modal').replaceChildren(); back?.focus?.(); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') close(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) close(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/^(text|)$/.test(e.target.type ?? 'x') && st.owner) { e.preventDefault(); e.shiftKey ? step('redo', 'undo') : step('undo', 'redo'); } });

/* ---- controls ---- */
const seg = (opts, get, set, label) => { const box = h('div.seg', { role: 'group', 'aria-label': label }), sync = () => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === get())));
  box.append(...opts.map(([v, t]) => h('button', { type: 'button', onclick: () => { set(v); sync(); } }, t))); sync(); return box; };
function slider(label, g, k, min, max, unit, stepBy = 1) {
  const out = h('output'), id = `s-${g}-${k}`, inp = h('input', { type: 'range', id, min: String(min), max: String(max), step: String(stepBy) });
  const sync = () => { const v = st.style[g][k]; if (+inp.value !== v) inp.value = v; out.textContent = unit === 'x' ? '× ' + v : (min < 0 && v > 0 ? '+' : '') + v + unit; };
  inp.value = st.style[g][k]; sync(); inp.addEventListener('input', () => { change(s => s[g][k] = +inp.value, id); sync(); }); return h('label.field', { for: id }, h('span', null, label, out), inp);
}
const segS = (label, g, k, opts) => h('div.field', null, h('span', null, label), seg(opts, () => st.style[g][k], v => change(s => s[g][k] = v), label));
const check = (label, get, set) => h('label.lab', null, h('input', { type: 'checkbox', checked: get(), onchange: e => set(e.target.checked) }), label);
const sec = (title, hint, ...kids) => h('section.sec', null, h('h3', null, title), hint && h('p.hint', null, hint), ...kids);
const inkOn = c => Color.contrast(c, '#FFFFFF') >= 3 ? '#FFFFFF' : '#000000';

/* ---- colour panel ---- */
function roleRow(k) {
  const pick = h('input', { type: 'color', 'aria-label': ROLES[k][0] + ' colour' }), hx = h('input.hex', { type: 'text', maxLength: 7, spellcheck: 'false', 'aria-label': ROLES[k][0] + ' HEX', id: 'hex-' + k });
  const lock = h('button.sq', { type: 'button', onclick: () => { st.locks[k] = !st.locks[k]; sync(); } });
  const sync = () => { const c = st.style.colors[k]; pick.value = c.toLowerCase(); if (document.activeElement !== hx) { hx.value = c; hx.removeAttribute('aria-invalid'); } const on = !!st.locks[k]; lock.setAttribute('aria-pressed', on); lock.setAttribute('aria-label', (on ? 'Unlock ' : 'Lock ') + ROLES[k][0]); lock.title = on ? 'Locked: sets do not change it' : 'Lock this colour';
    lock.replaceChildren(svg(`<svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2" ${on ? 'fill="currentColor"' : ''}/><path d="M8 11V8a4 4 0 0 1 ${on ? '8 0v3' : '7.5-1.5'}"/></svg>`)); };
  pick.addEventListener('input', () => change(s => s.colors[k] = pick.value.toUpperCase(), 'c-' + k));
  hx.addEventListener('input', () => { let v = hx.value.trim(); if (v && v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{3}$/i.test(v)) return; const ok = Color.valid(v); hx.setAttribute('aria-invalid', !ok); if (ok) change(s => s.colors[k] = v.toUpperCase(), 'c-' + k); });
  hx.addEventListener('blur', sync); live.push(sync); sync();
  return h('div.role', null, pick, h('span', null, h('b', null, ROLES[k][0]), h('small', null, ROLES[k][1])), hx, lock);
}
const fitText = c => st.keep ? Color.readable(c, st.style.colors.light) : c;
function schemeRows() {
  const base = st.style.colors[st.base], rows = Color.SCHEMES.map(([n, d, t]) => ({ n, t, lead: base, set: d.map(a => fitText(Color.rotate(base, a, st.wheel))), angles: d }));
  rows.push({ n: 'Monochrome', t: 'One hue, from deep to pale.', set: Color.mono(base), mono: true });
  rows.push({ n: 'Tinted neutrals', t: 'Light and dark with a hint of the base colour.', set: Color.neutrals(base), neutral: true }); return rows;
}
function useSet(r) {
  change(s => { const put = (k, v) => { if (v && !st.locks[k]) s.colors[k] = v; }, others = ['main', 'second', 'accent'].filter(k => k !== st.base);
    if (r.neutral) { put('light', r.set[0]); put('dark', r.set[3]); }
    else if (r.mono) { put(others[0], r.set[1]); put(others[1], r.set[0]); }
    else { put(others[0], r.set[0]); put(others[1], r.set[1] || Color.scale(st.style.colors[st.base], 0.62)); } });
}
function swatches(list, lead) {
  const box = h('div.sw'); if (lead) box.append(h('button.lead', { type: 'button', style: { background: lead, color: inkOn(lead) }, 'aria-label': 'Base colour ' + lead, onclick: () => choose(lead) }, lead));
  for (const [c, name] of list) box.append(h('button', { type: 'button', style: { background: c, color: inkOn(c) }, title: c, 'aria-label': (name ? name + ' ' : '') + c, 'aria-pressed': String(st.pick === c), onclick: () => choose(c) }, list.length > 6 ? '' : c)); return box;
}
let assignBox, matchBox;
function choose(c) { st.pick = st.pick === c ? null : c; drawAssign(); drawMatches(); }
function drawAssign() { assignBox.hidden = !st.pick; if (!st.pick) return; assignBox.replaceChildren(h('i', { style: { background: st.pick } }), h('b', null, 'Use as'), ...Object.keys(ROLES).map(k => h('button', { type: 'button', onclick: () => { const c = st.pick; st.pick = null; change(s => s.colors[k] = c); drawAssign(); drawMatches(); } }, ROLES[k][0]))); }
const palettes = {};
function drawMatches() {
  const rows = schemeRows().map(r => h('div.scheme', null, h('b', null, r.n), h('button', { type: 'button', onclick: () => useSet(r), 'aria-label': 'Use set: ' + r.n }, 'Use set'), h('p.hint', null, r.t), swatches(r.set.map(c => [c]), r.lead)));
  if (images[st.photoPal]) palettes[st.photoPal] ||= Color.fromPhoto(images[st.photoPal]);
  const sel = h('select', { 'aria-label': 'Photo for the palette', onchange: e => { st.photoPal = e.target.value; drawMatches(); } }, Object.entries(Engine.PHOTOS).map(([k, p]) => h('option', { value: k, selected: k === st.photoPal }, p.name)));
  rows.push(h('div.scheme', null, h('b', null, 'From a photo'), h('span'), h('p.hint', null, 'Colours that already live next to your food.'), sel, swatches((palettes[st.photoPal] || []).map(c => [c]))));
  rows.push(h('div.scheme', null, h('b', null, 'From your Figma file'), h('span'), h('p.hint', null, 'Backgrounds you already tried.'), swatches(FIGMA.map(([n, c]) => [c, n]))));
  matchBox.replaceChildren(...rows);
}
function wheelView() {
  const c = h('canvas', { width: 352, height: 352, role: 'slider', tabindex: '0', 'aria-label': 'Hue of the base colour', 'aria-valuemin': '0', 'aria-valuemax': '359' }), R = 176;
  const draw = () => { const x = c.getContext('2d'), base = st.style.colors[st.base]; x.clearRect(0, 0, 352, 352);
    for (let a = 0; a < 360; a += 3) { x.beginPath(); x.arc(R, R, 150, (a - 92) * Math.PI / 180, (a - 87.5) * Math.PI / 180); x.arc(R, R, 96, (a - 87.5) * Math.PI / 180, (a - 92) * Math.PI / 180, true); x.fillStyle = Color.atAngle('#D0402C', a, st.wheel); x.fill(); }
    const A = Color.angle(base, st.wheel), marks = new Set(Color.SCHEMES.flatMap(s => s[1])); c.setAttribute('aria-valuenow', Math.round(A)); c.setAttribute('aria-valuetext', base);
    const at = d => { const t = (A + d - 90) * Math.PI / 180; return [R + Math.cos(t) * 123, R + Math.sin(t) * 123]; };
    for (const d of marks) { const [a, b] = at(d); x.beginPath(); x.arc(a, b, 11, 0, 7); x.fillStyle = fitText(Color.rotate(base, d, st.wheel)); x.fill(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); }
    const [a, b] = at(0); x.beginPath(); x.arc(a, b, 26, 0, 7); x.fillStyle = base; x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); x.lineWidth = 2; x.strokeStyle = '#0006'; x.stroke();
    x.beginPath(); x.arc(R, R, 62, 0, 7); x.fillStyle = base; x.fill(); };
  const turn = a => change(s => s.colors[st.base] = Color.atAngle(s.colors[st.base], a, st.wheel), 'wheel');
  const move = e => { const b = c.getBoundingClientRect(); turn(Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI + 90); };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); move(e); }); c.addEventListener('pointermove', e => { if (c.hasPointerCapture(e.pointerId)) move(e); });
  c.addEventListener('keydown', e => { const d = { ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3 }[e.key]; if (d) { e.preventDefault(); turn(Color.angle(st.style.colors[st.base], st.wheel) + d); } });
  live.push(draw); draw(); return c;
}
function pairsView() {
  const box = h('div.pairs'), warn = h('p.warn', { role: 'status' });
  const sync = () => { box.replaceChildren(...Engine.pairs(st.style).map(p => { const c = st.style.colors, no = p.level === 'no';
    return h('label.pair' + (no ? '.no' : ''), null, h('i', { style: { background: c[p.bg], color: c[p.ink] } }, 'Ag'), h('span', null, h('b', null, p.ratio.toFixed(1) + ' : 1'), `${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}. `, no ? 'Too weak' : p.level === 'large' ? 'Large text only' : 'Any text'),
      h('input', { type: 'checkbox', checked: p.on, disabled: no, 'aria-label': `Allow ${ROLES[p.ink][0]} on ${ROLES[p.bg][0]}`, onchange: e => change(s => { if (e.target.checked) delete s.pairsOff[p.key]; else s.pairsOff[p.key] = true; }) })); }));
    const bad = Engine.problems(st.style); warn.hidden = !bad.length; warn.textContent = bad.length ? `No readable colour for small text on: ${bad.map(b => ROLES[b][0]).join(', ')}. Black or white is used there for now.` : ''; };
  live.push(sync); sync(); return [warn, box];
}
function balance() { const b = h('div.bal'), sync = () => { const c = st.style.colors; b.replaceChildren(...[['main', 60], ['light', 30], ['accent', 10]].map(([k, n]) => h('span', { style: { flex: String(n), background: c[k], color: inkOn(c[k]) } }, n + '%'))); }; live.push(sync); sync(); return b; }
function colourPanel() {
  matchBox = h('div.stack', { style: { gap: '20px' } }); assignBox = h('div.assign', { hidden: true }); let key = '';
  const refresh = () => { const k = [st.style.colors[st.base], st.style.colors.light, st.wheel, st.base, st.keep].join(); if (k !== key) { key = k; drawMatches(); } }; live.push(refresh);
  const out = [sec('Brand colours', null, ...Object.keys(ROLES).map(roleRow)),
    sec('Find matching colours', 'Turn the wheel or pick a base colour. Tap any swatch to use it.',
      h('div.wheel', null, wheelView(), h('div.stack', null, h('label.field', null, h('span', null, 'Base'), h('select', { onchange: e => { st.base = e.target.value; paint(); } }, ['main', 'second', 'accent'].map(k => h('option', { value: k, selected: k === st.base }, ROLES[k][0])))),
        h('label.field', null, h('span', null, 'Wheel'), h('select', { onchange: e => { st.wheel = e.target.value; paint(); } }, [['paint', 'Painter (red, yellow, blue)'], ['even', 'Even brightness (OKLCH)'], ['screen', 'Screen (HSL)']].map(([v, t]) => h('option', { value: v, selected: v === st.wheel }, t)))))),
      check('Darken matches until light text reads on them', () => st.keep, v => { st.keep = v; paint(); }), matchBox, assignBox),
    sec('Text and background pairs', 'Small text needs 4.5 : 1, large text 3 : 1. Switched-off pairs are never used.', ...pairsView()),
    sec('Balance 60 / 30 / 10', 'A rule of thumb: main colour, calm space, small accents.', balance())];
  refresh(); return out;
}
function layoutPanel() {
  return [sec('Grid', null, slider('Margins', 'grid', 'margin', 1.5, 8, '%', 0.5), slider('Spacing', 'grid', 'gap', 0.6, 1.6, 'x', 0.1), segS('Text alignment', 'grid', 'align', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]), h('p.hint', null, 'The text notice stays centred, as in Figma.')),
    sec('Logo', null, segS('Position', 'grid', 'logoPos', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]), slider('Size', 'grid', 'logoSize', 20, 55, '%')),
    sec('Photo and text', null, slider('Photo share', 'grid', 'photo', 30, 70, '%'), check('Dish overlaps the headline', () => st.style.grid.overlap, v => change(s => s.grid.overlap = v))),
    sec('Fonts', 'Block Berthold for headlines, Arial for text. Both are fixed.')];
}
function artPanel() {
  return [sec('Backgrounds', null, slider('Gradient depth', 'art', 'depth', 0, 1, '', 0.1), segS('Pattern', 'art', 'pattern', [['none', 'None'], ['water', 'Water'], ['pebbles', 'Pebbles'], ['letters', 'Logo']]), slider('Pattern strength', 'art', 'patternOpacity', 4, 30, '%'), h('p.hint', null, 'There are no patterns in Figma. These three are proposals.')),
    sec('Details', null, segS('Icons', 'art', 'icons', [['none', 'None'], ['line', 'Line'], ['solid', 'Solid']]), slider('Corner radius', 'art', 'radius', 0, 80, ' px', 4), slider('Shade under text on photos', 'art', 'tint', 0, 100, '%', 5)),
    sec('Photo treatment', 'Applied by the page. The dish itself is never redrawn.', slider('Light', 'photo', 'light', -40, 40, ''), slider('Contrast', 'photo', 'contrast', -30, 40, ''), slider('Warmth', 'photo', 'warmth', -50, 50, ''), slider('Saturation', 'photo', 'saturation', -60, 60, ''), h('button', { type: 'button', onclick: () => { change(s => s.photo = clone(Engine.DEFAULT.photo)); draw(); } }, 'Reset photo treatment'))];
}

/* ---- views ---- */
const photoSelect = (key, label) => h('label', null, label, h('select', { onchange: e => { view[key] = e.target.value; paint(); } }, Object.entries(Engine.PHOTOS).map(([k, p]) => h('option', { value: k, selected: k === view[key] }, p.name))));
const cvd = el => { el.style.filter = view.cvd ? `url(#cvd-${view.cvd})` : ''; return el; };
function six(get) {
  const r = ids => h('div.row', null, ids.map(id => material(id, get, content)));
  return h('div.strip', null, r(['dish', 'event', 'notice', 'menu']), r(['price', 'banner']));
}
function materialsView() {
  const get = () => st.owner ? st.style : sane(liveVersion()?.style), strip = cvd(six(get));
  if (!st.owner) return [h('div.stage', null, h('div.bar', null, h('h2', null, st.current ? 'Approved style' : 'No approved style yet')), h('p.hint', { style: { marginBottom: '14px' } }, st.current ? 'This is how the brand looks right now. Only the owner can change it.' : 'The owner is still choosing the style. The materials below use the starting values.'), strip)];
  const panel = h('aside.panel', { 'aria-label': 'Style settings' });
  const fill = () => { live = []; panel.replaceChildren(h('div.sub', null, [['colour', 'Colour'], ['layout', 'Layout'], ['art', 'Graphics']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(st.panel === k), onclick: () => { st.panel = k; st.pick = null; fill(); panel.scrollTop = 0; } }, t))), ...(st.panel === 'colour' ? colourPanel() : st.panel === 'layout' ? layoutPanel() : artPanel())); };
  fill();
  return [panel, h('div.stage', null, h('div.bar', null, seg([['Lunch', 'Lunch'], ['Dish', 'Dish'], ['Drink', 'Drink']], () => view.word, v => { view.word = v; paint(); }, 'Headline word'), photoSelect('photo', 'Photo'),
    h('label', null, h('input', { type: 'checkbox', checked: view.long, onchange: e => { view.long = e.target.checked; paint(); } }), 'Long texts'), h('label', null, h('input', { type: 'checkbox', checked: view.noPrice, onchange: e => { view.noPrice = e.target.checked; paint(); } }), 'No price'),
    h('label.grow', null, 'Seen by', h('select', { onchange: e => { view.cvd = e.target.value; cvd(strip); } }, [['', 'Everyone'], ['red', 'Red-blind eyes'], ['green', 'Green-blind eyes'], ['blue', 'Blue-blind eyes']].map(([v, t]) => h('option', { value: v, selected: v === view.cvd }, t))))), strip, h('p.hint', null, 'Dates, prices and the event are samples.'))];
}
function phone(layout, id, title, note, get) {
  const c = material(id, get, () => content(view.storyPhoto), { bare: true, extra: layout }), av = svg('<svg viewBox="0 0 100 100"><rect width="100" height="100"/><path transform="translate(10 36) scale(.24) translate(-33 -14)"/></svg>');
  av.lastChild.setAttribute('d', LOGO_PATH); const sync = () => { const s = get(); av.firstChild.setAttribute('fill', s.colors.main); av.lastChild.setAttribute('fill', Engine.ink(s, 'main', true)); }; sync(); live.push(sync);
  const pct = v => v / 19.2 + '%', zones = view.zones ? [h('div.zone', { style: { top: '0', height: pct(Engine.SAFE_TOP) } }), h('div.zone', { style: { bottom: '0', height: pct(Engine.SAFE_BOTTOM) } }, 'keep free of text')] : [];
  const cur = layout && st.style.story === layout;
  return h('div.ph', null, h('div.phone', null, h('div.scr', null, c, ...zones, h('div.ig', null, h('div.prog', null, h('i'), h('i'), h('i')), h('div.who', null, av, h('b', null, 'cafelaguna.ahangama'), h('span', null, '2h'), h('em', null, '×')))), h('div.reply', null, h('span', null, 'Send message'), svg('<svg viewBox="0 0 24 24"><path d="M12 20.5C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.500 4.800 4.800 0 0 1 9.500 1.500c0 3.500-2.500 7-9.500 12z"/></svg>'), svg('<svg viewBox="0 0 24 24"><path d="M21.500 3 2.500 9.500l8 3.500L21.500 3 14 21.500 10.500 13"/></svg>'))),
    h('div.cap', null, h('h3', null, title), h('p.hint', null, note), layout && st.owner && h('button' + (cur ? '.go' : ''), { type: 'button', 'aria-pressed': String(cur), onclick: () => { change(s => s.story = layout); draw(); } }, cur ? 'Chosen' : 'Choose this one')));
}
function storiesView() {
  live = []; const get = () => st.owner ? st.style : sane(liveVersion()?.style);
  return [h('div.stage', null, h('div.bar', null, h('h2', null, 'Stories on a phone'), photoSelect('storyPhoto', 'Photo'), h('label', null, h('input', { type: 'checkbox', checked: view.zones, onchange: e => { view.zones = e.target.checked; draw(); } }), 'Show areas Instagram covers'), h('label', null, h('input', { type: 'checkbox', checked: view.long, onchange: e => { view.long = e.target.checked; paint(); } }), 'Long texts')),
    h('div.phones', null, phone('A', 'story', 'Name only', 'Heavy lowercase name, nothing else.', get), phone('B', 'story', 'Logo and name', 'Logo on top, name below in the regular cut.', get), phone('C', 'story', 'Colour fade', 'The main colour rises under the name.', get), phone(null, 'event', 'Announcement', 'The event story in the same phone.', get)),
    h('p.hint', { style: { marginTop: '18px' } }, 'In Figma the names sit lower, partly in the area Instagram covers. Here they are raised above it.'))];
}
const chips = s => h('div.chips', null, Object.values(s.colors).map(c => h('i', { style: { background: c } })));
function compareView() {
  live = []; const cols = [h('div.col', null, h('b', { style: { lineHeight: '40px' } }, 'Working draft'), chips(st.style), h('div.btns', null, h('button.go', { type: 'button', disabled: st.variants.length >= 4, onclick: addVariant }, 'Save as variant')), Engine.SIX.map(id => material(id, () => st.style, content)))];
  for (const v of st.variants) { const s = sane(v.style); cols.push(h('div.col', null, h('input.name', { value: v.name, maxLength: 40, 'aria-label': 'Variant name', onchange: e => write(() => st.db.doc('variants/' + v.id).set({ name: e.target.value.trim() || 'Variant', at: v.at, style: v.style }), 'The name was not saved.') }), chips(s),
    h('div.btns', null, h('button', { type: 'button', onclick: () => { change(x => Object.assign(x, clone(s))); say(`“${v.name}” is now your working draft. Undo brings the previous one back.`); location.hash = 'materials'; } }, 'Edit'), h('button', { type: 'button', onclick: () => approve(s, v.name) }, 'Approve'), h('button', { type: 'button', onclick: () => ask(`Delete “${v.name}”?`, 'The variant is removed for good. Approved versions stay.', 'Delete', () => write(() => st.db.doc('variants/' + v.id).delete(), 'The variant was not deleted.')) }, 'Delete')), Engine.SIX.map(id => material(id, () => s, content)))); }
  return [h('div.stage', null, h('div.bar', null, h('h2', null, 'Compare variants'), h('span.hint', null, `${st.variants.length} of 4 saved`)), h('div.cols', null, cols))];
}
async function addVariant() {
  if (st.variants.length >= 4) return; const used = st.variants.map(v => v.name), name = ['A', 'B', 'C', 'D'].map(l => 'Variant ' + l).find(n => !used.includes(n)) || 'Variant';
  if (await write(() => st.db.doc('variants/x' + Date.now().toString(36)).set({ name, at: Date.now(), style: clone(st.style) }), 'The variant was not saved.')) say(`Saved as “${name}”.`);
}
function versionsView() {
  live = []; const list = [...st.versions].sort((a, b) => b.n - a.n), files = fileButtons();
  return [h('div.stage', null, h('div.bar', null, h('h2', null, 'Approved versions'), ...files), !list.length ? h('div.empty', null, h('p', null, 'Nothing is approved yet. When a style feels right, press “Approve style”. New materials will use that version, and finished ones will not change.')) :
    h('div.cols', null, list.map(v => { const s = sane(v.style), on = v.id === st.current; return h('div.col', null, h('h3', null, `Version ${v.n}`), h('p.hint', null, (on ? 'In use. ' : '') + 'Approved ' + new Date(v.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })), chips(s),
      st.owner && h('div.btns', null, h('button' + (on ? '' : '.go'), { type: 'button', disabled: on, onclick: () => write(() => st.db.doc('style/current').set({ version: v.id }), 'The version was not switched.') }, on ? 'In use' : 'Use this version'), h('button', { type: 'button', onclick: () => { change(x => Object.assign(x, clone(s))); location.hash = 'materials'; } }, 'Edit a copy')), h('div.duo', null, ['dish', 'notice', 'event', 'menu'].map(id => material(id, () => s, content)))); })))];
}
// A style file carries the working draft to another browser or person.
function saveFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'laguna-style', style: st.style }, null, 2)], { type: 'application/json' }));
  h('a', { href: url, download: 'laguna-style.json' }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function openFile(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (d?.kind !== 'laguna-style' || !d.style?.colors) throw 0; change(x => Object.assign(x, sane(d.style))); location.hash = 'materials'; say('The style from the file is now your working draft. Undo brings the previous one back.'); }
  catch (x) { say('This is not a Laguna style file. Choose a file saved with “Save style file”.'); }
}
function fileButtons() {
  if (!SITE) return []; const inp = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: openFile });
  return [h('button', { type: 'button', onclick: saveFile }, 'Save style file'), h('button', { type: 'button', onclick: () => inp.click() }, 'Open style file'), inp, h('span.hint', null, 'Everything is kept in this browser only. Use the file to move a style.')];
}
function ask(title, body, yes, run, extra) { open(h('div.box', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('h2', null, title), h('p', null, body), extra, h('div.btns', null, h('button', { type: 'button', onclick: close }, 'Cancel'), h('button.go', { type: 'button', onclick: async e => { e.target.disabled = true; await run(); close(); } }, yes)))); }
function approve(style, name) {
  const s = clone(style), bad = Engine.problems(s);
  ask('Approve this style?', `${name ? `“${name}” becomes` : 'The working draft becomes'} ${SITE ? 'the approved version in this browser. To give it to someone else, save the style file and send it.' : 'the version everyone uses for new materials. Finished materials stay as they are,'}${SITE ? ' You' : ' and you'} can go back to an earlier version.`, 'Approve style', async () => {
    let n = 0; const ok = await write(async () => { const q = await st.db.collection('versions').get(); n = Math.max(0, ...q.docs.map(d => d.data().n || 0)) + 1; const id = 'v' + n + '-' + Date.now().toString(36); await st.db.doc('versions/' + id).set({ n, at: Date.now(), style: s }); await st.db.doc('style/current').set({ version: id }); }, 'The style was not approved. Please try again.');
    if (ok) say(`Version ${n} is approved and in use.`);
  }, h('div.stack', null, chips(s), bad.length ? h('p.warn', null, `Small text has no readable colour on: ${bad.map(b => ROLES[b][0]).join(', ')}.`) : null));
}

/* ---- frame ---- */
function acts() {
  const a = $('#acts'); if (!st.owner) return a.replaceChildren(); const v = liveVersion(), clean = v && same(v.style, st.style);
  a.replaceChildren(h('span.st', null, st.saved || (v ? `Version ${v.n} in use` : '')), h('button.sq', { type: 'button', disabled: !st.undo.length, 'aria-label': 'Undo', title: 'Undo', onclick: () => step('undo', 'redo') }, '↶'), h('button.sq', { type: 'button', disabled: !st.redo.length, 'aria-label': 'Redo', title: 'Redo', onclick: () => step('redo', 'undo') }, '↷'),
    h('button.go', { type: 'button', disabled: !!clean || !st.db, onclick: () => approve(st.style) }, clean ? 'Approved' : 'Approve style'));
}
function draw() {
  const tabs = TABS.filter(([k]) => st.owner || k === 'materials' || k === 'stories'); if (!tabs.some(t => t[0] === tab)) tab = 'materials';
  $('#tabs').replaceChildren(...tabs.map(([k, t]) => h('a', { href: '#' + k, 'aria-current': k === tab ? 'page' : null }, t)));
  const app = $('#app'), keep = app.querySelector('.panel')?.scrollTop; app.className = tab === 'materials' && st.owner ? 'split' : ''; canvases.clear(); live = [];
  app.replaceChildren(...({ materials: materialsView, stories: storiesView, compare: compareView, versions: versionsView })[tab]()); if (keep) { const p = app.querySelector('.panel'); if (p) p.scrollTop = keep; } acts(); paint();
}
const route = () => { const t = location.hash.slice(1); if (TABS.some(x => x[0] === t)) tab = t; };
addEventListener('hashchange', () => { route(); if (st.booted) draw(); });

/* ---- start ---- */
$('#mark').append(Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'path'), {})); $('#mark').firstChild.setAttribute('d', LOGO_PATH);
const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms, null))]);
async function start(hot = {}) {
  route(); if (hot.view) Object.assign(view, hot.view);
  await Promise.all([wait(Promise.all(['20px "Block Berthold"', '20px "Block Berthold Heavy"', '20px Arimo', '700 20px Arimo'].map(f => document.fonts.load(f))), 5000),
    ...Object.keys(Engine.PHOTOS).map(k => wait(new Promise((ok, no) => { const i = new Image(); i.onload = () => { images[k] = i; ok(); }; i.onerror = no; i.src = `img/${k}.jpg`; }), 15000))]);
  const cl = window.claude;
  if (cl) { const user = await wait(cl.use('user'), 20000); st.owner = (await wait(user?.isOwner?.(), 8000)) ?? false; }
  else { st.owner = true; st.db = BrowserStore.open(); } // Plain website: no accounts, so everyone works on their own copy.
  st.booted = true; draw();
  if (cl) st.db = await wait(cl.use('db'), 65000);
  if (!st.db) { say('Saved styles cannot be reached in this view, so changes here will not be kept.'); return; }
  if (st.owner) {
    // The draft is only saved after a confirmed read, so a failed load can never overwrite it.
    const before = JSON.stringify(st.style);
    for (let i = 0; i < 3 && !st.ready; i++) try { const d = await st.db.doc('drafts/main').get(); if (d.metadata?.fromCache && !d.exists) throw 0; if (hot.style) st.style = sane(hot.style); else if (d.exists && JSON.stringify(st.style) === before) st.style = sane(d.data().style); st.ready = true; } catch (e) { await new Promise(r => setTimeout(r, 1500)); }
    if (!st.ready) say('Your draft could not be loaded. Reload the page before you change anything: changes are not saved now.');
    else if (JSON.stringify(st.style) !== before && !hot.style) st.undo = []; else if (hot.style || st.undo.length) saveDraft();
    st.db.collection('variants').onSnapshot(q => { st.variants = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.at - b.at); if (tab === 'compare' && !/name/.test(document.activeElement?.className || '')) draw(); }, () => say('Saved variants cannot be reached right now.'));
  }
  const upd = () => { if (tab === 'versions' || !st.owner) draw(); else acts(); };
  st.db.collection('versions').onSnapshot(q => { st.versions = q.docs.map(d => ({ id: d.id, ...d.data() })); upd(); }, () => say('Approved versions cannot be reached right now.'));
  st.db.doc('style/current').onSnapshot(d => { st.current = d.exists ? d.data().version : null; upd(); }, () => {});
  draw();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ view: { ...view }, style: st.owner && st.undo.length ? clone(st.style) : null }));
hot?.ready ? hot.ready(d => start(d || {})) : start(hot?.data ?? {});
}
