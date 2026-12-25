'use strict';
// The settings on the right. A template has its content, its background and what it changes in the styles. Styles hold what all templates share.
// Both tabs are built from the same sections, so a setting looks the same wherever it is edited.

/* ---- sections that open and close ---- */
// kids is a function, so a closed section costs nothing. What is open is remembered in this browser, apart for each tab.
try { st.open = JSON.parse(localStorage.getItem('laguna-sections')) || {}; } catch (e) {}
const OPEN = { template: ['content', 'back', 'text'], styles: ['text', 'colour'] };
const isOpen = id => st.open[(mine() ? 'template.' : 'styles.') + id] ?? OPEN[mine() ? 'template' : 'styles'].includes(id);
function setOpen(id, on) { st.open[(mine() ? 'template.' : 'styles.') + id] = on; try { localStorage.setItem('laguna-sections', JSON.stringify(st.open)); } catch (e) {} }
// The settings behind each section, as groups or single keys.
const PARTS = { text: Object.keys(TEXTS), colour: ['colors'], layout: ['look', 'gridPrint', 'gridDigital', 'grid.logoSize'], back: ['photo', 'art', 'grid.overlap'] };
const inPart = part => (g, k) => (PARTS[part] || [part]).some(p => p === g || p === g + '.' + k);
const edited = part => { const e = h('span'); follow(() => { const on = !!mine() && ownOf(mine(), inPart(part)).length > 0; e.textContent = on ? 'Changed' : ''; e.className = on ? 'own' : ''; }); return e; };
function fold(id, title, kids) {
  const on = isOpen(id), body = 'fold-' + id;
  return h('section.fold' + (on ? '.open' : ''), null, h('h3', null, h('button', { type: 'button', 'aria-expanded': String(on), 'aria-controls': body, onclick: () => { setOpen(id, !on); redraw(); $(`[aria-controls="${body}"]`)?.focus(); } }, h('i'), h('b', null, title), PARTS[id] && edited(id))), on && h('div', { id: body }, kids()));
}
// The end of a section. On a template: follow the style again, or give its values to all. In Styles: which templates do not follow.
function owners(part) {
  const box = h('div.owners'), test = inPart(part), id = mine(); let was;
  follow(() => { const ids = [...new Set(flatten(st.style.own).filter(v => test(v[1], v[2]) && (!id || v[0] === id)).map(v => v[0]))]; if (was === ids.join()) return; was = ids.join(); box.hidden = !ids.length;
    const b = (t, title, fn) => h('button', { type: 'button', title, onclick: fn }, t);
    box.replaceChildren(...(id ? [h('div.two', null, b('Back to style', 'Follow the shared style again', () => giveBack(id, test)), b('Use for all', 'Put these values into the shared style', () => share(id, test)))]
      : [h('p', null, 'Different in ', ids.map((v, i) => { const e = ALL.find(a => a[3] === v); return [i ? ', ' : '', h('button.link', { type: 'button', onclick: () => { st.side = 'template'; go(e[0]); } }, e[1])]; }), '. ', h('button.link', { type: 'button', onclick: () => giveBack(null, test) }, 'Make them follow'))])); });
  return box;
}

/* ---- text ---- */
const FONT_NAMES = [['bold', 'Block Berthold'], ['heavy', 'Block Berthold Heavy'], ['arial', 'Arial']];
// The styles each template is set in.
const USES = { notice: ['tHead', 'tBody', 'tSmall'], dishA4: ['tHead', 'tSub'], eventA4: ['tHead', 'tBody'], menu: ['tHead', 'tSub', 'tList', 'tSmall'], price: ['tHead', 'tBody', 'tList', 'tSmall'], dish: ['tHead', 'tSub'], story: ['tHead'], event: ['tHead', 'tBody'], tile: ['tHead', 'tSub', 'tBody'] };
function paintPick(get, set, label) {
  const mark = (b, v) => { follow(() => { if (v !== 'auto') b.style.background = cur().colors[v]; b.setAttribute('aria-pressed', String(get() === v)); }); return b; };
  return h('div.paint', { role: 'group', 'aria-label': label }, mark(h('button', { type: 'button', title: 'The colour that reads best on each background', onclick: () => set('auto') }, 'Auto'), 'auto'), h('div.grounds', null, Object.keys(ROLES).map(k => mark(h('button', { type: 'button', title: ROLES[k][0], 'aria-label': ROLES[k][0], onclick: () => set(k) }), k))));
}
// Says why a chosen colour is not on the template: it would vanish in the background, so the automatic one stands in.
function unread(key) {
  const p = hint('This colour is too close to the background here, so Auto is used.'), id = mine();
  follow(() => { const s = cur(), c = s.colors[s[key].color], bg = id && id !== 'tile' && s.colors[Engine.bgOf(s, id)]; p.hidden = !(c && bg && Color.contrast(c, bg) < Engine.VISIBLE); }); return p;
}
function textStyle(key) {
  const [name, use] = TEXTS[key], on = st.text === key, aa = h('em', null, 'Aa'), info = h('span'), put = (k, v) => change(s => s[key][k] = v, key + k);
  follow(() => { const v = cur()[key]; aa.style.fontFamily = Engine.FONTS[v.font]; aa.textContent = v.case === 'upper' ? 'AA' : v.case === 'lower' ? 'aa' : 'Aa'; const own = !!mine() && ownOf(mine(), g => g === key).length > 0; info.textContent = own ? 'Changed' : mine() ? '' : FONT_NAMES.find(f => f[0] === v.font)[1].replace('Block ', ''); info.className = own ? 'own' : ''; });
  return h('div.tx' + (on ? '.open' : ''), null, h('button', { type: 'button', 'aria-expanded': String(on), 'data-text': key, title: use, onclick: () => { st.text = on ? '' : key; redraw(); $(`[data-text=${key}]`)?.focus(); } }, aa, h('b', null, name), info, mine() && h('span', { 'data-size': key })),
    on && [h('div.g', null, h('p.hint', null, use), (() => { const s = h('select', { 'aria-label': 'Font', onchange: e => put('font', e.target.value) }, FONT_NAMES.map(([v, t]) => h('option', { value: v }, t))); follow(() => s.value = cur()[key].font); return s; })(),
      h('div.two', null, mine() && mine() !== 'tile' ? realSize(key) : size('Size', key, 'size', 20, 250, '%'), size('Line height', key, 'lh', 40, 250, '%', 1, 100), size('Letters', key, 'track', -20, 40, '%', 0.5), size('Words', key, 'word', -40, 60, '%')),
      seg([['typed', 'Aa', 'As typed'], ['lower', 'aa', 'Lower case'], ['upper', 'AA', 'Capitals']], () => cur()[key].case, v => put('case', v), 'Case'), paintPick(() => cur()[key].color, v => put('color', v), 'Colour of ' + name), unread(key)), owners(key)]);
}
const textSection = keys => fold('text', 'Text', () => keys.map(textStyle));
// A click on a text of the template opens its style in the tab that is in front.
function openText(key) { st.text = key; st.lit = Date.now() + 900; setTimeout(refresh, 950); if (!isOpen('text')) setOpen('text', true); redraw(); $(`[data-text=${key}]`)?.scrollIntoView({ block: 'nearest' }); }

/* ---- colour ---- */
const pals = {};
// Ready colours for the role being edited: from the client's Figma file and from the photos.
function sources(set) {
  const box = h('div.sws2'); let key = '';
  follow(() => { if (key === st.photoPal || !images[st.photoPal]) return; key = st.photoPal; pals[key] ||= Color.fromPhoto(images[key]); box.replaceChildren(...pals[key].map(c => chip(c, () => set(c)))); });
  return h('div.more', null, h('div.sws2', null, FIGMA.map(([n, c]) => chip(c, () => set(c), `${n} ${c}`))), pick('From photo', PHOTO_OPTS, () => st.photoPal, v => { st.photoPal = v; refresh(); }), box);
}
function roleList() {
  return h('div.roles', null, Object.keys(ROLES).map(k => { const on = st.role === k, set = c => change(s => s.colors[k] = c, 'c' + k), line = h('div' + (on ? '.cur' : '')), i = h('i'), hx = h('span'), lk = ibtn('open', '', () => { st.locks[k] = !st.locks[k]; refresh(); });
    follow(() => { i.style.background = cur().colors[k]; hx.textContent = cur().colors[k].slice(1); const held = !!st.locks[k]; lk.replaceChildren(ico(held ? 'lock' : 'open')); lk.setAttribute('aria-pressed', String(held)); lk.title = held ? 'Locked: palettes do not change it' : 'Lock: palettes will not change it'; lk.setAttribute('aria-label', `${held ? 'Unlock' : 'Lock'} ${ROLES[k][0]}`); line.classList.toggle('own', !!mine() && ownOf(mine(), (g, n) => g === 'colors' && n === k).length > 0); });
    line.append(h('button', { type: 'button', title: ROLES[k][1], 'aria-expanded': String(on), onclick: () => { st.role = on ? '' : k; if (!on && ['main', 'second', 'accent'].includes(k)) st.base = k; redraw(); } }, i, h('b', null, ROLES[k][0]), hx), lk); return [line, on && picker(() => cur().colors[k], set), on && sources(set)]; }));
}
// Schemes around the base colour. Everything here follows the wheel live.
function matching() {
  const list = h('div.sets'); let key = '';
  follow(() => { const c = cur().colors, k = [c[st.base], c.light, st.wheel, st.base, st.keep].join(); if (k === key) return; key = k;
    list.replaceChildren(...schemes().map(r => h('div', null, h('span', { title: r.t }, r.n), h('button', { type: 'button', onclick: () => useSet(r), 'aria-label': 'Use set: ' + r.n }, 'Use'), h('div', null, r.lead && h('i', { style: { background: r.lead } }), r.set.map(v => h('i', { title: v, style: { background: v } })))))); });
  return group('', pick('Around', ['main', 'second', 'accent'].map(k => [k, ROLES[k][0]]), () => st.base, v => { st.base = v; refresh(); }), wheelView(), pick('Wheel', [['paint', 'Painter'], ['even', 'Even brightness'], ['screen', 'Screen']], () => st.wheel, v => { st.wheel = v; refresh(); }), sw('Keep text readable', () => st.keep, v => { st.keep = v; refresh(); }), list);
}
const colourSection = () => fold('colour', 'Colours', () => [h('div.g', null, roleList(), h('span.hint', null, 'Change the whole palette'), seg([['wada', 'Ready-made'], ['match', 'Matching']], () => st.tab, v => { st.tab = st.tab === v ? '' : v; redraw(); }, 'Change the whole palette')), st.tab === 'wada' ? wadaPanel() : st.tab === 'match' && matching(), owners('colour')]);

/* ---- layout ---- */
// Small drawings of the five arrangements: thick bars are the headline, thin lines the details, the short bar is the logo.
const ARR = {
  classic: '<path d="M4 6h8" stroke-width="2.500"/><path d="M4 21h19M4 26h14" stroke-width="3.500"/><path d="M4 32h13M4 35h9"/>', air: '<path d="M4 6h20M4 11h15" stroke-width="3.500"/><path d="M4 26h13M4 29h9"/><path d="M4 35h8" stroke-width="2.500"/>',
  blocks: '<path d="M4 6h8" stroke-width="2.500"/><path d="M4 22h13M4 25h9"/><path d="M4 30h19M4 35h13" stroke-width="3.500"/>', press: '<path d="M4 6h22" stroke-width="4"/><path d="M4 11h22"/><path d="M4 16h19M4 21h13" stroke-width="3.500"/><path d="M4 32h13M4 35h9"/>',
  label: '<path d="M3.500 3.500h23v33h-23z"/><path d="M7 8h7" stroke-width="2.500"/><path d="M7 11.500h16"/><path d="M7 16h14M7 20h9" stroke-width="3"/><path d="M7 27h16M7 30h16M7 33h16" stroke-width=".7"/>'
};
function arrangement() {
  return h('div.arr', { role: 'group', 'aria-label': 'Arrangement' }, LAYOUTS.map(([v, t]) => { const b = h('button', { type: 'button', title: t, 'aria-label': t, onclick: () => { change(s => s.layout = v); redraw(); } }, svg(`<svg viewBox="0 0 30 40" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M.5.500h29v39H.5z" opacity=".5"/>${ARR[v]}</svg>`)); follow(() => b.setAttribute('aria-pressed', String(cur().layout === v))); return b; }));
}
function grid(k, tall) {
  const g = 'grid' + k, print = k === 'Print', u = print ? ' mm' : ' px', a = print ? [5, 40] : [20, 200], cols = (label, key) => h('div.row', null, tag(label, g, key), seg([[2, '2'], [3, '3'], [4, '4']], () => cur()[g][key], v => change(s => s[g][key] = v, g + key), label + ', columns'));
  return [group('Margins', h('div.two', null, size('Sides', g, 'x', ...a, u), !tall && [size('Top', g, 'top', ...a, u), size('Bottom', g, 'bottom', ...a, u)]), tall && hint('Top and bottom follow the areas Instagram covers.')), group('Padding', h('div.two', null, size('Columns', g, 'gutter', 0, print ? 20 : 100, u), size('Blocks', g, 'gap', print ? 3 : 16, print ? 30 : 160, u))), group('Width in columns', cols('Headline', 'head'), cols('Text', 'text'))];
}
function layoutSection(id) {
  const M = Engine.MATERIALS[id], logo = !id || !['tile', 'dish'].includes(id) || (id === 'dish' && Engine.bgOf(cur(), id) !== 'photo' && cur().layout !== 'classic');
  return fold('layout', 'Layout', () => [id !== 'story' ? group('Arrangement', arrangement()) : group('Arrangement', seg([['A', 'Name'], ['B', 'With logo'], ['C', 'On top']], () => cur().story, v => { change(s => s.story = v); redraw(); }, 'Arrangement')),
    !id && h('div.g', null, seg([['Print', 'Print, A4'], ['Digital', 'Instagram']], () => st.gridTab, v => { st.gridTab = v; redraw(); }, 'Grid of')), grid(id ? (M.group === 'print' ? 'Print' : 'Digital') : st.gridTab, id && M.H / M.W > 1.6), logo && group('', num('Logo', 'grid', 'logoSize', 18, 60, '%')), owners('layout')]);
}

/* ---- backgrounds ---- */
const shade = () => num('Shade', 'art', 'tint', 0, 100, '%', 5), photoLook = () => [num('Light', 'photo', 'light', -40, 40), num('Contrast', 'photo', 'contrast', -30, 40), num('Warmth', 'photo', 'warmth', -50, 50), num('Colour', 'photo', 'saturation', -60, 60)];
const colourLook = plain => [!plain && num('Gradient', 'art', 'depth', 0, 100, '%', 5, 100), num('Paper', 'art', 'paper', 0, 100, '%', 5)];
const photoPick = (k, n) => pick('Photo', PHOTO_OPTS, () => st.sample[k], x => change((_, c) => { if (c[n] === Engine.PHOTOS[c[k]].name) c[n] = Engine.PHOTOS[x].name; c[k] = x; }));
// Every template stands on one photo or on one colour.
function backdrop(id, photoKey, nameKey) {
  const get = () => Engine.bgOf(cur(), id), own = () => Engine.VOICES[cur().layout].bg[id], set = v => { change(s => { if (v === own()) delete s.bg[id]; else s.bg[id] = v; }); redraw(); }, shot = get() === 'photo';
  const roles = h('div.grounds', { role: 'group', 'aria-label': 'Background colour' }, Object.keys(ROLES).map(k => { const b = h('button', { type: 'button', title: ROLES[k][0], 'aria-label': ROLES[k][0], onclick: () => set(k) }); follow(() => { b.style.background = cur().colors[k]; b.setAttribute('aria-pressed', String(get() === k)); }); return b; }));
  return group('', photoKey && seg([['photo', 'Photo'], ['colour', 'Colour']], () => shot ? 'photo' : 'colour', v => { if ((v === 'photo') !== shot) set(v === 'photo' ? v : own() === 'photo' ? 'main' : own()); }, 'Background'), shot ? [photoPick(photoKey, nameKey), shade(), h('button.link.more', { type: 'button', 'aria-expanded': String(st.adjust), onclick: () => { st.adjust = !st.adjust; redraw(); } }, st.adjust ? 'Hide photo settings' : 'Adjust photo'), st.adjust && photoLook()] : [roles, colourLook(['light', 'dark'].includes(get()))],
    shot && id === 'dish' && cur().layout === 'classic' && sw('Dish overlaps the headline', () => cur().grid.overlap, v => change(s => s.grid.overlap = v)));
}

/* ---- the two tabs ---- */
const stylesPanel = () => [textSection(Object.keys(TEXTS)), colourSection(), layoutSection(), fold('back', 'Photos and backgrounds', () => [group('Photos', shade(), photoLook()), group('Colour backgrounds', colourLook()), owners('back')])];
const template = (id, content, back) => [fold('content', 'Content', () => group('', content())), back && fold('back', 'Background', () => [backdrop(id, ...back), owners('back')]), textSection(USES[id]), layoutSection(id), colourSection()];

const words = (label, key, lines) => { const f = h('textarea', { rows: lines || 2 }); f.addEventListener('input', () => change(s => s.text[key] = f.value.replace(/\s+/g, ' ').slice(0, 400), 't' + key)); follow(() => { if (document.activeElement !== f) f.value = st.style.text[key]; }); return h('label.col', null, h('span', null, label), f); };
const word = () => h('div.col', null, h('span', null, 'Headline'), seg([['Lunch', 'Lunch'], ['Dish', 'Dish'], ['Drink', 'Drink']], () => st.sample.word, x => change((_, c) => c.word = x), 'Headline word'));
const dish = () => [word(), field('Name', 'name'), field('Price', 'price')], happening = () => [field('Event', 'title'), field('Date', 'date'), field('Time', 'time'), field('Place', 'place')];
const PANELS = {
  poster: () => template('notice', () => [field('Headline', 'head'), field('Text', 'body', 3), field('Small text', 'small', 2)], ['noticePhoto']),
  dishA4: () => template('dishA4', dish, ['photo', 'name']),
  eventA4: () => template('eventA4', happening, ['eventPhoto']),
  menu: () => template('menu', () => [hint('One line per item: name | description | price'), field('Food', 'food', 8), field('Drinks', 'drinks', 4), field('Note', 'menuNote', 2)], []),
  price: () => template('price', () => [field('Intro', 'intro'), hint('One line per pass: name | days | price'), field('Passes', 'passes', 7), field('Note', 'passNote')], []),
  post: () => template('dish', dish, ['photo', 'name']),
  story: () => template('story', () => field('Name', 'storyName'), ['storyPhoto', 'storyName']),
  event: () => template('event', happening, ['eventPhoto']),
  profile(s) {
    const i = s.startsWith('tile:') ? +s.slice(5) : -1, f = () => st.sample.feed[i], set = (k, v) => { change((_, c) => c.feed[i][k] = v); redraw(); };
    return template('tile', () => [i < 0 ? hint('Click a post in the grid to change it.') : [h('h4', null, 'Post ' + (i + 1)), pick('Type', Engine.POSTS, () => f().t, v => set('t', v)), f().t === 'photo' && pick('Photo', PHOTO_OPTS, () => f().img, v => set('img', v)), !['photo', 'dish'].includes(f().t) && pick('Colour', Object.keys(ROLES).map(k => [k, ROLES[k][0]]), () => f().bg, v => set('bg', v))], words('About', 'tagline', 2), h('button', { type: 'button', onclick: () => change((_, c) => c.feed = clone(SAMPLE.feed)) }, 'Reset grid of posts')]);
  },
  message: () => group('', words('What we stand for', 'stand', 3), words('We believe', 'believe', 3), words('We are for', 'people', 3), words('What sets us apart', 'differ', 3), words('We offer', 'offer', 3)),
  voice: () => [1, 2, 3].map(n => group('Trait ' + n, words('Name', 'v' + n, 1), words('We say', `v${n}yes`), words('We do not say', `v${n}no`, 1)))
};
