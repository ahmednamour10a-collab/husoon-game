# Art order for the v2 loader

Everything here is read by the loader in `v2/ui.js` (`ART`). Filenames are exact. Put building and ground files in `v2/assets/city/` and hero files in `v2/assets/heroes/`, then run `python3 v2/tools/art-manifest.py`. Technical spec (sizes, anchors) is in `v2/assets/README.md`; the short form is repeated on each line.

**Total: 99 files** (80 building sprites, 1 scaffold, 2 ground tiles, 16 hero thumbnails). Nothing else is read yet.

## Art direction (applies to every building, scaffold and ground file)

**STATUS: REVISED DRAFT (2026-12-19), checked against 15 store screenshots and 9 map screenshots of the reference games. It becomes final only when the user approves it (Gate 0). Section 12 lists every change from the first draft; the per-file evidence ledger is in `ART-RESEARCH.md`. Nothing is generated.**

**Decision (2026-12-19, replaces the earlier direction; basis in `ART-RESEARCH.md`).** Husoon is a **fortress city, not a palace**. Five of the seven reference games converge on one look (sand, gold, turquoise domes, ornament) and one reviewer already reads it as a fantasy palace. Husoon's campaign cities are real fortresses (Marqab, Acre, Edessa, Antioch, Constantinople), and the game is called Husoon, "fortresses". So the look is **heavy Levantine and Mediterranean stone masonry: thick walls, towers, crenellations, arched gates, courtyards**. Ornament is earned late and stays small. Gold is a tier-5 highlight only. Nothing in the sources forced this; it is a choice made to look different from the other five and to fit the game's own cities. The screenshots confirmed the convergence on sight: cream stone, teal tile and gold domes appear even on the military wall pieces of the Arabic-themed games.

### 1. Camera and canvas (fixed by the loader, do not change)
- Isometric 2:1 (camera about 30 degrees above the horizon). The building is seen from the south-east: the left face and the front-left face are lit, the right face is in shade. Light comes from the top-left.
- Canvas 512x512 transparent PNG. Footprint diamond 384x192 centred on x=256 with its bottom corner at y=448. Castle footprint 512x256. Wall 512x256 canvas, base line y=224.
- The reference games' in-game views look steeper than 2:1 by eye (more roof and courtyard visible) and use a perspective camera. The loader fixes 2:1, so the building must make its roof planes large and clear; that is the one thing to compensate for.
- **No cast shadow and no ground in the sprite.** The game draws the shadow itself under the sprite (a loader change made before the first image arrives; `README.md` is updated with it). The building stands on nothing: its base meets the footprint diamond and ends there.

### 2. Rendering
- Hand-painted game illustration. Soft shaded volumes with a faint brush texture, slightly stylised: thick walls, wide towers, large roofs, a little bigger and simpler than real life. Not a photo, not a cartoon, not pixel art, not 3D render.
- **No black outline.** Edges are defined by value: the shaded face is a clear step darker than the lit face. A thin darker tone of the building's own colour may rim the silhouette.
- Value structure, always: lit face (lightest), front face (mid), shaded face (darkest), roof (a separate mid-dark mass). Three steps, readable in greyscale.

### 3. Palette (hex values are the target; stay within a few percent)
- Limestone: lit `#F0E4C6`, mid `#CDBB92`, shade `#76686A` (the shade leans cool, not brown).
- Dark basalt, for foundations and the black courses from tier 3: `#4F4B4C`.
- Mudbrick `#9A6A44`, timber `#5F4128`, reed thatch `#8E7B3C`.
- Roof tile terracotta `#B65A3C`; flat roofs are limestone.
- One accent per building, by function, used on cloth, banners, doors and small tile only:
  - military (barracks, range, stable, workshop, wall, castle banner): red `#A33A2D`
  - economy (farm, lumber, quarry, mint, storehouse, houses): olive green `#5E7F3E`
  - civic (market, academy, hospital, hall of heroes): turquoise `#2E9C9A`
- Deep indigo `#2F4468` for cloth and awnings where a second colour is needed.
- Gold `#D6AE45`: tier 5 only, finials and banner tips and door trim, never large surfaces.
- Ground (average colour of the ground tile): dry steppe `#B5A375`; roads and flagstone `#D2C9B8`. Olive scrub `#7C8450` is for vegetation props only, never the ground base. Mediterranean dry, not lush green.
- **Separation from the ground (measured, WCAG luminance ratio against the ground `#B5A375`):** limestone lit 1.96, limestone mid **1.31**, limestone shade 2.14, basalt 3.46, mudbrick 1.87, terracotta roof 1.87, timber 3.72, thatch 1.68, road 1.51. The first draft had ground `#C8A66E` with limestone mid `#C9B58C` (1.15) and mudbrick `#B88A56` (1.34): the building would have melted into the ground. No single ground colour separates every face (the best flat ground I could find scored 1.24 at its worst face), so separation is made of three things together: this palette, a thin darker rim on every sprite, and the code-drawn contact shadow under the footprint. Mid faces at 1.31 are the weakest and depend on the rim and the shadow.
- Overall mood: warm midday light, cool shade. Saturation moderate. No neon, no purple.

### 4. Materials by tier (the same building growing)
| Tier | Levels | Material and form |
|---|---|---|
| 1 | 1-6 | Timber frame, mudbrick, reed thatch or flat mud roof, wooden palisade. Low, plain, one door. |
| 2 | 7-12 | Rough fieldstone lower walls, timber upper storey, terracotta tile roofs, a stone gate. |
| 3 | 13-18 | Cut limestone in even courses, flat crenellated parapets, round-arched doors and windows, tile roofs, basalt foundation. |
| 4 | 19-24 | Banded masonry (alternating light limestone and dark basalt courses), carved arched windows, projecting parapets on corbels, towers. First turquoise tile. Small domes only on civic buildings. |
| 5 | 25-30 | Monumental: banded stone, deep carved portal, tall towers, courtyard, banners, small gold finials. Still a stone fortress, not a palace. |

Domes: only on academy, hospital, market, hall of heroes and the tier-5 castle hall. Never on houses, farms, military or industry.
**No mosques, minarets, crescents, calligraphy or any religious building or symbol anywhere**, in line with the project rule. Where an older line below says "mosque-dome" or "minaret hint", drop it.

### 5. Tier growth rules
- Same footprint every tier. The building must be recognised from its tier-1 shape: each building keeps one landmark in the same place across all five tiers (farm: field and silo; lumber: log stack and saw frame; quarry: rock face and crane; barracks: long hall and spear rack; stable: open stalls and hay; mint: chimney and furnace; academy: tall window hall; hospital: courtyard; market: awnings; hall of heroes: banner pole; castle: central tower).
- A new tier keeps the old tier's shape and adds to it. Do not redesign.
- **Height, measured as where the highest point of the sprite sits on the 512-px canvas (y from the top), provisional, adjust at Gate 2.** Castle (tower rising from the footprint centre, y=320): tier 1 peak at about y=150, tier 2 y=115, tier 3 y=80, tier 4 y=50, tier 5 y=24. Other buildings (footprint 384x192, centre y=352): tier 1 peak at about y=230, tier 2 y=200, tier 3 y=160, tier 4 y=110, tier 5 y=60. Nothing above y=24. *(The first draft measured height from the footprint's bottom corner, which put a tier-1 roof level with the back corner of the diamond, almost flat. Caught while writing the first prompt, 2026-12-19.)*

### 5b. The wall ring (decision)
The Challenge of Kings city views and the Revenge of Sultans courtyard show the wall as the city's silhouette: a long crenellated wall of plain warm stone with towers, ornament kept small. Husoon follows that, using what already exists. **Checked in the code:** the game already draws a rectangular perimeter wall with four corner towers (`drawPerimeter` in `ui.js`, in flat code colours) and only the gate piece is a sprite (`bld_wall_tN`, 5 files, already in the list). **Decision: no extra wall sprites.** Tiling diamond-footprint segments onto the game's rectangular layout would fight the layout. Instead, when Gate 1 passes, the code-drawn perimeter is restyled from this direction (palette above, lighter crenellated coping, darker base course, tower caps in the tier's roof tone, tier look from the materials table). I decide whether sprite segments are worth adding only after seeing the restyled ring in the game. The wall body is plain: no teal, no ornament; the tier shows in material and in the gate.

### 6. Phone detail budget
- Buildings are drawn about 150 screen-pixels wide (castle 250), so a 512-px sprite is shown at roughly 40 percent or less.
- Build each from at most five big masses at tiers 1 and 2 and at most seven at tiers 4 and 5 (for example base, tower, hall, roof, one prop; the Revenge of Sultans gatehouse reads clearly with about six). Horizontal bands (tile or dark courses) are allowed when at least 16 px tall on the canvas. Doors and windows are simple dark shapes at least 12 px on the canvas. No brick-by-brick texture finer than 8-px courses. At most two small props.
- **Acceptance test for every file:** shrink it to 128 px wide next to the tier-1 sprite of the same building. If the building cannot be named and the tier cannot be told apart, it fails.

### 7. Never
- No text, letters, numbers, calligraphy, signs, UI or logos. No people (a few distant pixels at most). No animals except a horse in the stable.
- No game names, no brand names and no "in the style of" in any prompt. Do not copy any existing game's building or castle.
- No fantasy: no glowing, no dragons, no impossible floating parts.
- **No effects painted into a sprite**: no fire, smoke, arrows, sparks, glow or rubble. In the references these cover the structure (Clash of Kings, Conquerors 2, Sparta). Effects are drawn by the game over a clean sprite.
- **No real national flags, no faces or photographs, no mosque, minaret, crescent or other religious symbol.** Three reference promos use real flags and one shows a mosque complex.
- No stacked costume parts on one building (dragon over castle): one building, one look.

### 8. Background and delivery
- Generate each building on a flat pure magenta background `#FF00FF`, nothing else in the frame. A keying step (`v2/tools/art-key.py`, written when the first image arrives) removes the magenta, trims the fringe, and places the sprite on the 512x512 canvas on its anchor. Deliver PNG, sRGB.

### 9. Prompt: the style block (paste verbatim at the start of every prompt, then add the one-line building description from the list)
> Hand-painted isometric game sprite of a medieval Levantine fortress-city building. Isometric 2:1 view, camera about 30 degrees above the horizon, seen from the south-east, light from the top-left so the left faces are lit and the right faces are in shade. Soft painted shading with faint brush texture, slightly stylised chunky proportions, thick walls, wide towers, large roofs. No outlines. Three clear value steps: lit face, front face, shaded face. Limestone masonry in horizontal courses (colours: lit #F0E4C6, mid #CDBB92, shade #76686A), terracotta roof tiles #B65A3C, timber #5F4128, one accent colour only. Warm midday light, cool shadows. No cast shadow, no ground, no people, no text, no symbols. One building, centred, standing on a diamond footprint, on a flat pure magenta #FF00FF background.

Add after the block: the tier material from section 4, the accent colour for the building's function, and the line from the list.
Consistency: once the Gate 1 image is approved, attach it as a style reference to every later prompt if the tool allows, and generate a whole tier of one building in one sitting.

### 10. Not covered here
- Hero thumbnails (items 20-24 and 41-51 and the rest of the sixteen). A portrait style is a separate decision and is made before Phase C. The old "painted semi-realistic" line in those items stands until then.
- The campaign map art (see `docs/reference/campaign-map-study.md`); it needs loader hooks first and is not in this order.
- Troop formations on the drill field, workers and effects: drawn by the game in code, not in sprites (a Revenge of Sultans courtyard shows the idea: blocks of tiny soldiers on a paved circle).

### 11. Lines of the list that conflict with this direction (the direction wins; revise these lines before their phase starts)
Domes or ornament on non-civic buildings, mosque or minaret mentions, and gold before tier 5, by item number: 68 (castle t4 "gold-trimmed banner", domed turret caps), 73 (mint t4 "furnace dome"), 74 (houses t4 "mosque-dome"), 90 (houses t5 "dome, minaret hint"), 93 (stable t5 "gilded gate", marble), 88 and 89 (quarry and mint t5 gold). Tier-1 and tier-2 lines already fit.

### 12. What the screenshots changed (against the first draft)
1. **Palette contrast: changed by measurement, prompted by the screenshots.** Looking at how the references keep buildings off the ground (dark brick bases against pale courtyards in Revenge of Sultans, green lawns around grey stone in Challenge of Kings), I computed my own palette against my own ground and it failed (limestone mid 1.15, mudbrick 1.34 against the ground). Fixed: new values in section 3 and an acceptance test on the city screen at Gate 1.
2. **Wall: my first research note was wrong, and the screenshots only raised the question.** I wrote that Husoon's wall is a single gate piece. The code already draws a perimeter ring. Decision in 5b: restyle the ring in code, add no sprites.
3. **Detail budget loosened a little** (five masses became up to seven at tiers 4 and 5, bands allowed): the Revenge of Sultans gatehouse and the Challenge of Kings towers show that banded, arched towers stay legible. The Sparta frames show the opposite limit, so the cap stays.
4. **Effects and flags: new "Never" lines** (section 7), from the Clash of Kings, Conquerors 2 and Sparta frames.
5. **Not changed, although the screenshots tested it:** fortress rather than palace (confirmed); domes only on civic buildings and the tier-5 castle hall; no people in sprites (the references fill the city with workers, which Husoon will do in code); isometric 2:1 camera (fixed by the loader; the steeper reference camera is noted, not copied); the tier ladder (no tier ladder exists on any of the seven store pages, so it stays my decision from first principles).
6. **Not decided here:** hero portraits (separate decision before Phase C).

## How to work down the list
Do the numbered files in order. Stop at the gates and wait for approval before continuing.
- **Permanent rule (from the user, 2026-12-19): every image is generated from my own prompt written for that exact file, never from a brief written on the user's side.** One prompt file per image in `v2/assets/prompts/<filename>.md` (full direction, tier override, composition in percentages, separate negative prompt), complete enough to paste without anything added. No image is generated until its prompt file exists, and files are done in the gated order below. The first one is `prompts/bld_castle_t1.md`.
- **Gate 0 (this direction):** the user approves the art direction above, in writing, before any image is made. Nothing has been generated.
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
9. `ground_grass.png` — seamless grass and packed earth tile, dry warm green-tan with average colour `#B5A375`, subtle dirt patches and small stones, low contrast (no patch lighter or darker than about 15 percent), no shadows and no large features so it can tile across the whole base. [256x256, seamless]
10. `ground_stone.png` — seamless worn flagstone/cobble tile in warm sand-grey for the roads, average colour `#D2C9B8`, no large features. [256x256, seamless]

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


## Known generator constraint (measured on castle t1, attempts A and B)

- The generator draws a tower taller than the spec: sprite width:height is about 1.2 against the spec's 1.7, and it crowds the tower tip toward the top edge of the frame (top margin 12 to 16 percent). Fitting by width (`--fit-foot 512`) lands the top at y=20 (A) and y=0 (B), where the spec says about y=150 for castle t1. That leaves no headroom for t2 to t5.
- Rule from now on: tiered buildings are fitted by height with `art-key.py --fit-top Y` (castle t1 Y=150; other buildings per section 5). The bottom corner stays at (256,448); the foot comes out narrower than the footprint (castle t1: 357 px of 512 for A, 339 for B). That is accepted: a tier-1 fort standing inside its plot is the intended growth story. Do not re-prompt to fix proportions.
- Prompt files may keep asking for the tower to sit low in the frame, but the pipeline does not depend on it.
