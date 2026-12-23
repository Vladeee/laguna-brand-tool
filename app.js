'use strict';
// The frame: sections on the left, slides on the canvas, settings on the right.
const ALL = [HOME, ...SECTIONS, ...EXTRA], view = $('#view'), world = $('#world'), phoneUi = matchMedia('(max-width:820px)');
let z = 0.5, frames = [];

/* ---- repainting ---- */
let frame = 0;
function refresh() {
  for (const k in live) for (const f of live[k]) f();
  [world, $('#strip'), $('#modal'), $('#top')].forEach(e => vars(e, st.style)); [world, $('#strip')].forEach(e => e.style.filter = st.cvd ? `url(#cvd-${st.cvd})` : ''); drawStatus(); paint();
}
function paint() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; const d = Math.min(devicePixelRatio || 1, 2);
  for (const p of pics) { if (!p.c.isConnected) { if ($('#modal').className !== 'dark') pics.delete(p); continue; } const w = p.c.getBoundingClientRect().width; if (w) p.paint(p.c, Math.min(w * d, p.W * 1.5, 2400)); } markSel(); }); }
function markSel() { world.querySelectorAll('.is').forEach(e => e.classList.remove('is')); if (st.sel && st.sel !== 'text') world.querySelectorAll('[data-sel]').forEach(e => { if (e.dataset.sel === st.sel) e.classList.add('is'); }); }

/* ---- canvas ---- */
function build() {
  live.canvas = []; into = 'canvas'; frames = ALL.find(s => s[0] === st.section)[2]();
  const board = st.section === 'overview', box = (f, i) => f.box = h('div.fr', null, h('button.cap', { type: 'button', onclick: () => board ? go(f.row, f.at) : reveal(i) }, f.name), h('div.clip', null, f.el)); world.className = board ? 'board' : '';
  if (board) { frames.forEach(f => f.el.inert = true); world.replaceChildren(...SECTIONS.map(([id]) => h('div.line', null, frames.map((f, i) => f.row === id && box(f, i))))); } else world.replaceChildren(...frames.map(box));
  st.zoom = 0; setZoom(0);
}
function fit() { if (st.section === 'overview') return Math.max(phoneUi.matches ? 0.09 : 0.06, (view.clientWidth - (phoneUi.matches ? 24 : 96) - 5 * 16) / (6 * 1920)); return phoneUi.matches ? (view.clientWidth - 24) / 1920 : Math.max(0.12, Math.min((view.clientWidth - 96) / 1920, (view.clientHeight - 120) / 1080)); }
// zoom 0 means "fit the slide". The point under the pointer stays where it is.
function setZoom(v, x = view.clientWidth / 2, y = 60) {
  const old = z; st.zoom = v; z = v ? Math.min(2, Math.max(0.04, v)) : fit(); const ax = (view.scrollLeft + x) / old, ay = (view.scrollTop + y) / old;
  world.style.setProperty('--z', z); for (const f of frames) if (f.box) { const w = f.auto ? f.el.offsetWidth : 1920, hh = f.auto ? f.el.offsetHeight : 1080, c = f.box.lastChild; c.style.width = w * z + 'px'; c.style.height = hh * z + 'px'; }
  if (v) { view.scrollLeft = ax * z - x; view.scrollTop = ay * z - y; } else view.scrollLeft = 0; const o = $('#pct'); if (o) o.textContent = Math.round(z * 100) + '%'; paint();
}
const reveal = i => frames[i].box.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
view.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = view.getBoundingClientRect(); setZoom(z * Math.exp(-e.deltaY * 0.004), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
let space = false, drag = null;
const hand = () => view.classList.toggle('hand', st.hand || space);
view.addEventListener('pointerdown', e => { if (!(st.hand || space || e.button === 1) || e.pointerType === 'touch') return; e.preventDefault(); e.stopPropagation(); drag = [e.clientX, e.clientY, view.scrollLeft, view.scrollTop]; view.setPointerCapture(e.pointerId); }, true);
view.addEventListener('pointermove', e => { if (!drag) return; view.scrollLeft = drag[2] - e.clientX + drag[0]; view.scrollTop = drag[3] - e.clientY + drag[1]; });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => setTimeout(() => drag = null));
view.addEventListener('click', e => { if (st.hand || space || drag || e.target.closest('.cap,.use')) return; if (e.target.closest('.idx')) return go('overview'); if (st.section === 'overview') { const f = frames.find(f => f.box.contains(e.target)); if (f) go(f.row, f.at); return; } const t = e.target.closest('[data-sel]'); select(t ? t.dataset.sel : ''); });
view.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.sel && e.target.getAttribute('role') === 'button') { e.preventDefault(); select(e.target.dataset.sel); } });
new ResizeObserver(() => { if (!st.zoom) setZoom(0); else paint(); }).observe(view);

function select(key) {
  const [t, v] = key.split(':'); if (t === 'role' && ['main', 'second', 'accent'].includes(v)) st.base = v; if (t === 'shot') st.shot = v;
  const was = st.sel; st.sel = key; if (was !== key) drawPanel(); refresh();
}
function go(id, i = 0) {
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  st.section = id; st.sel = ''; build(); drawLeft(); drawPanel(); drawStrip(); refresh(); view.scrollTop = 0; if (i) requestAnimationFrame(() => reveal(i));
}
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (ALL.some(s => s[0] === id) && id !== st.section) go(id); });

/* ---- left ---- */
function drawLeft() {
  const item = ([id, t]) => [h('button.sec', { type: 'button', 'aria-current': id === st.section ? 'page' : null, onclick: () => go(id) }, ico(id), t), id === st.section && id !== 'overview' && frames.length > 1 && h('div.layers', null, frames.map((f, i) => h('button', { type: 'button', onclick: () => reveal(i) }, f.name)))];
  const nav = $('#left nav')?.scrollLeft || 0; $('#left').replaceChildren(h('nav', { 'aria-label': 'Sections' }, item(HOME), h('h3', null, 'Brandbook'), SECTIONS.map(item), h('h3', null, 'Style'), EXTRA.map(item)));
  $('#left nav').scrollLeft = nav; if (phoneUi.matches) $('#left [aria-current]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

/* ---- top ---- */
function drawTop() {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: openFile }), pop = h('div.pop', { hidden: true }, [['Save style file', saveFile], ['Open style file', () => file.click()], ['Save draft as variant', addVariant], ['Present brandbook', present]].map(([t, f]) => h('button', { type: 'button', onclick: () => { pop.hidden = true; f(); } }, t)));
  const menu = h('button.file', { type: 'button', 'aria-label': 'Menu', 'aria-expanded': 'false', onclick: () => { pop.hidden = !pop.hidden; menu.setAttribute('aria-expanded', String(!pop.hidden)); } }, mark(), ico('menu'));
  const pals = h('div.pals', { role: 'group', 'aria-label': 'Main colour' }, [0, 1, 2].map(i => { const b = h('button', { type: 'button', onclick: () => usePalette(i) }, String(i + 1));
    follow(() => { const on = i === st.style.pal, c = on ? st.style.colors.main : st.style.palettes[i].colors.main; b.style.background = c; b.title = `Main colour ${i + 1}, ${c}`; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on)); }); return b; }));
  $('#top').replaceChildren(h('div.a', null, menu, pop, file, h('p')), pals, h('div.b', null, ibtn('undo', 'Undo', () => step('undo', 'redo'), { id: 'undo' }), ibtn('redo', 'Redo', () => step('redo', 'undo'), { id: 'redo' }), ibtn('play', 'Present', present, { id: 'play' }), h('button.go', { type: 'button', id: 'approve', onclick: () => approve() }, 'Approve')));
}
addEventListener('pointerdown', e => { const p = $('.pop'); if (p && !p.hidden && !e.target.closest('#top')) p.hidden = true; });
function drawStatus() {
  const s = $('#top p'), v = liveVersion(), clean = v && same(v.style, st.style); if (s) s.textContent = (v ? (clean ? `Version ${v.n}` : `Draft, version ${v.n} in use`) : 'Draft') + (st.saved ? '. ' + st.saved : '');
  const u = $('#undo'), r = $('#redo'), a = $('#approve'); if (u) { u.disabled = !st.undo.length; r.disabled = !st.redo.length; a.disabled = !!clean; a.textContent = clean ? 'Approved' : 'Approve'; }
}

/* ---- right ---- */
function drawPanel() {
  live.panel = []; into = 'panel'; const kids = PANELS[st.section](st.sel); into = 'canvas';
  $('#right').replaceChildren(h('div.scroll', null, kids)); drawStatus();
}

/* ---- materials strip and toolbar ---- */
const stripOn = () => st.strip && !['overview', 'use', 'compare', 'versions'].includes(st.section);
function drawStrip() {
  const box = $('#strip'), on = stripOn(); if (box.hidden === !on && box.childElementCount) return; box.hidden = !on; live.strip = []; if (!on) { box.replaceChildren(); return; }
  box.replaceChildren(...Engine.SIX.map(id => { const M = Engine.MATERIALS[id]; return h('button', { type: 'button', title: M.title, 'aria-label': 'Open ' + M.title, style: { aspectRatio: M.W + '/' + M.H }, onclick: () => { go('use'); select('mat:' + id); } }, mat(id)); }));
}
function drawTools() {
  const mv = ibtn('move', 'Select (V)', () => tool(false)), hd = ibtn('hand', 'Hand (H, or hold Space)', () => tool(true)), sp = ibtn('strip', 'Live materials', () => { st.strip = !st.strip; sp.setAttribute('aria-pressed', String(st.strip)); drawStrip(); refresh(); });
  const tool = v => { st.hand = v; mv.setAttribute('aria-pressed', String(!v)); hd.setAttribute('aria-pressed', String(v)); hand(); }; tool(false); sp.setAttribute('aria-pressed', 'true');
  $('#tools').replaceChildren(mv, hd, h('i.sep'), ibtn('minus', 'Zoom out', () => setZoom(z / 1.25)), h('button', { type: 'button', id: 'pct', title: 'Fit the slide (Shift 1)', onclick: () => setZoom(0) }, '100%'), ibtn('plus', 'Zoom in', () => setZoom(z * 1.25)), h('i.sep.wide'), sp); drawTools.tool = tool;
}

/* ---- presenting ---- */
function present() {
  live.show = []; into = 'show'; const list = SECTIONS.flatMap(([, , make]) => make()); into = 'canvas'; let i = 0; const box = h('div.stage'), n = h('span');
  const size = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); box.style.setProperty('--z', k); box.style.width = 1920 * k + 'px'; box.style.height = 1080 * k + 'px'; };
  const to = v => { i = Math.min(list.length - 1, Math.max(0, v)); list[i].el.inert = true; box.replaceChildren(list[i].el); n.textContent = `${i + 1} / ${list.length}`; size(); paint(); };
  openBox(h('div.show', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Brandbook' }, box, h('div.bar', null, h('button', { type: 'button', onclick: () => to(i - 1) }, 'Back'), n, h('button.go', { type: 'button', onclick: () => to(i + 1) }, 'Next'), h('button', { type: 'button', onclick: closeBox }, 'Close')))); $('#modal').className = 'dark'; present.key = e => { if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) to(i + 1); if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) to(i - 1); }; present.size = () => { size(); paint(); }; to(0);
}
addEventListener('resize', () => { if ($('#modal').className === 'dark') present.size(); });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeBox(); });

/* ---- keys ---- */
addEventListener('keydown', e => {
  const pal = ['1', '2', '3'].indexOf(e.key), free = !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.target.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); if (pal >= 0 && free && !$('#modal .box')) return usePalette(pal);
  if (!$('#modal').hidden) { if (e.key === 'Escape') closeBox(); else if ($('#modal').className === 'dark') present.key(e); return; }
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
  if (db) try { const d = await db.doc('drafts/main').get(); if (d.exists) { st.style = sane(d.data().style); if ((d.data().look || 0) < 3) modern(st.style); st.sample = saneSample(d.data().sample); } st.ready = true; } catch (e) { say('The saved draft could not be read, so changes are not saved now. Save a style file before you close the page.'); }
  live.top = []; into = 'top'; drawTop(); into = 'canvas'; drawTools(); const id = { materials: 'use', stories: 'instagram' }[location.hash.slice(1)] || location.hash.slice(1); go(ALL.some(s => s[0] === id) ? id : 'overview');
  if (!db) return say('This browser does not allow saving. Use “Save style file” in the menu.');
  const again = () => { if (st.section === 'compare' || st.section === 'versions') { const s = st.sel; build(); st.sel = s; drawPanel(); } refresh(); };
  db.collection('variants').onSnapshot(q => { st.variants = q.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.at - b.at); again(); }); db.collection('versions').onSnapshot(q => { st.versions = q.docs.map(d => ({ ...d.data(), id: d.id })); again(); }); db.doc('style/current').onSnapshot(d => { st.current = d.exists ? d.data().version : null; again(); });
}
start();
