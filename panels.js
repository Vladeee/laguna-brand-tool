'use strict';
// The settings on the right. First what belongs to the material chosen on the left, then the settings from Everything, which a material can override.
const useAs = c => h('div.useas', null, Object.keys(ROLES).map(k => h('button', { type: 'button', onclick: () => { change(s => s.colors[k] = c); select('role:' + k); } }, h('i', { style: { background: cur().colors[k] } }), ROLES[k][0])));
function roleList(open) {
  return group('Palette', h('div.roles', null, Object.keys(ROLES).map(k => { const line = h('div' + (k === open ? '.cur' : '')), i = h('i'), hx = h('span'), lk = ibtn('open', '', () => { st.locks[k] = !st.locks[k]; refresh(); });
    follow(() => { i.style.background = cur().colors[k]; hx.textContent = cur().colors[k].slice(1); const on = !!st.locks[k]; lk.replaceChildren(ico(on ? 'lock' : 'open')); lk.setAttribute('aria-pressed', String(on)); lk.title = on ? 'Locked: sets do not change it' : 'Lock: sets will not change it'; lk.setAttribute('aria-label', `${on ? 'Unlock' : 'Lock'} ${ROLES[k][0]}`); line.classList.toggle('own', !!mine() && ownOf(mine(), (g, n) => g === 'colors' && n === k).length > 0); });
    line.append( h('button', { type: 'button', onclick: () => { st.tab = 'edit'; select('role:' + k); } }, i, h('b', null, ROLES[k][0]), hx), lk); return line; })));
}
const pals = {};
function sources() {
  const box = h('div.sws2'); let key = '';
  follow(() => { if (key === st.photoPal || !images[st.photoPal]) return; key = st.photoPal; pals[key] ||= Color.fromPhoto(images[key]); box.replaceChildren(...pals[key].map(c => chip(c, () => select('swatch:' + c)))); });
  return [group('From your Figma file', h('div.sws2', null, FIGMA.map(([n, c]) => chip(c, () => select('swatch:' + c), `${n} ${c}`)))), group('From a photo', pick('Photo', PHOTO_OPTS, () => st.photoPal, v => { st.photoPal = v; refresh(); }), box)];
}
// Schemes around the base colour. Everything here follows the wheel live.
function matching() {
  const list = h('div.sets'); let key = '';
  follow(() => { const c = cur().colors, k = [c[st.base], c.light, st.wheel, st.base, st.keep].join(); if (k === key) return; key = k;
    list.replaceChildren(...schemes().map(r => h('div', null, h('span', { title: r.t }, r.n), h('button', { type: 'button', onclick: () => useSet(r), 'aria-label': 'Use set: ' + r.n }, 'Use'), h('div', null, r.lead && h('i', { style: { background: r.lead } }), r.set.map(v => h('button', { type: 'button', title: v, 'aria-label': 'Pick ' + v, style: { background: v }, onclick: () => select('swatch:' + v) })))))); });
  return [group('Matching colours', pick('Base', ['main', 'second', 'accent'].map(k => [k, ROLES[k][0]]), () => st.base, v => { st.base = v; refresh(); }), wheelView(), pick('Wheel', [['paint', 'Painter'], ['even', 'Even brightness'], ['screen', 'Screen']], () => st.wheel, v => { st.wheel = v; refresh(); }), sw('Keep text readable', () => st.keep, v => { st.keep = v; refresh(); })), group('Sets', list, hint('A set changes the other colours. Lock a colour in the palette to keep it.'))];
}
const colourTabs = () => h('div.g', null, seg([['wada', 'Palettes'], ['edit', 'Edit'], ['match', 'Matching'], ['source', 'Sources']], () => st.tab, v => { st.tab = v; st.sel = ''; drawPanel(); refresh(); }, 'Colour settings'));

const words = (label, key, lines) => { const f = h('textarea', { rows: lines || 2 }); f.addEventListener('input', () => change(s => s.text[key] = f.value.replace(/\s+/g, ' ').slice(0, 400), 't' + key)); follow(() => { if (document.activeElement !== f) f.value = cur().text[key]; }); return h('label.col', null, h('span', null, label), f); };
const photoPick = (k, n) => pick('Photo', PHOTO_OPTS, () => st.sample[k], x => change((_, c) => { if (c[n] === Engine.PHOTOS[c[k]].name) c[n] = Engine.PHOTOS[x].name; c[k] = x; }));
const show = () => group('', seg([['mock', 'Mockup'], ['flat', 'Design']], () => st.show, v => { st.show = v; build(); refresh(); }, 'View'));

const word = () => h('div.col', null, h('span', null, 'Headline'), seg([['Lunch', 'Lunch'], ['Dish', 'Dish'], ['Drink', 'Drink']], () => st.sample.word, x => change((_, c) => c.word = x), 'Headline word'));
// Every material stands on one photo or on one colour.
function backdrop(id, photoKey, nameKey) {
  const get = () => Engine.bgOf(cur(), id), own = () => Engine.VOICES[cur().layout].bg[id], set = v => { change(s => { if (v === own()) delete s.bg[id]; else s.bg[id] = v; }); drawPanel(); refresh(); }, shot = get() === 'photo';
  const roles = h('div.grounds', { role: 'group', 'aria-label': 'Background colour' }, Object.keys(ROLES).map(k => { const b = h('button', { type: 'button', title: ROLES[k][0], 'aria-label': ROLES[k][0], onclick: () => set(k) }); follow(() => { b.style.background = cur().colors[k]; b.setAttribute('aria-pressed', String(get() === k)); }); return b; }));
  return [photoKey && seg([['photo', 'Photo'], ['colour', 'Colour']], () => shot ? 'photo' : 'colour', v => { if ((v === 'photo') !== shot) set(v === 'photo' ? v : own() === 'photo' ? 'main' : own()); }, 'Background'), shot ? [photoPick(photoKey, nameKey), shade()] : roles];
}
const compose = () => [pick('Layout', LAYOUTS, () => cur().layout, x => { change(s => s.layout = x); drawPanel(); refresh(); }, tag('Layout', 'look', 'layout')), num('Paper', 'art', 'paper', 0, 100, '%', 5)];
const shade = () => num('Shade', 'art', 'tint', 0, 100, '%', 5);
const zones = () => sw('Areas Instagram covers', () => st.zones, x => { st.zones = x; refresh(); });
const overlap = () => cur().layout === 'classic' && Engine.bgOf(cur(), 'dish') === 'photo' && sw('Dish overlaps the headline', () => cur().grid.overlap, v => change(s => s.grid.overlap = v));
const resets = (label, ...keys) => !mine() && h('button', { type: 'button', onclick: () => change(s => keys.forEach(k => s[k] = clone(DEFAULT[k]))) }, label);

/* ---- sections that open and close ---- */
// kids is a function, so a closed section costs nothing. What is open is remembered in this browser, apart for Everything and for single materials.
try { st.open = JSON.parse(localStorage.getItem('laguna-open')) || {}; } catch (e) {}
// The settings behind each section, as groups or single keys.
const PARTS = { grid: ['gridPrint', 'gridDigital'], back: ['art.tint', 'grid.overlap'], head: ['type.headSize', 'type.headLh', 'type.headTrack', 'type.headWord', 'type.headCase'], text: ['type.textSize', 'type.textLh', 'type.textTrack'], colour: ['colors', 'art.depth'], logo: ['grid.logoSize'], photo: ['photo', 'art.tint'], compose: ['look', 'art.paper'] };
const inPart = id => (g, k) => (PARTS[id] || []).some(p => p === g || p === g + '.' + k);
// The end of a section. For a material: back to the shared settings. In Everything: which materials do not follow them.
function owners(part) {
  const box = h('div.owners'), test = inPart(part), id = mine(); let was;
  follow(() => { const ids = [...new Set(flatten(st.style.own).filter(v => test(v[1], v[2]) && (!id || v[0] === id)).map(v => v[0]))]; if (was === ids.join()) return; was = ids.join(); box.hidden = !ids.length;
    box.replaceChildren(...(id ? [h('button.wide', { type: 'button', onclick: () => giveBack(id, test) }, 'Use settings from Everything')] : [h('p', null, 'Set separately: ', ids.map((v, i) => { const e = ALL.find(a => a[3] === v); return [i ? ', ' : '', h('button.link', { type: 'button', onclick: () => { st.open['one.' + part] = true; go(e[0]); } }, e[1])]; })), h('button.wide', { type: 'button', onclick: () => giveBack(null, test) }, 'Apply these to all')])); });
  return box;
}
const OPEN = { all: ['colour', 'grid'], one: ['content', 'back', 'grid'] };
const scope = () => st.section === 'all' ? 'all' : 'one', isOpen = id => st.open[scope() + '.' + id] ?? OPEN[scope()].includes(id);
function setOpen(id, on) { st.open[scope() + '.' + id] = on; try { localStorage.setItem('laguna-open', JSON.stringify(st.open)); } catch (e) {} }
function fold(id, title, note, kids) {
  const on = isOpen(id), body = 'fold-' + id;
  const label = h('span'); follow(() => { const own = !!mine() && ownOf(mine(), inPart(id)).length > 0; label.textContent = own ? 'Own' : note; label.classList.toggle('own', own); });
  return h('section.fold' + (on ? '.open' : ''), null, h('h3', null, h('button', { type: 'button', 'aria-expanded': String(on), 'aria-controls': body, onclick: () => { setOpen(id, !on); drawPanel(); refresh(); $(`[aria-controls="${body}"]`)?.focus(); } }, h('i'), h('b', null, title), label)), on && h('div', { id: body }, kids(), PARTS[id] && owners(id)));
}
const grid4 = (k, tall) => { const g = 'grid' + k, u = k === 'Print' ? ' mm' : ' px', [a, b, e] = k === 'Print' ? [40, 20, 30] : [200, 100, 160], cols = (label, key) => h('div.row', null, tag(label, g, key), seg([[2, '2'], [3, '3'], [4, '4']], () => cur()[g][key], v => change(s => s[g][key] = v, g + key), label + ', columns'));
  return [group('Margins', num('Sides', g, 'x', k === 'Print' ? 5 : 20, a, u), tall ? hint('Top and bottom are set by the areas Instagram covers.') : [num('Top', g, 'top', k === 'Print' ? 5 : 20, a, u), num('Bottom', g, 'bottom', k === 'Print' ? 5 : 20, a, u)]), group('Padding', num('Columns', g, 'gutter', 0, b, u), num('Blocks', g, 'gap', k === 'Print' ? 3 : 16, e, u)), group('Width in columns', cols('Headline', 'head'), cols('Text', 'text')), group('', sw('Show columns', () => st.grid, v => { st.grid = v; refresh(); drawTools.grid?.(); }), tall && zones(), resets('Reset grid', g))]; };

function colour(s) {
  const [t, v] = s.split(/:(.*)/);
  if (t === 'swatch') return [colourTabs(), group('Picked colour', h('div.picked', { style: { background: v, color: inkOn(v) } }, v), h('span.lab', null, 'Use as'), useAs(v)), roleList()];
  if (st.tab === 'wada') return [colourTabs(), wadaPanel(), roleList()];
  if (st.tab === 'match') return [colourTabs(), matching(), roleList()];
  if (st.tab === 'source') return [colourTabs(), sources(), roleList()];
  const k = t === 'role' ? v : st.base;
  return [colourTabs(), roleList(k), group(ROLES[k][0], picker(() => cur().colors[k], c => change(x => x.colors[k] = c, 'c' + k))), group('Main colour field', num('Gradient', 'art', 'depth', 0, 1, '', 0.1)), !mine() && group('', h('button', { type: 'button', onclick: resetPalette }, 'Reset this colour option'))];
}
// The shared settings. id: the material that may override them, nothing in Everything.
const brand = id => { const shot = !id || id === 'tile' || Engine.bgOf(cur(), id) === 'photo', signed = !['tile', 'dish'].includes(id) || (id === 'dish' && !shot && cur().layout !== 'classic'); return [
  fold('head', 'Headlines', 'Block Berthold', () => group('', num('Size', 'type', 'headSize', 40, 200, '%'), num('Line height', 'type', 'headLh', 40, 200, '%', 1, 100), num('Letters', 'type', 'headTrack', -20, 20, '%', 0.5), num('Words', 'type', 'headWord', -40, 40, '%', 1), segRow('Case', 'type', 'headCase', [['typed', 'As typed'], ['lower', 'lower'], ['upper', 'UPPER']]))),
  id !== 'story' && fold('text', 'Text', 'Arial', () => group('', num('Size', 'type', 'textSize', 40, 200, '%'), num('Line height', 'type', 'textLh', 60, 250, '%', 1, 100), num('Letters', 'type', 'textTrack', -20, 20, '%', 0.5), resets('Reset headlines and text', 'type'))),
  fold('colour', 'Colour', '', () => colour(st.sel)),
  signed && fold('logo', 'Logo', '', () => group('', num('Size', 'grid', 'logoSize', 18, 60, '%'))),
  shot && fold('photo', 'Photo', '', () => group('', num('Light', 'photo', 'light', -40, 40), num('Contrast', 'photo', 'contrast', -30, 40), num('Warmth', 'photo', 'warmth', -50, 50), num('Colour', 'photo', 'saturation', -60, 60), (!id || id === 'tile') && shade(), resets('Reset photo', 'photo'))),
  fold('compose', 'Composition', '', () => group('', compose()))
]; };
// A single material: its content, what it stands on, then the settings it takes from Everything.
const one = (id, content, back, mock = true) => { const M = Engine.MATERIALS[id];
  return [mock && show(), fold('content', 'Content', '', () => group('', content())), back && fold('back', 'Background', '', () => group('', backdrop(id, ...back), id === 'dish' && overlap())), h('p.scope', null, 'The settings below come from ', h('button.link', { type: 'button', onclick: () => go('all') }, 'Everything'), '. A change here stays on this material.'), fold('grid', 'Grid', '', () => grid4(M.group === 'print' ? 'Print' : 'Digital', M.H / M.W > 1.6)), brand(id)]; };
const dish = () => [word(), field('Name', 'name'), field('Price', 'price')], happening = () => [field('Event', 'title'), field('Date', 'date'), field('Time', 'time'), field('Place', 'place')];

// One entry per view, in the order of the list on the left.
const PANELS = {
  all: () => [fold('grid', 'Grid', '', () => [h('div.g', null, seg([['Print', 'Print, A4'], ['Digital', 'Instagram']], () => st.gridTab, v => { st.gridTab = v; drawPanel(); refresh(); }, 'Grid of')), grid4(st.gridTab)]), brand()],
  poster: () => one('notice', () => [field('Headline', 'head'), field('Text', 'body', 3), field('Small text', 'small', 2)], ['noticePhoto']),
  dishA4: () => one('dishA4', dish, ['photo', 'name']),
  eventA4: () => one('eventA4', happening, ['eventPhoto']),
  menu: () => one('menu', () => [hint('One line per item: name | description | price'), field('Food', 'food', 8), field('Drinks', 'drinks', 4), field('Note', 'menuNote', 2)], [], false),
  price: () => one('price', () => [field('Intro', 'intro'), hint('One line per pass: name | days | price'), field('Passes', 'passes', 7), field('Note', 'passNote')], [], false),
  post: () => one('dish', dish, ['photo', 'name']),
  story: () => one('story', () => [seg([['A', 'Name'], ['B', 'Logo'], ['C', 'On top']], () => cur().story, v => { change(s => s.story = v); drawPanel(); refresh(); }, 'Story layout'), field('Name', 'storyName')], ['storyPhoto', 'storyName']),
  event: () => one('event', happening, ['eventPhoto']),
  profile(s) {
    const i = s.startsWith('tile:') ? +s.slice(5) : -1, f = () => st.sample.feed[i], set = (k, v) => { change((_, c) => c.feed[i][k] = v); drawPanel(); refresh(); };
    return one('tile', () => [i < 0 ? hint('Click a post in the grid to change it.') : [h('h4', null, 'Post ' + (i + 1)), pick('Type', Engine.POSTS, () => f().t, v => set('t', v)), f().t === 'photo' && pick('Photo', PHOTO_OPTS, () => f().img, v => set('img', v)), !['photo', 'dish'].includes(f().t) && pick('Colour', Object.keys(ROLES).map(k => [k, ROLES[k][0]]), () => f().bg, v => set('bg', v))], words('About', 'tagline', 2), h('button', { type: 'button', onclick: () => change((_, c) => c.feed = clone(SAMPLE.feed)) }, 'Reset grid of posts')]);
  },
  message: () => [group('', words('What we stand for', 'stand', 3), words('We believe', 'believe', 3), words('We are for', 'people', 3), words('What sets us apart', 'differ', 3), words('We offer', 'offer', 3))],
  voice: () => [1, 2, 3].map(n => group('Trait ' + n, words('Name', 'v' + n, 1), words('We say', `v${n}yes`), words('We do not say', `v${n}no`, 1)))
};
