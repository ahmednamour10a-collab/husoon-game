'use strict';
/* الخطوط تُستعمل في الكانفاس أيضاً، فنطلب تحميلها صراحة؛ الرسم يتكرر كل إطار فيلتقطها حين تصل */
if (document.fonts && document.fonts.load) { document.fonts.load('700 14px Cairo'); document.fonts.load('700 16px "Reem Kufi"'); }
/* =====================================================================
   حصون المجد v2 — الواجهة والرسم
   ===================================================================== */
const $ = s => document.querySelector(s);
const q = new URLSearchParams(location.search);
const SPEED = +q.get('speed') || 1, DEBUG = q.has('debug');

/* ---------- تنسيقات ---------- */
const fmtN = n => { n = Math.floor(n); if (n < 1000) return '' + n; const k = n < 10000 ? Math.round(n / 100) / 10 : Math.round(n / 1000); if (k < 1000) return k + 'K'; return (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.?0+$/, '') + 'M'; };   /* 999999 كانت تظهر 1000K */
function fmtT(s) { s = Math.max(0, Math.ceil(s)); if (s < 60) return s + 'ث'; if (s < 3600) return Math.floor(s / 60) + 'د' + (s % 60 ? ' ' + (s % 60) + 'ث' : '');
  if (s < 86400) return Math.floor(s / 3600) + 'س' + (Math.floor(s % 3600 / 60) ? ' ' + Math.floor(s % 3600 / 60) + 'د' : ''); return Math.floor(s / 86400) + 'ي' + (Math.floor(s % 86400 / 3600) ? ' ' + Math.floor(s % 86400 / 3600) + 'س' : ''); }
const ltr = t => `<bdi dir="ltr">${t}</bdi>`;
const ico = r => `<svg><use href="#i-${r}"/></svg>`;
const costHtml = (c, have) => `<div class="costs">${Object.entries(c).map(([r, v]) => `<span class="cost ${have && E.S.res[r] < v ? 'no' : ''}">${ico(r)}${fmtN(v)}</span>`).join('')}</div>`;
/* شارة الفئة: صورة إن وُجدت، وإلا الرمز النصّي */
const uIc = c => ART.has(`ui/unit_${c}.png`) ? `<img class="uic" src="assets/ui/unit_${c}.png" alt="">` : D.U[c].ic;
const uName = k => { const { u, t } = D.parse(k); return D.U[u].n + ' م' + t; };
const bName = id => D.B[D.PLOT[id].type].n;

/* ---------- حالة الواجهة ---------- */
const ui = { sheet: null, st: { qty: {}, tier: {}, conv: { from: 'food', to: 'wood', amt: 100 }, prep: null, scouted: {} }, sel: null, lastHtml: '' };

/* =====================================================================
   رسم المدينة
   ===================================================================== */
const cv = $('#city'), g = cv.getContext('2d');
const WW = 1000, WH = 2500;
let VW = 0, VH = 0, scale = 1, camY = 700, dpr = 1;   /* تبدأ الكاميرا عند القلعة والبوابة وأول قطع الأطراف */
/* خريطة المدينة الثابتة: القطع الأربع والعشرون في أماكنها النهائية من أول دقيقة (x, y, العرض). لا شيء يتغير مع المستوى إلا الرقم. */
const LOTS = { castle: [420, 1040, 340], heroes: [190, 440, 190], academy: [640, 440, 190], smith: [415, 545, 160],
  barracks: [150, 1100, 190], alliance: [120, 900, 130], ship: [690, 880, 140], campaign: [660, 1110, 130],
  range: [150, 1440, 190], stable: [400, 1500, 190], workshop: [630, 1400, 180], storehouse: [230, 1650, 170], market: [600, 1600, 180],
  /* على السور: البوابة في الفتحة، السور والمراقبة والأبراج الستة على المنعطفات */
  gate: [470, 1770, 200], wall: [250, 1770, 120], watch: [610, 1762, 110],
  arrow1: [330, 1770, 100], arrow2: [700, 1700, 100], arrow3: [165, 1770, 100], arrow4: [748, 1500, 100], arrow5: [60, 1770, 100], arrow6: [800, 1100, 100] };
/* خارج السور: شبكة مائلة ٦ أعمدة × ٥ أنواع، كل نوع صفّ. القطع الثلاثون في أماكنها من أول دقيقة */
['farm', 'lumber', 'quarry', 'tent', 'hospital'].forEach((tp, j) => { for (let i = 0; i < 6; i++) LOTS[tp + (i + 1)] = [470 + 92 * (i - j), 1985 + 46 * (i + j), 100]; });
const OUTSIDE = /^(farm|lumber|quarry|tent|hospital)\d/;
const pos = p => [LOTS[p.id][0], LOTS[p.id][1]];
const SZ = p => [LOTS[p.id][2], LOTS[p.id][2] / 2];
const DSC = p => p.id === 'castle' ? LOTS.castle[2] / 210 : LOTS[p.id][2] / 150;      /* مقياس رسم المبنى */
const BH = p => (p.id === 'castle' ? 240 : 100) * DSC(p);                              /* ارتفاعه التقريبي */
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
  const FOOT = { castle: 512, gate: 500 };                   /* عرض أساس المبنى داخل الصورة (الافتراضي 384) */
  const WORLD_W = { gate: 300 };                              /* عرض البوابة في العالم؛ بقية المباني بعرض قطعتها في LOTS */
  let onArt = null;   /* يُستدعى كلما وصلت صورة: يعيد رسم المدينة حتى لو توقف requestAnimationFrame (تبويب مخفي أو مؤتمت) */
  function get(path) {
    if (off || !files.has(path)) return null;
    let im = imgs[path];
    if (!im) { im = imgs[path] = new Image(); im.tries = 0;
      const load = () => { im.src = dir + path + (im.tries ? '?r=' + im.tries : ''); };
      /* فشل طلب واحد (شبكة الجوال أو حافة الاستضافة) لا يجعل الصورة تالفة للأبد: ثلاث محاولات بفاصل متزايد */
      im.onerror = () => { if (im.tries < 3) { im.tries++; setTimeout(load, 1500 * im.tries); } else im.bad = true; };
      im.onload = () => { if (/^city\/ground_/.test(path)) groundCv = null; if (onArt) onArt(); };
      load(); }
    return im.complete && im.naturalWidth && !im.bad ? im : null;
  }
  /* الملف مذكور في الفهرس لكنه لم يصل بعد (ولم يفشل نهائياً): لا نرسم بدله رسم الكود القديم، ننتظره */
  const waiting = path => !off && files.has(path) && !(imgs[path] && imgs[path].bad) && !get(path);
  /* صورة واحدة لكل مبنى من المستوى ١ إلى ٣٠ (قاعدة الشكل الثابت): city/bld_<النوع>.png */
  function building(type) { return get(`city/bld_${type}.png`); }
  const ground = name => get(`city/ground_${name}.png`);
  /* قاعدة موحّدة لكل المباني: نقيس المستطيل المعتم للصورة كما هي (بلا قص ولا حشو في الملف)، ونضعه بحيث
     منتصف قاعدته عند ركن القطعة الأمامي، وعرضه = ART_W[النوع] × مقياس القطعة. الهوامش الشفافة غير المتساوية لا تؤثر. */
  const ART_W = { castle: 442, gate: 500, arrow: 185, farm: 401, watch: 240 };   /* عرض المستطيل المعتم بوحدات 512 القديمة؛ الافتراضي 384 */
  /* x,y,w,h نسب من الصورة؛ ax,ay نقطة التكبير داخل المنطقة (0..1)؛ k معامل التكبير */
  const ART_ZOOM = { hospital: [ { x: 636 / 1254, y: 606 / 1254, w: 106 / 1254, h: 110 / 1254, ax: .5, ay: .5, k: 2.0 },    /* لوحة الهلال الأحمر فوق القوس */
                                 { x: 738 / 1254, y: 336 / 1254, w: 126 / 1254, h: 90 / 1254, ax: 0, ay: .45, k: 2 } ] };      /* العلم، يبقى متصلاً بالسارية */
  const bbCache = new WeakMap();
  function bbox(im) { let v = bbCache.get(im); if (v) return v;
    const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 640 / Math.max(W, H)), cw = Math.max(1, Math.round(W * k)), ch = Math.max(1, Math.round(H * k));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const cx = c.getContext('2d'); cx.drawImage(im, 0, 0, cw, ch);
    const dta = cx.getImageData(0, 0, cw, ch).data; let x0 = cw, x1 = -1, y1 = -1;
    for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) if (dta[(yy * cw + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy > y1) y1 = yy; }
    v = x1 < 0 ? { cx: W / 2, w: W, y1: H } : { cx: (x0 + x1 + 1) / 2 / k, w: (x1 - x0 + 1) / k, y1: (y1 + 1) / k }; bbCache.set(im, v); return v; }
  /* تكبير الرسم فوق القطعة كي لا تضيع المباني في الرصف؛ مواضع القطع ثابتة. البساتين خارج السور شبكتها ضيقة فتكبر أقل */
  const BIG = { gate: 1, farm: 1.08, lumber: 1.1, quarry: 1.1, tent: 1.1, hospital: 1.1, arrow: 1.1, wall: 1.1, watch: 1.1, castle: 1.18, scaffold: 1.15 };
  function drawSprite(im, x, y, d, type) {
    const K = (WORLD_W[type] || 2 * d) / (FOOT[type] || 384) * (BIG[type] || 1.24), bb = bbox(im), drawW = (ART_W[type] || 384) * K, s = drawW / bb.w;
    const bottom = type === 'gate' ? y + 224 * K : y + d / 2;
    if (type !== 'gate') { const cy = bottom - (type === 'castle' ? 128 : 96) * K; soft(g, x + drawW * .07, cy + drawW * .1, drawW * .62, drawW * .27, '35,20,8', .5); soft(g, x + drawW * .02, cy + drawW * .09, drawW * .42, drawW * .15, '25,14,4', .42); }   /* ظل في الكود: الصور بلا ظل مخبوز */
    const ox = x - bb.cx * s, oy = bottom - bb.y1 * s, iw = im.naturalWidth, ih = im.naturalHeight;
    g.drawImage(im, ox, oy, iw * s, ih * s);
    for (const z of ART_ZOOM[type] || []) {   /* مناطق صغيرة مهمة (شعار الهلال الأحمر) تُكبَّر في الرسم فقط؛ الصورة الأصلية لا تُلمس */
      const sx = z.x * iw, sy = z.y * ih, sw = z.w * iw, sh = z.h * ih, ax = (z.x + z.w * z.ax) * iw, ay = (z.y + z.h * z.ay) * ih;
      g.drawImage(im, sx, sy, sw, sh, ox + ax * s - (ax - sx) * s * z.k, oy + ay * s - (ay - sy) * s * z.k, sw * s * z.k, sh * s * z.k); }
    return true; }
  return { get, building, ground, waiting: type => waiting(`city/bld_${type}.png`), onLoad: f => { onArt = f; }, drawSprite, has: p => !off && files.has(p), SP, FOOT, WORLD_W };
})();

const LOOK = () => 1;   /* شكل واحد للمبنى من المستوى ١ إلى ٣٠: لا فن يتغير مع المستوى */
/* كل دالة ترسم مبنى وتُرجع ارتفاعه التقريبي */
const DRAW = {
  castle(x, y, lv, t) { shadowAt(x, y + 18, 230); const k = LOOK(lv), wc = ['#b8b0a0', '#CDBB92', '#ddd6c6'][k], rc = ['#9c3a2e', '#A33A2D', '#2f6aa0'][k];
    for (const dx of [-86, 86]) { box(x + dx, y + 8, 46, 23, 112, wc); hip(x + dx, y + 8, 46, 23, 112, 40, rc); }
    box(x, y + 4, 190, 95, 70, wc); box(x, y - 8, 84, 42, 128, shade(wc, 1.04)); hip(x, y - 8, 84, 42, 128, 52, rc);
    box(x, y + 62, 44, 22, 100, wc); hip(x, y + 62, 44, 22, 100, 36, rc);
    poly([[x - 12, y + 58], [x + 12, y + 58], [x + 12, y + 44], [x, y + 36], [x - 12, y + 44]], '#2a1c12');
    flag(x, y - 8 - 128 - 52, 34, '#d9a24a', t); return 215; },
  gate(x, y, lv, t) { shadowAt(x, y + 8, 120); const k = LOOK(lv), c = ['#7A5736', '#CDBB92', '#F0E4C6'][k], rf = ['#8E7B3C', '#B65A3C', '#B65A3C'][k];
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
  wall(x, y, lv, t) { shadowAt(x, y, 130); box(x, y, 118, 40, 62, '#76686A'); for (let i = -2; i <= 2; i++) box(x + i * 22, y + 6 - i * 0, 11, 7, 10, '#CDBB92'); box(x, y - 8, 100, 28, 6, '#CDBB92'); return 76; },
  watch(x, y, lv, t) { shadowAt(x, y, 130); box(x, y, 46, 23, 104, '#4a5a78'); box(x, y - 104 + 2, 62, 31, 12, '#7a8bb0'); hip(x, y - 6, 62, 31, 104, 34, '#2f4466'); ell(x, y - 104 + 6, 8, 8, '#f0cf6a'); flag(x, y - 104 - 34, 24, '#d9a24a', t); return 150; },
  arrow(x, y, lv, t) { shadowAt(x, y, 110); box(x, y, 52, 26, 82, '#76686A'); box(x, y - 82 + 2, 66, 33, 10, '#CDBB92'); for (const dx of [-24, -8, 8, 24]) box(x + dx, y - 90, 9, 6, 8, '#CDBB92');
    g.fillStyle = '#17120e'; g.fillRect(x - 3, y - 56, 6, 16); return 106; },
  tent(x, y, lv, t) { shadowAt(x, y, 130); for (const [dx, dy, c] of [[-26, 4, '#B65A3C'], [26, 6, '#CDBB92'], [0, -14, '#B65A3C']]) { poly([[x + dx - 34, y + dy + 10], [x + dx, y + dy - 44], [x + dx + 34, y + dy + 10], [x + dx, y + dy + 22]], c, '#5F4128'); poly([[x + dx - 8, y + dy + 20], [x + dx, y + dy - 2], [x + dx + 8, y + dy + 20]], '#2a1c12'); } return 70; },
  ship(x, y, lv, t) { shadowAt(x, y, 140); const bob = Math.sin(t * 2) * 2; poly([[x - 66, y - 6 + bob], [x + 66, y - 6 + bob], [x + 46, y + 22 + bob], [x - 46, y + 22 + bob]], '#8a5f36', '#4a3320'); g.strokeStyle = '#4a3320'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 6 + bob); g.lineTo(x, y - 90 + bob); g.stroke();
    poly([[x + 3, y - 86 + bob], [x + 46, y - 30 + bob], [x + 3, y - 20 + bob]], '#f3ead7', '#b9a47a'); poly([[x - 3, y - 76 + bob], [x - 34, y - 30 + bob], [x - 3, y - 22 + bob]], '#d8c9a0'); flag(x, y - 90 + bob, 22, '#b3342c', t); return 100; },
  alliance(x, y, lv, t) { shadowAt(x, y, 140); box(x, y, 104, 52, 46, '#3f9aa0'); hip(x, y, 104, 52, 46, 26, '#1f6a70'); flag(x - 30, y - 46 - 8, 40, '#d9a24a', t); flag(x + 30, y - 46 - 8, 40, '#b3342c', t + 1); box(x, y + 24, 30, 14, 20, '#d8d2c4'); return 90; },
  campaign(x, y, lv, t) { shadowAt(x, y, 140); box(x, y, 100, 50, 42, '#3f9aa0'); hip(x, y, 100, 50, 42, 22, '#7a2a24'); poly([[x - 40, y + 4], [x + 40, y + 4], [x + 34, y + 22], [x - 34, y + 22]], '#e8dcb4', '#8a6a44'); g.strokeStyle = '#b3342c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 24, y + 16); g.lineTo(x - 4, y + 8); g.lineTo(x + 22, y + 15); g.stroke(); return 80; },
  smith(x, y, lv, t) { shadowAt(x, y, 140); box(x - 6, y - 4, 96, 48, 44, '#8a6a4a'); hip(x - 6, y - 4, 96, 48, 44, 24, '#3d2c22'); box(x + 40, y - 14, 18, 9, 62, '#76686A'); const f = .5 + .5 * Math.sin(t * 7); ell(x + 40, y - 14 - 62, 8, 4, 'rgba(255,' + Math.round(120 + 80 * f) + ',40,.9)');
    poly([[x + 28, y + 24], [x + 58, y + 24], [x + 52, y + 34], [x + 34, y + 34]], '#2b2f36'); return 118; },
};
function drawSite(x, y, t, pr, d) { const sc = ART.get('city/fx_scaffold.png'); if (sc) { ART.drawSprite(sc, x, y, d || 75, 'scaffold'); return; } shadowAt(x, y, 130); poly([[x - 66, y], [x, y + 33], [x + 66, y], [x, y - 33]], '#7a5a38', '#4a3320');
  g.strokeStyle = '#a87a45'; g.lineWidth = 4; for (const [dx, dy] of [[-48, 2], [0, 28], [48, 2], [0, -26]]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx, y + dy - 52); g.stroke(); }
  g.beginPath(); g.moveTo(x - 48, y - 50); g.lineTo(x, y - 24); g.lineTo(x + 48, y - 50); g.stroke();
  const a = Math.sin(t * 8) * .5; g.save(); g.translate(x, y - 58); g.rotate(a); g.fillStyle = '#c9ced6'; g.fillRect(-12, -6, 24, 10); g.fillStyle = '#7a4a22'; g.fillRect(-2, 4, 4, 22); g.restore(); }

/* المدينة الثابتة تُرسم مرة واحدة: رمل، جرف، نهر، ثلاث شرفات بدرج، سور منحنٍ على النهر وسور أمامي وبوابة، طرق، نخيل */
let groundCv = null;
const PALMS = [[60, 1800, 1.1], [60, 560, .9], [920, 1640, 1.2], [900, 1960, 1.1], [940, 2330, 1.2], [90, 2260, 1.1], [250, 2420, 1], [780, 2440, 1.1], [60, 2000, 1], [270, 860, .8], [100, 1260, .8], [760, 1500, .8], [860, 330, 1]];   /* مواضع النخيل: ترسمها الأرضية وتحوم حولها الفراشات */
/* ───── حياة الأرض: تنويع، ظلال، حدود مكسّرة، وتفاصيل صغيرة — كلها بالكود وبلا صور ───── */
const soft = (k, x, y, rx, ry, rgb, a) => { k.save(); k.translate(x, y); k.scale(1, ry / rx); const gr = k.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.6, `rgba(${rgb},${a * .6})`); gr.addColorStop(1, `rgba(${rgb},0)`); k.fillStyle = gr; k.fillRect(-rx, -rx, rx * 2, rx * 2); k.restore(); };
const blob = (k, x, y, r, rnd, fill) => { k.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = r * (.55 + rnd() * .75); const px = x + Math.cos(a) * q * 1.5, py = y + Math.sin(a) * q * .7; i ? k.lineTo(px, py) : k.moveTo(px, py); } k.closePath(); k.fillStyle = fill; k.fill(); };
const pebble = (k, x, y, r, rnd) => { k.fillStyle = 'rgba(40,28,16,.28)'; k.beginPath(); k.ellipse(x + 1.5, y + 2, r * 1.3, r * .7, 0, 0, 7); k.fill(); k.fillStyle = rnd() < .5 ? '#8d7a58' : '#d8c79c'; k.beginPath(); k.ellipse(x, y, r * 1.25, r * .8, rnd() - .5, 0, 7); k.fill(); };
const tuft = (k, x, y, rnd) => { k.lineWidth = 2.2; for (let i = -3; i <= 3; i++) { k.strokeStyle = rnd() < .5 ? '#6d7f3a' : '#8a9448'; k.beginPath(); k.moveTo(x + i * 2.2, y); k.quadraticCurveTo(x + i * 3.5, y - 7, x + i * 5 + (rnd() - .5) * 4, y - 10 - rnd() * 8); k.stroke(); } };
const shadowAtG = (k, x, y, rx) => soft(k, x, y, rx, rx * .42, '35,22,10', .42);
const PROPS = {
  bush(k, x, y, rnd) { shadowAtG(k, x + 4, y + 2, 22); for (let i = 0; i < 7; i++) { k.fillStyle = ['#56702f', '#6b8a3c', '#7f9b48'][i % 3]; k.beginPath(); k.arc(x + (rnd() - .5) * 24, y - 7 - rnd() * 12 - (i % 3) * 2, 6 + rnd() * 5, 0, 7); k.fill(); } },
  tree(k, x, y, rnd) { shadowAtG(k, x + 10, y + 3, 34); k.fillStyle = '#6a4a2c'; k.fillRect(x - 3, y - 24, 6, 24); for (let i = 0; i < 11; i++) { k.fillStyle = ['#4d672c', '#647f37', '#809a47'][Math.min(2, i / 4 | 0)]; k.beginPath(); k.arc(x + (rnd() - .5) * 30 - i * .4, y - 30 - rnd() * 20 - i, 10 + rnd() * 5, 0, 7); k.fill(); } },
  jars(k, x, y, rnd) { shadowAtG(k, x + 3, y + 2, 20); for (const [dx, h] of [[-9, 17], [5, 22], [15, 14]]) { k.fillStyle = '#9a5a36'; k.beginPath(); k.ellipse(x + dx, y - h / 2, h * .34, h / 2, 0, 0, 7); k.fill(); k.fillStyle = '#c8824f'; k.beginPath(); k.ellipse(x + dx - 2, y - h / 2 - 2, h * .15, h * .26, 0, 0, 7); k.fill(); k.fillStyle = '#6e3c22'; k.fillRect(x + dx - 3.5, y - h - 2, 7, 4); } },
  sacks(k, x, y) { shadowAtG(k, x + 4, y + 2, 22); for (const [dx, dy] of [[-9, 0], [9, 1], [0, -9]]) { k.fillStyle = '#b89a66'; k.beginPath(); k.ellipse(x + dx, y - 8 + dy, 10, 8.5, 0, 0, 7); k.fill(); k.fillStyle = '#d8bd86'; k.beginPath(); k.ellipse(x + dx - 3, y - 11 + dy, 5, 3.5, 0, 0, 7); k.fill(); k.strokeStyle = '#6f5432'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(x + dx - 3, y - 16 + dy); k.lineTo(x + dx + 3, y - 14 + dy); k.stroke(); } },
  logs(k, x, y) { shadowAtG(k, x, y + 3, 28); for (const [dx, dy] of [[-4, 0], [6, -6], [0, -12]]) { k.strokeStyle = '#7a5432'; k.lineWidth = 8; k.lineCap = 'round'; k.beginPath(); k.moveTo(x - 20 + dx, y - 4 + dy); k.lineTo(x + 18 + dx, y - 8 + dy); k.stroke(); k.fillStyle = '#d8ae72'; k.beginPath(); k.arc(x + 18 + dx, y - 8 + dy, 3.5, 0, 7); k.fill(); } },
  cart(k, x, y) { shadowAtG(k, x, y + 4, 36); k.fillStyle = '#7a5230'; k.fillRect(x - 22, y - 24, 40, 13); k.fillStyle = '#a5744a'; k.fillRect(x - 22, y - 27, 40, 5); k.fillStyle = '#c9a862'; k.beginPath(); k.ellipse(x - 3, y - 27, 17, 9, 0, Math.PI, 0); k.fill(); k.strokeStyle = '#6a4628'; k.lineWidth = 3; k.beginPath(); k.moveTo(x + 18, y - 17); k.lineTo(x + 38, y - 10); k.stroke(); for (const dx of [-12, 10]) { k.strokeStyle = '#3d2a1a'; k.lineWidth = 3; k.beginPath(); k.arc(x + dx, y - 8, 9, 0, 7); k.stroke(); k.lineWidth = 1.2; for (let a = 0; a < 3.1; a += 1.05) { k.beginPath(); k.moveTo(x + dx - Math.cos(a) * 9, y - 8 - Math.sin(a) * 9); k.lineTo(x + dx + Math.cos(a) * 9, y - 8 + Math.sin(a) * 9); k.stroke(); } } },
  stall(k, x, y, rnd) { shadowAtG(k, x + 5, y + 4, 42); const c = rnd() < .5 ? '#a8452f' : '#2e7a74'; k.fillStyle = '#6a4628'; k.fillRect(x - 25, y - 36, 4, 36); k.fillRect(x + 21, y - 36, 4, 36); k.fillStyle = '#9a6a44'; k.fillRect(x - 24, y - 16, 48, 9); for (let i = 0; i < 9; i++) { k.fillStyle = ['#d9a43a', '#b8452f', '#7f9b48'][i % 3]; k.beginPath(); k.arc(x - 18 + i * 4.6, y - 18, 3.2, 0, 7); k.fill(); } for (let i = 0; i < 6; i++) { k.fillStyle = i % 2 ? '#e8dcbc' : c; k.beginPath(); k.moveTo(x - 30 + i * 10, y - 34); k.lineTo(x - 26 + i * 9, y - 50); k.lineTo(x - 17 + i * 9, y - 50); k.lineTo(x - 20 + i * 10, y - 34); k.closePath(); k.fill(); } },
  well(k, x, y) { shadowAtG(k, x + 5, y + 3, 30); k.fillStyle = '#76686A'; k.beginPath(); k.ellipse(x, y - 5, 19, 10, 0, 0, 7); k.fill(); k.fillRect(x - 19, y - 14, 38, 9); k.fillStyle = '#CDBB92'; k.beginPath(); k.ellipse(x, y - 14, 19, 10, 0, 0, 7); k.fill(); k.fillStyle = '#2b4c5c'; k.beginPath(); k.ellipse(x, y - 14, 12, 6, 0, 0, 7); k.fill(); k.strokeStyle = '#6a4628'; k.lineWidth = 3; k.beginPath(); k.moveTo(x - 17, y - 14); k.lineTo(x - 17, y - 40); k.lineTo(x + 17, y - 40); k.lineTo(x + 17, y - 14); k.stroke(); },
  sheep(k, x, y, rnd) { for (const [dx, dy] of [[-14, 0], [12, 5], [3, -11]]) { shadowAtG(k, x + dx + 2, y + dy + 1, 13); k.fillStyle = '#4a3524'; k.fillRect(x + dx - 6, y + dy - 7, 2.5, 7); k.fillRect(x + dx + 4, y + dy - 7, 2.5, 7); k.fillStyle = '#e9e1cc'; k.beginPath(); k.ellipse(x + dx, y + dy - 11, 11, 7.5, 0, 0, 7); k.fill(); k.fillStyle = '#4a3524'; k.beginPath(); k.ellipse(x + dx + 11, y + dy - 12, 4.2, 3.6, 0, 0, 7); k.fill(); } },
  house(k, x, y, rnd) { const w = 46 + rnd() * 22, h = 26 + rnd() * 12, wall = ['#d9bd86', '#cfae74', '#e2cb9a'][rnd() * 3 | 0], trim = rnd() < .5 ? '#a8452f' : '#2e7a74', s = 15;
    shadowAtG(k, x + 14, y + 2, w * .85);
    const face = (pts, c) => { k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); k.fillStyle = c; k.fill(); k.strokeStyle = 'rgba(52,34,16,.7)'; k.lineWidth = 1.4; k.stroke(); };
    face([[x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y], [x - w / 2, y]], wall);
    face([[x + w / 2, y - h], [x + w / 2 + s, y - h - s * .7], [x + w / 2 + s, y - s * .7], [x + w / 2, y]], '#a98a58');
    face([[x - w / 2, y - h], [x - w / 2 + s, y - h - s * .7], [x + w / 2 + s, y - h - s * .7], [x + w / 2, y - h]], '#b89a68');
    face([[x - w / 2 + 6, y - h - 3], [x - w / 2 + s + 3, y - h - s * .7 + 2], [x + w / 2 + s - 7, y - h - s * .7 + 2], [x + w / 2 - 5, y - h - 3]], '#c9ad7b');
    face([[x - 6, y], [x - 6, y - 14], [x, y - 19], [x + 6, y - 14], [x + 6, y]], '#5a3a20');
    k.fillStyle = '#40301f'; for (const dx of [-w / 2 + 8, w / 2 - 15]) k.fillRect(x + dx, y - h + 9, 7, 9);
    face([[x - 11, y - 20], [x + 11, y - 20], [x + 14, y - 14], [x - 14, y - 14]], trim);
    for (let i = 0; i < 3; i++) { k.fillStyle = '#7a5432'; k.fillRect(x - w / 2 + 9 + i * w * .3, y - h + 2, 3, 3); } },
  garden(k, x, y, rnd) { const P = [[x - 38, y - 6], [x, y + 13], [x + 38, y - 6], [x, y - 25]]; shadowAtG(k, x + 4, y + 2, 40);
    k.beginPath(); P.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); k.fillStyle = '#5c6f31'; k.fill(); k.strokeStyle = '#e6d6ac'; k.lineWidth = 5; k.stroke(); k.strokeStyle = 'rgba(70,50,28,.6)'; k.lineWidth = 1.2; k.stroke();
    for (let i = 0; i < 22; i++) { k.fillStyle = ['#7f9b48', '#8fae52', '#c8553d', '#e8c25a'][rnd() * 4 | 0]; k.beginPath(); k.arc(x + (rnd() - .5) * 48, y - 6 + (rnd() - .5) * 18, 2.5 + rnd() * 3.5, 0, 7); k.fill(); }
    PROPS.tree(k, x, y - 8, rnd); },
  pool(k, x, y) { shadowAtG(k, x + 4, y + 2, 40); const e = (rx, ry, dy, c) => { k.fillStyle = c; k.beginPath(); k.ellipse(x, y - dy, rx, ry, 0, 0, 7); k.fill(); };
    e(36, 19, 2, '#8d7a58'); e(36, 19, 8, '#e3d4ab'); e(28, 14, 8, '#2f7f8a'); e(20, 9, 9, '#56a7ac'); e(8, 4, 12, '#e3d4ab'); k.strokeStyle = 'rgba(235,250,250,.85)'; k.lineWidth = 2; for (const dx of [-1, 1]) { k.beginPath(); k.moveTo(x, y - 24); k.quadraticCurveTo(x + dx * 10, y - 30, x + dx * 15, y - 10); k.stroke(); } k.fillStyle = '#cdbb92'; k.fillRect(x - 2.5, y - 24, 5, 13); },
  camel(k, x, y) { shadowAtG(k, x + 3, y + 2, 34); k.strokeStyle = '#8a6438'; k.lineWidth = 4; for (const dx of [-14, -7, 8, 15]) { k.beginPath(); k.moveTo(x + dx, y - 20); k.lineTo(x + dx, y); k.stroke(); } k.fillStyle = '#b88a52'; k.beginPath(); k.ellipse(x, y - 26, 21, 11, 0, 0, 7); k.fill(); k.beginPath(); k.ellipse(x - 3, y - 36, 9, 9, 0, 0, 7); k.fill(); k.strokeStyle = '#b88a52'; k.lineWidth = 7; k.lineCap = 'round'; k.beginPath(); k.moveTo(x + 17, y - 28); k.quadraticCurveTo(x + 29, y - 30, x + 27, y - 48); k.stroke(); k.beginPath(); k.ellipse(x + 31, y - 50, 7, 4.5, .2, 0, 7); k.fill(); k.fillStyle = '#8a2e28'; k.fillRect(x - 10, y - 33, 15, 11); },
};
/* شخص صغير: ظل، رداء، رأس، عمامة */
function figure(k, x, y, coat, step) { k.fillStyle = 'rgba(30,20,10,.32)'; k.beginPath(); k.ellipse(x + 2, y + 1, 9, 3.5, 0, 0, 7); k.fill(); k.strokeStyle = '#3a2718'; k.lineWidth = 3; k.beginPath(); k.moveTo(x - 2, y - 9); k.lineTo(x - 3 - step * 3, y); k.moveTo(x + 2, y - 9); k.lineTo(x + 3 + step * 3, y); k.stroke();
  k.fillStyle = coat; k.beginPath(); k.moveTo(x - 8, y - 7); k.lineTo(x - 4.5, y - 24); k.lineTo(x + 4.5, y - 24); k.lineTo(x + 8, y - 7); k.closePath(); k.fill(); k.strokeStyle = 'rgba(35,22,12,.7)'; k.lineWidth = 1.2; k.stroke();
  k.fillStyle = '#c58c62'; k.beginPath(); k.arc(x, y - 28, 4.6, 0, 7); k.fill(); k.fillStyle = '#efe6d0'; k.beginPath(); k.arc(x, y - 30.5, 4.8, Math.PI, 0); k.fill(); }
const COATS = ['#8a2e28', '#2e6e6a', '#c29a4a', '#5b4a7a', '#4f6a35', '#a5603a'];
/* مارّة يمشون ذهاباً وإياباً على الطرق: [x1,y1,x2,y2,سرعة] */
const WALKS = [[432, 720, 432, 1190, 22], [458, 1190, 458, 730, 19], [437, 1300, 437, 1660, 24], [456, 1760, 456, 1330, 21], [445, 420, 445, 640, 17], [447, 1800, 468, 1925, 15], [480, 1975, 850, 2160, 20], [780, 2330, 490, 2360, 18], [180, 2190, 450, 1975, 23], [80, 690, 330, 678, 14], [560, 1242, 730, 1232, 16]];
function walkers(t) { return WALKS.map(([a, b, c, d, v], i) => { const len = Math.hypot(c - a, d - b), u = ((REDUCED ? 0 : t) * v + i * 131) % (len * 2), f = (u < len ? u : len * 2 - u) / len;
  return { x: a + (c - a) * f, y: b + (d - b) * f, coat: COATS[i % COATS.length], step: REDUCED ? 0 : Math.sin(t * 7 + i) }; }).sort((p, q) => p.y - q.y); }
/* توزيع ثابت للتفاصيل على الأرض بعيداً عن القطع والطرق */
function scatterProps(k, rnd) {
  const free = (x, y, pad = 14) => D.PLOTS.every(p => { const [px, py] = pos(p), [w, d] = SZ(p); return Math.abs(x - px) / (w / 2 + pad) + Math.abs(y - py) / (d / 2 + pad) > 1.12; }) && Math.abs(x - 445) > 40 + pad;
  const placed = [], put = (list, x0, y0, x1, y1, n, gap, pad) => { for (let i = 0, tries = 0; i < n && tries < 1500; tries++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (!free(x, y, pad) || placed.some(q => Math.hypot(q[0] - x, q[1] - y) < Math.max(gap, q[3]))) continue; placed.push([x, y, list[i % list.length], gap]); i++; } };
  const big = ['house', 'house', 'garden', 'house', 'pool', 'house', 'garden'];
  /* الكبار أولاً (بيوت وحدائق وبرك) ثم التفاصيل الصغيرة في ما بقي */
  put(big, 90, 280, 730, 630, 12, 82, 36); put(big.slice(2).concat(big), 80, 780, 740, 1200, 16, 82, 36); put(big.slice(4).concat(big), 80, 1340, 670, 1680, 11, 82, 36);
  const town = ['jars', 'sacks', 'bush', 'cart', 'stall', 'logs', 'tree', 'well', 'jars', 'bush', 'stall', 'tree'];
  put(town, 70, 280, 750, 650, 26, 44); put(town.slice().reverse(), 60, 760, 750, 1215, 40, 44); put(town.slice(3).concat(town), 60, 1310, 690, 1690, 30, 44);
  put(['sheep', 'camel', 'tree', 'bush', 'cart', 'sheep', 'tree', 'bush'], 40, 1900, 960, 2470, 44, 70);
  put(['bush', 'tree'], 955, 260, 985, 880, 8, 46); put(['bush', 'tree'], 955, 1090, 985, 1600, 8, 46);
  for (const [x, y, type] of placed.sort((a, b) => a[1] - b[1])) PROPS[type](k, x, y, rnd);
  for (let i = 0, n = 0; i < 900 && n < 60; i++) { const x = 60 + rnd() * 690, y = 290 + rnd() * 1400; if (!free(x, y) || (y > 640 && y < 750) || (y > 1220 && y < 1300) || placed.some(q => Math.hypot(q[0] - x, q[1] - y) < 30)) continue; n++; figure(k, x, y, COATS[n % COATS.length], 0); }
}

function buildGround() {
  const K = 1.5, c = document.createElement('canvas'); c.width = WW * K; c.height = WH * K; const k = c.getContext('2d'); k.scale(K, K);
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const kp = (pts, fill, stroke, lw) => { k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); if (fill) { k.fillStyle = fill; k.fill(); } if (stroke) { k.strokeStyle = stroke; k.lineWidth = lw || 2; k.stroke(); } };
  /* خامة مرسومة مبلَّطة، مضغوطة رأسياً لتبدو مستلقية على الأرض؛ null إن لم تصل الصورة فيبقى رسم الكود */
  const tex = (name, sx, sy) => { const im = ART.ground(name); if (!im) return null; const p = k.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix([sx, 0, 0, sy, 0, 0])); return p; };
  const sand = tex('sand', .62, .44), paving = tex('paving', .5, .36), water = tex('water', .5, .34);
  /* الرمل: الخامة، وإلا #B5A375 بحبيبات خفيفة */
  k.fillStyle = sand || '#B5A375'; k.fillRect(0, 0, WW, WH);
  for (let i = 0; i < 5200; i++) { const x = rnd() * WW, y = rnd() * WH, r = 1.2 + rnd() * 3.2; const c = rnd() < .5 ? 'rgba(207,190,142,.30)' : 'rgba(132,114,78,.20)'; if (sand) continue; k.fillStyle = c; k.beginPath(); k.ellipse(x, y, r * 1.8, r, 0, 0, 7); k.fill(); }
  /* تفاوت لوني واسع يكسر تكرار الخامة */
  for (let i = 0; i < 150; i++) soft(k, rnd() * WW, rnd() * WH, 70 + rnd() * 160, 40 + rnd() * 90, rnd() < .5 ? '255,236,180' : '105,78,40', .13 + rnd() * .12);
  /* الجرف والشلال في الأعلى */
  kp([[0, 0], [1000, 0], [1000, 150], [900, 190], [600, 175], [330, 130], [140, 190], [0, 280]], '#8a7455');
  for (let i = 0; i < 26; i++) { const x = rnd() * 1000, y = 20 + rnd() * 140; k.strokeStyle = rnd() < .5 ? 'rgba(60,44,28,.35)' : 'rgba(214,190,140,.25)'; k.lineWidth = 3 + rnd() * 5; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 40 + rnd() * 60, y + (rnd() - .5) * 8); k.stroke(); }
  k.fillStyle = '#cfe4ea'; k.fillRect(880, 0, 46, 190); k.fillStyle = '#9fc6d4'; k.fillRect(892, 0, 12, 190);
  /* النهر: ضفاف غير منتظمة (لا خط مستقيم ولا حافة حجرية) */
  const bez = (P, u) => { const v = 1 - u; return [0, 1].map(i => v * v * v * P[0][i] + 3 * v * v * u * P[1][i] + 3 * v * u * u * P[2][i] + u * u * u * P[3][i]); };
  const RIV = [[[1010, 170], [900, 500], [930, 900], [830, 1250]], [[830, 1250], [760, 1500], [700, 1650], [560, 1780]], [[560, 1780], [420, 1880], [200, 1830], [-20, 1860]]];
  const mid = []; for (const [n, P] of RIV.entries()) for (let i = n ? 1 : 0; i <= 40; i++) mid.push(bez(P, i / 40));
  const nrm = mid.map((p, i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
  const wob = seed => mid.map((_, i) => Math.sin(i * .37 + seed) * 8 + Math.sin(i * .83 + seed * 2.7) * 6 + Math.sin(i * 2.1 + seed * 5) * 3);
  const WA = wob(1), WB = wob(4), bank = (side, half, i) => { const w = half + (side > 0 ? WA : WB)[i]; return [mid[i][0] + nrm[i][0] * w * side, mid[i][1] + nrm[i][1] * w * side]; };
  const ribbon = (half, fill) => { k.beginPath(); for (let i = 0; i < mid.length; i++) { const q = bank(1, half, i); i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1]); } for (let i = mid.length - 1; i >= 0; i--) { const q = bank(-1, half, i); k.lineTo(q[0], q[1]); } k.closePath(); k.fillStyle = fill; k.fill(); };
  ribbon(82, 'rgba(120,104,66,.45)'); ribbon(70, '#94804f'); ribbon(61, '#6f6a48'); ribbon(55, water || '#4f8199'); ribbon(30, 'rgba(14,52,78,.22)');
  for (const side of [1, -1]) { k.beginPath(); for (let i = 0; i < mid.length; i++) { const q = bank(side, 49, i); i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1]); } k.strokeStyle = 'rgba(196,233,226,.5)'; k.lineWidth = 3.5; k.setLineDash([17, 9, 6, 13]); k.stroke(); k.setLineDash([]); }
  const reeds = (x, y) => { soft(k, x, y + 2, 24, 9, '30,40,12', .4); for (let i = 0; i < 13; i++) { const dx = (rnd() - .5) * 30, h = 14 + rnd() * 22; k.strokeStyle = ['#55702c', '#768e3c', '#98a650'][i % 3]; k.lineWidth = 2.4; k.beginPath(); k.moveTo(x + dx, y + rnd() * 4); k.quadraticCurveTo(x + dx, y - h * .6, x + dx + (rnd() - .5) * 14, y - h); k.stroke();
      if (rnd() < .25) { k.fillStyle = '#7a5030'; k.beginPath(); k.ellipse(x + dx + (rnd() - .5) * 4, y - h * .85, 2.4, 5.5, 0, 0, 7); k.fill(); } } };
  for (let i = 1; i < mid.length; i++) for (const side of [1, -1]) { for (let j = 0; j < 2; j++) { const q = bank(side, 56 + rnd() * 20, i); pebble(k, q[0] + (rnd() - .5) * 14, q[1] + (rnd() - .5) * 14, 2 + rnd() * 5, rnd); }
    if (rnd() < .24) { const q = bank(side, 55 + rnd() * 8, i); reeds(q[0], q[1]); } else if (rnd() < .06) { const q = bank(side, 40, i); pebble(k, q[0], q[1], 9 + rnd() * 5, rnd); } }
  /* الشرفات: وجه علوي مرصوف + جدار استنادي بدرزات + حافة */
  const slab = (pts, h, top, face) => { const n = pts.length;
    k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1] + h) : k.moveTo(p[0], p[1] + h)); for (let i = n - 1; i >= 0; i--) k.lineTo(pts[i][0], pts[i][1]); k.closePath(); k.fillStyle = face; k.fill();
    kp(pts, paving || top); k.save(); k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); k.clip();
    if (paving) { const im = ART.ground('paving'), q = k.createPattern(im, 'repeat'); q.setTransform(new DOMMatrix([.83, 0, 0, .57, pts[0][0] + 317, pts[0][1] + 131])); k.globalAlpha = .38; k.fillStyle = q; k.fillRect(0, pts[0][1] - 40, WW, pts[2][1] - pts[0][1] + 120); k.globalAlpha = 1; }
    for (let i = 0; i < 70; i++) soft(k, rnd() * WW, pts[0][1] + rnd() * (pts[2][1] - pts[0][1]), 45 + rnd() * 130, 28 + rnd() * 70, rnd() < .45 ? '255,238,196' : '96,66,32', .12 + rnd() * .2);
    /* عتمة عند الأطراف، وظل جدار الشرفة الأعلى */
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) for (let u = 0; u <= 1; u += .06) soft(k, pts[a][0] + (pts[b][0] - pts[a][0]) * u, pts[a][1] + (pts[b][1] - pts[a][1]) * u, 62, 40, '60,40,18', .16);
    { const gr = k.createLinearGradient(0, pts[0][1], 0, pts[0][1] + 95); gr.addColorStop(0, 'rgba(45,28,10,.38)'); gr.addColorStop(1, 'rgba(45,28,10,0)'); k.fillStyle = gr; k.fillRect(0, pts[0][1] - 20, WW, 115); }
    if (!paving) { k.strokeStyle = 'rgba(110,92,60,.16)'; k.lineWidth = 1.5; for (let y = pts[0][1]; y < pts[2][1] + 60; y += 34) { k.beginPath(); k.moveTo(0, y); k.lineTo(1000, y + 14); k.stroke(); } for (let x = 0; x < 1000; x += 68) { k.beginPath(); k.moveTo(x, pts[0][1] - 20); k.lineTo(x - 40, pts[2][1] + 60); k.stroke(); } } k.restore();
    k.strokeStyle = 'rgba(60,45,28,.35)'; k.lineWidth = 2; for (let x = pts[0][0] + 20; x < pts[1][0]; x += 52) { const f = (x - pts[0][0]) / (pts[1][0] - pts[0][0]); const y = pts[3][1] + (pts[2][1] - pts[3][1]) * f; k.beginPath(); k.moveTo(x, pts[3][1] + (pts[2][1] - pts[3][1]) * f + 4); k.lineTo(x, pts[3][1] + (pts[2][1] - pts[3][1]) * f + h - 3); k.stroke(); }
    k.beginPath(); k.moveTo(pts[3][0], pts[3][1]); k.lineTo(pts[2][0], pts[2][1]); k.strokeStyle = 'rgba(240,228,198,.55)'; k.lineWidth = 3; k.setLineDash([46, 7, 21, 5]); k.stroke(); k.setLineDash([]); };
  const T1 = [[40, 230], [760, 200], [800, 640], [40, 690]], T2 = [[30, 720], [800, 690], [790, 1230], [30, 1250]], T3 = [[20, 1280], [760, 1260], [690, 1700], [20, 1720]];
  slab(T1, 40, '#D6C9A6', '#8c7c5a'); slab(T2, 40, '#D2C59F', '#8c7c5a'); slab(T3, 40, '#CEC09A', '#8c7c5a');
  /* حدود مكسّرة: رمل يزحف على الرصف، حصى، وأعشاب — لا خط مستقيم بين الخامتين */
  for (const P of [T1, T2, T3]) for (const [a, b, h] of [[0, 1, 0], [1, 2, 0], [3, 0, 0], [3, 2, 40]]) { const [x0, y0] = P[a], [x1, y1] = P[b], len = Math.hypot(x1 - x0, y1 - y0);
    for (let u = 0; u < len; u += 17) { const x = x0 + (x1 - x0) * u / len + (rnd() - .5) * 14, y = y0 + (y1 - y0) * u / len + h + (rnd() - .5) * 10;
      if (h && Math.abs(x - 445) < 70) continue;
      if (rnd() < (h ? .35 : .85)) blob(k, x, y, 8 + rnd() * (h ? 9 : 17), rnd, sand || '#B5A375');
      for (let j = 0; j < 2; j++) if (rnd() < .55) pebble(k, x + (rnd() - .5) * 40, y + (rnd() - .5) * 30, 2.5 + rnd() * 4.5, rnd);
      if (rnd() < (h ? .3 : .2)) tuft(k, x + (rnd() - .5) * 20, y + 4, rnd); } }
  /* طرق: محور رئيسي وأفرع إلى كل قطعة */
  k.lineCap = 'round'; k.lineJoin = 'round';
  const road = (pts, w) => { k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.strokeStyle = 'rgba(95,70,38,.28)'; k.lineWidth = w + 14; k.stroke(); k.strokeStyle = 'rgba(178,148,98,.78)'; k.lineWidth = w; k.stroke(); k.strokeStyle = 'rgba(226,204,154,.4)'; k.lineWidth = w * .45; k.stroke();
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], len = Math.hypot(x1 - x0, y1 - y0) || 1; for (let u = 0; u < len; u += 13) { const side = (rnd() < .5 ? -1 : 1) * (w / 2 + rnd() * 6); pebble(k, x0 + (x1 - x0) * u / len - (y1 - y0) / len * side, y0 + (y1 - y0) * u / len + (x1 - x0) / len * side, 1.5 + rnd() * 3, rnd); } } };
  road([[445, 700], [445, 1800]], 40);
  for (const id of Object.keys(LOTS)) { if (/^(wall|gate|watch|arrow|farm|lumber|quarry|tent|hospital)/.test(id)) continue; const [x, y] = LOTS[id]; if (Math.abs(x - 445) > 40) road([[445, y + 6], [x, y + 6]], 20); }
  road([[445, 1800], [470, 1930]], 40);
  /* الأطراف: طريق قطري بين صفّي القطع */
  { const P = [[470, 1960], [870, 2160], [790, 2350], [470, 2370], [150, 2190]]; kp(P.map(p => [p[0], p[1]]), 'rgba(222,208,170,.55)', 'rgba(120,100,64,.35)', 3); }
  /* الدرج بين الشرفات */
  const stairs = (x, y, w, n, h) => { for (let i = 0; i < n; i++) { const yy = y + i * h / n; k.fillStyle = i % 2 ? '#F0E4C6' : '#CDBB92'; k.fillRect(x, yy, w, h / n + 1); k.fillStyle = 'rgba(70,52,30,.35)'; k.fillRect(x, yy + h / n - 2, w, 2); }
    k.fillStyle = '#76686A'; k.fillRect(x - 10, y - 6, 10, h + 14); k.fillRect(x + w, y - 6, 10, h + 14); k.fillStyle = '#A8976C'; k.fillRect(x - 10, y - 12, 10, 8); k.fillRect(x + w, y - 12, 10, 8); };
  stairs(395, 676, 100, 9, 82); stairs(395, 1236, 100, 9, 88);
  /* السور: منحنٍ على ضفة النهر وأمامي بفتحة للبوابة */
  const wallP = pts => { k.beginPath(); k.moveTo(pts[0][0], pts[0][1]); if (pts[1].length > 3) k.bezierCurveTo(...pts[1].slice(0, 6)); for (let i = 2; i < pts.length; i++) k.lineTo(pts[i][0], pts[i][1]); };
  const curve = () => { k.beginPath(); k.moveTo(815, 190); k.bezierCurveTo(850, 500, 830, 900, 790, 1240); k.bezierCurveTo(760, 1420, 740, 1560, 690, 1700); k.lineTo(590, 1760); };
  const front = () => { k.beginPath(); k.moveTo(352, 1770); k.lineTo(20, 1770); };
  for (const pth of [curve, front]) { pth(); k.save(); k.translate(0, 14); k.strokeStyle = '#4A4040'; k.lineWidth = 36; k.stroke(); k.restore(); pth(); k.strokeStyle = '#76686A'; k.lineWidth = 36; k.stroke(); pth(); k.strokeStyle = '#CDBB92'; k.lineWidth = 26; k.stroke(); pth(); k.strokeStyle = '#F0E4C6'; k.lineWidth = 9; k.setLineDash([14, 12]); k.stroke(); k.setLineDash([]); }
  const tower = (x, y) => { k.fillStyle = 'rgba(0,0,0,.25)'; k.beginPath(); k.ellipse(x + 6, y + 30, 34, 13, 0, 0, 7); k.fill(); k.fillStyle = '#4A4040'; k.fillRect(x - 25, y - 4, 50, 38); k.fillStyle = '#76686A'; k.beginPath(); k.arc(x, y, 30, 0, 7); k.fill(); k.fillStyle = '#CDBB92'; k.beginPath(); k.arc(x, y, 24, 0, 7); k.fill();
    k.fillStyle = '#B65A3C'; k.beginPath(); k.arc(x, y, 15, 0, 7); k.fill(); k.fillStyle = '#d98a66'; k.beginPath(); k.arc(x - 4, y - 4, 7, 0, 7); k.fill(); };
  for (const [x, y] of [[815, 190], [832, 640], [800, 1100], [748, 1500], [690, 1700], [40, 1770], [352, 1770], [590, 1762]]) tower(x, y);
  /* جسر البوابة: ألواح خشب على دعامات */
  soft(k, 492, 1880, 62, 80, '8,26,40', .4);
  k.fillStyle = '#5a3c22'; k.fillRect(437, 1808, 82, 128); for (let y = 1808; y < 1936; y += 11) { k.fillStyle = rnd() < .5 ? '#a87a4a' : '#96693d'; k.fillRect(443, y, 70, 9); }
  for (const x of [436, 512]) { k.fillStyle = '#6a4628'; k.fillRect(x, 1808, 8, 128); for (let y = 1822; y <= 1938; y += 29) { k.fillStyle = '#4a3018'; k.fillRect(x - 2, y - 18, 12, 22); k.fillStyle = '#c99a62'; k.fillRect(x - 2, y - 18, 12, 5); } }
  /* الجسر الحجري: ثلاث قناطر على النهر من برج السور إلى الضفة الثانية */
  { const x0 = 794, x1 = 992, y = 962, top = x => y - Math.sin((x - x0) / (x1 - x0) * Math.PI) * 26;
    const line = (dy, rev) => { for (let i = 0; i <= 24; i++) { const x = rev ? x1 - (x1 - x0) * i / 24 : x0 + (x1 - x0) * i / 24; k.lineTo(x, top(x) + dy); } };
    soft(k, (x0 + x1) / 2, y + 66, 110, 26, '8,26,40', .5);
    k.beginPath(); line(22); k.lineTo(x1, y + 58); for (const cx of [952, 893, 834]) { k.lineTo(cx + 22, y + 58); k.bezierCurveTo(cx + 22, top(cx) + 30, cx - 22, top(cx) + 30, cx - 22, y + 58); } k.lineTo(x0, y + 58); k.closePath(); k.fillStyle = '#9a8660'; k.fill(); k.strokeStyle = '#4f3f28'; k.lineWidth = 2.5; k.stroke();
    for (const cx of [834, 893, 952]) { k.beginPath(); k.moveTo(cx - 28, y + 59); k.bezierCurveTo(cx - 28, top(cx) + 22, cx + 28, top(cx) + 22, cx + 28, y + 59); k.strokeStyle = '#e8d8ae'; k.lineWidth = 6; k.setLineDash([9, 2]); k.stroke(); k.setLineDash([]); }
    k.beginPath(); line(-20); line(22, true); k.closePath(); k.fillStyle = '#d9c796'; k.fill(); k.strokeStyle = '#4f3f28'; k.lineWidth = 2.5; k.stroke();
    k.strokeStyle = 'rgba(110,86,50,.45)'; k.lineWidth = 1.5; for (let x = x0 + 12; x < x1; x += 15) { k.beginPath(); k.moveTo(x, top(x) - 16); k.lineTo(x, top(x) + 18); k.stroke(); }
    for (const dy of [-20, 22]) { k.beginPath(); line(dy - 5); k.strokeStyle = '#f0e2b8'; k.lineWidth = 9; k.stroke(); k.beginPath(); line(dy); k.strokeStyle = '#7a6440'; k.lineWidth = 2; k.stroke();
      for (let x = x0; x <= x1; x += (x1 - x0) / 4) { k.fillStyle = '#b59f70'; k.fillRect(x - 6, top(x) + dy - 18, 12, 18); k.fillStyle = '#f6e9c2'; k.beginPath(); k.arc(x, top(x) + dy - 19, 7, 0, 7); k.fill(); } }
    for (const [x, ry] of [[808, y + 60], [985, y + 58]]) { reeds(x, ry + 6); pebble(k, x + 14, ry + 2, 9, rnd); } }
  /* نخيل وصناديق وخيام (ديكور فقط) */
  const palm = (x, y, s) => { k.fillStyle = 'rgba(0,0,0,.2)'; k.beginPath(); k.ellipse(x + 8 * s, y + 3, 18 * s, 7 * s, 0, 0, 7); k.fill(); k.strokeStyle = '#5F4128'; k.lineWidth = 5 * s; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + 8 * s, y - 28 * s, x + 4 * s, y - 56 * s); k.stroke();
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + .2; k.fillStyle = i % 2 ? '#5E7F3E' : '#6f9248'; k.beginPath(); k.ellipse(x + 4 * s + Math.cos(a) * 17 * s, y - 56 * s + Math.sin(a) * 8 * s, 19 * s, 5 * s, a, 0, 7); k.fill(); } };
  const crate = (x, y) => { k.fillStyle = '#5F4128'; k.fillRect(x - 12, y - 10, 24, 14); k.fillStyle = '#9A6A44'; k.fillRect(x - 12, y - 14, 24, 8); };
  const tent = (x, y, c) => { k.fillStyle = 'rgba(0,0,0,.2)'; k.beginPath(); k.ellipse(x + 6, y + 4, 30, 9, 0, 0, 7); k.fill(); kp([[x - 26, y + 2], [x, y - 30], [x + 26, y + 2]], c, '#5F4128', 1.5); };
  for (const [x, y, s] of PALMS) palm(x, y, s);
  for (const [x, y] of [[330, 880], [560, 1090], [90, 1560], [330, 1690], [700, 1720], [860, 2100], [180, 2130]]) crate(x, y);
  tent(920, 2160, '#B65A3C'); tent(120, 2390, '#CDBB92'); tent(860, 2400, '#B65A3C');
  scatterProps(k, rnd);
  /* تغميق الحدود لعمق المشهد */
  const edge = (x0, y0, x1, y1, rx, ry, rw, rh, a) => { const gr = k.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(30,18,6,${a})`); gr.addColorStop(1, 'rgba(30,18,6,0)'); k.fillStyle = gr; k.fillRect(rx, ry, rw, rh); };
  edge(0, 0, 170, 0, 0, 0, 170, WH, .42); edge(1000, 0, 830, 0, 830, 0, 170, WH, .42); edge(0, WH, 0, WH - 240, 0, WH - 240, WW, 240, .45); edge(0, 0, 0, 160, 0, 0, WW, 160, .3);
  groundCv = c; }

function lock(x, y, c) { g.fillStyle = c; g.fillRect(x - 9, y - 4, 18, 14); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 4, 6, Math.PI, 0); g.stroke(); }
function pill(x, y, text, bg, fg, w) { g.font = 'bold 14px Cairo,"DejaVu Sans",sans-serif'; g.textAlign = 'center'; const ww = w || Math.max(30, g.measureText(text).width + 14);
  g.fillStyle = bg; g.beginPath(); g.roundRect(x - ww / 2, y - 11, ww, 22, 8); g.fill(); g.fillStyle = fg; g.fillText(text, x, y + 5); }

let anim = 0;
const inDia = (x, y, w, d) => [[x - w / 2, y], [x, y + d / 2], [x + w / 2, y], [x, y - d / 2]];
/* قطعة مقفلة: أوتاد وحبل حول الأرض، تختفي عند فتحها. الشكل لا يتغير. */
function lotLocked(x, y, w, d) { const P = inDia(x, y, w * .92, d * .92); poly(P, 'rgba(70,52,30,.22)');
  g.strokeStyle = 'rgba(60,45,28,.4)'; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * w / 8 - w / 14, y + d / 10); g.lineTo(x + i * w / 8 + w / 14, y - d / 10); g.stroke(); }
  g.strokeStyle = '#8a6a44'; g.lineWidth = 3; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1] - 14) : g.moveTo(p[0], p[1] - 14)); g.closePath(); g.stroke();
  for (const p of P) { g.strokeStyle = '#4a3320'; g.lineWidth = 5; g.beginPath(); g.moveTo(p[0], p[1] + 2); g.lineTo(p[0], p[1] - 20); g.stroke(); g.fillStyle = '#c9a15a'; g.beginPath(); g.arc(p[0], p[1] - 21, 3.5, 0, 7); g.fill(); } }
/* قطعة مفتوحة فارغة: أساس حجري، لا علامة جمع */
function lotEmpty(x, y, w, d, t, ph) { const P = inDia(x, y, w * .92, d * .92); poly(P, 'rgba(255,248,225,.22)');
  g.strokeStyle = 'rgba(70,52,30,.55)'; g.lineWidth = 2.5; g.stroke();
  for (const [i, p] of P.entries()) { const q = P[(i + 1) % 4], r = P[(i + 3) % 4]; g.strokeStyle = '#F0E4C6'; g.lineWidth = 5; g.beginPath(); g.moveTo(p[0] + (r[0] - p[0]) * .22, p[1] + (r[1] - p[1]) * .22); g.lineTo(p[0], p[1]); g.lineTo(p[0] + (q[0] - p[0]) * .22, p[1] + (q[1] - p[1]) * .22); g.stroke(); }
  pill(x, y + 4 + Math.sin(t * 3 + ph) * 2, 'ابنِ', 'rgba(23,32,42,.88)', '#f0c878', 46); }
/* لوحة اسم عائمة تحت المبنى: الاسم ورقم المستوى */
function plate(x, y, name, lv) { const u = 1 / scale, h = 24 * u, lw = 28 * u; g.font = `bold ${13 * u}px Cairo,"DejaVu Sans",sans-serif`;
  const ww = g.measureText(name).width + 20 * u + (lv ? lw : 0), x0 = x - ww / 2;
  g.fillStyle = 'rgba(23,18,14,.9)'; g.beginPath(); g.roundRect(x0, y - h / 2, ww, h, 7 * u); g.fill(); g.strokeStyle = 'rgba(232,194,122,.9)'; g.lineWidth = 1.4 * u; g.stroke();
  if (lv) { g.fillStyle = '#d9a24a'; g.beginPath(); g.roundRect(x0, y - h / 2, lw, h, 7 * u); g.fill(); g.fillStyle = '#17202a'; g.textAlign = 'center'; g.fillText('' + lv, x0 + lw / 2, y + 4.6 * u); }
  g.fillStyle = '#fbf3e2'; g.textAlign = 'center'; g.fillText(name, x0 + (lv ? lw : 0) + (ww - (lv ? lw : 0)) / 2, y + 4.6 * u); }
/* شارة الترقية: دائرة ذهبية فوق المبنى، حجمها على الشاشة ثابت */
function upBadge(x, y, R) { g.fillStyle = 'rgba(23,18,14,.9)'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = '#E8C27A'; g.lineWidth = R * .16; g.stroke();
  poly([[x, y - R * .5], [x + R * .55, y + R * .38], [x - R * .55, y + R * .38]], '#F2CE7E'); }
/* نقطة الجمع: نقطة خضراء تنبض فوق مبنى إنتاجه جاهز */
function collectDot(x, y, R, t) { const r = R * (1 + .1 * Math.sin(t * 4)); g.fillStyle = '#6FBF73'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(12,15,18,.9)'; g.lineWidth = R * .28; g.stroke(); }
/* جزيئات خفيفة (٣٦ كحد أقصى): غبار على الأرض وفراشات حول النخيل؛ لا تُرسم مع «تقليل الحركة» */
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOTES = Array.from({ length: 24 }, (_, i) => ({ x: (i * 337) % 1000, y: 420 + ((i * 613) % 1900), ph: i * 1.7, sp: .5 + ((i * 29) % 100) / 200 }));
const FLIES = Array.from({ length: 12 }, (_, i) => { const [px, py] = PALMS[i % PALMS.length]; return { x: px + 14, y: py - 50, ph: i * 2.3 }; });
function drawParts(t) { if (REDUCED) return; const top = camY - 40, bot = camY + VH / scale + 40;
  for (const m of MOTES) { const x = ((m.x + t * 16 * m.sp) % WW + WW) % WW, y = m.y + Math.sin(t * 1.1 + m.ph) * 20; if (y < top || y > bot) continue; g.globalAlpha = .18; g.fillStyle = '#f4e6c0'; g.beginPath(); g.ellipse(x, y, 2.6, 1.7, 0, 0, 7); g.fill(); }
  for (const f of FLIES) { const x = f.x + Math.sin(t * .9 + f.ph) * 46, y = f.y + Math.cos(t * 1.3 + f.ph) * 28; if (y < top || y > bot) continue; g.save(); g.translate(x, y); g.rotate(Math.sin(t * 13 + f.ph) * .7); g.globalAlpha = .85; g.fillStyle = '#ffd97a';
    for (const dx of [-3, 3]) { g.beginPath(); g.ellipse(dx, 0, 3.2, 1.9, 0, 0, 7); g.fill(); } g.restore(); }
  g.globalAlpha = 1; }
function drawCity(now) {
  const t = now / 1000; g.globalAlpha = 1; g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, -camY * dpr * scale); g.clearRect(0, camY, WW, VH / scale + 2);
  if (!groundCv) buildGround(); g.drawImage(groundCv, 0, 0, WW, WH); const lk = E.eqItem('look'); if (lk) { g.fillStyle = lk.tint; g.fillRect(0, 0, WW, WH); }
  const S = E.S, cl = E.castleLv();
  const nextU = Math.min(...D.PLOTS.filter(p => p.unlock > cl).map(p => p.unlock), 1e9);
  const order = [...D.PLOTS].sort((a, b) => pos(a)[1] - pos(b)[1]);
  const ov = [], ovTop = [];
  const men = walkers(t); let mi = 0; const walkTo = y => { while (mi < men.length && men[mi].y < y) { const m = men[mi++]; figure(g, m.x, m.y, m.coat, m.step); } };   /* لوح الاسم والشارات تُرسم بعد كل المباني حتى لا يغطيها مبنى مجاور */
  for (const p of order) {
    const [x, y] = pos(p), [w, d] = SZ(p), sc = DSC(p), b = S.b[p.id], lv = b ? b.lv : 0, open = cl >= p.unlock, building = lv > 0 || p.id === 'gate';
    walkTo(y + d / 2 - 20);
    const art = ART.building(p.type); if (!art && ART.waiting(p.type)) continue;   /* الصورة في الطريق: لا نومض برسم الكود القديم */
    /* قاعدة أحمد: إن وُجد ملف الصورة فهي تُرسم دائماً، فارغة القطعة أو مبنية أو مقفلة؛ رسم الكود احتياطي فقط حين لا ملف */
    const putArt = () => { if (art) ART.drawSprite(art, x, y, d, p.type); else if (DRAW[p.type]) { g.save(); g.translate(x, y); g.scale(sc, sc); DRAW[p.type](0, 0, lv || 1, t); g.restore(); } };
    if (p.id === 'gate') { putArt(); if (b && b.up) drawSite(x, y - 6, t, 0, d); }
    else if (!open) { if (art) { g.save(); g.globalAlpha = .5; putArt(); g.restore(); } else lotLocked(x, y, w, d); }
    else if (lv === 0 && !(b && b.up)) { if (art) { putArt(); pill(x, y + 4 + Math.sin(t * 3 + p.c) * 2, 'ابنِ', 'rgba(23,32,42,.88)', '#f0c878', 46); } else lotEmpty(x, y, w, d, t, p.c); }
    else {
      if (lv > 0 || art) putArt();
      if (b && b.up) { if (lv === 0 && !art) drawSite(x, y, t, 0, d); else drawSite(x, y - 4, t, 0, d); }
    }
    if (ui.sel === p.id) { poly(inDia(x, y, w + 16, d + 8), null, '#ffd34d'); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.stroke(); }
    /* لا لافتات ثابتة على المباني: اللوح للمختار، وللذي أغلقتَ لوحه قبل لحظات (يخفت خلال ٤ ثوانٍ). القطعة المقفلة التالية تحمل لافتة فتحها */
    const showPlate = open && (lv > 0 || (b && b.up) || p.id === 'gate'), recent = ui.last && ui.last.id === p.id && now < ui.last.until;
    if (showPlate && (ui.sel === p.id || recent)) ovTop.push(() => { g.save(); if (ui.sel !== p.id) g.globalAlpha = Math.max(0, Math.min(1, (ui.last.until - now) / 800)); plate(x, y + d / 2 + 16 / scale, bName(p.id), lv); g.restore(); });
    else if (!open && (p.unlock === nextU || ui.sel === p.id)) pill(x, y + d / 2 + 18, 'قلعة ' + p.unlock, 'rgba(20,24,18,.75)', '#f3ead7');
    if (open && (lv > 0 || (b && b.up))) {
      const ty = y - BH(p) - 14;
      if (b && b.up) { const f = Math.min(1, (S.clock - b.up.start) / (b.up.end - b.up.start));
        g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(x - 46, ty - 10, 92, 20, 8); g.fill(); g.fillStyle = '#d9a24a'; g.beginPath(); g.roundRect(x - 44, ty - 8, 88 * f, 16, 6); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 12px Cairo,"DejaVu Sans",sans-serif'; g.textAlign = 'center'; g.fillText(fmtT((b.up.end - S.clock) / 1000), x, ty + 4); }
      else if (lv > 0) { const bi = E.buildInfo(p.id), col = D.B[p.type].res && b.store >= Math.max(1, E.capOf(p.id) * .1);
        const R = (OUTSIDE.test(p.id) ? 8 : 11) / scale, by = ty + 4 + Math.sin(t * 3 + p.c) * 3, sep = R * 1.25;
        ov.push(() => { if (bi.ok) upBadge(col ? x - sep : x, by, R); if (col) collectDot(bi.ok ? x + sep : x, by, R * .6, t + p.c); }); }
    }
  }
  walkTo(1e9);
  drawParts(t);
  for (const f of ov) f();
  for (const f of ovTop) f();
  /* الجنود في الغزو: نقطة تتحرك على الطريق من البوابة إلى القلعة */
  for (const m of S.marches) { const f = m.state === 'out' ? (S.clock - m.start) / (m.arrive - m.start) : 1 - (S.clock - m.arrive) / Math.max(1, m.back - m.arrive); const px = 445 + (m.id % 2 ? 26 : -26), py = 1790 - (1790 - 1080) * Math.max(0, Math.min(1, f));
    g.fillStyle = '#17202a'; g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill(); g.strokeStyle = '#d9a24a'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#d9a24a'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.fillText('' + Object.values(m.army).reduce((a, b) => a + b, 0), px, py + 5); }
}

/* لمس المدينة: سحب عمودي ونقر */
let down = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, cam: camY, moved: false }; });
cv.addEventListener('pointermove', e => { if (!down) return; const dy = e.clientY - down.y; if (Math.abs(dy) > 6 || Math.abs(e.clientX - down.x) > 6) down.moved = true; if (down.moved) { camY = down.cam - dy / scale; clampCam(); } });
cv.addEventListener('pointerup', e => { if (down && !down.moved) tapCity(e.clientX, e.clientY); down = null; });
cv.addEventListener('pointercancel', () => { down = null; });
function tapCity(cx, cy) { const r = cv.getBoundingClientRect(), wx = (cx - r.left) / scale, wy = camY + (cy - r.top) / scale; let best = null, bd = 1e9;
  for (const p of D.PLOTS) { const [x, y] = pos(p), [w, d] = SZ(p), top = BH(p); if (Math.abs(wx - x) < w / 2 + 6 && wy > y - top && wy < y + d / 2 + 34) { const dd = Math.abs(wx - x) + Math.abs(wy - y); if (dd < bd) { bd = dd; best = p; } } }
  if (best) openSheet({ kind: 'plot', id: best.id }); else closeSheet(); }

/* =====================================================================
   الشريط العلوي والمهمة والعمّال
   ===================================================================== */
function renderTop() { const S = E.S, cl = E.castleLv(), rt = E.rates(); const up = E.upkeepPerHour();
  const chips = D.RES.map(r => { const on = cl >= D.RES_UNLOCK[r], net = rt[r] - (r === 'food' ? up : 0), prot = Math.floor(S.res[r] * E.protectShare());
    return `<div class="chip ${on ? '' : 'off'} ${r === 'food' && S.starving ? 'warn' : ''}"><div class="r1">${ico(r)}<span class="n${Math.min(6, fmtN(S.res[r]).length)}">${fmtN(S.res[r])}</span></div><small>${on ? (net >= 0 ? '+' : '') + fmtN(net) + '/س' : 'قلعة ' + D.RES_UNLOCK[r]}</small></div>`; }).join('');
  const html = chips + `<div class="cbadge"><small>القلعة</small><b>${cl}</b></div><div class="vipchip"><small>VIP</small><b>${E.vipLv()}</b></div>`; if ($('#top').dataset.h !== html) { $('#top').innerHTML = html; $('#top').dataset.h = html; } }
function renderObj() { const S = E.S, el = $('#obj'); if (S.obj >= D.OBJ.length) { el.hidden = true; return; } const o = D.OBJ[S.obj]; el.hidden = false;
  const html = `<span>المهمة ${S.obj + 1}/${D.OBJ.length}:</span> <b>${o.t}</b><span class="rw">${Object.entries(o.rw).map(([r, v]) => fmtN(v) + ' ' + D.RN[r]).join(' + ')}</span>`; if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; } }
function renderBuilders() { const S = E.S, n = E.builders(), busy = E.busyBuilds(); let h = '';
  for (let i = 0; i < n; i++) { const p = busy[i]; if (p) { const b = S.b[p.id], f = (S.clock - b.up.start) / (b.up.end - b.up.start), left = (b.up.end - S.clock) / 1000;
      h += `<button class="bslot busy" data-open="${p.id}"><svg><use href="#i-hammer"/></svg><span class="t">${D.B[p.type].n} ← ${b.up.to}<small>${fmtT(left)}</small></span><span class="bar"><i style="width:${Math.min(100, f * 100).toFixed(1)}%"></i></span></button>`; }
    else h += `<div class="bslot"><svg><use href="#i-hammer"/></svg><span class="t">عامل فارغ<small>اضغط مبنى لتبدأ</small></span></div>`; }
  if ($('#builders').dataset.h !== h) { $('#builders').innerHTML = h; $('#builders').dataset.h = h; } }
$('#top').addEventListener('click', e => { if (e.target.closest('.cbadge')) openSheet({ kind: 'prince' }); else if (e.target.closest('.vipchip')) openSheet({ kind: 'vip' }); });
$('#builders').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openSheet({ kind: 'plot', id: b.dataset.open }); });

/* =====================================================================
   اللوح السفلي
   ===================================================================== */
function openSheet(s) { ui.sheet = s; ui.sel = s.kind === 'plot' ? s.id : null; $('#sheet').hidden = false; ui.lastHtml = ''; if (s.kind !== 'camp') ui.st.prep = null; renderSheet(true);
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.nav === (s.kind === 'plot' ? 'city' : s.kind))); }
function closeSheet() { if (ui.sel) ui.last = { id: ui.sel, until: performance.now() + 4000 }; ui.sheet = null; ui.sel = null; $('#sheet').hidden = true; document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.nav === 'city')); }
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
  if (T.res) { const out = E.outOf(id), cap = E.capOf(id), nxt = lv < D.MAXL ? Math.round(D.outPerHour(T.mult * p.m, lv + 1)) : out;
    h += `<div class="card"><h3>الإنتاج</h3><div class="row"><span class="k">${ico(T.res)} ${D.RN[T.res]} في الساعة</span><b>${ltr(fmtN(out) + (nxt > out ? ' → ' + fmtN(nxt) : ''))}</b></div>
      <div class="row"><span class="k">المخزون (حتى ${D.STORE_HOURS} ساعات)</span><b>${ltr(fmtN(b.store) + ' / ' + fmtN(cap))}</b></div><div class="bar2"><i style="width:${Math.min(100, b.store / cap * 100)}%"></i></div>
      ${T.also ? `<div class="row"><span class="k">${ico('iron')} حديد في الساعة</span><b>${ltr(fmtN(E.out2Of(id)))}</b></div><div class="row"><span class="k">مخزون الحديد</span><b>${ltr(fmtN(b.store2 || 0))}</b></div>` : ''}
      <button class="btn green" data-a="collect" data-id="${id}" ${b.store >= 1 || (b.store2 || 0) >= 1 ? '' : 'disabled'}>اجمع ${fmtN(b.store)}${T.also ? ' + ' + fmtN(b.store2 || 0) : ''}</button></div>`; }
  if (p.type === 'storehouse') { const sh = E.protectShare(); h += `<div class="card"><h3>الحماية من الغارات</h3><div class="row"><span class="k">نسبة المحمي من كل مورد</span><b>${ltr(Math.round(sh * 100) + '%' + (lv < D.MAXL ? ' → ' + Math.round(D.protect(lv + 1) * 100) + '%' : ''))}</b></div>
    ${D.RES.filter(r => E.castleLv() >= D.RES_UNLOCK[r]).map(r => `<div class="row"><span class="k">${ico(r)} ${D.RN[r]}</span><b>${fmtN(S.res[r] * sh)} محمي من ${fmtN(S.res[r])}</b></div>`).join('')}
    <p>المحمي لا يُنهَب ولا يظهر في تقارير الكشف ولا يأكله الجنود.</p></div>`; }
  if (D.B[p.type].unit) h += trainCard(p.type, lv);
  if (p.type === 'hospital') h += hospCard(lv);
  if (p.type === 'market') h += marketCard(lv) + offersCard();
  if (p.type === 'wall') { const ti = E.trapInfo(1), tn = Math.max(1, Math.min(10, ti.room)); h += `<div class="card"><h3>الدفاع</h3><div class="row"><span class="k">قوة السور في الغارات</span><b>${lv * 30}</b></div><p>كل ترقية قلعة تحتاج السور بمستوى أقل بواحد.</p></div>
    <div class="card"><h3>الفخاخ</h3><div class="row"><span class="k">المخزون / السقف</span><b>${ltr(ti.have + ' / ' + ti.cap)}</b></div><div class="row"><span class="k">قوة كل فخ</span><b>${D.TRAP.pow}</b></div><p>تُستهلك كلها في أول غارة تصل.</p>${costHtml(E.trapInfo(tn).cost, true)}<button class="btn" data-a="trap" data-n="${tn}" ${E.trapInfo(tn).ok ? '' : 'disabled'}>انصب ${tn} فخاً</button></div>`; }
  if (p.type === 'arrow') h += `<div class="card"><h3>برج السهام</h3><div class="row"><span class="k">قوة هذا البرج</span><b>${lv * D.ARROW_POW}</b></div><div class="row"><span class="k">كل الأبراج</span><b>${E.sumLv('arrow') * D.ARROW_POW}</b></div><p>قوة دائمة تُحسب في كل غارة ولا تُستهلك.</p></div>`;
  if (p.type === 'tent') h += `<div class="card"><h3>الخيام</h3><div class="row"><span class="k">زيادة الدفعة (كل الخيام)</span><b>+${D.TENT.batch * E.sumLv('tent')}</b></div><div class="row"><span class="k">سرعة التدريب</span><b>+${(E.tentSpeed() * 100).toFixed(1)}%</b></div></div>`;
  if (p.type === 'gate') h += gateCard(lv);
  if (p.type === 'watch') h += watchCard();
  if (p.type === 'ship') h += shipCard();
  if (p.type === 'smith') h += `<div class="card"><h3>الحدّاد</h3><div class="row"><span class="k">سقف مستوى العتاد</span><b>${lv * D.SMITH_CAP}</b></div><p>الصناعة والترقية تأتي في خطوة لاحقة.</p></div>`;
  if (p.type === 'campaign') h += `<div class="card"><h3>قاعة الحملات</h3><p>وجودها شرط لإرسال الجيوش. افتح تبويب الغزو.</p></div>`;
  if (p.type === 'alliance') h += `<div class="card"><h3>مركز التحالف</h3><p>وجوده شرط للانضمام أو التأسيس.</p><button class="btn" data-a="alnav">افتح التحالف</button></div>`;
  if (p.type === 'academy') h += techCards(lv);
  if (p.type === 'heroes') h += `<div class="card"><h3>دار الأبطال</h3><div class="row"><span class="k">أقصى مستوى للبطل</span><b>${lv}</b></div><div class="row"><span class="k">خانات الفرقة</span><b>${ltr(E.S.heroes.squad.length + ' / ' + E.slots())}</b></div>${lv < D.MAXL ? `<p>الخانات: ${[6, 12, 18, 24].map(x => 'مستوى ' + x).join('، ')} تفتح خانة إضافية.</p>` : ''}<button class="btn" data-a="heroes">القادة التاريخيون</button></div>`;
  if (p.type === 'castle') { const nxt = D.B; const unl = D.PLOTS.filter(x => x.unlock === lv + 1).map(x => D.B[x.type].n); h += `<div class="card"><h3>القلعة</h3><div class="row"><span class="k">سعة الجيش في الغزو</span><b>${D.marchCap(lv)}</b></div><div class="row"><span class="k">عدد عمّال البناء</span><b>${D.builders(lv)}</b></div><div class="row"><span class="k">غزوات متزامنة</span><b>${D.marchSlots(lv)}</b></div>${unl.length ? `<p>المستوى القادم يفتح: ${unl.join('، ')}</p>` : ''}</div>`; }
  return h;
}
function vipSheet() { const v = E.vipInfo(); $('#sheetTitle').textContent = 'VIP · مستوى ' + v.lv;
  let h = `<div class="card"><h3>VIP ${v.lv} من ${D.VIP.max}</h3><p class="mut">نقاط VIP تأتي من المهام اليومية فقط، ولا تُشترى. كل الأرقام «مؤقت».</p>
    <div class="row"><span class="k">النقاط</span><b>${ltr(fmtN(v.pts) + (v.next ? ' / ' + fmtN(v.next) : ''))}</b></div><div class="bar2"><i style="width:${v.next ? Math.round((v.pts - v.from) / (v.next - v.from) * 100) : 100}%"></i></div>
    <div class="row"><span class="k">سرعة البناء والإنتاج والمسير</span><b>${ltr('+' + Math.round(v.speed * 100) + '%')}</b></div><div class="row"><span class="k">مسيرات إضافية</span><b>+${v.march}</b></div>
    <p class="mut">مسير إضافي عند المستويات ${v.marchAt.join('، ')}. كل مستوى يعطي +٢٪ لكل سرعة من الثلاث.</p></div>`;
  h += `<div class="card"><h3>صندوق اليوم</h3>${v.lv < 1 ? '<p>يُفتح عند VIP 1.</p>' : `<div class="row"><span class="k">يحتوي</span><b>${v.box.rw.hours} ساعات إنتاج · ${v.box.rw.steel} حديد صلب${v.box.rw.shards ? ' · ' + v.box.rw.shards + ' شظايا' : ''}</b></div><button class="btn" data-a="vbox" ${v.box.ok ? '' : 'disabled'}>${v.box.got ? 'أخذته اليوم' : 'افتح الصندوق'}</button>`}</div>`;
  h += `<div class="card"><h3>مهام اليوم</h3>` + v.tasks.map(t => `<div class="row"><span class="k">${t.done ? '✓' : '○'} ${t.n} <span class="mut">${t.prog}/${t.goal}</span></span>${t.id === 'login' && !t.done ? `<button class="btn sm" data-a="vlogin">سجّل · هدية اليوم ${v.streak}: ${v.gift.hours} س${v.gift.steel ? ' + صلب' : ''}</button>` : `<b>+${t.pts}</b>`}</div>`).join('') + `</div>`;
  return h; }
function princeSheet() { const S = E.S, P = S.prince, lv = E.princeLv(), nx = D.princeNext(P.xp); $('#sheetTitle').textContent = 'الأمير · مستوى ' + lv;
  const sel = ui.st.pslot || 'weapon', cap = E.gearCap();
  let h = `<div class="card"><h3>الأمير</h3><p>الأمير حاكم المدينة. لا يخرج مع الجيش، وقوته في عتاده.</p>
    <div class="row"><span class="k">الخبرة</span><b>${nx ? ltr(fmtN(P.xp) + ' / ' + fmtN(nx.need)) : 'المستوى الأعلى'}</b></div>
    <div class="bar"><i style="width:${nx ? Math.round((P.xp - nx.from) / (nx.need - nx.from) * 100) : 100}%"></i></div>
    <div class="row"><span class="k">حديد الصلب</span><b>${fmtN(P.steel)}</b></div><div class="row"><span class="k">الشظايا</span><b>${fmtN(P.shards)}</b></div>
    <div class="row"><span class="k">سقف العتاد (الحدّاد)</span><b>${cap || 'ابنِ الحدّاد'}</b></div>
    <div class="row"><span class="k">صناديق العتاد</span><b>${P.boxes}</b></div><button class="btn" data-a="pbox" ${P.boxes ? '' : 'disabled'}>افتح صندوقاً</button><p>الصناديق وحديد الصلب والشظايا من غنائم المعسكرات.</p></div>`;
  h += `<div class="card"><h3>الخانات</h3>`;
  for (const sl of D.SLOTS) { const open = E.slotOpen(sl.id), t = P.eq[sl.id], g = t && P.gear[E.gearKey(sl.id, t)], col = g ? D.gearCol(g.lv) : null;
    h += `<div class="row ${sel === sl.id ? 'selrow' : ''}" ${open ? `data-a="pslot" data-s="${sl.id}"` : ''}><span class="slotn">${slotIc(sl.id)}${sl.n}${open ? '' : ` <span class="mut">يُفتح بمستوى ${sl.at}</span>`}</span><span>${g ? `<b style="color:${col.c}">${D.GEAR_TYPES[t]} · ${g.lv}</b>` : (open ? '<span class="mut">فارغة</span>' : '🔒')}</span></div>`; }
  h += `</div>`;
  if (E.slotOpen(sel)) { h += `<div class="card"><h3>${D.SLOTS.find(x => x.id === sel).n}</h3>`;
    for (const t of Object.keys(D.GEAR_TYPES)) { const g = P.gear[E.gearKey(sel, t)], on = P.eq[sel] === t, col = g ? D.gearCol(g.lv) : null, gi = g ? E.gearInfo(sel, t) : null;
      h += `<div class="row"><span>${D.GEAR_TYPES[t]} ${g ? `<b style="color:${col.c}">${col.n} ${g.lv}</b> <span class="mut">+${(D.gearEff(g.lv) * 100).toFixed(2)}%</span>` : '<span class="mut">لم تحصل عليها</span>'}</span><span>`;
      if (g) { h += on ? '<b>مجهّزة</b> ' : `<button class="btn sm alt" data-a="pequip" data-s="${sel}" data-t="${t}">جهّز</button> `;
        h += gi.err ? '' : `<button class="btn sm" data-a="pup" data-s="${sel}" data-t="${t}" ${gi.ok ? '' : 'disabled'}>ارفع · ${fmtN(gi.cost.steel)}${gi.cost.shards ? ' + ' + gi.cost.shards + ' شظية' : ''}</button>`; }
      h += `</span></div>`; }
    h += `</div>`; }
  return h; }
function gateCard(lv) { const S = E.S, G = S.garrison || {}, cap = E.garCap(), parts = E.defParts();
  let h = `<div class="card"><h3>الحامية</h3><div class="row"><span class="k">المرابطون / السعة</span><b>${ltr(E.garN() + ' / ' + cap)}</b></div><p>جنود الحامية يدافعون ×${D.GATE.mul} ولا يخرجون في الغزو.</p>`;
  for (const k of Object.keys(S.army)) h += `<div class="row"><span>${uName(k)} <span class="mut">${S.army[k]}</span></span><span><button class="btn sm" data-a="gar" data-k="${k}" data-n="10">+١٠</button></span></div>`;
  for (const k of Object.keys(G)) h += `<div class="row"><span>${uName(k)} مرابط</span><span><b>${G[k]}</b> <button class="btn sm alt" data-a="gar" data-k="${k}" data-n="-10">−١٠</button></span></div>`;
  h += `</div><div class="card"><h3>التعزيزات</h3><div class="row"><span class="k">خانات تعزيز التحالف</span><b>${D.reinfSlots(lv)}</b></div><div class="row"><span class="k">قوتها الآن</span><b>${Math.round(parts.reinf)}</b></div>${S.al ? '' : '<p>تعمل عند الانضمام إلى تحالف.</p>'}</div>`; return h; }
function watchCard() { const w = E.watchInfo(); if (!w.lv) return ''; const V = { hold: ['تصمد بسهولة', 'good'], strain: ['تصمد بصعوبة', ''], loss: ['ستخسر موارد', 'bad'] };
  let h = `<div class="card"><h3>المراقبة · مستوى ${w.lv} من ٥</h3>`;
  h += w.shielded ? `<p>أنت تحت الحماية الآن، لا غارة قريبة.</p>` : `<div class="row"><span class="k">الغارة القادمة بعد</span><b>${fmtT(w.inMs / 1000)}</b></div>`;
  if (w.power) h += `<div class="row"><span class="k">قوة المغيرين</span><b>${Math.round(w.power)}</b></div>`;
  if (w.verdict) h += `<div class="row"><span class="k">دفاعك ${Math.round(w.def)}</span><span class="pill ${V[w.verdict][1]}">${V[w.verdict][0]}</span></div>`;
  if (w.comp) h += `<div class="row"><span class="k">التشكيل</span><b>${Object.entries(w.comp).map(([k, v]) => uName(k) + ' ' + Math.round(v * 100) + '%').join('، ')}</b></div>`;
  h += w.tiers.map(t => `<div class="row"><span class="k">${t.on ? '✓' : '🔒'} مستوى ${t.at}: ${t.n}</span></div>`).join('');
  return h + '<p class="mut">الكشف عن المدن الأخرى ينتظر خريطة العالم.</p></div>'; }
function shipCard() { const i = E.shipInfo(); if (!i.lv) return ''; const open = Object.keys(i.prices).filter(r => E.castleLv() >= D.RES_UNLOCK[r]), n = ui.st.shipN || 1000;
  let h = `<div class="card"><h3>التجارة اليومية</h3><div class="row"><span class="k">المتبقي اليوم</span><b>${ltr(fmtN(i.left) + ' / ' + fmtN(i.cap))}</b></div><div class="row"><span class="k">الكمية</span><b>${fmtN(n)} <button class="btn sm alt" data-a="shipn" data-d="-500">−</button> <button class="btn sm alt" data-a="shipn" data-d="500">+</button></b></div>`;
  for (const r of open) h += `<div class="row"><span class="k">${ico(r)} ${D.RN[r]} · ${ltr((i.prices[r] * 100).toFixed(1))} ذهب/١٠٠</span><span><button class="btn sm green" data-a="ship" data-r="${r}" data-m="sell">بِع</button> <button class="btn sm" data-a="ship" data-r="${r}" data-m="buy">اشترِ</button></span></div>`;
  return h + `<p>الأسعار تتغير كل يوم. الشراء أغلى ٢٥٪ من البيع.</p></div>`; }
function trainCard(bt, bl) {
  const S = E.S, u = D.B[bt].unit, U = D.U[u], cur = S.train[bt]; let tier = ui.st.tier[bt] || 1; if (bl < D.TIER_NEED[tier]) tier = 1;
  let h = `<div class="card"><h3>${uIc(u)} تدريب ${U.n}</h3>`;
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
function offersCard() { const of = E.marketOffers(); if (!of.length) return '';
  return `<div class="card"><h3>تجار السوق «مؤقت»</h3><p class="mut">عروض تجار محاكون تتجدد كل يوم. كل عرض مرة واحدة.</p>${of.map(o => `<div class="row"><span class="k">${o.who}: ${ico(o.give)} ${fmtN(o.gAmt)} مقابل ${ico(o.want)} ${fmtN(o.wAmt)}</span><button class="btn sm" data-a="moffer" data-i="${o.i}" ${o.taken || E.S.res[o.want] < o.wAmt ? 'disabled' : ''}>${o.taken ? 'تم' : 'اقبل'}</button></div>`).join('')}</div>`; }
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
  h += `<div class="card"><h3>القادة</h3>${S.heroes.squad.length ? S.heroes.squad.map(id => { const hi = E.heroInfo(id); return `<div class="row"><span>${uIc(D.HERO[id].cls)} ${D.HERO[id].n} <span class="mut">م${hi.lv}</span></span><b>${hi.busy ? 'في غزوة' : 'جاهز'}</b></div>`; }).join('') : '<p>لا قادة في الفرقة.</p>'}<button class="btn alt" data-a="heroes">إدارة القادة</button></div>`;
  h += `<div class="card"><h3>الجنود الجاهزون</h3>`; const ks = Object.keys(S.army).sort();
  h += ks.length ? ks.map(k => { const { u, t } = D.parse(k); return `<div class="row"><span>${uIc(u)} ${D.U[u].n} م${t}</span><b>${S.army[k]} <span class="mut">· قوة ${Math.round(S.army[k] * D.stat(u, t).pow)}</span></b></div>`; }).join('') : `<p>لا جنود. ابنِ ثكنة وادرّب مشاة من لوحها.</p>`; h += `</div>`;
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
const fmtLeft = ms => { const m = Math.floor(ms / 60000); return Math.floor(m / 60) + ' س ' + (m % 60) + ' د'; };
function eventCard() { const v = E.evInfo();
  return `<div class="card"><h3>${v.ev.n}</h3><p class="mut">${v.ev.t}</p><div class="bar2"><i style="width:${Math.min(100, v.pts / v.cap * 100)}%"></i></div><div class="row"><span class="k">نقاطك</span><b>${ltr(fmtN(v.pts) + ' / ' + fmtN(v.cap))}</b></div><div class="row"><span class="k">ترتيبك المحاكى «مؤقت»</span><b>${v.rank}</b></div>${v.siege ? `<p><b>حصار ${v.siege.city.n}</b> مفتوح ${v.siege.days} أيام</p>` : ''}<button class="btn alt" data-a="events">تفاصيل الحدث</button> <button class="btn alt" data-a="alliance">التحالف</button></div>`; }
function eventsSheet() { $('#sheetTitle').textContent = 'الأحداث'; const v = E.evInfo(); const bt = D.GEAR_TYPES[v.ev.box];
  let h = `<div class="card"><h3>${v.ev.n}</h3><p>${v.ev.t}</p><p class="mut">الجولة ${v.round} من ${v.rounds} (كل جولة ساعتان) · ينتهي بعد ${fmtLeft(v.msLeft)}. النقاط تأتي من لعبك العادي ولا تُشترى.</p><div class="bar2"><i style="width:${Math.min(100, v.pts / v.cap * 100)}%"></i></div><div class="row"><span class="k">نقاطك</span><b>${ltr(fmtN(v.pts) + ' / ' + fmtN(v.cap))}</b></div><p class="mut">السقف ${fmtN(v.cap)} نقطة «مؤقت».</p></div>`;
  h += `<h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">السلّم</h3>`;
  v.tiers.forEach((m, i) => { const last = i === v.tiers.length - 1;
    h += `<div class="card${m.done ? ' dim' : ''}"><div class="row"><span class="k">${ltr(fmtN(m.at) + ' نقطة')}</span>${m.done ? '<span class="pill good">وصلتك</span>' : ''}</div><div class="row"><span class="k">موارد</span><b>${ltr(m.rw.h + ' ساعات إنتاج')}</b></div>${m.rw.steel ? `<div class="row"><span class="k">حديد الصلب</span><b>${ltr('+' + m.rw.steel)}</b></div>` : ''}${m.rw.shards ? `<div class="row"><span class="k">شظايا</span><b>${ltr('+' + m.rw.shards)}</b></div>` : ''}${m.rw.medals && v.ev.id === 'research' ? `<div class="row"><span class="k">ميداليات البطل لكل قائد</span><b>${ltr('+' + m.rw.medals)}</b></div>` : ''}${last ? `<div class="row"><span class="k">صندوق عتاد ${bt}</span><b>مستوى ${D.EVT_BOX_LV}</b></div>` : ''}</div>`; });
  h += `<h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">الترتيب (منافسون محاكون «مؤقت»)</h3><div class="card">`;
  for (const r of v.board) h += `<div class="row"><span class="k">${r.me ? '<b>' + r.n + '</b>' : r.n}</span><b>${fmtN(r.pts)}</b></div>`;
  h += `<p class="mut">ترتيبك الآن ${v.rank}. جوائز الترتيب (حديد صلب وشظايا وذهب) لا تُصرف إلا لمن بلغ السقف.${v.last ? ` آخر حدث: ${v.last.rank ? 'المركز ' + v.last.rank : 'لم تبلغ السقف'}.` : ''}</p></div>`;
  h += `<h3 style="margin:12px 0 8px;color:var(--gold2);font-size:14px">الأحداث القادمة</h3><div class="card">${v.next.filter(x => x.in > 0).map(x => `<div class="row"><span class="k">${x.n}</span><b>بعد ${x.in} ${x.in === 1 ? 'يوم' : 'أيام'}</b></div>`).join('')}</div>`;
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
  if (!v.joined) { h += `<div class="card"><h3>تحالف</h3>${note}${v.castleOk ? '' : `<p>يُفتح عند القلعة ${D.AL.MIN_CASTLE}.</p>`}${v.castleOk && !E.lvOf('alliance') ? '<p>ابنِ مركز التحالف أولاً.</p>' : ''}</div>`;
    if (v.castleOk && E.lvOf('alliance')) { for (const b of v.bots) h += `<div class="card"><h3>${b.n}</h3><div class="row"><span class="k">الأعضاء</span><b>${ltr(b.members + ' / ' + D.AL.MAX_MEMBERS)}</b></div><button class="btn" data-a="aljoin" data-id="${b.id}">انضم</button></div>`;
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
  h += `<div class="card"><h3>القادة المرافقون</h3>${fs.length ? fs.map(id => `<div class="row"><span>${uIc(D.HERO[id].cls)} ${D.HERO[id].n}</span><b>م${E.heroInfo(id).lv}</b></div>`).join('') + '<p class="mut">يزيدون السعة ويقوّون جنود فئاتهم، وينالون ميداليات عند الفوز.</p>' : '<p>لا قائد متاح. القادة في الفرقة يرافقون الغزوة تلقائياً.</p>'}<button class="btn alt sm" data-a="heroes">إدارة القادة</button></div>\n  <div class="card"><h3>اختر الجنود</h3>`;
  if (!keys.length) h += `<p>لا جنود جاهزين. درّب جنوداً أولاً.</p>`;
  for (const k of keys) { const n = arm[k] || 0, have = S.army[k]; h += `<div class="row"><span>${uName(k)} <span class="mut">(${have})</span></span><div class="stepper"><button data-a="arm" data-k="${k}" data-d="-1">−</button><b>${n}</b><button data-a="arm" data-k="${k}" data-d="1">+</button><button data-a="armall" data-k="${k}" style="width:auto;padding:0 8px;font-size:12px">الكل</button></div></div>`; }
  h += `<hr><div class="row"><span class="k">العدد / السعة</span><b style="color:${tot > cap ? 'var(--red)' : 'inherit'}">${ltr(tot + ' / ' + cap)}</b></div><div class="row"><span class="k">قوة المسيّرة</span><b>${Math.round(pw)}</b></div>
    <div class="row"><span class="k">التقدير</span><span class="pill ${bd[2]}">${bd[1]}</span></div><div class="row"><span class="k">زمن الوصول</span><b>${mc.ok ? fmtT(mc.secs) : tot ? fmtT(E.marchSecs(Object.fromEntries(Object.entries(arm).filter(([, n]) => n > 0)))) : '—'}</b></div>`;
  const errs = { empty: 'اختر جنوداً', lack: 'الجنود غير كافين', cap: 'تجاوزت سعة الجيش', slots: 'كل مسيّراتك مشغولة', nocamp: 'ابنِ قاعة الحملات أولاً', attempts: 'انتهت محاولات اليوم', locked: 'مقفل' };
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
const GEAR_ART = { sword: 'sword', shield: 'shield', helm: 'helmet', boots: 'boots' };
const gearIc = k => ART.has(`ui/gear_${GEAR_ART[k.id]}.png`) ? `<img src="assets/ui/gear_${GEAR_ART[k.id]}.png" alt="">` : k.ic;
const SLOT_ART = { weapon: 'sword', armor: 'zard', helmet: 'helmet', belt: 'belt', ring: 'ring', boots: 'boots' };
const slotIc = s => ART.has(`ui/gear_${SLOT_ART[s]}.png`) ? `<i class="gic"><img src="assets/ui/gear_${SLOT_ART[s]}.png" alt=""></i>` : '';
function heroGear(id, hi) { const inv = E.HG().inv, col = D.GCOL[hi.hgCol];
  let h = `<div class="row"><span class="k">عتاد القائد · <b style="color:${col.c}">${col.n}</b> · ${hi.hgPts}/20</span><b>×${hi.hgMult}</b></div><div class="gear4">`;
  for (const k of D.HG.kinds) { const t = hi.hgOn[k.id] || 0, best = []; for (let i = D.HG.maxTier; i > t; i--) if (inv[k.id + ':' + i]) { best.push(i); break; }
    h += `<div class="gp"><span><i class="gic" style="border-color:${t ? D.gearCol(t * 20).c : 'transparent'}">${gearIc(k)}</i> ${k.n}</span><b style="color:${t ? D.gearCol(t * 20).c : 'var(--mut)'}">${t || '—'}</b>${best.length ? `<button class="btn sm alt" data-a="hge" data-id="${id}" data-k="${k.id}" data-t="${best[0]}">البس ${best[0]}</button>` : ''}</div>`; }
  h += '</div>'; const mg = D.HG.kinds.flatMap(k => [1, 2, 3, 4].filter(t => (inv[k.id + ':' + t] || 0) >= D.HG.merge).map(t => [k, t]));
  if (mg.length) h += mg.map(([k, t]) => `<button class="btn sm" data-a="hgm" data-k="${k.id}" data-t="${t}">ادمج ٣ ${k.n} (${t}) ← ${t + 1}</button>`).join(' ');
  return h; }
function heroCard(h) {
  const hi = E.heroInfo(h.id), U = D.U[h.cls];
  if (hi.locked) return `<div class="card hero lock"><div class="av">🔒</div><div class="hb"><h3>${h.n}</h3><p class="mut">${h.t}</p><p>يُفتح عند القلعة مستوى <b>${h.unlock}</b> · ${uIc(h.cls)} ${U.n}</p></div></div>`;
  const stars = '★'.repeat(hi.stars) + '☆'.repeat(5 - hi.stars), pct = Math.min(100, hi.medals / hi.up * 100);
  const errs = { hall: 'ارفع دار الأبطال (المستوى ' + hi.cap + ')', medals: 'تحتاج ' + (hi.up - hi.medals) + ' ميدالية', max: 'بلغ الحدّ الأقصى' };
  return `<div class="card hero c${hi.hgCol} ${hi.squad ? 'inSq' : ''}"><div class="av"${E.eqItem('frame') ? ` style="box-shadow:0 0 0 3px ${E.eqItem('frame').color}"` : ''}>${ART.has('heroes/thumb_'+h.id+'.png') ? `<img src="assets/heroes/thumb_${h.id}.png" alt="">` : uIc(h.cls)}</div><div class="hb"><h3>${h.n} <span class="stars">${stars}</span></h3><p class="mut">${h.t}</p>
    <div class="row"><span class="k">${uIc(h.cls)} ${U.n} · مستوى</span><b>${hi.lv}</b></div>
    <div class="row"><span class="k">المهارة: ${h.sk.n}</span><b>${ltr('+' + Math.round(hi.skill * 100) + '%')} ${D.SKILL_TXT[h.sk.k]}</b></div>
    <div class="row"><span class="k">لجنود فئته (مستوى)</span><b>${ltr('+' + (hi.lvBonus * 100).toFixed(1) + '%')}</b></div>
    <div class="row"><span class="k">سعة إضافية للجيش</span><b>${ltr('+' + hi.capBonus)}</b></div>
    <div class="row"><span class="k">ميداليات البطل</span><b>${ltr(hi.medals + ' / ' + hi.up)}</b></div><div class="bar2"><i style="width:${pct}%"></i></div>
    ${heroGear(h.id, hi)}
    <div class="btns"><button class="btn sm" data-a="hup" data-id="${h.id}" ${hi.ok ? '' : 'disabled'}>${hi.ok ? 'ارتقِ إلى ' + (hi.lv + 1) : errs[hi.err]}</button>
    <button class="btn alt sm" data-a="hsq" data-id="${h.id}" ${hi.busy ? 'disabled' : ''}>${hi.squad ? 'أخرجه من الفرقة' : 'ضمّه للفرقة'}</button></div></div></div>`;
}
function heroesSheet() { const S = E.S; $('#sheetTitle').textContent = 'القادة التاريخيون' + (E.eqItem('title') ? ' · ' + E.eqItem('title').text : '');
  let h = `<button class="btn alt sm" data-a="army">← الجيش</button><div class="card" style="margin-top:10px"><div class="row"><span class="k">خانات الفرقة</span><b>${ltr(S.heroes.squad.length + ' / ' + E.slots())}</b></div><div class="row"><span class="k">أقصى مستوى للبطل (دار الأبطال)</span><b>${E.hallLv() || '—'}</b></div>
    <p>القادة يُفتحون بمستوى القلعة، أو ينضمّون مبكراً بالسحب المجاني. لا شيء يُباع بمال. الميداليات من الغزوات الفائزة والسحب. الفرقة تقود كل غزوة: ترفع سعة الجيش وتقوّي جنود فئاتها.</p></div>`;
  { const hs = E.HG().shards || 0; h += `<div class="card"><h3>شظايا العتاد</h3><div class="row"><span class="k">شظاياك</span><b>${ltr(hs + ' / ' + D.HG.craft)}</b></div><p class="mut">كل فوز بمعسكر يعطي شظايا حسب مستواه، ولا قطع كاملة. ${D.HG.craft} شظية تصنع قطعة من المستوى ١.</p><div class="btns">${D.HG.kinds.map(k => `<button class="btn sm alt" data-a="hgc" data-k="${k.id}" ${hs >= D.HG.craft ? '' : 'disabled'}>اصنع ${k.n}</button>`).join('')}</div></div>`; }
  const di = E.drawInfo();
  h += `<div class="card"><h3>السحب اليومي المجاني</h3><div class="row"><span class="k">سحبات اليوم</span><b>${ltr(di.left + ' / ' + di.max)}</b></div><p>كل سحبة تعطي ميداليات لأحد قادتك، وبفرصة ${Math.round(D.DRAW_ODDS.recruit * 100)}% ينضم قائد يُفتح خلال ${D.DRAW_AHEAD} مستويات قلعة قادمة${di.pool.length ? '' : ' (لا قائد مؤهل الآن)'}. لا تتراكم السحبات، ولا تُشترى بمال ولا بموارد.</p>
    <p class="mut">ضمان الانضمام بعد ${D.DRAW_PITY} سحبة بلا انضمام. القائد الذي انضمّ مبكراً تتحوّل نسخته المكرّرة إلى ${D.DUP_MEDALS} ميدالية له عند بلوغ مستوى قلعته.</p>
    <button class="btn" data-a="draw" ${di.left > 0 ? '' : 'disabled'}>${di.left > 0 ? 'اسحب (مجاناً)' : 'عد غداً'}</button></div>`;
  for (const hd of D.HEROES) h += heroCard(hd); return h; }

function cloudCard() {
  const c = CLOUD.st; if (c.state === 'off') return '';
  const when = t => t ? new Date(t).toLocaleString('ar', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const line = s => s ? `قلعة ${s.castle} · انتصارات ${s.wins} · آخر لعب ${when(s.saved)}` : 'غير مقروء';
  let h = '<div class="card"><h3>الحفظ السحابي</h3>';
  if (c.state === 'out') h += '<p class="mut">ادخل بحساب Google ليبقى تقدّمك محفوظاً لو ضاع الجهاز. اللعب بلا حساب ممكن دائماً.</p><button class="btn alt" data-a="cin">ادخل بحساب Google</button>';
  else if (c.state === 'loading') h += '<p class="mut">جارٍ الاتصال…</p>';
  else if (c.state === 'conflict') { let local = null; try { local = CLOUD.summary(localStorage.getItem('husoon_v2_save')); } catch (e) { }
    h += `<p>عندك تقدّمان مختلفان. اختر أيّهما يبقى، والآخر يُستبدل.</p><p><b>هذا الجهاز</b><br>${line(local)}</p><button class="btn alt" data-a="ckeep">أبقِ تقدّم هذا الجهاز</button><p><b>السحابة</b><br>${line(CLOUD.summary(c.remote.data))}</p><button class="btn alt" data-a="cload">حمّل تقدّم السحابة</button><button class="btn alt sm" data-a="cout">خروج دون تغيير</button>`; }
  else h += `<div class="row"><span class="k">الحساب</span><span dir="ltr">${c.email.replace(/[<>&"]/g, '')}</span></div><div class="row"><span class="k">آخر حفظ</span><b>${when(c.at)}</b></div><button class="btn alt" data-a="csync">احفظ الآن</button><button class="btn alt sm" data-a="cout">خروج</button><button class="btn alt sm" data-a="cdel">${ui.st.cdel ? 'اضغط ثانية لحذف بياناتك من السحابة' : 'احذف بياناتي من السحابة'}</button>`;
  return h + (c.error ? `<p class="mut">${c.error}</p>` : '') + '</div>'; }
function logSheet() { if (CLOUD.st.state === 'out') CLOUD.load().catch(() => { }); const S = E.S; $('#sheetTitle').textContent = 'السجل'; const st = S.stats;
  let h = `<div class="card"><div class="row"><span class="k">انتصارات</span><b>${st.wins}</b></div><div class="row"><span class="k">هزائم</span><b>${st.losses}</b></div><div class="row"><span class="k">غارات نجحت عليك</span><b>${st.raids}</b></div>
   <div class="row"><span class="k">درع الغارات</span><b>${E.castleLv() < D.SHIELD_UNTIL_CASTLE ? 'مجاني حتى القلعة ' + D.SHIELD_UNTIL_CASTLE : S.clock < S.shieldUntil ? 'يتبقى ' + fmtT((S.shieldUntil - S.clock) / 1000) : 'لا درع'}</b></div></div>
   ${cloudCard()}
   <div class="card"><h3>الصوت</h3><button class="btn alt" data-a="sfx">المؤثرات: ${SFX.on ? 'تعمل' : 'متوقفة'}</button></div>
   ${NOTIFY.available ? `<div class="card"><h3>الإشعارات</h3><p class="mut">لما يخلص بناء أو تدريب أو علاج أو بحث، أو يرجع الجيش. بلا إزعاج بالليل.</p><button class="btn alt" data-a="notes">الإشعارات: ${NOTIFY.on ? 'تعمل' : 'متوقفة'}</button></div>` : ''}
   <div class="card"><h3>آخر الأحداث</h3>`;
  h += S.log.length ? S.log.map(l => `<div class="row"><span>${l.kind === 'camp' ? (l.city ? 'غزو ' + l.city : 'غزو معسكر ' + l.lv) : l.held ? 'صددت غارة' : 'غارة نُهبت منها موارد'}</span><b style="color:${(l.kind === 'camp' ? l.win : l.held) ? 'var(--green)' : 'var(--red)'}">${(l.kind === 'camp' ? l.win : l.held) ? 'نجاح' : 'خسارة'}</b></div>`).join('') : '<p>لا أحداث بعد.</p>'; return h + '</div><p class="mut" style="text-align:center">ثغور الممالك</p>'; }

function renderSheet(force) { if (!ui.sheet) return; const s = ui.sheet; let h = '';
  if (s.kind === 'plot') h = plotSheet(s.id); else if (s.kind === 'army') h = armySheet(); else if (s.kind === 'camp') h = campSheet(); else if (s.kind === 'heroes') h = heroesSheet(); else if (s.kind === 'events') h = eventsSheet(); else if (s.kind === 'shop') h = shopSheet(); else if (s.kind === 'alliance') h = allianceSheet(); else if (s.kind === 'log') h = logSheet(); else if (s.kind === 'prince') h = princeSheet(); else if (s.kind === 'vip') h = vipSheet();
  if (document.activeElement && document.activeElement.tagName === 'SELECT' && !force) return;
  if (h !== ui.lastHtml) { const body = $('#sheetBody'), sc = body.scrollTop; body.innerHTML = h; body.scrollTop = sc; ui.lastHtml = h; } }

$('#sheetBody').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { openSheet({ kind: 'plot', id: o.dataset.open }); return; }
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const d = el.dataset, a = d.a, S = E.S;
  if (a === 'sfx') SFX.toggle();
  else if (a === 'notes') NOTIFY.toggle();
  else if (a === 'cin') CLOUD.signIn();
  else if (a === 'csync') CLOUD.sync();
  else if (a === 'ckeep') CLOUD.choose('local');
  else if (a === 'cload') CLOUD.choose('cloud');
  else if (a === 'cout') CLOUD.signOut();
  else if (a === 'cdel') { if (ui.st.cdel) { ui.st.cdel = false; CLOUD.remove(); } else ui.st.cdel = true; }
  else if (a === 'build') { const r = E.startBuild(d.id); if (r.ok) { SFX.play('build'); toast('بدأ البناء'); const up = E.S.b[d.id] && E.S.b[d.id].up; if (up && (up.end - E.S.clock) / E.speed >= 300e3) NOTIFY.ask(); closeSheet(); } }
  else if (a === 'collect') { const n = E.collect(d.id); if (n) { SFX.play('collect'); toast('+' + fmtN(n)); } }
  else if (a === 'free') { E.finishFree(d.id); closeSheet(); }
  else if (a === 'tier') ui.st.tier[d.bt] = +d.t;
  else if (a === 'qty') ui.st.qty[d.bt] = Math.max(1, (ui.st.qty[d.bt] || 6) + (+d.d));
  else if (a === 'qmax') ui.st.qty[d.bt] = Math.max(1, E.trainInfo(D.B[d.bt].unit, ui.st.tier[d.bt] || 1).max);
  else if (a === 'train') { const r = E.train(D.B[d.bt].unit, +d.t, ui.st.qty[d.bt] || 1); if (r.ok) { SFX.play('train'); toast('بدأ التدريب'); } }
  else if (a === 'heal') E.heal();
  else if (a === 'pslot') ui.st.pslot = d.s;
  else if (a === 'pequip') E.equip(d.s, d.t);
  else if (a === 'pup') { if (E.gearUp(d.s, d.t)) toast('رُفع العتاد'); }
  else if (a === 'pbox') { const r = E.openBox(); if (r) toast(r.dup ? 'عتاد مكرر: ' + r.shards + ' شظايا' : 'حصلت على ' + D.GEAR_TYPES[r.type] + ' (' + D.SLOTS.find(x => x.id === r.slot).n + ')'); }
  else if (a === 'vlogin') { const g = E.vipCheckin(); if (g) toast('هدية اليوم ' + g.day + ': ' + g.hours + ' ساعات إنتاج' + (g.steel ? ' + ' + g.steel + ' حديد صلب + ' + g.shards + ' شظايا' : '')); }
  else if (a === 'hgc') { if (E.hgCraft(d.k)) toast('صُنعت القطعة'); }
  else if (a === 'vbox') { if (E.vipBoxOpen()) toast('فُتح صندوق VIP'); }
  else if (a === 'hge') { if (E.hgEquip(d.id, d.k, +d.t)) toast('لُبس العتاد'); }
  else if (a === 'hgm') { if (E.hgMerge(d.k, +d.t)) toast('دُمجت القطع'); }
  else if (a === 'moffer') { if (E.marketAccept(+d.i)) toast('تمت الصفقة'); }
  else if (a === 'trap') { if (E.trapBuy(+d.n)) toast('نُصبت الفخاخ'); }
  else if (a === 'gar') E.garrisonSet(d.k, +d.n);
  else if (a === 'shipn') ui.st.shipN = Math.max(500, (ui.st.shipN || 1000) + (+d.d));
  else if (a === 'ship') { const g = E.shipTrade(d.r, d.m, ui.st.shipN || 1000); toast(g ? (d.m === 'sell' ? 'ربحت ' : 'دفعت ') + g + ' ذهب' : 'لا تكفي الكمية أو الحدّ اليومي'); }
  else if (a === 'alnav') openSheet({ kind: 'alliance' });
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
  else if (a === 'send') { const P = ui.st.prep, r = E.march(P.army, P.lv); if (r.ok) { ui.st.prep = null; SFX.play('march'); toast('انطلق الجيش'); } }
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
    const snd = { built: 'done', trained: 'done', healed: 'done', techdone: 'done', hero: 'hero', heroup: 'hero', raidsoon: 'alert', raid: 'alert' }[t] || (t === 'battle' ? (d.rep.win ? 'win' : 'lose') : null);
    if (snd) SFX.play(snd);
    if (t === 'built') toast(bName(d.id) + ' اكتمل · مستوى ' + d.lv);
    else if (t === 'trained') toast('جاهز: ' + d.n + ' ' + uName(d.key));
    else if (t === 'healed') toast('شُفي الجرحى');
    else if (t === 'battle') battleModal(d.m, d.rep);
    else if (t === 'return') toast('عاد الجيش' + (Object.keys(d.loot).length ? ' بالغنيمة' : ''));
    else if (t === 'dup') toast(D.HERO[d.id].n + ': نسخة مكرّرة صارت ' + d.n + ' ميدالية');
    else if (t === 'hero') toast('انضمّ القائد ' + D.HERO[d.id].n);
    else if (t === 'heroup') toast(D.HERO[d.id].n + ' ارتقى إلى ' + d.lv);
    else if (t === 'techdone') toast('اكتمل البحث: ' + D.TECH[d.id].n + ' · ' + d.lv);
    else if (t === 'viptask') toast('مهمة VIP أُنجزت +' + d.pts);
    else if (t === 'viplv') toast('VIP ' + d.lv);
    else if (t === 'raidsoon') toast('تنبيه المراقبة: غارة قادمة خلال نصف ساعة');
    else if (t === 'evmile') toast('وصلت مكافأة الحدث ' + (d.i + 1) + ' من ' + D.EVT_TIERS.length + (d.rw.box ? ' · صندوق عتاد' : ''));
    else if (t === 'althrone') toast(d.short ? 'لم تبلغ نقاط العرش هذا الأسبوع' : 'العرش: مرتبة تحالفك ' + d.rank + ' وجائزتك وصلت');
    else if (t === 'obj') toast('أنجزت المهمة: ' + D.OBJ[d].t);
    else if (t === 'raid') modal(d.held ? `<h2 class="win">صددت غارة</h2><p>جيشك وسورك أقوى من المغيرين.</p>` : `<h2 class="lose">غارة</h2><p>نُهب جزء من الموارد غير المحمية:</p>${costHtml(d.lost)}<p class="mut">المخزن حمى ${Math.round(d.prot * 100)}% من كل مورد. درع الغارات ٨ ساعات.</p>`);
    ui.lastHtml = '';
  });
  if (r.loaded && r.away > 120e3) toast('غبت ' + fmtT(r.away / 1000 / E.speed) + '. المباني والإنتاج تقدّموا.');
  if (DEBUG) { window.E = E; window.D = D; window.ui = ui; window.openSheet = openSheet; window.setCam = y => { camY = y; clampCam(); }; window.plotXY = id => { const [x, y] = pos(D.PLOT[id]), r = cv.getBoundingClientRect(); return [r.left + x * scale, r.top + (y - camY) * scale]; }; }
  const ca = document.createElement('button'); ca.id = 'collectAll'; ca.textContent = 'اجمع الكل'; ca.hidden = true;
  Object.assign(ca.style, { position: 'absolute', top: '10px', insetInlineStart: '10px', zIndex: 2, padding: '8px 14px', borderRadius: '10px', background: 'linear-gradient(#7fcf83,#4f9d55)', color: '#0b210d', fontWeight: 800, border: '1px solid #9bdca0' });
  ca.onclick = () => { const n = E.collectAll(); if (n) { SFX.play('collect'); toast('جمعت ' + fmtN(n)); } }; $('#cityWrap').appendChild(ca);
  resize(); addEventListener('resize', resize);
  let last = performance.now(), acc = 0, saveT = 0;
  function frame(now) { requestAnimationFrame(frame);   /* نحجز الإطار التالي أولاً: خطأ في إطار واحد لا يوقف رسم المدينة */
    try { const dt = Math.min(250, now - last); last = now; E.tick(dt); drawCity(now); acc += dt; saveT += dt;
    if (acc > 400) { acc = 0; renderTop(); renderObj(); renderBuilders(); renderSheet(); const ready = D.PLOTS.some(p => D.B[p.type].res && E.S.b[p.id] && E.S.b[p.id].store >= Math.max(1, E.capOf(p.id) * .1)); ca.hidden = !ready; }
    if (saveT > 4000) { saveT = 0; E.save(); } } catch (e) { if (!frame.err) { frame.err = 1; console.error('frame error', e); } } }
  ART.onLoad(() => { try { drawCity(performance.now()); } catch (e) { /* الإطار التالي يعيد المحاولة */ } });
  renderTop(); renderObj(); renderBuilders(); requestAnimationFrame(frame);
  const noteText = (kind, o) => kind === 'build' ? 'اكتمل بناء ' + bName(o.id) + ' (مستوى ' + o.to + ')' : kind === 'train' ? 'جنودك جاهزون: ' + o.n + ' ' + uName(o.key)
    : kind === 'heal' ? 'شُفي جرحاك' : kind === 'tech' ? 'اكتمل البحث: ' + D.TECH[o.id].n : 'عاد جيشك';
  document.addEventListener('visibilitychange', () => { if (document.hidden) { E.save(); NOTIFY.leave(E.S, E.speed, noteText); } else NOTIFY.back(); });
  NOTIFY.back(); addEventListener('pagehide', () => E.save());
  document.addEventListener('visibilitychange', () => { if (document.hidden) CLOUD.leave(); });
  let asked = false;
  CLOUD.init({ save: () => E.save(), replace: raw => { E.replaceSave(raw); location.reload(); } }, () => {
    if (CLOUD.st.state === 'conflict' && !asked) { asked = true; openSheet({ kind: 'log' }); } if (CLOUD.st.state !== 'conflict') asked = false; });
}
boot();
