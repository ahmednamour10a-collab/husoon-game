'use strict';
/* =====================================================================
   حصون المجد v2 — البيانات والمعادلات
   كل رقم هنا إما مأخوذ من مرجع مسمّى أو علامته «مؤقت» (قرار تصميم قابل للتعديل).
   ===================================================================== */
const D = {};

/* ---------- الموارد (قرار 16، 25) ---------- */
D.RES = ['food', 'wood', 'stone', 'iron', 'gold'];
D.RN = { food: 'طعام', wood: 'خشب', stone: 'حجر', iron: 'حديد', gold: 'ذهب' };
D.RI = { food: '🌾', wood: '🪵', stone: '🪨', iron: '⛓️', gold: '🪙' };
D.RES_UNLOCK = { food: 1, wood: 1, stone: 4, iron: 4, gold: 6 };   // مؤقت: الحجر والحديد عند القلعة ٤ والذهب عند ٦
D.START = { food: 600, wood: 600, stone: 0, iron: 0, gold: 0 };      // مؤقت
D.MAXL = 30;                                                    // قرار 2

/* ---------- الإنتاج (قرار 17) ----------
   مرجع G4: مزرعة ١٢٠/ساعة عند م١ و٦٠٠٠/ساعة عند م٣٠. ملاحظة: ٦٠٠٠÷١٢٠ = ٥٠ ضعفاً (المرجع يكتب «حوالي ١٧»، والرقمان لا يتفقان؛
   أخذنا الرقمين الصريحين ١٢٠ و٦٠٠٠). التخزين = ١٠ أضعاف الإنتاج الساعي (G4). */
D.OUT_BASE = 120;
D.OUT_GROWTH = 6000 / 120;
D.STORE_HOURS = 10;
D.outPerHour = (mult, l) => Math.round(D.OUT_BASE * mult * Math.pow(D.OUT_GROWTH, (l - 1) / (D.MAXL - 1)));

/* ---------- المباني الاثنان والعشرون (الخطوة ١) ---------- */
// unlock = مستوى القلعة الذي يظهر عنده. res/mult للمنتِجات. w = أوزان التكلفة (من عمود الموارد في ملف المباني). t = معامل الزمن.
// كل الأرقام «مؤقت». المنجم ينتج حجراً وحديداً معاً (also).
D.B = {
  castle:   { n: 'القلعة',        ic: '🏰', t: 1.0,  w: { food: 1, wood: 1, stone: .5, gold: .3 }, d: 'مستواها سقف كل مبنى. كل ترقية تحتاج السور ومبنى محدداً.' },
  wall:     { n: 'السور',         ic: '🧱', t: 0.35, w: { stone: 1 },                  d: 'شرط لكل ترقية قلعة، ويقوّي الدفاع ضد الغارات ويحدد سقف الفخاخ.' },
  gate:     { n: 'البوابة',       ic: '🚪', t: 0.35, w: { stone: 1, iron: .5 },         d: 'تُرابط فيها حامية تدافع عن المدينة، وتتسع لتعزيزات التحالف.' },
  watch:    { n: 'برج المراقبة',  ic: '🔭', t: 0.3,  w: { wood: .6, stone: .6 },        d: 'ينذرك بالغارة قبل وقوعها، وفي المستويات العليا يكشف تشكيلها.' },
  arrow:    { n: 'برج السهام',    ic: '🗼', t: 0.3,  w: { wood: .6, stone: .8 },        d: 'قوة دفاع دائمة في الغارات، لا تُستهلك.' },
  farm:     { n: 'المزرعة',       ic: '🌾', t: 0.25, w: { wood: .8, food: .2 }, res: 'food',  mult: 1,   d: 'تنتج الطعام: للتدريب وإطعام الجيش.' },
  lumber:   { n: 'المنشرة',       ic: '🪵', t: 0.25, w: { food: .6, wood: .4 }, res: 'wood',  mult: 1,   d: 'تنتج الخشب: للبناء والتدريب.' },
  quarry:   { n: 'المنجم',        ic: '⛏️', t: 0.25, w: { wood: .8, food: .2 }, res: 'stone', mult: .7, also: { iron: .6 }, d: 'ينتج الحجر والحديد: الحجر للقلعة والسور، والحديد للأسلحة والتحصينات.' },
  tent:     { n: 'الخيام',        ic: '⛺', t: 0.25, w: { wood: .8, food: .4 },        d: 'تزيد حجم دفعة التدريب وتسرّعه.' },
  hospital: { n: 'المستشفى',      ic: '➕', t: 0.3,  w: { food: .5, wood: .5, stone: .3 }, d: 'تستقبل الجرحى بحدود سعتها، والزائد يموت.' },
  storehouse:{ n: 'المخزن',       ic: '📦', t: 0.3,  w: { wood: .9, stone: .2 },        d: 'يحمي نسبة من مواردك من الغارات.' },
  market:   { n: 'السوق',         ic: '⚖️', t: 0.3,  w: { wood: .6, food: .4, gold: .3 }, d: 'يحوّل مورداً إلى آخر برسم يقل مع مستواه.' },
  ship:     { n: 'السفينة',       ic: '⛵', t: 0.3,  w: { wood: .6, stone: .4, iron: .3 }, d: 'تبيع وتشتري بالذهب بسعر يتغير كل يوم، بحدّ يومي يرتفع مع مستواها.' },
  alliance: { n: 'مركز التحالف',  ic: '🤝', t: 0.3,  w: { gold: .3, wood: .6 },         d: 'شرط الانضمام إلى تحالف أو تأسيسه.' },
  campaign: { n: 'قاعة الحملات',  ic: '🗺️', t: 0.3,  w: { food: .5, iron: .5 },         d: 'شرط إرسال الجيوش في الحملات.' },
  smith:    { n: 'الحدّاد',       ic: '🔨', t: 0.3,  w: { iron: .8, stone: .4 },        d: 'تتّسع بها مستويات العتاد (+١٠ مستويات لكل مستوى). الصناعة تأتي في خطوة لاحقة.' },
  academy:  { n: 'دار العلوم',    ic: '📜', t: 0.3,  w: { wood: .6, iron: .4, gold: .4 }, d: 'البحوث: اثنا عشر بحثاً في الحرب والاقتصاد والمدينة.' },
  heroes:   { n: 'دار الأبطال',   ic: '🛡️', t: 0.3,  w: { food: .5, wood: .5, gold: .2 }, d: 'القادة التاريخيون: سقف مستواهم وعدد خانات الفرقة.' },
  barracks: { n: 'ثكنة المشاة',   ic: '⚔️', t: 0.3,  w: { food: .5, wood: .7 }, unit: 'inf',   d: 'تدريب المشاة.' },
  range:    { n: 'ثكنة الرماة',   ic: '🏹', t: 0.3,  w: { wood: .8, iron: .3 }, unit: 'arc',   d: 'تدريب الرماة.' },
  stable:   { n: 'ثكنة الفرسان',  ic: '🐎', t: 0.3,  w: { food: .6, iron: .6 }, unit: 'cav',   d: 'تدريب الفرسان.' },
  workshop: { n: 'ثكنة العجلات',  ic: '🛞', t: 0.3,  w: { iron: .9, stone: .6 }, unit: 'sie',   d: 'تدريب العجلات: تهدم الأسوار والأبراج.' },
};

/* ---------- القطع الاثنتان والخمسون ----------
   ٣٠ خارج السور (٥ أنواع × ٦)، ٩ على السور، ١٣ داخله. unlock = مستوى القلعة. m = مضاعف إنتاج القطعة. كله مؤقت.
   c/r تُستعمل في الواجهة كطور حركة. */
D.PLOTS = [];
const _lots = (type, n, unl, mul, r) => { for (let i = 0; i < n; i++) D.PLOTS.push({ id: type + (i + 1), type, c: i, r, unlock: unl[i], m: mul ? mul[i] : 1 }); };
const _one = (id, type, unlock, c, r) => D.PLOTS.push({ id, type, c, r, unlock, m: 1 });
_one('castle', 'castle', 1, 2, 0); _one('wall', 'wall', 1, 2, 4); _one('gate', 'gate', 2, 2, 5); _one('watch', 'watch', 3, 3, 5);
_lots('arrow', 6, [3, 7, 11, 15, 19, 24], null, 6);
_lots('farm', 6, [1, 3, 6, 10, 15, 20], [1, .7, .6, .5, .45, .4], 0);
_lots('lumber', 6, [1, 4, 8, 12, 17, 22], [1, .7, .6, .5, .45, .4], 1);
_lots('quarry', 6, [4, 7, 11, 16, 21, 26], [1, .7, .6, .5, .45, .4], 2);
_lots('tent', 6, [2, 5, 9, 13, 18, 23], null, 3);
_lots('hospital', 6, [5, 8, 12, 17, 22, 27], null, 4);
_one('barracks', 'barracks', 2, 1, 1); _one('campaign', 'campaign', 2, 3, 1); _one('storehouse', 'storehouse', 3, 1, 2); _one('heroes', 'heroes', 3, 2, 3);
_one('alliance', 'alliance', 5, 0, 2); _one('range', 'range', 6, 3, 2); _one('ship', 'ship', 6, 4, 2); _one('smith', 'smith', 6, 4, 3);
_one('market', 'market', 7, 2, 1); _one('academy', 'academy', 8, 3, 3); _one('stable', 'stable', 9, 1, 3); _one('workshop', 'workshop', 10, 3, 4);
D.PLOT = Object.fromEntries(D.PLOTS.map(p => [p.id, p]));
D.unlockOf = type => Math.min(...D.PLOTS.filter(p => p.type === type).map(p => p.unlock));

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
D.NEED = { 2:'farm',3:'lumber',4:'barracks',5:'storehouse',6:'quarry',7:'hospital',8:'range',9:'ship',10:'tent',
  11:'academy',12:'arrow',13:'stable',14:'smith',15:'workshop',16:'lumber',17:'hospital',18:'market',19:'quarry',
  20:'range',21:'gate',22:'ship',23:'stable',24:'academy',25:'heroes',26:'workshop',27:'barracks',28:'market',
  29:'hospital',30:'tent' };

/* التكلفة: ساعات إنتاج مزرعة المستوى السابق × ٣ × ١٫١٧^ل (مؤقت). سقف النمو الأخير قريب ×١٠ من الأول بعد ضبط الأوزان. */
D.baseCost = l => l <= 1 ? 100 : Math.round(D.outPerHour(1, l - 1) * 1.5 * Math.pow(1.15, l));
D.GOLD_K = .12;                                                       // مؤقت: الذهب نادر (السفينة والحملات والأحداث فقط) فتُخفَّض حصته في التكاليف
D.cost = (type, l) => {
  const b = D.B[type], H = D.baseCost(l), c = {};
  for (const [r, w] of Object.entries(b.w)) {
    let key = r;
    if ((r === 'stone' || r === 'iron') && l <= D.RES_UNLOCK.stone) key = 'wood';      // حتى المستوى الذي يفتح الحجر يُدفع خشباً (وإلا حلقة مغلقة)
    if (r === 'gold' && l <= D.RES_UNLOCK.gold) key = 'food';        // والذهب كذلك حتى المستوى ٦
    c[key] = (c[key] || 0) + Math.round(H * w * (r === 'gold' ? D.GOLD_K : 1));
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
D.popCap = (cl, milLv) => 100 + 50 * cl + 10 * milLv;               // مؤقت: لا بيوت؛ السعة من القلعة والمباني العسكرية
D.hospitalCap = l => l <= 0 ? 0 : 40 + 30 * (l - 1);                  // سعة مستشفى كاملة؛ كل قطعة من الست تحمل ثلثها (مؤقت)
D.marketFee = l => Math.max(.05, .30 - .25 * (l - 1) / (D.MAXL - 1)); // ٣٠٪ إلى ٥٪ (مؤقت)

/* ---------- آليات الخطوة ١ (كلها مؤقت) ---------- */
D.TENT = { batch: 2, speed: .005, speedMax: .5 };                      // لكل مستوى خيمة: +٢ في الدفعة، +٠٫٥٪ سرعة
D.TRAP = { perWall: 5, pow: 12, cost: { wood: 30, iron: 15 } };         // سقف الفخاخ = ٥ × مستوى السور؛ قوة الفخ في الغارة؛ تُستهلك
D.ARROW_POW = 25;                                                      // قوة برج السهام لكل مستوى، دائمة
D.GATE = { cap: 50, mul: 1.25, reinfPer: 40 };                          // سعة الحامية لكل مستوى، مضاعف دفاعها، قوة كل خانة تعزيز × مستوى القلعة
D.reinfSlots = gl => gl < 1 ? 0 : 1 + Math.floor(gl / 6);
D.SHIP = { base: { food: .05, wood: .05, stone: .08, iron: .1 }, buy: 1.25, cap: 3000 };   // ذهب لكل وحدة؛ حدّ يومي = ٣٠٠٠ × مستوى
D.shipPrice = (res, day) => { const x = Math.sin((day + 1) * 12.9898 + res.length * 78.233) * 43758.5453; return D.SHIP.base[res] * (.8 + .4 * (x - Math.floor(x))); };
D.SMITH_CAP = 10;                                                      // +١٠ مستويات عتاد لكل مستوى حدّاد (الصناعة لاحقاً)
D.WATCH_COMP = 5;                                                       // من هذا المستوى يظهر تشكيل الغارة
D.WATCH_TIERS = [['١', 'موعد الغارة القادمة'], ['٢', 'قوة المغيرين'], ['٣', 'حكم الدفاع: هل تصمد'], ['٤', 'تنبيه قبل الغارة بنصف ساعة'], ['٥', 'تشكيل المغيرين']];   // مؤقت؛ الكشف عن المدن يحتاج خريطة العالم
D.WATCH_SOON = 30 * 60e3;
/* ---------- عتاد الأبطال (الخطوة ٤) — مؤقت ---------- */
D.HG = { kinds: [{ id: 'sword', n: 'السيف', ic: '🗡️' }, { id: 'shield', n: 'الدرع', ic: '🛡️' }, { id: 'helm', n: 'الخوذة', ic: '⛑️' }, { id: 'boots', n: 'الحذاء', ic: '🥾' }],
  maxTier: 5, merge: 3, mult: [1, 1.25, 1.5, 1.8, 2.2], pointsPerColour: 4, craft: 30, shardsFor: lv => lv <= 8 ? 2 : lv <= 16 ? 4 : lv <= 24 ? 7 : lv <= 32 ? 11 : 16, eventShards: 20 };
D.hgColour = pts => Math.min(4, Math.floor(pts / D.HG.pointsPerColour));       // ٢٠ نقطة كحد أقصى = اللون الخامس

/* ---------- الأمير والعتاد (الخطوة ٢) — كل الأرقام «مؤقت» ---------- */
D.PRINCE = { maxLv: 10, xp: [300, 600, 900, 1200, 2000, 3000, 4500, 6500, 9000] };   // عتبات الترقية، مجموعها ٢٨٬٠٠٠
D.princeLv = xp => { let l = 1, a = 0; for (const t of D.PRINCE.xp) { a += t; if (xp >= a) l++; else break; } return l; };
D.princeNext = xp => { let a = 0; for (const t of D.PRINCE.xp) { a += t; if (xp < a) return { need: a, from: a - t }; } return null; };
D.PXP = { build: to => 4 * to, camp: lv => 40 + 6 * lv, city: 100 };          // خبرة الأمير: إنهاء بناء، فوز بمعسكر، فوز بمدينة
D.SLOTS = [{ id: 'weapon', n: 'السلاح', at: 1 }, { id: 'armor', n: 'الزَّرَد', at: 1 }, { id: 'helmet', n: 'الخوذة', at: 2 },
  { id: 'belt', n: 'الحزام', at: 3 }, { id: 'ring', n: 'الخاتم', at: 4 }, { id: 'boots', n: 'الحذاء', at: 5 }];
D.GEAR_TYPES = { build: 'البناء', train: 'التدريب', heroes: 'الأبطال', cav: 'الفرسان', arc: 'الرماة', inf: 'المشاة', sie: 'العجلات', research: 'البحث' };
D.GEAR_MAX = 100;
D.GCOL = [{ n: 'فضي', c: '#c4cbd3' }, { n: 'أخضر', c: '#5fb060' }, { n: 'أزرق', c: '#4a8fd8' }, { n: 'بنفسجي', c: '#9b66d6' }, { n: 'ذهبي', c: '#e0ac3c' }];
D.gearCol = lv => D.GCOL[Math.min(4, Math.floor((Math.max(1, lv) - 1) / 20))];
D.gearEff = lv => lv * .0005;                                          // ٠٫٠٥٪ لكل مستوى
D.gearSteel = lv => 10 * lv;                                           // ثمن الانتقال من lv إلى lv+1 (حديد الصلب)
D.GEAR_SHARDS = { 20: 10, 40: 20, 60: 40, 80: 80, 100: 150 };            // الشظايا عند إكمال كل لون: المجموع ٣٠٠ للقطعة
D.gearShards = to => D.GEAR_SHARDS[to] || 0;
D.SMITH_STEP = 10;                                                     // سقف المستوى = ١٠ × مستوى الحدّاد
D.GEAR_DROP = { steel: lv => 10 + 3 * lv, shards: lv => lv >= 5 ? 1 + Math.floor(lv / 10) : 0, boxEvery: 4 };   // غنيمة معسكرات الخريطة
D.BOX_DUP_SHARDS = 5;

/* ---------- VIP (الخطوة ٥) — منفصل عن كل شيء؛ النقاط من المهام اليومية فقط، ولا مصدر شراء. كل الأرقام مؤقت ---------- */
D.VIP = { max: 20, step: 45, streak: 7, gift: d => ({ hours: d, steel: d === 7 ? 20 : 0, shards: d === 7 ? 2 : 0 }), speed: .02, marchAt: [3, 6, 10, 14, 18],
  tasks: [{ id: 'login', n: 'سجّل حضورك', goal: 1, pts: 10 }, { id: 'build', n: 'أنهِ بناءين', goal: 2, pts: 20 }, { id: 'collect', n: 'اجمع الموارد ٥ مرات', goal: 5, pts: 10 },
    { id: 'train', n: 'درّب ٣٠ جندياً', goal: 30, pts: 20 }, { id: 'tech', n: 'أنهِ بحثاً', goal: 1, pts: 20 }, { id: 'camp', n: 'افز في غزوة', goal: 1, pts: 20 }],
  box: lv => ({ hours: 2 + .5 * lv, steel: 5 * lv, shards: Math.floor(lv / 5) }) };
D.vipNeed = l => D.VIP.step * l * (l + 1) / 2;                           // نقاط بلوغ المستوى l (تراكمي)
D.vipLv = pts => { let l = 0; while (l < D.VIP.max && pts >= D.vipNeed(l + 1)) l++; return l; };
D.vipMarch = lv => D.VIP.marchAt.filter(x => lv >= x).length;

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
D.SCREEN = .8;                                                         // أقصى حجب تعطيه مشاة العدو لفرساننا عن رماته وعجلاته (مؤقت)
D.SIEGE_FIELD = .45;                                                  // العجلات ضعيفة ضد الجنود (قوتها في هدم الأسوار) — مؤقت
D.COUNTER = { 'inf>cav': 1.6, 'cav>arc': 1.6, 'arc>inf': 1.5, 'sie>wall': 1.3 };   // مؤقت (G7† يطبع ٢٠٪ و٣٠٪)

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
  { t: 'ابنِ قاعة الحملات', ok: s => s.lvOf('campaign') >= 1, rw: { food: 200, wood: 200 } },
  { t: 'درّب ٦ مشاة على الأقل', ok: s => s.S.stats.trained >= 6, rw: { food: 200, wood: 200 } },
  { t: 'اهزم معسكر قطاع الطرق', ok: s => s.S.camp.cleared >= 1, rw: { food: 400, wood: 400 } },
];

/* =====================================================================
   الأبطال (قرارات 35-40) — ١٠ قادة تاريخيين في الإطلاق، يُفتحون بمستوى القلعة، بلا سحب.
   كل رقم هنا «مؤقت» ما لم يُذكر مصدره.
   ===================================================================== */
// sk.k: atk/def/hp = زيادة لجنود فئة البطل، volley = زيادة هجوم الفئة في مرحلة الرمي، loot = غنيمة الغزو، saved = نسبة الجرحى من الخسائر
/* قائمة الإطلاق (قرار أحمد 2026-12-22): ١٠ أبطال، كلهم ثلاث نجوم. النجمة = الوزن التاريخي، قيمة ثابتة لكل بطل (st) لا تُشتق من المستوى.
   المصدر: ورقة التحقق التاريخي. unlock/sk.base/sk.per «مؤقت». */
D.HEROES = [
  { id: 'jawhar',   n: 'جوهر الصقلي',         t: 'قائد الفاطميين · فتح مصر وبناء القاهرة',  cls: 'inf', st: 3, unlock: 1,  sk: { n: 'تأسيس القاهرة',     k: 'def',    base: .06, per: .03 } },
  { id: 'qilij',    n: 'قلج أرسلان',          t: 'سلطان سلاجقة الروم · ١١٠١',               cls: 'arc', st: 3, unlock: 4,  sk: { n: 'سهام ١١٠١',         k: 'volley', base: .10, per: .05 } },
  { id: 'taqi',     n: 'تقي الدين عمر',       t: 'صاحب حماة · ميمنة حطين',                  cls: 'cav', st: 3, unlock: 7,  sk: { n: 'ميمنة حطين',        k: 'atk',    base: .06, per: .03 } },
  { id: 'tughtekin',n: 'طغتكين',              t: 'أتابك دمشق',                              cls: 'cav', st: 3, unlock: 10, sk: { n: 'حكم دمشق',          k: 'hp',     base: .06, per: .03 } },
  { id: 'ilghazi',  n: 'إيلغازي',             t: 'أمير ماردين وحلب · ساحة الدم',            cls: 'arc', st: 3, unlock: 13, sk: { n: 'غارات ساحة الدم',   k: 'loot',   base: .10, per: .05 } },
  { id: 'unur',     n: 'معين الدين أنر',      t: 'أتابك دمشق · صدّ الحملة الثانية',         cls: 'cav', st: 3, unlock: 16, sk: { n: 'صدّ ١١٤٨',          k: 'def',    base: .06, per: .03 } },
  { id: 'qaraqush', n: 'بهاء الدين قراقوش',   t: 'أيوبي · أسوار القاهرة وقلعة الجبل',       cls: 'sie', st: 3, unlock: 19, sk: { n: 'أسوار القاهرة',     k: 'hp',     base: .06, per: .03 } },
  { id: 'gokbori',  n: 'مظفر الدين كوكبوري',  t: 'صاحب إربل · حطين وعكا',                   cls: 'cav', st: 3, unlock: 22, sk: { n: 'حصار عكا',          k: 'atk',    base: .06, per: .03 } },
  { id: 'badr',     n: 'بدر الدين الجمالي',   t: 'أمير الجيوش · إنقاذ الدولة الفاطمية',     cls: 'cav', st: 3, unlock: 25, sk: { n: 'إنقاذ الدولة',      k: 'saved',  base: .06, per: .03 } },
  { id: 'mardanish',n: 'ابن مردنيش',          t: 'صاحب شرق الأندلس',                        cls: 'cav', st: 3, unlock: 28, sk: { n: 'صمود شرق الأندلس',  k: 'def',    base: .06, per: .03 } },
];
/* الستة عشر السابقون: بياناتهم باقية لكن خارج الإطلاق (تقييمهم st مؤقت ويُعاد اشتقاقه من التاريخ). D.HERO يضمّ الكل ليبقى أي حفظ قديم سليماً. */
D.HEROES_OLD = [
  { id: 'qutuz',    n: 'قطز',                 t: 'سيف الدين قطز · عين جالوت',        cls: 'inf', unlock: 1,  st: 3, sk: { n: 'ثبات عين جالوت',   k: 'def',    base: .06, per: .03 } },
  { id: 'nurdin',   n: 'نور الدين زنكي',      t: 'مؤسس جبهة الشام',                  cls: 'arc', unlock: 3,  st: 3, sk: { n: 'توحيد الجبهة',     k: 'atk',    base: .06, per: .03 } },
  { id: 'baybars',  n: 'الظاهر بيبرس',        t: 'سلطان المماليك',                   cls: 'cav', unlock: 5,  st: 3, sk: { n: 'الكرّة الخاطفة',   k: 'atk',    base: .06, per: .03 } },
  { id: 'abdrahman',n: 'عبد الرحمن الداخل',   t: 'صقر قريش · قرطبة',                 cls: 'cav', unlock: 7,  st: 3, sk: { n: 'ثبات الأندلس',     k: 'hp',     base: .06, per: .03 } },
  { id: 'tashfin',  n: 'يوسف بن تاشفين',      t: 'أمير المرابطين · الزلاقة',          cls: 'inf', unlock: 9,  st: 3, sk: { n: 'صمود الزلاقة',     k: 'def',    base: .06, per: .03 } },
  { id: 'alp',      n: 'ألب أرسلان',          t: 'سلطان السلاجقة · ملاذكرد',          cls: 'arc', unlock: 11, st: 3, sk: { n: 'سهام ملاذكرد',     k: 'volley', base: .10, per: .05 } },
  { id: 'salah',    n: 'صلاح الدين الأيوبي',  t: 'سلطان مصر والشام · حطين',           cls: 'cav', unlock: 13, st: 3, sk: { n: 'كمين حطين',        k: 'atk',    base: .08, per: .04 } },
  { id: 'mansur',   n: 'المنصور بن أبي عامر', t: 'حاجب قرطبة · الصوائف',              cls: 'inf', unlock: 15, st: 3, sk: { n: 'الصوائف',          k: 'loot',   base: .10, per: .05 } },
  { id: 'qalawun',  n: 'قلاوون',              t: 'سلطان المماليك · فتح المرقب',       cls: 'sie', unlock: 17, st: 3, sk: { n: 'حصار المرقب',      k: 'atk',    base: .06, per: .03 } },
  { id: 'khalil',   n: 'الأشرف خليل',         t: 'سلطان المماليك · فتح عكا',          cls: 'sie', unlock: 19, st: 3, sk: { n: 'مجانيق عكا',       k: 'volley', base: .10, per: .05 } },
  { id: 'shirkuh',  n: 'أسد الدين شيركوه',    t: 'قائد جيوش نور الدين',              cls: 'inf', unlock: 21, st: 3, sk: { n: 'حصون مصر',         k: 'hp',     base: .06, per: .03 } },
  { id: 'imad',     n: 'عماد الدين زنكي',     t: 'أتابك الموصل · فتح الرها',          cls: 'cav', unlock: 23, st: 3, sk: { n: 'فتح الرها',        k: 'atk',    base: .06, per: .03 } },
  { id: 'ayyub',    n: 'الصالح نجم الدين أيوب', t: 'سلطان مصر · دمياط',               cls: 'inf', unlock: 25, st: 3, sk: { n: 'مراكز دمياط',      k: 'saved',  base: .06, per: .03 } },
  { id: 'mehmed',   n: 'محمد الفاتح',         t: 'سلطان العثمانيين · القسطنطينية',    cls: 'sie', unlock: 27, st: 3, sk: { n: 'مدافع القسطنطينية', k: 'atk',   base: .08, per: .04 } },
  { id: 'tughril',  n: 'طغرل بك',             t: 'مؤسس دولة السلاجقة',               cls: 'cav', unlock: 29, st: 3, sk: { n: 'مؤسس السلاجقة',    k: 'hp',     base: .06, per: .03 } },
  { id: 'malikshah',n: 'ملكشاه',              t: 'سلطان السلاجقة',                   cls: 'arc', unlock: 30, st: 3, sk: { n: 'عصر ملكشاه',       k: 'atk',    base: .08, per: .04 } },
];
D.HERO = Object.fromEntries(D.HEROES.concat(D.HEROES_OLD).map(h => [h.id, h]));
D.SKILL_TXT = { atk: 'هجوم', def: 'دفاع', hp: 'صحة', volley: 'هجوم مرحلة الرمي', loot: 'غنيمة الغزو', saved: 'نسبة الجرحى من الخسائر' };
D.heroSlots = hall => 1 + (hall >= 6 ? 1 : 0) + (hall >= 12 ? 1 : 0) + (hall >= 18 ? 1 : 0) + (hall >= 24 ? 1 : 0);   // خمس خانات (قرار 35)
D.heroStars = h => h.st;                                              // نجوم ثابتة لكل بطل (وزن تاريخي)، ليست من المستوى
D.heroCap = lv => Math.round(D.marchCap(lv) * .12);                  // سعة إضافية للجيش المقاد، تنمو مع منحنى سعة القلعة
D.heroLvBonus = lv => .008 * lv;                                      // ‎+٠٫٨٪ لكل مستوى لجنود فئته
D.skillVal = h => h.sk.base + h.sk.per * (D.heroStars(h) - 1);
D.heroUpCost = lv => 6 + 4 * lv;                                      // ميداليات البطل للارتقاء من lv إلى lv+1
D.HERO_START_MEDALS = 10;
D.campMedals = lv => 3 * lv;                                          // لكل بطل في الغزوة الفائزة

/* =====================================================================
   البحوث (دار العلوم) — ثلاثة فروع، بحث واحد في كل مرة. كل الأرقام «مؤقت».
   مستوى البحث ≤ ١٠، ويحتاج دار علوم بمستوى ٣ × مستوى البحث.
   ===================================================================== */
D.TECH_MAX = 10;
D.TECH_ACAD_PER = 3;
D.TECHS = [
  { id: 'atk',   br: 'war',  n: 'فنون الهجوم',      ic: '⚔️', per: .02, d: 'هجوم كل الجنود' },
  { id: 'def',   br: 'war',  n: 'التحصين',          ic: '🛡️', per: .02, d: 'دفاع كل الجنود' },
  { id: 'hp',    br: 'war',  n: 'العتاد',           ic: '🧥', per: .02, d: 'صحة كل الجنود' },
  { id: 'cap',   br: 'war',  n: 'التعبئة',          ic: '🚩', per: .04, d: 'سعة الجيش في الغزو' },
  { id: 'food',  br: 'eco',  n: 'الزراعة المتقدمة', ic: '🌾', per: .04, d: 'إنتاج الطعام', res: 'food' },
  { id: 'wood',  br: 'eco',  n: 'قطع الأخشاب',      ic: '🪵', per: .04, d: 'إنتاج الخشب', res: 'wood' },
  { id: 'stone', br: 'eco',  n: 'التعدين',          ic: '🪨', per: .04, d: 'إنتاج الحجر', res: 'stone' },
  { id: 'gold',  br: 'eco',  n: 'ضبط السكّة',       ic: '🪙', per: .04, d: 'سعر البيع في السفينة', res: 'gold' },
  { id: 'store', br: 'civ',  n: 'فنون الحفظ',       ic: '📦', per: .01, d: 'نسبة المحمي في المخزن (سقف ٨٠٪)' },
  { id: 'build', br: 'civ',  n: 'العمارة',          ic: '🏗️', per: .02, d: 'تقصير زمن البناء (سقف ٢٥٪)' },
  { id: 'train', br: 'civ',  n: 'التدريب السريع',   ic: '🥁', per: .03, d: 'تسريع تدريب الجنود' },
  { id: 'heal',  br: 'civ',  n: 'الطب',             ic: '⚕️', per: .05, d: 'سعة المستشفى وسرعة العلاج' },
];
D.TECH = Object.fromEntries(D.TECHS.map(t => [t.id, t]));
D.BRANCH = { war: 'الحرب', eco: 'الاقتصاد', civ: 'المدينة' };
D.techCost = (id, l) => { const H = D.baseCost(Math.min(D.MAXL, l * D.TECH_ACAD_PER)); return { food: Math.round(H * .3), wood: Math.round(H * .3), gold: Math.round(H * .4 * D.GOLD_K) }; };
D.techSecs = l => Math.round(600 * Math.pow(1.6, l - 1));

/* ---------- السحب اليومي المجاني (يعدّل «لا سحب» في القرار 37 فقط) ----------
   ثلاث سحبات مجانية كل يوم، لا تتراكم، ولا تُشترى بمال حقيقي ولا بأي مورد. كل الأرقام «مؤقت». */
D.DRAWS_PER_DAY = 3;
D.DRAW_AHEAD = 6;                  // قائد يُفتح خلال ٦ مستويات قلعة قادمة يمكن أن ينضم مبكراً
D.DRAW_ODDS = { recruit: .08, big: .22 };   // الباقي (٧٠٪) ميداليات عادية
D.DRAW_PITY = 20;                  // بعد ٢٠ سحبة بلا انضمام، التالية تضمنه إن وُجد قائد مؤهل
D.drawMedals = (cl, big) => (4 + cl) * (big ? 3 : 1);
D.DUP_MEDALS = 30;                 // عند بلوغ مستوى القلعة لقائد انضمّ مبكراً تتحوّل «نسخته المكرّرة» إلى ميداليات له

/* =====================================================================
   حملة المدن الثماني (كل رقم هنا «مؤقت» حتى يعتمده أحمد)
   السنوات والأسماء تاريخية؛ الأرقام للتوازن فقط.
   ===================================================================== */
D.CITY_BASE = 100;                                  // رقم الهدف للمدينة i هو 100 + i + 1 (المعسكرات 1..5)
D.CITY_ATTEMPTS = 3;                                // محاولات الحملة اليومية (منفصلة عن المعسكرات)
D.TERR = {                                          // أثر الأرض: تعديل هجوم جنودك (att) ودفاع حاميتها (def)
  valley:     { n: 'وادٍ ونهر',        att: {},                        def: {} },
  hill:       { n: 'قلعة على تل',      att: { cav: -.12 },             def: { arc: .12 } },
  delta:      { n: 'دلتا وساحل',       att: { cav: -.08, sie: -.35 },             def: {} },
  rock:       { n: 'صخر وخندق ماء',    att: { cav: -.10, sie: -.10 },  def: {} },
  peninsula:  { n: 'شبه جزيرة وميناء', att: { cav: -.05 },             def: {} },
  mountain:   { n: 'حرف جبل',          att: { cav: -.10, sie: -.10 },  def: { arc: .10 } },
  openvalley: { n: 'سهل مفتوح',        att: { cav: .08 },              def: {} },
  peninsula2: { n: 'شبه جزيرة وثلاثة أسوار', att: { cav: -.05 },       def: {} },
};
/* id, الاسم، السنة، مستوى القلعة المطلوب، نسبة قوة الحامية إلى جيش مرجعي (r)، التركيبة، شكل التحصين، قائد الحامية */
D.CITIES = [
  { id: 'qurtuba',  n: 'قرطبة',        yr: '١٣٨هـ / ٧٥٦م',           lv: 8,  r: .621, mix: { inf: .65, arc: .25, cav: .1 },  walls: 1, towers: 3,  gates: 1, moat: 0, terr: 'valley',     cmd: { n: 'عبد الرحمن الداخل', cls: 'cav' },
    brk: { sie: 1 }, full: .20, dvol: 0,   key: 'حاميتها مشاة: رماة مع قليل من العجلات لكسر السور، والفرسان وحدهم أضعف الخيارات',
    t: 'سور لبن على أساس سور روماني قديم، وبوابة واحدة عند القنطرة.' },
  { id: 'manzikert',n: 'ملاذكرد',      yr: '٤٦٣هـ / ١٠٧١م',          lv: 8,  r: .443, mix: { arc: .6, cav: .2, inf: .2 }, walls: 0, towers: 2,  gates: 1, moat: 0, terr: 'hill',       cmd: { n: 'ألب أرسلان', cls: 'arc' },
    brk: {}, full: 1, dvol: .9,        key: 'حامية رماة على تل: الفرسان تدهسهم، والمشاة الكثيرة تخسر تحت المطر',
    t: 'قلعة على تل بلا سور مدينة، ورماة على مرتفع فوق السهل.' },
  { id: 'damietta', n: 'دمياط',        yr: '٦١٥ إلى ٦١٨هـ / ١٢١٨ إلى ١٢٢١م', lv: 8, r: .592, mix: { cav: .5, inf: .3, arc: .2 }, walls: 1, towers: 3,  gates: 2, moat: 0, terr: 'delta',      cmd: { n: 'الكامل محمد', cls: 'inf' },
    brk: { sie: 1 }, full: .20, dvol: 0,  key: 'فرسان الحامية يصدّهم المشاة، وطين الدلتا يعطّل العجلات',
    t: 'سور ساحلي وسلسلة بين برجين في النيل.' },
  { id: 'edessa',   n: 'الرها',        yr: '٥٣٩هـ / ١١٤٤م',          lv: 13, r: .498, mix: { inf: .55, arc: .25, cav: .2 }, walls: 1, towers: 6,  gates: 2, moat: 1, terr: 'rock',       cmd: { n: 'عماد الدين زنكي', cls: 'cav' },
    brk: { inf: 1 }, full: .45, dvol: .3,  key: 'النقب تحت البرج عمل المشاة، والخندق يصدّ العجلات',
    t: 'سور عالٍ وخندق ماء وقلعتان داخليتان. العجلات هنا أضعف أثراً على السور.' },
  { id: 'acre',     n: 'عكا',          yr: '٦٩٠هـ / ١٢٩١م',          lv: 15, r: .455, mix: { inf: .4, cav: .35, arc: .25 }, walls: 2, towers: 12, gates: 1, moat: 1, terr: 'peninsula',  cmd: { n: 'الأشرف خليل', cls: 'sie' },
    brk: { sie: .6, inf: .4 }, full: .40, dvol: .4, key: 'سوران وخندق: مشاة تحمل الجيش، والرماة وحدهم أضعف الخيارات',
    t: 'سوران مزدوجان وخندق واثنا عشر برجاً وميناء.' },
  { id: 'marqab',   n: 'المرقب',       yr: '٦٨٤هـ / ١٢٨٥م',          lv: 17, r: .468, mix: { arc: .55, inf: .3, cav: .15 }, walls: 1, towers: 5,  gates: 1, moat: 0, terr: 'mountain',   cmd: { n: 'سيف الدين قلاوون', cls: 'sie' },
    brk: { arc: 1 }, full: .40, dvol: .4, key: 'الممر الوحيد يُفتح بإسكات من على الحرف: الرماة، والعجلات معطّلة',
    t: 'حصن على حرف صخرة بمدخل منحدر واحد: الفرسان والعجلات تتعطل.' },
  { id: 'antioch',  n: 'أنطاكية',      yr: '٦٦٦هـ / ١٢٦٨م',          lv: 20, r: .568, mix: { cav: .45, arc: .3, inf: .25 }, walls: 1, towers: 8,  gates: 2, moat: 0, terr: 'openvalley', cmd: { n: 'الظاهر بيبرس', cls: 'cav' },
    brk: { cav: 1 }, full: .35, dvol: 0, key: 'سور طويل تكسره الفرسان قبل أن تجتمع الحامية، والعجلات أسوأ خيار',
    t: 'سور طويل على نهر العاصي وحامية قليلة، والسهل مفتوح للفرسان.' },
  { id: 'constantinople', n: 'القسطنطينية', yr: '٨٥٧هـ / ١٤٥٣م',    lv: 25, r: .406, mix: { arc: .35, inf: .35, cav: .3 }, walls: 3, towers: 10, gates: 3, moat: 1, terr: 'peninsula2', cmd: { n: 'محمد الفاتح', cls: 'sie' },
    brk: { sie: 1 }, full: .35, dvol: .5, key: 'ثلاثة أسوار: جيش مركّب من الأصناف كلها مع عجلات، والرماة وحدهم أضعف الخيارات',
    t: 'ثلاثة أسوار وخندق وسلسلة تغلق القرن الذهبي. العجلات هي المفتاح.' },
];
D.CITY = Object.fromEntries(D.CITIES.map((c, i) => (c.i = i, c.tg = D.CITY_BASE + i + 1, [c.id, c])));
D.isCity = tg => tg > D.CITY_BASE;
D.cityOf = tg => D.CITIES[tg - D.CITY_BASE - 1];
D.CMD_BONUS = .15;                                                    // قائد الحامية: هجوم ودفاع فئته
/* قوة التحصين: كل سور ٨٪، كل برج ١٫٥٪، الخندق ٦٪، وكل بوابة أقل من ثلاث ٢٪ (ضيق المدخل) */
D.cityFort = c => Math.min(.6, .08 * c.walls + .015 * c.towers + (c.moat ? .06 : 0) + .02 * (3 - c.gates));
/* العجلات تحيّد جزءاً من أثر الأسوار: حصة قوتها في الجيش ٢٠٪ تكفي لأقصى أثر، والخندق يخفّضه (مؤقت) */
D.SIEGE_FULL_SHARE = .2;
/* كل مدينة لها «كاسر الأسوار» الخاص بها (c.brk): الوزن × حصة القوة، وحصة c.full تكفي لأقصى أثر */
D.breakShare = (c, shares) => Object.entries(c.brk).reduce((a, [u, w]) => a + w * (shares[u] || 0), 0);
D.siegeNeutral = (c, bs) => Math.min(1, bs / c.full) * (c.moat ? .5 : .8);
/* جيش مرجعي: سعة الغزو الكاملة بأعلى مرتبة متاحة وتركيبة ٤٠/٣٠/٣٠ بلا قادة ولا بحوث */
D.refPower = cl => { let t = 1; for (let i = 1; i <= D.TIERS; i++) if (cl >= D.TIER_NEED[i]) t = i;
  const cap = D.marchCap(cl) + D.heroCap(cl), mix = { inf: .4, arc: .3, cav: .3 };
  return Object.entries(mix).reduce((a, [u, f]) => a + Math.round(cap * f) * D.stat(u, t).pow, 0); };
D.CITY_R_MUL = 1;                                                  // معايرة: الجيش المجهّز يحتاج نحو ٦٠–٧٥٪ من السعة الكاملة (مؤقت)
D.cityRaw = c => D.refPower(c.lv) * c.r * D.CITY_R_MUL;
D.cityComp = c => { let t = 1; for (let i = 1; i <= D.TIERS; i++) if (c.lv >= D.TIER_NEED[i]) t = i; const tot = D.cityRaw(c), out = {};
  for (const [u, f] of Object.entries(c.mix)) out[D.key(u, t)] = Math.max(1, Math.round(tot * f / D.stat(u, t).pow)); return out; };
D.cityLoot = c => { const p = Math.round(D.cityRaw(c) * .6), l = { food: p, wood: p, stone: Math.round(p * .5) }; l.gold = Math.round(p * .3); return l; };
D.cityFirst = c => { const l = D.cityLoot(c), r = {}; for (const k in l) r[k] = l[k] * 4; return { res: r, medals: 4 * c.lv }; };   // أول فوز: غنيمة ×٤ + ميداليات لكل قائد
D.cityRepeatMedals = c => Math.round(1.5 * c.lv);

/* =====================================================================
   الأحداث (كل رقم «مؤقت»). قانون اللاعب المجاني: كل مكافأة موارد أو ميداليات بطل تُكسب باللعب،
   والنقاط لا تُباع، ولا يوجد شيء حصري القوة. ما يفوتك يضيع منه نصيب الموارد فقط.
   ===================================================================== */
D.EV_WEEK = 7;                                       // أيام الأسبوع (بساعة اللعبة)
/* ---------- الأحداث الثمانية (الخطوة ٣) — كل الأرقام «مؤقت» ----------
   حدث لكل يوم (٢٤ ساعة)، دورة من ٨ أيام، ١٢ جولة كل جولة ساعتان. سقف النقاط ٦٠٬٠٠٠ «مؤقت».
   السلّم عند ٥٪ و١٠٪ و٢٥٪ و٤٠٪ و١٠٠٪ من السقف. جوائز الترتيب لا تُصرف إلا لمن بلغ السقف. المنافسون محاكون «مؤقت». */
D.EVT = [
  { id: 'build',    n: 'أسبوع العمران... يوم العمران', t: 'كل بناء ينتهي يعطيك نقاطاً.',             box: 'build' },
  { id: 'research', n: 'التحدي الناري',                 t: 'كل بحث ينتهي يعطيك نقاطاً. جوائزه ميداليات للأبطال.', box: 'research' },
  { id: 'train',    n: 'يوم التجنيد',                   t: 'تدريب أي جندي يعطيك نقاطاً.',               box: 'train' },
  { id: 'heroes',   n: 'يوم القادة',                    t: 'ترقية القادة واستدعاؤهم يعطيك نقاطاً.',     box: 'heroes' },
  { id: 'cav',      n: 'يوم الفرسان',                   t: 'تدريب الفرسان يعطيك نقاطاً مضاعفة.',        box: 'cav' },
  { id: 'arc',      n: 'يوم الرماة',                    t: 'تدريب الرماة يعطيك نقاطاً مضاعفة.',         box: 'arc' },
  { id: 'inf',      n: 'يوم المشاة',                    t: 'تدريب المشاة يعطيك نقاطاً مضاعفة.',         box: 'inf' },
  { id: 'sie',      n: 'يوم العجلات',                   t: 'تدريب العجلات يعطيك نقاطاً مضاعفة.',        box: 'sie' },
];
D.EVT[0].n = 'يوم العمران';
D.EVT_CAP = 60000;                                                     // مؤقت
D.EVT_TIERS = [.05, .10, .25, .40, 1];
D.EVT_ROUNDS = 12;                                                     // كل جولة ساعتان
D.EVP = { build: to => 150 * to, research: to => 600 * to, train: 8, cls: 16, hero: lv => 400 * lv, draw: 500 };   // نقاط الفعل الواحد
D.EVT_RW = [                                                           // لكل درجة: ساعات إنتاج، حديد صلب، شظايا (والصندوق عند الدرجة الأخيرة)
  { h: 2, steel: 0, shards: 0 }, { h: 3, steel: 30, shards: 0, medals: 4 }, { h: 4, steel: 80, shards: 5 },
  { h: 6, steel: 150, shards: 15, medals: 8 }, { h: 8, steel: 300, shards: 40, medals: 16, box: true }];
D.EVT_BOX_LV = 10;                                                     // مستوى القطعة من صندوق الحدث (المصدر يحدد البداية)
D.EVT_RANK = [{ max: 1, steel: 500, shards: 60, gold: 300 }, { max: 3, steel: 300, shards: 40, gold: 180 }, { max: 10, steel: 150, shards: 20, gold: 80 }, { max: 20, steel: 60, shards: 8, gold: 30 }];
D.EVT_RIVALS = 20;
D.RIVAL_NAMES = ['سيف الدين', 'ابن رشد', 'ذو النون', 'أبو بكر الرازي', 'شجر الدر', 'ابن النفيس', 'قلاوون', 'ابن خلدون', 'الإدريسي', 'بيبرس', 'ابن الهيثم', 'المنصور', 'الزهراوي', 'الخوارزمي', 'ابن بطوطة', 'الكندي', 'البيروني', 'ابن سينا', 'الفارابي', 'ابن جبير'];
D.hash01 = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7 + 1.7) * 43758.5453; return x - Math.floor(x); };
D.rivalFrac = (ev, i) => .12 + 1.08 * D.hash01(ev * 31 + 7, i);          // حصة المنافس من السقف في نهاية اليوم (قد تتجاوز ١)
D.MARKET_OFFERS = 6;                                                   // عروض تجار السوق المحاكون «مؤقت»
D.EV_PTS = { build: 10, tech: 15, trainPer10: 1, hero: 8, camp: 12, city: 25, siege: 40, ecoPerHour: 1 };   // نقاط الفعل الواحد قبل المضاعفة
/* حصار تاريخي: ثلاثة أيام في كل أسبوع ثالث، محاولتان في اليوم، وتكبر الحامية مع مستوى قلعتك لتناسب الجميع */
D.SIEGE_EVERY = 3; D.SIEGE_DAYS = 3; D.SIEGE_ATTEMPTS = 2; D.SIEGE_BASE = 200;
D.EV_SIEGES = [
  { id: 'ammuriya', n: 'عمورية', yr: '٢٢٣هـ / ٨٣٨م', r: .50, mix: { inf: .45, arc: .3, cav: .25 }, walls: 2, towers: 8, gates: 2, moat: 0, terr: 'valley', cmd: { n: 'المعتصم', cls: 'cav' },
    brk: { sie: 1 }, full: .25, dvol: .3, key: 'سور مزدوج وحامية متوازنة: عجلات مع مشاة', t: 'سوران وثمانية أبراج في سهل مفتوح.' },
  { id: 'krak', n: 'حصن الأكراد', yr: '٦٦٩هـ / ١٢٧١م', r: .50, mix: { arc: .5, inf: .3, cav: .2 }, walls: 1, towers: 6, gates: 1, moat: 0, terr: 'mountain', cmd: { n: 'الظاهر بيبرس', cls: 'arc' },
    brk: { arc: 1 }, full: .40, dvol: .5, key: 'حصن جبلي بمدخل واحد: الرماة يفتحون الطريق', t: 'حصن على جبل بمنحدر واحد.' },
  { id: 'tripoli', n: 'طرابلس', yr: '٦٨٨هـ / ١٢٨٩م', r: .50, mix: { inf: .5, cav: .3, arc: .2 }, walls: 1, towers: 9, gates: 2, moat: 1, terr: 'peninsula', cmd: { n: 'سيف الدين قلاوون', cls: 'sie' },
    brk: { sie: .5, inf: .5 }, full: .40, dvol: .2, key: 'خندق وأبراج كثيرة: عجلات ومشاة معاً', t: 'مدينة على شبه جزيرة يحميها خندق وتسعة أبراج.' },
];
D.evSiegeAt = (week, lv) => { const t = D.EV_SIEGES[Math.floor(week / D.SIEGE_EVERY) % D.EV_SIEGES.length], i = D.EV_SIEGES.indexOf(t), c = { ...t };
  c.lv = Math.max(8, lv); c.i = 100 + i; c.tg = D.SIEGE_BASE + 1 + i; c.id = 'ev' + week + t.id; c.ev = true; return c; };
D.isCity = tg => tg > D.CITY_BASE;
D.cityOf = tg => tg > D.SIEGE_BASE ? D.EVC : D.CITIES[tg - D.CITY_BASE - 1];
D.EVC = null;                                                           // يضبطها المحرك: حصار الحدث الحالي

/* =====================================================================
   المتجر — قانون اللاعب المجاني: لا يُباع إلا ما لا يغيّر القوة أو سرعة التقدم أو الوصول،
   ولا شيء عشوائي. العملة «الدينار الذهبي» تُكسب مجاناً باللعب (قطرة بطيئة)، وشراؤها بالمال غير مفعّل في هذه النسخة.
   كل رقم «مؤقت».
   ===================================================================== */
D.SHOP_ALLOWED = ['look', 'frame', 'title', 'autocollect'];     // الأنواع المسموحة فقط؛ أي نوع آخر يُرفض في الاختبار
D.SHOP = [
  { id: 'look_autumn', kind: 'look', n: 'أرض الخريف', price: 300, tint: 'rgba(200,120,40,.20)', t: 'تلوّن أرض المدينة بدفء الخريف.' },
  { id: 'look_snow',   kind: 'look', n: 'أرض الثلج',  price: 300, tint: 'rgba(225,238,255,.30)', t: 'غطاء ثلجي على الأرض.' },
  { id: 'look_dusk',   kind: 'look', n: 'أرض الغروب', price: 300, tint: 'rgba(120,60,160,.22)', t: 'أرض بلون الغروب.' },
  { id: 'look_sand',   kind: 'look', n: 'أرض الصحراء', price: 300, tint: 'rgba(235,195,110,.26)', t: 'رمال دافئة.' },
  { id: 'frame_gold',  kind: 'frame', n: 'إطار ذهبي',  price: 150, color: '#f1c75a', t: 'إطار لصور القادة.' },
  { id: 'frame_azure', kind: 'frame', n: 'إطار لازوردي', price: 150, color: '#59b4ff', t: 'إطار لصور القادة.' },
  { id: 'frame_crimson', kind: 'frame', n: 'إطار قرمزي', price: 150, color: '#ff6b6b', t: 'إطار لصور القادة.' },
  { id: 'title_fatih',  kind: 'title', n: 'لقب: الفاتح',        price: 200, text: 'الفاتح', t: 'لقب يظهر تحت اسمك.' },
  { id: 'title_thughur', kind: 'title', n: 'لقب: حارس الثغور', price: 200, text: 'حارس الثغور', t: 'لقب يظهر تحت اسمك.' },
  { id: 'title_amir',   kind: 'title', n: 'لقب: أمير القلعة',   price: 200, text: 'أمير القلعة', t: 'لقب يظهر تحت اسمك.' },
  { id: 'steward',     kind: 'autocollect', n: 'الوكيل', price: 600, t: 'يجمع ما أنتجته مبانيك عند فتح اللعبة. لا يزيد الإنتاج ولا يسرّع شيئاً، فالمخزن يحفظ إنتاجك على أي حال.' },
];
D.SHOPI = Object.fromEntries(D.SHOP.map(x => [x.id, x]));
D.SHOP_DAILY_OFF = .2;                                         // خصم على صنف واحد يتبدّل كل يوم (أصناف مظهرية فقط)
/* قطرة الدنانير المجانية: تُكسب باللعب فقط.
   لماذا هذه الأرقام (قرار ٢٠٢٦-١٢-١٩، بعد ملاحظة أن ٣١٠ دنانير في ١٢ أسبوعاً تعني مظهراً واحداً كل ثلاثة أشهر):
   الهدف أن يشعر اللاعب المجاني أن المظاهر في المتناول، لا أن تُرى فقط.
   - أرخص صنف ١٥٠ (إطار) ويصله اللاعب في الأسبوع الأول: ١٠٠ عند البدء + ٥٠ لإكمال المهام.
   - مظهر الأرض (٣٠٠) خلال ستة أسابيع على الأكثر من لعب خفيف.
   - الوكيل (٦٠٠) خلال عشرين أسبوعاً على الأكثر؛ وهو راحة لا قوة.
   - الكتالوج كله (٢٨٥٠) خلال سنة على الأكثر من لعب خفيف؛ لا حاجة لدفع أي شيء ليبلغه.
   - لا يزال الدفع (حين يُفعَّل) يختصر الوقت فقط، فلا يشتري قوة ولا سرعة تقدم.
   - المكافأة الأسبوعية تتطلب بلوغ أول عتبة في حدث الأسبوع (٣٠ نقطة)، فلا تُجمع بالخمول.
   يفحص test/shop.test.js هذه الوتيرة، فإن غيّر أحدٌ الأرقام دون مراجعة هذا التعليل فشل الاختبار. */
D.DINAR_FREE = { city: 20, siege: 20, milestone6: 30, objectives: 50, weekly: 25 };
D.DINAR_START = 100;
/* ما لن يُباع أبداً (يُفحص في الاختبار أن لا صنف يطابقه) */
D.NEVER_SOLD = ['troops', 'resources', 'speedup', 'builder', 'slot', 'hero', 'medals', 'draw', 'points', 'shield', 'power', 'queue', 'random'];

/* =====================================================================
   التحالف والعرش (نسخة محلية: التحالفات الأخرى وأعضاؤها محاكاة حتى يُفعَّل Firebase بإذن أحمد).
   قانون اللاعب المجاني: الانضمام والإنشاء مجاني، والمساعدة والعرش بلا أي سعر أو خدمة مدفوعة،
   والجوائز موارد وميداليات ولقب مظهري فقط. كل رقم «مؤقت».
   ===================================================================== */
D.AL = { MIN_CASTLE: 5, MAX_MEMBERS: 30, MIN_PTS: 30, HELP_PCT: .01, HELP_MAX: 10, CREATE_COST: 0, BOT_PER_NEW: 2 };
D.AL_BOTS = [
  { id: 'hurras', n: 'حرس الثغور',   members: 24, base: 520 },
  { id: 'jund',   n: 'جند حلب',      members: 18, base: 380 },
  { id: 'marqab', n: 'فرسان المرقب', members: 27, base: 610 },
  { id: 'ribat',  n: 'رباط الشام',   members: 12, base: 220 },
];
D.AL_BOT = Object.fromEntries(D.AL_BOTS.map(b => [b.id, b]));
D.THRONE_HOURS = [24, 12, 6, 3];                         // مكافأة الموارد بساعات إنتاج، حسب المرتبة الأولى إلى الرابعة
D.THRONE_MEDALS = [12, 6, 3, 0];                         // ميداليات لكل قائد × ceil(قلعة/٦)
D.THRONE_TITLE = { id: 'title_throne', kind: 'title', n: 'لقب: حامي العرش', text: 'حامي العرش', t: 'يُكسب بالفوز بالعرش فقط.' };
D.SHOPI[D.THRONE_TITLE.id] = D.THRONE_TITLE;              // يُستعمل للتجهيز، وليس في قائمة D.SHOP فلا يُشترى
D.alHash = (a, b) => { let h = 2166136261; for (const c of String(a) + '|' + b) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
/* مجموع نقاط تحالف محاكى في أسبوع w، وfrac نسبة مرور الأسبوع (٠..١) */
D.alBotScore = (id, w, frac) => { const b = D.AL_BOT[id]; return b.base * (.8 + .4 * D.alHash(id, w)) * Math.min(1, Math.max(0, frac)); };
