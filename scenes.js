// The six video templates. Each one draws a single frame for time t (seconds) on a canvas W wide and H tall (short side 1080).
const DUR = 15, FPS = 30;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const prog = (t, a, d) => clamp((t - a) / d);
const out = p => 1 - (1 - p) ** 3;
const inOut = p => p < .5 ? 4 * p ** 3 : 1 - ((-2 * p + 2) ** 3) / 2;
const back = p => 1 + 2.4 * ((p - 1) ** 3) + 1.4 * ((p - 1) ** 2);
const lerp = (a, b, p) => a + (b - a) * p;
const TAU = Math.PI * 2;
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, p) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], p)).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const on = (h, dark = '#22101c', light = '#ffffff') => (lum(h) + .05) / (lum(dark) + .05) > 1.05 / (lum(h) + .05) ? dark : light;

const F = { fat: 'Shrikhand', serif: '"DM Serif Display"', tall: 'Anton', sans: 'Gabarito', clean: 'Outfit' };
const fontOf = (f, size, w = 400) => `${w} ${size}px ${F[f]}, "Noto Sans Devanagari", sans-serif`;

function wrap(c, txt, max) {
  const res = [];
  for (const para of String(txt).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/)) {
      const next = line ? line + ' ' + w : w;
      if (line && c.measureText(next).width > max) { res.push(line); line = w; } else line = next;
    }
    if (line) res.push(line);
  }
  return res;
}
function measure(c, txt, o) {
  let size = o.size, ls;
  for (;;) {
    c.font = fontOf(o.f, size, o.w);
    ls = wrap(c, txt, o.max);
    if (size <= 22 || (ls.length <= (o.lines || 3) && ls.every(l => c.measureText(l).width <= o.max))) break;
    size *= .94;
  }
  // Even out line lengths so a single word is not left alone on the last line.
  if (ls.length > 1) for (let m = o.max; m > o.max * .5; m -= o.max * .03) { const b = wrap(c, txt, m); if (b.length > ls.length || b.some(l => c.measureText(l).width > o.max)) break; ls = b; }
  return { size, ls, lh: size * (o.lh || 1.12), h: ls.length * size * (o.lh || 1.12) };
}
// Draws a block of text. y is its top. p is the reveal, 0 to 1. Returns the height used.
function text(c, txt, x, y, o) {
  if (!txt) return 0;
  const m = measure(c, txt, o), p = o.p ?? 1;
  c.save(); c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = o.color;
  const n = m.ls.length;
  m.ls.forEach((l, i) => {
    const q = out(clamp(p * (1 + .25 * (n - 1)) - .25 * i));
    if (q <= 0) return;
    c.globalAlpha = q * (o.a ?? 1); const yy = y + m.lh * (i + .5) + (1 - q) * m.size * .6; if (o.grad) c.fillStyle = metal(c, yy - m.size * .5, yy + m.size * .42, o.grad); if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = m.size * .22 * Math.abs(c.getTransform().a); }
    c.fillText(l, x, yy);
  });
  c.restore();
  return m.h;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function logo(c, d, cx, cy, w, h, p = 1) {
  if (!d.logo || p <= 0) return;
  const k = Math.min(w / d.logo.width, h / d.logo.height), lw = d.logo.width * k, lh = d.logo.height * k, pad = d.plate ? 34 : 0, s = back(p);
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha = clamp(p * 3);
  if (d.plate) { c.fillStyle = 'rgba(20,8,16,.22)'; rr(c, -lw / 2 - pad, -lh / 2 - pad + 12, lw + pad * 2, lh + pad * 2, 30); c.fill(); c.fillStyle = '#fff'; rr(c, -lw / 2 - pad, -lh / 2 - pad, lw + pad * 2, lh + pad * 2, 30); c.fill(); }
  c.imageSmoothingQuality = 'high'; c.drawImage(d.logo, -lw / 2, -lh / 2, lw, lh); c.restore();
}
// Closing card: logo, business name, offer and contact stacked and centred on cy.
function card(c, W, cy, t, d, o) {
  const max = Math.min(o.max || W * .82, 1300), parts = [], gap = 44, lh = o.logoH || 260;
  if (d.logo) parts.push({ h: lh + (d.plate ? 68 : 0), draw: (y, p) => logo(c, d, W / 2, y + (lh + (d.plate ? 68 : 0)) / 2, max * .8, lh, p) });
  if (d.name) { const s = { f: o.f, w: o.w, size: d.logo ? 92 : 170, max, lines: 2, color: o.ink }; parts.push({ h: measure(c, d.name, s).h, draw: (y, p) => text(c, d.name, W / 2, y, { ...s, p }) }); }
  if (d.offer) { const s = { f: 'sans', w: 700, size: 68, max: max - 90, lines: 2, color: o.chipInk }, m = measure(c, d.offer, s); c.font = fontOf('sans', m.size, 700); const w = Math.max(...m.ls.map(l => c.measureText(l).width)) + 90;
    parts.push({ h: m.h + 48, draw: (y, p) => { if (p <= 0) return; const k = back(p); c.save(); c.translate(W / 2, y + m.h / 2 + 24); c.scale(k, k); c.fillStyle = o.chip; rr(c, -w / 2, -m.h / 2 - 24, w, m.h + 48, 26); c.fill(); c.restore(); text(c, d.offer, W / 2, y + 24, { ...s, p: clamp(p * 1.5 - .4) }); } }); }
  if (d.contact) { const s = { f: 'sans', w: 600, size: 56, max, lines: 2, color: o.ink }; parts.push({ h: measure(c, d.contact, s).h, draw: (y, p) => text(c, d.contact, W / 2, y, { ...s, p }) }); }
  let y = cy - (parts.reduce((s, p) => s + p.h, 0) + gap * (parts.length - 1)) / 2;
  parts.forEach((q, i) => { q.draw(y, prog(t, i * .32, .7)); y += q.h + gap; });
}
function snow(c, W, H, t, seed, n, min, max) {
  const r = rng(seed); n = Math.round(n * W / 1080); c.save(); c.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { const s = lerp(min, max, r()), x = r() * W, y = r() * H, v = 60 + s * 14, ph = r() * TAU; c.globalAlpha = .55 + r() * .45; c.beginPath(); c.arc((x + Math.sin(t * .8 + ph) * 34 + W) % W, (y + t * v) % (H + 40) - 20, s, 0, TAU); c.fill(); }
  c.restore();
}
function skyline(c, W, base, seed, col, lit, minH, maxH) {
  const r = rng(seed); let x = -20;
  while (x < W) {
    const w = 70 + r() * 110, h = lerp(minH, maxH, r()), k = r(); c.fillStyle = col; c.fillRect(x, base - h, w + 1, h);
    if (k > .7) { c.beginPath(); c.moveTo(x, base - h + 1); c.lineTo(x + w / 2, base - h - 62); c.lineTo(x + w, base - h + 1); c.fill(); } else if (k > .5) { c.beginPath(); c.arc(x + w / 2, base - h + 1, w / 2, Math.PI, 0); c.fill(); }
    if (lit) for (let yy = base - h + 24; yy < base - 30; yy += 36) for (let xx = x + 15; xx < x + w - 18; xx += 27) if (r() > .56) { c.fillStyle = lit; c.fillRect(xx, yy, 11, 17); }
    x += w + 3;
  }
}

function shop(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, lit = inOut(prog(t, .9, .5)), G = H * (tall ? .86 : .9);
  const g = c.createLinearGradient(0, 0, 0, G); g.addColorStop(0, '#050d24'); g.addColorStop(.55, '#143a5e'); g.addColorStop(1, '#6f8fae'); c.fillStyle = g; c.fillRect(0, 0, W, H); { const r = rng(77); c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = .3 + .6 * r(); c.beginPath(); c.arc(r() * W, r() * G * .6, 1 + r() * 2.2, 0, TAU); c.fill(); } c.globalAlpha = 1; const mx = W * (tall ? .91 : .88), my = H * (tall ? .045 : .13); pool(c, mx, my, 340, '#bfe4ff', .45); c.fillStyle = '#f4fbff'; c.beginPath(); c.arc(mx, my, tall ? 44 : 48, 0, TAU); c.fill(); } snow(c, W, G, t, 2, 60, 2, 4); pool(c, W / 2, G, W * .75, '#ff9a5c', .4 * lit);
  c.save(); const zoom = 1 + t * .004; c.translate(W / 2, G); c.scale(zoom, zoom); c.translate(-W / 2, -G);
  const r = rng(14); let x = -60; while (x < W + 40) { const w = 170 + r() * 90, h = (tall ? 360 : 210) + r() * (tall ? 260 : 120); c.fillStyle = '#1c3f5c'; c.fillRect(x, G - h, w, h); c.beginPath(); c.moveTo(x - 14, G - h + 2); c.lineTo(x + w / 2, G - h - 96); c.lineTo(x + w + 14, G - h + 2); c.fill(); c.strokeStyle = '#e8f4f5'; c.lineWidth = 18; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 10, G - h); c.lineTo(x + w / 2, G - h - 92); c.lineTo(x + w + 10, G - h); c.stroke(); for (let i = 0; i < 3; i++) { c.fillStyle = r() > .4 ? '#ffd98a' : '#12304a'; c.fillRect(x + 30 + (i % 2) * 70, G - h + 40 + (i >> 1) * 100, 38, 54); } x += w + 6; }
  c.save(); c.translate(W / 2, G); const s = tall ? 1 : .66; c.scale(s, s); const bw = 880, bh = 860, L = -bw / 2, wall = '#f3e3cf', wd = '#d9c0a2';
  { const q = c.createLinearGradient(L, -bh, -L, 0); q.addColorStop(0, mix('#8d6a58', '#f7dfc2', lit)); q.addColorStop(1, mix('#5e4438', '#c98f66', lit)); c.fillStyle = q; } c.fillRect(L, -bh, bw, bh); c.strokeStyle = '#5a2f1c2e'; c.lineWidth = 3; for (let y = -bh + 40, j = 0; y < 0; y += 40, j++) { c.beginPath(); c.moveTo(L, y); c.lineTo(-L, y); c.stroke(); for (let x = L + (j % 2 ? 44 : 88); x < -L; x += 88) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 40); c.stroke(); } } c.fillStyle = '#2a0f0a4d'; c.fillRect(L + bw - 70, -bh, 70, bh); c.fillStyle = '#7b3a2c'; c.fillRect(L - 24, -bh - 40, bw + 48, 56); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(L - 36, -bh - 34); c.bezierCurveTo(L + 60, -bh - 104, L + 260, -bh - 72, 0, -bh - 88); c.bezierCurveTo(240, -bh - 108, 380, -bh - 64, -L + 36, -bh - 34); for (let i = 8; i >= 0; i--) c.quadraticCurveTo(L - 36 + (i + .5) * 106, -bh - 34 + (i % 2 ? 52 : 26), L - 36 + i * 106, -bh - 30); c.fill();
  c.fillStyle = mix(M, '#000000', .3); rr(c, L + 50, -bh + 50, bw - 100, 176, 14); c.fill(); c.strokeStyle = metal(c, -bh + 60, -bh + 220); c.lineWidth = 9; rr(c, L + 64, -bh + 64, bw - 128, 148, 8); c.stroke();
  const sg = { f: 'serif', size: 96, max: bw - 180, lines: 2, lh: 1.02, color: mix('#8d7d74', '#fff3d6', lit), glow: lit > .5 ? '#ffb347' : null }, sm = measure(c, d.name || 'Your business', sg); text(c, d.name || 'Your business', 0, -bh + 138 - sm.h / 2, sg);
  const glow = mix('#35535c', '#ffd27a', lit); c.fillStyle = '#6b2f24'; c.fillRect(L + 60, -530, 500, 440); c.fillStyle = glow; c.fillRect(L + 80, -510, 460, 400); c.fillStyle = mix('#2b4650', '#ffe7ae', lit); c.beginPath(); c.moveTo(L + 80, -510); c.lineTo(L + 300, -510); c.lineTo(L + 130, -110); c.lineTo(L + 80, -110); c.fill();
  pool(c, L + 310, -310, 420, '#ff9a3d', .34 * lit);
  if (d.logo) { const k = Math.min(330 / d.logo.width, 200 / d.logo.height); c.fillStyle = '#fff'; rr(c, L + 310 - d.logo.width * k / 2 - 22, -290 - d.logo.height * k / 2 - 22, d.logo.width * k + 44, d.logo.height * k + 44, 16); c.fill(); c.drawImage(d.logo, L + 310 - d.logo.width * k / 2, -290 - d.logo.height * k / 2, d.logo.width * k, d.logo.height * k); }
  else { [['#e5324a', 100, 90, 160], ['#1f8a70', 215, 130, 220], ['#fff', 365, 100, 130]].forEach(([col, xx, w, h]) => { c.fillStyle = col; c.fillRect(L + 60 + xx, -110 - h, w, h); c.fillStyle = col === '#fff' ? '#e5324a' : '#ffe2a6'; c.fillRect(L + 60 + xx + w / 2 - 9, -110 - h, 18, h); c.beginPath(); c.ellipse(L + 60 + xx + w / 2 - 20, -118 - h, 22, 13, .5, 0, TAU); c.ellipse(L + 60 + xx + w / 2 + 20, -118 - h, 22, 13, -.5, 0, TAU); c.fill(); }); }
  c.fillStyle = '#fff'; c.fillRect(L + 52, -96, 516, 24);
  c.fillStyle = mix(M, '#000000', .22); c.fillRect(L + 610, -530, 200, 530); c.fillStyle = glow; c.fillRect(L + 636, -500, 148, 250); c.fillStyle = '#ffe2a6'; c.beginPath(); c.arc(L + 780, -220, 11, 0, TAU); c.fill();
  c.lineWidth = 30; c.strokeStyle = '#1e6b4f'; c.beginPath(); c.arc(L + 710, -390, 54, 0, TAU); c.stroke(); c.fillStyle = '#e5324a'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(L + 710 + Math.cos(i * TAU / 7) * 54, -390 + Math.sin(i * TAU / 7) * 54, 9, 0, TAU); c.fill(); }
  for (let i = 0; i < 11; i++) { const aw = (bw - 40) / 11, ax = L + 20 + i * aw; c.fillStyle = i % 2 ? '#fff' : M; c.beginPath(); c.moveTo(ax + 6, -620); c.lineTo(ax + aw + 6 - 12 * (i > 5), -620); c.lineTo(ax + aw, -500); c.arc(ax + aw / 2, -500, aw / 2, 0, Math.PI); c.fill(); } { const q = c.createLinearGradient(0, -620, 0, -440); q.addColorStop(0, '#ffffff8c'); q.addColorStop(.3, '#ffffff1a'); q.addColorStop(.62, '#ffffff00'); q.addColorStop(1, '#2a020a73'); c.fillStyle = q; c.save(); c.beginPath(); for (let i = 0; i < 11; i++) { const aw = (bw - 40) / 11, ax = L + 20 + i * aw; c.moveTo(ax + 6, -620); c.lineTo(ax + aw, -620); c.lineTo(ax + aw, -500); c.arc(ax + aw / 2, -500, aw / 2, 0, Math.PI); } c.fill(); c.restore(); } pool(c, L + 710, -380, 220, '#ffab4d', .45 * lit); c.save(); c.beginPath(); c.rect(L + 80, -500, 460, 390); c.clip(); c.fillStyle = '#ffffff30'; c.beginPath(); c.moveTo(L + 420, -510); c.lineTo(L + 500, -510); c.lineTo(L + 330, -100); c.lineTo(L + 250, -100); c.fill(); c.restore();
  const bulbs = ['#ff5d73', '#ffd23f', '#5fe0d0', '#ffffff']; c.strokeStyle = '#3d2b2b'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 40; i++) { const xx = L + i * bw / 40, yy = -bh + 24 + Math.abs(Math.sin(i / 40 * Math.PI * 4)) * 30; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); for (let i = 0; i < 20; i++) { const xx = L + (i + .5) * bw / 20, yy = -bh + 32 + Math.abs(Math.sin((i + .5) / 20 * Math.PI * 4)) * 30, onb = lit * (Math.floor(t * 2 + i) % 3 ? 1 : .35); c.fillStyle = mix('#5b6a6a', bulbs[i % 4], onb); c.beginPath(); c.arc(xx, yy, 12, 0, TAU); c.fill(); if (onb > .5) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .9; put(c, bulbs[i % 4], xx, yy, 110); c.restore(); } }
  c.restore(); c.restore();
  { const q = c.createLinearGradient(0, G, 0, H); q.addColorStop(0, '#f3f8ff'); q.addColorStop(1, '#7f9cc4'); c.fillStyle = q; } c.beginPath(); c.moveTo(0, G + 6); c.bezierCurveTo(W * .3, G - 26, W * .6, G + 34, W, G - 8); c.lineTo(W, H); c.lineTo(0, H); c.fill(); if (lit) { c.save(); c.beginPath(); c.rect(0, G - 4, W, H - G); c.clip(); c.translate(W / 2 - 130 * s, G + 20); c.scale(1, .34); pool(c, 0, 0, 520 * s, '#ff8a2d', .42 * lit); pool(c, 400 * s, 0, 260 * s, '#ff8a2d', .3 * lit); c.restore(); } glints(c, 0, G, W, H - G, t, 5, 26, 70);
  snow(c, W, H, t, 6, 70, 4, 9); { const r = rng(15); c.save(); for (let i = 0; i < 16; i++) { const S = 60 + r() * 120, x = r() * W, y = (r() * H + t * (130 + S)) % (H + 200) - 100; c.globalAlpha = .1 + r() * .16; put(c, '#ffffff', x + Math.sin(t + i) * 40, y, S * 1.6); } c.restore(); }
  const a = 1 - prog(t, 8, .4), top = H * (tall ? .07 : .05), mx = W * .88;
  if (a > 0) { const h = text(c, d.headline, W / 2, top, { f: 'serif', size: tall ? 160 : 104, max: mx, lines: 2, lh: 1.02, grad: GOLD, glow: '#050d24', p: prog(t, 1.5, .9), a }); text(c, d.message, W / 2, top + h + 20, { f: 'sans', w: 500, size: tall ? 54 : 42, max: W * .8, lines: tall ? 3 : 2, lh: 1.22, color: '#fff', p: prog(t, 2.6, .9), a }); }
  if (t > 8.3) { const h = text(c, d.offer || d.headline, W / 2, top + 20, { f: 'serif', size: tall ? 140 : 100, max: mx, lines: 2, lh: 1.04, grad: GOLD, glow: '#050d24', p: prog(t, 8.4, .9) }); text(c, d.contact, W / 2, top + h + 50, { f: 'sans', w: 600, size: tall ? 56 : 44, max: mx, lines: 2, color: '#fff', p: prog(t, 9.1, .9) }); }
}

function sprig(c, x, y, rot, s) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineCap = 'round';
  [-.5, 0, .5].forEach((a, k) => { c.save(); c.rotate(a); c.strokeStyle = '#5a3b26'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -330); c.stroke(); for (let i = 0; i < 17; i++) { c.strokeStyle = i % 2 ? '#1b6a4b' : '#2f8a63'; c.lineWidth = 10; const yy = -30 - i * 18, l = 84 - i * 3.4; c.beginPath(); c.moveTo(-l, yy - l * .55); c.lineTo(0, yy); c.lineTo(l, yy - l * .55); c.stroke(); } c.restore(); });
  [[-26, -30], [28, -40], [2, 6]].forEach(([a, b]) => { c.fillStyle = '#b3182e'; c.beginPath(); c.arc(a, b, 27, 0, TAU); c.fill(); c.fillStyle = '#ff7f8c'; c.beginPath(); c.arc(a - 8, b - 9, 7, 0, TAU); c.fill(); }); c.restore();
}

// ---- Glossy designs. The 3D pictures they use are in the img folder. ----
const ART = {}; const artReady = [];
// The page uses half-size art, which is all the previews can show. Exports load the full-size files first (loadArt(true)).
const loadArt = full => artReady[full ? 1 : 0] ||= Promise.all(['hero-wide', 'hero-tall', 'digits', 'disco', 'heart', 'bags', 'ornaments'].map(async n => { let i; for (const src of full ? [`img/${n}.webp`] : [`img/s/${n}.avif`, `img/${n}.webp`]) { i = new Image(); i.src = src; try { await i.decode(); break; } catch { i = null; } } if (!i || (!full && ART[n]?.width > i.width)) return; ART[n] = i;
  if (n.startsWith('hero')) { const c = document.createElement('canvas'), w = c.width = i.width, h = c.height = i.height, g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0000'); q.addColorStop(.12, '#000'); q.addColorStop(.88, '#000'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, w, h); ART[n + '-soft'] = c; const b = document.createElement('canvas'); b.width = 9; b.height = 9; const k = b.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(i, 0, 0, 9, 9); ART[n + '-blur'] = b; } }));
let SPARK; function sparkle() {
  if (SPARK) return SPARK; SPARK = document.createElement('canvas'); SPARK.width = SPARK.height = 96; const c = SPARK.getContext('2d'), g = c.createRadialGradient(48, 48, 0, 48, 48, 22); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#fff3e6'); g.addColorStop(.4, '#ffc9a855'); g.addColorStop(1, '#ffc9a800'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
  for (const a of [0, Math.PI / 2]) { c.save(); c.translate(48, 48); c.rotate(a); const l = c.createLinearGradient(-46, 0, 46, 0); l.addColorStop(0, '#fff0'); l.addColorStop(.5, '#fff'); l.addColorStop(1, '#fff0'); c.fillStyle = l; c.beginPath(); c.moveTo(-46, 0); c.lineTo(0, -1.8); c.lineTo(46, 0); c.lineTo(0, 1.8); c.fill(); c.restore(); } return SPARK;
}
function glints(c, x, y, w, h, t, seed, n, size, round) {
  const r = rng(seed), S = sparkle(); c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { let u = r(), v = r(); const p = r() * TAU, k = .8 + r() * 1.5, s = size * (.3 + r() ** 2); if (round) { const a = u * TAU, q = Math.sqrt(v) * .47; u = .5 + Math.cos(a) * q; v = .5 + Math.sin(a) * q; } const a = Math.max(0, Math.sin(p + t * k * 1.6)) ** 7; if (a < .03) continue; c.globalAlpha = a; c.drawImage(S, x + u * w - s / 2, y + v * h - s / 2, s, s); } c.restore();
}
function sheen(c, W, H, p) { if (p <= 0 || p >= 1) return; const x = lerp(-W * .6, W * 1.4, p), g = c.createLinearGradient(x, 0, x + W * .35, W * .16); g.addColorStop(0, '#fff0'); g.addColorStop(.5, '#ffffff66'); g.addColorStop(1, '#fff0'); c.save(); c.globalCompositeOperation = 'overlay'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
function pane(c, x, y, w, h, p, tint = '#3a0a1e') {
  if (p <= 0) return; const s = lerp(.92, 1, out(p)); c.save(); c.globalAlpha = clamp(p * 1.6); c.translate(x + w / 2, y + h / 2); c.scale(s, s); c.translate(-w / 2, -h / 2); c.shadowColor = '#16020b99'; c.shadowBlur = 60; c.shadowOffsetY = 26; c.fillStyle = tint + '8c'; rr(c, 0, 0, w, h, 64); c.fill(); c.shadowColor = '#0000';
  let g = c.createLinearGradient(0, 0, w * .7, h); g.addColorStop(0, '#ffffff4d'); g.addColorStop(.4, '#ffffff0a'); g.addColorStop(1, '#ffffff1f'); c.fillStyle = g; rr(c, 0, 0, w, h, 64); c.fill(); g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fffffff0'); g.addColorStop(.3, '#ffffff4d'); g.addColorStop(1, '#ffffff8c'); c.strokeStyle = g; c.lineWidth = 3.5; rr(c, 2, 2, w - 4, h - 4, 62); c.stroke(); c.restore();
}
// Greeting and message as one block, centred on cy, on a glass pane if wanted.
function greet(c, W, H, t, d, o) {
  const a = 1 - prog(t, o.end, .4); if (t < o.start || a <= 0) return; const max = Math.min(W * .78, 1240), hd = { f: o.f, w: o.w, size: o.size, max, lines: 3, lh: 1.06, color: o.ink, grad: o.grad }, ms = { f: o.f === 'clean' ? 'clean' : 'sans', w: 400, size: 58, max: max * .94, lines: 4, lh: 1.28, color: o.ink };
  const h1 = d.headline ? measure(c, d.headline, hd).h : 0, h2 = d.message ? measure(c, d.message, ms).h + 38 : 0, top = o.top ?? o.cy - (h1 + h2) / 2;
  if (o.pane) { c.save(); c.globalAlpha = a; pane(c, W / 2 - max / 2 - 60, top - 76, max + 120, h1 + h2 + 152, prog(t, o.start, .6) * a, o.tint); c.restore(); }
  text(c, d.headline, W / 2, top, { ...hd, p: prog(t, o.start + .15, .9), a }); text(c, d.message, W / 2, top + h1 + 38, { ...ms, p: prog(t, o.start + .8, .9), a });
}

function glass27(c, W, H, t, d) {
  const tall = H > W * 1.2, n = tall ? 'hero-tall' : 'hero-wide', im = ART[n + '-soft'], bl = ART[n + '-blur']; c.fillStyle = '#2a0615'; c.fillRect(0, 0, W, H); const late = inOut(prog(t, 3.4, 1));
  if (im) { c.imageSmoothingQuality = 'high'; c.drawImage(bl, -W * .1, -H * .1, W * 1.2, H * 1.2); const k = W * (tall ? 1.34 : 1.2) / im.width * (1 + t * .008 + late * .35), w = im.width * k, h = im.height * k; if (late < 1) { c.globalAlpha = 1 - late; c.drawImage(im, W / 2 - w / 2 + (tall ? 0 : W * .005), H / 2 - h * (tall ? .4 : .37), w, h); c.globalCompositeOperation = 'screen'; c.globalAlpha = .55 * (1 - late); c.drawImage(im, W / 2 - w / 2 + (tall ? 0 : W * .005), H / 2 - h * (tall ? .4 : .37), w, h); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }
  if (d.color !== '#b3174a') { c.save(); c.globalCompositeOperation = 'hue'; c.fillStyle = d.color; c.fillRect(0, 0, W, H); c.restore(); }
  const g = c.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .5, Math.hypot(W, H) * .6); g.addColorStop(0, '#0000'); g.addColorStop(1, '#12010a8c'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = .18; c.fillStyle = d.color; c.fillRect(0, 0, W, H); c.restore();
  sheen(c, W, H, prog(t, .7, 1.3)); glints(c, 0, 0, W, H, t, 5, Math.round(W * H / 26000), 120); const tint = mix(d.color, '#12010a', .72);
  greet(c, W, H, t, d, { start: 3.7, end: 8.2, cy: H / 2, f: 'clean', w: 600, size: tall ? 148 : 128, ink: '#fff', pane: true, tint });
  if (t > 8.5) { const w = Math.min(W * .86, 1320), h = tall ? 1060 : 860; pane(c, W / 2 - w / 2, H / 2 - h / 2, w, h, prog(t, 8.5, .6), tint); card(c, W, H / 2, t - 8.8, d, { f: 'clean', w: 600, ink: '#fff', chip: '#ffe3da', chipInk: '#3a0a1e', logoH: tall ? 290 : 190, max: w - 130 }); sheen(c, W, H, prog(t, 10.4, 1.3)); }
}

function disco(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, up = inOut(prog(t, 2.6, .9)), up2 = inOut(prog(t, 8, .8)), D = tall ? lerp(lerp(860, 620, up), 420, up2) : lerp(lerp(700, 400, up), 270, up2), cx = W / 2, cy = lerp(-D, lerp(lerp(H * .46, H * (tall ? .27 : .235), up), H * (tall ? .16 : .15), up2), out(prog(t, 0, 1)));
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * .78); g.addColorStop(0, mix(M, '#ffffff', .22)); g.addColorStop(.32, M); g.addColorStop(1, mix(M, '#10010a', .82)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter'; const r = rng(12), R = Math.hypot(W, H) * .72; for (let i = 0; i < 7; i++) { const a = t * .22 + i * TAU / 7; c.fillStyle = mix(M, '#ffffff', .5); c.globalAlpha = .1; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R * 1.4, a, a + .16); c.fill(); }
  for (let i = 0; i < 150; i++) { const ring = .2 + r() * .95, a = r() * TAU + t * .22, q = ring * R, s = 9 + ring * 24, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * .92; c.globalAlpha = .12 + .4 * r() * (.6 + .4 * Math.sin(t * 2 + i)); c.fillStyle = i % 3 ? '#ffe9e2' : '#ffc2a6'; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, s, s * .62, 0, 0, TAU); c.fill(); c.restore(); } c.restore();
  c.strokeStyle = '#ffffffb0'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, cy - D * .47); c.stroke(); c.fillStyle = '#d9b9a6'; rr(c, cx - D * .045, cy - D * .5, D * .09, D * .06, 8); c.fill();
  if (ART.disco) { const f = Math.floor(t * 14) % 16, q = ART.disco.width / 4; c.imageSmoothingQuality = 'high'; c.drawImage(ART.disco, f % 4 * q, (f >> 2) * q, q, q, cx - D * .56, cy - D * .56, D * 1.12, D * 1.12); }
  glints(c, cx - D / 2, cy - D / 2, D, D, t * 1.5, 8, 26, D * .4, true); glints(c, 0, 0, W, H, t, 15, 40, 80);
  greet(c, W, H, t, d, { start: 3.2, end: 7.8, top: H * (tall ? .5 : .5), f: 'clean', w: 700, size: tall ? 176 : 132, ink: '#fff' });
  if (t > 8.5) card(c, W, H * (tall ? .56 : .64), t - 8.5, d, { f: 'clean', w: 700, ink: '#fff', chip: '#fff', chipInk: mix(M, '#10010a', .7), logoH: tall ? 300 : 170 });
}

function balloon(c, x, y, s, col, t, ph) {
  const sw = Math.sin(t * 1.1 + ph) * .07; c.save(); c.translate(x + Math.sin(t * .9 + ph) * 16, y); c.rotate(sw); c.scale(s, s); c.strokeStyle = '#ffffff99'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 132); c.bezierCurveTo(26, 220, -26, 290, 8 - sw * 260, 400); c.stroke();
  c.fillStyle = mix(col, '#000000', .25); c.beginPath(); c.moveTo(0, 118); c.lineTo(15, 140); c.lineTo(-15, 140); c.fill(); const g = c.createRadialGradient(-36, -52, 6, 0, 0, 140); g.addColorStop(0, mix(col, '#ffffff', .72)); g.addColorStop(.28, mix(col, '#ffffff', .22)); g.addColorStop(.68, col); g.addColorStop(1, mix(col, '#1a0410', .42)); c.fillStyle = g; c.beginPath(); c.moveTo(0, 124); c.bezierCurveTo(-62, 92, -102, 34, -102, -20); c.bezierCurveTo(-102, -84, -56, -124, 0, -124); c.bezierCurveTo(56, -124, 102, -84, 102, -20); c.bezierCurveTo(102, 34, 62, 92, 0, 124); c.fill();
  c.fillStyle = '#ffffffd9'; c.beginPath(); c.ellipse(-46, -62, 15, 31, .62, 0, TAU); c.fill(); c.globalAlpha = .4; c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(0, -16, 84, .15, 1.1); c.stroke(); c.restore();
}
function balloons(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, ink = on(M, '#3a0a1e'), g = c.createLinearGradient(0, 0, W * .4, H); g.addColorStop(0, mix(M, '#ffffff', .42)); g.addColorStop(.55, M); g.addColorStop(1, mix(M, '#7a1038', .3)); c.fillStyle = g; c.fillRect(0, 0, W, H); glints(c, 0, 0, W, H, t, 4, 46, 90);
  const cols = [mix(M, '#c4123f', .8), '#fff4ec', '#f2b56b', mix(M, '#ffffff', .55), mix(M, '#5b0d2e', .75)], r = rng(23), n = Math.round(15 * W / 1080), leave = inOut(prog(t, 7.4, 1)); for (let i = 0; i < n; i++) { const s = .5 + r() * .8, v = 70 + s * 70, x = r() * W, y0 = r() * (H + 900); balloon(c, x, H + 350 - ((y0 + t * v) % (H + 900)), s, cols[i % 5], t, r() * 6); }
  const B = tall ? 600 : Math.min(W * .27, 400), gx = tall ? 430 : B * .74; ['2', '0', '2', '7'].forEach((ch, i) => { const p = out(prog(t, .1 + i * .22, 1.3)), x = tall ? W / 2 + (i % 2 - .5) * gx : W / 2 + (i - 1.5) * gx, y = tall ? H * .3 + ((i > 1) - .5) * 470 : H * .27, yy = lerp(H + B, y, p) - leave * (H + B) * (1 + i * .12) + Math.sin(t * 1.5 + i * 1.4) * 13; if (yy < -B || yy > H + B) return; c.save(); c.translate(x, yy); c.strokeStyle = '#ffffffb0'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, B * .36); c.bezierCurveTo(30, B * .7, -30, B, 0, B * 1.5); c.globalAlpha = .7; c.stroke(); c.globalAlpha = 1; c.rotate(Math.sin(t * 1.2 + i * 2) * .045 + (i % 2 ? .04 : -.04)); c.imageSmoothingQuality = 'high'; if (ART.digits) c.drawImage(ART.digits, { 2: 0, 0: 1, 7: 2 }[ch] * ART.digits.height, 0, ART.digits.height, ART.digits.height, -B / 2, -B / 2, B, B); glints(c, -B * .34, -B * .36, B * .68, B * .7, t * 1.3, i + 40, 5, B * .3); c.restore(); });
  greet(c, W, H, t, d, { start: 2, end: 7.4, cy: H * (tall ? .74 : .72), f: 'clean', w: 700, size: tall ? 136 : 104, ink: '#fff', pane: true, tint: mix(M, '#3a0a1e', .75) });
  if (t > 8.2) { const w = Math.min(W * .86, 1320), h = tall ? 1060 : 860; pane(c, W / 2 - w / 2, H / 2 - h / 2, w, h, prog(t, 8.2, .6), mix(M, '#3a0a1e', .75)); card(c, W, H / 2, t - 8.5, d, { f: 'clean', w: 700, ink: '#fff', chip: '#ffd9a0', chipInk: '#3a0a1e', logoH: tall ? 290 : 190, max: w - 130 }); }
}

function sequins(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, alt = lum(M) > .4 ? '#8f1538' : '#e8a45f', g = 38, R = 22, shade = (col, k) => k > 0 ? mix(col, '#ffffff', k) : mix(col, '#16020a', -k), lut = [M, alt].map(col => Array.from({ length: 17 }, (_, i) => shade(col, [-.62, -.5, -.4, -.3, -.22, -.15, -.08, 0, .06, .12, .2, .3, .42, .56, .7, .86, 1][i]))), b = {};
  c.fillStyle = mix(M, '#10010a', .75); c.fillRect(0, 0, W, H); const L = Math.hypot(W, H), f1 = lerp(-300, L + 300, prog(t, .3, 2.2)), f2 = lerp(-300, L + 300, prog(t, 7.5, 1.8));
  for (let y = 0, j = 0; y < H + g; y += g * .8, j++) for (let x = (j % 2) * g / 2, i = 0; x < W + g; x += g, i++) { const q = (x * .5 + y * .87) + Math.sin(x * .011) * 60, a = (inOut(clamp((f1 - q) / 260)) + inOut(clamp((f2 - q) / 260))) * Math.PI, h1 = Math.sin(i * 127.1 + j * 311.7) * 43758.5, h = h1 - Math.floor(h1), wob = Math.sin(q * .006 - t * 1.7 + h * 5) * .4, an = a + wob, k = Math.cos(an), side = k > 0 ? 0 : 1, sp = Math.max(0, Math.sin(h * 40 + t * 2.4 + q * .01)), li = Math.min(16, Math.max(0, Math.round(3.5 + h * 5 + sp ** 14 * 9 - (1 - Math.abs(k)) * 6))), key = side * 100 + li; (b[key] ||= []).push(x, y, Math.max(.12, Math.abs(k))); }
  c.fillStyle = '#16020a59'; c.beginPath(); for (const k in b) { const v = b[k]; for (let i = 0; i < v.length; i += 3) { c.moveTo(v[i] + R, v[i + 1] + 7); c.ellipse(v[i], v[i + 1] + 7, R, R * v[i + 2], 0, 0, TAU); } } c.fill();
  for (const k in b) { c.fillStyle = lut[k >= 100 ? 1 : 0][k % 100]; c.beginPath(); const v = b[k]; for (let i = 0; i < v.length; i += 3) { c.moveTo(v[i] + R - 2.5, v[i + 1]); c.ellipse(v[i], v[i + 1], R - 2.5, (R - 2.5) * v[i + 2], 0, 0, TAU); } c.fill(); }
  c.fillStyle = '#ffffff40'; c.beginPath(); for (const k in b) { const v = b[k]; for (let i = 0; i < v.length; i += 3) { const ry = R * .3 * v[i + 2]; c.moveTo(v[i] - 1, v[i + 1] - ry * 1.5); c.ellipse(v[i] - 7, v[i + 1] - ry * 1.5, 7, ry * .6, 0, 0, TAU); } } c.fill();
  glints(c, 0, 0, W, H, t * 1.4, 19, Math.round(W * H / 32000), 150); const tint = mix(M, '#1a0310', .8);
  greet(c, W, H, t, d, { start: 1.7, end: 7.9, cy: H / 2, f: 'clean', w: 700, size: tall ? 164 : 136, ink: '#fff', pane: true, tint: tint }); if (t > 8.5) { const w = Math.min(W * .86, 1320), h = tall ? 1060 : 860; pane(c, W / 2 - w / 2, H / 2 - h / 2, w, h, prog(t, 8.5, .6), tint); card(c, W, H / 2, t - 8.8, d, { f: 'clean', w: 700, ink: '#fff', chip: '#fff', chipInk: '#3a0a1e', logoH: tall ? 290 : 190, max: w - 130 }); }
}

function hearts(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, ink = on(M, '#5b0d2e'), g = c.createRadialGradient(W / 2, H * .3, 0, W / 2, H * .4, Math.hypot(W, H) * .7); g.addColorStop(0, mix(M, '#ffffff', .6)); g.addColorStop(1, M); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = rng(6), im = ART.heart, put = (x, y, s, a) => { if (!im) return; c.save(); c.translate(x, y); c.rotate(a); c.drawImage(im, -s / 2, -s / 2, s, s); c.restore(); }; c.imageSmoothingQuality = 'high'; for (let i = 0, n = Math.round(16 * W / 1080); i < n; i++) { const s = 60 + r() ** 2 * 190, u = r(), x = u < .5 ? u * W * .3 : W - (u - .5) * W * .3, y = r() * (H + 400), ph = r() * 6; put(x + Math.sin(t + ph) * 24, H + 200 - ((y + t * (50 + s * .6)) % (H + 400)), s, Math.sin(t * 1.1 + ph) * .3); }
  const e = prog(t, 0, .8), up = inOut(prog(t, 8, .8)), beat = 1 + .06 * Math.max(0, Math.sin(t * 5.2)) ** 6, S = (tall ? lerp(820, 460, up) : lerp(440, 270, up)) * beat; put(W / 2, lerp(H * (tall ? .31 : .25), H * (tall ? .17 : .15), up), S * back(e), -.06 + Math.sin(t * 1.3) * .04); glints(c, 0, 0, W, H, t, 9, 40, 90);
  greet(c, W, H, t, d, { start: 1.4, end: 7.8, top: H * (tall ? .54 : .47), f: 'serif', size: tall ? 176 : 124, ink }); if (t > 8.4) card(c, W, H * (tall ? .57 : .64), t - 8.4, d, { f: 'serif', ink, chip: '#c4123f', chipInk: '#fff', logoH: tall ? 290 : 170 });
}

// Metal and glow helpers
const GOLD = ['#fffaf0', '#ffe3a8', '#e0994a', '#ffedc4'], SILK = ['#ffffff', '#ffffff', '#ffd9cf', '#ffffff'];
const metal = (c, y0, y1, st = GOLD) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, st[0]); g.addColorStop(.42, st[1]); g.addColorStop(.58, st[2]); g.addColorStop(1, st[3]); return g; };
const spin = (c, a, x, y) => { if (!c.createConicGradient) return metal(c, y - 400, y + 400); const g = c.createConicGradient(a, x, y); ['#8a4a18', '#ffe6b0', '#c9823a', '#fffaf0', '#b8702c', '#ffdf9f', '#7d4013', '#fff0cf', '#c9823a', '#8a4a18'].forEach((q, i) => g.addColorStop(i / 9, q)); return g; };
const DOTS = {}; const dot = col => { if (DOTS[col]) return DOTS[col]; const e = DOTS[col] = document.createElement('canvas'); e.width = e.height = 64; const c = e.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.16, mix(col, '#ffffff', .7)); g.addColorStop(.36, col + '99'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return e; };
const put = (c, col, x, y, s) => c.drawImage(dot(col), x - s / 2, y - s / 2, s, s);
const pool = (c, x, y, r, col, a) => { if (a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.save(); c.globalAlpha = Math.min(1, a); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
// Metallic confetti: each piece flashes as it turns
function foil(c, W, H, t, seed, n, cols, from = 0) {
  const r = rng(seed); n = Math.round(n * W / 1080);
  for (let i = 0; i < n; i++) { const x0 = r() * W, sp = 120 + r() * 210, ph = r() * TAU, d0 = r() * 5, sz = 16 + r() * 26, col = cols[i % cols.length], k = i % 3, tt = t - from - d0 * .5; if (tt < 0) continue; const y = (tt * sp) % (H + 160) - 80, x = x0 + Math.sin(tt * 1.3 + ph) * 50, a = tt * 2.7 + ph, f = Math.cos(a), sh = Math.max(0, Math.cos(a * 1 - .7)) ** 10;
    c.save(); c.translate(x, y); c.rotate(ph + tt * 1.2); c.scale(1, .12 + .88 * Math.abs(f)); c.fillStyle = sh > .06 ? mix(col, '#ffffff', sh) : mix(col, '#1a0410', .38 * (1 - Math.abs(f))); if (k === 0) c.fillRect(-sz / 2, -sz / 3, sz, sz * .66); else if (k === 1) { c.beginPath(); c.arc(0, 0, sz * .42, 0, TAU); c.fill(); } else { c.beginPath(); for (let q = 0; q < 10; q++) { const R = q % 2 ? sz * .24 : sz * .58, an = q * TAU / 10; c.lineTo(Math.cos(an) * R, Math.sin(an) * R); } c.fill(); } c.restore(); if (sh > .86) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (sh - .86) * 6; c.drawImage(sparkle(), x - 45, y - 45, 90, 90); c.restore(); } }
}
const endPane = (c, W, H, t, d, at, o) => { if (t < at) return; const tall = H > W * 1.2, w = Math.min(W * .86, 1320), h = tall ? 1060 : 860; pane(c, W / 2 - w / 2, H / 2 - h / 2, w, h, prog(t, at, .6), o.tint); card(c, W, H / 2, t - at - .3, d, { ink: '#fff', chip: '#ffdca6', chipInk: '#3a1408', logoH: tall ? 290 : 190, max: w - 130, ...o }); };

// Midnight fireworks: glowing shells that light the sky and reflect in the water
const SHELLS = [[.55, .5, .2, 470, 0], [1.7, .2, .29, 340, 1], [2.5, .82, .25, 380, 2], [3.7, .32, .13, 360, 0], [4.7, .74, .14, 400, 1], [5.8, .14, .22, 330, 2], [6.6, .88, .29, 330, 0], [7.6, .5, .15, 470, 1], [8.8, .16, .14, 340, 0], [9.7, .84, .13, 380, 2], [10.7, .4, .1, 340, 1], [11.7, .7, .1, 400, 0], [12.7, .2, .13, 360, 2], [13.5, .8, .2, 330, 1]];
function shell(c, x, y, R, t, col, seed, kind, step = 1) {
  if (t < -.85 || t > 3) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  if (t < 0) { const p = out(1 + t / .85); for (let i = 0; i < 9; i++) { c.globalAlpha = (1 - i / 9) * .9; put(c, '#ffb765', x + Math.sin(i + t * 40) * 3, y + (1 - p) * 820 + i * 17, 34 - i * 2.6); } c.restore(); return; }
  const r = rng(seed), n = kind === 1 ? 90 : 130, drag = kind === 1 ? 2.3 : 3.2, e = q => 1 - Math.exp(-drag * Math.max(0, q)), fall = q => (kind === 1 ? 120 : 55) * Math.max(0, q) ** 2, fade = clamp((kind === 1 ? 1.5 : 1.25) - t / (kind === 1 ? 1.95 : 1.7)), tail = kind === 1 ? .5 : .17; pool(c, x, y, R * 1.7, col, .5 * Math.exp(-t * 3.2));
  for (let i = 0; i < n; i++) { const a = r() * TAU, z = r() * 2 - 1, inner = kind === 2 && i % 3 === 0, k = (kind === 2 && !inner ? .96 + r() * .06 : Math.sqrt(1 - z * z * .85) * (.86 + r() * .16)) * (inner ? .45 : 1), tw = t > 1 ? .45 + .55 * Math.sin(t * 34 + i * 2.7) : 1; if (i % step) continue; const q = R * k, X = x + Math.cos(a) * q * e(t), Y = y + Math.sin(a) * q * e(t) + fall(t), hue = inner ? '#ffe0a0' : kind === 1 ? '#ffb45c' : col;
    c.globalAlpha = clamp(fade) * .55; c.strokeStyle = hue; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x + Math.cos(a) * q * e(t - tail), y + Math.sin(a) * q * e(t - tail) + fall(t - tail)); c.lineTo(X, Y); c.stroke(); c.globalAlpha = clamp(fade * tw); put(c, hue, X, Y, 26); }
  if (t < .3) { c.globalAlpha = 1 - t / .3; put(c, '#ffffff', x, y, 420); } c.restore();
}
function fireworks(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, base = H * .85, cols = ['#ff4f74', '#ffb13d', '#4fd8e8', '#ff8ad0', '#9be86a'], S = tall ? 1 : .8, all = f => SHELLS.forEach((b, i) => f(b[1] * W, b[2] * H, b[3] * S, t - b[0], cols[i % 5], i + 9, b[4]));
  const g = c.createLinearGradient(0, 0, 0, base); g.addColorStop(0, mix(M, '#02050f', .8)); g.addColorStop(.6, mix(M, '#050d1c', .3)); g.addColorStop(.88, mix(M, '#ff7d6b', .5)); g.addColorStop(1, mix(M, '#ffc18a', .7)); c.fillStyle = g; c.fillRect(0, 0, W, H); const r = rng(5); c.fillStyle = '#fff'; for (let i = 0; i < 130; i++) { c.globalAlpha = (.2 + .6 * r()) * (.6 + .4 * Math.sin(t * 2 + i)); c.beginPath(); c.arc(r() * W, r() * base * .7, 1 + r() * 2, 0, TAU); c.fill(); } c.globalAlpha = 1;
  all((x, y, R, q, col) => q > 0 && q < 1.6 && pool(c, x, y, R * 3.4, col, .3 * Math.exp(-q * 2))); all((x, y, R, q, col, s, k) => shell(c, x, y, R, q, col, s, k));
  skyline(c, W, base, 33, mix(M, '#ff9c84', .42), null, H * .08, H * .17); pool(c, W / 2, base, W * .7, '#ff8a5c', .3); skyline(c, W, base, 21, mix(M, '#2a0f2a', .5), '#ffb866', H * .05, H * .115); skyline(c, W, base, 4, mix(M, '#02040c', .86), '#ffdd94', H * .025, H * .075);
  c.save(); c.beginPath(); c.rect(0, base, W, H - base); c.clip(); const w = c.createLinearGradient(0, base, 0, H); w.addColorStop(0, mix(M, '#ff8f6e', .5)); w.addColorStop(.3, mix(M, '#0a1020', .45)); w.addColorStop(1, mix(M, '#02040c', .8)); c.fillStyle = w; c.fillRect(0, base, W, H - base); c.globalAlpha = .5; c.translate(0, base); c.scale(1, -.3); c.translate(0, -base); all((x, y, R, q, col, s, k) => shell(c, x, y, R, q, col, s, k, 3)); c.restore();
  const q = rng(8); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 110; i++) { const x = q() * W, v = q(), y = base + 6 + v * v * (H - base), l = 16 + v * 110; c.globalAlpha = (.08 + .34 * Math.max(0, Math.sin(t * 1.8 + i * 1.7))) * (1 - v * .4); c.fillStyle = i % 3 ? '#ffc48a' : '#ff9aa8'; c.fillRect(x + Math.sin(t + i) * 9, y, l, 2 + v * 3); } c.restore(); glints(c, 0, base, W, H - base, t, 3, 22, 70);
  const a = 1 - prog(t, 7.6, .5), top = H * (tall ? .32 : .22) - (1 - a) * 60; if (a > 0) { const h = text(c, d.headline, W / 2, top, { f: 'fat', size: tall ? 196 : 156, max: W * .88, lines: 3, lh: 1.04, grad: SILK, glow: '#ff6f8f', p: prog(t, .7, 1), a }); text(c, d.message, W / 2, top + h + 40, { f: 'sans', w: 500, size: 62, max: W * .8, lines: 4, lh: 1.25, color: '#fff', glow: '#02040c', p: prog(t, 2, 1), a }); }
  endPane(c, W, H, t, d, 8, { f: 'fat', tint: mix(M, '#02040c', .7) });
}

// Paper party, now glossy candy blocks
function block(c, S, col, fg, ch, t, i) {
  const D = S * .13, R = S * .2; c.fillStyle = '#1a041030'; rr(c, -S / 2 + 6, -S / 2 + D + 34, S, S, R); c.fill(); for (let k = 10; k > 0; k--) { c.fillStyle = mix(col, '#2a0618', .3 + .2 * k / 10); rr(c, -S / 2, -S / 2 + D * k / 10, S, S, R); c.fill(); }
  let g = c.createLinearGradient(-S / 2, -S / 2, S / 3, S / 2); g.addColorStop(0, mix(col, '#ffffff', .42)); g.addColorStop(.45, col); g.addColorStop(1, mix(col, '#3a0618', .2)); c.fillStyle = g; rr(c, -S / 2, -S / 2, S, S, R); c.fill();
  c.font = fontOf('fat', S * .86); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const m = c.measureText(ch), x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; c.fillStyle = mix(col, '#2a0618', .55); c.fillText(ch, x + 3, y + S * .03); c.fillStyle = fg; c.fillText(ch, x, y);
  c.save(); rr(c, -S / 2, -S / 2, S, S, R); c.clip(); g = c.createLinearGradient(0, -S / 2, 0, S * .06); g.addColorStop(0, '#ffffffa6'); g.addColorStop(1, '#ffffff14'); c.fillStyle = g; c.beginPath(); c.moveTo(-S, -S); c.lineTo(S, -S); c.lineTo(S, -S * .16); c.quadraticCurveTo(0, S * .14, -S, -S * .02); c.fill(); const sx = ((t * .5 + i * .23) % 2.4 - .7) * S; g = c.createLinearGradient(sx, 0, sx + S * .4, S * .15); g.addColorStop(0, '#fff0'); g.addColorStop(.5, '#ffffff80'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(-S / 2, -S / 2, S, S); c.restore(); c.strokeStyle = '#ffffff99'; c.lineWidth = S * .012; rr(c, -S / 2 + S * .02, -S / 2 + S * .02, S * .96, S * .96, R * .9); c.stroke();
}
function paper(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, g = c.createRadialGradient(W / 2, H * .3, 0, W / 2, H * .45, Math.hypot(W, H) * .68); g.addColorStop(0, mix(M, '#fff1cf', .5)); g.addColorStop(.4, M); g.addColorStop(1, mix(M, '#5c0626', .55)); c.fillStyle = g; c.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < 24; i++) { c.globalAlpha = .1 + r() * .12; c.fillStyle = '#fff'; c.beginPath(); c.arc(r() * W + Math.sin(t * .4 + i) * 40, r() * H, 26 + r() * 90, 0, TAU); c.fill(); } c.globalAlpha = 1;
  const cols = ['#ffd166', '#ff8fb0', '#ffffff', '#3ecfc4', '#ffb03a']; foil(c, W, H, t, 11, 64, cols, .5); const S = tall ? 400 : 240, gx = tall ? 440 : 268, cy = H * (tall ? .3 : .26), leave = inOut(prog(t, 7.5, .9));
  [['2', '#ffc22e', '#fff', -.06], ['0', '#14b8b0', '#fff', .05], ['2', '#ff6f9c', '#fff', .05], ['7', '#fff3ea', '#e0143c', -.05]].forEach(([ch, col, fg, rot], i) => { const p = prog(t, .15 + i * .26, .8); if (p <= 0) return; const dir = i % 2 ? 1 : -1, tx = tall ? W / 2 + (i % 2 - .5) * gx : W / 2 + (i - 1.5) * gx, ty = tall ? cy + ((i > 1) - .5) * gx : cy; c.save(); c.translate(tx + leave * dir * W * .4, lerp(-S, ty, back(p)) + Math.sin(t * 1.5 + i) * 9 + leave ** 2 * H * 1.2); c.rotate(rot + (1 - p) * dir * .9 + leave * dir * 1.4 + Math.sin(t * 1.1 + i * 2) * .025); block(c, S, col, fg, ch, t, i); c.restore(); });
  glints(c, W / 2 - gx, cy - gx * (tall ? 1 : .5), gx * 2, gx * (tall ? 2 : 1), t, 21, leave ? 0 : 12, 190); const a = 1 - prog(t, 7.4, .4), top = H * (tall ? .58 : .48); if (a > 0 && t > 1.6) { const h = text(c, d.headline, W / 2, top, { f: 'fat', size: tall ? 160 : 126, max: W * .88, lines: 2, lh: 1.05, grad: SILK, glow: '#7a0a30', p: prog(t, 1.7, .9), a }); text(c, d.message, W / 2, top + h + 34, { f: 'sans', w: 600, size: 60, max: W * .8, lines: 4, lh: 1.25, color: '#fff', glow: '#7a0a30', p: prog(t, 2.8, .9), a }); }
  endPane(c, W, H, t, d, 8.1, { f: 'fat', tint: mix(M, '#5c0626', .72) });
}

// Strike of twelve, now a gold clock with light rays
function clock(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, up = inOut(prog(t, 4, 1)), up2 = inOut(prog(t, 8, .7)), R = lerp(tall ? 430 : 400, tall ? 300 : 210, up), cx = W / 2, cy = lerp(H * .5, H * (tall ? .27 : .25), up), hit = t - 3, L = Math.hypot(W, H), g = c.createRadialGradient(cx, cy, 0, cx, cy, L * .72); g.addColorStop(0, mix(M, '#ffd9a0', .4)); g.addColorStop(.35, M); g.addColorStop(1, mix(M, '#04060a', .82)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(cx, cy); c.rotate(t * .05); const lit = .1 + .22 * clamp(hit * 2) * (.8 + .2 * Math.sin(t * 3)); for (let i = 0; i < 18; i++) { const q = c.createRadialGradient(0, 0, R * .6, 0, 0, L * .7); q.addColorStop(0, '#ffcf86'); q.addColorStop(1, '#ffcf8600'); c.globalAlpha = lit * (i % 2 ? .6 : 1); c.fillStyle = q; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, L * .7, i * TAU / 18, i * TAU / 18 + (i % 2 ? .07 : .15)); c.fill(); } c.restore();
  if (hit > 0 && hit < 2.6) { pool(c, cx, cy, L * .7, '#ffd79a', Math.exp(-hit * 3)); const r = rng(44); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 190; i++) { const a = r() * TAU, v = (.35 + r()) * L * .55, e = 1 - Math.exp(-2.6 * hit); c.globalAlpha = clamp(1.3 - hit / 1.9) * (.5 + .5 * Math.sin(hit * 26 + i)); put(c, i % 3 ? '#ffc46b' : '#fff0d0', cx + Math.cos(a) * (R * .8 + v * e), cy + Math.sin(a) * (R * .8 + v * e) + 110 * hit * hit, 22 + r() * 26); } c.restore(); }
  if (t > 3) foil(c, W, H, t, 17, 54, ['#ffd98f', '#fff3d6', '#e0a052', '#ffb9a0'], 2.9); glints(c, 0, 0, W, H, t, 6, 40, 90);
  const al = 1 - up2; if (al > 0) { c.save(); c.globalAlpha = al; c.translate(cx + (hit > 0 && hit < 1 ? Math.sin(t * 60) * 12 * (1 - hit) ** 2 : 0), cy); const k = back(prog(t, 0, .7)) * R / 440; c.scale(k, k); const disc = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
    c.save(); c.shadowColor = '#000000a6'; c.shadowBlur = 70 * k; c.shadowOffsetY = 30 * k; disc(440, '#7d4013'); c.restore(); disc(440, spin(c, t * .15, 0, 0)); disc(408, '#6b3410'); disc(402, spin(c, 2.2 - t * .15, 0, 0)); disc(380, '#5a2a0e'); let q = c.createRadialGradient(-90, -130, 30, 0, 0, 380); q.addColorStop(0, '#fffdf6'); q.addColorStop(.62, '#fdeed3'); q.addColorStop(1, '#d9b27c'); disc(374, q);
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * TAU / 60); c.fillStyle = i % 5 ? '#a86f34' : '#5a2a0e'; c.fillRect(i % 5 ? -2 : -5, -358, i % 5 ? 4 : 10, i % 5 ? 13 : 26); c.restore(); } c.fillStyle = '#4a1f0a'; c.font = fontOf('serif', 90); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) c.fillText(i, Math.sin(i * TAU / 12) * 282, -Math.cos(i * TAU / 12) * 282 + 6);
    const min = -5 * (1 - inOut(prog(t, .5, 2.5))) + Math.max(0, hit) / 60, hand = (a, l, w, dx) => { c.save(); c.translate(dx, dx * 1.4); c.rotate(a); c.beginPath(); c.moveTo(-w, 56); c.lineTo(-w * .5, -l + 26); c.lineTo(0, -l); c.lineTo(w * .5, -l + 26); c.lineTo(w, 56); c.fill(); c.restore(); }; for (const [dx, f] of [[9, '#3a140640'], [0, '#3a1406']]) { c.fillStyle = f; hand(min / 60 * TAU / 12, 205, 21, dx); hand(min / 60 * TAU, 318, 15, dx); } c.fillStyle = '#c4123f'; c.save(); c.rotate(Math.floor(t * 2) / 2 * TAU / 6); c.fillRect(-3, -328, 6, 400); c.restore(); disc(28, spin(c, 1, 0, 0));
    c.save(); c.beginPath(); c.arc(0, 0, 374, 0, TAU); c.clip(); q = c.createLinearGradient(-200, -374, 60, 90); q.addColorStop(0, '#ffffffb3'); q.addColorStop(1, '#ffffff00'); c.fillStyle = q; c.beginPath(); c.ellipse(-70, -230, 390, 250, -.35, 0, TAU); c.fill(); c.restore(); c.restore(); glints(c, cx - R, cy - R, R * 2, R * 2, t, 31, 10, 210, true); }
  const a = 1 - prog(t, 7.9, .4); if (t > 4.3 && a > 0) { const top = H * (tall ? .49 : .5), h = text(c, d.headline, W / 2, top, { f: 'serif', size: tall ? 178 : 132, max: W * .86, lines: 3, lh: 1.02, grad: GOLD, glow: '#04060a', p: prog(t, 4.4, .9), a }); text(c, d.message, W / 2, top + h + 34, { f: 'sans', w: 500, size: 60, max: W * .78, lines: 4, lh: 1.25, color: '#fff', glow: '#04060a', p: prog(t, 5.2, .9), a }); }
  endPane(c, W, H, t, d, 8.4, { f: 'serif', tint: mix(M, '#04060a', .72) });
}

// January offer, now with 3D bags and a gold foil badge
function offer(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, z = inOut(prog(t, 8, .8)), split = H * (tall ? .5 : .47), L = Math.hypot(W, H); let g = c.createRadialGradient(W / 2, H * .26, 0, W / 2, H * .3, L * .62); g.addColorStop(0, '#fff0ea'); g.addColorStop(.4, mix(M, '#ffd0d8', .62)); g.addColorStop(1, mix(M, '#ff9db7', .25)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (d.photo) { const bh = H * .62, k = Math.max(W / d.photo.width, bh / d.photo.height) * (1.04 + t * .012); c.drawImage(d.photo, W / 2 - d.photo.width * k / 2, bh / 2 - d.photo.height * k / 2, d.photo.width * k, d.photo.height * k); }
  else { c.save(); c.translate(W / 2, H * .24); c.rotate(t * .08); for (let i = 0; i < 14; i++) { c.fillStyle = '#ffffff2e'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, L, i * TAU / 14, i * TAU / 14 + TAU / 28); c.fill(); } c.restore(); const s = tall ? 640 : 470, gy = split - (tall ? 28 : 10); if (ART.bags) [[1, -.29, .92, .15], [2, .29, .92, .3], [0, 0, 1.12, .45]].forEach(([n, x, k, dl]) => { const p = prog(t, dl, .8); if (p <= 0) return; const S = s * k, X = W / 2 + x * Math.min(W, 1350), Y = gy - S * .43 - (1 - back(p)) * 900 - Math.abs(Math.sin(t * 1.6 + n * 2)) * 12; c.fillStyle = '#3a061e38'; c.beginPath(); c.ellipse(X, gy + 12, S * .32, S * .045, 0, 0, TAU); c.fill(); c.save(); c.translate(X, Y); c.rotate(Math.sin(t * 1.5 + n) * .035); c.drawImage(ART.bags, n * ART.bags.height, 0, ART.bags.height, ART.bags.height, -S / 2, -S / 2, S, S); c.restore(); }); }
  foil(c, W, split + 100, t, 51, 26, ['#ffd98f', '#ffffff', '#e0a052', '#ff7f9c'], .4); glints(c, 0, 0, W, split, t, 13, 22, 130);
  const s0 = split + (1 - out(prog(t, 0, .8))) * H * .5, edge = o => { c.beginPath(); c.moveTo(0, s0 + 110 + o); c.quadraticCurveTo(W * .45, s0 - 20 + o, W, s0 + o); c.lineTo(W, H); c.lineTo(0, H); c.fill(); }; c.fillStyle = metal(c, s0 - 40, s0 + 130); edge(-30); g = c.createLinearGradient(0, s0, W * .4, H); g.addColorStop(0, mix(M, '#ffffff', .2)); g.addColorStop(.3, M); g.addColorStop(1, mix(M, '#05020f', .55)); c.fillStyle = g; edge(-8); c.save(); edge(-8); c.clip(); g = c.createLinearGradient(0, s0, 0, s0 + 260); g.addColorStop(0, '#ffffff59'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.beginPath(); c.ellipse(W * .3, s0 + 30, W * .9, 200, -.06, 0, TAU); c.fill(); c.restore(); glints(c, 0, s0 + 100, W, H - s0, t, 14, 20, 90);
  const a = 1 - prog(t, 7.7, .35); if (a > 0) { const top = H * (tall ? .605 : .59), h = text(c, d.headline.toUpperCase(), 80, top, { f: 'tall', size: tall ? 200 : 146, max: W - 160, lines: 2, lh: 1.08, align: 'left', grad: SILK, glow: '#05020f', p: prog(t, .9, .9), a }); text(c, d.message, 80, top + h + 28, { f: 'sans', w: 500, size: 60, max: W - 160, lines: 3, lh: 1.22, align: 'left', color: '#fff', p: prog(t, 2.1, .9), a });
    const p = prog(t, 2.8, .7); if (d.offer && p > 0) { const R = tall ? 224 : 176, k = back(p) * (1 + .03 * Math.sin(t * 4)), star = r => { c.beginPath(); for (let i = 0; i < 44; i++) { const q = i % 2 ? r : r * .89, an = i * TAU / 44; c.lineTo(Math.cos(an) * q, Math.sin(an) * q); } c.closePath(); }; c.save(); c.translate(W - R - 46, s0 - (tall ? 70 : 40)); c.scale(k, k); c.globalAlpha = a; c.rotate(t * .2); c.save(); c.shadowColor = '#2a061899'; c.shadowBlur = 40; c.shadowOffsetY = 18; c.fillStyle = '#a8611f'; star(R); c.fill(); c.restore(); c.fillStyle = spin(c, -t * .7, 0, 0); star(R); c.fill(); c.fillStyle = '#c4123f'; c.beginPath(); c.arc(0, 0, R * .79, 0, TAU); c.fill(); g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#ffffff66'); g.addColorStop(.5, '#ffffff00'); c.rotate(-t * .2); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .79, 0, TAU); c.fill(); c.rotate(-.12); const o = { f: 'tall', size: R * .48, max: R * 1.3, lines: 3, lh: 1.1, grad: GOLD }, m = measure(c, d.offer.toUpperCase(), o); text(c, d.offer.toUpperCase(), 0, -m.h / 2, { ...o, a }); c.restore(); } }
  if (z > 0) { c.save(); c.globalAlpha = z; g = c.createRadialGradient(W / 2, H * .4, 0, W / 2, H / 2, L * .65); g.addColorStop(0, mix(M, '#ffffff', .18)); g.addColorStop(.5, M); g.addColorStop(1, mix(M, '#05020f', .7)); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); foil(c, W, H, t, 29, 44 * z, ['#ffd98f', '#ffffff', '#e0a052', '#ff7f9c'], 6); glints(c, 0, 0, W, H, t, 33, 36 * z, 110); } endPane(c, W, H, t, d, 8.4, { f: 'tall', tint: mix(M, '#05020f', .72) });
}

// Unwrap the gift, now satin and gold foil with hanging ornaments
function gift(c, W, H, t, d) {
  const M = d.color, tall = H > W * 1.2, L = Math.hypot(W, H), dk = mix(M, '#0c0206', .72); let g = c.createRadialGradient(W / 2, H * .45, 0, W / 2, H / 2, L * .62); g.addColorStop(0, mix(M, '#ffb27a', .28)); g.addColorStop(.45, mix(M, '#2a0410', .25)); g.addColorStop(1, dk); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = rng(9); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const s = 40 + r() * 170; c.globalAlpha = (.05 + r() * .13) * (.7 + .3 * Math.sin(t + i)); c.fillStyle = i % 2 ? '#ffb765' : '#ff7a6b'; c.beginPath(); c.arc(r() * W, r() * H, s / 2, 0, TAU); c.fill(); } c.restore(); glints(c, 0, 0, W, H, t, 7, 60, 110); const k = tall ? 1 : .74;
  sprig(c, 10, 0, 2.5 + Math.sin(t) * .02, k * 1.35); sprig(c, W - 10, 0, -2.5 - Math.sin(t) * .02, k * 1.35); sprig(c, W * .28, -40, 3.0, k); sprig(c, W * .72, -40, -3.0, k); if (ART.ornaments) [[.13, .2, 250, 0], [.31, .11, 180, 1], [.87, .2, 250, 1], [.69, .1, 180, 0]].forEach(([x, y, s, n], i) => { const S = s * k * 1.1, len = H * y * (tall ? .82 : .95), a = Math.sin(t * 1.3 + i * 1.7) * .09 + (n ? 0 : .1); c.save(); c.translate(W * x, 0); c.rotate(a - (n ? 0 : .1)); c.strokeStyle = '#ffd9a0'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len); c.stroke(); c.translate(0, len + S * .46); c.drawImage(ART.ornaments, n * ART.ornaments.height, 0, ART.ornaments.height, ART.ornaments.height, -S / 2, -S / 2, S, S); glints(c, -S * .4, -S * .4, S * .8, S * .8, t, i + 60, 5, S * .5, true); c.restore(); });
  greet(c, W, H, t, d, { start: 2.7, end: 7.9, cy: H * (tall ? .54 : .62), f: 'fat', size: tall ? 160 : 122, ink: '#fff', grad: GOLD, pane: true, tint: dk }); if (t > 8.2) { const w = Math.min(W * .86, 1320), h = tall ? 1000 : 730, cy = H * (tall ? .56 : .61); pane(c, W / 2 - w / 2, cy - h / 2, w, h, prog(t, 8.2, .6), dk); card(c, W, cy, t - 8.5, d, { f: 'fat', ink: '#fff', chip: '#ffdca6', chipInk: '#3a1408', logoH: tall ? 270 : 150, max: w - 130 }); } snow(c, W, H, t, 71, 40, 2, 6);
  const o = inOut(prog(t, 1.8, 1.3)); if (o >= 1) return; pool(c, W / 2, H / 2, L * .5, '#ffd08a', Math.sin(o * Math.PI) * .5);
  [-1, 1].forEach(s => { c.save(); c.translate(s * o * W * .58, 0); c.beginPath(); c.rect(s < 0 ? 0 : W / 2, 0, W / 2, H); c.clip(); g = c.createLinearGradient(0, 0, W, H); [0, .22, .4, .6, .78, 1].forEach((q, i) => g.addColorStop(q, i % 2 ? mix(M, '#ffffff', .22) : mix(M, '#1a0208', .3))); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let y = 40, j = 0; y < H + 180; y += 150, j++) for (let x = (j % 2) * 90; x < W + 90; x += 180) { const sh = Math.max(0, Math.sin((x + y) * .004 - t * 2.4)) ** 6; c.fillStyle = mix('#dd9a4c', '#fffaf0', .15 + .85 * sh); c.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? 7 : i % 4 ? 17 : 36, an = i * TAU / 16; c.lineTo(x + Math.sin(an) * q, y + Math.cos(an) * q); } c.fill(); } const e = W / 2; g = c.createLinearGradient(e + s * 130, 0, e, 0); g.addColorStop(0, '#0000'); g.addColorStop(1, `rgba(10,0,4,${.65 * o})`); c.fillStyle = g; c.fillRect(s < 0 ? e - 130 : e, 0, 130, H); c.restore(); });
  const u = inOut(prog(t, 1.1, .8)), rw = 116, sat = v => { const q = v ? c.createLinearGradient(W / 2 - rw / 2, 0, W / 2 + rw / 2, 0) : c.createLinearGradient(0, H / 2 - rw / 2, 0, H / 2 + rw / 2); ['#a8621f', '#ffe2a6', '#e8a553', '#fff6df', '#d48a3a', '#ffdf9f', '#8f4f17'].forEach((x, i) => q.addColorStop(i / 6, x)); return q; }; if (u < 1) { c.save(); c.shadowColor = '#12000699'; c.shadowBlur = 26; c.shadowOffsetY = 8; c.fillStyle = sat(1); c.fillRect(W / 2 - rw / 2, -20, rw, (H / 2 + 20) * (1 - u)); c.fillRect(W / 2 - rw / 2, H / 2 + H / 2 * u, rw, H / 2 + 20); c.fillStyle = sat(0); c.fillRect(-20, H / 2 - rw / 2, (W / 2 + 20) * (1 - u), rw); c.fillRect(W / 2 + W / 2 * u, H / 2 - rw / 2, W / 2 + 20, rw); c.restore(); }
  const b = prog(t, .95, .55); if (b < 1) { const q = 1 - inOut(b); c.save(); c.translate(W / 2, H / 2); c.scale(q * (1 + Math.sin(t * 7) * .02) * k * 1.35, q * k * 1.35); c.shadowColor = '#12000699'; c.shadowBlur = 30; c.shadowOffsetY = 12; const loop = c.createLinearGradient(0, -170, 0, 80); ['#fff6df', '#ffd48c', '#c9812f', '#ffe9bd', '#b06a24'].forEach((x, i) => loop.addColorStop(i / 4, x)); [-1, 1].forEach(s => { c.save(); c.scale(s, 1); c.fillStyle = metal(c, 0, 290); c.beginPath(); c.moveTo(0, 0); c.lineTo(190, 250); c.lineTo(120, 236); c.lineTo(86, 290); c.fill(); c.fillStyle = loop; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(80, -190, 330, -210, 300, -40); c.bezierCurveTo(290, 80, 110, 70, 0, 0); c.fill(); c.shadowColor = '#0000'; c.fillStyle = '#7d4013'; c.beginPath(); c.moveTo(24, -8); c.bezierCurveTo(100, -106, 246, -114, 236, -36); c.bezierCurveTo(220, 22, 100, 22, 24, -8); c.fill(); c.restore(); }); c.fillStyle = metal(c, -50, 50); rr(c, -56, -52, 112, 104, 30); c.fill(); c.restore(); glints(c, W / 2 - 300 * k, H / 2 - 200 * k, 600 * k, 300 * k, t * 1.6, 90, 9 * q, 170); } sheen(c, W, H, prog(t, .1, 1.1));
}

// To add a design later: write its draw function above and add a line here.
// added: the day it was added, which shows a "New" tag for 3 weeks. from: keeps it hidden until that date.
const TEMPLATES = [
  { id: 'glass', name: 'Glass 2027', kind: 'New Year', added: '2026-12-23', draw: glass27, color: '#b3174a', colors: ['#b3174a', '#1a5fd0', '#0f8a7a', '#d0641a'], music: 'auld', still: 2.4, headline: 'Happy New Year', message: 'Thank you for being with us this year.' },
  { id: 'balloons', name: 'Gold balloons', kind: 'New Year', added: '2026-12-23', draw: balloons, color: '#f58ba6', colors: ['#f58ba6', '#2f9fa8', '#f3a56b', '#7d1a45'], music: 'party', still: 5, headline: 'Up, up and into 2027', message: 'Thank you for a wonderful year.' },
  { id: 'disco', name: 'Mirror ball', kind: 'New Year', added: '2026-12-23', draw: disco, color: '#d4205f', colors: ['#d4205f', '#1d6fc4', '#c4571b', '#0f7f74'], music: 'party', still: 5.4, headline: 'Let\u2019s celebrate', message: 'See you in 2027.' },
  { id: 'sequins', name: 'Sequin flip', kind: 'Any time', added: '2026-12-23', draw: sequins, color: '#d11f4e', colors: ['#d11f4e', '#0f6f8c', '#e8b04a', '#5a1740'], music: 'party', still: 4.6, headline: 'Thank you', message: 'We couldn\u2019t do this without you.' },
  { id: 'fireworks', name: 'Midnight fireworks', kind: 'New Year', draw: fireworks, color: '#1b3f7a', colors: ['#1b3f7a', '#5b1a6b', '#0f5a5a', '#7a1a3a'], music: 'auld', still: 5.4, headline: 'Happy New Year 2027', message: 'Thank you for being with us this year.' },
  { id: 'paper', name: 'Candy blocks', kind: 'New Year', draw: paper, color: '#ff4f5e', colors: ['#ff4f5e', '#ff8a2b', '#1fa7a0', '#d63f8c'], music: 'party', still: 5, headline: 'Hello, new year', message: 'Thank you for a wonderful 2026.' },
  { id: 'clock', name: 'Strike of twelve', kind: 'New Year', draw: clock, color: '#0c5a4c', colors: ['#0c5a4c', '#16407a', '#7a1038', '#4a2a1a'], music: 'auld', still: 6.4, headline: 'Here comes 2027', message: 'Wishing you a bright year ahead.' },
  { id: 'offer', name: 'January offer', kind: 'New Year', draw: offer, color: '#2338d9', colors: ['#2338d9', '#c4123f', '#0d7a62', '#2a0d24'], music: 'party', still: 5.5, photo: true, headline: 'New year sale', message: 'Start 2027 with something new.' },
  { id: 'shop', name: 'Snowy shopfront', kind: 'Christmas', draw: shop, color: '#c4243c', colors: ['#c4243c', '#1f7a5a', '#1f5fa8', '#c46a1b'], music: 'jingle', still: 5, headline: 'Merry Christmas', message: 'From our family to yours.' },
  { id: 'gift', name: 'Unwrap the gift', kind: 'Christmas', draw: gift, color: '#b81f33', colors: ['#b81f33', '#1a6b4c', '#24508f', '#e0a33a'], music: 'jingle', still: 6, headline: 'Merry Christmas', message: 'Thank you for shopping with us this year.' },
  { id: 'hearts', name: 'Glossy hearts', kind: 'Valentine\u2019s', from: '2027-01-15', draw: hearts, color: '#ffc4d1', colors: ['#ffc4d1', '#ffe3d3', '#f05c80', '#5b0d2e'], music: 'party', still: 4.4, headline: 'Happy Valentine\u2019s Day', message: 'Treat someone you love.' }
];

// Music is made here with code. Auld Lang Syne and Jingle Bells are old enough to be in the public domain.
const TUNES = {
  auld: { beat: .405, notes: [[60,1],[65,1.5],[65,.5],[65,1],[69,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[65,.5],[69,1],[72,1],[74,3],[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1],[69,1],[65,1.5],[62,.5],[62,1],[60,1],[65,4]], bass: [[1,41],[5,48],[9,41],[13,46],[17,41],[21,48],[25,46],[29,41]] },
  jingle: { beat: .405, notes: [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[79,1],[79,1],[77,1],[74,1],[72,4]], bass: [[0,48],[4,48],[8,48],[12,48],[16,41],[20,48],[24,43],[28,48]], sleigh: true }
};
const musicCache = {};
async function makeMusic(kind) {
  if (kind === 'none') return null; if (musicCache[kind]) return musicCache[kind];
  const sr = 44100, ac = new OfflineAudioContext(2, sr * DUR, sr), hz = n => 440 * 2 ** ((n - 69) / 12), master = ac.createGain(), comp = ac.createDynamicsCompressor(); master.gain.value = .8; master.connect(comp); comp.connect(ac.destination);
  master.gain.setValueAtTime(.8, DUR - 1.3); master.gain.linearRampToValueAtTime(0, DUR - .05);
  const tone = (n, at, len, vol, type = 'sine', att = .005) => { if (at >= DUR) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz(n); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + att); g.gain.exponentialRampToValueAtTime(.0006, at + len); o.connect(g); g.connect(master); o.start(at); o.stop(at + len + .02); };
  const bell = (n, at, v) => { tone(n, at, 1.7, v); tone(n + 12, at, 1, v * .4); tone(n + 28, at, .4, v * .14); };
  const nb = ac.createBuffer(1, sr * .3, sr), nd = nb.getChannelData(0), r = rng(77); for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;
  const hiss = (at, len, vol, f) => { if (at >= DUR) return; const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = nb; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.1; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0005, at + len); s.connect(q); q.connect(g); g.connect(master); s.start(at); s.stop(at + len); };
  if (TUNES[kind]) {
    const T = TUNES[kind]; let b = 0; for (const [n, l] of T.notes) { bell(n + (kind === 'auld' ? 12 : 0), .1 + b * T.beat, .3); b += l; }
    for (const [at, n] of T.bass) { const s = .1 + at * T.beat; tone(n, s, 1.6, .3, 'triangle', .02); [12, 16, 19].forEach((k, i) => [1, 2, 3].forEach(q => tone(n + k, s + q * T.beat, .5, .055, 'triangle', .01))); }
    if (T.sleigh) for (let i = 0; i < 34; i++) hiss(.1 + i * T.beat, .16, i % 2 ? .1 : .2, 7800);
  } else {
    const beat = 60 / 124, ch = [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53]];
    for (let i = 0; i * beat < DUR; i++) { const at = i * beat, c = ch[(i >> 2) % 4], o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + .12); g.gain.setValueAtTime(.65, at); g.gain.exponentialRampToValueAtTime(.001, at + .24); o.connect(g); g.connect(master); o.start(at); o.stop(at + .26); if (i % 2) hiss(at, .17, .55, 1700); hiss(at + beat / 2, .06, .2, 8500); tone(c[0] - 12, at + beat / 2, .28, .26, 'triangle'); c.forEach(n => tone(n + 12, at + (i % 2 ? beat / 2 : 0), .3, .075, 'sawtooth')); const arp = [0, 1, 2, 1]; bell(c[arp[i % 4]] + 24, at, .14); bell(c[arp[(i + 2) % 4]] + 24, at + beat / 2, .1); }
  }
  return musicCache[kind] = await ac.startRendering();
}
