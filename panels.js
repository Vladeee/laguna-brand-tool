'use strict';
// The settings on the right. What is shown depends on the section and on the selected part.
const useAs = c => h('div.useas', null, Object.keys(ROLES).map(k => h('button', { type: 'button', onclick: () => { change(s => s.colors[k] = c); select('role:' + k); } }, h('i', { style: { background: st.style.colors[k] } }), ROLES[k][0])));
function roleList(cur) {
  return group('Palette', h('div.roles', null, Object.keys(ROLES).map(k => { const i = h('i'), hx = h('span'), lk = ibtn('open', '', () => { st.locks[k] = !st.locks[k]; refresh(); });
    follow(() => { i.style.background = st.style.colors[k]; hx.textContent = st.style.colors[k].slice(1); const on = !!st.locks[k]; lk.replaceChildren(ico(on ? 'lock' : 'open')); lk.setAttribute('aria-pressed', String(on)); lk.title = on ? 'Locked: sets do not change it' : 'Lock: sets will not change it'; lk.setAttribute('aria-label', `${on ? 'Unlock' : 'Lock'} ${ROLES[k][0]}`); });
    return h('div' + (k === cur ? '.cur' : ''), null, h('button', { type: 'button', onclick: () => { if (st.section !== 'colour') go('colour'); select('role:' + k); } }, i, h('b', null, ROLES[k][0]), hx), lk); })));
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
  return [group('Matching colours', pick('Base', ['main', 'second', 'accent'].map(k => [k, ROLES[k][0]]), () => st.base, v => { st.base = v; refresh(); }), wheelView(), pick('Wheel', [['paint', 'Painter'], ['even', 'Even brightness'], ['screen', 'Screen']], () => st.wheel, v => { st.wheel = v; refresh(); }), sw('Dark enough for light text', () => st.keep, v => { st.keep = v; refresh(); })), group('Sets', list, hint('A set changes the other colours. Lock a colour in the palette to keep it.'))];
}
const colourTabs = () => h('div.g', null, seg([['edit', 'Edit'], ['match', 'Matching'], ['source', 'Sources']], () => st.tab, v => { st.tab = v; st.sel = ''; drawPanel(); refresh(); }, 'Colour settings'));

const PANELS = {
  overview: () => [group('Overview', hint('The whole brandbook at a glance. Click a slide to edit it.')), roleList()],
  core: () => [group('Core', hint('Click any text on the slide and type. The starting copy is a proposal, change it freely.')), roleList()],
  voice: () => [group('Voice', hint('Click any line on the slide to rewrite it. Keep three traits: more is hard to remember.'))],
  logo: () => [group('Logo in place', segRow('Position', 'grid', 'logoPos', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]), num('Size', 'grid', 'logoSize', 20, 55, '%')), group('Colour', hint('The logo takes the first allowed text colour for its background. Allow or switch off pairs in Colour.'), h('button', { type: 'button', onclick: () => go('colour', 3) }, 'Open colour pairs'))],
  colour(s) {
    const [t, v] = s.split(/:(.*)/);
    if (t === 'swatch') return [colourTabs(), group('Picked colour', h('div.picked', { style: { background: v, color: inkOn(v) } }, v), h('span.lab', null, 'Use as'), useAs(v)), roleList()];
    if (t === 'pair') { const p = Engine.pairs(st.style).find(x => x.key === v); if (p) return [group(`${ROLES[p.ink][0]} on ${ROLES[p.bg][0].toLowerCase()}`, h('div.picked', { style: { background: st.style.colors[p.bg], color: st.style.colors[p.ink] } }, p.ratio.toFixed(1) + ' : 1'), p.level === 'no' ? hint('Too weak for any text, so materials never use it. Change one of the two colours.') : sw('Allow this pair', () => !st.style.pairsOff[v], on => change(x => { if (on) delete x.pairsOff[v]; else x.pairsOff[v] = true; })), p.level === 'large' && hint('Large text only.')), roleList()]; }
    if (st.tab === 'match') return [colourTabs(), matching(), roleList()];
    if (st.tab === 'source') return [colourTabs(), sources(), roleList()];
    const k = t === 'role' ? v : st.base;
    return [colourTabs(), group(ROLES[k][0], picker(() => st.style.colors[k], c => change(x => x.colors[k] = c, 'c' + k))), roleList(k), group('Main colour field', num('Gradient', 'art', 'depth', 0, 1, '', 0.1)), vision(), group('', h('button', { type: 'button', onclick: resetPalette }, 'Reset this colour option'))];
  },
  type: () => [group('Typefaces', hint('Block Berthold and Arial are fixed for this brand. The sample text on the second slide can be edited.'))],
  photo: () => [group('Photo', pick('Shown', PHOTO_OPTS, () => st.shot, v => { st.shot = v; refresh(); })), group('Treatment', num('Light', 'photo', 'light', -40, 40), num('Contrast', 'photo', 'contrast', -30, 40), num('Warmth', 'photo', 'warmth', -50, 50), num('Colour', 'photo', 'saturation', -60, 60), num('Shade', 'art', 'tint', 0, 100, '%', 5), h('button', { type: 'button', onclick: () => change(s => s.photo = clone(DEFAULT.photo)) }, 'Reset treatment'), hint('Only light and colour change. The dish is never redrawn.'))],
  layout: () => [group('Grid', num('Margins', 'grid', 'margin', 1.5, 8, '%', 0.5), num('Spacing', 'grid', 'gap', 0.6, 1.6, '×', 0.1), segRow('Text alignment', 'grid', 'align', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]), hint('The text notice always stays centred, as in Figma.')), group('Photo and text', num('Photo', 'grid', 'photo', 30, 70, '%'), sw('Dish overlaps the headline', () => st.style.grid.overlap, v => change(s => s.grid.overlap = v))), group('View', sw('Show margins', () => st.guides, v => { st.guides = v; refresh(); }))],
  use(s) {
    const [t, v] = s.split(':'), photo = (k, n) => pick('Photo', PHOTO_OPTS, () => st.sample[k], x => change((_, c) => { if (c[n] === Engine.PHOTOS[c[k]].name) c[n] = Engine.PHOTOS[x].name; c[k] = x; }));
    if (t === 'story') return [group('Dish story', v !== st.style.story ? h('button.go', { type: 'button', onclick: () => { change(x => x.story = v); drawPanel(); } }, 'Use this layout') : hint('This layout is in use.'), photo('storyPhoto', 'storyName'), field('Name', 'storyName')), group('View', sw('Areas Instagram covers', () => st.zones, x => { st.zones = x; refresh(); }))];
    if (t !== 'mat') return [group('Materials', hint('Click a material to change its text and photo. Style changes from the other sections show up here at once.')), group('View', sw('Areas Instagram covers', () => st.zones, x => { st.zones = x; refresh(); }))];
    const M = Engine.MATERIALS[v], f = { dish: () => [h('div.col', null, h('span', null, 'Headline'), seg([['Lunch', 'Lunch'], ['Dish', 'Dish'], ['Drink', 'Drink']], () => st.sample.word, x => change((_, c) => c.word = x), 'Headline word')), photo('photo', 'name'), field('Name', 'name'), field('Price', 'price')], event: () => [field('Event', 'title'), field('Date', 'date'), field('Time', 'time'), field('Place', 'place')], notice: () => [field('Headline', 'head'), field('Text', 'body', 3), field('Small text', 'small', 2)],
      menu: () => [hint('One line per item: name | description | price'), field('Food', 'food', 8), field('Drinks', 'drinks', 4), field('Note', 'menuNote', 2)], price: () => [field('Intro', 'intro'), hint('One line per pass: name | description | price'), field('Passes', 'passes', 7), field('Note', 'passNote')] };
    return [group(M.title, h('p.hint', null, M.format), ...(f[v] || f.dish)()), group('', hint('Sample content. It is not part of the approved style.'))];
  },
  instagram(s) {
    if (/^(mat|story):/.test(s)) return PANELS.use(s);
    return [group('Instagram', hint('Click a post or a story to change its photo and text. The feed follows the brand on its own.')), group('View', sw('Areas Instagram covers', () => st.zones, x => { st.zones = x; refresh(); })), roleList()];
  },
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
