# ثغور الممالك v2 — الحلقة الأساسية (فرع v2-core-loop)

نسخة جديدة من الصفر، لا تلمس `www/game.html` ولا الموقع الحي.

## التشغيل
```
cd v2 && python3 -m http.server 8765      # ثم افتح http://localhost:8765/?debug=1
```
- `?fresh=1` يبدأ حفظاً جديداً. `?speed=60` يسرّع الزمن (للاختبار). `?debug=1` يكشف `E` و`D` في الكونسول.

## الملفات
- `data.js`: كل الأرقام والمعادلات (علامة «مؤقت» على كل ما لا مصدر له).
- `engine.js`: المحرك بلا واجهة (بناء، موارد، تدريب، معركة، غزو، غارات، حفظ).
- `ui.js` + `style.css` + `index.html`: المدينة والألواح.
- `test/`: `node test/engine.test.js` و`node test/wounded.test.js` و`node test/pacing-bot.js 30`.

## ما يعمل في هذه الدفعة
المباني الستة عشر وقطع المدينة الثلاث والعشرون، عمّال البناء (٢ ثم ٣ عند القلعة ٨ و٤ عند ٢٠)، الموارد الأربعة بإنتاج وتخزين ١٠ ساعات،
حماية المخزن، الغارات، التدريب (أربع عائلات × خمس مراتب)، المستشفى والجرحى، السوق، معركة المراحل، مسيّرة واحدة إلى معسكر قطاع الطرق.

## ما لا يعمل بعد
الأبطال، البحوث، المدن الثماني والأسوار في المعركة، الأونلاين والتحالفات، الأحداث، الدفع، التعليمات التفصيلية.


## الأبطال والبحوث (الدفعة الثانية)
- `D.HEROES`: ١٦ قائداً تاريخياً يُفتحون بمستوى القلعة (١، ٣، ٥ … ٣٠)، بلا سحب. ميداليات البطل من الغزوات الفائزة. مستوى البطل ≤ مستوى دار الأبطال. الفرقة (١–٥ خانات) ترافق كل غزوة.
- `D.TECHS`: ١٢ بحثاً في دار العلوم (حرب/اقتصاد/مدينة)، بحث واحد في كل مرة.
- اختبارات: `node test/heroes.test.js`, `node test/research.test.js`.

## Art hook
`ui.js` has an `ART` loader: painted sprites in `assets/` replace the code-drawn buildings, scaffold, ground and hero thumbnails when present, and fall back silently when absent. Spec (names, sizes, anchors): `assets/README.md`.

## Campaign (eight cities)
`D.CITIES` in `data.js` (all numbers provisional): Qurtuba, Manzikert, Damietta (castle 8), Edessa 13, Acre 15, Marqab 17, Antioch 20, Constantinople 25. Garrison = a share of a reference full-size army at the unlock level, strengthened by walls/towers/moat/choke gates (`D.cityFort`), terrain (`D.TERR`) and a garrison commander. Siege units cancel part of the wall bonus (less behind a moat). First win: 4× loot + hero medals; repeats daily for the base loot. Own 3 attempts/day, separate from bandit camps. Tests: `test/campaign.test.js`; balance probe: `node test/campaign-calibration.js`.

### Campaign balance tools
`node test/campaign-matrix.js .8` (five stock armies per city), `campaign-feel.js` (best mix per city), `campaign-fit.js .6` (refits each city's `r` so its best army needs 60% of a full march). Base combat: each class hunts the class it counters; enemy infantry screens cavalry from the units behind it; siege is weak against troops (`D.SIEGE_FIELD`).

## Events
`D.THEMES` (4 weekly themes, ×3 points on the theme's category), `D.EV_MILES` (6 milestones, auto-paid, resources + hero medals only), `D.EV_SIEGES` (historic siege: 3 days every 3rd week, 2 attempts/day, garrison scales to the player's castle). Free-player law: points are earned only by play, nothing is sold or exclusive, a missed week costs only that week's resource/medal chests. Tests: `test/events.test.js`, `test/events-siege.test.js`. Weeks count in game time (`S.clock`); alignment to a server calendar comes with the online layer.

## Shop (design + in-game currency only)
`D.SHOP`: cosmetic ground looks, hero-portrait frames, titles, plus one tap-saving convenience (the Steward: auto-collect on open, identical output to a manual collect). Currency `S.dinar` is earned by play (`D.DINAR_FREE`; the pacing reasoning is written next to it in `data.js` and enforced by `test/shop.test.js`: first 150-dinar item in week 1, a 300 look by week 6, the Steward by week 20, the whole catalog within about a year of light play; the weekly dinars need the first event milestone, so idling earns nothing); buying dinars with money is not implemented. `D.SHOP_ALLOWED` and `D.NEVER_SOLD` are enforced by `test/shop.test.js`: no item may carry power, speed, access, slots, draws, points, or randomness. Dropped for the law: a build queue (idle builders = faster progress).

## Alliance and throne (local simulation)
`D.AL`, `D.AL_BOTS`, `D.THRONE_*` and the engine's `alJoin/alCreate/alHelp/alInfo/alSync`. Four alliances race for the throne each week (three simulated, one is yours); contribution points come from the same play actions as events. A contributor (30+ points) gets production hours and hero medals by rank; rank 1 also earns the cosmetic title «حامي العرش» (not purchasable). Help on a build shortens it by 1% per helping member, capped at 10%, once per build. Joining and creating are free (castle 5). The other alliances and members are simulated; no network code exists. A Firebase adapter replaces the simulated standings later, with the owner's permission. Tests: `test/alliance.test.js`.

## الروابط

- اللعبة على الويب: https://ahmednamour10a-collab.github.io/thughur-al-mamalik/
- ملفات APK: https://github.com/ahmednamour10a-collab/thughur-al-mamalik/releases
