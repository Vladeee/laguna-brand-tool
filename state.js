'use strict';
// The brand being edited, its history, and saving.
const $ = s => document.querySelector(s), clone = o => JSON.parse(JSON.stringify(o));
const ROLES = { main: ['Main', 'Signs, posters, big fields'], light: ['Light', 'Paper, text on colour'], second: ['Second', 'Coworking, alternatives'], accent: ['Accent', 'Menu headings, small marks'], dark: ['Dark', 'Text on paper'] };
const LAYOUTS = [['classic', 'Poster'], ['air', 'Open air'], ['blocks', 'Quiet'], ['press', 'Letterpress'], ['label', 'Label']];
const FIGMA = [['Red', '#C53223'], ['Brick', '#9C3632'], ['Blue', '#015FA7'], ['Olive', '#A4AA80'], ['Deep green', '#5D6858'], ['Earth', '#927E6B'], ['Sand', '#D4BFB9'], ['Teal', '#2C7C98']];

// Words of the brandbook. Starting copy is a proposal built from the Figma poster.
const TEXT = {
  tagline: 'cafe and coworking by the beach',
  stand: 'good coffee, honest food, a table to work at and a beach outside',
  believe: 'Good food does not need meat. Say it plainly. Nobody is rushed.',
  people: 'People working from Ahangama for a week or a season, and anyone who wants a good lunch.',
  differ: 'A cafe and a coworking under one name, with a private beach.',
  offer: 'Specialty coffee, vegetarian food and pastries, and passes from a day to a month.',
  v1: 'Honest', v1yes: 'no meat, no fish. eggs and dairy, yes.', v1no: 'Guilt-free goodness!',
  v2: 'Specific', v2yes: 'caponata topped with eggs', v2no: 'Our delicious signature dish',
  v3: 'Playful', v3yes: 'and a super nice private beach, you should check it out', v3no: 'Paradise awaits you!!!'
};
const SAMPLE = {
  word: 'Lunch', photo: 'caponata', name: 'caponata topped with eggs', price: '2000 rs', storyPhoto: 'mangochia', storyName: 'matcha chia mango parfait',
  title: 'Postcard painting', date: 'Saturday 16 January', time: '16:00–18:00', place: 'Laguna, the big platform', eventPhoto: 'cappuccino', noticePhoto: 'icedlatte',
  head: 'we are open', body: 'and we have great specialty coffee and really good vegetarian food and pastries', small: 'and a super nice private beach, you should check it out',
  food: 'caponata topped with eggs | with toasted sourdough | 1900 rs\nchickpea focaccia sandwich | tomato, lettuce, chickpea salad | 1800 rs\npasta caponata | | 2000 rs\novernight oats | with caramelized bananas | 1400 rs\nmatcha chia mango parfait | | 1500 rs\nhomemade banana bread | | 900 rs',
  drinks: 'cappuccino | | 900 rs\niced latte | | 1000 rs\nkombucha | | 1100 rs', menuNote: 'No meat, no fish. Eggs and dairy are on the menu.',
  intro: 'Work a little, stay a while.', passes: 'Daily pass | | 2000 rs\nWeekday pass | Monday to Friday | 9000 rs\nWeekend pass | Saturday and Sunday | 3500 rs\nAll week pass | Monday to Sunday | 11 000 rs\nMonth pass | 30 days | 30 000 rs', passNote: 'Sample prices', feed: Engine.FEED
};
const DEFAULT = { ...clone(Engine.DEFAULT), text: TEXT };
const st = { style: clone(DEFAULT), sample: clone(SAMPLE), section: 'all', sel: '', tab: 'wada', show: 'mock', base: 'main', wheel: 'paint', keep: true, locks: {}, photoPal: 'mangochia', zones: false, grid: false, flash: 0, gridTab: 'Print', open: {}, strip: true, zoom: 0, hand: false, saved: '', undo: [], redo: [], ready: false };
const db = BrowserStore.open(), images = {};

const rows = t => t.split('\n').filter(l => l.trim()).map(l => { const p = l.split('|').map(v => v.trim()); return [p[0], p.length > 2 ? p[1] : '', p.length > 1 ? p[p.length - 1] : '']; });
function content() {
  const s = st.sample;
  return {
    dish: { word: s.word, photo: s.photo, name: s.name, price: s.price }, story: { photo: s.storyPhoto, name: s.storyName },
    event: { photo: s.eventPhoto, title: s.title, date: s.date, time: s.time, place: s.place }, notice: { photo: s.noticePhoto, head: s.head, body: s.body, small: s.small },
    menu: { sections: [['food', rows(s.food)], ['drinks', rows(s.drinks)]].filter(x => x[1].length), note: s.menuNote }, price: { intro: s.intro, items: rows(s.passes), note: s.passNote }
  };
}
/* ---- shared settings and the ones a material keeps for itself ---- */
// Material of the open view. Nothing in Everything and in the guides, where edits go to the shared settings.
const mine = () => ALL.find(v => v[0] === st.section)?.[3], cur = () => Engine.worn(st.style, mine());
const flatten = own => Object.entries(own || {}).flatMap(([id, o]) => Object.entries(o).flatMap(([g, v]) => Object.entries(v).map(([k, x]) => [id, g, k, x])));
const nest = list => { const out = {}; for (const [id, g, k, x] of list) ((out[id] ||= {})[g] ||= {})[k] = x; return out; };
// Writes back an edited copy of what the material wears. Only what differs from the shared settings becomes its own.
function settle(s, id, e) {
  const list = flatten(s.own).filter(v => v[0] !== id), put = (g, a, b) => { for (const k in { ...a, ...b }) if ((a[k] ?? false) !== (b[k] ?? false)) list.push([id, g, k, b[k] ?? false]); };
  for (const g of Engine.GROUPS) put(g, s[g], e[g]); put('look', { layout: s.layout }, { layout: e.layout });
  for (const k in e) if (!Engine.GROUPS.includes(k) && k !== 'own' && k !== 'layout') s[k] = e[k];
  s.own = nest(list);
}
// Colours, composition and case belong to one of the seven options, so a material's own ones do too.
const ofOption = ([, g, k]) => g === 'colors' || g === 'look' || (g === 'art' && k !== 'tint') || (g === 'type' && k === 'headCase');
const keep = s => { s.palettes[s.pal] = { own: nest(flatten(s.own).filter(ofOption)), colors: clone(s.colors), depth: s.art.depth, paper: s.art.paper, layout: s.layout, case: s.type.headCase, bg: clone(s.bg) }; return s; };
const wear = (s, p) => { s.colors = clone(p.colors); s.art.depth = p.depth; s.art.paper = p.paper; s.layout = p.layout; s.type.headCase = p.case; s.bg = clone(p.bg || {}); s.own = nest([...flatten(s.own).filter(v => !ofOption(v)), ...flatten(p.own)]); };
// Switches the whole brand to one of the options in the header: colours and composition. Edits made to the others are kept.
function usePalette(i) { if (i === st.style.pal) return; change(s => { keep(s); s.pal = i; wear(s, s.palettes[i]); }, '', true); drawPanel(); refresh(); }
const resetPalette = () => change(s => wear(s, { ...DEFAULT.palettes[s.pal], own: nest(flatten(s.own).filter(ofOption)) }), '', true);
const backs = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => Engine.LIST.includes(k) && (ROLES[v] || (v === 'photo' && !['menu', 'price'].includes(k)))));
const inRange = (g, k, v) => g === 'gridPrint' || g === 'gridDigital' ? (k === 'head' || k === 'text' ? Math.min(4, Math.max(2, Math.round(v))) : Math.min(g === 'gridPrint' ? 60 : 300, Math.max(0, v))) : v;
function saneOwn(own) {
  return nest(flatten(own && typeof own === 'object' ? own : {}).filter(([id, g, k, v]) => (Engine.LIST.includes(id) || id === 'tile') && (g === 'look' ? k === 'layout' && LAYOUTS.some(l => l[0] === v) : g === 'colors' ? DEFAULT.colors[k] && Color.valid(v) : Engine.GROUPS.includes(g) && k in DEFAULT[g] && typeof v === typeof DEFAULT[g][k])).map(([id, g, k, v]) => [id, g, k, inRange(g, k, v)]));
}
// Stored data is merged over the defaults and checked before use.
function sane(s) {
  const d = clone(DEFAULT); if (!s || typeof s !== 'object') return d;
  for (const k in d.colors) if (Color.valid(s.colors?.[k])) d.colors[k] = s.colors[k].toUpperCase();
  for (const g of ['grid', 'gridPrint', 'gridDigital', 'art', 'photo', 'type', 'text']) for (const k in d[g]) if (typeof s[g]?.[k] === typeof d[g][k]) d[g][k] = g === 'text' ? s[g][k].slice(0, 400) : s[g][k];
  // Styles from before the column grid had one margin in per cent and one spacing factor.
  if (!s.gridPrint && s.grid?.margin > 0) for (const [g, k] of [['gridPrint', 2.94], ['gridDigital', 11.9]]) for (const e of ['x', 'top', 'bottom']) d[g][e] = Math.round(s.grid.margin * k);
  if (!s.gridPrint && s.grid?.gap > 0) { d.gridPrint.gap = Math.round(9 * s.grid.gap); d.gridDigital.gap = Math.round(48 * s.grid.gap); }
  for (const g of ['gridPrint', 'gridDigital']) for (const k in d[g]) d[g][k] = inRange(g, k, d[g][k]);
  d.own = saneOwn(s.own);
  // Before materials had settings of their own they had only a size, as a share of the common one.
  if (s.size) d.own = nest(Object.entries(s.size).filter(([, v]) => v > 0 && v !== 100).flatMap(([k, v]) => { const [, id, t] = k.match(/^(\w+)(Head|Text)$/) || [], key = t === 'Head' ? 'headSize' : 'textSize'; return Engine.LIST.includes(id) ? [[id, 'type', key, Math.round(d.type[key] * v / 100)]] : []; }));
  if (['A', 'B', 'C'].includes(s.story)) d.story = s.story; d.bg = backs(s.bg);
  if (d.palettes[s.pal]) d.pal = s.pal; if (LAYOUTS.some(l => l[0] === s.layout)) d.layout = s.layout;
  d.palettes.forEach((p, i) => { const q = s.palettes?.[i]; if (!q) return; for (const k in p.colors) if (Color.valid(q.colors?.[k])) p.colors[k] = q.colors[k].toUpperCase(); if (q.depth >= 0 && q.depth <= 1) p.depth = q.depth; if (q.paper >= 0 && q.paper <= 100) p.paper = q.paper; if (LAYOUTS.some(l => l[0] === q.layout)) p.layout = q.layout; if (['typed', 'lower', 'upper'].includes(q.case)) p.case = q.case; p.bg = backs(q.bg); p.own = saneOwn(q.own); });
  return keep(d);
}
function saneSample(s) { const d = clone(SAMPLE); d.feed.forEach((f, i) => { const g = s?.feed?.[i]; if (g && Engine.POSTS.some(p => p[0] === g.t)) f.t = g.t; if (Engine.PHOTOS[g?.img]) f.img = g.img; if (['main', 'second', 'accent', 'light', 'dark'].includes(g?.bg)) f.bg = g.bg; }); for (const k in d) if (typeof d[k] === 'string' && typeof s?.[k] === 'string') d[k] = s[k].slice(0, 3000); for (const k of ['photo', 'storyPhoto', 'eventPhoto', 'noticePhoto']) if (!Engine.PHOTOS[d[k]]) d[k] = SAMPLE[k]; return d; }

let lastKey = '', lastAt = 0;
const frozen = () => ({ style: clone(st.style), sample: clone(st.sample) });
// Older drafts: untouched old defaults move to the new ones, anything the owner set stays.
function modern(s, c, look) {
  if (look < 3) { if (s.colors.dark === '#21281E') s.colors.dark = DEFAULT.colors.dark; s.art.depth = DEFAULT.art.depth; for (const k of ['stand']) if (s.text[k].toLowerCase().replace(/\W/g, '') === TEXT[k].replace(/\W/g, '')) s.text[k] = TEXT[k]; keep(s); }
  if (look < 5) { for (const [i, c] of [[s.pal, s.colors], ...s.palettes.map((p, i) => [i, p.colors])]) for (const k in c) if (c[k] === '#826E00') c[k] = DEFAULT.palettes[i].colors[k]; } // An olive from the old colour wheel that the owner rejected.
  if (look < 6 && s.story === 'C') s.story = 'A'; // C was a photo fading into colour.
  if (look >= 4) return;
  const g = s.grid, d = DEFAULT.grid; if (g.logoSize === 37) g.logoSize = d.logoSize;
  for (const k of ['time', 'body', 'small']) if (c[k].replace('\n', k === 'small' ? ', ' : ' ').replace(' to ', '–') === SAMPLE[k]) c[k] = SAMPLE[k];
}
// The columns show while the grid is being changed, and all the time when switched on.
const gridOn = () => st.grid || Date.now() < st.flash; let flashT;
function flashGrid() { st.flash = Date.now() + 1500; clearTimeout(flashT); flashT = setTimeout(refresh, 1550); }
// Every edit goes through here. In the view of a material it changes that material only, unless all is set. Edits with the same key in a row count as one undo step.
function change(fn, key = '', all = false) {
  const id = all ? null : mine(); key &&= key + (id || '');
  const now = Date.now(); if (!key || key !== lastKey || now - lastAt > 900) { st.undo.push(frozen()); if (st.undo.length > 80) st.undo.shift(); }
  lastKey = key; lastAt = now; st.redo = []; if (/^grid(Print|Digital)/.test(key)) flashGrid(); if (id) { const e = clone(cur()); fn(e, st.sample); settle(st.style, id, e); } else fn(st.style, st.sample); refresh(); saveDraft();
}
function step(from, to) { if (!st[from].length) return; st[to].push(frozen()); Object.assign(st, st[from].pop()); lastKey = ''; document.activeElement?.blur?.(); drawPanel(); refresh(); saveDraft(); }

let timer;
function saveDraft() {
  if (!db || !st.ready) return; clearTimeout(timer); st.saved = 'Saving…';
  timer = setTimeout(async () => { try { await db.doc('drafts/main').set({ ...frozen(), look: 7 }); st.saved = 'Saved in this browser'; } catch (e) { st.saved = 'Not saved'; say('This browser refused to save. Use “Save style file” in the menu to keep your work.'); } drawStatus(); }, 700);
}
async function write(fn, fail) { if (!db) { say('This browser does not allow saving. Use “Save style file” in the menu.'); return false; } try { await fn(); return true; } catch (e) { say(fail); return false; } }
let sayT; function say(t) { const n = $('#note'); n.textContent = t; n.hidden = !t; clearTimeout(sayT); if (t) sayT = setTimeout(() => n.hidden = true, 6000); }

function loadStyle(style, what) { change(x => Object.assign(x, sane(style)), '', true); drawPanel(); refresh(); say(`${what} is now your draft. Undo brings the previous one back.`); }
function saveFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'laguna-style', style: st.style }, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = 'laguna-style.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function openFile(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (d?.kind !== 'laguna-style' || !d.style?.colors) throw 0; loadStyle(d.style, 'The style from the file'); } catch (x) { say('This is not a Laguna style file. Choose a file saved with “Save style file”.'); }
}
