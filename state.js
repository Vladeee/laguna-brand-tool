'use strict';
// The brand being edited, its history, and saving.
const $ = s => document.querySelector(s), clone = o => JSON.parse(JSON.stringify(o));
const ROLES = { main: ['Main', 'Signs, posters, big fields'], second: ['Second', 'Coworking, alternatives'], accent: ['Accent', 'Menu headings, small marks'], light: ['Light', 'Paper, text on colour'], dark: ['Dark', 'Text on paper'] };
const LAYOUTS = [['classic', 'Headline above the details'], ['air', 'Headline on top'], ['blocks', 'Headline at the bottom'], ['press', 'Wide logo and rules'], ['label', 'Frame and rows']];
const THEME_NAMES = ['Red', 'Green', 'Sage', 'Open air', 'Quiet', 'Letterpress', 'Label'];
// The five text styles and what each is for.
const TEXTS = { tHead: ['Headline', 'Titles of posters, posts and lists'], tSub: ['Subheading', 'Dish names, prices and menu sections'], tBody: ['Text', 'Dates, places and descriptions'], tList: ['List', 'Lines of the menu and the price list'], tSmall: ['Small', 'Notes at the bottom of a sheet'] };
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
const st = { style: clone(DEFAULT), sample: clone(SAMPLE), section: 'all', side: 'template', sel: '', text: '', role: '', show: 'mock', base: 'main', wheel: 'paint', keep: true, locks: {}, tab: '', adjust: false, photoPal: 'mangochia', grid: false, flash: 0, lit: 0, gridTab: 'Print', open: {}, strip: true, zoom: 0, hand: false, saved: '', undo: [], redo: [], ready: false };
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
/* ---- styles, and what a template changes for itself ---- */
// Template on the canvas, if any, and the template whose own settings are being edited. The Styles tab always edits the shared ones.
const shown = () => ALL.find(v => v[0] === st.section)?.[3], mine = () => st.side === 'template' ? shown() : undefined, cur = () => Engine.worn(st.style, mine());
const flatten = own => Object.entries(own || {}).flatMap(([id, o]) => Object.entries(o).flatMap(([g, v]) => Object.entries(v).map(([k, x]) => [id, g, k, x])));
const nest = list => { const out = {}; for (const [id, g, k, x] of list) ((out[id] ||= {})[g] ||= {})[k] = x; return out; };
// Writes back an edited copy of what the template wears. Only what differs from the styles becomes its own.
function settle(s, id, e) {
  const list = flatten(s.own).filter(v => v[0] !== id), put = (g, a, b) => { for (const k in b) if (a[k] !== b[k]) list.push([id, g, k, b[k]]); };
  for (const g of Engine.GROUPS) put(g, s[g], e[g]); put('look', { layout: s.layout }, { layout: e.layout });
  for (const k in e) if (!Engine.GROUPS.includes(k) && k !== 'own' && k !== 'layout') s[k] = e[k];
  s.own = nest(list);
}
// A theme is a full set of styles, with the backgrounds and the changes of single templates that go with them.
const LOOK = [...Engine.GROUPS, 'layout', 'bg', 'own'], part = s => clone(Object.fromEntries(LOOK.map(k => [k, s[k]]))), keep = s => { s.themes[s.pal] = part(s); return s; }, wear = (s, t) => Object.assign(s, part(t));
function useTheme(i) { if (i === st.style.pal) return; change(s => { keep(s); s.pal = i; wear(s, s.themes[i]); }, '', true); drawPanel(); refresh(); }
const resetTheme = () => { change(s => wear(s, DEFAULT.themes[s.pal]), '', true); drawPanel(); refresh(); };
const backs = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => Engine.LIST.includes(k) && (ROLES[v] || (v === 'photo' && !['menu', 'price'].includes(k)))));
const LIMITS = { size: [10, 250], lh: [0.4, 2.5], track: [-30, 60], word: [-60, 80] };
const inRange = (g, k, v) => g === 'gridPrint' || g === 'gridDigital' ? (k === 'head' || k === 'text' ? Math.min(4, Math.max(2, Math.round(v))) : Math.min(g === 'gridPrint' ? 60 : 300, Math.max(0, v))) : LIMITS[k] && TEXTS[g] ? Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v)) : v;
const fine = (g, k, v) => { const d = DEFAULT[g]; return g === 'colors' ? d[k] && Color.valid(v) : d && k in d && typeof v === typeof d[k] && (typeof v !== 'number' || isFinite(v)) && (k !== 'font' || !!Engine.FONTS[v]) && (k !== 'case' || ['typed', 'lower', 'upper'].includes(v)) && (k !== 'color' || v === 'auto' || !!ROLES[v]); };
const isLayout = v => LAYOUTS.some(l => l[0] === v);
const saneOwn = own => nest(flatten(own && typeof own === 'object' ? own : {}).filter(([id, g, k, v]) => (Engine.LIST.includes(id) || id === 'tile') && (g === 'look' ? k === 'layout' && isLayout(v) : Engine.GROUPS.includes(g) && fine(g, k, v))).map(([id, g, k, v]) => [id, g, k, inRange(g, k, v)]));
// Fills a default theme with what is valid in stored data.
function saneTheme(d, s) {
  for (const g of Engine.GROUPS) for (const k in d[g]) if (fine(g, k, s?.[g]?.[k])) d[g][k] = inRange(g, k, g === 'colors' ? s[g][k].toUpperCase() : s[g][k]);
  if (isLayout(s?.layout)) d.layout = s.layout; d.bg = backs(s?.bg); d.own = saneOwn(s?.own); return d;
}
// Styles saved before the text styles had one set of numbers for headlines and one for the rest, the same in all seven options.
function upgrade(s) {
  s = clone(s); const TYPE = { headSize: 100, headLh: 0.86, headTrack: 0, headWord: -9, textSize: 100, textLh: 1.4, textTrack: 0 };
  if (!s.gridPrint && s.grid?.margin > 0) for (const [g, k] of [['gridPrint', 2.94], ['gridDigital', 11.9]]) { const v = Math.round(s.grid.margin * k); s[g] = { x: v, top: v, bottom: v }; }
  if (s.grid?.gap > 0 && !(s.gridPrint?.gap)) { s.gridPrint = { ...s.gridPrint, gap: Math.round(9 * s.grid.gap) }; s.gridDigital = { ...s.gridDigital, gap: Math.round(48 * s.grid.gap) }; }
  const type = { ...TYPE, ...s.type }, round = v => +v.toFixed(3), TS = ['tHead', 'tSub', 'tBody', 'tList', 'tSmall'];
  const texts = (i, t, kase) => Object.fromEntries(TS.map(g => { const v = clone(DEFAULT.themes[i][g]), big = g === 'tHead' || v.font !== 'arial', p = big ? 'head' : 'text';
    v.size = round(v.size * (g === 'tHead' ? t.headSize : t.textSize) / 100); v.lh = round(v.lh * t[p + 'Lh'] / TYPE[p + 'Lh']); v.track = round(v.track + t[p + 'Track']); if (big) { v.word = round(v.word + t.headWord + 9); if (kase && g !== 'tBody') v.case = kase; } return [g, v]; }));
  const old = { ...s.own }; for (const [k, v] of Object.entries(s.size || {})) { const [, id, t] = k.match(/^(\w+)(Head|Text)$/) || []; if (id && v > 0 && v !== 100) { const key = t === 'Head' ? 'headSize' : 'textSize'; old[id] = { ...old[id], type: { ...old[id]?.type, [key]: type[key] * v / 100 } }; } }
  const themes = DEFAULT.themes.map((d, i) => { const on = i === s.pal, p = on ? { ...s, depth: s.art?.depth, paper: s.art?.paper, case: s.type?.headCase } : s.palettes?.[i] || {}, base = texts(i, type, p.case);
    const own = {}; for (const id in { ...old, ...(on ? null : p.own) }) { const { type: a, ...rest } = old[id] || {}, { type: b, ...more } = (on ? {} : p.own?.[id]) || {}; if (!on) for (const g of ['colors', 'look']) delete rest[g]; if (!on && rest.art) rest.art = 'tint' in rest.art ? { tint: rest.art.tint } : {};
      own[id] = { ...rest, ...more }; const t = { ...a, ...b }; if (!on && a) delete t.headCase; if (b?.headCase) t.headCase = b.headCase; const mine = texts(i, { ...type, ...t }, t.headCase || p.case); for (const g of TS) for (const k in mine[g]) if (mine[g][k] !== base[g][k]) (own[id][g] ||= {})[k] = mine[g][k]; }
    return { ...base, colors: p.colors, art: { tint: s.art?.tint, depth: p.depth, paper: p.paper }, photo: s.photo, grid: s.grid, gridPrint: s.gridPrint, gridDigital: s.gridDigital, layout: p.layout, bg: p.bg, own }; });
  return { text: s.text, story: s.story, pal: s.pal, themes, ...(themes[s.pal] || themes[0]) };
}
// Stored data is merged over the defaults and checked before use.
function sane(s) {
  const d = clone(DEFAULT); if (!s || typeof s !== 'object') return d; if (!s.themes) s = upgrade(s);
  for (const k in d.text) if (typeof s.text?.[k] === 'string') d.text[k] = s.text[k].slice(0, 400);
  if (['A', 'B', 'C'].includes(s.story)) d.story = s.story; if (d.themes[s.pal]) d.pal = s.pal;
  d.themes.forEach((t, i) => saneTheme(t, i === d.pal ? s : s.themes[i])); return wear(d, d.themes[d.pal]);
}
function saneSample(s) { const d = clone(SAMPLE); d.feed.forEach((f, i) => { const g = s?.feed?.[i]; if (g && Engine.POSTS.some(p => p[0] === g.t)) f.t = g.t; if (Engine.PHOTOS[g?.img]) f.img = g.img; if (['main', 'second', 'accent', 'light', 'dark'].includes(g?.bg)) f.bg = g.bg; }); for (const k in d) if (typeof d[k] === 'string' && typeof s?.[k] === 'string') d[k] = s[k].slice(0, 3000); for (const k of ['photo', 'storyPhoto', 'eventPhoto', 'noticePhoto']) if (!Engine.PHOTOS[d[k]]) d[k] = SAMPLE[k]; return d; }

let lastKey = '', lastAt = 0;
const frozen = () => ({ style: clone(st.style), sample: clone(st.sample) });
// Older drafts: untouched old defaults move to the new ones, anything the owner set stays.
function modern(s, c, look) {
  if (look < 3) { if (s.colors.dark === '#21281E') s.colors.dark = DEFAULT.colors.dark; s.art.depth = DEFAULT.art.depth; for (const k of ['stand']) if (s.text[k].toLowerCase().replace(/\W/g, '') === TEXT[k].replace(/\W/g, '')) s.text[k] = TEXT[k]; keep(s); }
  if (look < 5) { for (const [i, c] of [[s.pal, s.colors], ...s.themes.map((p, i) => [i, p.colors])]) for (const k in c) if (c[k] === '#826E00') c[k] = DEFAULT.themes[i].colors[k]; } // An olive from the old colour wheel that the owner rejected.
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
  timer = setTimeout(async () => { try { await db.doc('drafts/main').set({ ...frozen(), look: 8 }); st.saved = 'Saved in this browser'; } catch (e) { st.saved = 'Not saved'; say('This browser refused to save. Use “Save style file” in the menu to keep your work.'); } drawStatus(); }, 700);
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
