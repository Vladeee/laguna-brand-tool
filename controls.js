'use strict';
// Small element builder and the inspector's controls. Strings become text, never markup.
function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') for (const [n, x] of Object.entries(v)) n.startsWith('--') ? e.style.setProperty(n, x) : e.style[n] = x; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
}
const svg = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }; // fixed drawings only
const ICONS = {
  overview: '<rect x="2.5" y="3" width="4.500" height="3"/><rect x="9" y="3" width="4.500" height="3"/><rect x="2.500" y="10" width="4.500" height="3"/><rect x="9" y="10" width="4.500" height="3"/>',
  core: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="1.5"/>', voice: '<path d="M2.5 3.500h11v7h-6l-3 2.500v-2.500h-2z"/>', logo: '<path d="M8 2.5 13.5 8 8 13.5 2.5 8z"/>',
  colour: '<path d="M8 2.200s4.3 4.4 4.3 7.300a4.3 4.3 0 0 1-8.6 0C3.7 6.6 8 2.2 8 2.200z"/>', type: '<path d="M3 4.500v-1.500h10v1.500M8 3v10M6.2 13h3.6"/>', photo: '<rect x="2.5" y="3" width="11" height="10" rx="1"/><circle cx="6" cy="6.5" r="1"/><path d="m3 12 3.5-3 2 1.5 2-2.5 3 3"/>',
  instagram: '<rect x="2.500" y="2.500" width="11" height="11" rx="3"/><circle cx="8" cy="8" r="2.600"/><circle cx="11.200" cy="4.800" r=".4"/>', layout: '<path d="M5 2v12M11 2v12M2 5h12M2 11h12"/>', use: '<rect x="2.5" y="2.5" width="4.5" height="6"/><rect x="9" y="2.5" width="4.5" height="4"/><rect x="2.5" y="10.5" width="4.5" height="3"/><rect x="9" y="8.5" width="4.5" height="5"/>',
  compare: '<rect x="2.5" y="3" width="4.5" height="10"/><rect x="9" y="3" width="4.5" height="10"/>', versions: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.200l2.2 1.3"/>',
  move: '<path d="m4 3 8.5 4-3.7 1.500L7.3 12.500z"/>', hand: '<path d="M5 9V4.500a1 1 0 0 1 2 0V8 3.500a1 1 0 0 1 2 0V8 4.500a1 1 0 0 1 2 0V10c0 2.5-1.5 4-3.5 4S5 13 4 11.500L2.8 9.300a.9.9 0 0 1 1.5-.9z"/>',
  play: '<path d="M5 3.5 12 8l-7 4.500z"/>', strip: '<rect x="2.5" y="3" width="11" height="10" rx="1"/><path d="M2.5 9.500h11"/>', guides: '<path d="M4.5 2v12M11.5 2v12M2 4.500h12M2 11.500h12" stroke-dasharray="2 1.5"/>', lock: '<rect x="4" y="7" width="8" height="6" rx="1" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>', open: '<rect x="4" y="7" width="8" height="6" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 0 1 4.8-1"/>',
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
  const box = h('div.seg', { role: 'group', 'aria-label': label }); box.append(...opts.map(([v, t]) => h('button', { type: 'button', onclick: () => set(v) }, t)));
  follow(() => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === get())))); return box;
}
const segRow = (label, g, k, opts) => h('div.col', null, h('span', null, label), seg(opts, () => st.style[g][k], v => change(s => s[g][k] = v), label));
// Slider with a number field: drag the slider, type a value, or use the arrow keys.
function num(label, g, k, min, max, unit = '', by = 1) {
  const r = h('input', { type: 'range', min: String(min), max: String(max), step: String(by), 'aria-label': label }), f = h('input.n', { type: 'text', inputmode: 'decimal', 'aria-label': label + ' value' });
  const set = v => change(s => s[g][k] = Math.min(max, Math.max(min, +(Math.round(v / by) * by).toFixed(2))), g + k), read = () => +st.style[g][k].toFixed(2);
  r.addEventListener('input', () => set(+r.value)); f.addEventListener('focus', () => f.select());
  f.addEventListener('change', () => { const v = parseFloat(f.value.replace(',', '.')); if (isFinite(v)) set(v); f.value = read() + unit; });
  f.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(read() + d * by * (e.shiftKey ? 10 : 1)); f.value = read() + unit; } if (e.key === 'Enter') f.blur(); });
  follow(() => { r.value = read(); r.style.setProperty('--p', (read() - min) / (max - min) * 100 + '%'); if (document.activeElement !== f) f.value = read() + unit; }); return h('div.num', null, h('span', null, label), r, f);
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

/* ---- dialog ---- */
let back; function openBox(el) { back = document.activeElement; const m = $('#modal'); m.replaceChildren(el); m.hidden = false; (el.querySelector('.go') || el.querySelector('button'))?.focus(); }
function closeBox() { const m = $('#modal'); if (m.hidden) return; m.hidden = true; m.replaceChildren(); m.className = ''; back?.focus?.(); }
function ask(title, body, yes, run, extra) { openBox(h('div.box', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('h2', null, title), h('p', null, body), extra, h('div.btns', null, h('button', { type: 'button', onclick: closeBox }, 'Cancel'), h('button.go', { type: 'button', onclick: async e => { e.target.disabled = true; await run(); closeBox(); } }, yes)))); }
function approve(style = st.style, name) {
  const s = clone(style), bad = Engine.problems(s);
  ask('Approve this style?', `${name ? `“${name}”` : 'The draft'} becomes the approved version in this browser. You can go back to an earlier version at any time.`, 'Approve', () => approveStyle(s), h('div', null, h('div.chips', null, Object.keys(ROLES).map(k => h('i', { style: { background: s.colors[k] } }))), bad.length ? h('p.warn', null, `Small text has no readable colour on: ${bad.map(b => ROLES[b][0]).join(', ')}.`) : null));
}
