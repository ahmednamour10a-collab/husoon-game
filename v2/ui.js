'use strict';
/* =====================================================================
   حصون المجد v2 — الواجهة والرسم
   ===================================================================== */
const $ = s => document.querySelector(s);
const q = new URLSearchParams(location.search);
const SPEED = +q.get('speed') || 1, DEBUG = q.has('debug');

/* ---------- تنسيقات ---------- */
const fmtN = n => { n = Math.floor(n); if (n < 1000) return '' + n; if (n < 1e6) return (n / 1000).toFixed(n < 10000 ? 1 : 0).replace('.0', '') + 'K'; return (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.?0+$/, '') + 'M'; };
function fmtT(s) { s = Math.max(0, Math.ceil(s)); if (s < 60) return s + 'ث'; if (s < 3600) return Math.floor(s / 60) + 'د' + (s % 60 ? ' ' + (s % 60) + 'ث' : '');
  if (s < 86400) return Math.floor(s / 3600) + 'س' + (Math.floor(s % 3600 / 60) ? ' ' + Math.floor(s % 3600 / 60) + 'د' : ''); return Math.floor(s / 86400) + 'ي' + (Math.floor(s % 86400 / 3600) ? ' ' + Math.floor(s % 86400 / 3600) + 'س' : ''); }
const ltr = t => `<bdi dir="ltr">${t}</bdi>`;
const ico = r => `<svg><use href="#i-${r}"/></svg>`;
const costHtml = (c, have) => `<div class="costs">${Object.entries(c).map(([r, v]) => `<span class="cost ${have && E.S.res[r] < v ? 'no' : ''}">${ico(r)}${fmtN(v)}</span>`).join('')}</div>`;
const uName = k => { const { u, t } = D.parse(k); return D.U[u].n + ' م' + t; };
const bName = id => D.B[D.PLOT[id].type].n;

/* ---------- حالة الواجهة ---------- */
const ui = { sheet: null, st: { qty: {}, tier: {}, conv: { from: 'food', to: 'wood', amt: 100 }, prep: null, scouted: {} }, sel: null, lastHtml: '' };

/* =====================================================================
   رسم المدينة
   ===================================================================== */
const cv = $('#city'), g = cv.getContext('2d');
const WW = 1000, WH = 1300;
let VW = 0, VH = 0, scale = 1, camY = 0, dpr = 1;
const pos = p => p.id === 'castle' ? [500, 262] : p.id === 'wall' ? [500, 1200] : [100 + p.c * 200, 250 + p.r * 215];
const SZ = p => p.id === 'castle' ? [210, 105] : [150, 75];
function resize() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); VW = r.width; VH = r.height;
  cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr); scale = VW / WW; clampCam(); }
const clampCam = () => { camY = Math.max(0, Math.min(camY, Math.max(0, WH - VH / scale))); };

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const shade = (h, f) => { const c = hex(h).map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return `rgb(${c[0]},${c[1]},${c[2]})`; };
const poly = (pts, fill, stroke) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2; g.stroke(); } };
const ell = (x, y, rx, ry, c) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = c; g.fill(); };
function box(x, y, w, d, h, c) {
  const L = [x - w / 2, y], B = [x, y + d / 2], R = [x + w / 2, y], T = [x, y - d / 2];
  poly([L, B, [B[0], B[1] - h], [L[0], L[1] - h]], shade(c, .8)); poly([B, R, [R[0], R[1] - h], [B[0], B[1] - h]], shade(c, .6));
  poly([[L[0], L[1] - h], [B[0], B[1] - h], [R[0], R[1] - h], [T[0], T[1] - h]], shade(c, 1.1)); }
function hip(x, y, w, d, h, rh, c) { const Lh = [x - w / 2 - 5, y - h], Bh = [x, y + d / 2 + 3 - h], Rh = [x + w / 2 + 5, y - h], ap = [x, y - h - rh];
  poly([Lh, Bh, ap], shade(c, .95)); poly([Bh, Rh, ap], shade(c, .66)); }
function flag(x, y, h, c, t) { g.strokeStyle = '#3b2a1a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke();
  const w = Math.sin(t * 3) * 3; poly([[x, y - h], [x + 22, y - h + 6 + w], [x, y - h + 14]], c); }
function shadowAt(x, y, w) { ell(x, y + 6, w * .62, w * .2, 'rgba(0,0,0,.26)'); }


/* =====================================================================
   الفن: صور مرسومة اختيارية. أي صورة غير موجودة في assets/manifest.js
   تبقى كما هي (الرسم بالكود)، فلا يحدث أي خطأ أو طلب شبكة ضائع.
   ===================================================================== */
const ART = (() => {
  const files = new Set(window.ART_FILES || []), imgs = {}, qs = new URLSearchParams(location.search), off = qs.get('art') === '0';
  const dir = 'assets/';
  const SP = { w: 512, h: 512, ax: 256, ay: 448 };           /* مقاس الصورة ونقطة الارتكاز: الزاوية السفلى للمعين */
  const FOOT = { castle: 512, wall: 512 };                   /* عرض أساس المبنى داخل الصورة (الافتراضي 384) */
  const WORLD_W = { castle: 250, wall: 300 };                /* عرضه في عالم اللعبة (الافتراضي 150) */
  function get(path) {
    if (off || !files.has(path)) return null;
    let im = imgs[path]; if (!im) { im = imgs[path] = new Image(); im.onerror = () => { im.bad = true; }; im.onload = () => { if (/^city\/ground_/.test(path)) groundCv = null; }; im.src = dir + path; }
    return im.complete && im.naturalWidth && !im.bad ? im : null;
  }
  const tier = lv => Math.max(1, Math.min(5, Math.ceil(lv / 6)));
  /* أقرب طبقة موجودة: إن غابت t3 نستعمل t2 ثم t1 */
  function building(type, lv) { for (let t = tier(lv); t >= 1; t--) { const im = get(`city/bld_${type}_t${t}.png`); if (im) return im; } return null; }
  const footCache = new WeakMap();
  /* عرض أعرض صف شبه معتم في الصورة (مرة واحدة لكل صورة) */
  function footPx(im) { let v = footCache.get(im); if (v) return v; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const k = c.getContext('2d'); k.drawImage(im, 0, 0); const dta = k.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, x1 = 0;
    for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (dta[(yy * c.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; }
    v = Math.max(64, x1 - x0 + 1); footCache.set(im, v); return v; }
  function drawSprite(im, x, y, d, type) {
    const sc = (WORLD_W[type] || 150) / (FOOT[type] || 384), foot = type === 'wall' ? 0 : d / 2;
    const ay = type === 'wall' ? 224 : SP.ay;
    if (type !== 'wall') { const bw = footPx(im) * sc, cy = y + foot - (type === 'castle' ? 128 : 96) * sc; ell(x + bw * .03, cy + bw * .08, bw * .44, bw * .17, 'rgba(0,0,0,.26)'); }   /* ظل في الكود: الصور بلا ظل مخبوز */
    g.drawImage(im, x - im.naturalWidth / 2 * sc, y + foot - ay * sc, im.naturalWidth * sc, im.naturalHeight * sc); return true; }
  return { get, tier, building, drawSprite, has: p => !off && files.has(p), SP, FOOT, WORLD_W };
})();

const LOOK = lv => lv >= 20 ? 2 : lv >= 10 ? 1 : 0;
/* كل دالة ترسم مبنى وتُرجع ارتفاعه التقريبي */
const DRAW = {
  castle(x, y, lv, t) { shadowAt(x, y + 18, 230); const k = LOOK(lv), wc = ['#b8b0a0', '#c7c0b0', '#ddd6c6'][k], rc = ['#9c3a2e', '#7f2f6b', '#2f6aa0'][k];
    for (const dx of [-86, 86]) { box(x + dx, y + 8, 46, 23, 112, wc); hip(x + dx, y + 8, 46, 23, 112, 40, rc); }
    box(x, y + 4, 190, 95, 70, wc); box(x, y - 8, 84, 42, 128, shade(wc, 1.04)); hip(x, y - 8, 84, 42, 128, 52, rc);
    box(x, y + 62, 44, 22, 100, wc); hip(x, y + 62, 44, 22, 100, 36, rc);
    poly([[x - 12, y + 58], [x + 12, y + 58], [x + 12, y + 44], [x, y + 36], [x - 12, y + 44]], '#2a1c12');
    flag(x, y - 8 - 128 - 52, 34, '#d9a24a', t); return 215; },
  wall(x, y, lv, t) { shadowAt(x, y + 8, 120); const k = LOOK(lv), c = ['#7A5736', '#CDBB92', '#F0E4C6'][k], rf = ['#8E7B3C', '#B65A3C', '#B65A3C'][k];
    box(x - 62, y, 50, 25, 70, c); box(x + 62, y, 50, 25, 70, c); box(x, y - 12, 90, 30, 40, shade(c, .95));
    poly([[x - 20, y + 8], [x + 20, y + 8], [x + 20, y - 18], [x, y - 28], [x - 20, y - 18]], '#241812');
    for (const dx of [-62, 62]) hip(x + dx, y, 50, 25, 70, 26, rf); return 110; },
  farm(x, y, lv, t) { shadowAt(x, y, 150); const k = LOOK(lv);
    for (let i = 0; i < 6; i++) { const f = i / 6, f2 = (i + .8) / 6, X = a => x - 75 + 150 * a, Y = a => y; const c = i % 2 ? '#c9b24a' : '#b39a36';
      poly([[x - 75 + 25 * f, y - 37 + 18 * f], [x - 75 + 25 * f2, y - 37 + 18 * f2], [x + 12 + 25 * f2 - 25 * 0, y + 20 * f2 * 0 + 0 + 38], [x + 12 + 25 * f, y + 38]].map((p, j) => p), c); }
    const sy = y + 2; poly([[x - 75, y], [x, y + 37], [x + 75, y], [x, y - 37]], null);
    box(x + 38, y - 6, 54, 27, 34, '#a8452f'); hip(x + 38, y - 6, 54, 27, 34, 26, '#7a3a28'); return 70 + k * 4; },
  lumber(x, y, lv, t) { shadowAt(x, y, 130); box(x - 22, y - 4, 70, 35, 38, '#8a5f36'); hip(x - 22, y - 4, 70, 35, 38, 28, '#5f4126');
    for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) { g.fillStyle = (i + j) % 2 ? '#a8743f' : '#8d5e30'; g.beginPath(); g.ellipse(x + 40 + j * 15 - i * 7.5, y + 22 - i * 11, 7, 6, 0, 0, 7); g.fill(); }
    return 68; },
  quarry(x, y, lv, t) { shadowAt(x, y, 140); const c = ['#8e979f', '#9aa3ab', '#c0c6cb'];
    poly([[x - 60, y + 14], [x - 40, y - 24], [x - 8, y - 38], [x + 22, y - 22], [x + 40, y + 12], [x, y + 28]], '#8e979f', '#6b747c');
    poly([[x - 40, y - 24], [x - 8, y - 38], [x + 22, y - 22], [x - 8, y - 10]], '#b9c1c8'); poly([[x + 6, y - 6], [x + 38, y - 14], [x + 58, y + 10], [x + 30, y + 24]], '#7c868e', '#5d666d');
    box(x - 52, y + 22, 30, 15, 12, '#a8743f'); return 56; },
  mint(x, y, lv, t) { shadowAt(x, y, 140); box(x, y, 100, 50, 54, '#d6c27a'); hip(x, y, 100, 50, 54, 30, '#b9852a'); ell(x, y - 54 - 40, 12, 12, '#f0c24a'); g.strokeStyle = '#8a5f10'; g.lineWidth = 2; g.stroke(); return 108; },
  houses(x, y, lv, t) { shadowAt(x, y, 150); const k = LOOK(lv);
    for (const [dx, dy, s] of [[-34, -8, 1], [38, -4, .92], [-2, 20, 1.05]]) { box(x + dx, y + dy, 52 * s, 26 * s, 28 * s, ['#9A6A44', '#9A6A44', '#F0E4C6'][k]); hip(x + dx, y + dy, 52 * s, 26 * s, 28 * s, 22 * s, ['#8E7B3C', '#B65A3C', '#B65A3C'][k]); }
    return 56; },
  barracks(x, y, lv, t) { shadowAt(x, y, 150); box(x, y, 118, 59, 52, '#a86a4a'); hip(x, y, 118, 59, 52, 26, '#6b2f22'); flag(x + 36, y - 52 - 10, 40, '#b3342c', t);
    poly([[x - 14, y + 28], [x + 14, y + 28], [x + 14, y + 10], [x, y + 3], [x - 14, y + 10]], '#2a1c12'); return 96; },
  range(x, y, lv, t) { shadowAt(x, y, 150); poly([[x - 70, y + 6], [x, y + 40], [x + 70, y + 6], [x, y - 28]], '#9aa86a');
    for (const [dx, r] of [[-26, 20], [26, 16]]) { const cx = x + dx, cy = y - 26; g.strokeStyle = '#6b4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 12, cy + 30); g.lineTo(cx, cy + 6); g.lineTo(cx + 12, cy + 30); g.stroke();
      for (const [rr, c] of [[r, '#f3ead7'], [r * .7, '#b3342c'], [r * .4, '#f3ead7'], [r * .18, '#b3342c']]) ell(cx, cy, rr, rr, c); }
    box(x + 52, y + 12, 34, 17, 24, '#8a5f36'); hip(x + 52, y + 12, 34, 17, 24, 14, '#5f4126'); return 70; },
  stable(x, y, lv, t) { shadowAt(x, y, 150); box(x - 8, y - 6, 110, 40, 42, '#a37a4e'); hip(x - 8, y - 6, 110, 40, 42, 26, '#5f4126');
    g.strokeStyle = '#6b4a2a'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x + 14 + i * 12, y + 26 - i * 4); g.lineTo(x + 14 + i * 12, y + 8 - i * 4); g.stroke(); }
    ell(x + 52, y + 8, 12, 7, '#7a4a2a'); ell(x + 60, y - 2, 6, 6, '#7a4a2a'); return 78; },
  workshop(x, y, lv, t) { shadowAt(x, y, 150); box(x - 10, y - 4, 100, 50, 46, '#8a7a5e'); hip(x - 10, y - 4, 100, 50, 46, 24, '#4e3a24');
    const cx = x + 48, cy = y + 6; g.strokeStyle = '#5a3d1e'; g.lineWidth = 3.5; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + t * .5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20); g.stroke(); } return 70; },
  hospital(x, y, lv, t) { shadowAt(x, y, 150); box(x, y, 112, 56, 50, '#ece6d8'); hip(x, y, 112, 56, 50, 22, '#5aa86a');
    const cx = x, cy = y - 22; g.fillStyle = '#4f9d55'; g.fillRect(cx - 5, cy - 14, 10, 28); g.fillRect(cx - 14, cy - 5, 28, 10); return 90; },
  storehouse(x, y, lv, t) { shadowAt(x, y, 150); box(x - 6, y - 6, 100, 50, 44, '#9a7a52'); hip(x - 6, y - 6, 100, 50, 44, 24, '#5a4128');
    for (const [dx, dy] of [[46, 16], [58, 6], [52, -4]]) box(x + dx, y + dy, 20, 10, 14, '#c0975a'); ell(x - 56, y + 18, 9, 7, '#6b4a2a'); return 72; },
  market(x, y, lv, t) { shadowAt(x, y, 150); box(x, y + 4, 112, 56, 34, '#d8c9a0');
    for (let i = 0; i < 6; i++) { const a = x - 56 + i * 18.7, b = a + 18.7; poly([[a, y - 28 + (i < 3 ? 0 : 0)], [b, y - 28], [b + 3, y - 4], [a + 3, y - 4]], i % 2 ? '#f3ead7' : '#b3342c'); }
    poly([[x - 60, y - 28], [x, y - 52], [x + 60, y - 28], [x, y - 8]], '#b3342c'); return 70; },
  academy(x, y, lv, t) { shadowAt(x, y, 150); box(x, y, 104, 52, 44, '#a9c1cc'); g.beginPath(); g.ellipse(x, y - 44, 38, 30, 0, Math.PI, 0); g.fillStyle = '#3b7fa8'; g.fill();
    g.strokeStyle = '#d9a24a'; g.lineWidth = 3; g.stroke(); box(x, y + 20, 38, 18, 10, '#d8d2c4'); return 90; },
  heroes(x, y, lv, t) { shadowAt(x, y, 150); box(x, y, 112, 56, 56, '#8a6a9c'); hip(x, y, 112, 56, 56, 26, '#4e2f66'); flag(x - 38, y - 56 - 8, 46, '#d9a24a', t); flag(x + 38, y - 56 - 8, 46, '#d9a24a', t + 1);
    box(x, y + 26, 26, 13, 20, '#d8d2c4'); return 100; },
};
function drawSite(x, y, t, pr, d) { const sc = ART.get('city/fx_scaffold.png'); if (sc) { ART.drawSprite(sc, x, y, d || 75, 'scaffold'); return; } shadowAt(x, y, 130); poly([[x - 66, y], [x, y + 33], [x + 66, y], [x, y - 33]], '#7a5a38', '#4a3320');
  g.strokeStyle = '#a87a45'; g.lineWidth = 4; for (const [dx, dy] of [[-48, 2], [0, 28], [48, 2], [0, -26]]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx, y + dy - 52); g.stroke(); }
  g.beginPath(); g.moveTo(x - 48, y - 50); g.lineTo(x, y - 24); g.lineTo(x + 48, y - 50); g.stroke();
  const a = Math.sin(t * 8) * .5; g.save(); g.translate(x, y - 58); g.rotate(a); g.fillStyle = '#c9ced6'; g.fillRect(-12, -6, 24, 10); g.fillStyle = '#7a4a22'; g.fillRect(-2, 4, 4, 22); g.restore(); }

/* أرضية ثابتة تُرسم مرة واحدة */
let groundCv = null;
function buildGround() { const GH = 1900, c = document.createElement('canvas'); c.width = WW; c.height = GH; const k = c.getContext('2d');
  const gt = ART.get('city/ground_grass.png'), st = ART.get('city/ground_stone.png');
  if (gt) { k.fillStyle = k.createPattern(gt, 'repeat'); k.fillRect(0, 0, WW, GH);
    k.strokeStyle = st ? k.createPattern(st, 'repeat') : 'rgba(190,164,112,.9)'; { k.lineCap = 'round'; k.lineWidth = 46; k.beginPath(); k.moveTo(500, 1170); k.lineTo(500, 375); k.stroke(); k.lineWidth = 30; for (const yy of [355, 570, 785, 1000]) { k.beginPath(); k.moveTo(70, yy); k.lineTo(930, yy); k.stroke(); } }
    groundCv = c; return; }
  /* الأرض بالكود: أوكر الاتجاه الفني #B5A375 مع حبيبات خفيفة وشجيرات زيتون متفرقة (props فقط) */
  k.fillStyle = '#B5A375'; k.fillRect(0, 0, WW, GH);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const x = rnd() * WW, y = rnd() * GH, r = 1.2 + rnd() * 3.2; k.fillStyle = rnd() < .5 ? 'rgba(207,190,142,.30)' : 'rgba(132,114,78,.20)'; k.beginPath(); k.ellipse(x, y, r * 1.8, r, 0, 0, 7); k.fill(); }
  for (let i = 0; i < 70; i++) { const x = rnd() * WW, y = rnd() * GH; if (Math.abs(x - 500) < 40 || y > 380 && y < 1190 && x > 40 && x < 960) continue; k.fillStyle = 'rgba(124,132,80,.55)'; for (let n = 0; n < 4; n++) { k.beginPath(); k.ellipse(x + (rnd() - .5) * 18, y + (rnd() - .5) * 8, 5 + rnd() * 5, 3 + rnd() * 2, 0, 0, 7); k.fill(); } }
  k.lineCap = 'round'; k.strokeStyle = '#A8976C'; k.lineWidth = 52; k.beginPath(); k.moveTo(500, 1170); k.lineTo(500, 375); k.stroke();
  k.lineWidth = 36; for (const yy of [355, 570, 785, 1000]) { k.beginPath(); k.moveTo(70, yy); k.lineTo(930, yy); k.stroke(); }
  k.strokeStyle = '#D2C9B8'; k.lineWidth = 44; k.beginPath(); k.moveTo(500, 1170); k.lineTo(500, 375); k.stroke();
  k.lineWidth = 28; for (const yy of [355, 570, 785, 1000]) { k.beginPath(); k.moveTo(70, yy); k.lineTo(930, yy); k.stroke(); }
  groundCv = c; }
function drawPerimeter(lv, t) { const k = LOOK(lv), c = ['#7A5736', '#CDBB92', '#F0E4C6'][k], rim = ['#3F2A19', '#76686A', '#76686A'][k], th = 22 + Math.min(14, lv * .4);
  g.lineJoin = 'round'; g.strokeStyle = rim; g.lineWidth = th + 8; g.beginPath(); g.moveTo(450, 1215); g.lineTo(34, 1215); g.lineTo(34, 40); g.lineTo(966, 40); g.lineTo(966, 1215); g.lineTo(550, 1215); g.stroke();
  g.strokeStyle = c; g.lineWidth = th; g.stroke(); g.strokeStyle = shade(c, k ? .9 : 1.25); g.lineWidth = 4; g.setLineDash(k ? [26, 10] : [5, 9]); g.stroke(); g.setLineDash([]);
  for (const [x, y] of [[34, 40], [966, 40], [34, 1215], [966, 1215]]) { ell(x + 4, y + 10, 34, 14, 'rgba(0,0,0,.24)'); g.fillStyle = rim; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill();
    g.fillStyle = k ? '#B65A3C' : '#8E7B3C'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.fillStyle = shade(k ? '#B65A3C' : '#8E7B3C', 1.2); g.beginPath(); g.arc(x - 3, y - 3, 7, 0, 7); g.fill(); } }

function lock(x, y, c) { g.fillStyle = c; g.fillRect(x - 9, y - 4, 18, 14); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 4, 6, Math.PI, 0); g.stroke(); }
function pill(x, y, text, bg, fg, w) { g.font = 'bold 14px Cairo,"DejaVu Sans",sans-serif'; g.textAlign = 'center'; const ww = w || Math.max(30, g.measureText(text).width + 14);
  g.fillStyle = bg; g.beginPath(); g.roundRect(x - ww / 2, y - 11, ww, 22, 8); g.fill(); g.fillStyle = fg; g.fillText(text, x, y + 5); }

let anim = 0;
function drawCity(now) {
  const t = now / 1000; g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, -camY * dpr * scale); g.clearRect(0, camY, WW, VH / scale + 2);
  if (!groundCv) buildGround(); g.drawImage(groundCv, 0, 0); const lk = E.eqItem('look'); if (lk) { g.fillStyle = lk.tint; g.fillRect(0, 0, WW, 1900); }
  const S = E.S, cl = E.castleLv(); drawPerimeter(E.plotLv('wall'), t);
  const order = [...D.PLOTS].sort((a, b) => pos(a)[1] - pos(b)[1]);
  for (const p of order) {
    const [x, y] = pos(p), [w, d] = SZ(p), b = S.b[p.id], lv = b ? b.lv : 0, open = cl >= p.unlock;
    if (p.id === 'wall') { if (lv) { const im = ART.building('wall', lv); if (im) ART.drawSprite(im, x, y, d, 'wall'); else DRAW.wall(x, y, lv, t); } if (b && b.up) drawSite(x, y - 6, t, 0, d); }
    else if (!open) { poly([[x - w / 2, y], [x, y + d / 2], [x + w / 2, y], [x, y - d / 2]], 'rgba(20,24,18,.38)'); lock(x, y - 6, 'rgba(240,234,215,.8)'); pill(x, y + 24, 'قلعة ' + p.unlock, 'rgba(20,24,18,.7)', '#f3ead7'); }
    else if (lv === 0 && !(b && b.up)) { g.setLineDash([12, 9]); g.lineDashOffset = -t * 16; poly([[x - w / 2, y], [x, y + d / 2], [x + w / 2, y], [x, y - d / 2]], 'rgba(255,230,140,.16)');
      g.strokeStyle = '#ffe28a'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); g.fillStyle = '#fff2c0'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('+', x, y + 13 + Math.sin(t * 3 + p.c) * 3); }
    else {
      if (lv > 0) { const im = ART.building(p.type, lv); if (im) ART.drawSprite(im, x, y, d, p.type); else if (DRAW[p.type]) DRAW[p.type](x, y, lv, t); }
      if (b && b.up) { if (lv === 0) drawSite(x, y, t, 0, d); else { drawSite(x, y - 4, t, 0, d); } }
    }
    if (ui.sel === p.id) { poly([[x - w / 2 - 8, y], [x, y + d / 2 + 4], [x + w / 2 + 8, y], [x, y - d / 2 - 4]], null, '#ffd34d'); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.stroke(); }
    if (open && (lv > 0 || (b && b.up)) && p.id !== 'castle' || (p.id === 'castle')) {
      const bx = x + w / 2 - 8, by = y + d / 2 + 2; if (lv > 0) pill(bx, by, '' + lv, '#17202a', '#f0c878', 30);
      if (b && b.up) { const f = Math.min(1, (S.clock - b.up.start) / (b.up.end - b.up.start)); const ty = y - (p.id === 'castle' ? 240 : 100);
        g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(x - 46, ty - 10, 92, 20, 8); g.fill(); g.fillStyle = '#d9a24a'; g.beginPath(); g.roundRect(x - 44, ty - 8, 88 * f, 16, 6); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 12px Cairo,"DejaVu Sans",sans-serif'; g.textAlign = 'center'; g.fillText(fmtT((b.up.end - S.clock) / 1000), x, ty + 4); }
      else if (lv > 0) { const bi = E.buildInfo(p.id), ty = y - (p.id === 'castle' ? 236 : 96);
        if (D.B[p.type].res && b.store >= Math.max(1, E.capOf(p.id) * .1)) { g.fillStyle = '#17202a'; g.beginPath(); g.arc(x + 44, ty + 4 + Math.sin(t * 4 + p.c) * 3, 13, 0, 7); g.fill(); g.strokeStyle = '#6fbf73'; g.lineWidth = 3; g.stroke();
          g.fillStyle = '#6fbf73'; g.beginPath(); g.arc(x + 44, ty + 4 + Math.sin(t * 4 + p.c) * 3, 5, 0, 7); g.fill(); }
        if (bi.ok) { const ay = ty + 4 + Math.sin(t * 5 + p.r) * 3; g.fillStyle = '#17202a'; g.beginPath(); g.arc(x - 44, ay, 14, 0, 7); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.stroke();
          poly([[x - 44, ay - 8], [x - 36, ay + 3], [x - 40, ay + 3], [x - 40, ay + 8], [x - 48, ay + 8], [x - 48, ay + 3], [x - 52, ay + 3]], '#ffd34d'); } }
    }
    if (ui.sel === p.id) { const nm = bName(p.id) + (lv ? ' · ' + lv : ''); g.font = 'bold 15px Cairo,"DejaVu Sans",sans-serif'; const ww = Math.max(100, g.measureText(nm).width + 22);
      g.fillStyle = 'rgba(23,18,14,.95)'; g.beginPath(); g.roundRect(x - ww / 2, y + d / 2 + 14, ww, 26, 7); g.fill(); g.strokeStyle = '#e8c27a'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#fbf3e2'; g.textAlign = 'center'; g.fillText(nm, x, y + d / 2 + 32); }
  }
  /* الجنود في الغزو: نقطة تتحرك على الطريق */
  for (const m of S.marches) { const f = m.state === 'out' ? (S.clock - m.start) / (m.arrive - m.start) : 1 - (S.clock - m.arrive) / Math.max(1, m.back - m.arrive); const px = 500 + (m.id % 2 ? 40 : -40), py = 1215 - (1215 - 300) * Math.max(0, Math.min(1, f));
    g.fillStyle = '#17202a'; g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill(); g.strokeStyle = '#d9a24a'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#d9a24a'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.fillText('' + Object.values(m.army).reduce((a, b) => a + b, 0), px, py + 5); }
}

/* لمس المدينة: سحب عمودي ونقر */
let down = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, cam: camY, moved: false }; });
cv.addEventListener('pointermove', e => { if (!down) return; const dy = e.clientY - down.y; if (Math.abs(dy) > 6 || Math.abs(e.clientX - down.x) > 6) down.moved = true; if (down.moved) { camY = down.cam - dy / scale; clampCam(); } });
cv.addEventListener('pointerup', e => { if (down && !down.moved) tapCity(e.clientX, e.clientY); down = null; });
cv.addEventListener('pointercancel', () => { down = null; });
function tapCity(cx, cy) { const r = cv.getBoundingClientRect(), wx = (cx - r.left) / scale, wy = camY + (cy - r.top) / scale; let best = null, bd = 1e9;
  for (const p of D.PLOTS) { const [x, y] = pos(p), [w, d] = SZ(p), top = p.id === 'castle' ? 230 : 100; if (Math.abs(wx - x) < w / 2 + 6 && wy > y - top && wy < y + d / 2 + 8) { const dd = Math.abs(wx - x) + Math.abs(wy - y); if (dd < bd) { bd = dd; best = p; } } }
  if (best) openSheet({ kind: 'plot', id: best.id }); else closeSheet(); }

/* =====================================================================
   الشريط العلوي والمهمة والعمّال
   ===================================================================== */
function renderTop() { const S = E.S, cl = E.castleLv(), rt = E.rates(); const up = E.upkeepPerHour();
  const chips = D.RES.map(r => { const on = cl >= D.RES_UNLOCK[r], net = rt[r] - (r === 'food' ? up : 0), prot = Math.floor(S.res[r] * E.protectShare());
    return `<div class="chip ${on ? '' : 'off'} ${r === 'food' && S.starving ? 'warn' : ''}"><div class="r1">${ico(r)}<span>${fmtN(S.res[r])}</span></div><small>${on ? (net >= 0 ? '+' : '') + fmtN(net) + '/س' : 'قلعة ' + D.RES_UNLOCK[r]}</small></div>`; }).join('');
  const html = chips + `<div class="cbadge"><small>القلعة</small><b>${cl}</b></div>`; if ($('#top').dataset.h !== html) { $('#top').innerHTML = html; $('#top').dataset.h = html; } }
function renderObj() { const S = E.S, el = $('#obj'); if (S.obj >= D.OBJ.length) { el.hidden = true; return; } const o = D.OBJ[S.obj]; el.hidden = false;
  const html = `<span>المهمة ${S.obj + 1}/${D.OBJ.length}:</span> <b>${o.t}</b><span class="rw">${Object.entries(o.rw).map(([r, v]) => fmtN(v) + ' ' + D.RN[r]).join(' + ')}</span>`; if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; } }
function renderBuilders() { const S = E.S, n = E.builders(), busy = E.busyBuilds(); let h = '';
  for (let i = 0; i < n; i++) { const p = busy[i]; if (p) { const b = S.b[p.id], f = (S.clock - b.up.start) / (b.up.end - b.up.start), left = (b.up.end - S.clock) / 1000;
      h += `<button class="bslot busy" data-open="${p.id}"><svg><use href="#i-hammer"/></svg><span class="t">${D.B[p.type].n} ← ${b.up.to}<small>${fmtT(left)}</small></span><span class="bar"><i style="width:${Math.min(100, f * 100).toFixed(1)}%"></i></span></button>`; }
    else h += `<div class="bslot"><svg><use href="#i-hammer"/></svg><span class="t">عامل فارغ<small>اضغط مبنى لتبدأ</small></span></div>`; }
  if ($('#builders').dataset.h !== h) { $('#builders').innerHTML = h; $('#builders').dataset.h = h; } }
$('#builders').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openSheet({ kind: 'plot', id: b.dataset.open }); });

/* =====================================================================
   اللوح السفلي
   ===================================================================== */
function openSheet(s) { ui.sheet = s; ui.sel = s.kind === 'plot' ? s.id : null; $('#sheet').hidden = false; ui.lastHtml = ''; if (s.kind !== 'camp') ui.st.prep = null; renderSheet(true);
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.nav === (s.kind === 'plot' ? 'city' : s.kind))); }
function closeSheet() { ui.sheet = null; ui.sel = null; $('#sheet').hidden = true; document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.nav === 'city')); }
$('#sheetClose').onclick = closeSheet;
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { const k = b.dataset.nav; if (k === 'city') closeSheet(); else openSheet({ kind: k }); });

const reqHtml = rs => rs.map(r => `<div class="req ${r.ok ? 'ok' : 'no'}">${r.ok ? '✓' : '✗'} ${r.txt}</div>`).join('');

function plotSheet(id) {
  const S = E.S, p = D.PLOT[id], T = D.B[p.type], b = S.b[id], lv = b ? b.lv : 0, bi = E.buildInfo(id), cl = E.castleLv(); let h = '';
  const title = T.n + (lv ? ' · مستوى ' + lv : ''); $('#sheetTitle').textContent = title;
  if (cl < p.unlock) return h + `<div class="card"><h3>مقفل</h3><p>${T.d}</p><p>يُفتح عند القلعة مستوى <b>${p.unlock}</b>.</p></div>`;
  h += `<div class="card"><p>${T.d}</p></div>`;
  if (lv > 0) h += detailCards(id, p, T, lv);
  /* الترقية */
  if (b && b.up) { const f = E.freeFinishInfo(id); h += `<div class="card"><h3>قيد البناء ← مستوى ${b.up.to}</h3>${S.al ? (b.up.helped ? `<p class="mut">ساعدك التحالف: ${b.up.helped} من الأعضاء</p>` : `<button class="btn alt" data-a="alhelp" data-id="${id}">اطلب مساعدة التحالف</button>`) : ''}<div class="bar2"><i style="width:${Math.min(100, (S.clock - b.up.start) / (b.up.end - b.up.start) * 100)}%"></i></div><div class="row"><span class="k">المتبقي</span><b>${fmtT(f.left)}</b></div>`;
    if (f.free) h += `<button class="btn green" data-a="free" data-id="${id}">أنهِ الآن مجاناً</button>`;
    else if (f.token) h += `<button class="btn alt" data-a="free" data-id="${id}">أنهِ الآن (رمز اليوم المجاني)</button>`;
    else h += `<p>تنتهي الأعمال الأقل من ٥ دقائق مجاناً. ورمز مجاني واحد كل يوم للأقل من ساعة.</p>`; h += `</div>`; }
  else if (bi.maxed) h += `<div class="card"><h3>بلغ الحدّ الأقصى</h3><p>المستوى ${D.MAXL}.</p></div>`;
  else if (bi.err === 'cap') h += `<div class="card"><h3>سقف المستوى</h3><p>مستوى المبنى لا يتجاوز مستوى القلعة (${bi.capAt}). ارفع القلعة أولاً.</p></div>`;
  else if (bi.cost) { h += `<div class="card"><h3>${lv ? 'ترقية إلى مستوى ' + bi.to : 'ابنِ ' + T.n}</h3>${costHtml(bi.cost, true)}<div class="row"><span class="k">الزمن</span><b>${fmtT(bi.secs)}${bi.secs <= D.FREE_SECS ? ' · مجاني الإنهاء' : ''}</b></div>${reqHtml(bi.req)}<button class="btn" data-a="build" data-id="${id}" ${bi.ok ? '' : 'disabled'}>${lv ? 'ارفع المستوى' : 'ابنِ'}</button></div>`; }
  return h;
}
function detailCards(id, p, T, lv) {
  const S = E.S, b = S.b[id]; let h = '';
  if (T.res) { const out = E.outOf(id), cap = E.capOf(id), nxt = lv < D.MAXL ? D.outPerHour(T.mult, lv + 1) : out;
    h += `<div class="card"><h3>الإنتاج</h3><div class="row"><span class="k">${ico(T.res)} ${D.RN[T.res]} في الساعة</span><b>${ltr(fmtN(out) + (nxt > out ? ' → ' + fmtN(nxt) : ''))}</b></div>
      <div class="row"><span class="k">المخزون (حتى ${D.STORE_HOURS} ساعات)</span><b>${ltr(fmtN(b.store) + ' / ' + fmtN(cap))}</b></div><div class="bar2"><i style="width:${Math.min(100, b.store / cap * 100)}%"></i></div>
      <button class="btn green" data-a="collect" data-id="${id}" ${b.store >= 1 ? '' : 'disabled'}>اجمع ${fmtN(b.store)}</button></div>`; }
  if (p.type === 'houses') h += `<div class="card"><h3>السكن</h3><div class="row"><span class="k">سعة الجنود الكلية</span><b>${ltr(E.popNow() + ' / ' + E.popCap())}</b></div></div>`;
  if (p.type === 'storehouse') { const sh = E.protectShare(); h += `<div class="card"><h3>الحماية من الغارات</h3><div class="row"><span class="k">نسبة المحمي من كل مورد</span><b>${ltr(Math.round(sh * 100) + '%' + (lv < D.MAXL ? ' → ' + Math.round(D.protect(lv + 1) * 100) + '%' : ''))}</b></div>
    ${D.RES.filter(r => E.castleLv() >= D.RES_UNLOCK[r]).map(r => `<div class="row"><span class="k">${ico(r)} ${D.RN[r]}</span><b>${fmtN(S.res[r] * sh)} محمي من ${fmtN(S.res[r])}</b></div>`).join('')}
    <p>المحمي لا يُنهَب ولا يظهر في تقارير الكشف ولا يأكله الجنود.</p></div>`; }
  if (D.B[p.type].unit) h += trainCard(p.type, lv);
  if (p.type === 'hospital') h += hospCard(lv);
  if (p.type === 'market') h += marketCard(lv);
  if (p.type === 'wall') h += `<div class="card"><h3>الدفاع</h3><div class="row"><span class="k">قوة السور في الغارات</span><b>${lv * 30}</b></div><p>كل ترقية قلعة تحتاج السور بمستوى أقل بواحد.</p></div>`;
  if (p.type === 'academy') h += techCards(lv);
  if (p.type === 'heroes') h += `<div class="card"><h3>دار الأبطال</h3><div class="row"><span class="k">أقصى مستوى للبطل</span><b>${lv}</b></div><div class="row"><span class="k">خانات الفرقة</span><b>${ltr(E.S.heroes.squad.length + ' / ' + E.slots())}</b></div>${lv < D.MAXL ? `<p>الخانات: ${[6, 12, 18, 24].map(x => 'مستوى ' + x).join('، ')} تفتح خانة إضافية.</p>` : ''}<button class="btn" data-a="heroes">القادة التاريخيون</button></div>`;
  if (p.type === 'castle') { const nxt = D.B; const unl = D.PLOTS.filter(x => x.unlock === lv + 1).map(x => D.B[x.type].n); h += `<div class="card"><h3>القلعة</h3><div class="row"><span class="k">سعة الجيش في الغزو</span><b>${D.marchCap(lv)}</b></div><div class="row"><span class="k">عدد عمّال البناء</span><b>${D.builders(lv)}</b></div><div class="row"><span class="k">غزوات متزامنة</span><b>${D.marchSlots(lv)}</b></div>${unl.length ? `<p>المستوى القادم يفتح: ${unl.join('، ')}</p>` : ''}</div>`; }
  return h;
}
function trainCard(bt, bl) {
  const S = E.S, u = D.B[bt].unit, U = D.U[u], cur = S.train[bt]; let tier = ui.st.tier[bt] || 1; if (bl < D.TIER_NEED[tier]) tier = 1;
  let h = `<div class="card"><h3>تدريب ${U.n}</h3>`;
  h += `<div class="tabs">${[1, 2, 3, 4, 5].map(t => `<button class="${t === tier ? 'on' : ''}" ${bl < D.TIER_NEED[t] ? 'style="opacity:.35"' : ''} data-a="tier" data-bt="${bt}" data-t="${t}">م${t}</button>`).join('')}</div>`;
  const st = D.stat(u, tier), inf = E.trainInfo(u, tier);
  h += `<div class="row"><span class="k">هجوم / دفاع / صحة</span><b>${ltr(Math.round(st.atk) + ' / ' + Math.round(st.def) + ' / ' + Math.round(st.hp))}</b></div><div class="row"><span class="k">المدى · السرعة · القوة</span><b>${ltr(st.rng + ' · ' + st.spd + ' · ' + st.pow.toFixed(1))}</b></div>`;
  if (cur) { const f = (S.clock - cur.start) / (cur.end - cur.start); h += `<hr><h3>قيد التدريب: ${cur.n} ${uName(cur.key)}</h3><div class="bar2"><i style="width:${Math.min(100, f * 100)}%"></i></div><div class="row"><span class="k">المتبقي</span><b>${fmtT((cur.end - S.clock) / 1000)}</b></div></div>`; return h; }
  if (inf.err === 'tier') return h + `<p>تحتاج ${D.B[bt].n} مستوى ${inf.need} لهذه المرتبة.</p></div>`;
  let n = Math.min(ui.st.qty[bt] || 6, Math.max(1, inf.max)); ui.st.qty[bt] = n; const pc = D.unitCost(u, tier), tot = {}; for (const r in pc) tot[r] = pc[r] * n;
  h += `<hr><div class="row"><span class="k">العدد</span><div class="stepper"><button data-a="qty" data-bt="${bt}" data-d="-5">−</button><b>${n}</b><button data-a="qty" data-bt="${bt}" data-d="5">+</button><button data-a="qmax" data-bt="${bt}" style="width:auto;padding:0 10px;font-size:13px">الأقصى ${inf.max}</button></div></div>`;
  h += costHtml(tot, true) + `<div class="row"><span class="k">الزمن</span><b>${fmtT(n * D.unitSecs(u, tier, bl))}</b></div><div class="row"><span class="k">إطعام</span><b>${(n * D.upkeep(tier)).toFixed(1)} طعام/س</b></div>`;
  if (inf.err === 'pop') h += `<div class="req no">✗ السكن ممتلئ (${E.popNow()}/${E.popCap()})</div>`; else if (inf.err === 'res') h += `<div class="req no">✗ الموارد لا تكفي حتى لجندي واحد</div>`;
  h += `<button class="btn" data-a="train" data-bt="${bt}" data-t="${tier}" ${inf.ok && n <= inf.max ? '' : 'disabled'}>درّب</button></div>`; return h;
}
function hospCard(lv) { const S = E.S, w = S.wounded, hi = E.healInfo(); let h = `<div class="card"><h3>الجرحى</h3><div class="row"><span class="k">السعة</span><b>${ltr((hi.n + (S.heal ? Object.values(S.heal.items).reduce((a, b) => a + b, 0) : 0)) + ' / ' + E.hospCap())}</b></div>`;
  if (!hi.n && !S.heal) h += `<p>لا جرحى الآن. بعد المعارك، جزء من الخسائر يصير جرحى بحدود سعة المستشفى، والزائد يموت.</p>`;
  for (const [k, n] of Object.entries(w)) h += `<div class="row"><span>${uName(k)}</span><b>${n}</b></div>`;
  if (S.heal) h += `<hr><div class="row"><span class="k">قيد العلاج</span><b>${fmtT((S.heal.end - S.clock) / 1000)}</b></div><div class="bar2"><i style="width:${Math.min(100, (S.clock - S.heal.start) / (S.heal.end - S.heal.start) * 100)}%"></i></div>`;
  else if (hi.n) h += costHtml(hi.cost, true) + `<div class="row"><span class="k">زمن العلاج</span><b>${fmtT(hi.secs)}</b></div><button class="btn green" data-a="heal" ${hi.ok ? '' : 'disabled'}>عالج الكل (${Math.round(D.healShare * 100)}% من كلفة التدريب)</button>`;
  return h + '</div>'; }
function marketCard(lv) { const c = ui.st.conv, fee = D.marketFee(lv), open = D.RES.filter(r => E.castleLv() >= D.RES_UNLOCK[r]);
  if (!open.includes(c.from)) c.from = open[0]; if (!open.includes(c.to) || c.to === c.from) c.to = open.find(r => r !== c.from);
  const got = Math.floor(c.amt * (1 - fee)); const opts = sel => open.map(r => `<option value="${r}" ${r === sel ? 'selected' : ''}>${D.RN[r]}</option>`).join('');
  return `<div class="card"><h3>تحويل الموارد</h3><div class="row"><span class="k">الرسم</span><b>${ltr(Math.round(fee * 100) + '%' + (lv < D.MAXL ? ' → ' + Math.round(D.marketFee(lv + 1) * 100) + '%' : ''))}</b></div>
    <div class="row"><span class="k">من</span><select class="sel" data-sel="from">${opts(c.from)}</select></div><div class="row"><span class="k">إلى</span><select class="sel" data-sel="to">${opts(c.to)}</select></div>
    <div class="row"><span class="k">الكمية</span><div class="stepper"><button data-a="camt" data-d="-100">−</button><b>${c.amt}</b><button data-a="camt" data-d="100">+</button></div></div>
    <div class="row"><span class="k">تحصل على</span><b>${got}</b></div><button class="btn" data-a="convert" ${E.S.res[c.from] >= c.amt ? '' : 'disabled'}>حوّل</button></div>`; }

function armySheet() { const S = E.S; $('#sheetTitle').textContent = 'الجيش'; let h = '';
  const pw = Math.round(E.armyPower(S.army)), up = E.upkeepPerHour();
  h += `<div class="card"><div class="row"><span class="k">قوة الجيش في المدينة</span><span class="bigNum">${fmtN(pw)}</span></div><div class="row"><span class="k">السكن</span><b>${ltr(E.popNow() + ' / ' + E.popCap())}</b></div><div class="bar2"><i style="width:${Math.min(100, E.popNow() / E.popCap() * 100)}%"></i></div>
    <div class="row"><span class="k">${ico('food')} إطعام الجيش</span><b style="color:${S.starving ? 'var(--red)' : 'inherit'}">${up.toFixed(1)}/س</b></div>${S.starving ? `<div class="req no">✗ الطعام نفد: القوة ×${D.STARVE}. الجنود لا يموتون.</div>` : ''}
    <div class="row"><span class="k">سعة الجيش في الغزو</span><b>${E.capNow(E.S.heroes.squad)}</b></div></div>`;
  h += `<div class="card"><h3>القادة</h3>${S.heroes.squad.length ? S.heroes.squad.map(id => { const hi = E.heroInfo(id); return `<div class="row"><span>${D.U[D.HERO[id].cls].ic} ${D.HERO[id].n} <span class="mut">م${hi.lv}</span></span><b>${hi.busy ? 'في غزوة' : 'جاهز'}</b></div>`; }).join('') : '<p>لا قادة في الفرقة.</p>'}<button class="btn alt" data-a="heroes">إدارة القادة</button></div>`;
  h += `<div class="card"><h3>الجنود الجاهزون</h3>`; const ks = Object.keys(S.army).sort();
  h += ks.length ? ks.map(k => { const { u, t } = D.parse(k); return `<div class="row"><span>${D.U[u].n} م${t}</span><b>${S.army[k]} <span class="mut">· قوة ${Math.round(S.army[k] * D.stat(u, t).pow)}</span></b></div>`; }).join('') : `<p>لا جنود. ابنِ ثكنة وادرّب مشاة من لوحها.</p>`; h += `</div>`;
  const tr = Object.entries(S.train); if (tr.length) h += `<div class="card"><h3>قيد التدريب</h3>${tr.map(([bt, t]) => `<div class="row"><span>${t.n} ${uName(t.key)}</span><b>${fmtT((t.end - S.clock) / 1000)}</b></div>`).join('')}</div>`;
  if (Object.keys(S.wounded).length || S.heal) h += `<div class="card"><h3>الجرحى</h3>${Object.entries(S.wounded).map(([k, n]) => `<div class="row"><span>${uName(k)}</span><b>${n}</b></div>`).join('')}${S.heal ? `<div class="row"><span class="k">قيد العلاج</span><b>${fmtT((S.heal.end - S.clock) / 1000)}</b></div>` : ''}<button class="btn alt" data-open="hospital">افتح المستشفى</button></div>`;
  return h; }

const unitRelation = (my, foe) => D.COUNTER[my + '>' + foe] ? `${D.U[my].n} تتفوّق على ${D.U[foe].n}` : null;
const tgName = lv => D.isCity(lv) ? D.cityOf(lv).n : 'المعسكر ' + lv;
const fortLine = c => `${c.walls ? 'أسوار ' + c.walls : 'بلا سور'} · أبراج ${c.towers} · بوابات ${c.gates}${c.moat ? ' · خندق' : ''} · ${D.TERR[c.terr].n}`;
function cityCards() { const S = E.S, sq = E.armyPower(S.army, E.heroBonus(E.freeSquad()));
  let h = `<h3 style="margin:14px 0 8px;color:var(--gold2);font-size:14px">حملة المدن</h3><div class="card"><div class="row"><span class="k">محاولات الحملة اليوم</span><b>${ltr(S.camp.cleft + ' / ' + D.CITY_ATTEMPTS)}</b></div><p class="mut">كل مدينة تُفتح بمستوى قلعة محدد. الفوز الأول يعطي غنيمة مضاعفة وميداليات بطل لكل قائد مرافق، ويمكن إعادتها كل يوم بغنيمة أقل. الأسوار والأبراج تقوّي الحامية، ولكل مدينة صنف يكسر أسوارها، فالجيش الأنسب يختلف من مدينة إلى أخرى.</p></div>`;
  for (const c of D.CITIES) { const i = E.cityInfo(c.i), bd = D.band(sq / i.rec);
    h += `<div class="card" style="${i.open ? '' : 'opacity:.55'}"><h3>${c.n} ${i.cleared ? '<span class="pill good">فُتحت</span>' : ''}</h3><p class="mut">${c.yr}</p><p>${c.t}</p><p class="mut">${fortLine(c)}</p><p><b>مفتاح المدينة:</b> ${c.key}</p><div class="row"><span class="k">قائد الحامية</span><b>${c.cmd.n}</b></div><div class="row"><span class="k">قوة الحامية بتحصينها</span><b>${i.rec}</b></div>${costHtml(i.first.res)}<div class="row"><span class="k">أول فوز</span><b>${ltr('+' + i.first.medals)} ميدالية بطل لكل قائد</b></div>`;
    if (i.open) h += `<div class="row"><span class="k">جيشك الجاهز</span><span class="pill ${bd[2]}">${bd[1]}</span></div><button class="btn" data-a="prep" data-lv="${c.tg}">جهّز الجيش</button>`; else h += `<p>تُفتح عند القلعة ${c.lv}.</p>`; h += `</div>`; }
  return h; }
function eventCard() { const v = E.evInfo(), nx = v.miles.find(m => !m.done);
  return `<div class="card"><h3>${v.theme.n}</h3><p class="mut">${v.theme.t}</p><div class="bar2"><i style="width:${Math.min(100, v.pts / D.EV_MILES[5] * 100)}%"></i></div><div class="row"><span class="k">نقاطك</span><b>${ltr(v.pts + ' / ' + D.EV_MILES[5])}</b></div>${v.siege ? `<p><b>حصار ${v.siege.city.n}</b> مفتوح ${v.siege.days} أيام</p>` : ''}<button class="btn alt" data-a="events">تفاصيل الحدث</button> <button class="btn alt" data-a="alliance">التحالف</button></div>`; }
function eventsSheet() { $('#sheetTitle').textContent = 'الأحداث'; const v = E.evInfo(); let h = `<div class="card"><h3>${v.theme.n}</h3><p>${v.theme.t}</p><p class="mut">يتجدد بعد ${v.daysLeft} أيام. النقاط تأتي من لعبك العادي ولا تُشترى، والمكافآت تصلك تلقائياً عند بلوغها: موارد وميداليات بطل فقط.</p><div class="bar2"><i style="width:${Math.min(100, v.pts / D.EV_MILES[5] * 100)}%"></i></div><div class="row"><span class="k">نقاطك</span><b>${ltr(v.pts + ' / ' + D.EV_MILES[5])}</b></div></div><h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">المكافآت</h3>`;
  for (const m of v.miles) h += `<div class="card${m.done ? ' dim' : ''}"><div class="row"><span class="k">${ltr(m.at + ' نقطة')}</span>${m.done ? '<span class="pill good">وصلتك</span>' : ''}</div>${costHtml(m.rw.res)}${m.rw.medals ? `<div class="row"><span class="k">ميداليات البطل لكل قائد</span><b>${ltr('+' + m.rw.medals)}</b></div>` : ''}</div>`;
  h += `<h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">كيف تُكسب النقاط</h3><div class="card"><div class="row"><span class="k">إنهاء بناء</span><b>${D.EV_PTS.build}</b></div><div class="row"><span class="k">إنهاء بحث</span><b>${D.EV_PTS.tech}</b></div><div class="row"><span class="k">تدريب كل ١٠ جنود</span><b>${D.EV_PTS.trainPer10}</b></div><div class="row"><span class="k">ترقية قائد</span><b>${D.EV_PTS.hero}</b></div><div class="row"><span class="k">فوز في معسكر</span><b>${D.EV_PTS.camp}</b></div><div class="row"><span class="k">فتح مدينة</span><b>${D.EV_PTS.city}</b></div><div class="row"><span class="k">فوز في حصار الحدث</span><b>${D.EV_PTS.siege}</b></div><div class="row"><span class="k">جمع الموارد (لكل ساعة إنتاج)</span><b>${D.EV_PTS.ecoPerHour}</b></div><p class="mut">فئة الأسبوع تعطي ×${D.THEME_MUL}. اللاعب العادي يصل غالباً إلى ٥ من ٦ مكافآت دون تركيز.</p></div>`;
  if (v.siege) { const c = v.siege.city, i = E.cityInfo(c);
    h += `<h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">الحصار التاريخي</h3><div class="card"><h3>${c.n} ${v.siege.cleared ? '<span class="pill good">فُتحت</span>' : ''}</h3><p class="mut">${c.yr}</p><p>${c.t}</p><p class="mut">${fortLine(c)}</p><p><b>مفتاح المدينة:</b> ${c.key}</p><div class="row"><span class="k">قائد الحامية</span><b>${c.cmd.n}</b></div><div class="row"><span class="k">مفتوح لمدة</span><b>${v.siege.days} أيام</b></div><div class="row"><span class="k">محاولاتك اليوم</span><b>${ltr(v.siege.left + ' / ' + D.SIEGE_ATTEMPTS)}</b></div><div class="row"><span class="k">أول فوز</span><b>${ltr('+' + i.first.medals)} ميدالية بطل لكل قائد</b></div>${costHtml(i.first.res)}<button class="btn" data-a="prepev" data-lv="${c.tg}">جهّز الجيش</button></div>`; }
  else h += `<p class="mut">لا حصار تاريخي الآن. يعود ثلاثة أيام في كل أسبوع ثالث.</p>`;
  return h; }
function shopSheet() { $('#sheetTitle').textContent = 'المتجر'; const S = E.S, day = E.shopDay();
  let h = `<div class="card"><div class="row"><span class="k">دنانيرك الذهبية</span><b>${S.dinar}</b></div><p class="mut">تُكسب الدنانير باللعب: أول فتح لكل مدينة، حصار الحدث، أسبوع الحدث الكامل، وإنجاز المهام. لا يُباع هنا شيء يقوّي جيشك أو يسرّع تقدمك: مظاهر وألقاب وإطارات، وكل ما يلي مظهر فقط.</p><p class="mut">شراء الدنانير بالمال غير مفعّل في هذه النسخة.</p></div>`;
  const kinds = [['look', 'مظهر الأرض'], ['frame', 'إطارات القادة'], ['title', 'الألقاب'], ['autocollect', 'راحة']];
  for (const [k, nm] of kinds) { h += `<h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">${nm}</h3>`;
    for (const it of D.SHOP.filter(x => x.kind === k)) { const own = S.cos.own[it.id], eq = S.cos.eq[k] === it.id, p = E.shopPrice(it.id), sale = it.id === day;
      h += `<div class="card${own ? ' dim' : ''}"><h3>${it.n} ${sale ? '<span class="pill good">خصم اليوم</span>' : ''}</h3><p>${it.t}</p><div class="row"><span class="k">السعر</span><b>${sale ? `<s>${it.price}</s> ` : ''}${p}</b></div>${own ? (k === 'autocollect' ? '<span class="pill good">مملوك</span>' : `<button class="btn alt" data-a="equip" data-k="${k}" data-id="${eq ? '' : it.id}">${eq ? 'إزالة' : 'استعمل'}</button>`) : `<button class="btn" data-a="buy" data-id="${it.id}" ${S.dinar < p ? 'disabled' : ''}>${S.dinar < p ? 'دنانير غير كافية' : 'اشترِ'}</button>`}</div>`; } }
  return h; }
function allianceSheet() { $('#sheetTitle').textContent = 'التحالف'; const v = E.alInfo(); let h = '';
  const note = `<p class="mut">الانضمام والإنشاء مجانيان لكل لاعب، ولا يوجد شيء في التحالف يُشترى بمال. المساعدة والعرش يعطيان موارد وميداليات بطل فقط، ولا يؤثران في قوة جيشك في المعركة. التحالفات الأخرى في هذه النسخة محاكاة محلية حتى يُفعَّل الاتصال بالإنترنت.</p>`;
  if (!v.joined) { h += `<div class="card"><h3>تحالف</h3>${note}${v.castleOk ? '' : `<p>يُفتح عند القلعة ${D.AL.MIN_CASTLE}.</p>`}</div>`;
    if (v.castleOk) { for (const b of v.bots) h += `<div class="card"><h3>${b.n}</h3><div class="row"><span class="k">الأعضاء</span><b>${ltr(b.members + ' / ' + D.AL.MAX_MEMBERS)}</b></div><button class="btn" data-a="aljoin" data-id="${b.id}">انضم</button></div>`;
      h += `<div class="card"><h3>أنشئ تحالفك</h3><input id="alName" maxlength="24" placeholder="اسم التحالف" style="width:100%;padding:10px;border-radius:8px;border:1px solid var(--line);background:#0d1116;color:var(--fg);margin:6px 0"><button class="btn alt" data-a="alcreate">أنشئ</button></div>`; } return h; }
  h += `<div class="card"><h3>${v.name}</h3><div class="row"><span class="k">الأعضاء</span><b>${ltr(v.members + ' / ' + D.AL.MAX_MEMBERS)}</b></div><div class="row"><span class="k">نقاطك هذا الأسبوع</span><b>${ltr(v.pts + ' / ' + v.need)}</b></div><p class="mut">نقاطك من لعبك العادي: بناء وتدريب وغزو. تحتاج ${v.need} نقطة لتستحق جائزة العرش. يُحسم العرش بعد ${v.daysLeft} أيام.</p>${note}</div><h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">سباق العرش</h3>`;
  for (const r of v.standings) h += `<div class="card${r.me ? '' : ' dim'}"><div class="row"><span class="k">${ltr(r.rank)} · ${r.n}</span><b>${ltr(Math.round(r.score))}</b></div><p class="mut">${ltr(r.members + ' عضو')}</p></div>`;
  h += `<h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">جوائز العرش</h3><div class="card">${D.THRONE_HOURS.map((x, i) => `<div class="row"><span class="k">المرتبة ${i + 1}</span><b>${x} ساعة إنتاج${D.THRONE_MEDALS[i] ? ' + ' + D.THRONE_MEDALS[i] + ' × ميداليات' : ''}${i === 0 ? ' + لقب حامي العرش' : ''}</b></div>`).join('')}</div><button class="btn alt" data-a="alleave">غادر التحالف</button>`;
  return h; }
function campSheet() { const S = E.S; $('#sheetTitle').textContent = ui.st.prep ? 'تجهيز الغزو' : 'الغزو'; if (ui.st.prep) return prepView(ui.st.prep);
  let h = `<div class="card"><div class="row"><span class="k">محاولات اليوم</span><b>${ltr(S.camp.left + ' / ' + D.CAMP_ATTEMPTS)}</b></div><div class="row"><span class="k">غزوات متزامنة</span><b>${ltr(S.marches.length + ' / ' + D.marchSlots(E.castleLv()))}</b></div></div>`;
  for (const m of S.marches) { const out = m.state === 'out', tot = out ? m.arrive - m.start : m.back - m.arrive, left = (out ? m.arrive : m.back) - S.clock;
    h += `<div class="card"><h3>${out ? 'في الطريق إلى ' + tgName(m.lv) : 'عائد من ' + tgName(m.lv)}</h3><div class="bar2"><i style="width:${Math.min(100, (1 - left / tot) * 100)}%"></i></div><div class="row"><span class="k">${Object.values(m.army).reduce((a, b) => a + b, 0)} جندي</span><b>${fmtT(left / 1000)}</b></div></div>`; }
  h += `<h3 style="margin:14px 0 8px;color:var(--gold2);font-size:14px">معسكرات قطاع الطرق</h3>`;
  for (let lv = 1; lv <= D.CAMP_MAX; lv++) { const c = E.campInfo(lv), ratio = E.armyPower(S.army, E.heroBonus(E.freeSquad())) / c.rec, bd = D.band(ratio);
    h += `<div class="card" style="${c.open ? '' : 'opacity:.55'}"><h3>معسكر المستوى ${lv} ${c.cleared ? '<span class="pill good">تمّ</span>' : ''}</h3><div class="row"><span class="k">القوة الموصى بها</span><b>${c.rec}</b></div>${costHtml(c.loot)}`;
    if (c.open) h += `<div class="row"><span class="k">جيشك الجاهز</span><span class="pill ${bd[2]}">${bd[1]}</span></div><button class="btn" data-a="prep" data-lv="${lv}">جهّز الجيش</button>`; else h += `<p>اهزم المستوى ${lv - 1} أولاً.</p>`; h += `</div>`; }
  return eventCard() + h + cityCards(); }
function prepView(P) { const S = E.S, c = E.campInfo(P.lv), keys = Object.keys(S.army).sort(), arm = P.army, tot = Object.values(arm).reduce((a, b) => a + b, 0), fs = E.freeSquad(), hb = E.heroBonus(fs), cap = E.capNow(fs);
  const armN = Object.fromEntries(Object.entries(arm).filter(([, n]) => n > 0)), fc = c.city ? E.cityForecast(armN, fs, c.city) : null, pw = fc ? fc.att : E.armyPower(armN, hb), ratio = fc ? pw / Math.max(1, fc.def) : pw / c.rec, bd = D.band(ratio), mc = E.marchCheck(arm, P.lv), sc = ui.st.scouted[P.lv];
  let h = `<button class="btn alt sm" data-a="back">← رجوع</button><div class="card" style="margin-top:10px"><h3>${c.city ? c.name : 'معسكر المستوى ' + P.lv}</h3>${c.city ? `<p class="mut">${fortLine(c.city)} · قائد الحامية ${c.city.cmd.n}</p>` : ''}<div class="row"><span class="k">القوة الموصى بها</span><b>${c.rec}</b></div>${costHtml(c.loot)}`;
  if (c.city && fc) h += `<div class="row"><span class="k">أثر التحصين الآن</span><b>${ltr('+' + Math.round(fc.fort * 100) + '%')}</b></div><div class="row"><span class="k">حصة كاسري الأسوار (${Object.keys(c.city.brk).map(x => D.U[x].n).join(' + ') || 'لا سور'})</span><b>${ltr(Math.round(fc.share * 100) + '%')}</b></div>`;
  if (sc) { h += `<hr><h3>الكشف</h3>${Object.entries(c.comp).map(([k, n]) => `<div class="row"><span>${uName(k)}</span><b>${n}</b></div>`).join('')}`;
    const foes = new Set(Object.keys(c.comp).map(k => D.parse(k).u)), tips = []; for (const my of D.UTYPES) for (const f of foes) { const r = unitRelation(my, f); if (r) tips.push(r); }
    if (tips.length) h += `<p>تلميحات: ${[...new Set(tips)].join('، ')}.</p>`; }
  else h += `<button class="btn alt" data-a="scout" data-lv="${P.lv}">اكشف المعسكر (مجاني)</button>`; h += `</div>`;
  h += `<div class="card"><h3>القادة المرافقون</h3>${fs.length ? fs.map(id => `<div class="row"><span>${D.U[D.HERO[id].cls].ic} ${D.HERO[id].n}</span><b>م${E.heroInfo(id).lv}</b></div>`).join('') + '<p class="mut">يزيدون السعة ويقوّون جنود فئاتهم، وينالون ميداليات عند الفوز.</p>' : '<p>لا قائد متاح. القادة في الفرقة يرافقون الغزوة تلقائياً.</p>'}<button class="btn alt sm" data-a="heroes">إدارة القادة</button></div>\n  <div class="card"><h3>اختر الجنود</h3>`;
  if (!keys.length) h += `<p>لا جنود جاهزين. درّب جنوداً أولاً.</p>`;
  for (const k of keys) { const n = arm[k] || 0, have = S.army[k]; h += `<div class="row"><span>${uName(k)} <span class="mut">(${have})</span></span><div class="stepper"><button data-a="arm" data-k="${k}" data-d="-1">−</button><b>${n}</b><button data-a="arm" data-k="${k}" data-d="1">+</button><button data-a="armall" data-k="${k}" style="width:auto;padding:0 8px;font-size:12px">الكل</button></div></div>`; }
  h += `<hr><div class="row"><span class="k">العدد / السعة</span><b style="color:${tot > cap ? 'var(--red)' : 'inherit'}">${ltr(tot + ' / ' + cap)}</b></div><div class="row"><span class="k">قوة المسيّرة</span><b>${Math.round(pw)}</b></div>
    <div class="row"><span class="k">التقدير</span><span class="pill ${bd[2]}">${bd[1]}</span></div><div class="row"><span class="k">زمن الوصول</span><b>${mc.ok ? fmtT(mc.secs) : tot ? fmtT(E.marchSecs(Object.fromEntries(Object.entries(arm).filter(([, n]) => n > 0)))) : '—'}</b></div>`;
  const errs = { empty: 'اختر جنوداً', lack: 'الجنود غير كافين', cap: 'تجاوزت سعة الجيش', slots: 'كل مسيّراتك مشغولة', attempts: 'انتهت محاولات اليوم', locked: 'مقفل' };
  if (!mc.ok) h += `<div class="req no">✗ ${errs[mc.err]}</div>`;
  h += `<button class="btn" data-a="send" ${mc.ok ? '' : 'disabled'}>أرسل</button></div>`; return h; }

function techCards(lv) {
  const S = E.S, cur = S.tech.cur; let h = `<div class="card"><h3>البحوث</h3><p>بحث واحد في كل مرة. مستوى البحث يحتاج دار علوم بمستوى ${D.TECH_ACAD_PER} × مستواه، والبحث يعمل بعد اكتماله.</p>`;
  if (cur) { const T = D.TECH[cur.id]; h += `<div class="row"><span class="k">${T.ic} ${T.n} ← ${cur.to}</span><b>${fmtT((cur.end - S.clock) / 1000)}</b></div><div class="bar2"><i style="width:${Math.min(100, (S.clock - cur.start) / (cur.end - cur.start) * 100)}%"></i></div>`; }
  else h += `<p class="mut">لا بحث جارٍ.</p>`; h += `</div>`;
  for (const br of Object.keys(D.BRANCH)) { h += `<h3 style="margin:14px 0 8px;color:var(--gold2);font-size:14px">${D.BRANCH[br]}</h3>`;
    for (const T of D.TECHS.filter(x => x.br === br)) { const i = E.techInfo(T.id), now = Math.round(T.per * i.cur * 100), nx = Math.round(T.per * (i.cur + 1) * 100);
      h += `<div class="card ${i.err === 'locked' ? 'dim' : ''}"><h3>${T.ic} ${T.n} <span class="mut">م${i.cur}/${D.TECH_MAX}</span></h3><div class="row"><span class="k">${T.d}</span><b>${ltr('+' + now + '%' + (i.cur < D.TECH_MAX ? ' → +' + nx + '%' : ''))}</b></div>`;
      if (i.err === 'locked') h += `<p>يُفتح عند القلعة ${i.unlockAt}.</p>`;
      else if (i.err === 'max') h += `<p>بلغ الحدّ الأقصى.</p>`;
      else if (i.err === 'doing') h += `<p>قيد البحث الآن.</p>`;
      else h += costHtml(i.cost, true) + `<div class="row"><span class="k">الزمن</span><b>${fmtT(i.secs)}</b></div>${reqHtml(i.req)}<button class="btn sm" data-a="tech" data-id="${T.id}" ${i.ok ? '' : 'disabled'}>ابدأ البحث</button>`;
      h += `</div>`; } }
  return h; }
function heroCard(h) {
  const hi = E.heroInfo(h.id), U = D.U[h.cls];
  if (hi.locked) return `<div class="card hero lock"><div class="av">🔒</div><div class="hb"><h3>${h.n}</h3><p class="mut">${h.t}</p><p>يُفتح عند القلعة مستوى <b>${h.unlock}</b> · ${U.n}</p></div></div>`;
  const stars = '★'.repeat(hi.stars) + '☆'.repeat(5 - hi.stars), pct = Math.min(100, hi.medals / hi.up * 100);
  const errs = { hall: 'ارفع دار الأبطال (المستوى ' + hi.cap + ')', medals: 'تحتاج ' + (hi.up - hi.medals) + ' ميدالية', max: 'بلغ الحدّ الأقصى' };
  return `<div class="card hero ${hi.squad ? 'inSq' : ''}"><div class="av"${E.eqItem('frame') ? ` style="box-shadow:0 0 0 3px ${E.eqItem('frame').color}"` : ''}>${ART.has('heroes/thumb_'+h.id+'.png') ? `<img src="assets/heroes/thumb_${h.id}.png" alt="">` : U.ic}</div><div class="hb"><h3>${h.n} <span class="stars">${stars}</span></h3><p class="mut">${h.t}</p>
    <div class="row"><span class="k">${U.n} · مستوى</span><b>${hi.lv}</b></div>
    <div class="row"><span class="k">المهارة: ${h.sk.n}</span><b>${ltr('+' + Math.round(hi.skill * 100) + '%')} ${D.SKILL_TXT[h.sk.k]}</b></div>
    <div class="row"><span class="k">لجنود فئته (مستوى)</span><b>${ltr('+' + (hi.lvBonus * 100).toFixed(1) + '%')}</b></div>
    <div class="row"><span class="k">سعة إضافية للجيش</span><b>${ltr('+' + hi.capBonus)}</b></div>
    <div class="row"><span class="k">ميداليات البطل</span><b>${ltr(hi.medals + ' / ' + hi.up)}</b></div><div class="bar2"><i style="width:${pct}%"></i></div>
    <div class="btns"><button class="btn sm" data-a="hup" data-id="${h.id}" ${hi.ok ? '' : 'disabled'}>${hi.ok ? 'ارتقِ إلى ' + (hi.lv + 1) : errs[hi.err]}</button>
    <button class="btn alt sm" data-a="hsq" data-id="${h.id}" ${hi.busy ? 'disabled' : ''}>${hi.squad ? 'أخرجه من الفرقة' : 'ضمّه للفرقة'}</button></div></div></div>`;
}
function heroesSheet() { const S = E.S; $('#sheetTitle').textContent = 'القادة التاريخيون' + (E.eqItem('title') ? ' · ' + E.eqItem('title').text : '');
  let h = `<button class="btn alt sm" data-a="army">← الجيش</button><div class="card" style="margin-top:10px"><div class="row"><span class="k">خانات الفرقة</span><b>${ltr(S.heroes.squad.length + ' / ' + E.slots())}</b></div><div class="row"><span class="k">أقصى مستوى للبطل (دار الأبطال)</span><b>${E.hallLv() || '—'}</b></div>
    <p>القادة يُفتحون بمستوى القلعة، أو ينضمّون مبكراً بالسحب المجاني. لا شيء يُباع بمال. الميداليات من الغزوات الفائزة والسحب. الفرقة تقود كل غزوة: ترفع سعة الجيش وتقوّي جنود فئاتها.</p></div>`;
  const di = E.drawInfo();
  h += `<div class="card"><h3>السحب اليومي المجاني</h3><div class="row"><span class="k">سحبات اليوم</span><b>${ltr(di.left + ' / ' + di.max)}</b></div><p>كل سحبة تعطي ميداليات لأحد قادتك، وبفرصة ${Math.round(D.DRAW_ODDS.recruit * 100)}% ينضم قائد يُفتح خلال ${D.DRAW_AHEAD} مستويات قلعة قادمة${di.pool.length ? '' : ' (لا قائد مؤهل الآن)'}. لا تتراكم السحبات، ولا تُشترى بمال ولا بموارد.</p>
    <p class="mut">ضمان الانضمام بعد ${D.DRAW_PITY} سحبة بلا انضمام. القائد الذي انضمّ مبكراً تتحوّل نسخته المكرّرة إلى ${D.DUP_MEDALS} ميدالية له عند بلوغ مستوى قلعته.</p>
    <button class="btn" data-a="draw" ${di.left > 0 ? '' : 'disabled'}>${di.left > 0 ? 'اسحب (مجاناً)' : 'عد غداً'}</button></div>`;
  for (const hd of D.HEROES) h += heroCard(hd); return h; }

function logSheet() { const S = E.S; $('#sheetTitle').textContent = 'السجل'; const st = S.stats;
  let h = `<div class="card"><div class="row"><span class="k">انتصارات</span><b>${st.wins}</b></div><div class="row"><span class="k">هزائم</span><b>${st.losses}</b></div><div class="row"><span class="k">غارات نجحت عليك</span><b>${st.raids}</b></div>
   <div class="row"><span class="k">درع الغارات</span><b>${E.castleLv() < D.SHIELD_UNTIL_CASTLE ? 'مجاني حتى القلعة ' + D.SHIELD_UNTIL_CASTLE : S.clock < S.shieldUntil ? 'يتبقى ' + fmtT((S.shieldUntil - S.clock) / 1000) : 'لا درع'}</b></div></div>
   <div class="card"><h3>آخر الأحداث</h3>`;
  h += S.log.length ? S.log.map(l => `<div class="row"><span>${l.kind === 'camp' ? (l.city ? 'غزو ' + l.city : 'غزو معسكر ' + l.lv) : l.held ? 'صددت غارة' : 'غارة نُهبت منها موارد'}</span><b style="color:${(l.kind === 'camp' ? l.win : l.held) ? 'var(--green)' : 'var(--red)'}">${(l.kind === 'camp' ? l.win : l.held) ? 'نجاح' : 'خسارة'}</b></div>`).join('') : '<p>لا أحداث بعد.</p>'; return h + '</div>'; }

function renderSheet(force) { if (!ui.sheet) return; const s = ui.sheet; let h = '';
  if (s.kind === 'plot') h = plotSheet(s.id); else if (s.kind === 'army') h = armySheet(); else if (s.kind === 'camp') h = campSheet(); else if (s.kind === 'heroes') h = heroesSheet(); else if (s.kind === 'events') h = eventsSheet(); else if (s.kind === 'shop') h = shopSheet(); else if (s.kind === 'alliance') h = allianceSheet(); else if (s.kind === 'log') h = logSheet();
  if (document.activeElement && document.activeElement.tagName === 'SELECT' && !force) return;
  if (h !== ui.lastHtml) { const body = $('#sheetBody'), sc = body.scrollTop; body.innerHTML = h; body.scrollTop = sc; ui.lastHtml = h; } }

$('#sheetBody').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { openSheet({ kind: 'plot', id: o.dataset.open }); return; }
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const d = el.dataset, a = d.a, S = E.S;
  if (a === 'build') { const r = E.startBuild(d.id); if (r.ok) { toast('بدأ البناء'); closeSheet(); } }
  else if (a === 'collect') { const n = E.collect(d.id); if (n) toast('+' + fmtN(n)); }
  else if (a === 'free') { E.finishFree(d.id); closeSheet(); }
  else if (a === 'tier') ui.st.tier[d.bt] = +d.t;
  else if (a === 'qty') ui.st.qty[d.bt] = Math.max(1, (ui.st.qty[d.bt] || 6) + (+d.d));
  else if (a === 'qmax') ui.st.qty[d.bt] = Math.max(1, E.trainInfo(D.B[d.bt].unit, ui.st.tier[d.bt] || 1).max);
  else if (a === 'train') { const r = E.train(D.B[d.bt].unit, +d.t, ui.st.qty[d.bt] || 1); if (r.ok) toast('بدأ التدريب'); }
  else if (a === 'heal') E.heal();
  else if (a === 'camt') ui.st.conv.amt = Math.max(100, ui.st.conv.amt + (+d.d));
  else if (a === 'convert') { const c = ui.st.conv, got = E.convert(c.from, c.to, c.amt); if (got) toast('حصلت على ' + got + ' ' + D.RN[c.to]); }
  else if (a === 'prep') { const army = {}; ui.st.prep = { lv: +d.lv, army }; }
  else if (a === 'back') ui.st.prep = null;
  else if (a === 'heroes') { openSheet({ kind: 'heroes' }); return; }
  else if (a === 'buy') { const r = E.shopBuy(d.id); if (r.ok) toast('اشتريت ' + D.SHOPI[d.id].n); }
  else if (a === 'equip') { E.shopEquip(d.k, d.id || null); ui.lastHtml = ''; if (d.k === 'look') groundCv = null; }
  else if (a === 'aljoin') { const r = E.alJoin(d.id); if (r.ok) toast('انضممت إلى التحالف'); }
  else if (a === 'alcreate') { const r = E.alCreate(($('#alName') || {}).value); toast(r.ok ? 'أُنشئ التحالف' : 'اكتب اسماً من حرفين على الأقل'); }
  else if (a === 'alleave') { E.alLeave(); }
  else if (a === 'alhelp') { const r = E.alHelp(d.id); if (r.ok) toast('ساعدك ' + r.n + ' من الأعضاء'); }
  else if (a === 'alliance') { openSheet({ kind: 'alliance' }); return; }
  else if (a === 'events') { openSheet({ kind: 'events' }); return; }
  else if (a === 'prepev') { openSheet({ kind: 'camp' }); ui.st.prep = { lv: +d.lv, army: {} }; renderSheet(true); return; }
  else if (a === 'army') { openSheet({ kind: 'army' }); return; }
  else if (a === 'draw') { const r = E.draw(); if (r) modal(r.kind === 'recruit' ? `<h2 class="win">انضمّ قائد جديد</h2><p><b>${D.HERO[r.id].n}</b> · ${D.HERO[r.id].t}</p><p class="mut">انضمّ قبل مستوى قلعته. وعند بلوغه تتحوّل نسخته المكرّرة إلى ${D.DUP_MEDALS} ميدالية له.</p>` : `<h2>${r.big ? 'سحبة كبيرة' : 'ميداليات'}</h2><p>${D.HERO[r.id].n}: <b>${ltr('+' + r.n)}</b> ميدالية بطل</p>`); }
  else if (a === 'hup') E.heroUp(d.id);
  else if (a === 'tech') { if (E.techStart(d.id)) toast('بدأ البحث'); }
  else if (a === 'hsq') E.squadToggle(d.id);
  else if (a === 'scout') ui.st.scouted[+d.lv] = true;
  else if (a === 'arm') { const P = ui.st.prep; P.army[d.k] = Math.max(0, Math.min(S.army[d.k], (P.army[d.k] || 0) + (+d.d))); }
  else if (a === 'armall') { const P = ui.st.prep; P.army[d.k] = S.army[d.k]; }
  else if (a === 'send') { const P = ui.st.prep, r = E.march(P.army, P.lv); if (r.ok) { ui.st.prep = null; toast('انطلق الجيش'); } }
  ui.lastHtml = ''; renderSheet(true); renderTop(); renderBuilders(); });
$('#sheetBody').addEventListener('change', e => { const s = e.target.dataset.sel; if (s) { ui.st.conv[s] = e.target.value; ui.lastHtml = ''; renderSheet(true); } });

/* =====================================================================
   الإشعارات والتقارير
   ===================================================================== */
function toast(msg) { const box = $('#toasts'); while (box.children.length >= 2) box.firstChild.remove(); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 2400); }
function modal(html) { $('#modalBox').innerHTML = html + `<button class="btn" id="mOk">حسناً</button>`; $('#modal').hidden = false; $('#mOk').onclick = () => { $('#modal').hidden = true; }; }
function battleModal(m, rep) {
  const dead = Object.entries(rep.attDead).map(([k, n]) => `${n} ${uName(k)}`).join('، ') || 'لا أحد', foe = Object.entries(rep.defDead).map(([k, n]) => `${n} ${uName(k)}`).join('، ') || 'لا أحد';
  const ctr = Object.keys(rep.counters).map(k => { const [a, b] = k.split('>'); return D.U[a].n + ' ضد ' + (b === 'wall' ? 'الأسوار' : D.U[b].n); });
  const phases = rep.phases.slice(1).map(p => `<div class="ph"><span>${p.n}</span><span>خسرنا ${Math.round(p.lostA)} · خسروا ${Math.round(p.lostD)}</span></div>`).join('');
  modal(`<h2 class="${rep.win ? 'win' : 'lose'}">${rep.win ? 'انتصار' : 'هزيمة'} في ${tgName(m.lv)}</h2>${rep.city ? `<p class="mut">التحصين +${Math.round(rep.city.fort * 100)}%${rep.city.neutral > 0 ? ' خفّضته عجلاتك إلى +' + Math.round(rep.city.fortEff * 100) + '%' : ''} · ${rep.city.terr} · قائد الحامية ${rep.city.cmd}</p>` : ''}${rep.first ? '<p class="win">أول فتح لهذه المدينة: غنيمة مضاعفة</p>' : ''}${phases}
    <div class="row"><span class="k">خسائرنا</span><b>${dead}</b></div><div class="row"><span class="k">منها جرحى (في المستشفى)</span><b>${rep.hurt}</b></div><div class="row"><span class="k">ماتوا</span><b>${rep.died}</b></div>
    <div class="row"><span class="k">خسائر العدو</span><b>${foe}</b></div>${ctr.length ? `<div class="row"><span class="k">أفضلية أثّرت</span><b>${[...new Set(ctr)].join('، ')}</b></div>` : ''}
    ${rep.win ? '<h3>الغنيمة</h3>' + costHtml(rep.loot) + (rep.heroes.length && rep.medals ? `<div class="row"><span class="k">ميداليات البطل لكل قائد (${rep.heroes.map(i => D.HERO[i].n).join('، ')})</span><b>${ltr('+' + rep.medals)}</b></div>` : '') : ''}<p class="mut">الجيش عائد إلى المدينة${rep.win ? ' بالغنيمة' : ''}.</p>`); }

/* =====================================================================
   التشغيل
   ===================================================================== */
function boot() {
  const r = E.init({ speed: SPEED, fresh: q.has('fresh') });
  E.on((t, d) => {
    if (t === 'built') toast(bName(d.id) + ' اكتمل · مستوى ' + d.lv);
    else if (t === 'trained') toast('جاهز: ' + d.n + ' ' + uName(d.key));
    else if (t === 'healed') toast('شُفي الجرحى');
    else if (t === 'battle') battleModal(d.m, d.rep);
    else if (t === 'return') toast('عاد الجيش' + (Object.keys(d.loot).length ? ' بالغنيمة' : ''));
    else if (t === 'dup') toast(D.HERO[d.id].n + ': نسخة مكرّرة صارت ' + d.n + ' ميدالية');
    else if (t === 'hero') toast('انضمّ القائد ' + D.HERO[d.id].n);
    else if (t === 'heroup') toast(D.HERO[d.id].n + ' ارتقى إلى ' + d.lv);
    else if (t === 'techdone') toast('اكتمل البحث: ' + D.TECH[d.id].n + ' · ' + d.lv);
    else if (t === 'evmile') toast('وصلت مكافأة الحدث ' + (d.i + 1) + ' من ' + D.EV_MILES.length);
    else if (t === 'althrone') toast(d.short ? 'لم تبلغ نقاط العرش هذا الأسبوع' : 'العرش: مرتبة تحالفك ' + d.rank + ' وجائزتك وصلت');
    else if (t === 'obj') toast('أنجزت المهمة: ' + D.OBJ[d].t);
    else if (t === 'raid') modal(d.held ? `<h2 class="win">صددت غارة</h2><p>جيشك وسورك أقوى من المغيرين.</p>` : `<h2 class="lose">غارة</h2><p>نُهب جزء من الموارد غير المحمية:</p>${costHtml(d.lost)}<p class="mut">المخزن حمى ${Math.round(d.prot * 100)}% من كل مورد. درع الغارات ٨ ساعات.</p>`);
    ui.lastHtml = '';
  });
  if (r.loaded && r.away > 120e3) toast('غبت ' + fmtT(r.away / 1000 / E.speed) + '. المباني والإنتاج تقدّموا.');
  if (DEBUG) { window.E = E; window.D = D; window.ui = ui; window.openSheet = openSheet; window.plotXY = id => { const [x, y] = pos(D.PLOT[id]), r = cv.getBoundingClientRect(); return [r.left + x * scale, r.top + (y - camY) * scale]; }; }
  const ca = document.createElement('button'); ca.id = 'collectAll'; ca.textContent = 'اجمع الكل'; ca.hidden = true;
  Object.assign(ca.style, { position: 'absolute', top: '10px', insetInlineStart: '10px', zIndex: 2, padding: '8px 14px', borderRadius: '10px', background: 'linear-gradient(#7fcf83,#4f9d55)', color: '#0b210d', fontWeight: 800, border: '1px solid #9bdca0' });
  ca.onclick = () => { const n = E.collectAll(); if (n) toast('جمعت ' + fmtN(n)); }; $('#cityWrap').appendChild(ca);
  resize(); addEventListener('resize', resize);
  let last = performance.now(), acc = 0, saveT = 0;
  function frame(now) { const dt = Math.min(250, now - last); last = now; E.tick(dt); drawCity(now); acc += dt; saveT += dt;
    if (acc > 400) { acc = 0; renderTop(); renderObj(); renderBuilders(); renderSheet(); const ready = D.PLOTS.some(p => D.B[p.type].res && E.S.b[p.id] && E.S.b[p.id].store >= Math.max(1, E.capOf(p.id) * .1)); ca.hidden = !ready; }
    if (saveT > 4000) { saveT = 0; E.save(); } requestAnimationFrame(frame); }
  renderTop(); renderObj(); renderBuilders(); requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) E.save(); }); addEventListener('pagehide', () => E.save());
}
boot();
