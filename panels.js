'use strict';
// The settings on the right. What is shown depends on the section and on the selected part.
const useAs = c => h('div.useas', null, Object.keys(ROLES).map(k => h('button', { type: 'button', onclick: () => { change(s => s.colors[k] = c); select('role:' + k); } }, h('i', { style: { background: st.style.colors[k] } }), ROLES[k][0])));
function roleList(cur) {
  return group('Palette', h('div.roles', null, Object.keys(ROLES).map(k => { const i = h('i'), hx = h('span'), lk = ibtn('open', '', () => { st.locks[k] = !st.locks[k]; refresh(); });
    follow(() => { i.style.background = st.style.colors[k]; hx.textContent = st.style.colors[k].slice(1); const on = !!st.locks[k]; lk.replaceChildren(ico(on ? 'lock' : 'open')); lk.setAttribute('aria-pressed', String(on)); lk.title = on ? 'Locked: sets do not change it' : 'Lock: sets will not change it'; lk.setAttribute('aria-label', `${on ? 'Unlock' : 'Lock'} ${ROLES[k][0]}`); });
    return h('div' + (k === cur ? '.cur' : ''), null, h('button', { type: 'button', onclick: () => { st.tab = 'edit'; if (st.section !== 'colour') go('colour'); select('role:' + k); } }, i, h('b', null, ROLES[k][0]), hx), lk); })));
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
const sizes = (id, head, text) => group('Size', head && num(head, 'size', id + 'Head', 50, 140, '%'), text && num(text, 'size', id + 'Text', 60, 160, '%'));
const word = () => h('div.col', null, h('span', null, 'Headline'), seg([['Lunch', 'Lunch'], ['Dish', 'Dish'], ['Drink', 'Drink']], () => st.sample.word, x => change((_, c) => c.word = x), 'Headline word'));
// Every material stands on one photo or on one colour.
function backdrop(id, photoKey, nameKey) {
  const get = () => Engine.bgOf(st.style, id), own = () => Engine.VOICES[st.style.layout].bg[id], set = v => { change(s => { if (v === own()) delete s.bg[id]; else s.bg[id] = v; }); drawPanel(); refresh(); }, shot = get() === 'photo';
  const roles = h('div.grounds', { role: 'group', 'aria-label': 'Background colour' }, Object.keys(ROLES).map(k => { const b = h('button', { type: 'button', title: ROLES[k][0], 'aria-label': ROLES[k][0], onclick: () => set(k) }); follow(() => { b.style.background = st.style.colors[k]; b.setAttribute('aria-pressed', String(get() === k)); }); return b; }));
  return group('Background', photoKey && seg([['photo', 'Photo'], ['colour', 'Colour']], () => shot ? 'photo' : 'colour', v => { if ((v === 'photo') !== shot) set(v === 'photo' ? v : own() === 'photo' ? 'main' : own()); }, 'Background'), shot ? [photoPick(photoKey, nameKey), shade()] : roles);
}
const compose = () => { const v = pick('Layout', LAYOUTS, () => st.style.layout, x => { change(s => s.layout = x); drawPanel(); refresh(); }); return group('Composition', v, num('Paper', 'art', 'paper', 0, 100, '%', 5)); };
const shade = () => num('Shade', 'art', 'tint', 0, 100, '%', 5);
const zones = () => sw('Areas Instagram covers', () => st.zones, x => { st.zones = x; refresh(); });
const logoSize = () => num('Logo', 'grid', 'logoSize', 18, 60, '%');
const overlap = () => st.style.layout === 'classic' && Engine.bgOf(st.style, 'dish') === 'photo' && sw('Dish overlaps the headline', () => st.style.grid.overlap, v => change(s => s.grid.overlap = v));
const resets = (label, ...keys) => h('button', { type: 'button', onclick: () => change(s => keys.forEach(k => s[k] = clone(DEFAULT[k]))) }, label);

// One entry per view, in the order of the list on the left.
const PANELS = {
  all: () => [compose(), wadaPanel(), roleList(), group('Type', num('Headlines', 'type', 'headSize', 60, 130, '%'), num('Text', 'type', 'textSize', 70, 140, '%')), group('Layout', num('Margins', 'grid', 'margin', 2, 9, '%', 0.5), num('Spacing', 'grid', 'gap', 0.6, 1.6, '×', 0.1))],
  colour(s) {
    const [t, v] = s.split(/:(.*)/);
    if (t === 'swatch') return [colourTabs(), group('Picked colour', h('div.picked', { style: { background: v, color: inkOn(v) } }, v), h('span.lab', null, 'Use as'), useAs(v)), roleList()];
    if (st.tab === 'wada' && t === 'role') st.tab = 'edit';
    if (st.tab === 'wada') return [colourTabs(), wadaPanel(), roleList()];
    if (st.tab === 'match') return [colourTabs(), matching(), roleList()];
    if (st.tab === 'source') return [colourTabs(), sources(), roleList()];
    const k = t === 'role' ? v : st.base;
    return [colourTabs(), group(ROLES[k][0], picker(() => st.style.colors[k], c => change(x => x.colors[k] = c, 'c' + k))), roleList(k), group('Main colour field', num('Gradient', 'art', 'depth', 0, 1, '', 0.1)), group('', h('button', { type: 'button', onclick: resetPalette }, 'Reset this colour option'))];
  },
  contrast(s) {
    const v = s.startsWith('pair:') ? s.slice(5) : '', cur = Engine.pairs(st.style).find(x => x.key === v), list = h('div.roles'); let key = '';
    follow(() => { const all = Engine.pairs(st.style).filter(p => p.level !== 'no'), k = JSON.stringify(all); if (k === key) return; key = k; const c = st.style.colors;
      list.replaceChildren(...all.map(p => h('label.sw.pr', null, h('b', { style: { background: c[p.bg], color: c[p.ink] } }, 'Aa'), h('span', null, `${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}`), h('em', null, p.ratio.toFixed(1)), h('input', { type: 'checkbox', role: 'switch', checked: !st.style.pairsOff[p.key], onchange: e => { const on = e.target.checked; change(x => { if (on) delete x.pairsOff[p.key]; else x.pairsOff[p.key] = true; }); } })))); });
    return [cur && group(`${ROLES[cur.ink][0]} on ${ROLES[cur.bg][0].toLowerCase()}`, h('div.picked', { style: { background: st.style.colors[cur.bg], color: st.style.colors[cur.ink] } }, cur.ratio.toFixed(1)), hint(cur.level === 'large' ? 'Headlines and logo only.' : 'Good for any text.')), group('Allowed pairs', list), vision()].filter(Boolean);
  },
  headlines: () => [group('Block Berthold', num('Size', 'type', 'headSize', 60, 130, '%'), num('Line height', 'type', 'headLh', 0.75, 1.2, '', 0.01), num('Letters', 'type', 'headTrack', -5, 8, '', 0.5), num('Words', 'type', 'headWord', -20, 10, '', 1), segRow('Case', 'type', 'headCase', [['typed', 'As typed'], ['lower', 'lower'], ['upper', 'UPPER']])), group('Sample', words('Headline', 'typeHead', 1)), group('', resets('Reset type', 'type'))],
  text: () => [group('Arial', num('Size', 'type', 'textSize', 70, 140, '%'), num('Line height', 'type', 'textLh', 1.1, 1.8, '', 0.02), num('Letters', 'type', 'textTrack', -3, 6, '', 0.5)), group('Sample', words('Lead', 'typeText', 3)), group('', resets('Reset type', 'type'))],
  logo: () => [group('On materials', num('Size', 'grid', 'logoSize', 18, 60, '%')), group('View', sw('Clear space', () => st.space, v => { st.space = v; refresh(); }))],
  photo: () => [group('', pick('Shown', PHOTO_OPTS, () => st.shot, v => { st.shot = v; refresh(); })), group('Treatment', num('Light', 'photo', 'light', -40, 40), num('Contrast', 'photo', 'contrast', -30, 40), num('Warmth', 'photo', 'warmth', -50, 50), num('Colour', 'photo', 'saturation', -60, 60), resets('Reset treatment', 'photo')), group('Under text', shade())],
  grid: () => [compose(), group('', num('Margins', 'grid', 'margin', 2, 9, '%', 0.5), num('Spacing', 'grid', 'gap', 0.6, 1.6, '×', 0.1), logoSize()), group('View', sw('Show margins', () => st.guides, v => { st.guides = v; refresh(); })), group('', resets('Reset grid', 'grid'))],
  message: () => [group('', words('What we stand for', 'stand', 3), words('We believe', 'believe', 3), words('We are for', 'people', 3), words('What sets us apart', 'differ', 3), words('We offer', 'offer', 3))],
  voice: () => [1, 2, 3].map(n => group('Trait ' + n, words('Name', 'v' + n, 1), words('We say', `v${n}yes`), words('We do not say', `v${n}no`, 1))),
  post: () => [show(), group('Content', word(), field('Name', 'name'), field('Price', 'price')), backdrop('dish', 'photo', 'name'), sizes('dish', 'Headline', 'Name, price'), overlap() && group('Look', overlap())],
  story: () => [show(), group('Layout', seg([['A', 'Name'], ['B', 'Logo'], ['C', 'On top']], () => st.style.story, v => change(s => s.story = v), 'Story layout')), group('Content', field('Name', 'storyName')), backdrop('story', 'storyPhoto', 'storyName'), sizes('story', 'Name'), group('View', zones())],
  event: () => [show(), group('Content', field('Event', 'title'), field('Date', 'date'), field('Time', 'time'), field('Place', 'place')), backdrop('event', 'eventPhoto'), sizes('event', 'Headline', 'Details'), group('View', zones())],
  profile(s) {
    const i = s.startsWith('tile:') ? +s.slice(5) : -1, f = () => st.sample.feed[i], set = (k, v) => { change((_, c) => c.feed[i][k] = v); drawPanel(); refresh(); };
    return [show(), i < 0 ? group('Posts', hint('Click a post in the grid to change it.')) : group('Post ' + (i + 1), pick('Type', Engine.POSTS, () => f().t, v => set('t', v)), f().t === 'photo' && pick('Photo', PHOTO_OPTS, () => f().img, v => set('img', v)), !['photo', 'dish'].includes(f().t) && pick('Colour', Object.keys(ROLES).map(k => [k, ROLES[k][0]]), () => f().bg, v => set('bg', v))), group('Profile', words('About', 'tagline', 2)), group('', h('button', { type: 'button', onclick: () => change((_, c) => c.feed = clone(SAMPLE.feed)) }, 'Reset grid of posts'))];
  },
  poster: () => [show(), group('Content', field('Headline', 'head'), field('Text', 'body', 3), field('Small text', 'small', 2)), backdrop('notice', 'noticePhoto'), sizes('notice', 'Headline', 'Text'), group('Look', logoSize())],
  dishA4: () => [show(), group('Content', word(), field('Name', 'name'), field('Price', 'price')), backdrop('dishA4', 'photo', 'name'), sizes('dishA4', 'Headline', 'Name, price'), group('Look', logoSize())],
  eventA4: () => [show(), group('Content', field('Event', 'title'), field('Date', 'date'), field('Time', 'time'), field('Place', 'place')), backdrop('eventA4', 'eventPhoto'), sizes('eventA4', 'Headline', 'Details'), group('Look', logoSize())],
  menu: () => [group('Content', hint('One line per item: name | description | price'), field('Food', 'food', 8), field('Drinks', 'drinks', 4), field('Note', 'menuNote', 2)), backdrop('menu'), sizes('menu', 'Title', 'List'), group('Look', num('Spacing', 'grid', 'gap', 0.6, 1.6, '×', 0.1))],
  price: () => [group('Content', field('Intro', 'intro'), hint('One line per pass: name | days | price'), field('Passes', 'passes', 7), field('Note', 'passNote')), backdrop('price'), sizes('price', 'Title', 'List'), group('Look', num('Spacing', 'grid', 'gap', 0.6, 1.6, '×', 0.1))],
  compare(s) {
    const v = st.variants.find(x => 'variant:' + x.id === s);
    if (!v) return [group('Compare', hint(`${st.variants.length} of 4 variants saved. Click a column to rename, edit or approve it.`), h('button.go', { type: 'button', disabled: st.variants.length >= 4, onclick: addVariant }, 'Save draft as variant'))];
    const n = h('input', { type: 'text', value: v.name, maxLength: 40, onchange: () => write(() => db.doc('variants/' + v.id).set({ ...v, id: undefined, name: n.value.trim() || 'Variant' }), 'The name was not saved.') });
    return [group('Variant', h('label.col', null, h('span', null, 'Name'), n), h('button.go', { type: 'button', onclick: () => { loadStyle(v.style, `“${v.name}”`); go('colour'); } }, 'Edit this variant'), h('button', { type: 'button', onclick: () => approve(sane(v.style), v.name) }, 'Approve'), h('button', { type: 'button', onclick: () => ask(`Delete “${v.name}”?`, 'The variant is removed for good. Approved versions stay.', 'Delete', async () => { await write(() => db.doc('variants/' + v.id).delete(), 'The variant was not deleted.'); select(''); }) }, 'Delete'))];
  },
  versions(s) {
    const v = st.versions.find(x => 'version:' + x.id === s); if (!v) return [group('Versions', hint(st.versions.length ? 'Click a version to use it again or to edit a copy.' : 'Nothing is approved yet.'))];
    return [group('Version ' + v.n, h('button.go', { type: 'button', disabled: v.id === st.current, onclick: () => write(() => db.doc('style/current').set({ version: v.id }), 'The version was not switched.') }, v.id === st.current ? 'In use' : 'Use this version'), h('button', { type: 'button', onclick: () => { loadStyle(v.style, `A copy of version ${v.n}`); go('colour'); } }, 'Edit a copy'))];
  }
};
