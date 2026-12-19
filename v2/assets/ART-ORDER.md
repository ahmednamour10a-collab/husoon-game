# Art order for the v2 loader

Everything here is read by the loader in `v2/ui.js` (`ART`). Filenames are exact. Put building and ground files in `v2/assets/city/` and hero files in `v2/assets/heroes/`, then run `python3 v2/tools/art-manifest.py`. Technical spec (sizes, anchors) is in `v2/assets/README.md`; the short form is repeated on each line.

**Total: 99 files** (80 building sprites, 1 scaffold, 2 ground tiles, 16 hero thumbnails). Nothing else is read yet.

## Art direction (applies to every file)
- Painted, semi-realistic, slightly stylised (not cartoon, not photo). Isometric 2:1 camera, light from the top-left, soft shadow to the bottom-right baked in.
- Architecture is historical and mixed by region: Andalusi, Seljuk, Ayyubid and Mamluk. Sandstone, whitewashed plaster, red clay roof tiles, turquoise and blue tile accents, bronze and gold only as a highlight on the higher tiers.
- Warm daylight palette, one accent per building. No text, no numbers, no UI, no people larger than a few pixels. Transparent background (PNG), sRGB.
- Tiers must read as the same building growing: same footprint, same silhouette idea, richer and taller each tier. A player must recognise the building at a glance from the tier-1 shape.
- Building footprint: isometric diamond 384x192 centred at x=256 with its bottom corner at y=448 on a 512x512 canvas. Leave about 64 px of margin below for shadow. Castle footprint is 512x256. Wall is a 512x256 canvas with the base line at y=224.

## How to work down the list
Do the numbered files in order. Stop at the two gates and wait for approval before continuing.
- **Gate 1 (style lock):** items 1-2 only. If the look is wrong, nothing else is made.
- **Gate 2 (tier ladder check):** after item 19 (all of tier 1, the scaffold and the ground), check that tier 1 looks like one family on the city screen before making higher tiers.
- Higher tiers are needed later: tier 2 from about castle level 7 (first weeks), tier 3 from level 13, tier 4 from level 19 (a month or more in), tier 5 from level 25 (months in). The loader falls back to the nearest lower tier that exists, so the game never shows a hole.

## List

### Gate 1: style lock
1. `bld_castle_t1.png` — القلعة (the keep: central tower with four corner turrets), levels 1-6: small timber-and-mudbrick keep with a single tower and a wooden palisade. [512x512, footprint 512x256]
2. `bld_farm_t1.png` — المزرعة (farm: field plots with a farmhouse and granary), levels 1-6: a mudbrick hut with a small wheat patch and a thatched granary. [512x512, footprint 384x192]

### Phase A: what the first hour shows (rest of tier 1 that the first objectives touch, plus construction and ground)
3. `bld_houses_t1.png` — البيوت (houses: a cluster of homes), levels 1-6: three small mudbrick houses with flat roofs and a drying line. [512x512, footprint 384x192]
4. `bld_lumber_t1.png` — الحطّاب (lumber camp: sawing and stacked logs), levels 1-6: tent and lean-to with a small stack of logs and a chopping block. [512x512, footprint 384x192]
5. `bld_quarry_t1.png` — المحجر (quarry: cut stone and a crane), levels 1-6: small rock face with a few worked blocks and a wooden sledge. [512x512, footprint 384x192]
6. `bld_wall_t1.png` — السور (the gate piece of the wall: a gatehouse set in a stretch of wall), levels 1-6: wooden palisade gate with a rough timber gatehouse. [512x256 canvas, base line y=224]
7. `bld_barracks_t1.png` — الثكنة (barracks: infantry training hall with spear racks), levels 1-6: timber barracks with a training dummy and spear rack. [512x512, footprint 384x192]
8. `fx_scaffold.png` — construction overlay: wooden scaffolding, ropes, planks and a pile of bricks around an empty diamond; it is drawn over a building while it is being upgraded and alone on an empty plot being built. [512x512, footprint 384x192, bottom corner y=448; transparent in the middle so the building shows through]
9. `ground_grass.png` — seamless grass and packed earth tile, dry warm green, subtle dirt patches and small stones, no shadows and no large features so it can tile across the whole base. [256x256, seamless]
10. `ground_stone.png` — seamless worn flagstone/cobble tile in warm sand-grey for the roads, no large features. [256x256, seamless]

### Phase B: remaining tier 1 (Gate 2 after the last line of this phase)
11. `bld_mint_t1.png` — دار السكّة (mint: a counting house with a furnace and coin stacks), levels 1-6: small clay furnace hut with a table and a single chest. [512x512, footprint 384x192]
12. `bld_range_t1.png` — ميدان الرماية (archery range: targets and a shooting gallery), levels 1-6: open field with two straw targets and a wooden shed. [512x512, footprint 384x192]
13. `bld_stable_t1.png` — الإسطبل (stable: horse stalls with hay), levels 1-6: timber shed with two stalls, hay bales and a hitching post. [512x512, footprint 384x192]
14. `bld_workshop_t1.png` — ورشة العجلات (siege workshop: catapult and ram frames under construction), levels 1-6: open yard with a half-built wooden ram and tools. [512x512, footprint 384x192]
15. `bld_hospital_t1.png` — المستشفى (hospital: a healing house with herb garden), levels 1-6: tent-like clinic with a few cots and a herb patch. [512x512, footprint 384x192]
16. `bld_storehouse_t1.png` — المخزن (storehouse: warehouse with crates, barrels, and sacks), levels 1-6: timber shed with a few crates and barrels outside. [512x512, footprint 384x192]
17. `bld_market_t1.png` — السوق (market: stalls, awnings, and a merchant courtyard), levels 1-6: a few cloth-awning stalls and a table of goods. [512x512, footprint 384x192]
18. `bld_academy_t1.png` — دار العلوم (academy: a scholarly hall with a library and observatory), levels 1-6: small hall with a few books on a stand and a desk under an awning. [512x512, footprint 384x192]
19. `bld_heroes_t1.png` — دار الأبطال (hall of heroes: a banner hall with statues and weapon displays), levels 1-6: modest hall with two banners and a weapon rack. [512x512, footprint 384x192]

### Phase C: the first five hero thumbnails (they appear in the first days) then tier 2
20. `thumb_qutuz.png` — قطز: face portrait, Mamluk commander, lamellar armour, steel helmet, stern. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
21. `thumb_nurdin.png` — نور الدين زنكي: face portrait, Zengid emir, turban and mail, calm and austere, bow at the shoulder. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
22. `thumb_baybars.png` — الظاهر بيبرس: face portrait, Mamluk sultan, red tunic over mail, mace, hard stare. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
23. `thumb_abdrahman.png` — عبد الرحمن الداخل: face portrait, Andalusian emir, white turban and cloak, dignified, gold trim. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
24. `thumb_tashfin.png` — يوسف بن تاشفين: face portrait, Almoravid chief, indigo veil (litham) and shield, desert tones. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
25. `bld_castle_t2.png` — القلعة (the keep: central tower with four corner turrets), levels 7-12: stone lower storeys, tiled red roof, four small corner turrets. [512x512, footprint 512x256]
26. `bld_wall_t2.png` — السور (the gate piece of the wall: a gatehouse set in a stretch of wall), levels 7-12: low stone wall with a stone gate arch and one watch post. [512x256 canvas, base line y=224]
27. `bld_farm_t2.png` — المزرعة (farm: field plots with a farmhouse and granary), levels 7-12: farmhouse with tiled roof, fenced wheat rows, a well. [512x512, footprint 384x192]
28. `bld_lumber_t2.png` — الحطّاب (lumber camp: sawing and stacked logs), levels 7-12: timber hut with a saw pit and larger log stacks. [512x512, footprint 384x192]
29. `bld_quarry_t2.png` — المحجر (quarry: cut stone and a crane), levels 7-12: terraced cutting with block piles and a wooden crane. [512x512, footprint 384x192]
30. `bld_mint_t2.png` — دار السكّة (mint: a counting house with a furnace and coin stacks), levels 7-12: stone mint house with a chimney and a barred window. [512x512, footprint 384x192]
31. `bld_houses_t2.png` — البيوت (houses: a cluster of homes), levels 7-12: a cluster of stone-and-plaster houses with red tile roofs. [512x512, footprint 384x192]
32. `bld_barracks_t2.png` — الثكنة (barracks: infantry training hall with spear racks), levels 7-12: stone barracks with a drill yard and shield stand. [512x512, footprint 384x192]
33. `bld_range_t2.png` — ميدان الرماية (archery range: targets and a shooting gallery), levels 7-12: covered shooting gallery with target butts and a bow rack. [512x512, footprint 384x192]
34. `bld_stable_t2.png` — الإسطبل (stable: horse stalls with hay), levels 7-12: stone stable with five stalls, a paddock fence. [512x512, footprint 384x192]
35. `bld_workshop_t2.png` — ورشة العجلات (siege workshop: catapult and ram frames under construction), levels 7-12: timber workshop with a small catapult frame and a crane. [512x512, footprint 384x192]
36. `bld_hospital_t2.png` — المستشفى (hospital: a healing house with herb garden), levels 7-12: stone infirmary with a small courtyard and herb beds. [512x512, footprint 384x192]
37. `bld_storehouse_t2.png` — المخزن (storehouse: warehouse with crates, barrels, and sacks), levels 7-12: stone warehouse with a barred door and stacked sacks. [512x512, footprint 384x192]
38. `bld_market_t2.png` — السوق (market: stalls, awnings, and a merchant courtyard), levels 7-12: small bazaar with stalls and a pottery stack. [512x512, footprint 384x192]
39. `bld_academy_t2.png` — دار العلوم (academy: a scholarly hall with a library and observatory), levels 7-12: stone madrasa room with a small dome and a window arch. [512x512, footprint 384x192]
40. `bld_heroes_t2.png` — دار الأبطال (hall of heroes: a banner hall with statues and weapon displays), levels 7-12: stone hall with an arched entrance, banners, a small shield wall. [512x512, footprint 384x192]

### Phase D: other eleven hero thumbnails
41. `thumb_alp.png` — ألب أرسلان: face portrait, Seljuk sultan, long moustache, pointed helmet, bow and quiver. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
42. `thumb_salah.png` — صلاح الدين الأيوبي: face portrait, Ayyubid sultan, green and gold cloak over mail, thoughtful, short beard. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
43. `thumb_mansur.png` — المنصور بن أبي عامر: face portrait, Andalusian vizier-general, ornate turban, cloak, shrewd. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
44. `thumb_qalawun.png` — قلاوون: face portrait, Mamluk sultan, gold-trimmed robe, white turban, mature. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
45. `thumb_khalil.png` — الأشرف خليل: face portrait, young Mamluk sultan, rich blue robe, sword, proud. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
46. `thumb_shirkuh.png` — أسد الدين شيركوه: face portrait, Zengid general, heavy-set, mail and helmet, weathered. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
47. `thumb_imad.png` — عماد الدين زنكي: face portrait, Zengid atabeg, dark mail, green banner behind, resolute. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
48. `thumb_ayyub.png` — الصالح نجم الدين أيوب: face portrait, Ayyubid sultan, ornate turban, ill and determined, royal robe. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
49. `thumb_mehmed.png` — محمد الفاتح: face portrait, young Ottoman sultan, tall white turban, red caftan, intense. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
50. `thumb_tughril.png` — طغرل بك: face portrait, Seljuk founder, fur-trimmed cap, mail, steppe horseman look. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
51. `thumb_malikshah.png` — ملكشاه: face portrait, Seljuk sultan, jewelled turban, bow, regal. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]

### Phase E: tier 3
52. `bld_castle_t3.png` — القلعة (the keep: central tower with four corner turrets), levels 13-18: full stone keep, crenellated parapets, a banner on the main tower. [512x512, footprint 512x256]
53. `bld_wall_t3.png` — السور (the gate piece of the wall: a gatehouse set in a stretch of wall), levels 13-18: high stone curtain with two flanking towers and an iron-banded gate. [512x256 canvas, base line y=224]
54. `bld_farm_t3.png` — المزرعة (farm: field plots with a farmhouse and granary), levels 13-18: larger farmhouse, barn, irrigated rows, a waterwheel. [512x512, footprint 384x192]
55. `bld_lumber_t3.png` — الحطّاب (lumber camp: sawing and stacked logs), levels 13-18: sawmill shed with a water-driven saw and log yard. [512x512, footprint 384x192]
56. `bld_quarry_t3.png` — المحجر (quarry: cut stone and a crane), levels 13-18: deep quarry cut with a treadwheel crane and a stone workshop. [512x512, footprint 384x192]
57. `bld_mint_t3.png` — دار السكّة (mint: a counting house with a furnace and coin stacks), levels 13-18: two-storey mint with an arched doorway and stacked coin chests. [512x512, footprint 384x192]
58. `bld_houses_t3.png` — البيوت (houses: a cluster of homes), levels 13-18: two-storey houses with balconies and a small shared courtyard. [512x512, footprint 384x192]
59. `bld_barracks_t3.png` — الثكنة (barracks: infantry training hall with spear racks), levels 13-18: larger hall with towers, banners, weapon racks and a yard. [512x512, footprint 384x192]
60. `bld_range_t3.png` — ميدان الرماية (archery range: targets and a shooting gallery), levels 13-18: stone gallery with a tower for observation and many targets. [512x512, footprint 384x192]
61. `bld_stable_t3.png` — الإسطبل (stable: horse stalls with hay), levels 13-18: long stable with a riding yard, saddle racks, a hayloft. [512x512, footprint 384x192]
62. `bld_workshop_t3.png` — ورشة العجلات (siege workshop: catapult and ram frames under construction), levels 13-18: larger workshop with a trebuchet frame and wheel stacks. [512x512, footprint 384x192]
63. `bld_hospital_t3.png` — المستشفى (hospital: a healing house with herb garden), levels 13-18: hospital with arcaded wards, a fountain and a garden. [512x512, footprint 384x192]
64. `bld_storehouse_t3.png` — المخزن (storehouse: warehouse with crates, barrels, and sacks), levels 13-18: two-storey warehouse with a loading crane and many crates. [512x512, footprint 384x192]
65. `bld_market_t3.png` — السوق (market: stalls, awnings, and a merchant courtyard), levels 13-18: covered market lane with striped awnings and a scale. [512x512, footprint 384x192]
66. `bld_academy_t3.png` — دار العلوم (academy: a scholarly hall with a library and observatory), levels 13-18: madrasa with courtyard, arches, bookshelves seen through windows. [512x512, footprint 384x192]
67. `bld_heroes_t3.png` — دار الأبطال (hall of heroes: a banner hall with statues and weapon displays), levels 13-18: hall with columns, heroic banners, a courtyard of standards. [512x512, footprint 384x192]

### Phase F: tier 4
68. `bld_castle_t4.png` — القلعة (the keep: central tower with four corner turrets), levels 19-24: taller keep with arched gatehouse, small domed turret caps, gold-trimmed banner. [512x512, footprint 512x256]
69. `bld_wall_t4.png` — السور (the gate piece of the wall: a gatehouse set in a stretch of wall), levels 19-24: thick wall with machicolated towers, a pointed gate arch, banners. [512x256 canvas, base line y=224]
70. `bld_farm_t4.png` — المزرعة (farm: field plots with a farmhouse and granary), levels 19-24: walled farmstead with a big barn, orchard, a noria wheel. [512x512, footprint 384x192]
71. `bld_lumber_t4.png` — الحطّاب (lumber camp: sawing and stacked logs), levels 19-24: two-storey mill with covered log racks and a pond. [512x512, footprint 384x192]
72. `bld_quarry_t4.png` — المحجر (quarry: cut stone and a crane), levels 19-24: tall terraces, rail-sled tracks, carved block stacks, a covered workshop. [512x512, footprint 384x192]
73. `bld_mint_t4.png` — دار السكّة (mint: a counting house with a furnace and coin stacks), levels 19-24: courtyard mint with a furnace dome, guards' post, silver-gold glints. [512x512, footprint 384x192]
74. `bld_houses_t4.png` — البيوت (houses: a cluster of homes), levels 19-24: dense quarter with arched passages, a small mosque-dome, rooftop terraces. [512x512, footprint 384x192]
75. `bld_barracks_t4.png` — الثكنة (barracks: infantry training hall with spear racks), levels 19-24: fortified barracks with crenellations, arched gate, armoury wing. [512x512, footprint 384x192]
76. `bld_range_t4.png` — ميدان الرماية (archery range: targets and a shooting gallery), levels 19-24: ornate gallery with arched colonnade, painted targets, banners. [512x512, footprint 384x192]
77. `bld_stable_t4.png` — الإسطبل (stable: horse stalls with hay), levels 19-24: arched stable block with a courtyard, trough fountain, banners. [512x512, footprint 384x192]
78. `bld_workshop_t4.png` — ورشة العجلات (siege workshop: catapult and ram frames under construction), levels 19-24: stone workshop with a tall trebuchet, forge, and big wheels. [512x512, footprint 384x192]
79. `bld_hospital_t4.png` — المستشفى (hospital: a healing house with herb garden), levels 19-24: bimaristan-style courtyard hospital with a central fountain and domed hall. [512x512, footprint 384x192]
80. `bld_storehouse_t4.png` — المخزن (storehouse: warehouse with crates, barrels, and sacks), levels 19-24: fortified depot with a strong door, guards' post, big stacks. [512x512, footprint 384x192]
81. `bld_market_t4.png` — السوق (market: stalls, awnings, and a merchant courtyard), levels 19-24: caravanserai-style market with arcades, camels, and fountain. [512x512, footprint 384x192]
82. `bld_academy_t4.png` — دار العلوم (academy: a scholarly hall with a library and observatory), levels 19-24: grand madrasa: iwan arch, domed library, a tiny observatory. [512x512, footprint 384x192]
83. `bld_heroes_t4.png` — دار الأبطال (hall of heroes: a banner hall with statues and weapon displays), levels 19-24: grand hall with iwan entrance, bronze doors, many banners. [512x512, footprint 384x192]

### Phase G: tier 5 (last; only reached in the late game)
84. `bld_castle_t5.png` — القلعة (the keep: central tower with four corner turrets), levels 25-30: grand citadel: layered towers, domed hall, gilded finials, great banner, small courtyard garden. [512x512, footprint 512x256]
85. `bld_wall_t5.png` — السور (the gate piece of the wall: a gatehouse set in a stretch of wall), levels 25-30: monumental double gate with tall towers, carved gate arch, gilded gate fittings. [512x256 canvas, base line y=224]
86. `bld_farm_t5.png` — المزرعة (farm: field plots with a farmhouse and granary), levels 25-30: grand estate farm: vaulted granary, orchard terraces, water channels, many sheaves. [512x512, footprint 384x192]
87. `bld_lumber_t5.png` — الحطّاب (lumber camp: sawing and stacked logs), levels 25-30: great timber hall mill, big waterwheel, tall neatly stacked cedar logs. [512x512, footprint 384x192]
88. `bld_quarry_t5.png` — المحجر (quarry: cut stone and a crane), levels 25-30: vast quarry with a grand crane, carved columns waiting on rollers, gold-lit stone dust. [512x512, footprint 384x192]
89. `bld_mint_t5.png` — دار السكّة (mint: a counting house with a furnace and coin stacks), levels 25-30: grand treasury-mint: domed hall, ornate door, towers of gold coins in sight. [512x512, footprint 384x192]
90. `bld_houses_t5.png` — البيوت (houses: a cluster of homes), levels 25-30: grand residential quarter: courtyard houses with fountains, dome, minaret hint, garden trees. [512x512, footprint 384x192]
91. `bld_barracks_t5.png` — الثكنة (barracks: infantry training hall with spear racks), levels 25-30: imperial barracks: grand gate, towers, parade ground, gilded standards. [512x512, footprint 384x192]
92. `bld_range_t5.png` — ميدان الرماية (archery range: targets and a shooting gallery), levels 25-30: grand archery hall: tiered colonnade, tower, gilded targets, quivers on display. [512x512, footprint 384x192]
93. `bld_stable_t5.png` — الإسطبل (stable: horse stalls with hay), levels 25-30: royal stables: marble troughs, many arched stalls, gilded gate, a mounted statue. [512x512, footprint 384x192]
94. `bld_workshop_t5.png` — ورشة العجلات (siege workshop: catapult and ram frames under construction), levels 25-30: great siege arsenal: finished giant trebuchet, covered assembly halls, iron-banded wheels. [512x512, footprint 384x192]
95. `bld_hospital_t5.png` — المستشفى (hospital: a healing house with herb garden), levels 25-30: grand bimaristan: domed halls, tiled courtyard, fountains, lush herb garden. [512x512, footprint 384x192]
96. `bld_storehouse_t5.png` — المخزن (storehouse: warehouse with crates, barrels, and sacks), levels 25-30: grand state depot: vaulted halls, huge stacks, iron-bound gate, gilded lock detail. [512x512, footprint 384x192]
97. `bld_market_t5.png` — السوق (market: stalls, awnings, and a merchant courtyard), levels 25-30: grand bazaar: domed covered lanes, rich silks, a courtyard fountain, lanterns. [512x512, footprint 384x192]
98. `bld_academy_t5.png` — دار العلوم (academy: a scholarly hall with a library and observatory), levels 25-30: monumental academy: iwan portals, tall dome, observatory tower, tiled geometric patterns, garden courtyard. [512x512, footprint 384x192]
99. `bld_heroes_t5.png` — دار الأبطال (hall of heroes: a banner hall with statues and weapon displays), levels 25-30: majestic hall of heroes: tall domed rotunda, gilded doors, statues of horsemen, rows of standards. [512x512, footprint 384x192]

## Not in this order (specified, not read yet)
- `ground_water.png` (256x256 seamless): reserved for the later map.
- `heroes/full_<id>.png` (1024x1365 cut-out portraits for the 16 heroes): specified in `assets/README.md`, the loader does not read them yet.
- Cosmetic shop skins and castle skins: need rendering hooks first.
