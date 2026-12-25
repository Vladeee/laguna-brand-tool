'use strict';
// The frame: views on the left, one artboard on the canvas, its settings on the right.
const ALL = VIEWS.filter(Array.isArray), view = $('#view'), world = $('#world'), phoneUi = matchMedia('(max-width:820px)');
let z = 0.5, art = null; // the artboard and the box that clips it

/* ---- repainting ---- */
let frame = 0;
function refresh() {
  for (const k in live) for (const f of live[k]) f();
  [world, $('#strip'), $('#modal'), $('#top')].forEach(e => vars(e, st.style)); [world, $('#strip')].forEach(e => e.style.filter = st.cvd ? `url(#cvd-${st.cvd})` : ''); drawStatus(); paint();
}
function paint() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; const d = Math.min(devicePixelRatio || 1, 2);
  for (const p of pics) { if (!p.c.isConnected) { pics.delete(p); continue; } const w = p.c.getBoundingClientRect().width; if (w) p.paint(p.c, Math.min(w * d, p.W * 1.5, 2400)); } markSel(); }); }
function markSel() { world.querySelectorAll('.is').forEach(e => e.classList.remove('is')); if (st.sel && st.sel !== 'text') world.querySelectorAll('[data-sel]').forEach(e => { if (e.dataset.sel === st.sel) e.classList.add('is'); }); }

/* ---- canvas ---- */
function build() {
  live.canvas = []; into = 'canvas'; const el = ALL.find(v => v[0] === st.section)[2](); art = { el, box: h('div.clip', null, el), auto: el.classList.contains('auto') };
  world.replaceChildren(art.box); st.zoom = 0; vars(world, st.style); setZoom(0);
}
function fit() { if (phoneUi.matches) return (view.clientWidth - 24) / 1920; const w = (view.clientWidth - 64) / 1920; return Math.max(0.1, art?.auto ? w : Math.min(w, (view.clientHeight - 100) / 1080)); }
// zoom 0 means "fit the slide". The point under the pointer stays where it is.
function setZoom(v, x = view.clientWidth / 2, y = 60) {
  const old = z; st.zoom = v; z = v ? Math.min(2, Math.max(0.04, v)) : fit(); const ax = (view.scrollLeft + x) / old, ay = (view.scrollTop + y) / old;
  world.style.setProperty('--z', z); if (art) { art.box.style.width = (art.auto ? art.el.offsetWidth : 1920) * z + 'px'; art.box.style.height = (art.auto ? art.el.offsetHeight : 1080) * z + 'px'; }
  if (v) { view.scrollLeft = ax * z - x; view.scrollTop = ay * z - y; } else view.scrollLeft = 0; const o = $('#pct'); if (o) o.textContent = Math.round(z * 100) + '%'; paint();
}
view.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = view.getBoundingClientRect(); setZoom(z * Math.exp(-e.deltaY * 0.004), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
let space = false, drag = null;
const hand = () => view.classList.toggle('hand', st.hand || space);
view.addEventListener('pointerdown', e => { if (!(st.hand || space || e.button === 1) || e.pointerType === 'touch') return; e.preventDefault(); e.stopPropagation(); drag = [e.clientX, e.clientY, view.scrollLeft, view.scrollTop]; view.setPointerCapture(e.pointerId); }, true);
view.addEventListener('pointermove', e => { if (!drag) return; view.scrollLeft = drag[2] - e.clientX + drag[0]; view.scrollTop = drag[3] - e.clientY + drag[1]; });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => setTimeout(() => drag = null));
view.addEventListener('click', e => { if (st.hand || space || drag || e.target.closest('.use')) return; const t = e.target.closest('[data-sel]'); select(t ? t.dataset.sel : ''); });
view.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.sel && e.target.getAttribute('role') === 'button') { e.preventDefault(); select(e.target.dataset.sel); } });
new ResizeObserver(() => { if (!st.zoom) setZoom(0); else paint(); }).observe(view);

function select(key) {
  const [t, v] = key.split(':'); if (t === 'go') return go(v); if (t === 'story' && st.style.story !== v) change(s => s.story = v); if (t === 'role' && ['main', 'second', 'accent'].includes(v)) st.base = v;
  const was = st.sel; st.sel = key; if (was !== key) drawPanel(); refresh();
}
function go(id) {
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  st.section = id; st.sel = ''; build(); drawLeft(); drawPanel(); drawStrip(); refresh(); view.scrollTop = 0; $('#right .scroll').scrollTop = 0;
}
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (ALL.some(s => s[0] === id) && id !== st.section) go(id); });

/* ---- left ---- */
function drawLeft() {
  const nav = $('#left nav')?.scrollLeft || 0; $('#left').replaceChildren(h('nav', { 'aria-label': 'Views' }, VIEWS.map(v => typeof v === 'string' ? h('h3', null, v) : v ? h('button', { type: 'button', 'aria-current': v[0] === st.section ? 'page' : null, onclick: () => go(v[0]) }, v[1]) : h('hr'))));
  $('#left nav').scrollLeft = nav; if (phoneUi.matches) $('#left [aria-current]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

/* ---- top ---- */
function drawTop() {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: openFile }), pop = h('div.pop', { hidden: true }, [['Save style file', saveFile], ['Open style file', () => file.click()], ['Save draft as variant', addVariant]].map(([t, f]) => h('button', { type: 'button', onclick: () => { pop.hidden = true; f(); } }, t)));
  const menu = h('button.file', { type: 'button', 'aria-label': 'Menu', 'aria-expanded': 'false', onclick: () => { pop.hidden = !pop.hidden; menu.setAttribute('aria-expanded', String(!pop.hidden)); } }, mark(), ico('menu'));
  const pals = h('div.pals', { role: 'group', 'aria-label': 'Options' }, st.style.palettes.map((_, i) => { const b = h('button', { type: 'button', onclick: () => usePalette(i) }, String(i + 1));
    b.className = i < 3 ? '' : 'mix'; follow(() => { const on = i === st.style.pal, p = on ? { colors: st.style.colors, layout: st.style.layout } : st.style.palettes[i], c = p.colors; b.style.background = i < 3 ? c.main : `linear-gradient(to right,${c.main} 0 66%,${c.second} 66% 83%,${c.light} 83%)`; b.style.color = Color.contrast(c.main, '#FFFFFF') >= 2.8 ? '#fff' : '#111'; b.title = `Option ${i + 1}: ${LAYOUTS.find(l => l[0] === p.layout)[1]}, ${c.main}`; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on)); }); return b; }));
  $('#top').replaceChildren(h('div.a', null, menu, pop, file, h('p')), pals, h('div.b', null, ibtn('undo', 'Undo', () => step('undo', 'redo'), { id: 'undo' }), ibtn('redo', 'Redo', () => step('redo', 'undo'), { id: 'redo' }), h('button.go', { type: 'button', id: 'approve', onclick: () => approve() }, 'Approve')));
}
addEventListener('pointerdown', e => { const p = $('.pop'); if (p && !p.hidden && !e.target.closest('#top')) p.hidden = true; });
function drawStatus() {
  const s = $('#top p'), v = liveVersion(), clean = v && same(v.style, st.style); if (s) s.textContent = (v ? (clean ? `Version ${v.n}` : `Draft, version ${v.n} in use`) : 'Draft') + (st.saved ? '. ' + st.saved : '');
  const u = $('#undo'), r = $('#redo'), a = $('#approve'); if (u) { u.disabled = !st.undo.length; r.disabled = !st.redo.length; a.disabled = !!clean; a.textContent = clean ? 'Approved' : 'Approve'; }
}

/* ---- right ---- */
function drawPanel() {
  live.panel = []; into = 'panel'; const kids = PANELS[st.section](st.sel); into = 'canvas';
  $('#right').replaceChildren(h('div.scroll', null, h('h2', null, ALL.find(v => v[0] === st.section)[1]), kids)); drawStatus();
}

/* ---- materials strip and toolbar ---- */
const STRIP = ['colour', 'contrast', 'headlines', 'text', 'logo', 'photo', 'message', 'voice'], stripOn = () => st.strip && STRIP.includes(st.section);
// The panel spans the window. Its height is dragged by the top edge and remembered in this browser.
const dock = $('#dock'), grip = $('#grip'), stripAspect = Engine.LIST.reduce((n, id) => n + Engine.MATERIALS[id].W / Engine.MATERIALS[id].H, 0), PADS = 25;
let dockH = 0; try { dockH = +localStorage.getItem('laguna-dock') || 0; } catch (e) {}
const dockFit = () => (innerWidth - 32 - 12 * (Engine.LIST.length - 1)) / stripAspect + PADS;
function sizeDock(v, save) {
  const max = innerHeight * 0.72, shown = Math.round(Math.min(max, Math.max(90, v || Math.min(dockFit(), innerHeight * 0.4))));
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
  const box = $('#strip'), on = stripOn(), off = !STRIP.includes(st.section); $('#tools').classList.toggle('nostrip', off); if (dock.hidden === !on && box.childElementCount) return; dock.hidden = !on; sizeDock(dockH); live.strip = []; if (!on) { box.replaceChildren(); return; }
  box.replaceChildren(...Engine.LIST.map(id => { const M = Engine.MATERIALS[id]; return h('button', { type: 'button', title: M.title, 'aria-label': 'Open ' + M.title, style: { aspectRatio: M.W + '/' + M.H }, onclick: () => go(M.view) }, mat(id)); }));
}
function drawTools() {
  const mv = ibtn('move', 'Select (V)', () => tool(false)), hd = ibtn('hand', 'Hand (H, or hold Space)', () => tool(true)), sp = ibtn('strip', 'Live materials', () => { st.strip = !st.strip; sp.setAttribute('aria-pressed', String(st.strip)); drawStrip(); refresh(); });
  const tool = v => { st.hand = v; mv.setAttribute('aria-pressed', String(!v)); hd.setAttribute('aria-pressed', String(v)); hand(); }; tool(false); sp.setAttribute('aria-pressed', 'true');
  $('#tools').replaceChildren(mv, hd, h('i.sep'), ibtn('minus', 'Zoom out', () => setZoom(z / 1.25)), h('button', { type: 'button', id: 'pct', title: 'Fit (Shift 1)', onclick: () => setZoom(0) }, '100%'), ibtn('plus', 'Zoom in', () => setZoom(z * 1.25)), h('i.sep.wide'), sp); drawTools.tool = tool;
}

$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeBox(); });

/* ---- keys ---- */
addEventListener('keydown', e => {
  const pal = '1234567'.indexOf(e.key), free = !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.target.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); if (pal >= 0 && free && !$('#modal .box')) return usePalette(pal);
  if (!$('#modal').hidden) { if (e.key === 'Escape') closeBox(); return; }
  const typing = e.target.isContentEditable || /^(text|textarea)$/.test(e.target.type || ''), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (typing) return;
  if (mod && (k === 'z' || k === 'y')) { e.preventDefault(); e.shiftKey || k === 'y' ? step('redo', 'undo') : step('undo', 'redo'); }
  else if (mod && (k === '=' || k === '+' || k === '-' || k === '0')) { e.preventDefault(); setZoom(k === '0' ? 1 : k === '-' ? z / 1.25 : z * 1.25); }
  else if (mod || e.altKey) return; else if (k === 'v') drawTools.tool(false); else if (k === 'h') drawTools.tool(true); else if (e.shiftKey && e.code === 'Digit1') setZoom(0); else if (k === 'escape') select('');
  else if (e.key === ' ' && !e.target.closest('button,[role=button],input,select')) { e.preventDefault(); space = true; hand(); }
});
addEventListener('keyup', e => { if (e.key === ' ') { space = false; hand(); } }); addEventListener('blur', () => { space = false; hand(); });

/* ---- start ---- */
const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms, null))]);
async function start() {
  await Promise.all([wait(Promise.all(['20px "Block Berthold"', '20px "Block Berthold Heavy"', '20px Arimo', '700 20px Arimo'].map(f => document.fonts.load(f))), 5000), ...Object.keys(Engine.PHOTOS).map(k => wait(new Promise((ok, no) => { const i = new Image(); i.onload = () => { images[k] = i; ok(); }; i.onerror = no; i.src = `img/${k}.jpg`; }), 15000))]);
  if (db) try { const d = await db.doc('drafts/main').get(); if (d.exists) { st.style = sane(d.data().style); st.sample = saneSample(d.data().sample); if ((d.data().look || 0) < 6) modern(st.style, st.sample, d.data().look || 0); } st.ready = true; } catch (e) { say('The saved draft could not be read, so changes are not saved now. Save a style file before you close the page.'); }
  live.top = []; into = 'top'; drawTop(); into = 'canvas'; drawTools(); const id = location.hash.slice(1); go(ALL.some(s => s[0] === id) ? id : 'all');
  if (!db) return say('This browser does not allow saving. Use “Save style file” in the menu.');
  const again = () => { if (st.section === 'compare' || st.section === 'versions') { const s = st.sel; build(); st.sel = s; drawPanel(); } refresh(); };
  db.collection('variants').onSnapshot(q => { st.variants = q.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.at - b.at); again(); }); db.collection('versions').onSnapshot(q => { st.versions = q.docs.map(d => ({ ...d.data(), id: d.id })); again(); }); db.doc('style/current').onSnapshot(d => { st.current = d.exists ? d.data().version : null; again(); });
}
start();
