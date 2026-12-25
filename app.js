'use strict';
// The frame: views on the left, one artboard on the canvas, its settings on the right.
const ALL = VIEWS.filter(Array.isArray), view = $('#view'), world = $('#world'), phoneUi = matchMedia('(max-width:820px)');
let z = 0.5, art = null; // the artboard and the box that clips it

/* ---- repainting ---- */
const look = () => st.section === 'profile' ? cur() : st.style; // The phone around a single post keeps the shared colours.
let frame = 0;
function refresh() {
  for (const k in live) for (const f of live[k]) f();
  vars(world, look()); [$('#strip'), $('#top')].forEach(e => vars(e, st.style)); drawStatus(); paint();
}
function paint() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; const d = Math.min(devicePixelRatio || 1, 2);
  for (const p of pics) { if (!p.c.isConnected) { pics.delete(p); continue; } const w = p.c.getBoundingClientRect().width; if (w) p.paint(p.c, Math.min(w * d, p.W * 1.5, 2400)); } markSel(); drawSizes(); }); }
function markSel() { world.querySelectorAll('.is').forEach(e => e.classList.remove('is')); if (st.sel && st.sel !== 'text') world.querySelectorAll('[data-sel]').forEach(e => { if (e.dataset.sel === st.sel) e.classList.add('is'); }); }

/* ---- canvas ---- */
function build() {
  live.canvas = []; into = 'canvas'; const el = ALL.find(v => v[0] === st.section)[2](); art = { el, box: h('div.clip', null, el) };
  world.replaceChildren(art.box); st.zoom = 0; vars(world, look()); setZoom(0);
}
function fit() { if (phoneUi.matches) return (view.clientWidth - 24) / 1920; const w = (view.clientWidth - 64) / 1920; return Math.max(0.1, Math.min(w, (view.clientHeight - 100) / 1080)); }
// zoom 0 means "fit the slide". The point under the pointer stays where it is.
function setZoom(v, x = view.clientWidth / 2, y = 60) {
  const old = z; st.zoom = v; z = v ? Math.min(2, Math.max(0.04, v)) : fit(); const ax = (view.scrollLeft + x) / old, ay = (view.scrollTop + y) / old;
  world.style.setProperty('--z', z); if (art) { art.box.style.width = 1920 * z + 'px'; art.box.style.height = 1080 * z + 'px'; }
  if (v) { view.scrollLeft = ax * z - x; view.scrollTop = ay * z - y; } else view.scrollLeft = 0; const o = $('#pct'); if (o) o.textContent = Math.round(z * 100) + '%'; paint();
}
view.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = view.getBoundingClientRect(); setZoom(z * Math.exp(-e.deltaY * 0.004), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
let space = false, drag = null;
const hand = () => view.classList.toggle('hand', st.hand || space);
view.addEventListener('pointerdown', e => { if (!(st.hand || space || e.button === 1) || e.pointerType === 'touch') return; e.preventDefault(); e.stopPropagation(); drag = [e.clientX, e.clientY, view.scrollLeft, view.scrollTop]; view.setPointerCapture(e.pointerId); }, true);
view.addEventListener('pointermove', e => { if (!drag) return; view.scrollLeft = drag[2] - e.clientX + drag[0]; view.scrollTop = drag[3] - e.clientY + drag[1]; });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => setTimeout(() => drag = null));
view.addEventListener('click', e => { if (st.hand || space || drag || e.target.closest('.use')) return; const t = e.target.closest('[data-sel]'), m = hit(e); if (m) openText(m.key); select(t ? t.dataset.sel : ''); });
// The text style under the pointer on a template.
const hit = e => { const c = e.target; if (!c.dataset?.mat || st.section === 'all' || st.hand) return; const M = Engine.MATERIALS[c.dataset.mat], x = e.offsetX / c.offsetWidth * M.W, y = e.offsetY / c.offsetHeight * M.H, pad = 14; return c.marks?.findLast(m => x > m.x - pad && x < m.x + m.w + pad && y > m.y - pad && y < m.y + m.h + pad); };
view.addEventListener('pointermove', e => { if (e.target.dataset?.mat) e.target.style.cursor = hit(e) ? 'pointer' : ''; });
view.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.sel && e.target.getAttribute('role') === 'button') { e.preventDefault(); select(e.target.dataset.sel); } });
new ResizeObserver(() => { if (!st.zoom) setZoom(0); else paint(); }).observe(view);

function select(key) {
  const [t, v] = key.split(':'); if (t === 'go') return go(v); if (t === 'story' && st.style.story !== v) change(s => s.story = v);
  const was = st.sel; st.sel = key; if (t === 'tile') st.side = 'template'; if (was !== key) drawPanel(); refresh();
}
function go(id) {
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  st.section = id; st.sel = ''; st.role = ''; build(); drawLeft(); drawPanel(); drawStrip(); refresh(); view.scrollTop = 0; $('#right .scroll').scrollTop = 0;
}
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (ALL.some(s => s[0] === id) && id !== st.section) go(id); });

/* ---- left ---- */
function drawLeft() {
  const nav = $('#left nav')?.scrollLeft || 0; $('#left').replaceChildren(h('nav', { 'aria-label': 'Views' }, VIEWS.map(v => typeof v === 'string' ? h('h3' + (v === 'Guides' ? '.last' : ''), null, v) : v ? h('button', { type: 'button', 'aria-current': v[0] === st.section ? 'page' : null, onclick: () => go(v[0]) }, v[1]) : h('hr'))));
  $('#left nav').scrollLeft = nav; if (phoneUi.matches) $('#left [aria-current]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

/* ---- top ---- */
function drawTop() {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: openFile }), pop = h('div.pop', { hidden: true }, [['Save style file', saveFile], ['Open style file', () => file.click()], ['Reset this theme', resetTheme]].map(([t, f]) => h('button', { type: 'button', onclick: () => { pop.hidden = true; f(); } }, t)));
  const menu = h('button.file', { type: 'button', 'aria-label': 'Menu', 'aria-expanded': 'false', onclick: () => { pop.hidden = !pop.hidden; menu.setAttribute('aria-expanded', String(!pop.hidden)); } }, mark(), ico('menu'));
  const pals = h('div.pals', { role: 'group', 'aria-label': 'Theme' }, h('span', null, 'Theme'), st.style.themes.map((_, i) => { const b = h('button', { type: 'button', onclick: () => useTheme(i) }, String(i + 1));
    b.className = i < 3 ? '' : 'mix'; follow(() => { const on = i === st.style.pal, c = (on ? st.style : st.style.themes[i]).colors; b.style.background = i < 3 ? c.main : `linear-gradient(to right,${c.main} 0 66%,${c.second} 66% 83%,${c.light} 83%)`; b.style.color = Color.contrast(c.main, '#FFFFFF') >= 2.8 ? '#fff' : '#111'; b.title = `Theme ${i + 1}: ${THEME_NAMES[i]}. Colours, text styles and layout`; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on)); }); return b; }));
  $('#top').replaceChildren(h('div.a', null, menu, pop, file, h('p')), pals, h('div.b', null, ibtn('undo', 'Undo', () => step('undo', 'redo'), { id: 'undo' }), ibtn('redo', 'Redo', () => step('redo', 'undo'), { id: 'redo' })));
}
addEventListener('pointerdown', e => { const p = $('.pop'); if (p && !p.hidden && !e.target.closest('#top')) p.hidden = true; });
function drawStatus() {
  const s = $('#top p'), u = $('#undo'), d = $('#redo'); if (s) s.textContent = st.saved; if (u) { u.disabled = !st.undo.length; d.disabled = !st.redo.length; }
}

/* ---- right ---- */
// Two tabs: what belongs to this template, and the styles all templates share. Everything has only the styles, a guide only its words.
function drawPanel() {
  const at = $('#right .scroll')?.scrollTop || 0, [id, name, , template] = ALL.find(v => v[0] === st.section); live.panel = []; into = 'panel';
  const tab = (side, label) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(st.side === side), onclick: () => { if (st.side === side) return; st.side = side; redraw(); $('#right .scroll').scrollTop = 0; $('#right [aria-selected=true]')?.focus(); } }, label);
  const kids = template && st.side === 'template' ? PANELS[id](st.sel) : template || id === 'all' ? stylesPanel() : PANELS[id](); into = 'canvas';
  $('#right').replaceChildren(template ? h('div.sides', { role: 'tablist', 'aria-label': 'Settings' }, tab('template', name), tab('styles', 'Styles')) : h('h2', null, id === 'all' ? 'Styles' : name), h('div.scroll', null, kids)); $('#right .scroll').scrollTop = at; drawStatus(); drawSizes();
}
// Real sizes of the text on the open template: points on paper, pixels on a screen.
const drawn = key => { const id = mine(), m = id && $(`#world [data-mat=${id}]`)?.marks?.find(m => m.key === key); return m && { ...m, unit: Engine.MATERIALS[id].group === 'print' ? 0.48 : 1 }; };
function drawSizes() {
  const text = key => { const m = drawn(key); return m ? Math.round(m.size * m.unit) + (m.unit === 1 ? ' px' : ' pt') : ''; };
  document.querySelectorAll('#right [data-size]').forEach(e => e.textContent = text(e.dataset.size)); document.querySelectorAll('#right [data-real]').forEach(e => { if (document.activeElement !== e) e.value = text(e.dataset.real); });
}

/* ---- materials strip and toolbar ---- */
const stripOn = () => st.strip && st.section !== 'all';
// The panel spans the window. Its height is dragged by the top edge and remembered in this browser.
const dock = $('#dock'), grip = $('#grip'), stripAspect = Engine.LIST.reduce((n, id) => n + Engine.MATERIALS[id].W / Engine.MATERIALS[id].H, 0), PADS = 25;
let dockH = 0; try { dockH = +localStorage.getItem('laguna-dock') || 0; } catch (e) {}
const dockFit = () => (innerWidth - 32 - 12 * (Engine.LIST.length - 1)) / stripAspect + PADS;
function sizeDock(v, save) {
  const max = innerHeight * 0.72, shown = Math.round(Math.min(max, Math.max(90, v || Math.min(dockFit(), innerHeight * 0.2))));
  if (save) { dockH = v ? shown : 0; try { localStorage.setItem('laguna-dock', dockH); } catch (e) {} }
  dock.style.height = shown + 'px'; grip.setAttribute('aria-valuenow', shown); grip.setAttribute('aria-valuemin', 90); grip.setAttribute('aria-valuemax', Math.round(max)); paint();
}
let pull = null;
grip.addEventListener('pointerdown', e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); pull = e.clientY + dock.offsetHeight; });
grip.addEventListener('pointermove', e => { if (pull !== null) sizeDock(pull - e.clientY, true); });
for (const n of ['pointerup', 'pointercancel']) grip.addEventListener(n, () => pull = null);
grip.addEventListener('dblclick', () => sizeDock(dockFit(), true));
grip.addEventListener('keydown', e => { const d = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (d) { e.preventDefault(); sizeDock(dock.offsetHeight + d, true); } });
addEventListener('resize', () => sizeDock(dockH));
function drawStrip() {
  const box = $('#strip'), on = stripOn(), off = st.section === 'all', mark = () => [...box.children].forEach((b, i) => { if (Engine.MATERIALS[Engine.LIST[i]].view === st.section) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); $('#tools').classList.toggle('nostrip', off); $('#tools').classList.toggle('noshow', !ALL.find(v => v[0] === st.section)[3]); if (dock.hidden === !on && box.childElementCount) return mark(); dock.hidden = !on; sizeDock(dockH); live.strip = []; if (!on) { box.replaceChildren(); return; }
  box.replaceChildren(...Engine.LIST.map(id => { const M = Engine.MATERIALS[id]; return h('button', { type: 'button', title: M.title, 'aria-label': 'Open ' + M.title, style: { aspectRatio: M.W + '/' + M.H }, onclick: () => go(M.view) }, mat(id, undefined, true)); })); mark();
}
function drawTools() {
  const mv = ibtn('move', 'Select (V)', () => tool(false)), hd = ibtn('hand', 'Hand (H, or hold Space)', () => tool(true)), sp = ibtn('strip', 'All templates', () => { st.strip = !st.strip; sp.setAttribute('aria-pressed', String(st.strip)); drawStrip(); refresh(); });
  const gd = ibtn('guides', 'Columns and covered areas (G)', () => drawTools.flip()); drawTools.grid = () => gd.setAttribute('aria-pressed', String(st.grid)); drawTools.flip = () => { st.grid = !st.grid; drawTools.grid(); refresh(); }; drawTools.grid();
  const seen = seg([['mock', 'Mockup'], ['flat', 'Design']], () => st.show, v => { st.show = v; build(); refresh(); }, 'View');
  const tool = v => { st.hand = v; mv.setAttribute('aria-pressed', String(!v)); hd.setAttribute('aria-pressed', String(v)); hand(); }; tool(false); sp.setAttribute('aria-pressed', 'true');
  $('#tools').replaceChildren(mv, hd, h('i.sep'), ibtn('minus', 'Zoom out', () => setZoom(z / 1.25)), h('button', { type: 'button', id: 'pct', title: 'Fit (Shift 1)', onclick: () => setZoom(0) }, '100%'), ibtn('plus', 'Zoom in', () => setZoom(z * 1.25)), h('i.sep'), seen, h('i.sep'), gd, sp); drawTools.tool = tool;
}

/* ---- keys ---- */
addEventListener('keydown', e => {
  const pal = '1234567'.indexOf(e.key), free = !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.target.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); if (pal >= 0 && free) return useTheme(pal);
  const typing = e.target.isContentEditable || /^(text|textarea)$/.test(e.target.type || ''), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (typing) return;
  if (mod && (k === 'z' || k === 'y')) { e.preventDefault(); e.shiftKey || k === 'y' ? step('redo', 'undo') : step('undo', 'redo'); }
  else if (mod && (k === '=' || k === '+' || k === '-' || k === '0')) { e.preventDefault(); setZoom(k === '0' ? 1 : k === '-' ? z / 1.25 : z * 1.25); }
  else if (mod || e.altKey) return; else if (k === 'v') drawTools.tool(false); else if (k === 'h') drawTools.tool(true); else if (e.shiftKey && e.code === 'Digit1') setZoom(0); else if (k === 'escape') select(''); else if (k === 'g') drawTools.flip();
  else if (e.key === ' ' && !e.target.closest('button,[role=button],input,select')) { e.preventDefault(); space = true; hand(); }
});
addEventListener('keyup', e => { if (e.key === ' ') { space = false; hand(); } }); addEventListener('blur', () => { space = false; hand(); });

/* ---- start ---- */
const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms, null))]);
async function start() {
  await Promise.all([wait(Promise.all(['20px "Block Berthold"', '20px "Block Berthold Heavy"', '20px Arimo', '700 20px Arimo'].map(f => document.fonts.load(f))), 5000), ...Object.keys(Engine.PHOTOS).map(k => wait(new Promise((ok, no) => { const i = new Image(); i.onload = () => { images[k] = i; ok(); }; i.onerror = no; i.src = `img/${k}.jpg`; }), 15000))]);
  if (db) try { const d = await db.doc('drafts/main').get(); if (d.exists) { st.style = sane(d.data().style); st.sample = saneSample(d.data().sample); if ((d.data().look || 0) < 6) modern(st.style, st.sample, d.data().look || 0); } st.ready = true; } catch (e) { say('The saved draft could not be read, so changes are not saved now. Save a style file before you close the page.'); }
  live.top = []; into = 'top'; drawTop(); drawTools(); into = 'canvas'; const id = location.hash.slice(1); go(ALL.some(s => s[0] === id) ? id : 'all');
  if (!db) say('This browser does not allow saving. Use “Save style file” in the menu.');
}
start();
