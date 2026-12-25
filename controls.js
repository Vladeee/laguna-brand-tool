'use strict';
// Small element builder and the inspector's controls. Strings become text, never markup.
function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') for (const [n, x] of Object.entries(v)) n.startsWith('--') ? e.style.setProperty(n, x) : e.style[n] = x; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
}
const svg = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }; // fixed drawings only
const ICONS = {
  move: '<path d="m4 3 8.5 4-3.7 1.500L7.3 12.500z"/>', hand: '<path d="M5 9V4.500a1 1 0 0 1 2 0V8 3.500a1 1 0 0 1 2 0V8 4.500a1 1 0 0 1 2 0V10c0 2.5-1.5 4-3.5 4S5 13 4 11.500L2.8 9.300a.9.9 0 0 1 1.5-.9z"/>',
  strip: '<rect x="2.5" y="3" width="11" height="10" rx="1"/><path d="M2.5 9.500h11"/>', guides: '<path d="M4.5 2v12M11.5 2v12M2 4.500h12M2 11.500h12" stroke-dasharray="2 1.5"/>', lock: '<rect x="4" y="7" width="8" height="6" rx="1" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>', open: '<rect x="4" y="7" width="8" height="6" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 0 1 4.8-1"/>',
  undo: '<path d="M5.5 3 3 5.5 5.5 8M3 5.500h6a3.5 3.5 0 0 1 0 7H6"/>', redo: '<path d="M10.5 3 13 5.5 10.5 8M13 5.500H7a3.5 3.5 0 0 0 0 7h3"/>', drop: '<path d="m9 4 3 3M10.5 2.500a1.4 1.4 0 0 1 3 3L12 7 9 4zM9.5 4.5 4 10l-1 3 3-1 5.5-5.5"/>', menu: '<path d="m5 6.5 3 3 3-3"/>', plus: '<path d="M8 3.500v9M3.5 8h9"/>', minus: '<path d="M3.5 8h9"/>', close: '<path d="m4 4 8 8M12 4l-8 8"/>', tune: '<path d="M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6"/><circle cx="10" cy="5" r="1.5"/><circle cx="6" cy="11" r="1.5"/>'
};
const ico = k => svg(`<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONS[k]}</svg>`);
const ibtn = (icon, label, on, props = {}) => h('button.i', { type: 'button', title: label, 'aria-label': label, onclick: on, ...props }, ico(icon));

// Parts that follow the brand without being rebuilt. The panel and the canvas have their own lists.
const live = { panel: [], canvas: [], strip: [] }; let into = 'canvas';
const follow = fn => { live[into].push(fn); fn(); };

const group = (title, ...kids) => h('section.g', null, title && h('h3', null, title), ...kids);
const hint = t => h('p.hint', null, t);
const row = (label, ...kids) => h('div.row', null, h('span', null, label), ...kids);
function seg(opts, get, set, label) {
  const box = h('div.seg', { role: 'group', 'aria-label': label }); box.append(...opts.map(([v, t, title]) => h('button', { type: 'button', title, 'aria-label': title, onclick: () => set(v) }, t)));
  follow(() => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === get())))); return box;
}
/* ---- what a template keeps for itself ---- */
const ownOf = (id, test) => flatten(st.style.own).filter(v => v[0] === id && test(v[1], v[2]));
const redraw = () => { drawPanel(); refresh(); };
const giveBack = (id, test) => { change(s => s.own = nest(flatten(s.own).filter(v => (id && v[0] !== id) || !test(v[1], v[2]))), '', true); redraw(); };
// Moves the template's own values into the styles, so that every template takes them.
const share = (id, test) => { change(s => { for (const [, g, k, v] of ownOf(id, test)) if (g === 'look') s.layout = v; else s[g][k] = v; s.own = nest(flatten(s.own).filter(v => v[0] !== id || !test(v[1], v[2]))); }, '', true); redraw(); };
// The name of a setting. It is blue when the template has its own value. A double click takes back the value of the style, or in Styles the one the theme came with.
function tag(label, g, k) {
  const test = (a, b) => a === g && b === k, e = h('span.tag', { ondblclick: () => mine() ? giveBack(mine(), test) : (change(s => s[g][k] = DEFAULT.themes[s.pal][g][k]), redraw()) }, label);
  follow(() => { const on = !!mine() && ownOf(mine(), test).length > 0; e.classList.toggle('own', on); e.title = on ? 'Changed for this template. Double click to follow the style' : 'Double click to reset'; }); return e;
}
/* ---- numbers ---- */
// per: how many shown units make one stored unit.
function number(label, g, k, min, max, unit, by, per) {
  const f = h('input.n', { type: 'text', inputmode: min < 0 ? 'text' : 'decimal', 'aria-label': label + ' value' }), read = () => +(cur()[g][k] * per).toFixed(2);
  const set = v => change(s => s[g][k] = +(Math.min(max, Math.max(min, +(Math.round(v / by) * by).toFixed(2))) / per).toFixed(4), g + k);
  f.addEventListener('focus', () => f.select()); f.addEventListener('change', () => { const v = parseFloat(f.value.replace(',', '.').replace(/[−–—]\s*/, '-')); if (isFinite(v)) set(v); f.value = read() + unit; });
  f.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(read() + d * by * (e.shiftKey ? 10 : 1)); f.value = read() + unit; } if (e.key === 'Enter') f.blur(); });
  follow(() => { if (document.activeElement !== f) f.value = read() + unit; }); return { f, read, set };
}
// Slider with a number field, for amounts judged by eye.
function num(label, g, k, min, max, unit = '', by = 1, per = 1) {
  const { f, read, set } = number(label, g, k, min, max, unit, by, per), r = h('input', { type: 'range', min: String(min), max: String(max), step: String(by), 'aria-label': label, oninput: () => set(+r.value) });
  follow(() => { r.value = read(); r.style.setProperty('--p', (read() - min) / (max - min) * 100 + '%'); }); return h('div.num', null, tag(label, g, k), r, f);
}
// Compact field for measurements: type a value, use the arrow keys, or drag its name sideways.
const size = (label, g, k, min, max, unit = '', by = 1, per = 1) => scrub(label, g, k, number(label, g, k, min, max, unit, by, per), by);
// The size of a text style on the open template as it is really drawn, in points or pixels. app.js fills it in after every repaint.
function realSize(key) {
  const f = h('input.n', { type: 'text', inputmode: 'decimal', 'aria-label': 'Size value', 'data-real': key }), read = () => parseFloat(f.value) || 0;
  const set = v => { const m = drawn(key); if (m && v > 0) change(s => s[key].size = +Math.min(250, Math.max(10, v / m.unit / m.full * 100)).toFixed(1), key + 'size'); };
  f.addEventListener('focus', () => f.select()); f.addEventListener('change', () => { const v = parseFloat(f.value.replace(',', '.')); set(v); });
  f.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); const v = read() + d * (e.shiftKey ? 10 : 1); set(v); f.value = v; } if (e.key === 'Enter') f.blur(); });
  return scrub('Size', key, 'size', { f, read, set }, 1);
}
function scrub(label, g, k, { f, read, set }, by) {
  const t = tag(label, g, k); let from = null, moved = false;
  t.addEventListener('pointerdown', e => { t.setPointerCapture(e.pointerId); from = [e.clientX, read()]; moved = false; });
  t.addEventListener('pointermove', e => { if (!from) return; const d = Math.round((e.clientX - from[0]) / 3); if (d) moved = true; if (moved) set(from[1] + d * by * (e.shiftKey ? 5 : 1)); });
  for (const n of ['pointerup', 'pointercancel']) t.addEventListener(n, () => { if (from && !moved) f.focus(); from = null; });
  return h('div.nf', null, t, f);
}
const sw = (label, get, set) => { const i = h('input', { type: 'checkbox', role: 'switch', onchange: e => set(e.target.checked) }); follow(() => i.checked = get()); return h('label.sw', null, h('span', null, label), i); };
const pick = (label, opts, get, set) => { const s = h('select', { 'aria-label': label, onchange: e => set(e.target.value) }, opts.map(([v, t]) => h('option', { value: v }, t))); follow(() => s.value = get()); return h('label.row', null, h('span', null, label), s); };
const PHOTO_OPTS = Object.entries(Engine.PHOTOS).map(([k, p]) => [k, p.name]);
function field(label, key, lines) {
  const f = h(lines ? 'textarea' : 'input', lines ? { rows: lines } : { type: 'text' }); f.addEventListener('input', () => change((s, x) => x[key] = f.value, 'x' + key));
  follow(() => { if (document.activeElement !== f) f.value = st.sample[key]; }); return h('label.col', null, h('span', null, label), f);
}
const inkOn = c => Color.contrast(c, '#FFFFFF') >= 3 ? '#FFFFFF' : '#000000';
const chip = (c, on, label = c, pressed) => h('button.chip', { type: 'button', title: label, 'aria-label': label, 'aria-pressed': pressed == null ? null : String(pressed), style: { background: c }, onclick: on });

/* ---- colour picker ---- */
const toHsv = c => { const [r, g, b] = Color.rgb(c), v = Math.max(r, g, b), d = v - Math.min(r, g, b); return [!d ? 0 : 60 * (v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4), v ? d / v : 0, v]; };
const fromHsv = ([H, s, v]) => Color.hex([5, 3, 1].map(n => { const k = (n + H / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }));
function picker(get, set) {
  let hsv = toHsv(get()); const dot = h('i'), area = h('div.sv', { tabindex: 0, role: 'slider', 'aria-label': 'Saturation and brightness', 'aria-valuenow': '0' }, dot);
  const hue = h('input.hue', { type: 'range', min: '0', max: '359', 'aria-label': 'Hue' }), hx = h('input.hex', { type: 'text', maxLength: 7, spellcheck: 'false', 'aria-label': 'HEX' });
  const put = v => { hsv = v; set(fromHsv(v)); };
  const move = e => { const b = area.getBoundingClientRect(), c = v => Math.min(1, Math.max(0, v)); put([hsv[0], c((e.clientX - b.left) / b.width), 1 - c((e.clientY - b.top) / b.height)]); };
  area.addEventListener('pointerdown', e => { area.setPointerCapture(e.pointerId); move(e); }); area.addEventListener('pointermove', e => { if (area.hasPointerCapture(e.pointerId)) move(e); });
  area.addEventListener('keydown', e => { const d = { ArrowRight: [0.02, 0], ArrowLeft: [-0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key]; if (d) { e.preventDefault(); put([hsv[0], Math.min(1, Math.max(0, hsv[1] + d[0])), Math.min(1, Math.max(0, hsv[2] + d[1]))]); } });
  hue.addEventListener('input', () => put([+hue.value, hsv[1], hsv[2]]));
  hx.addEventListener('input', () => { let v = hx.value.trim(); if (v[0] !== '#') v = '#' + v; const ok = Color.valid(v); hx.setAttribute('aria-invalid', String(!ok && v.length > 6)); if (ok) set(v.toUpperCase()); });
  hx.addEventListener('blur', () => { hx.value = get(); hx.removeAttribute('aria-invalid'); });
  follow(() => { const c = get(); if (fromHsv(hsv) !== c) { const n = toHsv(c); hsv = [n[1] ? n[0] : hsv[0], n[1], n[2]]; } area.style.background = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${hsv[0]} 100% 50%))`; dot.style.left = hsv[1] * 100 + '%'; dot.style.top = (1 - hsv[2]) * 100 + '%'; dot.style.background = c; hue.value = hsv[0]; area.setAttribute('aria-valuetext', c); if (document.activeElement !== hx) hx.value = c; });
  const drop = window.EyeDropper && ibtn('drop', 'Pick a colour from the screen', async () => { try { set((await new EyeDropper().open()).sRGBHex.toUpperCase()); } catch (e) { /* cancelled */ } });
  return h('div.picker', null, area, h('div.pk', null, drop, hue), h('div.pk', null, h('span', null, 'Hex'), hx));
}
