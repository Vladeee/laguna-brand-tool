// Style defaults, colour pairs, photos and the drawing helpers. The materials themselves are in layouts.js.
const Engine = (() => {
  const HEAVY = '"Block Berthold Heavy"', BLOCK = '"Block Berthold"', TEXT = 'Arial, Arimo, sans-serif';
  const LOGO = new Path2D(LOGO_PATH), TAU = Math.PI * 2;

  // A text style. size: per cent of the size each template is drawn at, lh: line height, track: letter spacing and word: extra word space in hundredths of an em, color: a palette role, or auto for the one that reads best.
  const FONTS = { heavy: HEAVY, bold: BLOCK, arial: TEXT };
  const T = (font, size, lh, track = 0, word = 0, kase = 'typed') => ({ font, size, lh, track, word, case: kase, color: 'auto' });
  // Everything a theme sets for all templates. own holds what single templates change: own[template][group][key].
  const theme = (colors, depth, paper, layout, tHead, tSub, tBody, tList, tSmall) => ({
    colors: Object.fromEntries(colors.split(' ').map((c, i) => [['main', 'second', 'accent', 'light', 'dark'][i], '#' + c])), layout, tHead, tSub, tBody, tList, tSmall,
    art: { depth, paper, tint: 85 }, photo: { light: 0, contrast: 0, warmth: 0, saturation: 0 }, grid: { logoSize: 32, overlap: true },
    // Four columns. A4 in millimetres, Instagram in pixels of a 1080 wide post. gutter: between columns, gap: between blocks, head and text: columns the headline and the text take.
    gridPrint: { x: 15, top: 15, bottom: 15, gutter: 5, gap: 9, head: 4, text: 4 }, gridDigital: { x: 60, top: 60, bottom: 60, gutter: 24, gap: 48, head: 4, text: 4 },
    bg: {}, own: {} // bg: what a template stands on, 'photo' or a colour. Empty means the choice of the arrangement.
  });
  const plain = () => [T('bold', 100, 0.86, 0, -9), T('bold', 100, 0.96, 0, -9), T('arial', 100, 1.4), T('arial', 100, 1.4), T('arial', 100, 1.4)];
  const THEMES = [
    theme('C53223 015FA7 A1291D F5F5F5 171C15', 0.9, 0, 'classic', ...plain()),
    theme('738967 9C3632 C53223 F5F5F5 171C15', 0, 0, 'classic', ...plain()),
    theme('7F9871 D4BFB9 9C3632 F5F5F5 171C15', 0, 0, 'classic', ...plain()),
    theme('084733 F17147 F5BE3D F8F3E7 5A0F08', 0, 0, 'air', T('bold', 94, 0.86, 0, -9, 'upper'), T('bold', 72, 0.96, 0, -9, 'upper'), T('arial', 100, 1.4), T('arial', 100, 1.4), T('arial', 100, 1.4)),
    theme('015D2C C9B9A6 8DB59A F3F3EB 1B1A17', 0, 0, 'blocks', T('bold', 57, 0.93, 3.5, -9, 'upper'), T('arial', 48, 1.6, 12, 0, 'upper'), T('arial', 62, 1.6, 12, 0, 'upper'), T('arial', 86, 1.4), T('arial', 82, 1.6, 12, 0, 'upper')),
    theme('C85C43 251A15 8E2A1E D3C0A6 1A100C', 0, 60, 'press', T('heavy', 75, 0.86, 0, -1, 'upper'), T('bold', 103, 1.02, 0, -9, 'upper'), T('bold', 129, 1.02, 0, -9, 'upper'), T('arial', 100, 1.4), T('arial', 82, 1.6, 12, 0, 'upper')),
    theme('A4431C 2C4630 FFA4B0 E9E2D4 33170D', 0, 45, 'label', T('bold', 66, 0.93, 2, -9, 'upper'), T('bold', 78, 1, 0, -9, 'upper'), T('arial', 86, 1.4), T('arial', 100, 1.4), T('arial', 100, 1.4))
  ];
  // The theme in use lives at the top level, the others wait in themes.
  const DEFAULT = { pal: 0, themes: THEMES, story: 'A', ...JSON.parse(JSON.stringify(THEMES[0])) };

  // cy: the middle of the subject inside the 1080 x 1920 photo. plate: its outline, for the "dish over headline" device.
  const PHOTOS = {
    caponata: { name: 'caponata topped with eggs', cy: 1170, plate: [532, 1170, 525, 400, 0], extra: [[700, 860], [778, 752], [800, 748], [935, 835], [955, 920], [860, 1050]] },
    bananabread: { name: 'homemade banana bread', cy: 1240, plate: [540, 1263, 548, 412, 0] },
    focaccia: { name: 'chickpea focaccia sandwich', cy: 610, fy: 0.12 },
    mangochia: { name: 'matcha chia mango parfait', cy: 690 },
    oats: { name: 'overnight oats with caramelized bananas', cy: 1380 },
    cappuccino: { name: 'cappuccino', cy: 930 },
    icedlatte: { name: 'iced latte', cy: 900 }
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
      out.push({ key: bg + '/' + ink, bg, ink, ratio, level: ratio >= 4.5 ? 'all' : ratio >= HEADLINE ? 'large' : 'no' });
    }
    return out;
  }
  // Text colour for a background: the first readable pair, in order of preference.
  function ink(s, bg, large, want) {
    const ok = pairs(s).filter(p => p.bg === bg && p.level !== 'no' && (large || p.level === 'all'));
    const hit = (want && ok.find(p => p.ink === want)) || ok.find(p => p.ink === 'light') || ok.find(p => p.ink === 'dark') || ok[0];
    if (hit) return s.colors[hit.ink];
    return Color.contrast(s.colors[bg], '#FFFFFF') > Color.contrast(s.colors[bg], '#000000') ? '#FFFFFF' : '#000000';
  }

  /* ---- photo treatment ---- */
  const cache = new Map();
  function treated(img, p) {
    if (!p.light && !p.contrast && !p.warmth && !p.saturation) return img;
    const key = img.src + JSON.stringify(p);
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = 1080; c.height = Math.round(1080 * img.naturalHeight / img.naturalWidth);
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
  // Text block, always set from the left. y is the top of the capitals, or the last baseline with from: 'bottom', so margins are measured from the letters and not from the empty space around them.
  // Returns the distance from that top to the last baseline.
  function text(x, t, o) {
    const font = o.font || TEXT, cap = capOf(x, font, o.size); setFont(x, font, o.size, o.weight); x.fillStyle = o.color; x.textBaseline = 'alphabetic';
    gapOf = (o.word || 0) * o.size; const tr = (o.track || 0) * o.size, lh = o.size * (o.lh || 1.25), ls = o.balance ? even(x, t, o.max, tr) : wrap(x, t, o.max || 1e9, tr), first = x.measureText(ls[0]), asc = o.size >= 60 ? Math.max(cap * 0.75, first.actualBoundingBoxAscent) : cap, h = asc + lh * (ls.length - 1);
    let y = o.from === 'bottom' ? o.y - lh * (ls.length - 1) : o.y + asc;
    if (!o.dry) for (const l of ls) {
      const a = x.measureText(l[0] || ''), big = o.size >= 60; // Big letters stand on the margin with their ink.
      line(x, l, o.x + (big ? a.actualBoundingBoxLeft : 0), y, tr); y += lh;
    }
    gapOf = 0; return h;
  }
  const DROP = 0.24; // Room below a headline baseline for g, p and y.
  // A text in one of the styles. o: place, size in pixels, colour. Arial tightens a little as it grows.
  function styled(x, s, key, t, o) {
    const v = s[key], snug = v.font !== 'arial' ? 0 : o.size >= 90 ? 0.03 : o.size >= 56 ? 0.02 : o.size >= 40 ? 0.01 : 0;
    return text(x, cased(v, t), { font: FONTS[v.font], lh: v.lh, word: v.word / 100, balance: 1, ...o, track: v.track / 100 - snug });
  }
  const cased = (v, t) => v.case === 'lower' ? t.toLowerCase() : v.case === 'upper' ? t.toUpperCase() : t;
  // Headline line set to an exact width. y is the cap top. Returns cap height.
  function fit(x, t, px, y, w, color, track = 0, font = BLOCK) {
    setFont(x, font, 100); const m = x.measureText(t), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight + track * 100 * ([...t].length - 1), k = w / ink;
    setFont(x, font, 100 * k); x.fillStyle = color; x.textBaseline = 'alphabetic';
    const cap = m.actualBoundingBoxAscent * k; line(x, t, px + m.actualBoundingBoxLeft * k, y + cap, track * 100 * k); return cap;
  }
  function logo(x, px, py, w, color, sub) {
    const k = w / 334; x.save(); x.translate(px, py); x.scale(k, k); x.translate(-33, -14); x.fillStyle = color; x.fill(LOGO); x.restore();
    if (sub) { setFont(x, TEXT, 100); const s = w / (widthOf(x, 'cafe&coworking', 0) / 100); setFont(x, TEXT, s); x.textBaseline = 'alphabetic'; x.fillStyle = color; line(x, 'cafe&coworking', px, py + w * 0.36, 0); }
    return w * (sub ? 0.36 : 0.231);
  }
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
  const SAFE_TOP = 269, SAFE_BOTTOM = 384; // Instagram covers these parts of a story.
  const nice = t => t.replace(/(\d) (?=\d{3})/g, '$1\u202F').replace(/ (?=\D*$)/, '\u00A0'); // 11 000 rs never breaks
  function shadeTop(x, s, W, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(0,0,0,${0.62 * s.art.tint / 100})`); g.addColorStop(0.45, `rgba(0,0,0,${0.42 * s.art.tint / 100})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, h); }

  /* ---- Instagram grid, 3:4 ---- */
  // Twelve posts in the order of the profile. Photos and colour take turns, so the grid stays calm.
  const FEED = [['dish'], ['photo', 'mangochia'], ['logo', '', 'main'], ['words', '', 'light'], ['photo', 'cappuccino'], ['event', '', 'second'], ['photo', 'focaccia'], ['pass', '', 'main'], ['photo', 'bananabread'], ['photo', 'oats'], ['logo', '', 'light'], ['photo', 'icedlatte']].map(([t, img, bg]) => ({ t, img: img || 'caponata', bg: bg || 'main' }));
  const POSTS = [['dish', 'Dish of the week'], ['photo', 'Photo'], ['logo', 'Logo'], ['words', 'Headline'], ['event', 'Announcement'], ['pass', 'Coworking price']];

  // Free drawing for the brandbook slides, with the same parts the materials use.
  function custom(canvas, W, H, pxWidth, fn) {
    canvas.width = Math.round(pxWidth); canvas.height = Math.round(H * pxWidth / W);
    const x = canvas.getContext('2d'); x.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); x.imageSmoothingQuality = 'high'; fn(x);
  }
  return { FONTS, kit: { TEXT, setFont, capOf, cased, styled, fit, tint, shadeTop, nice, DROP }, custom, ground, photo, FEED, POSTS, HEADLINE, VISIBLE: 1.6, DEFAULT, PHOTOS, BGS, ink, logo, SAFE_TOP, SAFE_BOTTOM };
})();
