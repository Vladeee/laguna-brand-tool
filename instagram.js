'use strict';
// Instagram screens on a phone, drawn at 393 x 852 points after the 2026 app. Pictures are live materials.
const HANDLE = 'cafelaguna.ahangama';
const IG = {
  home: '<path d="M3.5 10.2 12 3.300l8.5 6.900V20.500h-5.800v-6h-5.400v6H3.500z"/>', reels: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.700v6.600l5.500-3.300z" fill="currentColor"/>', send: '<path d="M21 3.500 2.800 9.600l7.600 4 4 7.600zM21 3.500 10.400 13.600"/>', search: '<circle cx="10.800" cy="10.800" r="7"/><path d="m16 16 5 5"/>',
  heart: '<path d="M12 20.500C5.500 15.800 2.800 12.700 2.800 9a4.900 4.900 0 0 1 9.200-2.400A4.900 4.900 0 0 1 21.200 9c0 3.700-2.700 6.800-9.200 11.500z"/>', comment: '<path d="M20.600 17.100A9.700 9.700 0 1 0 17 20.700l4 1z"/>', repost: '<path d="M4 11V8.500a2.500 2.500 0 0 1 2.500-2.500H19M16 2.800 19.200 6 16 9.200M20 13v2.500a2.500 2.500 0 0 1-2.500 2.500H5M8 14.800 4.800 18 8 21.200"/>', save: '<path d="M5 3h14v18l-7-6.500L5 21z"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>', tagged: '<path d="M4 4.500h4.500L12 2l3.500 2.500H20V21H4z"/><circle cx="12" cy="11" r="2.700"/><path d="M7 21c0-3 2-4.700 5-4.700s5 1.700 5 4.700"/>', plus: '<path d="M12 4v16M4 12h16"/>', lines: '<path d="M3 7h18M3 17h18"/>', back: '<path d="M15.500 4 7.500 12l8 8"/>', more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.600"/><circle cx="12" cy="12" r="1.600"/><circle cx="19" cy="12" r="1.600"/></g>', close: '<path d="m5 5 14 14M19 5 5 19"/>', down: '<path d="m7 10 5 5 5-5"/>'
};
const igi = (k, s = 24) => svg(`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IG[k]}</svg>`);
const statusBar = () => h('div.st', null, h('b', null, '9:41'), svg('<svg viewBox="0 0 78 14" width="78" height="14" fill="currentColor" aria-hidden="true"><rect x="0" y="8.500" width="3.200" height="4.500" rx="1"/><rect x="5" y="6" width="3.200" height="7" rx="1"/><rect x="10" y="3.300" width="3.200" height="9.700" rx="1"/><rect x="15" y=".8" width="3.200" height="12.200" rx="1"/><path d="M34 2.600c2.300 0 4.400.9 6 2.400l1.200-1.300a10.400 10.400 0 0 0-14.400 0L28 5a8.700 8.700 0 0 1 6-2.400zm0 3.900c1.300 0 2.400.5 3.300 1.300l1.200-1.300a6.500 6.500 0 0 0-9 0l1.200 1.300c.9-.8 2-1.300 3.300-1.300zm0 3.700-2 1.500 2 2 2-2z"/><rect x="50.500" y="1.500" width="22" height="11" rx="3.300" fill="none" stroke="currentColor" opacity=".45"/><rect x="52" y="3" width="19" height="8" rx="2"/><path d="M74 5v4c1-.3 1.500-1.100 1.500-2S75 5.300 74 5z" opacity=".5"/></svg>'));
const avatar = (cls = '') => h('i.av' + cls, null, mark());
const tabs = () => h('div.tabs', null, igi('home'), igi('reels'), igi('send'), igi('search'), avatar());
const tileOf = (i, label) => pic(1080, 1440, (c, px) => Engine.custom(c, 1080, 1440, px, x => Engine.tile(x, st.style, i, content(), images)), label);

// The phone. k is its scale on the slide: 1 means 393 x 852.
function device(k, screen, cls = '') { return h('div.dev' + cls, { style: { '--k': k } }, h('div.body', null, screen)); }
function screen(cls, ...kids) { return h('div.scr.' + cls, null, statusBar(), h('i.isl'), ...kids, h('i.bar')); }

function profileScreen() {
  const bio = h('p'), stat = (n, t) => h('span', null, h('b', null, n), t); follow(() => bio.textContent = st.style.text.tagline);
  const high = [['menu', 'main'], ['dishes', 'caponata'], ['coworking', 'second'], ['drinks', 'icedlatte'], ['events', 'dark']].map(([t, v]) => h('span', null, Engine.PHOTOS[v] ? draw2(200, 200, x => Engine.photo(x, st.style, images[v], 0, 0, 200, 200, { fy: 0.5 }), t) : h('i', { style: { background: `var(--${v})` } }), t));
  return screen('pro', h('div.nav', null, igi('plus'), h('b', null, HANDLE), igi('lines')),
    h('div.who', null, avatar('.big'), h('div', null, h('b', null, 'laguna cafe&coworking'), h('div.stats', null, stat(String(Engine.FEED.length), 'posts'), stat('1,240', 'followers'), stat('86', 'following')))),
    h('div.bio', null, h('span', null, 'Cafe'), bio, h('p', null, 'Ahangama, Sri Lanka')), h('div.btn', null, h('b', null, 'Follow'), h('b', null, 'Message'), h('b', null, 'Contact')),
    h('div.high', null, high), h('div.kinds', null, igi('grid'), igi('reels'), igi('tagged')), h('div.feed', null, Engine.FEED.map((f, i) => tileOf(i, 'Post ' + (i + 1)))), tabs());
}
function postScreen() {
  const cap = h('p'); follow(() => cap.replaceChildren(h('b', null, HANDLE), ` ${st.sample.word.toLowerCase()} of the week: ${st.sample.name}. ${st.sample.price}`));
  const head = () => h('div.usr', null, avatar(), h('div', null, h('b', null, HANDLE), h('span', null, 'Ahangama, Sri Lanka')), igi('more', 20));
  return screen('post', h('div.nav', null, igi('back'), h('b', null, 'Posts'), h('i')), head(), sel('mat:dish', h('div', null, mat('dish')), 'Post'),
    h('div.act', null, igi('heart'), h('b', null, '214'), igi('comment'), h('b', null, '12'), igi('repost'), igi('send'), h('b', null, '31'), igi('save')), cap, h('small', null, '2 hours ago'), head(), tileOf(1, 'Next post'), tabs());
}
// l is the dish layout, or null for the announcement.
function storyScreen(l) {
  const pct = v => v / 19.2 + '%', top = h('div.zone', { style: { top: 0, height: pct(Engine.SAFE_TOP) } }), low = h('div.zone', { style: { bottom: 0, height: pct(Engine.SAFE_BOTTOM) } }, 'keep free of text'); follow(() => top.hidden = low.hidden = !st.zones);
  return screen('story', h('div.media', null, l ? mat('story', () => st.style, () => content(true), l) : mat('event'), top, low, h('div.prog', null, h('i'), h('i'), h('i')), h('div.usr', null, avatar(), h('b', null, HANDLE), h('span', null, '2h'), igi('more', 20), igi('close', 22))), h('div.say', null, h('span', null, 'Send message'), igi('heart'), igi('send')));
}
function storyPhone(l, t, k) {
  const cap = h('p.capt'); follow(() => { const on = l && st.style.story === l; cap.classList.toggle('on', !!on); cap.textContent = t + (on ? ', in use' : ''); });
  return sel(l ? 'story:' + l : 'mat:event', h('div', null, device(k, storyScreen(l)), cap), t);
}

/* ---- photo scenes: blank photographs, live screens laid into them ---- */
// Projects a w x h box onto four points: top left, top right, bottom right, bottom left.
function project(w, hh, q) {
  const [[a, b], [c, d], [e, f], [g, i]] = q, dx1 = c - e, dx2 = g - e, sx = a - c + e - g, dy1 = d - f, dy2 = i - f, sy = b - d + f - i, D = dx1 * dy2 - dx2 * dy1, u = (sx * dy2 - dx2 * sy) / D, v = (dx1 * sy - sx * dy1) / D;
  return `matrix3d(${[(c - a + u * c) / w, (d - b + u * d) / w, 0, u / w, (g - a + v * g) / hh, (i - b + v * i) / hh, 0, v / hh, 0, 0, 1, 0, a, b, 0, 1].join()})`;
}
// Corners of the screen or the paper on a 1920 x 1080 slide.
const SCENES = {
  hand: { quad: [[759.1, 109.2], [1160, 109.2], [1160, 974.6], [760.5, 974.6]] },
  table: { quad: [[1056.2, 117.7], [1449.5, 117.7], [1451.4, 972.9], [1056.2, 971.5]] },
  wall: { quad: [[909.5, 43.8], [1546.2, 43.7], [1545.1, 1036.4], [909.8, 1036]], paper: true }
};
function scene(id, name, el, w, hh) {
  const S = SCENES[id], img = h('img.bg', { src: `img/scene-${id}.webp`, alt: '' }), box = h('div.warp' + (S.paper ? '.paper' : ''), { style: { width: w + 'px', height: hh + 'px', transform: project(w, hh, S.quad) } }, el);
  return { name, el: h('section.slide.scene', { 'aria-label': name }, S.paper ? [img, box] : [box, img]) };
}
