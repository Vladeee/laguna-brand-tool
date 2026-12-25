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
  v3: 'Playful', v3yes: 'and a super nice private beach, you should check it out', v3no: 'Paradise awaits you!!!',
  photo: 'real plates on real tables, in daylight, close enough to see the crumbs',
  typeHead: 'we are open', typeText: 'and we have great specialty coffee and really good vegetarian food and pastries'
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
const st = { style: clone(DEFAULT), sample: clone(SAMPLE), section: 'all', sel: '', tab: 'wada', show: 'mock', space: true, base: 'main', wheel: 'paint', keep: true, locks: {}, photoPal: 'mangochia', shot: 'caponata', cvd: '', zones: false, guides: true, strip: true, zoom: 0, hand: false, variants: [], versions: [], current: null, saved: '', undo: [], redo: [], ready: false };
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
const keep = s => { s.palettes[s.pal] = { colors: clone(s.colors), depth: s.art.depth, paper: s.art.paper, layout: s.layout, case: s.type.headCase, bg: clone(s.bg) }; return s; };
const wear = (s, p) => { s.colors = clone(p.colors); s.art.depth = p.depth; s.art.paper = p.paper; s.layout = p.layout; s.type.headCase = p.case; s.bg = clone(p.bg || {}); };
// Switches the whole brand to one of the options in the header: colours and composition. Edits made to the others are kept.
function usePalette(i) { if (i === st.style.pal) return; change(s => { keep(s); s.pal = i; wear(s, s.palettes[i]); }); drawPanel(); refresh(); }
const resetPalette = () => change(s => wear(s, DEFAULT.palettes[s.pal]));
const backs = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => Engine.LIST.includes(k) && (ROLES[v] || (v === 'photo' && !['menu', 'price'].includes(k)))));
// Stored data is merged over the defaults and checked before use.
function sane(s) {
  const d = clone(DEFAULT); if (!s || typeof s !== 'object') return d;
  for (const k in d.colors) if (Color.valid(s.colors?.[k])) d.colors[k] = s.colors[k].toUpperCase();
  for (const g of ['grid', 'art', 'photo', 'type', 'size', 'text']) for (const k in d[g]) if (typeof s[g]?.[k] === typeof d[g][k]) d[g][k] = g === 'text' ? s[g][k].slice(0, 400) : s[g][k];
  for (const k in s.pairsOff || {}) if (s.pairsOff[k] === true) d.pairsOff[k] = true;
  if (['A', 'B', 'C'].includes(s.story)) d.story = s.story; d.bg = backs(s.bg);
  if (d.palettes[s.pal]) d.pal = s.pal; if (LAYOUTS.some(l => l[0] === s.layout)) d.layout = s.layout;
  d.palettes.forEach((p, i) => { const q = s.palettes?.[i]; if (!q) return; for (const k in p.colors) if (Color.valid(q.colors?.[k])) p.colors[k] = q.colors[k].toUpperCase(); if (q.depth >= 0 && q.depth <= 1) p.depth = q.depth; if (q.paper >= 0 && q.paper <= 100) p.paper = q.paper; if (LAYOUTS.some(l => l[0] === q.layout)) p.layout = q.layout; if (['typed', 'lower', 'upper'].includes(q.case)) p.case = q.case; p.bg = backs(q.bg); });
  return keep(d);
}
function saneSample(s) { const d = clone(SAMPLE); d.feed.forEach((f, i) => { const g = s?.feed?.[i]; if (g && Engine.POSTS.some(p => p[0] === g.t)) f.t = g.t; if (Engine.PHOTOS[g?.img]) f.img = g.img; if (['main', 'second', 'accent', 'light', 'dark'].includes(g?.bg)) f.bg = g.bg; }); for (const k in d) if (typeof d[k] === 'string' && typeof s?.[k] === 'string') d[k] = s[k].slice(0, 3000); for (const k of ['photo', 'storyPhoto', 'eventPhoto', 'noticePhoto']) if (!Engine.PHOTOS[d[k]]) d[k] = SAMPLE[k]; return d; }
const same = (a, b) => JSON.stringify(sane(a)) === JSON.stringify(sane(b));
const liveVersion = () => st.versions.find(v => v.id === st.current);

let lastKey = '', lastAt = 0;
const frozen = () => ({ style: clone(st.style), sample: clone(st.sample) });
// Older drafts: untouched old defaults move to the new ones, anything the owner set stays.
function modern(s, c, look) {
  if (look < 3) { if (s.colors.dark === '#21281E') s.colors.dark = DEFAULT.colors.dark; s.art.depth = DEFAULT.art.depth; for (const k of ['stand', 'photo']) if (s.text[k].toLowerCase().replace(/\W/g, '') === TEXT[k].replace(/\W/g, '')) s.text[k] = TEXT[k]; keep(s); }
  if (look < 5) { for (const [i, c] of [[s.pal, s.colors], ...s.palettes.map((p, i) => [i, p.colors])]) for (const k in c) if (c[k] === '#826E00') c[k] = DEFAULT.palettes[i].colors[k]; } // An olive from the old colour wheel that the owner rejected.
  if (look < 6 && s.story === 'C') s.story = 'A'; // C was a photo fading into colour.
  if (look >= 4) return;
  const g = s.grid, d = DEFAULT.grid; if (g.margin === 3.5) g.margin = d.margin; if (g.logoSize === 37) g.logoSize = d.logoSize;
  for (const k of ['time', 'body', 'small']) if (c[k].replace('\n', k === 'small' ? ', ' : ' ').replace(' to ', '–') === SAMPLE[k]) c[k] = SAMPLE[k];
}
// Every edit goes through here. Edits with the same key in a row count as one undo step.
function change(fn, key = '') {
  const now = Date.now(); if (!key || key !== lastKey || now - lastAt > 900) { st.undo.push(frozen()); if (st.undo.length > 80) st.undo.shift(); }
  lastKey = key; lastAt = now; st.redo = []; fn(st.style, st.sample); refresh(); saveDraft();
}
function step(from, to) { if (!st[from].length) return; st[to].push(frozen()); Object.assign(st, st[from].pop()); lastKey = ''; document.activeElement?.blur?.(); refresh(); saveDraft(); }

let timer;
function saveDraft() {
  if (!db || !st.ready) return; clearTimeout(timer); st.saved = 'Saving…';
  timer = setTimeout(async () => { try { await db.doc('drafts/main').set({ ...frozen(), look: 6 }); st.saved = 'Saved in this browser'; } catch (e) { st.saved = 'Not saved'; say('This browser refused to save. Use “Save style file” in the menu to keep your work.'); } drawStatus(); }, 700);
}
async function write(fn, fail) { if (!db) { say('This browser does not allow saving. Use “Save style file” in the menu.'); return false; } try { await fn(); return true; } catch (e) { say(fail); return false; } }
let sayT; function say(t) { const n = $('#note'); n.textContent = t; n.hidden = !t; clearTimeout(sayT); if (t) sayT = setTimeout(() => n.hidden = true, 6000); }

async function addVariant() {
  if (st.variants.length >= 4) return say('Four variants are saved. Delete one first.');
  const used = st.variants.map(v => v.name), name = ['A', 'B', 'C', 'D'].map(l => 'Variant ' + l).find(n => !used.includes(n)) || 'Variant';
  if (await write(() => db.doc('variants/x' + Date.now().toString(36)).set({ name, at: Date.now(), style: clone(st.style) }), 'The variant was not saved.')) say(`Saved as “${name}”.`);
}
function loadStyle(style, what) { change(x => Object.assign(x, sane(style))); say(`${what} is now your draft. Undo brings the previous one back.`); }
async function approveStyle(style) {
  let n = 0; const ok = await write(async () => { const q = await db.collection('versions').get(); n = Math.max(0, ...q.docs.map(d => d.data().n || 0)) + 1; const id = 'v' + n + '-' + Date.now().toString(36); await db.doc('versions/' + id).set({ n, at: Date.now(), style: clone(style) }); await db.doc('style/current').set({ version: id }); }, 'The style was not approved. Please try again.');
  if (ok) say(`Version ${n} is approved.`);
}
function saveFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'laguna-style', style: st.style }, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = 'laguna-style.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function openFile(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (d?.kind !== 'laguna-style' || !d.style?.colors) throw 0; loadStyle(d.style, 'The style from the file'); } catch (x) { say('This is not a Laguna style file. Choose a file saved with “Save style file”.'); }
}
