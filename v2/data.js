'use strict';
/* =====================================================================
   حصون المجد v2 — البيانات والمعادلات
   كل رقم هنا إما مأخوذ من مرجع مسمّى أو علامته «مؤقت» (قرار تصميم قابل للتعديل).
   ===================================================================== */
const D = {};

/* ---------- الموارد (قرار 16، 25) ---------- */
D.RES = ['food', 'wood', 'stone', 'gold'];
D.RN = { food: 'طعام', wood: 'خشب', stone: 'حجر', gold: 'ذهب' };
D.RI = { food: '🌾', wood: '🪵', stone: '🪨', gold: '🪙' };
D.RES_UNLOCK = { food: 1, wood: 1, stone: 4, gold: 6 };      // مؤقت: الحجر عند القلعة ٤ والذهب عند ٦
D.START = { food: 600, wood: 600, stone: 0, gold: 0 };         // مؤقت
D.MAXL = 30;                                                    // قرار 2

/* ---------- الإنتاج (قرار 17) ----------
   مرجع G4: مزرعة ١٢٠/ساعة عند م١ و٦٠٠٠/ساعة عند م٣٠. ملاحظة: ٦٠٠٠÷١٢٠ = ٥٠ ضعفاً (المرجع يكتب «حوالي ١٧»، والرقمان لا يتفقان؛
   أخذنا الرقمين الصريحين ١٢٠ و٦٠٠٠). التخزين = ١٠ أضعاف الإنتاج الساعي (G4). */
D.OUT_BASE = 120;
D.OUT_GROWTH = 6000 / 120;
D.STORE_HOURS = 10;
D.outPerHour = (mult, l) => Math.round(D.OUT_BASE * mult * Math.pow(D.OUT_GROWTH, (l - 1) / (D.MAXL - 1)));

/* ---------- المباني الستة عشر (قرار 1) ---------- */
// unlock = مستوى القلعة الذي يظهر عنده. res/mult للمنتِجات. w = أوزان التكلفة. t = معامل الزمن نسبة لزمن القلعة.
D.B = {
  castle:   { n: 'القلعة',        ic: '🏰', unlock: 1,  t: 1.0,  w: { food: 1, wood: 1, stone: .5, gold: .3 }, d: 'مستواها سقف كل مبنى. كل ترقية تحتاج السور ومبنى محدداً.' },
  wall:     { n: 'السور',         ic: '🧱', unlock: 1,  t: 0.35,   w: { wood: .5, stone: 1 },                    d: 'شرط لكل ترقية قلعة، ويقوّي الدفاع ضد الغارات.' },
  farm:     { n: 'المزرعة',       ic: '🌾', unlock: 1,  t: 0.25,   w: { wood: .8, food: .2 }, res: 'food',  mult: 1,   d: 'تنتج الطعام: للتدريب وإطعام الجيش.' },
  lumber:   { n: 'الحطّاب',       ic: '🪵', unlock: 1,  t: 0.25,   w: { food: .6, wood: .4 }, res: 'wood',  mult: 1,   d: 'ينتج الخشب: للبناء والتدريب.' },
  quarry:   { n: 'المحجر',        ic: '🪨', unlock: 4,  t: 0.25,   w: { wood: .8, food: .2 }, res: 'stone', mult: .7,  d: 'ينتج الحجر: للقلعة والسور والعجلات.' },
  mint:     { n: 'دار السكّة',    ic: '🪙', unlock: 6,  t: 0.25,   w: { wood: .6, stone: .6 }, res: 'gold',  mult: .4,  d: 'تنتج الذهب: للبحوث والمراتب العليا والعلاج.' },
  houses:   { n: 'البيوت',        ic: '🏘️', unlock: 1,  t: 0.25,   w: { wood: .8, food: .2 },                    d: 'تزيد عدد الجنود الذين تستطيع إيواءهم.' },
  barracks: { n: 'الثكنة',        ic: '⚔️', unlock: 2,  t: 0.3,   w: { food: .5, wood: .7 }, unit: 'inf',   d: 'تدريب المشاة.' },
  range:    { n: 'ميدان الرماية', ic: '🏹', unlock: 6,  t: 0.3,   w: { wood: .8, food: .3 }, unit: 'arc',   d: 'تدريب الرماة.' },
  stable:   { n: 'الإسطبل',       ic: '🐎', unlock: 9,  t: 0.3,   w: { food: .6, wood: .6 }, unit: 'cav',   d: 'تدريب الفرسان.' },
  workshop: { n: 'ورشة العجلات',  ic: '🛞', unlock: 10, t: 0.3,   w: { wood: .9, stone: .6 }, unit: 'sie',   d: 'تدريب العجلات: تهدم الأسوار والأبراج.' },
  hospital: { n: 'المستشفى',      ic: '➕', unlock: 5,  t: 0.3,   w: { food: .5, wood: .5, stone: .3 },         d: 'تستقبل الجرحى بحدود سعتها، والزائد يموت.' },
  storehouse:{ n: 'المخزن',       ic: '📦', unlock: 3,  t: 0.3,   w: { wood: .9, stone: .2 },                    d: 'يحمي نسبة من مواردك من الغارات.' },
  market:   { n: 'السوق',         ic: '⚖️', unlock: 7,  t: 0.3,   w: { wood: .6, food: .4, gold: .3 },          d: 'يحوّل مورداً إلى آخر برسم يقل مع مستواه.' },
  academy:  { n: 'دار العلوم',    ic: '📜', unlock: 8,  t: 0.3,   w: { wood: .6, food: .4, gold: .4 },          d: 'البحوث. تأتي في دفعة لاحقة.' },
  heroes:   { n: 'دار الأبطال',   ic: '🛡️', unlock: 3,  t: 0.3,   w: { food: .5, wood: .5, gold: .2 },          d: 'القادة التاريخيون. تأتي في دفعة لاحقة.' },
};

/* ---------- القطع الثلاث والعشرون (قرار 27): شبكة ٥×٥ ---------- */
// c = العمود، r = الصف. unlock = مستوى القلعة الذي تُفتح عنده القطعة. مؤقت.
D.PLOTS = [
  { id: 'castle',  type: 'castle',   c: 2, r: 0, unlock: 1 },
  { id: 'farm1',   type: 'farm',     c: 0, r: 0, unlock: 1 },
  { id: 'houses1', type: 'houses',   c: 1, r: 0, unlock: 1 },
  { id: 'lumber1', type: 'lumber',   c: 3, r: 0, unlock: 1 },
  { id: 'quarry1', type: 'quarry',   c: 4, r: 0, unlock: 4 },
  { id: 'farm2',   type: 'farm',     c: 0, r: 1, unlock: 5 },
  { id: 'barracks',type: 'barracks', c: 1, r: 1, unlock: 2 },
  { id: 'market',  type: 'market',   c: 2, r: 1, unlock: 7 },
  { id: 'range',   type: 'range',    c: 3, r: 1, unlock: 6 },
  { id: 'lumber2', type: 'lumber',   c: 4, r: 1, unlock: 8 },
  { id: 'houses2', type: 'houses',   c: 0, r: 2, unlock: 4 },
  { id: 'storehouse',type:'storehouse',c: 1, r: 2, unlock: 3 },
  { id: 'hospital',type: 'hospital', c: 2, r: 2, unlock: 5 },
  { id: 'academy', type: 'academy',  c: 3, r: 2, unlock: 8 },
  { id: 'quarry2', type: 'quarry',   c: 4, r: 2, unlock: 14 },
  { id: 'farm3',   type: 'farm',     c: 0, r: 3, unlock: 12 },
  { id: 'stable',  type: 'stable',   c: 1, r: 3, unlock: 9 },
  { id: 'heroes',  type: 'heroes',   c: 2, r: 3, unlock: 3 },
  { id: 'workshop',type: 'workshop', c: 3, r: 3, unlock: 10 },
  { id: 'lumber3', type: 'lumber',   c: 4, r: 3, unlock: 16 },
  { id: 'houses3', type: 'houses',   c: 0, r: 4, unlock: 10 },
  { id: 'mint1',   type: 'mint',     c: 1, r: 4, unlock: 6 },
  { id: 'mint2',   type: 'mint',     c: 3, r: 4, unlock: 18 },
  { id: 'wall',    type: 'wall',     c: 2, r: 4, unlock: 1 },
];
D.PLOT = Object.fromEntries(D.PLOTS.map(p => [p.id, p]));

/* ---------- سلّم القلعة ٣٠ مستوى (قرارات 23، 24) ----------
   زمن كل مستوى بالساعات: عمود الزمن في G4 (قلعة ١٥ = ٣٤ ساعة) حتى م١٥، وبعده مضغوط ×٠٫٦٩ ليصير الإجمالي نحو ١٢٠ يوماً.
   القيم: ٤ د، ٧ د، ١١ د، ١٦ د، ٢٩ د، ١، ٣، ٥، ١١، ١٩، ٢١، ٢٤، ٢٩، ٣٤ ساعة ... */
D.G4H = [0, 0, 4 / 60, 7 / 60, 11 / 60, 16 / 60, 29 / 60, 1, 3, 5, 11, 19, 21, 24, 29, 34,
         43, 59, 73, 91, 125, 156, 179, 223, 257, 295, 340, 421, 484, 556, 640];
D.TIME_SCALE = 0.6;                                              // مؤقت: ضُبط بعد اختبار روبوت يبني بأفضل ترتيب
D.COMPRESS = 0.5;                                                 // مؤقت
D.castleHours = l => D.G4H[l] * (l > 15 ? D.COMPRESS : 1);
D.totalCastleDays = () => { let h = 0; for (let l = 2; l <= 30; l++) h += D.castleHours(l); return h / 24; };

// مبنى مسمّى مطلوب بمستوى (ل−١) لكل ترقية قلعة (مؤقت: ترتيب دوري على المباني المتاحة عند ذلك المستوى)
D.NEED = { 2:'farm',3:'lumber',4:'barracks',5:'storehouse',6:'quarry',7:'hospital',8:'range',9:'mint',10:'houses',
  11:'academy',12:'barracks',13:'stable',14:'farm',15:'workshop',16:'lumber',17:'hospital',18:'market',19:'quarry',
  20:'range',21:'storehouse',22:'mint',23:'stable',24:'academy',25:'heroes',26:'workshop',27:'barracks',28:'market',
  29:'hospital',30:'houses' };

/* التكلفة: ساعات إنتاج مزرعة المستوى السابق × ٣ × ١٫١٧^ل (مؤقت). سقف النمو الأخير قريب ×١٠ من الأول بعد ضبط الأوزان. */
D.baseCost = l => l <= 1 ? 100 : Math.round(D.outPerHour(1, l - 1) * 1.5 * Math.pow(1.15, l));
D.cost = (type, l) => {
  const b = D.B[type], H = D.baseCost(l), c = {};
  for (const [r, w] of Object.entries(b.w)) {
    let key = r;
    if (r === 'stone' && l <= D.RES_UNLOCK.stone) key = 'wood';      // حتى المستوى الذي يفتح الحجر يُدفع خشباً (وإلا حلقة مغلقة)
    if (r === 'gold' && l <= D.RES_UNLOCK.gold) key = 'food';        // والذهب كذلك حتى المستوى ٦
    c[key] = (c[key] || 0) + Math.round(H * w);
  }
  return c;
};
D.buildSecs = (type, l) => {                                         // بالثواني، زمن المستوى l
  const f = D.B[type].t;
  if (l <= 1) return Math.round(12 * f / .5);                         // المستوى الأول سريع
  return Math.max(15, Math.round(D.castleHours(l) * 3600 * f * D.TIME_SCALE));
};
D.builders = cl => 2 + (cl >= 8 ? 1 : 0) + (cl >= 20 ? 1 : 0);       // قرار 22
D.FREE_SECS = 300;                                                    // قرار 26: دون ٥ دقائق مجاناً
D.TOKEN_SECS = 3600;                                                  // رمز يومي: أي بناء دون ساعة (مؤقت)

/* ---------- المخزن (قرار 18) ---------- */
D.protect = l => l <= 0 ? 0 : .30 + .30 * (l - 1) / (D.MAXL - 1);    // ٣٠٪ عند م١ حتى ٦٠٪ عند م٣٠ (مؤقت)
D.houseCap = lv => 100 + 60 * lv;                                      // مؤقت
D.hospitalCap = l => l <= 0 ? 0 : 40 + 30 * (l - 1);                  // مؤقت
D.marketFee = l => Math.max(.05, .30 - .25 * (l - 1) / (D.MAXL - 1)); // ٣٠٪ إلى ٥٪ (مؤقت)

/* ---------- الجنود (قرارات 4-6) ---------- */
D.TIERS = 5;
D.TIER_F = Math.pow(8, 1 / 8);                  // قوة ×٨ على خمس مراتب (قرار 5: G4 يطبع ١ ← ٨٫٢)
D.TIER_NEED = [0, 1, 6, 12, 18, 24];             // مستوى المبنى العسكري المطلوب لكل مرتبة (مؤقت)
D.U = {
  inf: { n: 'مشاة',  ic: '🛡️', atk: 9,  def: 14, hp: 110, rng: 1, spd: 1.0,  cost: { food: 30, wood: 20 },  tm: 6,  bld: 'barracks' },
  arc: { n: 'رماة',  ic: '🏹', atk: 14, def: 5,  hp: 55,  rng: 5, spd: 1.0,  cost: { food: 20, wood: 35 },  tm: 6,  bld: 'range' },
  cav: { n: 'فرسان', ic: '🐎', atk: 15, def: 6,  hp: 90,  rng: 1, spd: 1.6,  cost: { food: 50, wood: 30 },  tm: 8,  bld: 'stable' },
  sie: { n: 'عجلات', ic: '🛞', atk: 20, def: 4,  hp: 120, rng: 3, spd: .6,   cost: { wood: 80, stone: 40 }, tm: 12, bld: 'workshop' },
};
D.UTYPES = ['inf', 'arc', 'cav', 'sie'];
D.stat = (u, t) => { const s = D.U[u], f = Math.pow(D.TIER_F, t - 1);
  return { atk: s.atk * f, def: s.def * f, hp: s.hp * f, rng: s.rng, spd: s.spd,
           pow: (s.atk * f + s.def * f) * (s.hp * f) / 60 }; };
D.unitCost = (u, t) => { const f = Math.pow(D.TIER_F * D.TIER_F, t - 1), c = {};
  for (const [r, v] of Object.entries(D.U[u].cost)) c[r] = Math.round(v * f);
  if (t >= 2) c.gold = 10 * (t - 1);
  return c; };
D.unitSecs = (u, t, bl) => D.U[u].tm * Math.pow(1.4, t - 1) / (1 + .04 * (bl - 1));
D.upkeep = t => .1 * t;                           // طعام/ساعة لكل جندي (قرار 19)
D.STARVE = .7;                                     // الجوع: القوة ×٠٫٧ (قرار 19: لا موت)
D.healShare = .30; D.healSecs = 2;                 // مؤقت
D.key = (u, t) => u + t;
D.parse = k => ({ u: k.slice(0, 3), t: +k.slice(3) });
// العداد: قوة العدو في مضاعفات القرار 2
D.COUNTER = { 'inf>cav': 1.3, 'cav>arc': 1.3, 'arc>inf': 1.2, 'sie>wall': 1.3 };   // مؤقت (G7† يطبع ٢٠٪ و٣٠٪)

/* ---------- الغزو (قرارات 10-15) ---------- */
D.marchCap = cl => Math.round(60 * Math.pow(45, (cl - 1) / (D.MAXL - 1)));        // منحنى G6 ٤٥ ضعفاً، القيمة الأولية مؤقتة
D.marchSlots = cl => 1 + (cl >= 10 ? 1 : 0) + (cl >= 20 ? 1 : 0);
D.CAMP_ATTEMPTS = 3;
D.DAY_MS = 24 * 3600 * 1000;
D.CAMP_DIST = 90;                                  // ثوانٍ بسرعة ١٫٠ (مؤقت)
D.campPower = lv => Math.round(70 * Math.pow(2.5, lv - 1));
D.CAMP_MAX = 5;
D.campComp = lv => {                                // تركيبة المعسكر (مؤقت)
  const tier = lv <= 2 ? 1 : lv <= 4 ? 2 : 3, mix = { inf: .5, arc: .3, cav: .2 }, tot = D.campPower(lv), out = {};
  let left = tot;
  for (const u of ['inf', 'arc', 'cav']) { const p = D.stat(u, tier).pow, n = Math.max(1, Math.round(tot * mix[u] / p)); out[D.key(u, tier)] = n; }
  return out; };
D.campLoot = lv => { const p = D.campPower(lv), l = { food: Math.round(p * 1.4), wood: Math.round(p * 1.4) };
  if (lv >= 3) l.stone = Math.round(p * .6); if (lv >= 4) l.gold = Math.round(p * .3); return l; };
D.BANDS = [[.6, 'ميؤوس منها', 'bad'], [.9, 'صعبة', 'hard'], [1.2, 'متكافئة', 'even'], [1e9, 'مرجّحة', 'good']];
D.band = ratio => D.BANDS.find(b => ratio < b[0]);

/* ---------- الغارات (قرار 14) ---------- */
D.SHIELD_UNTIL_CASTLE = 5;                          // درع مجاني حتى القلعة ٥
D.RAID_SHIELD = 8 * 3600e3;                         // درع بعد الغارة ٨ ساعات
D.RAID_EVERY = [5 * 3600e3, 9 * 3600e3];            // مؤقت
D.raidPower = cl => Math.round(150 * Math.pow(1.28, cl - 4));
D.RAID_FRAC = .15;

/* ---------- المهام الستّ الأولى (قرار 39) ---------- */
D.OBJ = [
  { t: 'ابنِ مزرعة', ok: s => s.lvOf('farm') >= 1, rw: { food: 150, wood: 150 } },
  { t: 'ابنِ حطّاباً', ok: s => s.lvOf('lumber') >= 1, rw: { food: 150, wood: 150 } },
  { t: 'ارفع القلعة إلى المستوى ٢', ok: s => s.lvOf('castle') >= 2, rw: { food: 300, wood: 300 } },
  { t: 'ابنِ الثكنة', ok: s => s.lvOf('barracks') >= 1, rw: { food: 200, wood: 200 } },
  { t: 'درّب ٦ مشاة على الأقل', ok: s => s.S.stats.trained >= 6, rw: { food: 200, wood: 200 } },
  { t: 'اهزم معسكر قطاع الطرق', ok: s => s.S.camp.cleared >= 1, rw: { food: 400, wood: 400 } },
];
