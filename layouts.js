// Four more compositions. Each redraws every material with the same logo, fonts, texts and photos.
// air: whole photos and stepped capitals. blocks: two shifted rectangles. press: paper, one axis, lines set to one width, a seal. label: a framed label with cells.
(() => {
  const K = Engine.kit, { photo, ground, logo, ink, SAFE_TOP, SAFE_BOTTOM } = Engine, { BLOCK, HEAVY, TEXT, head, body, fit, nice, cased, scaleOf } = K, TAU = Math.PI * 2;
  const side = (s, W, k = 1.2, min = 5) => W * Math.max(s.grid.margin * k, min) / 100, logoW = (s, W, k = 1) => W * s.grid.logoSize / 100 * k, up = t => t.toUpperCase();
  // The first of the wanted colours that reads on this background.
  const pick = (s, bg, want, min = 3) => { const k = want.find(r => r !== bg && Color.contrast(s.colors[r], s.colors[bg]) >= min && !s.pairsOff[bg + '/' + r]); return k ? s.colors[k] : ink(s, bg, min < 4.5); };
  const small = (x, s, t, o) => K.text(x, up(t), { lh: 1.55, balance: 1, ...o, track: (o.track ?? 0.14) + s.type.textTrack / 100 }); // Spaced capitals in Arial.
  const rule = (x, a, b, w, h, c, alpha = 1) => { x.globalAlpha = alpha; x.fillStyle = c; x.fillRect(a, b, w, h); x.globalAlpha = 1; };
  const shrink = (size, h, max) => { let z = size; while (z > 20 && h(z) > max) z *= 0.96; return z; };
  const week = (s, c) => [c.word, 'of the', 'week'].map(up);

  /* ---- paper ---- */
  let grain;
  function sheet() {
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data; let seed = 7;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, laid = Array.from({ length: n }, () => r() - 0.5), v = new Float32Array(n * n), soft = (i, j) => v[(j & 511) * n + (i & 511)];
    for (let i = 0; i < v.length; i++) v[i] = r() - 0.5;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let q = 0; for (let k = -4; k <= 4; k++) q += soft(i + k, j); const p = (j * n + i) * 4; d[p] = d[p + 1] = d[p + 2] = 128 + q * 34 + laid[j] * 20 + soft(i, j) * 26; d[p + 3] = 255; } // Fibres run along the sheet.
    x.putImageData(im, 0, 0); return c;
  }
  function paper(x, s, a, b, w, h) { if (!(s.art.paper > 0)) return; grain ||= sheet(); x.save(); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = s.art.paper / 100; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(a, b, w, h); x.restore(); }
  function field(x, s, bg, W, H) { ground(x, s, bg, W, H); paper(x, s, 0, 0, W, H); }
  const flat = (x, s, bg, a, b, w, h) => { x.fillStyle = s.colors[bg]; x.fillRect(a, b, w, h); paper(x, s, a, b, w, h); };
  const dim = (x, s, W, H, k) => { x.fillStyle = `rgba(0,0,0,${k * s.art.tint / 85})`; x.fillRect(0, 0, W, H); };

  /* ---- shared parts ---- */
  // Items with a price. Returns the last baseline.
  function list(x, s, items, o) {
    const { z, color, w } = o, cap = K.capOf(x, TEXT, z), g = s.grid.gap; let y = o.y + cap;
    items.forEach(([n, d, p], i) => { K.setFont(x, TEXT, z); const pw = p ? x.measureText(p).width : 0, at = y; y += body(x, s, n, { dry: o.dry, x: o.x, y: y - cap, size: z, color, max: w - pw - z }) - cap; if (p) body(x, s, nice(p), { dry: o.dry, x: o.x + w, align: 'right', y: at, from: 'bottom', size: z, color });
      if (d) { const e = z * 0.76, dc = K.capOf(x, TEXT, e); x.globalAlpha = 0.75; y += e * 1.36; y += body(x, s, d, { dry: o.dry, x: o.x, y: y - dc, size: e, color, max: w - z, lh: 1.3 }) - dc; x.globalAlpha = 1; } if (i < items.length - 1) y += z * s.type.textLh * (0.66 + 0.6 * g); });
    return y;
  }
  // The largest size, up to z, at which no name breaks into two lines.
  const oneLine = (x, sets, z) => { let k = z; for (const [items, w] of sets) for (const [n, , p] of items) { K.setFont(x, TEXT, 100); const t = (x.measureText(n).width + x.measureText(p || '').width) / 100 + 1.3; k = Math.min(k, w / t); } return Math.max(k, 25, z * 0.72); };
  // Name, days and price on one baseline with a thin rule above each row.
  function table(x, s, items, o) {
    const { z, color, w } = o, row = z * (1.5 + 0.95 * s.grid.gap) * (o.k || 1), cap = K.capOf(x, TEXT, z); let y = o.y + (row + cap) / 2;
    for (const [n, d, p] of items) { rule(x, o.x, y - (row + cap) / 2, w, 2, color, 0.45); body(x, s, n, { x: o.x, y, from: 'bottom', size: z, color }); if (d) body(x, s, d, { x: o.x + w * 0.42, y, from: 'bottom', size: z, color }); body(x, s, nice(p), { x: o.x + w, align: 'right', y, from: 'bottom', size: z, color }); y += row; }
    rule(x, o.x, y - (row + cap) / 2, w, 2, color, 0.45); return y - (row + cap) / 2;
  }
  // Lines of any length, each set to the same width. Dry gives the height.
  function stack(x, lines, px, y, w, color, gap, dry) { let h = 0; lines.forEach((l, i) => { if (i) h += gap; h += fit(x, l.t, px, dry ? -9e4 : y + h, w, dry ? 'transparent' : color, l.f || BLOCK); }); return h; }
  function story(x, s, c, W, H, img, layout, name) {
    layout ||= s.story; photo(x, s, img, 0, 0, W, H, { top: 0 }); const m = side(s, W, 1, 6), bottom = H - SAFE_BOTTOM, lw = logoW(s, W, 0.9), low = layout === 'B' ? bottom - lw * 0.231 - m : bottom, col = layout === 'C' ? 'main' : 'dark', h = name(low, m, true, layout);
    if (layout === 'C') K.tint(x, s, W, low - h - 480, low - h + 60, s.colors.main, 1); else { K.tint(x, s, W, H * 0.45, H, '#000000', 0.68); K.shadeTop(x, s, W, 500); }
    if (layout === 'C') paper(x, s, 0, low - h - 60, W, H); name(low, m, false, layout); if (layout === 'B') logo(x, (W - lw) / 2, bottom - lw * 0.231, lw, s.colors.light); return col;
  }

  /* ---- 1. air ---- */
  // Capitals in steps: slightly in, far right, back to the left.
  function steps(x, s, lines, o) {
    const T = { font: BLOCK, color: o.color, track: s.type.headTrack / 100, word: s.type.headWord / 100 }; lines = lines.map(l => cased(s, l)); K.setFont(x, BLOCK, 100); const wide = Math.max(...lines.map(l => x.measureText(l).width + Math.max(0, s.type.headTrack) * l.length)), size = Math.min(o.size, o.w * (lines.length > 1 ? 0.84 : 1) / wide * 100), cap = K.capOf(x, BLOCK, size), lh = Math.max(cap * 1.08, size * s.type.headLh * 0.98), h = cap + lh * (lines.length - 1), top = o.from === 'bottom' ? o.y - h : o.y;
    if (!o.dry) lines.forEach((l, i) => { const at = lines.length === 1 ? 0 : i === lines.length - 1 && lines.length > 2 ? 0 : i % 2 ? 2 : lines.length > 2 ? 1 : 0; const w = K.text(x, l, { ...T, size, dry: 1, x: 0, y: 0 }) && (K.setFont(x, BLOCK, size), x.measureText(l).width); K.text(x, l, { ...T, size, y: top + lh * i + cap, from: 'bottom', x: at === 2 ? o.x + o.w : at === 1 ? o.x + (o.w - w) * 0.28 : o.x, align: at === 2 ? 'right' : 'left' }); });
    return h;
  }
  const parts = (x, t, n = 3) => { const w = t.split(' ').filter(Boolean); if (w.length <= n) return w; K.setFont(x, BLOCK, 100); for (let m = 200; ; m += 20) { const l = K.wrap(x, t, m, 0); if (l.length <= n) return l; } };
  // Photo in the corner, logo beside it: the head of every one-colour sheet here.
  function corner(x, s, img, m, y, pw, ph, W, color, o) { photo(x, s, img, m, y, pw, ph, o); const free = W - 2 * m - pw - m * 0.9, lw = Math.min(free, logoW(s, W)); logo(x, W - m - lw, y, lw, color, true); }
  const air = {
    dish(x, s, c, W, H, img) {
      const m = side(s, W, 1), w = W - 2 * m, [h1, t1] = scaleOf(s, 'dish'), col = pick(s, 'dark', ['accent', 'light']), z = 40 * t1; photo(x, s, img, 0, 0, W, H, { top: Engine.PHOTOS[c.photo].top }); K.shadeTop(x, s, W, H * 0.5); K.tint(x, s, W, H * 0.52, H, '#000000', 0.8);
      const hw = Math.min(1, 0.68 * h1) * w, line = s.colors.light, cap = K.capOf(x, TEXT, z); fit(x, up(c.word), m, m, hw, col);
      body(x, s, c.name, { x: m, y: H - m, from: 'bottom', size: z, color: line, max: w * 0.7 }); if (c.price) body(x, s, nice(c.price), { x: W - m, align: 'right', y: H - m, from: 'bottom', size: z, color: line });
      const nh = body(x, s, c.name, { dry: 1, x: m, y: 0, size: z, color: line, max: w * 0.7 }) || cap, k = fit(x, 'OF THE WEEK', 0, -9e4, hw, 'transparent'); fit(x, 'OF THE WEEK', W - m - hw, H - m - nh - m * 0.75 * s.grid.gap - k, hw, col);
    },
    story: (x, s, c, W, H, img, layout) => { const [h1] = scaleOf(s, 'story'); story(x, s, c, W, H, img, layout, (y, m, dry, l) => steps(x, s, parts(x, c.name), { x: m, w: W - 2 * m, y, from: 'bottom', size: 190 * h1, dry, color: l === 'C' ? pick(s, 'main', ['accent', 'light']) : s.colors.accent })); },
    event(x, s, c, W, H, img) {
      const m = side(s, W, 1.1, 5.5), [h1, t1] = scaleOf(s, 'event'), end = H - SAFE_BOTTOM, col = pick(s, 'second', ['dark', 'light'], 4.5), w = W - 2 * m; field(x, s, 'second', W, H);
      const D = { x: m, y: end, from: 'bottom', size: 42 * t1, color: col, max: w }, dt = [[c.date, c.time].filter(Boolean).join(', '), c.place].filter(Boolean).join('\n'), dh = body(x, s, dt, { ...D, dry: 1 }), T = { x: m, w, y: end - dh - m * 1.1 * s.grid.gap, from: 'bottom', size: 230 * h1, color: col }, th = steps(x, s, parts(x, c.title), { ...T, dry: 1 });
      const ph = Math.max(200, Math.min(T.y - th - m * 1.3 - SAFE_TOP, H * s.grid.photo / 100 * 0.62)), pw = Math.min(w * 0.6, ph * 0.86); corner(x, s, img, m, SAFE_TOP, pw, ph, W, col, { fy: 0.45 }); steps(x, s, parts(x, c.title), T); body(x, s, dt, D);
    },
    notice(x, s, c, W, H, _, __, images) {
      const m = side(s, W, 1.4), [h1, t1] = scaleOf(s, 'notice'), w = W - 2 * m, col = pick(s, 'dark', ['accent', 'light']), L = s.colors.light, lw = logoW(s, W, 0.8); photo(x, s, images?.icedlatte, 0, 0, W, H, { fy: 0.6 }); dim(x, s, W, H, 0.3); K.tint(x, s, W, H * 0.5, H, '#000000', 0.7);
      logo(x, (W - lw) / 2, H - m - lw * 0.231, lw, L); let y = H - m - lw * 0.231 - m; const S = { x: W / 2, align: 'center', color: L, from: 'bottom', balance: 1 };
      if (c.small) { y -= body(x, s, c.small, { ...S, y, size: 27 * t1, max: w * 0.8 }) + 62 * t1; } if (c.body) y -= body(x, s, c.body, { ...S, y, size: 46 * t1, max: w * 0.86 }) + m * 1.2;
      const ls = parts(x, c.head).map(l => cased(s, l)); K.setFont(x, BLOCK, 100); const z = Math.min(360 * h1, w / Math.max(...ls.map(l => x.measureText(l).width)) * 100, (y - m) / ls.length * 1.1), cap = K.capOf(x, BLOCK, z), gap = ls.length > 1 ? Math.min((y - m - cap * ls.length) / (ls.length - 1), cap * 1.1) : 0;
      ls.forEach((l, i) => K.text(x, l, { font: BLOCK, size: z, color: col, x: W / 2, align: 'center', y: m + i * (cap + gap) + cap, from: 'bottom', track: s.type.headTrack / 100, word: s.type.headWord / 100 }));
    },
    menu(x, s, c, W, H) {
      const m = side(s, W, 1.4), w = W - 2 * m, [h1, t1] = scaleOf(s, 'menu'), col = ink(s, 'light', false), hot = pick(s, 'main', ['accent', 'light']), hi = pick(s, 'light', ['second', 'main', 'dark'], 2.6), lw = logoW(s, W, 0.7); field(x, s, 'light', W, H);
      const hw = Math.min(1, h1) * w, mh = fit(x, 'MENU', 0, -9e4, hw, 'transparent'), band = m * 2.2 + lw * 0.231 + mh; x.save(); x.beginPath(); x.rect(0, 0, W, band); x.clip(); field(x, s, 'main', W, band); x.restore(); logo(x, m, m, lw, hot); fit(x, 'MENU', m, band - m * 0.6 - mh, hw, hot);
      const [a, b] = c.sections, top = band + m, cw = b ? w * 0.6 : w, tz = 74 * t1, draw = (z, dry) => { let e = 0; [[a, m, cw], b && [b, m + w * 0.68, w * 0.32]].filter(v => v && v[0]).forEach(([[t, it], lx, lw2]) => { const h = head(x, s, t, { dry, x: lx, y: top, size: z * 1.9, color: hi }); e = Math.max(e, list(x, s, it, { dry, x: lx, y: top + h + z * 1.3, w: lw2, z, color: col })); }); return e; };
      const z = shrink(oneLine(x, [[a?.[1] || [], cw], [b?.[1] || [], w * 0.32]], Math.min(37 * t1, tz)), v => draw(v, 1), H - m * 1.8); draw(z); body(x, s, c.note, { x: m, y: H - m, from: 'bottom', size: 25, color: col, max: w });
    },
    price(x, s, c, W, H, _, __, images) {
      const m = side(s, W, 1.4), w = W - 2 * m, [h1, t1] = scaleOf(s, 'price'), col = pick(s, 'second', ['dark', 'light'], 4.5); field(x, s, 'second', W, H); const ph = H * 0.29; corner(x, s, images?.cappuccino, m, m, w * 0.5, ph, W, col, { fy: 0.5 });
      let y = m + ph + m * 0.9; y += steps(x, s, ['Co-', 'Working'], { x: m, w, y, size: 250 * h1, color: col }) + m * 0.8; y += body(x, s, c.intro, { x: m, y, size: 48 * t1, color: col, max: w }) + m * 0.8; table(x, s, c.items, { x: m, y, w, z: 36 * t1, color: col }); if (c.note) body(x, s, c.note, { x: m, y: H - m, from: 'bottom', size: 25, color: col, max: w });
    },
    banner(x, s, c, W, H, img) {
      const m = side(s, W, 0.8, 3), [h1, t1] = scaleOf(s, 'banner'), L = s.colors.light, lw = logoW(s, W, 0.6), col = pick(s, 'dark', ['accent', 'light']); photo(x, s, img, 0, 0, W, H, { fy: 0.56 }); dim(x, s, W, H, 0.22); K.tint(x, s, W, H * 0.4, H, '#000000', 0.6); logo(x, W - m - lw, m, lw, L);
      const z = 34 * t1; body(x, s, [c.name, nice(c.price)].filter(Boolean).join('\n'), { x: W - m, align: 'right', y: H - m, from: 'bottom', size: z, color: L, max: W * 0.3, balance: 1 }); steps(x, s, week(s, c), { x: m, w: W * 0.6, y: H - m, from: 'bottom', size: 330 * h1, color: col });
    },
    tile(x, s, F, c, W, H) { const m = 76, w = W - 2 * m, big = pick(s, F.bg, ['accent', 'dark', 'light']), col = ink(s, F.bg, false); field(x, s, F.bg, W, H);
      if (F.t === 'logo') logo(x, W * 0.17, H / 2 - W * 0.124, W * 0.66, big, true); if (F.t === 'words') steps(x, s, parts(x, c.notice.head), { x: m, w, y: H - m, from: 'bottom', size: 340, color: big });
      if (F.t === 'event') { steps(x, s, parts(x, c.event.title), { x: m, w, y: m, size: 300, color: big }); body(x, s, [c.event.date, c.event.time].filter(Boolean).join('\n'), { x: m, y: H - m, from: 'bottom', size: 58, color: col }); }
      if (F.t === 'pass') { const [n, , p] = c.price.items[0] || ['', '', '']; steps(x, s, ['Co-', 'Working'], { x: m, w, y: m, size: 260, color: big }); body(x, s, [n, nice(p)].filter(Boolean).join('\n'), { x: m, y: H - m, from: 'bottom', size: 90, color: col }); } }
  };

  /* ---- 2. blocks ---- */
  const wide = (x, s, t, o) => K.text(x, cased(s, t), { font: BLOCK, lh: s.type.headLh * 1.12, balance: 1, ...o, track: 0.045 + s.type.headTrack / 100, word: s.type.headWord / 100 }); // Capitals with air, as on a sign.
  const halves = (x, t) => { const l = parts(x, t, 2); return l.length > 1 ? l : [l[0] || '', '']; };
  const sized = (x, s, lines, w) => { K.setFont(x, BLOCK, 100); return w / Math.max(...lines.map(l => { l = cased(s, l); return x.measureText(l).width + (4.5 + s.type.headTrack) * l.length; })) * 100; };
  // Photo high on the left, colour low on the right, paper in the two corners between them.
  function pair(x, s, c, W, H, img, id) {
    const m = side(s, W, 1, 4) * (W > H ? 0.72 : 1), [h1, t1] = scaleOf(s, id), px = Math.round(W * s.grid.photo / 100), cut = Math.round(H * (W > H ? 0.26 : 0.24)), big = pick(s, 'main', ['light', 'dark']), col = pick(s, 'light', ['main', 'dark'], 4.5), P = Engine.PHOTOS[c.photo]; field(x, s, 'light', W, H);
    photo(x, s, img, 0, 0, px, H - cut, { fy: W > H ? 0.6 : P.fy ?? 0.72 }); flat(x, s, 'main', px, cut, W - px, H - cut); const bw = W - px - 2 * m, ls = week(s, c), z = Math.min(sized(x, s, ls, bw * Math.min(1, h1)), (H - cut - 2 * m) / 3.1); ls.forEach((l, i) => wide(x, s, l, { x: px + m, y: H - m - (2 - i) * z * s.type.headLh * 1.12, from: 'bottom', size: z, color: big }));
    const lw = Math.min(bw, logoW(s, W, W > H ? 0.7 : 1)); logo(x, W - m - lw, m, lw, col); const N = { x: m, color: col, max: px - 2 * m }; const pz = (W > H ? 30 : 36) * t1;
    wide(x, s, c.name, { ...N, y: H - cut + m * 0.8 * s.grid.gap, size: (W > H ? 40 : 46) * t1 }); if (c.price) small(x, s, nice(c.price), { ...N, y: H - m, from: 'bottom', size: pz * 0.8 });
  }
  const blocks = {
    dish: (x, s, c, W, H, img) => pair(x, s, c, W, H, img, 'dish'), banner: (x, s, c, W, H, img) => pair(x, s, c, W, H, img, 'banner'),
    story: (x, s, c, W, H, img, layout) => { const [h1] = scaleOf(s, 'story'); story(x, s, c, W, H, img, layout, (y, m, dry, l) => { const ls = halves(x, c.name).filter(Boolean), z = Math.min(120 * h1, sized(x, s, ls, W - 2 * m)), color = l === 'C' ? pick(s, 'main', ['light', 'dark']) : s.colors.light, o = { size: z, color, from: 'bottom', dry }, step = z * s.type.headLh * 1.12; if (ls[1]) wide(x, s, ls[1], { ...o, x: W - m, align: 'right', y }); return step + wide(x, s, ls[0], { ...o, x: m, y: ls[1] ? y - step : y }); }); },
    event(x, s, c, W, H, img) {
      const m = side(s, W, 1.1, 5.5), [h1, t1] = scaleOf(s, 'event'), big = pick(s, 'main', ['light', 'dark']), col = pick(s, 'light', ['main', 'dark'], 4.5), q = Math.round(W * 0.27), y = Math.round(H * s.grid.photo / 100 * 0.84), end = H - SAFE_BOTTOM; field(x, s, 'light', W, H); photo(x, s, img, 0, 0, W - q, y, { fy: 0.45 }); flat(x, s, 'main', q, y, W - q, H - y);
      const lw = Math.min(q - m * 0.9, logoW(s, W)); logo(x, W - q / 2 - lw / 2, SAFE_TOP, lw, col); const bw = W - q - m * 1.9, D = { x: q + m, size: 33 * t1, color: ink(s, 'main', false), max: bw, balance: 0 }, dt = [c.date, c.time, c.place].filter(Boolean).join('\n'), dh = small(x, s, dt, { ...D, y: 0, dry: 1, track: 0.08 }), ls = parts(x, c.title, 3), z = Math.min(200 * h1, sized(x, s, ls, bw), (end - y - m * (1 + s.grid.gap) - dh) / ls.length);
      ls.forEach((l, i) => wide(x, s, l, { x: q + m, y: y + m * s.grid.gap + K.capOf(x, BLOCK, z) + i * z * s.type.headLh * 1.12, from: 'bottom', size: z, color: big })); small(x, s, dt, { ...D, y: end, from: 'bottom', track: 0.08 });
    },
    notice(x, s, c, W, H) {
      const m = side(s, W, 1.4), [h1, t1] = scaleOf(s, 'notice'), w = W - 2 * m, big = pick(s, 'main', ['light', 'dark']), col = ink(s, 'main', false); field(x, s, 'main', W, H); const [a, b] = halves(x, c.head), z = Math.min(270 * h1, sized(x, s, [a, b].filter(Boolean), w)); wide(x, s, a, { x: m, y: m, size: z, color: big }); if (b) wide(x, s, b, { x: W - m, align: 'right', y: H - m, from: 'bottom', size: z, color: big });
      const S = { x: W / 2, align: 'center', color: col }, sz = 41 * t1, h = c.body ? small(x, s, c.body, { ...S, y: 0, size: sz, max: w * 0.8, dry: 1 }) : 0; if (c.body) small(x, s, c.body, { ...S, y: H / 2 - h / 2, size: sz, max: w * 0.8 }); const lw = logoW(s, W, 0.6), free = H - m - (b ? K.capOf(x, BLOCK, z) + m : 0), left = b ? w - 100 * z / sized(x, s, [b], 100) - m * 0.8 : w;
      logo(x, m, (left < lw ? free : H - m) - lw * 0.231, lw, big); // Beside the last word, or above it when that word is long. if (c.small) small(x, s, c.small, { ...S, x: W - m, align: 'right', y: free, from: 'bottom', size: 19 * t1, max: w * 0.4 });
    },
    menu(x, s, c, W, H) {
      const m = side(s, W, 1.4), w = W - 2 * m, [h1, t1] = scaleOf(s, 'menu'), col = pick(s, 'light', ['main', 'dark'], 4.5), big = pick(s, 'main', ['light', 'dark']), band = Math.round(H * 0.235), lw = logoW(s, W, 0.85), half = W / 2, drop = band * 0.5; field(x, s, 'light', W, H); flat(x, s, 'main', 0, 0, half, band); flat(x, s, 'main', half, drop, half, band);
      logo(x, m, m, Math.min(lw, half - 2 * m), big); const z0 = Math.min(150 * h1, sized(x, s, ['Menu'], half - 2 * m)); wide(x, s, 'Menu', { x: W - m, align: 'right', y: drop + band - m, from: 'bottom', size: z0, color: big });
      const draw = (z, dry) => c.sections.reduce((y, [t, it], i) => { const lx = i % 2 ? half : m, cw = i % 2 ? half - m : w * 0.72, h = wide(x, s, t, { dry, x: lx, y, size: z * 1.5, color: col }); return list(x, s, it, { dry, x: lx, y: y + h + z * 1.25, w: cw, z, color: col }) + z * 2.2 * s.grid.gap; }, drop + band + m); draw(shrink(38 * t1, z => draw(z, 1), H - m * 2)); if (c.note) small(x, s, c.note, { x: m, y: H - m, from: 'bottom', size: 19, color: col, max: w });
    },
    price(x, s, c, W, H) {
      const m = side(s, W, 1.4), w = W - 2 * m, [h1, t1] = scaleOf(s, 'price'), col = pick(s, 'light', ['main', 'dark'], 4.5), big = pick(s, 'main', ['light', 'dark']), half = W / 2, bh = Math.round(H * 0.2), drop = bh / 2; field(x, s, 'light', W, H); flat(x, s, 'main', 0, 0, half, bh); flat(x, s, 'main', half, drop, half, bh); const z = Math.min(170 * h1, sized(x, s, ['Working'], half - 1.4 * m)); wide(x, s, 'Co-', { x: m, y: m, size: z, color: big }); wide(x, s, 'Working', { x: W - m * 0.7, align: 'right', y: drop + bh - m * 0.7, from: 'bottom', size: z, color: big });
      let y = drop + bh + m * 1.5; y += wide(x, s, c.intro, { x: m, y, size: 62 * t1, color: col, max: w }) + m; table(x, s, c.items, { x: m, y, w, z: 40 * t1, k: 1.15, color: col }); const lw = logoW(s, W, 0.6); logo(x, m, H - m - lw * 0.231, lw, col); if (c.note) small(x, s, c.note, { x: W - m, align: 'right', y: H - m, from: 'bottom', size: 19, color: col });
    },
    tile(x, s, F, c, W, H) { const m = 76, w = W - 2 * m, big = pick(s, F.bg, F.bg === 'light' ? ['main', 'dark'] : ['light', 'dark']), col = ink(s, F.bg, false); field(x, s, F.bg, W, H);
      if (F.t === 'logo') { const o = F.bg === 'light' ? 'main' : 'light', bw = W * 0.4, bh = H * 0.16; flat(x, s, o, W / 2 - bw, H / 2 - bh * 0.75, bw, bh); flat(x, s, o, W / 2, H / 2 - bh * 0.25, bw, bh); logo(x, W / 2 - bw * 0.88, H / 2 - bh * 0.25 - bw * 0.09, bw * 0.76, s.colors[F.bg]); small(x, s, 'cafe &\ncoworking', { x: W / 2 + bw / 2, align: 'center', y: H / 2 + bh * 0.25 - 34, size: 36, lh: 1.7, color: pick(s, o, [F.bg], 1) }); }
      const two = (t, z = 260) => { const [a, b] = halves(x, t), k = Math.min(z, sized(x, s, [a, b].filter(Boolean), w)); wide(x, s, a, { x: m, y: m, size: k, color: big }); if (b) wide(x, s, b, { x: W - m, align: 'right', y: H - m, from: 'bottom', size: k, color: big }); }; if (F.t === 'words') two(c.notice.head);
      if (F.t === 'event') { two(c.event.title); small(x, s, [c.event.date, c.event.time].filter(Boolean).join('\n'), { x: W / 2, align: 'center', y: H / 2 - 40, size: 40, color: col }); } if (F.t === 'pass') { const [n, , p] = c.price.items[0] || ['', '', '']; two('Co- working', 230); small(x, s, [n, nice(p)].filter(Boolean).join('\n'), { x: W / 2, align: 'center', y: H / 2 - 40, size: 44, color: col }); } }
  };

  /* ---- 3. press ---- */
  function arc(x, t, cx, cy, r, size, mid, inside, color, track = 0.12) { K.setFont(x, TEXT, size, 700); x.fillStyle = color; x.textBaseline = 'alphabetic'; const ch = [...t], ws = ch.map(c => x.measureText(c).width + size * track), dir = inside ? -1 : 1; let a = mid - dir * ws.reduce((p, q) => p + q, 0) / r / 2; ch.forEach((c, i) => { const h = ws[i] / r / 2; a += dir * h; x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.rotate(a + dir * Math.PI / 2); x.fillText(c, -(ws[i] - size * track) / 2, 0); x.restore(); a += dir * h; }); }
  function seal(x, s, cx, cy, r, color) { x.strokeStyle = color; [[r, 0.022], [r * 0.945, 0.009], [r * 0.64, 0.009]].forEach(([q, w]) => { x.lineWidth = r * w; x.beginPath(); x.arc(cx, cy, q, 0, TAU); x.stroke(); }); arc(x, 'CAFE & COWORKING', cx, cy, r * 0.725, r * 0.165, -Math.PI / 2, false, color); arc(x, 'AHANGAMA', cx, cy, r * 0.85, r * 0.165, Math.PI / 2, true, color); logo(x, cx - r * 0.5, cy - r * 0.115, r, color); }
  // Words spread over the full width, the logo between two such lines.
  const spread = (x, ws, px, y, w, size, color) => { K.setFont(x, TEXT, size, 700); const cap = K.capOf(x, TEXT, size); ws.forEach((t, i) => K.text(x, t, { size, weight: 700, color, track: 0.3, x: i === 0 ? px : i === ws.length - 1 ? px + w + size * 0.02 : px + w * i / (ws.length - 1), align: i === 0 ? 'left' : i === ws.length - 1 ? 'right' : 'center', y: y + cap, from: 'bottom' })); return cap; };
  function mast(x, s, px, y, w, color, z = w * 0.03) { const a = spread(x, ['CAFE', '&', 'COWORKING'], px, y, w, z, color), g = z * 0.75; logo(x, px, y + a + g, w, color); const y2 = y + a + g * 2 + w * 0.231; return y2 + spread(x, ['AHANGAMA', 'SRI LANKA'], px, y2, w, z, color) - y; }
  function scrawl(x, t, cx, cy, size, color, turn = -0.2) { if (!t) return; x.save(); x.translate(cx, cy); x.rotate(turn); K.text(x, t, { font: BLOCK, size, color, x: 0, y: K.capOf(x, BLOCK, size) / 2, from: 'bottom', align: 'center' }); x.restore(); }
  const lines = (x, t, n) => { K.setFont(x, TEXT, 100); const w = x.measureText(up(t)).width; let l; for (let m = w / n; ; m *= 1.04) { l = K.wrap(x, up(t), m, 0); if (l.length <= n) return l; } };
  const press = {
    dish(x, s, c, W, H, img) {
      const m = side(s, W, 1.1), w = W - 2 * m, [h1, t1] = scaleOf(s, 'dish'), col = pick(s, 'main', ['dark', 'light']), g = m * 0.42 * s.grid.gap; field(x, s, 'main', W, H); const top = m + spread(x, ['CAFE', '&', 'COWORKING'], m, m, w, 26, col) + m * 0.9;
      const hw = w * Math.min(1, h1), ls = [{ t: `${up(c.word)} OF THE WEEK` }], nh = stack(x, ls, 0, 0, hw, col, g, 1), nz = 34 * t1, N = { x: W / 2, align: 'center', size: nz, color: ink(s, 'main', false), max: w, y: H - m, from: 'bottom', track: 0.12 }, sh = small(x, s, c.name, { ...N, dry: 1 }), y = H - m - sh - g * 1.4 - nh; stack(x, ls, (W - hw) / 2, y, hw, col, g); small(x, s, c.name, N);
      const ph = y - top - m * 0.9, pw = Math.min(w * 0.7, ph * 0.74); photo(x, s, img, (W - pw) / 2, top, pw, ph, { fy: 0.75 }); const r = logoW(s, W, 0.4); seal(x, s, (W - pw) / 2 - r * 0.2, top + ph * 0.5, r, col); scrawl(x, nice(c.price || ''), (W + pw) / 2 - W * 0.03, top + ph * 0.8, 104 * t1, s.colors.light);
    },
    story: (x, s, c, W, H, img, layout) => { const [h1] = scaleOf(s, 'story'); story(x, s, c, W, H, img, layout, (y, m, dry, l) => { const w = (W - 2 * m) * Math.min(1, 0.86 * h1), ls = lines(x, c.name, 3).map((t, i) => ({ t, f: i % 2 ? BLOCK : HEAVY })), g = m * 0.36, h = stack(x, ls, 0, 0, w, '#000', g, 1); if (!dry) stack(x, ls, (W - w) / 2, y - h, w, l === 'C' ? pick(s, 'main', ['dark', 'light']) : s.colors.light, g); return h; }); },
    event(x, s, c, W, H, img) {
      const m = side(s, W, 1.5, 7), w = W - 2 * m, [h1, t1] = scaleOf(s, 'event'), col = ink(s, 'light', false, 'dark'), hot = pick(s, 'light', ['accent', 'main'], 2.6), g = m * 0.3 * s.grid.gap, end = H - SAFE_BOTTOM; field(x, s, 'light', W, H); const mw = w * Math.min(1, s.grid.logoSize / 32), top = SAFE_TOP + mast(x, s, (W - mw) / 2, SAFE_TOP, mw, col) + m * 0.7;
      const D = { x: W / 2, align: 'center', size: 31 * t1, color: col, max: w, y: end, from: 'bottom', track: 0.12 }, dt = [[c.date, c.time].filter(Boolean).join('  '), c.place].filter(Boolean).join('\n'), dh = small(x, s, dt, { ...D, dry: 1 }), tw = w * Math.min(1, h1), ls = lines(x, c.title, 2).map((t, i) => ({ t: cased(s, t), f: i ? BLOCK : HEAVY })), th = stack(x, ls, 0, 0, tw, col, g, 1), y = end - dh - m * 0.6 - th; stack(x, ls, (W - tw) / 2, y, tw, col, g); small(x, s, dt, D);
      const ph = Math.max(120, Math.min(y - top - m * 0.7, H * s.grid.photo / 100 * 0.42)), pw = Math.min(w, ph * 1.25), py = top + (y - m * 0.7 - top - ph) / 2; photo(x, s, img, (W - pw) / 2, py, pw, ph, { fy: 0.45 }); scrawl(x, (c.date.match(/\d+/) || [''])[0], (W + pw) / 2 + W * 0.01, py + ph * 0.84, 210 * h1, hot);
    },
    notice(x, s, c, W, H) {
      const m = side(s, W, 1.6, 7), w = W - 2 * m, [h1, t1] = scaleOf(s, 'notice'), col = pick(s, 'main', ['dark', 'light']), g = m * 0.32 * s.grid.gap, r = logoW(s, W, 0.4); field(x, s, 'main', W, H); seal(x, s, W / 2, m + r, r, col); let hw = w * Math.min(1, h1), bw = w * Math.min(1, t1), y = m + r * 2 + m * 1.1; const A = lines(x, c.head, 2).map((t, i) => ({ t: cased(s, t), f: i ? HEAVY : BLOCK })), B = c.body ? lines(x, c.body, 4).map((t, i) => ({ t, f: i % 2 ? TEXT : BLOCK })) : [];
      // Everything has to end above the last line, so both blocks narrow together when the words are many.
      const room = H - m - 24 - m * 0.9 - (c.small ? 27 * t1 * 2.6 + m * 0.8 : 0) - y, tall = () => stack(x, A, 0, 0, hw, col, g, 1) + (B.length ? g * 1.3 + stack(x, B, 0, 0, bw, col, g, 1) : 0); while (tall() > room && hw > 200) { hw *= 0.98; bw *= 0.98; }
      y += stack(x, A, (W - hw) / 2, y, hw, col, g) + g * 1.3; if (B.length) y += stack(x, B, (W - bw) / 2, y, bw, col, g); y += m * 0.8;
      if (c.small) small(x, s, c.small, { x: W / 2, align: 'center', y, size: 27 * t1, color: ink(s, 'main', false), max: w * 0.7 }); spread(x, ['CAFE', '&', 'COWORKING'], m, H - m - 24, w, 30, col);
    },
    menu(x, s, c, W, H) {
      const m = side(s, W, 1.6, 7), w = W - 2 * m, [h1, t1] = scaleOf(s, 'menu'), col = ink(s, 'light', false, 'dark'), hot = pick(s, 'light', ['accent', 'main'], 2.6), mw = w * Math.min(1, s.grid.logoSize / 32); field(x, s, 'light', W, H); const top = m + mast(x, s, (W - mw) / 2, m, mw, col) + m * 0.95, lw = w * 0.8, lx = (W - lw) / 2;
      const draw = (z, dry) => { let y = top; for (const [t, it] of c.sections) { const zt = z * 1.9 * h1, cap = K.capOf(x, BLOCK, zt); K.text(x, up(t), { font: BLOCK, size: zt, x: W / 2, align: 'center', y: y + cap, from: 'bottom', color: hot, dry, track: 0.04 }); if (!dry) { K.setFont(x, BLOCK, zt); const tw = x.measureText(up(t)).width / 2 + z * 1.6; rule(x, m, y + cap / 2, W / 2 - tw - m, 2, col, 0.6); rule(x, W / 2 + tw, y + cap / 2, W / 2 - tw - m, 2, col, 0.6); } y = list(x, s, it, { dry, x: lx, y: y + cap + z * 1.4, w: lw, z, color: col }) + z * 1.8 * s.grid.gap; } return y; };
      const r = W * 0.085, z = shrink(37 * t1, v => draw(v, 1), H - m * 1.4 - r * 2 - 60); draw(z); seal(x, s, W / 2, H - m - r - (c.note ? 54 : 0), r, col); if (c.note) small(x, s, c.note, { x: W / 2, align: 'center', y: H - m, from: 'bottom', size: 19, color: col, max: w });
    },
    price(x, s, c, W, H) {
      const m = side(s, W, 1.6, 7), w = W - 2 * m, [h1, t1] = scaleOf(s, 'price'), col = pick(s, 'second', ['light', 'dark'], 4.5), g = m * 0.34 * s.grid.gap, hw = w * Math.min(1, h1), r = logoW(s, W, 0.36); field(x, s, 'second', W, H); let y = m + spread(x, ['CAFE', '&', 'COWORKING'], m, m, w, 30, col) + m * 0.8;
      y += stack(x, [{ t: 'CO-WORKING', f: HEAVY }, { t: cased(s, c.intro) }], (W - hw) / 2, y, hw, col, g) + m; table(x, s, c.items, { x: m, y, w, z: 40 * t1, k: 1.15, color: col }); seal(x, s, W / 2, H - m - r - (c.note ? 54 : 0), r, col); if (c.note) small(x, s, c.note, { x: W / 2, align: 'center', y: H - m, from: 'bottom', size: 19, color: col });
    },
    banner(x, s, c, W, H, img) {
      const [h1, t1] = scaleOf(s, 'banner'), e = side(s, W, 0.8, 3), cw = W * 0.4, a = (W - cw) / 2, m = cw * 0.09, w = cw - 2 * m, col = ink(s, 'light', false, 'dark'), hot = pick(s, 'light', ['accent', 'main'], 2.6); photo(x, s, img, 0, 0, W, H, { fy: 0.56 }); dim(x, s, W, H, 0.3); x.save(); x.shadowColor = '#0008'; x.shadowBlur = 50; x.fillStyle = s.colors.light; x.fillRect(a, e, cw, H - 2 * e); x.restore(); paper(x, s, a, e, cw, H - 2 * e);
      const mw = w * Math.min(1, s.grid.logoSize / 32), y0 = e + m; mast(x, s, (W - mw) / 2, y0, mw, col); const N = { x: W / 2, align: 'center', size: 25 * t1, color: col, max: w * 0.9, y: H - e - m, from: 'bottom', track: 0.12 }, nh = small(x, s, c.name, { ...N, dry: 1 }), hw = w * Math.min(1, h1), ls = [{ t: up(c.word), f: HEAVY }, { t: 'OF THE WEEK' }], hh = stack(x, ls, 0, 0, hw, col, 12 * s.grid.gap, 1), y = H - e - m - nh - 26 - hh; stack(x, ls, (W - hw) / 2, y, hw, col, 12 * s.grid.gap); small(x, s, c.name, N); scrawl(x, nice(c.price || ''), a + cw - m * 2.3, y - 58, 76 * t1, hot);
    },
    tile(x, s, F, c, W, H) { const m = 84, w = W - 2 * m, col = F.bg === 'light' ? ink(s, 'light', true, 'dark') : pick(s, F.bg, F.bg === 'main' ? ['dark', 'light'] : ['light', 'dark']), g = 34; field(x, s, F.bg, W, H); if (F.t === 'logo') return seal(x, s, W / 2, H / 2, W * 0.33, col); const mid = l => { const h = stack(x, l, 0, 0, w, col, g, 1); stack(x, l, m, (H - h) / 2, w, col, g); };
      spread(x, ['CAFE', '&', 'COWORKING'], m, m, w, 34, col); spread(x, ['AHANGAMA', 'SRI LANKA'], m, H - m - 25, w, 34, col); if (F.t === 'words') mid(lines(x, c.notice.head, 2).map((t, i) => ({ t, f: i ? HEAVY : BLOCK }))); if (F.t === 'event') mid([...lines(x, c.event.title, 2).map((t, i) => ({ t, f: i ? BLOCK : HEAVY })), { t: up(c.event.date) }, { t: up(c.event.time), f: TEXT }]); if (F.t === 'pass') { const [n, , p] = c.price.items[0] || ['', '', '']; mid([{ t: 'CO-WORKING', f: HEAVY }, { t: up(n) }, { t: up(nice(p)), f: TEXT }].filter(l => l.t)); } }
  };

  /* ---- 4. label ---- */
  // A band of leaves with stepped corners and two hairlines inside. Returns the space left for the text.
  function frame(x, s, a, b, w, h, t, color, bg) {
    x.fillStyle = color; x.fillRect(a, b, w, h); x.fillStyle = s.colors[bg]; x.fillRect(a + t, b + t, w - 2 * t, h - 2 * t); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip();
    const leaf = (cx, cy, r) => { x.save(); x.translate(cx, cy); x.rotate(r); for (const d of [-1, 1]) { x.save(); x.rotate(d * 0.68); x.beginPath(); x.ellipse(0, -t * 0.27, t * 0.13, t * 0.29, 0, 0, TAU); x.fill(); x.restore(); } x.restore(); };
    const run = (len, put) => { const n = Math.max(2, Math.round((len - 2 * t) / (t * 0.62))), k = (len - 2 * t) / n; for (let i = 0; i < n; i++) put(t + k * (i + 0.72)); }; run(w, p => { leaf(a + p, b + t / 2, -Math.PI / 2); leaf(a + w - p, b + h - t / 2, Math.PI / 2); }); run(h, p => { leaf(a + t / 2, b + p, 0); leaf(a + w - t / 2, b + h - p, Math.PI); });
    for (const [p, q] of [[a, b], [a + w - t, b], [a, b + h - t], [a + w - t, b + h - t]]) { x.beginPath(); x.arc(p + t / 2, q + t / 2, t * 0.2, 0, TAU); x.fill(); } x.restore();
    x.strokeStyle = color; for (const [g, l] of [[t * 1.22, 2.4], [t * 1.42, 1.2]]) { x.lineWidth = l; x.strokeRect(a + g, b + g, w - 2 * g, h - 2 * g); } const i = t * 1.42; return [a + i, b + i, w - 2 * i, h - 2 * i];
  }
  const twin = (x, a, y, w, c) => { rule(x, a, y, w, 2.4, c); rule(x, a, y + 8, w, 1.2, c); };
  const center = (x, s, t, o) => K.text(x, cased(s, t), { font: BLOCK, lh: s.type.headLh * 1.1, balance: 1, align: 'center', ...o, track: 0.03 + s.type.headTrack / 100, word: s.type.headWord / 100 });
  const cells = (x, s, vals, a, y, w, h, z, color) => { rule(x, a, y, w, 2, color); const n = vals.length; vals.forEach((v, i) => { if (i) rule(x, a + w * v[1], y, 2, h, color); }); vals.forEach((v, i) => { const l = a + w * v[1], r = a + w * (vals[i + 1]?.[1] ?? 1), k = shrink(z, q => body(x, s, v[0], { size: q, max: r - l - z * 1.2, dry: 1, x: 0, y: 0, color }), h * 0.66), th = body(x, s, v[0], { size: k, max: r - l - z * 1.2, dry: 1, x: 0, y: 0, color, balance: 1 }); body(x, s, v[0], { size: k, max: r - l - z * 1.2, x: (l + r) / 2, align: 'center', y: y + (h - th) / 2, color, balance: 1 }); }); return n; };
  const label = {
    dish(x, s, c, W, H, img) {
      const m = side(s, W, 0.9, 3), [h1, t1] = scaleOf(s, 'dish'), col = pick(s, 'light', ['main', 'dark'], 4.5), t = 34; field(x, s, 'main', W, H); const [a, b, w, h] = frame(x, s, m, m, W - 2 * m, H - 2 * m, t, col, 'light'), p = 30 * s.grid.gap, hw = (w - 2 * p) * Math.min(1, h1), hh = fit(x, `${up(c.word)} OF THE WEEK`, a + (w - hw) / 2, b + p, hw, col), y = b + p * 2 + hh, ch = 118 * t1;
      twin(x, a, y, w, col); photo(x, s, img, a, y + 9, w, h - (y + 9 - b) - ch, { fy: Engine.PHOTOS[c.photo].fy ?? 0.72 }); cells(x, s, c.price ? [[c.name, 0], [nice(c.price), 0.68]] : [[c.name, 0]], a, b + h - ch, w, ch, 38 * t1, col); paper(x, s, m, m, W - 2 * m, y - m);
    },
    story: (x, s, c, W, H, img, layout) => { const [h1] = scaleOf(s, 'story'); story(x, s, c, W, H, img, layout, (y, m, dry, l) => { const w = W - 2 * m, color = l === 'C' ? pick(s, 'main', ['light', 'dark']) : s.colors.light, o = { x: W / 2, max: w * 0.9, y, from: 'bottom', size: 104 * h1, color, dry }, h = center(x, s, c.name, o); if (!dry) rule(x, W / 2 - 90, y - h - 64, 180, 3, color); return h + 64; }); },
    event(x, s, c, W, H, img) {
      const m = side(s, W, 1.2, 6), [h1, t1] = scaleOf(s, 'event'), col = pick(s, 'light', ['main', 'dark'], 4.5), y0 = SAFE_TOP - 24, end = H - SAFE_BOTTOM + 24; field(x, s, 'second', W, H); rule(x, 0, end + 70, W, 14, s.colors.accent); const [a, b, w, h] = frame(x, s, m, y0, W - 2 * m, end - y0, 36, col, 'light'), p = 40 * s.grid.gap, lw = Math.min(w - 2 * p, logoW(s, W, 1.3)); paper(x, s, m, y0, W - 2 * m, end - y0);
      logo(x, W / 2 - lw / 2, b + p, lw, col); let y = b + p * 2 + lw * 0.231; twin(x, a, y, w, col); y += p + 14; const ch = 120 * t1, D = { x: W / 2, y, size: 44 * t1, color: col, align: 'center' }; y += body(x, s, c.date, D) + 20; rule(x, W / 2 - w * 0.29, y, w * 0.58, 2, col, 0.7); y += p;
      const low = b + h - ch, T = { x: W / 2, max: w - 1.4 * p, y, color: col }; T.size = shrink(150 * h1, z => center(x, s, c.title, { ...T, size: z, dry: 1 }), low - y - p - 260); const th = center(x, s, c.title, { ...T, dry: 1 }); center(x, s, c.title, T); y += th + p; photo(x, s, img, a, Math.max(y, low - H * s.grid.photo / 100 * 0.62), w, low - Math.max(y, low - H * s.grid.photo / 100 * 0.62), { fy: 0.45 }); cells(x, s, [[c.time, 0], [c.place, 0.42]].filter(v => v[0]), a, low, w, ch, 34 * t1, col);
    },
    notice(x, s, c, W, H, _, __, images) {
      const m = side(s, W, 1.4), w = W - 2 * m, [h1, t1] = scaleOf(s, 'notice'), col = pick(s, 'light', ['main', 'dark'], 4.5); field(x, s, 'light', W, H); const big = s.grid.logoSize / 32, lw = big > 1 ? w + (W - w) * Math.min(1, (big - 1) / 0.875) : w * big; logo(x, (W - lw) / 2, m, lw, col); const top = m + lw * 0.231, fw = W * 0.27, fh = fw * 1.2; let y = H - m; const C = { x: W / 2, align: 'center', color: col, balance: 1, from: 'bottom' };
      if (c.small) y -= small(x, s, c.small, { ...C, y, size: 20 * t1, max: w * 0.7 }) + m * 0.8; const [a, b, iw, ih] = frame(x, s, (W - fw) / 2, y - fh, fw, fh, 24, col, 'light'); photo(x, s, images?.cappuccino, a, b, iw, ih, { fy: 0.5 }); y -= fh; const B = { ...C, from: 'top', size: 40 * t1, max: w * 0.7 }, bh = c.body ? body(x, s, c.body, { ...B, y: 0, dry: 1 }) + m : 0, T = { x: W / 2, max: w * 0.9, color: col }; T.size = shrink(190 * h1, z => center(x, s, c.head, { ...T, size: z, y: 0, dry: 1 }), y - top - bh - m * 1.8); const th = center(x, s, c.head, { ...T, y: 0, dry: 1 }), at = top + (y - top - th - bh) / 2; center(x, s, c.head, { ...T, y: at }); if (c.body) body(x, s, c.body, { ...B, y: at + th + m });
    },
    menu(x, s, c, W, H) {
      const m = side(s, W, 0.9, 4), [h1, t1] = scaleOf(s, 'menu'), col = pick(s, 'light', ['main', 'dark'], 4.5); field(x, s, 'light', W, H); const [a, b, w, h] = frame(x, s, m, m, W - 2 * m, H - 2 * m, 40, col, 'light'), p = 44, lw = Math.min(w * 0.44, logoW(s, W)); paper(x, s, 0, 0, W, H); logo(x, W / 2 - lw / 2, b + p, lw, col); let y = b + p * 2 + lw * 0.231; twin(x, a, y, w, col); y += p + 9; const hw = Math.min(1, h1) * (w - 2 * p), mh = fit(x, 'MENU', W / 2 - hw / 2, y, hw, col); y += mh + p; twin(x, a, y, w, col); y += 9;
      const ch = 84, low = b + h - (c.note ? ch : 0), [A, B] = c.sections, mid = B ? 0.62 : 1, top = y + p, draw = (z, dry) => [[A, a + p, w * mid - 2 * p], B && [B, a + w * mid + p, w * (1 - mid) - 2 * p]].filter(v => v && v[0]).reduce((e, [[t, it], lx, cw]) => { const q = small(x, s, t, { dry, x: lx + cw / 2, align: 'center', y: top, size: z * 1.05, color: col, track: 0.4 }); if (!dry) rule(x, lx + cw / 2 - 40, top + q + z * 0.8, 80, 2, col); return Math.max(e, list(x, s, it, { dry, x: lx, y: top + q + z * 1.8, w: cw, z, color: col })); }, 0);
      draw(shrink(oneLine(x, [[A?.[1] || [], w * mid - 2 * p], [B?.[1] || [], w * 0.38 - 2 * p]], 36 * t1), z => draw(z, 1), low - p * 0.7)); if (B) rule(x, a + w * mid, y, 2, low - y, col); if (c.note) cells(x, s, [[c.note, 0]], a, low, w, ch, 25, col);
    },
    price(x, s, c, W, H) {
      const m = side(s, W, 0.9, 4), [h1, t1] = scaleOf(s, 'price'), col = pick(s, 'second', ['light', 'dark'], 4.5); field(x, s, 'second', W, H); const [a, b, w, h] = frame(x, s, m, m, W - 2 * m, H - 2 * m, 40, col, 'second'), p = 44, lw = Math.min(w * 0.6, logoW(s, W)); paper(x, s, 0, 0, W, H); logo(x, W / 2 - lw / 2, b + p, lw, col); let y = b + p * 2 + lw * 0.231; twin(x, a, y, w, col); y += p + 9; const hw = Math.min(1, h1) * (w - 2 * p); y += fit(x, 'CO-WORKING', W / 2 - hw / 2, y, hw, pick(s, 'second', ['accent', 'light'])) + p; twin(x, a, y, w, col); y += p * 1.5; y += small(x, s, c.intro, { x: W / 2, align: 'center', y, size: 32 * t1, color: col, max: w - 2 * p, track: 0.26 }) + p * 1.5;
      table(x, s, c.items, { x: a + p, y, w: w - 2 * p, z: 38 * t1, k: 1.3, color: col }); if (c.note) cells(x, s, [[c.note, 0]], a, b + h - 84, w, 84, 25, col);
    },
    banner(x, s, c, W, H, img) {
      const m = side(s, W, 0.7, 2.5), [h1, t1] = scaleOf(s, 'banner'), L = s.colors.light, lw = logoW(s, W, 0.6), hw = (W - m) * Math.min(1, h1), t = `${up(c.word)} OF THE WEEK`; photo(x, s, img, 0, 0, W, H, { fy: 0.56 }); dim(x, s, W, H, 0.3); K.tint(x, s, W, H * 0.4, H, '#000000', 0.62); logo(x, (W - lw) / 2, m * 1.3, lw, L); const k = fit(x, t, 0, -9e4, hw, 'transparent'), y = H - m * 0.7 - k; fit(x, t, (W - hw) / 2, y, hw, L);
      const N = { x: W / 2, align: 'center', y: y - m * 1.1 * s.grid.gap, from: 'bottom', size: 27 * t1, color: L, track: 0.22, max: W * 0.7 }, n = [c.name, nice(c.price || '')].filter(Boolean).join('\n'), nh = small(x, s, n, N); rule(x, W / 2 - 100, N.y - nh - 34, 200, 2, L);
    },
    tile(x, s, F, c, W, H) { const col = F.bg === 'light' ? pick(s, 'light', ['main', 'dark'], 4.5) : pick(s, F.bg, ['light', 'dark']); field(x, s, F.bg, W, H); const [a, b, w, h] = frame(x, s, 44, 44, W - 88, H - 88, 44, col, F.bg), q = w * 0.84, mid = H / 2; paper(x, s, 0, 0, W, H); if (F.t === 'logo') return void logo(x, W / 2 - w * 0.36, mid - w * 0.137, w * 0.72, col, true); const lw = w * 0.36; logo(x, W / 2 - lw / 2, b + 56, lw, col); twin(x, a, b + 112 + lw * 0.231, w, col); const top = b + 112 + lw * 0.231, T = { x: W / 2, max: q, size: 170, color: col };
      const put = (t, d) => { const low = d ? b + h - 170 : b + h; T.size = shrink(T.size, z => center(x, s, t, { ...T, size: z, y: 0, dry: 1 }), low - top - 110); const th = center(x, s, t, { ...T, y: 0, dry: 1 }); center(x, s, t, { ...T, y: top + (low - top - th) / 2 }); if (d) cells(x, s, d, a, low, w, 170, 46, col); }; if (F.t === 'words') put(c.notice.head); if (F.t === 'event') put(c.event.title, [[c.event.date, 0], [c.event.time, 0.6]]); if (F.t === 'pass') { const [n, , p] = c.price.items[0] || ['', '', '']; T.size = 130; put('Co-working', [[n, 0], [nice(p), 0.5]]); } }
  };
  Object.assign(Engine.layouts, { air, blocks, press, label });
})();
