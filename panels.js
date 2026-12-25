'use strict';
// The settings on the right. First what belongs to the material chosen on the left, then what the whole brand shares.
const useAs = c => h('div.useas', null, Object.keys(ROLES).map(k => h('button', { type: 'button', onclick: () => { change(s => s.colors[k] = c); select('role:' + k); } }, h('i', { style: { background: st.style.colors[k] } }), ROLES[k][0])));
function roleList(cur) {
  return group('Palette', h('div.roles', null, Object.keys(ROLES).map(k => { const i = h('i'), hx = h('span'), lk = ibtn('open', '', () => { st.locks[k] = !st.locks[k]; refresh(); });
    follow(() => { i.style.background = st.style.colors[k]; hx.textContent = st.style.colors[k].slice(1); const on = !!st.locks[k]; lk.replaceChildren(ico(on ? 'lock' : 'open')); lk.setAttribute('aria-pressed', String(on)); lk.title = on ? 'Locked: sets do not change it' : 'Lock: sets will not change it'; lk.setAttribute('aria-label', `${on ? 'Unlock' : 'Lock'} ${ROLES[k][0]}`); });
    return h('div' + (k === cur ? '.cur' : ''), null, h('button', { type: 'button', onclick: () => { st.tab = 'edit'; select('role:' + k); } }, i, h('b', null, ROLES[k][0]), hx), lk); })));
}
const pals = {};
function sources() {
  const box = h('div.sws2'); let key = '';
  follow(() => { if (key === st.photoPal || !images[st.photoPal]) return; key = st.photoPal; pals[key] ||= Color.fromPhoto(images[key]); box.replaceChildren(...pals[key].map(c => chip(c, () => select('swatch:' + c)))); });
  return [group('From your Figma file', h('div.sws2', null, FIGMA.map(([n, c]) => chip(c, () => select('swatch:' + c), `${n} ${c}`)))), group('From a photo', pick('Photo', PHOTO_OPTS, () => st.photoPal, v => { st.photoPal = v; refresh(); }), box)];
}
const vision = () => group('Check', pick('Seen by', [['', 'Everyone'], ['red', 'Red-blind eyes'], ['green', 'Green-blind eyes'], ['blue', 'Blue-blind eyes']], () => st.cvd, v => { st.cvd = v; refresh(); }));
// Schemes around the base colour. Everything here follows the wheel live.
function matching() {
  const list = h('div.sets'); let key = '';
  follow(() => { const c = st.style.colors, k = [c[st.base], c.light, st.wheel, st.base, st.keep].join(); if (k === key) return; key = k;
    list.replaceChildren(...schemes().map(r => h('div', null, h('span', { title: r.t }, r.n), h('button', { type: 'button', onclick: () => useSet(r), 'aria-label': 'Use set: ' + r.n }, 'Use'), h('div', null, r.lead && h('i', { style: { background: r.lead } }), r.set.map(v => h('button', { type: 'button', title: v, 'aria-label': 'Pick ' + v, style: { background: v }, onclick: () => select('swatch:' + v) })))))); });
  return [group('Matching colours', pick('Base', ['main', 'second', 'accent'].map(k => [k, ROLES[k][0]]), () => st.base, v => { st.base = v; refresh(); }), wheelView(), pick('Wheel', [['paint', 'Painter'], ['even', 'Even brightness'], ['screen', 'Screen']], () => st.wheel, v => { st.wheel = v; refresh(); }), sw('Keep text readable', () => st.keep, v => { st.keep = v; refresh(); })), group('Sets', list, hint('A set changes the other colours. Lock a colour in the palette to keep it.'))];
}
const colourTabs = () => h('div.g', null, seg([['wada', 'Palettes'], ['edit', 'Edit'], ['match', 'Matching'], ['source', 'Sources']], () => st.tab, v => { st.tab = v; st.sel = ''; drawPanel(); refresh(); }, 'Colour settings'));

const words = (label, key, lines) => { const f = h('textarea', { rows: lines || 2 }); f.addEventListener('input', () => change(s => s.text[key] = f.value.replace(/\s+/g, ' ').slice(0, 400), 't' + key)); follow(() => { if (document.activeElement !== f) f.value = st.style.text[key]; }); return h('label.col', null, h('span', null, label), f); };
const photoPick = (k, n) => pick('Photo', PHOTO_OPTS, () => st.sample[k], x => change((_, c) => { if (c[n] === Engine.PHOTOS[c[k]].name) c[n] = Engine.PHOTOS[x].name; c[k] = x; }));
const show = () => group('', seg([['mock', 'Mockup'], ['flat', 'Design']], () => st.show, v => { st.show = v; build(); refresh(); }, 'View'));

const word = () => h('div.col', null, h('span', null, 'Headline'), seg([['Lunch', 'Lunch'], ['Dish', 'Dish'], ['Drink', 'Drink']], () => st.sample.word, x => change((_, c) => c.word = x), 'Headline word'));
// Every material stands on one photo or on one colour.
function backdrop(id, photoKey, nameKey) {
  const get = () => Engine.bgOf(st.style, id), own = () => Engine.VOICES[st.style.layout].bg[id], set = v => { change(s => { if (v === own()) delete s.bg[id]; else s.bg[id] = v; }); drawPanel(); refresh(); }, shot = get() === 'photo';
  const roles = h('div.grounds', { role: 'group', 'aria-label': 'Background colour' }, Object.keys(ROLES).map(k => { const b = h('button', { type: 'button', title: ROLES[k][0], 'aria-label': ROLES[k][0], onclick: () => set(k) }); follow(() => { b.style.background = st.style.colors[k]; b.setAttribute('aria-pressed', String(get() === k)); }); return b; }));
  return [photoKey && seg([['photo', 'Photo'], ['colour', 'Colour']], () => shot ? 'photo' : 'colour', v => { if ((v === 'photo') !== shot) set(v === 'photo' ? v : own() === 'photo' ? 'main' : own()); }, 'Background'), shot ? [photoPick(photoKey, nameKey), shade()] : roles];
}
const compose = () => [pick('Layout', LAYOUTS, () => st.style.layout, x => { change(s => s.layout = x); drawPanel(); refresh(); }), num('Paper', 'art', 'paper', 0, 100, '%', 5)];
const shade = () => num('Shade', 'art', 'tint', 0, 100, '%', 5);
const zones = () => sw('Areas Instagram covers', () => st.zones, x => { st.zones = x; refresh(); });
const overlap = () => st.style.layout === 'classic' && Engine.bgOf(st.style, 'dish') === 'photo' && sw('Dish overlaps the headline', () => st.style.grid.overlap, v => change(s => s.grid.overlap = v));
const resets = (label, ...keys) => h('button', { type: 'button', onclick: () => change(s => keys.forEach(k => s[k] = clone(DEFAULT[k]))) }, label);

/* ---- sections that open and close ---- */
// kids is a function, so a closed section costs nothing. What is open is remembered in this browser, apart for Everything and for single materials.
try { st.open = JSON.parse(localStorage.getItem('laguna-open')) || {}; } catch (e) {}
const OPEN = { all: ['colour', 'grid'], one: ['content', 'back', 'grid'] };
const scope = () => st.section === 'all' ? 'all' : 'one', isOpen = id => st.open[scope() + '.' + id] ?? OPEN[scope()].includes(id);
function setOpen(id, on) { st.open[scope() + '.' + id] = on; try { localStorage.setItem('laguna-open', JSON.stringify(st.open)); } catch (e) {} }
function fold(id, title, note, kids) {
  const on = isOpen(id), body = 'fold-' + id;
  return h('section.fold' + (on ? '.open' : ''), null, h('h3', null, h('button', { type: 'button', 'aria-expanded': String(on), 'aria-controls': body, onclick: () => { setOpen(id, !on); drawPanel(); refresh(); $(`[aria-controls="${body}"]`)?.focus(); } }, h('i'), h('b', null, title), h('span', null, note))), on && h('div', { id: body }, kids()));
}
const grid4 = (k, tall) => { const g = 'grid' + k, u = k === 'Print' ? ' mm' : ' px', [a, b, e] = k === 'Print' ? [40, 20, 30] : [200, 100, 160], cols = (label, key) => h('div.row', null, h('span', null, label), seg([[2, '2'], [3, '3'], [4, '4']], () => st.style[g][key], v => change(s => s[g][key] = v, g + key), label + ', columns'));
  return [group('Margins', num('Sides', g, 'x', k === 'Print' ? 5 : 20, a, u), tall ? hint('Top and bottom are set by the areas Instagram covers.') : [num('Top', g, 'top', k === 'Print' ? 5 : 20, a, u), num('Bottom', g, 'bottom', k === 'Print' ? 5 : 20, a, u)]), group('Padding', num('Columns', g, 'gutter', 0, b, u), num('Blocks', g, 'gap', k === 'Print' ? 3 : 16, e, u)), group('Width in columns', cols('Headline', 'head'), cols('Text', 'text')), group('', sw('Show columns', () => st.grid, v => { st.grid = v; refresh(); drawTools.grid?.(); }), tall && zones(), h('button', { type: 'button', onclick: () => change(s => s[g] = clone(DEFAULT[g]), g) }, 'Reset grid'))]; };

function colour(s) {
  const [t, v] = s.split(/:(.*)/);
  if (t === 'swatch') return [colourTabs(), group('Picked colour', h('div.picked', { style: { background: v, color: inkOn(v) } }, v), h('span.lab', null, 'Use as'), useAs(v)), roleList()];
  if (st.tab === 'wada') return [colourTabs(), wadaPanel(), roleList()];
  if (st.tab === 'match') return [colourTabs(), matching(), roleList()];
  if (st.tab === 'source') return [colourTabs(), sources(), roleList()];
  const k = t === 'role' ? v : st.base;
  return [colourTabs(), roleList(k), group(ROLES[k][0], picker(() => st.style.colors[k], c => change(x => x.colors[k] = c, 'c' + k))), group('Main colour field', num('Gradient', 'art', 'depth', 0, 1, '', 0.1)), group('', h('button', { type: 'button', onclick: resetPalette }, 'Reset this colour option'))];
}
function contrast() {
  const list = h('div.roles'); let key = '';
  follow(() => { const all = Engine.pairs(st.style).filter(p => p.level !== 'no'), k = JSON.stringify(all); if (k === key) return; key = k; const c = st.style.colors;
    list.replaceChildren(...all.map(p => h('label.sw.pr', { title: p.level === 'large' ? 'Headlines and logo only' : 'Good for any text' }, h('b', { style: { background: c[p.bg], color: c[p.ink] } }, 'Aa'), h('span', null, `${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}`), h('em', null, p.ratio.toFixed(1)), h('input', { type: 'checkbox', role: 'switch', checked: !st.style.pairsOff[p.key], onchange: e => { const on = e.target.checked; change(x => { if (on) delete x.pairsOff[p.key]; else x.pairsOff[p.key] = true; }); } })))); });
  return [group('Allowed pairs', list), vision()];
}
// The settings every material shares. id: the material whose own sizes are shown with them.
const brand = (id, [head, text] = []) => [
  fold('head', 'Headlines', 'Block Berthold', () => [group('', head && num('This one', 'size', id + 'Head', 50, 140, '%'), num(head ? 'All' : 'Size', 'type', 'headSize', 60, 130, '%'), num('Line height', 'type', 'headLh', 0.75, 1.2, '', 0.01), num('Letters', 'type', 'headTrack', -5, 8, '', 0.5), num('Words', 'type', 'headWord', -20, 10, '', 1), segRow('Case', 'type', 'headCase', [['typed', 'As typed'], ['lower', 'lower'], ['upper', 'UPPER']]))]),
  id !== 'story' && fold('text', 'Text', 'Arial', () => [group('', text && num('This one', 'size', id + 'Text', 60, 160, '%'), num(text ? 'All' : 'Size', 'type', 'textSize', 70, 140, '%'), num('Line height', 'type', 'textLh', 1.1, 1.8, '', 0.02), num('Letters', 'type', 'textTrack', -3, 6, '', 0.5), resets('Reset headlines and text', 'type'))]),
  fold('colour', 'Colour', '', () => colour(st.sel)), fold('contrast', 'Contrast', '', contrast),
  fold('logo', 'Logo', '', () => group('', num('Size', 'grid', 'logoSize', 18, 60, '%'))),
  fold('photo', 'Photo', '', () => group('', id && id !== 'tile' && Engine.bgOf(st.style, id) !== 'photo' && hint('This one stands on a colour. You will see the change on the materials with a photo.'), num('Light', 'photo', 'light', -40, 40), num('Contrast', 'photo', 'contrast', -30, 40), num('Warmth', 'photo', 'warmth', -50, 50), num('Colour', 'photo', 'saturation', -60, 60), resets('Reset photo', 'photo'))),
  fold('compose', 'Composition', '', () => group('', compose()))
];
const shared = t => h('p.scope', null, t);
// A single material: its content, what it stands on, its grid, then the brand.
const one = (id, content, back, sizes, mock = true) => { const M = Engine.MATERIALS[id], k = M.group === 'print' ? 'Print' : 'Digital';
  return [mock && show(), fold('content', 'Content', '', () => group('', content())), back && fold('back', 'Background', '', () => group('', backdrop(id, ...back), id === 'dish' && overlap())), fold('grid', 'Grid', k === 'Print' ? 'All A4 prints' : 'All Instagram', () => grid4(k, M.H / M.W > 1.6)), shared('Shared by all materials'), brand(id, sizes)]; };
const dish = () => [word(), field('Name', 'name'), field('Price', 'price')], happening = () => [field('Event', 'title'), field('Date', 'date'), field('Time', 'time'), field('Place', 'place')];

// One entry per view, in the order of the list on the left.
const PANELS = {
  all: () => [fold('grid', 'Grid', '', () => [h('div.g', null, seg([['Print', 'Print, A4'], ['Digital', 'Instagram']], () => st.gridTab, v => { st.gridTab = v; drawPanel(); refresh(); }, 'Grid of')), grid4(st.gridTab)]), brand()],
  poster: () => one('notice', () => [field('Headline', 'head'), field('Text', 'body', 3), field('Small text', 'small', 2)], ['noticePhoto'], [1, 1]),
  dishA4: () => one('dishA4', dish, ['photo', 'name'], [1, 1]),
  eventA4: () => one('eventA4', happening, ['eventPhoto'], [1, 1]),
  menu: () => one('menu', () => [hint('One line per item: name | description | price'), field('Food', 'food', 8), field('Drinks', 'drinks', 4), field('Note', 'menuNote', 2)], [], [1, 1], false),
  price: () => one('price', () => [field('Intro', 'intro'), hint('One line per pass: name | days | price'), field('Passes', 'passes', 7), field('Note', 'passNote')], [], [1, 1], false),
  post: () => one('dish', dish, ['photo', 'name'], [1, 1]),
  story: () => one('story', () => [seg([['A', 'Name'], ['B', 'Logo'], ['C', 'On top']], () => st.style.story, v => change(s => s.story = v), 'Story layout'), field('Name', 'storyName')], ['storyPhoto', 'storyName'], [1, 0]),
  event: () => one('event', happening, ['eventPhoto'], [1, 1]),
  profile(s) {
    const i = s.startsWith('tile:') ? +s.slice(5) : -1, f = () => st.sample.feed[i], set = (k, v) => { change((_, c) => c.feed[i][k] = v); drawPanel(); refresh(); };
    return one('tile', () => [i < 0 ? hint('Click a post in the grid to change it.') : [h('h4', null, 'Post ' + (i + 1)), pick('Type', Engine.POSTS, () => f().t, v => set('t', v)), f().t === 'photo' && pick('Photo', PHOTO_OPTS, () => f().img, v => set('img', v)), !['photo', 'dish'].includes(f().t) && pick('Colour', Object.keys(ROLES).map(k => [k, ROLES[k][0]]), () => f().bg, v => set('bg', v))], words('About', 'tagline', 2), h('button', { type: 'button', onclick: () => change((_, c) => c.feed = clone(SAMPLE.feed)) }, 'Reset grid of posts')]);
  },
  message: () => [group('', words('What we stand for', 'stand', 3), words('We believe', 'believe', 3), words('We are for', 'people', 3), words('What sets us apart', 'differ', 3), words('We offer', 'offer', 3))],
  voice: () => [1, 2, 3].map(n => group('Trait ' + n, words('Name', 'v' + n, 1), words('We say', `v${n}yes`), words('We do not say', `v${n}no`, 1)))
};
