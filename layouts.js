// Every material, print and digital, laid out by the same two rules.
// 1. All text starts on one left margin. The text helper has no other alignment.
// 2. A sheet is either one photo from edge to edge or one solid colour. They are never put side by side.
// The five compositions differ in type, order, colour and detail, not in these rules.
(() => {
  const K = Engine.kit, { ground, logo, ink, PHOTOS, SAFE_TOP, SAFE_BOTTOM } = Engine, { BLOCK, HEAVY, TEXT, body, fit, nice, cased, scaleOf } = K, TAU = Math.PI * 2, up = t => t.toUpperCase();

  // head: where the headline stands. low: above the details at the bottom, base: on the bottom margin with the details above it, top: at the top, under: below the logo.
  // say: how the details are set. size: headline size as a share of the width. big and shot: headline colours to try on a solid colour and on a photo.
  const VOICES = {
    classic: { head: 'low', say: 'plain', size: 0.265, font: BLOCK, big: ['light', 'dark'], shot: ['light'], title: [0.62, 0.2], side: true, lines: 'section',
      bg: { notice: 'main', dishA4: 'photo', eventA4: 'photo', menu: 'light', price: 'second', dish: 'photo', story: 'photo', event: 'main' } },
    air: { head: 'top', say: 'plain', size: 0.25, font: BLOCK, big: ['accent', 'light', 'dark'], shot: ['accent', 'light'], title: [1, 0.24], lines: 'none',
      bg: { notice: 'photo', dishA4: 'photo', eventA4: 'second', menu: 'main', price: 'light', dish: 'photo', story: 'photo', event: 'photo' } },
    blocks: { head: 'base', say: 'caps', size: 0.15, font: BLOCK, track: 0.035, big: ['light', 'dark'], shot: ['light'], title: [0.5, 0.11], side: true, lines: 'none', small: 0.86,
      bg: { notice: 'main', dishA4: 'photo', eventA4: 'second', menu: 'light', price: 'main', dish: 'photo', story: 'photo', event: 'main' } },
    press: { head: 'under', say: 'strong', size: 0.2, font: HEAVY, big: ['dark', 'light'], shot: ['light'], title: [0.8, 0.18], lines: 'bold', mast: true,
      bg: { notice: 'main', dishA4: 'photo', eventA4: 'light', menu: 'light', price: 'second', dish: 'photo', story: 'photo', event: 'light' } },
    label: { head: 'under', say: 'rows', size: 0.175, font: BLOCK, track: 0.02, big: ['light', 'dark'], shot: ['light'], title: [0.8, 0.18], lines: 'row', frame: true,
      bg: { notice: 'main', dishA4: 'photo', eventA4: 'second', menu: 'light', price: 'second', dish: 'photo', story: 'photo', event: 'second' } }
  };
  const voice = s => VOICES[s.layout] || VOICES.classic, bgOf = (s, id) => s.bg[id] || voice(s).bg[id];
  // The style as one material wears it: the shared settings with its own ones on top.
  const GROUPS = ['colors', 'type', 'photo', 'art', 'grid', 'gridPrint', 'gridDigital'];
  function worn(s, id) { const o = s.own[id]; if (!o) return s; const out = { ...s, ...o.look }; for (const g of GROUPS) if (o[g]) out[g] = { ...s[g], ...o[g] }; return out; }

  /* ---- colour ---- */
  // The first of the wanted colours that reads on this background.
  const pick = (s, bg, want, min = 3) => { const k = want.find(r => r !== bg && Color.contrast(s.colors[r], s.colors[bg]) >= min); return k ? s.colors[k] : ink(s, bg, min < 4.5); };
  const bigOn = (s, V, bg) => pick(s, bg, bg === 'light' ? (V.mast ? ['dark', 'main'] : ['main', 'second', 'dark']) : V.big);

  /* ---- paper and ornaments ---- */
  let grain;
  function sheet() {
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data; let seed = 7;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, laid = Array.from({ length: n }, () => r() - 0.5), v = new Float32Array(n * n), soft = (i, j) => v[(j & 511) * n + (i & 511)];
    for (let i = 0; i < v.length; i++) v[i] = r() - 0.5;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let q = 0; for (let k = -4; k <= 4; k++) q += soft(i + k, j); const p = (j * n + i) * 4; d[p] = d[p + 1] = d[p + 2] = 128 + q * 34 + laid[j] * 20 + soft(i, j) * 26; d[p + 3] = 255; } // Fibres run along the sheet.
    x.putImageData(im, 0, 0); return c;
  }
  function paper(x, s, W, H) { if (!(s.art.paper > 0)) return; grain ||= sheet(); x.save(); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = s.art.paper / 100; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, W, H); x.restore(); }
  const rule = (x, a, y, w, h, c, alpha = 1) => { x.globalAlpha = alpha; x.fillStyle = c; x.fillRect(a, y, w, h); x.globalAlpha = 1; };
  // A band of leaves with a hairline inside.
  function frame(x, a, b, w, h, t, color, bg) {
    x.save(); x.fillStyle = color; x.beginPath(); x.rect(a, b, w, h); x.rect(a + t, b + t, w - 2 * t, h - 2 * t); x.fill('evenodd'); x.fillStyle = bg; x.beginPath(); x.rect(a, b, w, h); x.clip();
    const leaf = (cx, cy, r) => { x.save(); x.translate(cx, cy); x.rotate(r); for (const d of [-1, 1]) { x.save(); x.rotate(d * 0.68); x.beginPath(); x.ellipse(0, -t * 0.27, t * 0.13, t * 0.29, 0, 0, TAU); x.fill(); x.restore(); } x.restore(); };
    const run = (len, put) => { const n = Math.max(2, Math.round((len - 2 * t) / (t * 0.62))), k = (len - 2 * t) / n; for (let i = 0; i < n; i++) put(t + k * (i + 0.72)); }; run(w, p => { leaf(a + p, b + t / 2, -Math.PI / 2); leaf(a + w - p, b + h - t / 2, Math.PI / 2); }); run(h, p => { leaf(a + t / 2, b + p, 0); leaf(a + w - t / 2, b + h - p, Math.PI); });
    for (const [p, q] of [[a, b], [a + w - t, b], [a, b + h - t], [a + w - t, b + h - t]]) { x.beginPath(); x.arc(p + t / 2, q + t / 2, t * 0.2, 0, TAU); x.fill(); } x.restore();
    x.strokeStyle = color; x.lineWidth = Math.max(1.5, t * 0.05); const g = t * 1.25; x.strokeRect(a + g, b + g, w - 2 * g, h - 2 * g);
  }
  function arc(x, t, cx, cy, r, size, mid, inside, color, track = 0.12) { K.setFont(x, TEXT, size, 700); x.fillStyle = color; x.textBaseline = 'alphabetic'; const ch = [...t], ws = ch.map(c => x.measureText(c).width + size * track), dir = inside ? -1 : 1; let a = mid - dir * ws.reduce((p, q) => p + q, 0) / r / 2; ch.forEach((c, i) => { const h = ws[i] / r / 2; a += dir * h; x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.rotate(a + dir * Math.PI / 2); x.fillText(c, -(ws[i] - size * track) / 2, 0); x.restore(); a += dir * h; }); }
  function seal(x, cx, cy, r, color) { x.strokeStyle = color; [[r, 0.022], [r * 0.945, 0.009], [r * 0.64, 0.009]].forEach(([q, w]) => { x.lineWidth = r * w; x.beginPath(); x.arc(cx, cy, q, 0, TAU); x.stroke(); }); arc(x, 'CAFE & COWORKING', cx, cy, r * 0.725, r * 0.165, -Math.PI / 2, false, color); arc(x, 'AHANGAMA', cx, cy, r * 0.85, r * 0.165, Math.PI / 2, true, color); logo(x, cx - r * 0.5, cy - r * 0.115, r, color); }

  /* ---- the page: ground, margins, colours ---- */
  // The four column grid of a material in its own pixels: side margins, free height, columns.
  function box(s, id, bg) {
    const M = MATERIALS[id] || MATERIALS.tile, V = voice(s), { W, H } = M, print = M.group === 'print', G = print ? s.gridPrint : s.gridDigital, u = print ? W / 210 : 1, tall = H / W > 1.6, framed = V.frame && bg !== 'photo', t = W * 0.032, inset = t * 1.25 + W * 0.036;
    const [x, a, b, gutter, gap] = [G.x, G.top, G.bottom, G.gutter, G.gap].map(v => v * u), f = framed && (tall ? [x / 2, SAFE_TOP - 30, W - x, H - SAFE_TOP - SAFE_BOTTOM + 60, t] : [x / 2, a / 2, W - x, H - (a + b) / 2, t]);
    const m = framed ? x / 2 + inset : x, w = W - 2 * m, c = (w - 3 * gutter) / 4, top = framed ? f[1] + inset : tall ? SAFE_TOP : a, end = framed ? f[1] + f[3] - inset : H - (tall ? SAFE_BOTTOM : b); // In a story the text stays inside the part Instagram leaves free.
    return { W, H, m, w, top, end, f, c, gutter, gap, loose: G.gap / (print ? 9 : 48), head: G.head, text: G.text, col: n => m + n * (c + gutter), span: n => n * c + (n - 1) * gutter };
  }
  function columns(x, s, id, bg) {
    const b = box(s, id, bg); x.save(); x.fillStyle = 'rgba(255,36,189,.13)'; for (let i = 0; i < 4; i++) x.fillRect(b.col(i), b.top, b.c, b.end - b.top); x.strokeStyle = 'rgba(255,36,189,.9)'; x.lineWidth = b.W / 700; for (let i = 0; i < 4; i++) x.strokeRect(b.col(i), b.top, b.c, b.end - b.top); x.restore();
  }
  function page(x, s, id, bg) {
    const V = voice(s), b = box(s, id, bg), shot = bg === 'photo'; if (!shot) { ground(x, s, bg, b.W, b.H); if (b.f) frame(x, ...b.f, bigOn(s, V, bg), s.colors[bg]); paper(x, s, b.W, b.H); }
    return { ...b, V, shot, ink: shot ? s.colors.light : pick(s, bg, V.mast ? ['dark', 'light'] : ['light', 'dark'], 4.5), big: shot ? pick(s, 'dark', V.shot) : bigOn(s, V, bg), g: b.gap * (V.head === 'top' ? 1.25 : 1) };
  }
  // The photo slides under the text until its subject stands in the free part of the sheet.
  function shoot(x, s, id, img, W, H, from, to) { const P = PHOTOS[id], k = W / 1080, y = Math.max(0, Math.min(1920 * k - H, P.cy * k - (from + to) / 2)) / k; Engine.photo(x, s, img, 0, 0, W, H, { top: y }); return y; }
  function shades(x, s, W, H, a, b) { if (a) K.shadeTop(x, s, W, Math.min(H * 0.62, a * 1.55)); if (b < H) K.tint(x, s, W, Math.max(0, b - H * 0.17), Math.min(H, b + H * 0.1), '#000000', 0.58); }

  /* ---- pieces of a column. Each knows its height and draws from its top ---- */
  const typeHead = (s, V, size, color) => ({ font: V.font, size, color, lh: s.type.headLh * (V.track ? 1.08 : 1), track: s.type.headTrack / 100 + (V.track || 0), word: s.type.headWord / 100 + (V.font === HEAVY ? 0.08 : 0), balance: 1 });
  // A headline as big as its share of the width allows, made smaller until every word and the whole block fit.
  function headline(x, s, P, str, base, k, high, whole = false) {
    const t = cased(s, str), o = z => ({ ...typeHead(s, P.V, z, P.big), x: P.m, max: P.span(P.head) }); let z = base * k; K.setFont(x, P.V.font, 100); const tr = typeHead(s, P.V, 100).track * 100, word = Math.max(...t.split(whole ? '\n' : /\s+/).map(v => x.measureText(v).width + tr * (v.length - (tr < 0 ? 1 : 0))));
    z = Math.min(z, P.span(P.head) / word * 100); const over = z => { const h = K.text(x, t, { ...o(z), y: 0, dry: 1 }); return h > high || (h - K.capOf(x, P.V.font, z)) / (z * o(z).lh) > 3.3; }; while (z > 24 && over(z)) z *= 0.97; // Four lines at most.
    return { h: K.text(x, t, { ...o(z), y: 0, dry: 1 }), low: z * K.DROP * (/[gjpqy,]/.test(t) ? 1 : 0.2), draw: y => K.text(x, t, { ...o(z), y }) };
  }
  const airy = s => s.type.textLh / 1.4; // Text set in another manner keeps its own line height and follows the setting in proportion.
  const caps = (x, s, t, o) => K.text(x, up(t), { lh: 1.6 * airy(s), balance: 1, ...o, track: 0.12 + s.type.textTrack / 100 }); // Spaced capitals in Arial.
  // The details under a headline. lead: names of dishes, set larger.
  function details(x, s, P, list, k, lead) {
    const { V, W, m, w, ink: col } = P, max = P.span(P.text), ls = list.filter(Boolean); if (!ls.length) return null; const run = f => ({ h: f(0, 1), draw: y => f(y, 0) });
    if (V.say === 'rows') { const z = W * (lead ? 0.042 : 0.036) * k, pad = z * 0.95, hs = ls.map(t => body(x, s, t, { x: m, y: 0, size: z, max, dry: 1 })); return run((y, dry) => { let e = y; ls.forEach((t, i) => { if (!dry) { rule(x, m, e, w, 2, col, 0.55); body(x, s, t, { x: m, y: e + pad, size: z, color: col, max }); } e += pad * (i < ls.length - 1 ? 2 : 1) + hs[i]; }); return e - y; }); }
    if (V.say === 'strong') { const z = W * (lead ? 0.062 : 0.054) * k, o = { ...typeHead(s, { font: BLOCK }, z, col), lh: 1.02 * airy(s), x: m, max }; return run((y, dry) => K.text(x, up(ls.join('\n')), { ...o, y, dry })); }
    if (V.say === 'caps') { const z = W * (lead ? 0.029 : 0.026) * k; return run((y, dry) => caps(x, s, ls.join('\n'), { x: m, y, dry, size: z, color: col, max })); }
    if (lead && V.head === 'low') { const z = W * 0.06 * k; return run((y, dry) => K.text(x, cased(s, ls.join('\n')), { ...typeHead(s, V, z, col), lh: s.type.headLh * 1.12, x: m, y, dry, max })); }
    const z = W * 0.042 * k; return run((y, dry) => body(x, s, ls.join('\n'), { x: m, y, dry, size: z, color: col, max, balance: 1 }));
  }
  const fine = (x, s, P, t, k = 1) => { if (!t) return null; const z = P.W * 0.022 * k, f = (y, dry) => (P.V.say === 'caps' || P.V.say === 'strong' ? caps(x, s, t, { x: P.m, y, dry, size: z * 0.82, color: P.ink, max: P.span(P.text) }) : body(x, s, t, { x: P.m, y, dry, size: z, color: P.ink, max: P.span(P.text) })); return { h: f(0, 1), draw: y => f(y, 0) }; };
  const mark = (x, P, w, color, sub) => ({ h: w * (sub ? 0.36 : 0.231), draw: y => logo(x, P.m, y, w, color, sub) });
  const bar = (x, P, h = 7) => ({ h, draw: y => rule(x, P.m, y, P.w, h, P.ink) });
  // Lays pieces down from a line or up from it. Returns the free edge.
  const down = (y, ps, g) => { for (const p of ps.filter(Boolean)) { p.draw(y); y += p.h + (p.low || 0) + g; } return y; };
  const tall = (ps, g) => ps.filter(Boolean).reduce((n, p, i, a) => n + p.h + (i < a.length - 1 ? g + (p.low || 0) : 0), 0);

  /* ---- posters, posts, stories ---- */
  // o: id, bg, img, shotId, head, list, small, lead, sign (show the logo), at (another place for the headline), wide
  function poster(x, s, o) {
    const P = page(x, s, o.id, o.bg), { V, W, H, shot, g } = P, [h1, t1] = scaleOf(s), at = o.at || (shot && V.head === 'under' ? 'low' : V.head), room = P.end - P.top, lw = W * s.grid.logoSize / 100 * (P.V.say === 'caps' ? 0.8 : 1);
    const sign = o.sign && (V.mast && !shot ? mark(x, P, P.w * Math.min(1, s.grid.logoSize / 38), P.ink) : mark(x, P, lw, shot ? s.colors.light : P.big, o.sub && at === 'low'));
    const lineUnder = !shot && sign && (V.mast || V.frame) ? bar(x, P, V.mast ? 7 : 2) : null; let info, note, others, q = 1;
    do { info = details(x, s, P, o.list || [], t1 * q, o.lead); note = fine(x, s, P, o.small, t1 * Math.max(q, 0.8)); others = tall([sign, lineUnder, info, note], g) + g * 2.2; q -= 0.05; } while (others > room * 0.8 && q > 0.45); // Wide margins and narrow text make the details smaller, so that they never meet the headline.
    const head = headline(x, s, P, o.head, W * V.size * (o.k || 1), h1, Math.max(60, Math.min(room - others, shot ? room * 0.27 : 1e9)), o.whole);
    const [a, b] = { low: [[sign], [head, info, note]], base: [[sign], [info, note, head]], top: [[head], [info, note, sign]], under: [[sign, lineUnder, head], [info, note]] }[at], y = P.end - tall(b, g), low = P.top + tall(a, g);
    if (shot) { shoot(x, s, o.shot, o.img, W, H, a.some(Boolean) ? low : 0, b.some(Boolean) ? y : H); shades(x, s, W, H, a.some(Boolean) ? low : 0, b.some(Boolean) ? y : H); }
    down(P.top, a, g); down(y, b, g);
  }
  // The post from the owner's Figma: two lines set to one width, the dish standing in front of them.
  function lockup(x, s, c, img, bg) {
    const P = page(x, s, 'dish', bg), { W, H, m } = P, [h1, t1] = scaleOf(s), D = PHOTOS[c.photo], shot = P.shot, hw = P.span(P.head) * Math.min(1, h1), track = s.type.headTrack / 100, set = (y, color) => { const a = fit(x, up(c.word), m, y, hw, color, track), gap = W * 0.024 * P.loose + (s.type.headLh - 0.86) * a; return a + gap + fit(x, 'OF THE WEEK', m, y + a + gap, hw, color, track); };
    const info = details(x, s, P, [c.name, nice(c.price)], t1, true), y = P.end - (info?.h || 0), low = P.top + set(-9e4, 'transparent'), rim = D.plate && Math.min(D.plate[1] - D.plate[3], ...(D.extra || []).map(p => p[1])); let off = 0;
    const from = rim && s.grid.overlap ? 2 * (D.cy - rim + low - hw * 0.045) - y : low; // The rim of the dish covers only the feet of the second line.
    if (shot) { off = shoot(x, s, c.photo, img, W, H, from, y); shades(x, s, W, H, low * 0.72, y); }
    set(P.top, P.big);
    if (shot && s.grid.overlap && D.plate) {
      const [cx, cy, rx, ry, rot] = D.plate; x.save(); x.beginPath(); x.ellipse(cx, cy - off, rx, ry, rot, 0, TAU); if (D.extra) { D.extra.forEach(([p, q], i) => i ? x.lineTo(p, q - off) : x.moveTo(p, q - off)); x.closePath(); }
      x.clip('nonzero'); shoot(x, s, c.photo, img, W, H, from, y); shades(x, s, W, H, low * 0.72, y); x.restore();
    }
    info?.draw(y);
  }

  /* ---- lists: menu and prices ---- */
  // Names, notes and prices stand in columns, each with its own left edge. The title is on top, the list stands on the bottom margin.
  function listing(x, s, o) {
    const P = page(x, s, o.id, o.bg), { V, W, m, w, ink: col, big, g } = P, [h1, t1] = scaleOf(s), gap = P.loose, R = m + w, px = P.col(3), rows = o.sections.flatMap(q => q[1]), three = o.days && rows.some(i => i[1]), side = V.side && !o.days, x0 = side ? P.col(1) : m, dx = P.col(1), foot = V.head === 'top';
    const lw = W * s.grid.logoSize / 100 * (V.mast ? 1 : 0.8), sign = mark(x, P, lw, V.mast ? col : big), [tw, th] = V.title; K.setFont(x, V.font, 100); const word = cased(s, o.title), natural = x.measureText(word).width / 100 + typeHead(s, V, 1).track * word.length, z0 = Math.min(w / natural, Math.min(w * tw / natural, W * th / K.capOf(x, V.font, 1)) * h1);
    const title = { h: K.text(x, word, { ...typeHead(s, V, z0, big), y: 0, x: m, dry: 1 }), low: /[gp]/.test(word) ? z0 * K.DROP * 0.6 : 0, draw: y => K.text(x, word, { ...typeHead(s, V, z0, big), y, x: m }) }, intro = o.intro && details(x, s, P, [o.intro], t1), line = V.mast || V.frame ? bar(x, P, V.mast ? 7 : 2) : null;
    const head = foot ? [title, intro] : [sign, line, title, intro], note = fine(x, s, P, o.note), end = [note, foot && sign], stop = P.end - tall(end, g), y0 = P.top + tall(head, g * 1.1);
    const hang = (z, k, y, dry) => {
      K.setFont(x, TEXT, z); const cap = K.capOf(x, TEXT, z), step = z * (0.75 + 0.95 * gap) * k * airy(s); let first = true;
      for (const [t, items] of o.sections) {
        if (!first) y += z * (V.lines === 'none' || V.lines === 'row' ? 2.7 : 1.6) * gap * k; const zt = z * (V.say === 'caps' ? 0.8 : 1.75), sect = t && V.lines !== 'none' && V.lines !== 'row'; if (sect) { if (!dry) rule(x, m, y, w, V.lines === 'bold' ? 5 : 2, col); y += z * 1.3; }
        if (t) { const f = q => V.say === 'caps' ? caps(x, s, t, { ...q, size: zt, color: col }) : K.text(x, cased(s, t), { ...typeHead(s, V, zt, big), ...q }); const c = V.say === 'caps' ? K.capOf(x, TEXT, zt) : K.capOf(x, V.font, zt); if (side) f({ x: m, y: y + Math.max(cap, c), from: 'bottom', dry }); else { f({ x: m, y: y + c, from: 'bottom', dry }); y += c + z * 1.35; } if (side) y += Math.max(0, c - cap); }
        items.forEach(([n, d, p], i) => {
          if (i || (o.days && !t)) { if (V.lines !== 'none' && (V.lines === 'row' || o.days)) { if (!dry) rule(x, x0, y, R - x0, 2, col, 0.45); y += step * 0.62; } }
          const base = y + cap, max = (three ? dx : px) - x0 - P.gutter * 0.6; y += body(x, s, n, { dry, x: x0, y, size: z, color: col, max }); if (three && d) body(x, s, d, { dry, x: dx, y: base, from: 'bottom', size: z, color: col }); if (p) body(x, s, nice(p), { dry, x: px, y: base, from: 'bottom', size: z, color: col });
          if (!three && d) { const e = z * 0.78, dc = K.capOf(x, TEXT, e); x.globalAlpha = 0.76; y += e * 1.36 - dc; y += body(x, s, d, { dry, x: x0, y, size: e, color: col, max, lh: 1.3 }); x.globalAlpha = 1; }
          if (i < items.length - 1) y += V.lines === 'row' || (o.days && V.lines !== 'none') ? step * 0.62 : step;
        }); first = false;
      } return y;
    };
    const free = stop - (end.some(Boolean) ? g * 1.4 : 0) - y0 - g * 1.4, high = (z, k) => hang(z, k, 0, 1), fits = z => { K.setFont(x, TEXT, z); const wide = n => Math.max(0, ...rows.map(i => x.measureText(nice(i[n])).width)); return wide(2) <= P.c && (!three || (wide(0) <= P.c && wide(1) <= P.span(2))); }; let z = W * 0.0345 * t1 * (V.small || 1), k = o.days ? 1.35 : 1; while (z > 25 && (high(z, k) > free || !fits(z))) z -= 0.5; while (k > 0.5 && high(z, k) > free) k -= 0.05; while (z > 14 && high(z, k) > free) z -= 0.5;
    down(P.top, head, g * 1.1); hang(z, k, y0 + g * 1.4 + Math.max(0, free - high(z, k)), 0); down(stop, end, g);
  }

  /* ---- the materials ---- */
  const A4 = { group: 'print', format: 'A4, 210 × 297 mm', W: 1240, H: 1754 }, STORY = { group: 'digital', format: 'Story, 1080 × 1920', W: 1080, H: 1920 }, week = c => `${c.word}\nof the week`;
  const MATERIALS = {
    notice: { ...A4, title: 'Poster', view: 'poster', draw: (x, s, c, im, bg) => poster(x, s, { id: 'notice', bg, shot: c.notice.photo, img: im[c.notice.photo], head: c.notice.head, list: [c.notice.body], small: c.notice.small, sign: true, sub: true }) },
    dishA4: { ...A4, title: 'Dish of the week', view: 'dishA4', draw: (x, s, c, im, bg) => poster(x, s, { id: 'dishA4', bg, shot: c.dish.photo, img: im[c.dish.photo], head: week(c.dish), whole: true, k: 0.92, list: [c.dish.name, nice(c.dish.price)], lead: true, sign: true }) },
    eventA4: { ...A4, title: 'Event', view: 'eventA4', draw: (x, s, c, im, bg) => poster(x, s, { id: 'eventA4', bg, shot: c.event.photo, img: im[c.event.photo], head: c.event.title, k: 0.92, list: [c.event.date, c.event.time, c.event.place], sign: true }) },
    menu: { ...A4, title: 'Menu', view: 'menu', draw: (x, s, c, im, bg) => listing(x, s, { id: 'menu', bg, title: 'menu', sections: c.menu.sections, note: c.menu.note }) },
    price: { ...A4, title: 'Coworking prices', view: 'price', draw: (x, s, c, im, bg) => listing(x, s, { id: 'price', bg, title: 'co-working', intro: c.price.intro, sections: [['', c.price.items]], note: c.price.note, days: true }) },
    dish: { group: 'digital', title: 'Post', view: 'post', format: 'Post, 1080 × 1350', W: 1080, H: 1350, draw: (x, s, c, im, bg) => voice(s) === VOICES.classic ? lockup(x, s, c.dish, im[c.dish.photo], bg) : poster(x, s, { id: 'dish', bg, shot: c.dish.photo, img: im[c.dish.photo], head: week(c.dish), whole: true, k: 0.9, list: [c.dish.name, nice(c.dish.price)], lead: true, sign: bg !== 'photo' }) },
    story: { ...STORY, title: 'Dish story', view: 'story', draw: (x, s, c, im, bg, kind = s.story) => poster(x, s, { id: 'story', bg, shot: c.story.photo, img: im[c.story.photo], head: c.story.name, k: 0.78, sign: kind === 'B', at: kind === 'C' ? 'top' : 'low' }) },
    event: { ...STORY, title: 'Announcement', view: 'event', draw: (x, s, c, im, bg) => poster(x, s, { id: 'event', bg, shot: c.event.photo, img: im[c.event.photo], head: c.event.title, list: [c.event.date, c.event.time, c.event.place], sign: true }) }
  };
  const LIST = Object.keys(MATERIALS); Object.defineProperty(MATERIALS, 'tile', { value: { group: 'digital', W: 1080, H: 1440 } }); // The tile is not a material of its own.

  // One post of the profile grid, 3:4.
  function tile(x, s, F, c, im) {
    if (F.t === 'dish') s = worn(s, 'dish'); s = worn(s, 'tile');
    const { W, H } = MATERIALS.tile; if (F.t === 'photo') return Engine.photo(x, s, im[F.img], 0, 0, W, H, { fy: PHOTOS[F.img].fy ?? 0.5 });
    if (F.t === 'logo') { const P = page(x, s, 'tile', F.bg), V = P.V; return void (V.mast ? seal(x, W / 2, H / 2, W * 0.33, P.big) : logo(x, W * 0.17, H / 2 - W * 0.12, W * 0.66, P.big, true)); }
    if (F.t === 'dish') return poster(x, s, { id: 'tile', bg: 'photo', shot: c.dish.photo, img: im[c.dish.photo], head: week(c.dish), whole: true, k: 0.9, list: [c.dish.name, nice(c.dish.price)], lead: true });
    const [n, , p] = c.price.items[0] || ['', '', '']; poster(x, s, { id: 'tile', bg: F.bg, ...(F.t === 'words' ? { head: c.notice.head, k: 1.1 } : F.t === 'event' ? { head: c.event.title, list: [c.event.date, c.event.time] } : { head: 'Co-working', list: [n, nice(p)] }) });
  }
  function render(canvas, id, style, content, images, pxWidth, kind, guides) {
    style = worn(style, id);
    const M = MATERIALS[id], bg = bgOf(style, id); Engine.custom(canvas, M.W, M.H, pxWidth, x => { M.draw(x, style, content, images, bg, kind); if (guides) columns(x, style, id, bg); });
  }
  Object.assign(Engine, { MATERIALS, LIST, VOICES, GROUPS, worn, bgOf, box, tile, render });
})();
