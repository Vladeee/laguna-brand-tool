// Draws every material on a canvas from style + template + format + content.
const Engine = (() => {
  const HEAVY = '"Block Berthold Heavy"', BLOCK = '"Block Berthold"', TEXT = 'Arial, Arimo, sans-serif';
  const LOGO = new Path2D(LOGO_PATH), TAU = Math.PI * 2;

  const DEFAULT = {
    pal: 0,
    colors: { main: '#C53223', second: '#015FA7', accent: '#A1291D', light: '#F5F5F5', dark: '#171C15' },
    // The three main colours to choose from. The one in use lives in colors and art.depth.
    palettes: [
      // 1 to 3 are the main colours with the first composition. 4 to 7 each bring their own composition, see layouts.js.
      { colors: { main: '#C53223', second: '#015FA7', accent: '#A1291D', light: '#F5F5F5', dark: '#171C15' }, depth: 0.9, paper: 0, layout: 'classic', case: 'typed' },
      { colors: { main: '#738967', second: '#9C3632', accent: '#C53223', light: '#F5F5F5', dark: '#171C15' }, depth: 0, paper: 0, layout: 'classic', case: 'typed' },
      { colors: { main: '#7F9871', second: '#D4BFB9', accent: '#9C3632', light: '#F5F5F5', dark: '#171C15' }, depth: 0, paper: 0, layout: 'classic', case: 'typed' },
      { colors: { main: '#084733', second: '#F17147', accent: '#F5BE3D', light: '#F8F3E7', dark: '#5A0F08' }, depth: 0, paper: 0, layout: 'air', case: 'upper' },
      { colors: { main: '#015D2C', second: '#C9B9A6', accent: '#8DB59A', light: '#F3F3EB', dark: '#1B1A17' }, depth: 0, paper: 0, layout: 'blocks', case: 'upper' },
      { colors: { main: '#C85C43', second: '#251A15', accent: '#8E2A1E', light: '#D3C0A6', dark: '#1A100C' }, depth: 0, paper: 60, layout: 'press', case: 'upper' },
      { colors: { main: '#A4431C', second: '#2C4630', accent: '#FFA4B0', light: '#E9E2D4', dark: '#33170D' }, depth: 0, paper: 45, layout: 'label', case: 'upper' }
    ],
    layout: 'classic',
    pairsOff: {},
    grid: { margin: 5, gap: 1, align: 'left', logoPos: 'left', logoSize: 32, photo: 55, overlap: true },
    art: { depth: 0.9, tint: 85, paper: 0 },
    photo: { light: 0, contrast: 0, warmth: 0, saturation: 0 },
    // Sizes are percentages of the size each material was designed at. Tracking is in hundredths of an em.
    type: { headSize: 100, headLh: 0.86, headTrack: 0, headWord: -9, headCase: 'typed', textSize: 100, textLh: 1.4, textTrack: 0 },
    size: Object.fromEntries(['dish', 'story', 'event', 'notice', 'menu', 'price', 'banner'].flatMap(k => [[k + 'Head', 100], [k + 'Text', 100]])),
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
  let gapOf = 0; // Added to every space of the current text block. Block Berthold has wide spaces that fall apart in big headlines.
  const spaces = t => t.split(' ').length - 1;
  function widthOf(x, t, track) { return x.measureText(t).width + track * Math.max(0, [...t].length - 1) + spaces(t) * gapOf; }
  function line(x, t, px, py, track) {
    if (!track && !(gapOf && spaces(t))) return x.fillText(t, px, py);
    const ch = [...t];
    ch.forEach((c, i) => { x.fillText(c, px, py); if (i < ch.length - 1) px += x.measureText(c + ch[i + 1]).width - x.measureText(ch[i + 1]).width + track + (c === ' ' ? gapOf : 0); });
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
  const caps = {};
  const capOf = (x, font, size) => { caps[font] ||= (setFont(x, font, 100), x.measureText('H').actualBoundingBoxAscent / 100); return caps[font] * size; };
  // Text block. y is the top of the capitals, or the last baseline with from: 'bottom', so margins are measured from the letters and not from the empty space around them.
  // Returns the distance from that top to the last baseline.
  function text(x, t, o) {
    const font = o.font || TEXT, cap = capOf(x, font, o.size); setFont(x, font, o.size, o.weight); x.fillStyle = o.color; x.textBaseline = 'alphabetic';
    gapOf = (o.word || 0) * o.size; const tr = (o.track || 0) * o.size, lh = o.size * (o.lh || 1.25), ls = o.balance ? even(x, t, o.max, tr) : wrap(x, t, o.max || 1e9, tr), first = x.measureText(ls[0]), asc = o.size >= 60 ? Math.max(cap * 0.75, first.actualBoundingBoxAscent) : cap, h = asc + lh * (ls.length - 1);
    let y = o.from === 'bottom' ? o.y - lh * (ls.length - 1) : o.y + asc;
    if (!o.dry) for (const l of ls) {
      const w = widthOf(x, l, tr), a = x.measureText(l[0] || ''), z = x.measureText(l.at(-1) || ''), big = o.size >= 60; // Big letters stand on the margin with their ink.
      line(x, l, o.align === 'center' ? o.x - w / 2 : o.align === 'right' ? o.x - w + (big ? z.width - z.actualBoundingBoxRight : 0) : o.x + (big ? a.actualBoundingBoxLeft : 0), y, tr); y += lh;
    }
    gapOf = 0; return h;
  }
  const cased = (s, t) => s.type.headCase === 'lower' ? t.toLowerCase() : s.type.headCase === 'upper' ? t.toUpperCase() : t;
  const DROP = 0.24; // Room below a headline baseline for g, p and y.
  const head = (x, s, t, o) => text(x, cased(s, t), { font: BLOCK, lh: s.type.headLh, track: s.type.headTrack / 100, word: s.type.headWord / 100, balance: 1, ...o });
  // Small text keeps its natural spacing; it tightens a little only as it grows.
  const body = (x, s, t, o) => text(x, t, { lh: s.type.textLh, ...o, track: s.type.textTrack / 100 - (o.size >= 90 ? 0.03 : o.size >= 56 ? 0.02 : o.size >= 40 ? 0.01 : 0) });
  const scaleOf = (s, id) => [s.type.headSize * s.size[id + 'Head'] / 1e4, s.type.textSize * s.size[id + 'Text'] / 1e4];
  // Headline line set to an exact width. y is the cap top. Returns cap height.
  function fit(x, t, px, y, w, color, font = BLOCK) {
    setFont(x, font, 100); const m = x.measureText(t), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = w / ink;
    setFont(x, font, 100 * k); x.fillStyle = color; x.textBaseline = 'alphabetic';
    const cap = m.actualBoundingBoxAscent * k; x.fillText(t, px + m.actualBoundingBoxLeft * k, y + cap); return cap;
  }
  function logo(x, px, py, w, color, sub) {
    const k = w / 334; x.save(); x.translate(px, py); x.scale(k, k); x.translate(-33, -14); x.fillStyle = color; x.fill(LOGO); x.restore();
    if (sub) { setFont(x, TEXT, 100); const s = w * 0.88 / (widthOf(x, 'cafe&coworking', 2) / 100); setFont(x, TEXT, s); x.textBaseline = 'alphabetic'; x.fillStyle = color; line(x, 'cafe&coworking', px + w * 0.06, py + w * 0.35, s * 0.02); }
    return w * (sub ? 0.375 : 0.231);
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

  // Two lines of capitals set to one width. Returns the height of both.
  function weekly(x, s, word, px, y, w, color, gap) { const a = fit(x, word.toUpperCase(), px, y, w, color); return a + gap + fit(x, 'OF THE WEEK', px, y + a + gap, w, color); }

  function dishPost(x, s, c, W, H, img) {
    const P = PHOTOS[c.photo], m = W * s.grid.margin / 100, L = s.colors.light, w = W - 2 * m, [h1, t1] = scaleOf(s, 'dish'), hw = w * Math.min(1, h1), a = s.grid.align, hx = a === 'right' ? W - m - hw : a === 'center' ? (W - hw) / 2 : m;
    const shade = () => tint(x, s, W, H * 0.66, H, '#000000', 0.66); photo(x, s, img, 0, 0, W, H, { top: P.top }); shade();
    const top = x.createLinearGradient(0, 0, 0, H * 0.4); top.addColorStop(0, `rgba(0,0,0,${0.34 * s.art.tint / 100})`); top.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = top; x.fillRect(0, 0, W, H * 0.4);
    weekly(x, s, c.word, hx, m, hw, L, W * 0.024 * s.grid.gap);
    if (s.grid.overlap && P.plate) {
      const [cx, cy, rx, ry, rot] = P.plate; x.save(); x.beginPath(); x.ellipse(cx, cy - P.top, rx, ry, rot, 0, TAU);
      if (P.extra) { P.extra.forEach(([a, b], i) => i ? x.lineTo(a, b - P.top) : x.moveTo(a, b - P.top)); x.closePath(); }
      x.clip('nonzero'); photo(x, s, img, 0, 0, W, H, { top: P.top }); x.fillStyle = top; x.fillRect(0, 0, W, H * 0.4); shade(); x.restore();
    }
    // Name and price share the last baseline.
    const size = 66 * t1, o = { size, color: L, from: 'bottom', y: H - m };
    if (a === 'center') return void head(x, s, [c.name, c.price].filter(Boolean).join('\n'), { ...o, x: W / 2, align: a, max: w });
    head(x, s, c.name, { ...o, x: alignX(a, W, m), align: a, max: w * (c.price ? 0.66 : 0.8) });
    if (c.price) { const b = a === 'left' ? 'right' : 'left'; head(x, s, nice(c.price), { ...o, x: alignX(b, W, m), align: b }); }
  }
  const nice = t => t.replace(/(\d) (?=\d{3})/g, '$1\u202F').replace(/ (?=\D*$)/, '\u00A0'); // 11 000 rs never breaks

  function dishStory(x, s, c, W, H, img, layout = s.story) {
    const m = W * Math.max(s.grid.margin, 5) / 100, L = s.colors.light, bottom = H - SAFE_BOTTOM, a = s.grid.align, [h1] = scaleOf(s, 'story');
    photo(x, s, img, 0, 0, W, H, { top: 0 });
    const t = { x: alignX(a, W, m), y: bottom, from: 'bottom', size: (layout === 'A' ? 84 : 116) * h1, font: layout === 'A' ? HEAVY : BLOCK, color: layout === 'C' ? ink(s, 'main', true) : L, align: a, max: W - 2 * m - (layout === 'A' ? W * 0.1 : 0) };
    // The colour is dense by the first line of the name, however long the name is.
    if (layout === 'C') { const top = bottom - head(x, s, c.name, { ...t, dry: 1 }); tint(x, s, W, top - 460, top + 60, s.colors.main, 1); } else tint(x, s, W, H * 0.5, H, '#000000', 0.62);
    if (layout === 'B') { shadeTop(x, s, W, 620); const lw = W * s.grid.logoSize / 100; logo(x, logoX(s.grid.logoPos, W, m, lw), SAFE_TOP, lw, L); }
    head(x, s, c.name, t);
  }
  function shadeTop(x, s, W, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(0,0,0,${0.55 * s.art.tint / 100})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, h); }

  function eventStory(x, s, c, W, H, img) {
    const m = W * Math.max(s.grid.margin, 5) / 100, a = s.grid.align, g = m * s.grid.gap, max = W - 2 * m, end = H - SAFE_BOTTOM, [h1, t1] = scaleOf(s, 'event');
    ground(x, s, 'main', W, H);
    const T = { size: 172 * h1, color: ink(s, 'main', true), align: a, max, x: alignX(a, W, m) }, D = { size: 44 * t1, color: ink(s, 'main', false), align: a, max, x: alignX(a, W, m) }, details = [c.date, c.time, c.place].filter(Boolean).join('\n');
    const th = head(x, s, c.title, { ...T, dry: 1 }) + T.size * DROP, dh = body(x, s, details, { ...D, dry: 1 }), ph = Math.max(SAFE_TOP + 190, Math.min(end - g * 2 - th - dh, H * s.grid.photo / 100));
    photo(x, s, img, 0, 0, W, ph, { fy: 0.45 }); shadeTop(x, s, W, Math.min(560, ph));
    const lw = W * s.grid.logoSize / 100; logo(x, logoX(s.grid.logoPos, W, m, lw), SAFE_TOP, lw, s.colors.light);
    head(x, s, c.title, { ...T, y: ph + g }); body(x, s, details, { ...D, y: ph + g * 1.8 + th });
  }

  // Poster: the logo above, one loud line below, the rest quiet under it.
  function noticeA4(x, s, c, W, H) {
    const m = W * Math.max(s.grid.margin * 1.4, 5) / 100, a = s.grid.align, g = m * s.grid.gap, big = ink(s, 'main', true), col = ink(s, 'main', false), px = alignX(a, W, m), max = W - 2 * m, lw = W * s.grid.logoSize / 100 * 1.15, [h1, t1] = scaleOf(s, 'notice');
    ground(x, s, 'main', W, H); logo(x, logoX(s.grid.logoPos, W, m, lw), m, lw, big, true);
    const S = { size: 27 * t1, color: col, align: a, max: max * 0.8, x: px, y: H - m, from: 'bottom' }, sh = c.small ? body(x, s, c.small, { ...S, dry: 1 }) + g * 1.1 : 0;
    const B = { size: 50 * t1, color: big, align: a, max: max * 0.86, x: px, y: H - m - sh, from: 'bottom', lh: s.type.textLh * 0.93, balance: 1 }, bh = c.body ? body(x, s, c.body, { ...B, dry: 1 }) + g * 0.9 : 0;
    let size = 330 * h1; const T = { color: big, align: a, max, x: px }; while (size > 80 && head(x, s, c.head, { ...T, size, y: 0, dry: 1 }) > H - 2 * m - sh - bh - lw * 0.45 - g) size -= 10;
    head(x, s, c.head, { ...T, size, y: H - m - sh - bh - size * DROP, from: 'bottom' });
    if (c.body) body(x, s, c.body, B); if (c.small) body(x, s, c.small, S);
  }

  function menuA4(x, s, c, W, H) {
    const m = W * Math.max(s.grid.margin * 1.4, 5) / 100, col = ink(s, 'light', false), hi = ink(s, 'light', true, 'accent'), big = ink(s, 'light', true, 'main'), w = W - 2 * m, lx = m + w / 3, lw = W * s.grid.logoSize / 100 * 0.72, left = s.grid.logoPos === 'left', [h1, t1] = scaleOf(s, 'menu');
    x.fillStyle = s.colors.light; x.fillRect(0, 0, W, H);
    setFont(x, HEAVY, 100); const word = cased(s, 'menu'), k = Math.min(310 * h1, 100 * (w - lw - m) / (x.measureText(word).width + Math.max(0, s.type.headTrack) * word.length)), th = text(x, word, { x: left ? W - m : m, align: left ? 'right' : 'left', y: m, size: k, font: HEAVY, color: big, track: s.type.headTrack / 100 }); logo(x, left ? m : W - m - lw, m, lw, col);
    // Section names and their first dish share a baseline. The largest size that fits, never below 25 px (about 9 pt on A4).
    const top = m + th + m * 1.7, list = (z, dry) => {
      const cap = capOf(x, TEXT, z), desc = z * 0.78, step = z * s.type.textLh; let base = top + cap;
      for (const [title, items] of c.sections) {
        if (!dry) { x.fillStyle = col; x.fillRect(m, base - cap - z * 1.15, w, 2); } head(x, s, title, { dry, x: m, y: base, from: 'bottom', size: z * 1.7, color: hi });
        for (const [n, d, p] of items) { setFont(x, TEXT, z); const pw = x.measureText(p).width, max = w * 2 / 3 - pw - z; const nh = body(x, s, n, { dry, x: lx, y: base - cap, size: z, color: col, max }) - cap; body(x, s, nice(p), { dry, x: W - m, y: base, from: 'bottom', size: z, color: col, align: 'right' }); base += nh;
          if (d) { const dc = capOf(x, TEXT, desc), dy = base + desc * 1.32; x.globalAlpha = 0.72; base = dy + body(x, s, d, { dry, x: lx, y: dy - dc, size: desc, color: col, max, lh: 1.3 }) - dc; x.globalAlpha = 1; } base += step * (0.72 + 0.6 * s.grid.gap); }
        base += z * 1.7 * s.grid.gap;
      } return base; };
    let z = 43 * t1; while (z > 25 && list(z, 1) > H - m - 30) z--; list(z); body(x, s, c.note, { x: lx, y: H - m, from: 'bottom', size: 25, color: col, max: w * 2 / 3 });
  }
  function priceA4(x, s, c, W, H) {
    const m = W * Math.max(s.grid.margin * 1.4, 5) / 100, big = ink(s, 'second', true), col = ink(s, 'second', false), g = s.grid.gap, lw = W * s.grid.logoSize / 100 * 0.72, w = W - 2 * m, [h1, t1] = scaleOf(s, 'price'), tw = w * Math.min(1, h1);
    ground(x, s, 'second', W, H); logo(x, logoX(s.grid.logoPos, W, m, lw), m, lw, big);
    let z = 38 * t1, y = m + lw * 0.231 + m * 1.6; y += fit(x, 'CO-WORKING', m, y, tw, big) + m * 0.75; y += body(x, s, c.intro, { x: m, y, size: 60 * t1, color: big, max: w }) + m * 1.9;
    // Name, days and price in three columns on one baseline.
    const row = z * (1.55 + 0.95 * g), cap = capOf(x, TEXT, z); let base = y + cap;
    for (const [n, d, p] of c.items) { x.globalAlpha = 0.4; x.fillStyle = col; x.fillRect(m, base - cap - (row - cap) / 2, w, 2); x.globalAlpha = 1; body(x, s, n, { x: m, y: base, from: 'bottom', size: z, color: col }); if (d) body(x, s, d, { x: m + w * 0.42, y: base, from: 'bottom', size: z, color: col }); body(x, s, nice(p), { x: W - m, align: 'right', y: base, from: 'bottom', size: z, color: col }); base += row; }
    if (c.note) body(x, s, c.note, { x: m, y: H - m, from: 'bottom', size: 25, color: col, max: w });
  }
  function banner(x, s, c, W, H, img) {
    const m = W * Math.max(s.grid.margin * 0.7, 2.5) / 100, pw = W * Math.min(72, Math.max(38, s.grid.photo)) / 100, left = s.grid.align !== 'right', bw = W - pw, x0 = left ? 0 : pw, w = bw - 2 * m, px = x0 + m, col = ink(s, 'main', true), [h1, t1] = scaleOf(s, 'banner');
    ground(x, s, 'main', W, H); photo(x, s, img, left ? bw : 0, 0, pw, H, { fy: PHOTOS[c.photo]?.fy ?? 0.62 });
    const lw = Math.min(w, W * s.grid.logoSize / 100 * 0.55); logo(x, px, m, lw, col);
    // Everything else is stacked up from the bottom margin.
    let y = H - m; const o = { x: px, from: 'bottom', size: 50 * t1, color: col, max: w }; if (c.price) { head(x, s, nice(c.price), { ...o, y }); y -= o.size * 1.5; }
    y -= head(x, s, c.name, { ...o, y, dry: 1 }); head(x, s, c.name, { ...o, y: H - m - (c.price ? o.size * 1.5 : 0) }); const hw = w * Math.min(1, h1), gap = 13 * s.grid.gap, hh = [c.word.toUpperCase(), 'OF THE WEEK'].reduce((n, t) => n + fit(x, t, px, 0, hw, 'transparent'), gap); weekly(x, s, c.word, px, Math.max(m + lw * 0.231 + 20, y - m * 1.1 - hh), hw, col, gap);
  }

  /* ---- Instagram grid, 3:4 ---- */
  // Twelve posts in the order of the profile. Photos and colour take turns, so the grid stays calm.
  const FEED = [['dish'], ['photo', 'mangochia'], ['logo', '', 'main'], ['words', '', 'light'], ['photo', 'cappuccino'], ['event', '', 'second'], ['photo', 'focaccia'], ['pass', '', 'main'], ['photo', 'bananabread'], ['photo', 'oats'], ['logo', '', 'light'], ['photo', 'icedlatte']].map(([t, img, bg]) => ({ t, img: img || 'caponata', bg: bg || 'main' }));
  const POSTS = [['dish', 'Dish of the week'], ['photo', 'Photo'], ['logo', 'Logo'], ['words', 'Headline'], ['event', 'Announcement'], ['pass', 'Coworking price']];
  function tile(x, s, F, content, images) {
    const W = 1080, H = 1440, m = 76; const L = layouts[s.layout]; if (F.t !== 'photo' && L) return F.t === 'dish' ? L.dish(x, s, content.dish, W, H, images[content.dish.photo], undefined, images) : L.tile(x, s, F, content, W, H, images);
    if (F.t === 'dish') return dishPost(x, s, content.dish, W, H, images[content.dish.photo]);
    if (F.t === 'photo') return photo(x, s, images[F.img], 0, 0, W, H, { fy: PHOTOS[F.img].fy ?? 0.5 });
    const big = ink(s, F.bg, true, F.bg === 'light' ? 'main' : 'light'), small = ink(s, F.bg, false); ground(x, s, F.bg, W, H); const T = { x: m, max: W - 2 * m, color: big };
    if (F.t === 'logo') logo(x, W * 0.17, H / 2 - W * 0.124, W * 0.66, big, true);
    if (F.t === 'words') head(x, s, content.notice.head, { ...T, y: H - m - 60, from: 'bottom', size: 300 });
    if (F.t === 'event') { head(x, s, content.event.title, { ...T, y: m, size: 190 }); body(x, s, [content.event.date, content.event.time].filter(Boolean).join('\n'), { ...T, y: H - m, from: 'bottom', size: 60, color: small }); }
    if (F.t === 'pass') { const [n, , p] = content.price.items[0] || ['', '', '']; fit(x, 'CO-WORKING', m, m, W - 2 * m, big); head(x, s, [n, nice(p)].filter(Boolean).join('\n'), { ...T, y: H - m, from: 'bottom', size: 150 }); }
  }

  const layouts = {}; // Other compositions, filled by layouts.js.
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
    (layouts[style.layout]?.[id] || M.draw)(x, style, M.data(content), M.W, M.H, M.img && images[M.img(content)], extra, images);
  }
  // Free drawing for the brandbook slides, with the same parts the materials use.
  function custom(canvas, W, H, pxWidth, fn) {
    canvas.width = Math.round(pxWidth); canvas.height = Math.round(H * pxWidth / W);
    const x = canvas.getContext('2d'); x.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); x.imageSmoothingQuality = 'high'; fn(x);
  }
  return { layouts, kit: { HEAVY, BLOCK, TEXT, setFont, widthOf, wrap, even, capOf, text, cased, head, body, scaleOf, fit, tint, shadeTop, nice, DROP }, custom, ground, photo, tint, tile, FEED, POSTS, HEADLINE, DEFAULT, PHOTOS, MATERIALS, SIX: ['dish', 'event', 'notice', 'menu', 'price', 'banner'], BGS, pairs, ink, problems, render, logo, SAFE_TOP, SAFE_BOTTOM };
})();
