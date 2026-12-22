// Colour maths: OKLCH, contrast, harmony wheels, photo palettes.
const Color = (() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const hex = c => '#' + c.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const valid = s => /^#[0-9a-f]{6}$/i.test(s);
  const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const gam = v => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  const lum = h => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  function lab(h) {
    const [r, g, b] = rgb(h).map(lin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function labRaw([L, a, b]) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  }
  const labHex = v => hex(labRaw(v).map(x => gam(clamp(x))));
  const lch = h => { const [L, a, b] = lab(h); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; };
  // Lowers chroma until the colour fits in sRGB, so hue and lightness hold.
  function lchHex(L, C, H) {
    const r = H * Math.PI / 180;
    for (let c = C; ; c -= 0.004) {
      const v = [L, Math.max(0, c) * Math.cos(r), Math.max(0, c) * Math.sin(r)];
      if (c <= 0 || labRaw(v).every(x => x >= -0.001 && x <= 1.001)) return labHex(v);
    }
  }

  function hsl(h) {
    const [r, g, b] = rgb(h), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const H = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [H * 60, s, l];
  }
  function hslHex(H, s, l) {
    const f = n => { const k = (n + H / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return hex([f(0), f(8), f(4)]);
  }

  // Painter's wheel (red, yellow, blue primaries): wheel angle -> screen hue, every 30 degrees.
  const RYB = [0, 17, 33, 45, 60, 90, 130, 175, 215, 250, 280, 320, 360];
  const toScreen = a => { a = (a % 360 + 360) % 360; const i = Math.floor(a / 30); return RYB[i] + (RYB[i + 1] - RYB[i]) * (a % 30) / 30; };
  const toPaint = h => { let i = 0; while (i < 11 && h >= RYB[i + 1]) i++; return i * 30 + (h - RYB[i]) / (RYB[i + 1] - RYB[i]) * 30; };

  function angle(h, wheel) {
    if (wheel === 'even') return lch(h)[2];
    const H = hsl(h)[0];
    return wheel === 'paint' ? toPaint(H) : H;
  }
  function atAngle(h, a, wheel) {
    a = (a % 360 + 360) % 360;
    if (wheel === 'even') { const [L, C] = lch(h); return lchHex(L, C, a); }
    const [, s, l] = hsl(h);
    return hslHex(wheel === 'paint' ? toScreen(a) : a, s, l);
  }
  const rotate = (h, d, wheel) => atAngle(h, angle(h, wheel) + d, wheel);

  // Darkens a colour just enough to carry the given text colour.
  function readable(h, text, min = 4.5) {
    let [L, C, H] = lch(h), out = h;
    while (contrast(out, text) < min && L > 0.12) { L -= 0.01; out = lchHex(L, C, H); }
    return out;
  }
  const scale = (h, k) => hex(rgb(h).map(v => v * k));
  const mono = h => { const [L, C, H] = lch(h); return [0.32, 0.46, 0.62, 0.78, 0.92].map(l => lchHex(l, l > 0.85 ? C * 0.35 : C * (l < 0.4 ? 0.75 : 0.95), H)); };
  const neutrals = h => { const H = lch(h)[2]; return [lchHex(0.975, 0.008, H), lchHex(0.93, 0.02, H), lchHex(0.38, 0.03, H), lchHex(0.24, 0.03, H)]; };

  function fromPhoto(img, k = 6) {
    const c = document.createElement('canvas'); c.width = 45; c.height = 80;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 45, 80);
    const d = x.getImageData(0, 0, 45, 80).data, p = [];
    for (let i = 0; i < d.length; i += 4) p.push(lab(hex([d[i] / 255, d[i + 1] / 255, d[i + 2] / 255])));
    const dist = (a, b) => (a[0] - b[0]) ** 2 + 2 * (a[1] - b[1]) ** 2 + 2 * (a[2] - b[2]) ** 2;
    let cs = [p.reduce((a, b) => Math.hypot(b[1], b[2]) > Math.hypot(a[1], a[2]) ? b : a)];
    while (cs.length < k) cs.push(p.reduce((best, q) => { const m = Math.min(...cs.map(s => dist(q, s))); return m > best.m ? { m, q } : best; }, { m: -1 }).q);
    for (let n = 0; n < 8; n++) {
      const g = cs.map(() => [0, 0, 0, 0]);
      for (const q of p) { let b = 0, m = 9; cs.forEach((s, i) => { const v = dist(q, s); if (v < m) { m = v; b = i; } }); g[b][0] += q[0]; g[b][1] += q[1]; g[b][2] += q[2]; g[b][3]++; }
      cs = g.map((s, i) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cs[i]);
    }
    return cs.sort((a, b) => Math.hypot(b[1], b[2]) - Math.hypot(a[1], a[2])).map(labHex);
  }

  const SCHEMES = [
    ['Complementary', [180], 'Opposite colours. The strongest contrast.'],
    ['Split complementary', [150, 210], 'Both neighbours of the opposite colour. Strong, but softer.'],
    ['Analogous', [-30, 30], 'Neighbours on the wheel. Calm and close.'],
    ['Analogous + accent', [-30, 30, 180], 'Calm neighbours with one opposite accent.'],
    ['Triadic', [120, 240], 'Three evenly spaced colours. Lively and balanced.'],
    ['Square', [90, 180, 270], 'Four evenly spaced colours. Best with one leader.'],
    ['Rectangle', [60, 180, 240], 'Two complementary pairs.']
  ];
  return { rgb, hex, valid, contrast, lch, lchHex, rotate, angle, atAngle, readable, scale, mono, neutrals, fromPhoto, SCHEMES };
})();
