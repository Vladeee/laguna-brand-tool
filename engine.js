// Draws every material on a canvas from style + template + format + content.
const Engine = (() => {
  const HEAVY = '"Block Berthold Heavy"', BLOCK = '"Block Berthold"', TEXT = 'Arial, Arimo, sans-serif';
  const LOGO = new Path2D(LOGO_PATH), TAU = Math.PI * 2;

  const DEFAULT = {
    pal: 0,
    colors: { main: '#C53223', second: '#015FA7', accent: '#A1291D', light: '#F5F5F5', dark: '#171C15' },
    // The three main colours to choose from. The one in use lives in colors and art.depth.
    palettes: [
      { colors: { main: '#C53223', second: '#015FA7', accent: '#A1291D', light: '#F5F5F5', dark: '#171C15' }, depth: 0.9 },
      { colors: { main: '#738967', second: '#9C3632', accent: '#C53223', light: '#F5F5F5', dark: '#171C15' }, depth: 0 },
      { colors: { main: '#7F9871', second: '#D4BFB9', accent: '#9C3632', light: '#F5F5F5', dark: '#171C15' }, depth: 0 }
    ],
    pairsOff: {},
    grid: { margin: 3.5, gap: 1, align: 'left', logoPos: 'center', logoSize: 37, photo: 55, overlap: true },
    art: { depth: 0.9, tint: 85 },
    photo: { light: 0, contrast: 0, warmth: 0, saturation: 0 },
    story: 'C'
  };

  // Plate outline inside each 1080 x 1920 photo, for the "dish over headline" device.
  const PHOTOS = {
    caponata: { name: 'caponata topped with eggs', top: 345, plate: [532, 1170, 525, 400, 0], extra: [[700, 860], [778, 752], [800, 748], [935, 835], [955, 920], [860, 1050]] },
    bananabread: { name: 'homemade banana bread', top: 440, plate: [540, 1263, 548, 412, 0] },
    focaccia: { name: 'chickpea focaccia sandwich', top: 0, fy: 0.12 },
    mangochia: { name: 'matcha chia mango parfait', top: 180 },
    oats: { name: 'overnight oats with caramelized bananas', top: 480 },
    cappuccino: { name: 'cappuccino', top: 330 },
    icedlatte: { name: 'iced latte', top: 330 }
  };

  /* ---- pairs ---- */
  const BGS = ['main', 'second', 'accent', 'light', 'dark'], INKS = ['light', 'dark', 'main', 'second', 'accent'];
  const HEADLINE = 2.8; // Lowest contrast for the logo and big headlines. The light green carries them in white at 2.9.
  function pairs(s) {
    const out = [];
    for (const bg of BGS) for (const ink of INKS) {
      if (bg === ink) continue;
      if (!['light', 'dark'].includes(ink) && bg !== 'light') continue;
      const ratio = Color.contrast(s.colors[bg], s.colors[ink]);
      out.push({ key: bg + '/' + ink, bg, ink, ratio, level: ratio >= 4.5 ? 'all' : ratio >= HEADLINE ? 'large' : 'no', on: ratio >= HEADLINE && !s.pairsOff[bg + '/' + ink] });
    }
    return out;
  }
  // Text colour for a background: the first allowed pair, in order of preference.
  function ink(s, bg, large, want) {
    const ok = pairs(s).filter(p => p.bg === bg && p.on && (large || p.level === 'all'));
    const hit = (want && ok.find(p => p.ink === want)) || ok.find(p => p.ink === 'light') || ok.find(p => p.ink === 'dark') || ok[0];
    if (hit) return s.colors[hit.ink];
    return Color.contrast(s.colors[bg], '#FFFFFF') > Color.contrast(s.colors[bg], '#000000') ? '#FFFFFF' : '#000000';
  }
  function problems(s) {
    const p = pairs(s), out = [];
    for (const bg of BGS) if (!p.some(x => x.bg === bg && x.on && x.level === 'all')) out.push(bg);
    return out;
  }

  /* ---- photo treatment ---- */
  const cache = new Map();
  function treated(img, p) {
    if (!p.light && !p.contrast && !p.warmth && !p.saturation) return img;
    const key = img.src + JSON.stringify(p);
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = 720; c.height = Math.round(720 * img.naturalHeight / img.naturalWidth);
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
    const k = 1 + p.contrast / 100, g = 2 ** (-p.light / 60), w = p.warmth * 0.35, sat = 1 + p.saturation / 100;
    const lut = [w, 0, -w].map(o => Uint8ClampedArray.from({ length: 256 }, (_, v) => (((v / 255) ** g * 255) - 128) * k + 128 + o));
    for (let i = 0; i < d.length; i += 4) {
      const r = lut[0][d[i]], gr = lut[1][d[i + 1]], b = lut[2][d[i + 2]], y = 0.299 * r + 0.587 * gr + 0.114 * b;
      d[i] = y + (r - y) * sat; d[i + 1] = y + (gr - y) * sat; d[i + 2] = y + (b - y) * sat;
    }
    x.putImageData(im, 0, 0);
    if (cache.size > 24) cache.delete(cache.keys().next().value);
    cache.set(key, c); return c;
  }

  /* ---- drawing helpers ---- */
  function setFont(x, font, size, weight = 400) { x.font = `${weight} ${size}px ${font}`; }
  function widthOf(x, t, track) { return x.measureText(t).width + track * Math.max(0, [...t].length - 1); }
  function line(x, t, px, py, track) {
    if (!track) return x.fillText(t, px, py);
    const ch = [...t];
    ch.forEach((c, i) => { x.fillText(c, px, py); if (i < ch.length - 1) px += x.measureText(c + ch[i + 1]).width - x.measureText(ch[i + 1]).width + track; });
  }
  function wrap(x, t, max, track) {
    const out = [];
    for (const para of String(t).split('\n')) {
      let cur = '';
      for (const w of para.split(' ')) { const n = cur ? cur + ' ' + w : w; if (cur && widthOf(x, n, track) > max) { out.push(cur); cur = w; } else cur = n; }
      out.push(cur);
    }
    return out;
  }
  // Same number of lines, but of similar length, so no single word is left alone.
  function even(x, t, max, track) {
    let best = wrap(x, t, max, track); const n = best.length; if (n < 2) return best;
    for (let m = max * 0.96; m > max * 0.4; m -= max * 0.04) { const l = wrap(x, t, m, track); if (l.length > n || l.some(v => widthOf(x, v, track) > m)) break; best = l; }
    return best;
  }
  // Text block. y is the top of the first line, or the bottom of the last with from: 'bottom'. Returns its height.
  function text(x, t, o) {
    setFont(x, o.font || TEXT, o.size, o.weight); x.fillStyle = o.color; x.textBaseline = 'alphabetic';
    const tr = (o.track || 0) * o.size, lh = o.size * (o.lh || 1.25), ls = o.balance ? even(x, t, o.max, tr) : wrap(x, t, o.max || 1e9, tr), h = lh * (ls.length - 1) + o.size;
    let y = (o.from === 'bottom' ? o.y - h : o.y) + o.size * 0.8;
    if (!o.dry) for (const l of ls) { const w = widthOf(x, l, tr); line(x, l, o.align === 'center' ? o.x - w / 2 : o.align === 'right' ? o.x - w : o.x, y, tr); y += lh; }
    return h;
  }
  // Headline line set to an exact width. y is the cap top. Returns cap height.
  function fit(x, t, px, y, w, color, font = BLOCK) {
    setFont(x, font, 100); const m = x.measureText(t), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = w / ink;
    setFont(x, font, 100 * k); x.fillStyle = color; x.textBaseline = 'alphabetic';
    const cap = m.actualBoundingBoxAscent * k; x.fillText(t, px + m.actualBoundingBoxLeft * k, y + cap); return cap;
  }
  function logo(x, px, py, w, color, sub) {
    const k = w / 334; x.save(); x.translate(px, py); x.scale(k, k); x.translate(-33, -14); x.fillStyle = color; x.fill(LOGO); x.restore();
    if (sub) { setFont(x, TEXT, 100); const s = w * 0.88 / (widthOf(x, 'cafe&coworking', 2) / 100); text(x, 'cafe&coworking', { x: px + w / 2, y: py + w * 0.245, size: s, color, align: 'center', track: 0.02 }); }
    return w * (sub ? 0.36 : 0.231);
  }
  const alignX = (a, W, m) => a === 'center' ? W / 2 : a === 'right' ? W - m : m;
  const logoX = (pos, W, m, w) => pos === 'center' ? (W - w) / 2 : pos === 'right' ? W - m - w : m;
  function ground(x, s, bg, W, H) {
    const c = s.colors[bg]; x.fillStyle = c;
    if (s.art.depth > 0 && ['main', 'second', 'accent'].includes(bg)) {
      const g = x.createRadialGradient(W * 0.5, H * 0.12, 0, W * 0.5, H * 0.12, Math.hypot(W, H) * 1.05);
      g.addColorStop(0, c); // Away from the text colour, so the gradient never eats into the contrast.
      const t = 0.35 * s.art.depth, darkText = Color.contrast(ink(s, bg), '#FFFFFF') > Color.contrast(c, '#FFFFFF');
      g.addColorStop(1, darkText ? `rgb(${Color.rgb(c).map(v => Math.round((v + (1 - v) * t) * 255))})` : Color.scale(c, 1 - 0.52 * s.art.depth)); x.fillStyle = g;
    }
    x.fillRect(0, 0, W, H);
  }
  function photo(x, s, img, a, b, w, h, o = {}) {
    x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip();
    if (!img) { x.fillStyle = '#8A8A86'; x.fillRect(a, b, w, h); x.restore(); return; }
    const src = treated(img, s.photo), iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height, k = Math.max(w / iw, h / ih);
    const dy = o.top != null ? -o.top * (w / 1080) : (h - ih * k) * (o.fy ?? 0.5);
    x.drawImage(src, a + (w - iw * k) / 2, b + Math.min(0, Math.max(h - ih * k, dy)), iw * k, ih * k); x.restore();
  }
  function tint(x, s, W, from, to, color, peak) {
    const [r, g, b] = Color.rgb(color).map(v => Math.round(v * 255)), k = peak * s.art.tint / 100, gr = x.createLinearGradient(0, from, 0, to);
    [[0, 0], [0.35, 0.28], [0.7, 0.8], [1, 1]].forEach(([p, a]) => gr.addColorStop(p, `rgba(${r},${g},${b},${a * k})`));
    x.fillStyle = gr; x.fillRect(0, from, W, 1e4);
  }
  /* ---- materials ---- */
  const SAFE_TOP = 269, SAFE_BOTTOM = 384;

  function dishPost(x, s, c, W, H, img) {
    const P = PHOTOS[c.photo], m = W * s.grid.margin / 100, L = s.colors.light, w = W - 2 * m;
    photo(x, s, img, 0, 0, W, H, { top: P.top });
    tint(x, s, W, H * 0.68, H, '#000000', 0.6);
    x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 24 * (x.getTransform().a);
    const h1 = fit(x, c.word.toUpperCase(), m, m * 1.1, w, L);
    fit(x, 'OF THE WEEK', m, m * 1.1 + h1 + W * 0.026 * s.grid.gap, w, L); x.restore();
    if (s.grid.overlap && P.plate) {
      const [cx, cy, rx, ry, rot] = P.plate; x.save(); x.beginPath(); x.ellipse(cx, cy - P.top, rx, ry, rot, 0, TAU);
      if (P.extra) { P.extra.forEach(([a, b], i) => i ? x.lineTo(a, b - P.top) : x.moveTo(a, b - P.top)); x.closePath(); }
      x.clip('nonzero'); photo(x, s, img, 0, 0, W, H, { top: P.top }); tint(x, s, W, H * 0.68, H, '#000000', 0.6); x.restore();
    }
    const nameAlign = s.grid.align === 'left' ? 'right' : s.grid.align === 'right' ? 'left' : 'center';
    text(x, c.name, { x: alignX(nameAlign, W, m), y: H - m, from: 'bottom', size: 72, font: BLOCK, color: L, align: nameAlign, max: w * (c.price ? 0.62 : 0.74), lh: 0.98, balance: 1 });
    if (c.price) { const pa = nameAlign === 'left' ? 'right' : 'left'; if (nameAlign !== 'center') text(x, c.price, { x: alignX(pa, W, m), y: H - m, from: 'bottom', size: 72, font: BLOCK, color: L, align: pa, lh: 0.98 }); }
  }

  function dishStory(x, s, c, W, H, img, layout = s.story) {
    const m = W * s.grid.margin / 100, L = s.colors.light, bottom = H - SAFE_BOTTOM - 10, a = s.grid.align;
    photo(x, s, img, 0, 0, W, H, { top: 0 });
    const t = { x: alignX(a, W, m), y: bottom, from: 'bottom', size: layout === 'A' ? 72 : 92, font: layout === 'A' ? HEAVY : BLOCK, color: layout === 'C' ? ink(s, 'main', true) : L, align: a, max: W - 2 * m - (layout === 'A' ? W * 0.12 : 0), lh: layout === 'A' ? 1.08 : 0.92, balance: 1 };
    // The colour is dense by the first line of the name, however long the name is.
    if (layout === 'C') { const top = bottom - text(x, c.name, { ...t, dry: 1 }); tint(x, s, W, top - 430, top + 90, s.colors.main, 1); } else tint(x, s, W, H * 0.55, H, '#000000', 0.55);
    if (layout === 'B') { tint2(x, W); const lw = W * s.grid.logoSize / 100; logo(x, logoX(s.grid.logoPos, W, m, lw), SAFE_TOP + 12, lw, L); }
    text(x, c.name, t);
  }
  function tint2(x, W) { const g = x.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 620); }

  function eventStory(x, s, c, W, H, img) {
    const m = Math.max(W * s.grid.margin / 100, 48), a = s.grid.align, g = 40 * s.grid.gap, maxw = W - 2 * m, end = H - SAFE_BOTTOM - 6;
    ground(x, s, 'main', W, H);
    const T = { size: 184, font: BLOCK, color: ink(s, 'main', true), align: a, max: maxw, lh: 0.86, balance: 1 }, D = { size: 50, color: ink(s, 'main', false), align: a, max: maxw, lh: 1.32, track: -0.025 }, details = [c.date, c.time, c.place].filter(Boolean).join('\n');
    const th = text(x, c.title, { ...T, dry: 1 }), dh = text(x, details, { ...D, dry: 1 }), ph = Math.max(SAFE_TOP + 190, Math.min(end - g * 2.4 - th - dh, H * s.grid.photo / 100 * 1.05));
    photo(x, s, img, 0, 0, W, ph, { fy: 0.45 }); const gr = x.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, `rgba(0,0,0,${0.5 * s.art.tint / 100})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, Math.min(560, ph));
    const lw = W * s.grid.logoSize / 100; logo(x, logoX(s.grid.logoPos, W, m, lw), SAFE_TOP + 12, lw, s.colors.light);
    text(x, c.title, { ...T, x: alignX(a, W, m), y: ph + g * 1.2 }); text(x, details, { ...D, x: alignX(a, W, m), y: end, from: 'bottom' });
  }

  function noticeA4(x, s, c, W, H) {
    const m = W * Math.max(s.grid.margin * 1.7, 5) / 100, a = 'center', big = ink(s, 'main', true), col = ink(s, 'main', false), g = s.grid.gap, lw = W * Math.min(66, s.grid.logoSize * 1.7) / 100;
    ground(x, s, 'main', W, H);
    let y = H * 0.18; y += logo(x, (W - lw) / 2, y, lw, big, true) + H * 0.13 * g;
    y += text(x, c.head, { x: W / 2, y, size: 100, weight: 700, color: big, align: a, max: W - 2 * m, track: -0.02, lh: 1.05 }) + H * 0.12 * g;
    y += text(x, c.body, { x: W / 2, y, size: 56, balance: 1, color: big, align: a, max: W - 2 * m, track: -0.02, lh: 1.35 }) + H * 0.03 * g;
    text(x, c.small, { x: W / 2, y: H - m, from: 'bottom', size: 34, color: col, align: a, max: W - 2 * m, lh: 1.4 });
  }

  function listRows(x, s, items, px, y, w, o) {
    for (const [n, d, p] of items) {
      setFont(x, TEXT, o.size); const pw = x.measureText(p).width;
      const h = text(x, n, { dry: o.dry, x: px, y, size: o.size, color: o.color, max: w - pw - 40, lh: 1.15, track: -0.015 });
      text(x, p, { dry: o.dry, x: px + w, y, size: o.size, color: o.price || o.color, align: 'right', track: -0.015 }); y += h + 10;
      if (d) y += text(x, d, { dry: o.dry, x: px, y, size: Math.max(24, o.size * 0.68), color: o.color, max: w - pw - 40, lh: 1.25 }) + 6;
      y += o.gap;
      if (o.rule && !o.dry) { x.globalAlpha = 0.35; x.fillStyle = o.color; x.fillRect(px, y - o.gap * 0.5, w, 2); x.globalAlpha = 1; }
    }
    return y;
  }
  function menuA4(x, s, c, W, H) {
    const m = W * Math.max(s.grid.margin * 1.7, 5) / 100, col = ink(s, 'light', false), hi = ink(s, 'light', true, 'accent'), big = ink(s, 'light', true, 'main'), g = s.grid.gap, w = W - 2 * m, lx = m + w * 0.3, right = s.grid.logoPos !== 'left';
    x.fillStyle = s.colors.light; x.fillRect(0, 0, W, H);
    text(x, 'menu', { x: right ? m - 8 : W - m, align: right ? 'left' : 'right', y: m * 0.9, size: Math.min(330, 330 * (w - W * s.grid.logoSize / 100 * 0.6 - 60) / (setFont(x, HEAVY, 330), x.measureText('menu').width)), font: HEAVY, color: big, track: -0.02 });
    const lw = W * s.grid.logoSize / 100 * 0.6; logo(x, right ? W - m - lw : m, m, lw, col);
    // Section names on the left, dishes on the right. The largest size that fits, never below 26 px (about 9 pt on A4).
    const list = (size, dry) => { let y = m + 400; for (const [title, items] of c.sections) { if (!dry) { x.fillStyle = col; x.fillRect(m, y, w, 3); } y += size * 0.9; text(x, title, { dry, x: m, y: y - 4, size: size * 1.5, font: BLOCK, color: hi }); y = listRows(x, s, items, lx, y, w * 0.7, { dry, size, color: col, gap: size * 0.62 * g }) + size * 0.7 * g; } return y; };
    let size = 44; while (size > 26 && list(size, 1) > H - m - 50) size--;
    list(size); text(x, c.note, { x: lx, y: H - m, from: 'bottom', size: 25, color: col, max: w * 0.7 });
  }
  function priceA4(x, s, c, W, H) {
    const m = W * Math.max(s.grid.margin * 1.7, 5) / 100, big = ink(s, 'second', true), col = ink(s, 'second', false), g = s.grid.gap, lw = W * s.grid.logoSize / 100 * 0.6;
    ground(x, s, 'second', W, H); logo(x, logoX(s.grid.logoPos, W, m, lw), m, lw, big);
    let y = m + lw * 0.23 + 90 * g; y += fit(x, 'CO-WORKING', m, y, W - 2 * m, big) + 44;
    y += text(x, c.intro, { x: alignX(s.grid.align, W, m), align: s.grid.align, y, size: 48, color: col, max: W - 2 * m, track: -0.02 }) + 110 * g;
    listRows(x, s, c.items, m, y, W - 2 * m, { size: 48, color: col, gap: 50 * g, rule: true }); if (c.note) text(x, c.note, { x: alignX(s.grid.align, W, m), y: H - m, from: 'bottom', size: 30, color: col, align: s.grid.align, max: W - 2 * m });
  }
  function banner(x, s, c, W, H, img) {
    const m = W * Math.max(s.grid.margin, 2.5) / 100, pw = W * Math.min(72, Math.max(38, s.grid.photo)) / 100, left = s.grid.align !== 'right', bw = W - pw, x0 = left ? 0 : pw;
    ground(x, s, 'main', W, H);
    photo(x, s, img, left ? bw : 0, 0, pw, H, { fy: PHOTOS[c.photo]?.fy ?? 0.62 });
    const col = ink(s, 'main', true), w = bw - 2 * m, px = x0 + m; let y = m;
    const lw = Math.min(w, W * s.grid.logoSize / 100 * 0.62); y += logo(x, px, y, lw, col);
    // The headline moves up when a long name needs the room.
    const nh = text(x, c.name, { dry: 1, size: 60, font: BLOCK, color: col, max: w, lh: 1.02, balance: 1 }), hh = [c.word.toUpperCase(), 'OF THE WEEK'].reduce((n, t) => n + fit(x, t, px, 0, w, 'transparent'), 14 * s.grid.gap);
    const mid = Math.max(y + 24, Math.min(H * 0.34, H - m - (c.price ? 60 + 22 * s.grid.gap : 0) - nh - 44 - hh)), h1 = fit(x, c.word.toUpperCase(), px, mid, w, col); fit(x, 'OF THE WEEK', px, mid + h1 + 14 * s.grid.gap, w, col);
    let b = H - m;
    if (c.price) { text(x, c.price, { x: px, y: b, from: 'bottom', size: 60, font: BLOCK, color: col }); b -= 60 + 22 * s.grid.gap; }
    text(x, c.name, { x: px, y: b, from: 'bottom', size: 60, font: BLOCK, color: col, max: w, lh: 1.02, balance: 1 });
  }

  /* ---- Instagram grid, 3:4 ---- */
  // Twelve posts in the order of the profile. Photos and colour take turns, so the grid stays calm.
  const FEED = [
    { t: 'dish' }, { t: 'photo', img: 'mangochia' }, { t: 'logo', bg: 'main' },
    { t: 'words', bg: 'light', want: 'main', say: c => c.notice.head }, { t: 'photo', img: 'cappuccino' }, { t: 'event', bg: 'second' },
    { t: 'photo', img: 'focaccia' }, { t: 'pass', bg: 'main' }, { t: 'photo', img: 'bananabread' },
    { t: 'photo', img: 'oats' }, { t: 'logo', bg: 'light', want: 'main' }, { t: 'photo', img: 'icedlatte' }
  ];
  function tile(x, s, i, content, images) {
    const F = FEED[i], W = 1080, H = 1440, m = 64; if (F.t === 'dish') return dishPost(x, s, content.dish, W, H, images[content.dish.photo]);
    if (F.t === 'photo') return photo(x, s, images[F.img], 0, 0, W, H, { fy: PHOTOS[F.img].fy ?? 0.5 });
    const big = ink(s, F.bg, true, F.want), small = ink(s, F.bg, false); ground(x, s, F.bg, W, H); const T = { x: m, max: W - 2 * m, font: BLOCK, color: big, lh: 0.86 };
    if (F.t === 'logo') logo(x, W * 0.16, H / 2 - W * 0.12, W * 0.68, big, true);
    if (F.t === 'words') text(x, F.say(content), { ...T, y: H - m, from: 'bottom', size: 330 });
    if (F.t === 'event') { text(x, content.event.title, { ...T, y: m, size: 210 }); text(x, [content.event.date, content.event.time].filter(Boolean).join('\n'), { x: m, y: H - m, from: 'bottom', size: 64, color: small, track: -0.03 }); }
    if (F.t === 'pass') { const [n, , p] = content.price.items[0] || ['', '', '']; fit(x, 'CO-WORKING', m, m, W - 2 * m, big); text(x, [n, p].filter(Boolean).join('\n'), { ...T, y: H - m, from: 'bottom', size: 170 }); }
  }

  const MATERIALS = {
    dish: { title: 'Dish of the week', format: 'Post, 1080 × 1350', W: 1080, H: 1350, draw: dishPost, img: c => c.dish.photo, data: c => c.dish },
    event: { title: 'Announcement', format: 'Story, 1080 × 1920', W: 1080, H: 1920, draw: eventStory, img: () => 'cappuccino', data: c => c.event },
    notice: { title: 'Text notice', format: 'A4', W: 1240, H: 1754, draw: noticeA4, data: c => c.notice },
    menu: { title: 'Menu page', format: 'A4', W: 1240, H: 1754, draw: menuA4, data: c => c.menu },
    price: { title: 'Coworking prices', format: 'A4', W: 1240, H: 1754, draw: priceA4, data: c => c.price },
    banner: { title: 'Website banner', format: '1600 × 900', W: 1600, H: 900, draw: banner, img: c => c.dish.photo, data: c => c.dish },
    story: { title: 'Dish story', format: 'Story, 1080 × 1920', W: 1080, H: 1920, draw: dishStory, img: c => c.dish.photo, data: c => c.dish }
  };
  function render(canvas, id, style, content, images, pxWidth, extra) {
    const M = MATERIALS[id], k = pxWidth / M.W; canvas.width = Math.round(pxWidth); canvas.height = Math.round(M.H * k);
    const x = canvas.getContext('2d'); x.setTransform(canvas.width / M.W, 0, 0, canvas.height / M.H, 0, 0); x.imageSmoothingQuality = 'high';
    M.draw(x, style, M.data(content), M.W, M.H, M.img && images[M.img(content)], extra);
  }
  // Free drawing for the brandbook slides, with the same parts the materials use.
  function custom(canvas, W, H, pxWidth, fn) {
    canvas.width = Math.round(pxWidth); canvas.height = Math.round(H * pxWidth / W);
    const x = canvas.getContext('2d'); x.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); x.imageSmoothingQuality = 'high'; fn(x);
  }
  return { custom, ground, photo, tint, tile, FEED, HEADLINE, DEFAULT, PHOTOS, MATERIALS, SIX: ['dish', 'event', 'notice', 'menu', 'price', 'banner'], BGS, pairs, ink, problems, render, logo, SAFE_TOP, SAFE_BOTTOM };
})();
