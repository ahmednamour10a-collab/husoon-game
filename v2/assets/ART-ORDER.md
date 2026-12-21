# Art order for the v2 loader

Everything here is read by the loader in `v2/ui.js` (`ART`). Filenames are exact. Put building and ground files in `v2/assets/city/` and hero files in `v2/assets/heroes/`, then run `python3 v2/tools/art-manifest.py`. Technical spec (sizes, anchors) is in `v2/assets/README.md`; the short form is repeated on each line.

**Total: 38 files, plus 5 optional variants** (16 building sprites, 1 scaffold, 5 castle map variants, 16 hero thumbnails). Rewritten 2026-12-20 under the fixed-shape rule: the old 99-file tier ladder is gone. One of the 38 already exists (`map_castle_t1.png`, staged, not read by the loader).

## Art direction (applies to every building, scaffold and ground file)

**STATUS: REVISED DRAFT (2026-12-19), updated 2026-12-20 for the fixed-shape rule (sections 4, 5, 5b, 11 and the whole list below are new). Checked against 15 store screenshots and 9 map screenshots of the reference games. It becomes final only when the user approves it (Gate 0). Section 12 lists every change from the first draft; the per-file evidence ledger is in `ART-RESEARCH.md`. Nothing is generated.**

**Decision (2026-12-19, replaces the earlier direction; basis in `ART-RESEARCH.md`).** Husoon is a **fortress city, not a palace**. Five of the seven reference games converge on one look (sand, gold, turquoise domes, ornament) and one reviewer already reads it as a fantasy palace. Husoon's campaign cities are real fortresses (Marqab, Acre, Edessa, Antioch, Constantinople), and the game is called Husoon, "fortresses". So the look is **heavy Levantine and Mediterranean stone masonry: thick walls, towers, crenellations, arched gates, courtyards**. Luxury (decided 2026-12-20, Ahmed asked for a richer look): banded cream-and-honey masonry, carved corbels and frieze, moulded arches, a little teal glazed tile, deep terracotta. Gold is a rank colour: small gilded metal only (finials, banner fringe, door studs, straps) on the castle and the hall of heroes, under 3 percent of the area; every other building has no gold. Nothing in the sources forced this; it is a choice made to look different from the other five and to fit the game's own cities. The screenshots confirmed the convergence on sight: cream stone, teal tile and gold domes appear even on the military wall pieces of the Arabic-themed games.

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
- Gold `#D6AE45` (2026-12-20): castle and hall of heroes only (interior), small gilded metal, never a surface; map castle t5 as before. Honey stone `#C99B66`, teal glaze `#2F8F8A` (small bands only), deep roof `#A94B30` are added to the palette.
- Ground (average colour of the ground tile): dry steppe `#B5A375`; roads and flagstone `#D2C9B8`. Olive scrub `#7C8450` is for vegetation props only, never the ground base. Mediterranean dry, not lush green.
- **Separation from the ground (measured, WCAG luminance ratio against the ground `#B5A375`):** limestone lit 1.96, limestone mid **1.31**, limestone shade 2.14, basalt 3.46, mudbrick 1.87, terracotta roof 1.87, timber 3.72, thatch 1.68, road 1.51. The first draft had ground `#C8A66E` with limestone mid `#C9B58C` (1.15) and mudbrick `#B88A56` (1.34): the building would have melted into the ground. No single ground colour separates every face (the best flat ground I could find scored 1.24 at its worst face), so separation is made of three things together: this palette, a thin darker rim on every sprite, and the code-drawn contact shadow under the footprint. Mid faces at 1.31 are the weakest and depend on the rim and the shadow.
- Overall mood: warm midday light, cool shade. Saturation moderate. No neon, no purple.

### 4. One finished design per building (the fixed-shape rule, Ahmed, 2026-12-20)
The city's shape is the same from the first minute to the last: all 24 lots exist from day one in their final positions, and a building does **not** change its artwork as it levels. The level is a number on a floating name plate, never a new image. So **every interior building is one design that is right at level 1 and at level 30**, drawn at the "finished" look: cut limestone in even courses, flat crenellated parapets, round-arched doors and windows, terracotta tile roofs, a basalt foundation. No timber-to-stone growth. Ornament is part of the one finished design (2026-12-20): banded masonry, carved frieze and corbels, moulded arches, small teal glaze band; gold only on the castle and the hall of heroes. Domes (rule changed 2026-12-20, it was my rule, not Ahmed's): allowed as architecture on the castle and civic buildings (academy, hospital, market, hall of heroes) as ribbed or tiled domes with a plain ball-and-spike finial; never a minaret (no slender balconied shaft), never a crescent, never a layout that reads as a mosque. Houses, farms, military and industry stay without domes.
**No mosques, minarets, crescents, calligraphy or any religious building or symbol anywhere**, in line with the project rule.
Repeated lots reuse one sprite (3 farms, 3 lumber camps, 2 quarries, 2 mints, 3 houses). If the repetition looks cloned at Gate 2, add the optional variant B for that type.

**The one place art changes with level is the castle's appearance on the world map** (what other players see). That keeps the old ladder, as five separate files `map_castle_t1..t5` (levels 1-6, 7-12, 13-18, 19-24, 25-30): t1 timber, mudbrick, thatch and palisade; t2 fieldstone and tile; t3 cut limestone with parapets; t4 banded masonry with towers and the first turquoise tile; t5 monumental banded stone with banners and small gold finials. `map_castle_t1.png` is the attempt-B sprite, fitted by height (see the generator constraint at the end). The loader does not read these yet: they need the map screen first.

### 5. Height of a sprite (provisional, adjust at Gate 2)
Measured as where the highest point sits on the 512-px canvas (y from the top). Interior castle: peak at about y=80. Other interior buildings (footprint 384x192, centre y=352): peak at about y=160. Map castle: tier 1 y=150, tier 2 y=115, tier 3 y=80, tier 4 y=50, tier 5 y=24. Nothing above y=24. Each building keeps one landmark (farm: field and silo; lumber: log stack and saw frame; quarry: rock face and crane; barracks: long hall and spear rack; stable: open stalls and hay; mint: chimney and furnace; academy: tall window hall; hospital: courtyard; market: awnings; hall of heroes: banner pole; castle: central tower).

### 5b. The city surface and the walls (decision for this pass, 2026-12-20)
**Drawn in code, no images.** The ground (`#B5A375`), river, three terraces with retaining walls and stairs, roads, the curved wall along the river, the front wall with its towers, palms and crates are all code-drawn in `ui.js` (`buildGround`). Reason: painting the surface would need about 20 to 40 pieces and cancel most of the saving from one-sprite-per-building, and the code surface can be judged first. The cost is plainer art than the reference games. The gate piece `bld_wall.png` is the only wall sprite. If the code surface is judged too plain, painted terrace, stair, wall and water pieces come as a later decision and a later list; none is in this one.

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

Add after the block: the finished-look materials from section 4 (for a map castle, its tier row), the accent colour for the building's function, and the line from the list.
Consistency: once the Gate 1 image is approved, attach it as a style reference to every later prompt if the tool allows, and generate a whole tier of one building in one sitting.

### 10. Not covered here
- Hero thumbnails (items 20-24 and 41-51 and the rest of the sixteen). A portrait style is a separate decision and is made before Phase C. The old "painted semi-realistic" line in those items stands until then.
- The campaign map art (see `docs/reference/campaign-map-study.md`); it needs loader hooks first and is not in this order.
- Troop formations on the drill field, workers and effects: drawn by the game in code, not in sprites (a Revenge of Sultans courtyard shows the idea: blocks of tiny soldiers on a paved circle).

### 11. Superseded
The earlier conflict list (items 68, 73, 74, 88, 89, 90, 93) belonged to the tier ladder and no longer exists. The new list has gold only on castle and hall of heroes (small metal), no domes on non-civic buildings and no mosque mentions.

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
- **Gate 0 (this direction):** the user approves the art direction above, in writing. It is judged on the rebuilt city (code surface) and on `map_castle_t1.png`, the only image made so far.
- **Gate 1 (style lock):** items 1-2 only (interior castle and farm). If the look is wrong, nothing else is made.
- **Gate 2 (family check):** after item 15 (all sixteen interior buildings plus the scaffold), check that they look like one family on the city screen, and whether repeated lots look cloned (then add the optional variants).
- There are no tiers to wait for: every building is needed from day one, in the order below. The loader draws the code building wherever a sprite is missing, so the game never shows a hole.

## List
One file per building, finished look (section 4), same file for every level. Descriptions are the old tier-3 lines, which already match the finished look.

### Gate 1: style lock
1. `bld_castle.png` — القلعة (the keep: central tower with four corner turrets): full stone keep, crenellated parapets, a banner on the main tower. This is the interior castle the player sees in the city from level 1 to 30; it is not the map castle. [512x512, footprint 512x256]
2. `bld_farm.png` — المزرعة (farm: field plots with a farmhouse and granary): larger farmhouse, barn, irrigated rows, a waterwheel. [512x512, footprint 384x192]

### Phase A: the first hour (open lots at castle level 1 and the first objectives)
3. `bld_houses.png` — البيوت (houses: a cluster of homes): two-storey houses with balconies and a small shared courtyard. [512x512, footprint 384x192]
4. `bld_barracks.png` — الثكنة (barracks: infantry training hall with spear racks): larger hall with towers, banners, weapon racks and a yard. [512x512, footprint 384x192]
5. `bld_wall.png` — السور (the gate piece of the wall: a gatehouse set in a stretch of wall): high stone curtain with two flanking towers and an iron-banded gate. Only the gate piece; the wall itself is code. [512x512, canvas base y=224]
6. `bld_lumber.png` — الحطّاب (lumber camp: sawing and stacked logs): sawmill shed with a water-driven saw and log yard. [512x512, footprint 384x192]
7. `bld_quarry.png` — المحجر (quarry: cut stone and a crane): deep quarry cut with a treadwheel crane and a stone workshop. [512x512, footprint 384x192]
8. `fx_scaffold.png` — construction overlay: wooden scaffolding, ropes, planks and a pile of bricks around an empty diamond; it is drawn over a building site and over a building being upgraded. [512x512, footprint 384x192]

### Phase B: the other nine buildings (Gate 2 after the last line of this phase)
9. `bld_mint.png` — دار السكّة (mint: a counting house with a furnace and coin stacks): two-storey mint with an arched doorway and stacked coin chests. [512x512, footprint 384x192]
10. `bld_range.png` — ميدان الرماية (archery range: targets and a shooting gallery): stone gallery with a tower for observation and many targets. [512x512, footprint 384x192]
11. `bld_stable.png` — الإسطبل (stable: horse stalls with hay): long stable with a riding yard, saddle racks, a hayloft. [512x512, footprint 384x192]
12. `bld_workshop.png` — ورشة العجلات (siege workshop: catapult and ram frames under construction): larger workshop with a trebuchet frame and wheel stacks. [512x512, footprint 384x192]
13. `bld_hospital.png` — المستشفى (hospital: a healing house with herb garden): hospital with arcaded wards, a fountain and a garden. [512x512, footprint 384x192]
14. `bld_storehouse.png` — المخزن (storehouse: warehouse with crates, barrels, and sacks): two-storey warehouse with a loading crane and many crates. [512x512, footprint 384x192]
15. `bld_market.png` — السوق (market: stalls, awnings, and a merchant courtyard): covered market lane with striped awnings and a scale. [512x512, footprint 384x192]
16. `bld_academy.png` — دار العلوم (academy: a scholarly hall with a library and observatory): madrasa with courtyard, arches, bookshelves seen through windows. [512x512, footprint 384x192]
17. `bld_heroes.png` — دار الأبطال (hall of heroes: a banner hall with statues and weapon displays): hall with columns, heroic banners, a courtyard of standards. [512x512, footprint 384x192]

### Phase C: hero thumbnails (the first five appear first)
A portrait style is a separate decision made before this phase; the old "painted semi-realistic" wording stands until then.
18. `thumb_qutuz.png` — قطز: face portrait, Mamluk commander, lamellar armour, steel helmet, stern. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
19. `thumb_nurdin.png` — نور الدين زنكي: face portrait, Zengid emir, turban and mail, calm and austere, bow at the shoulder. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
20. `thumb_baybars.png` — الظاهر بيبرس: face portrait, Mamluk sultan, red tunic over mail, mace, hard stare. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
21. `thumb_abdrahman.png` — عبد الرحمن الداخل: face portrait, Andalusian emir, white turban and cloak, dignified, gold trim. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
22. `thumb_tashfin.png` — يوسف بن تاشفين: face portrait, Almoravid chief, indigo veil (litham) and shield, desert tones. Head and shoulders, painted semi-realistic, neutral dark background removed (transparent), centred face, readable when cropped to a circle. [256x256, in `heroes/`]
23. `thumb_alp.png` — ألب أرسلان: face portrait, Seljuk sultan, long moustache, pointed helmet, bow and quiver. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
24. `thumb_salah.png` — صلاح الدين الأيوبي: face portrait, Ayyubid sultan, green and gold cloak over mail, thoughtful, short beard. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
25. `thumb_mansur.png` — المنصور بن أبي عامر: face portrait, Andalusian vizier-general, ornate turban, cloak, shrewd. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
26. `thumb_qalawun.png` — قلاوون: face portrait, Mamluk sultan, gold-trimmed robe, white turban, mature. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
27. `thumb_khalil.png` — الأشرف خليل: face portrait, young Mamluk sultan, rich blue robe, sword, proud. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
28. `thumb_shirkuh.png` — أسد الدين شيركوه: face portrait, Zengid general, heavy-set, mail and helmet, weathered. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
29. `thumb_imad.png` — عماد الدين زنكي: face portrait, Zengid atabeg, dark mail, green banner behind, resolute. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
30. `thumb_ayyub.png` — الصالح نجم الدين أيوب: face portrait, Ayyubid sultan, ornate turban, ill and determined, royal robe. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
31. `thumb_mehmed.png` — محمد الفاتح: face portrait, young Ottoman sultan, tall white turban, red caftan, intense. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
32. `thumb_tughril.png` — طغرل بك: face portrait, Seljuk founder, fur-trimmed cap, mail, steppe horseman look. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]
33. `thumb_malikshah.png` — ملكشاه: face portrait, Seljuk sultan, jewelled turban, bow, regal. Head and shoulders, painted semi-realistic, transparent background, centred face, readable when cropped to a circle. [256x256, in `heroes/`]

### Phase D: castle map variants (not read by the loader yet; needs the map screen)
`map_castle_t1.png` exists (attempt B, fitted with `art-key.py --fit-top 150`, staged in `assets/staged/`). The remaining four are the same fortress growing per section 4. Canvas and footprint are set when the map screen is designed.
34. `map_castle_t2.png` — القلعة on the world map, levels 7-12: fieldstone lower walls, timber upper storey, terracotta tile roofs, a stone gate. [canvas to be set]
35. `map_castle_t3.png` — القلعة on the world map, levels 13-18: cut limestone in even courses, crenellated parapets, round-arched doors, basalt foundation. [canvas to be set]
36. `map_castle_t4.png` — القلعة on the world map, levels 19-24: banded limestone and basalt masonry, projecting parapets on corbels, corner towers, first turquoise tile. [canvas to be set]
37. `map_castle_t5.png` — القلعة on the world map, levels 25-30: monumental banded stone, deep carved portal, tall towers, courtyard, banners, small gold finials; still a stone fortress. [canvas to be set]

### Optional: variant B for repeated lots (only if Gate 2 shows cloning)
`bld_farm_b.png`, `bld_lumber_b.png`, `bld_quarry_b.png`, `bld_houses_b.png`, `bld_mint_b.png`: same landmark and palette as the first design, a different layout. Not counted in the 38.

## Not in this order (specified, not read yet)
- `ground_water.png` (256x256 seamless): reserved for the later map. The ground, road and water of the city are drawn in code this pass (section 5b), so `ground_grass.png` and `ground_stone.png` are removed from the list.
- `heroes/full_<id>.png` (1024x1365 cut-out portraits for the 16 heroes): specified in `assets/README.md`, the loader does not read them yet.
- Cosmetic shop skins and castle skins: need rendering hooks first.


## Known generator constraint (measured on castle t1, attempts A and B)

- The generator draws a tower taller than the spec: sprite width:height is about 1.2 against the spec's 1.7, and it crowds the tower tip toward the top edge of the frame (top margin 12 to 16 percent). Fitting by width (`--fit-foot 512`) lands the top at y=20 (A) and y=0 (B), where the spec says about y=150 for castle t1. That leaves no headroom for t2 to t5.
- Rule from now on: tiered buildings are fitted by height with `art-key.py --fit-top Y` (castle t1 Y=150; other buildings per section 5). The bottom corner stays at (256,448); the foot comes out narrower than the footprint (castle t1: 357 px of 512 for A, 339 for B). That is accepted: a tier-1 fort standing inside its plot is the intended growth story. Do not re-prompt to fix proportions.
- Prompt files may keep asking for the tower to sit low in the frame, but the pipeline does not depend on it.
