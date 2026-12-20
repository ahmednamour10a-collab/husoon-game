# Art assets: what the loader expects

The game draws everything in code today. Any image listed below that exists **replaces** the code-drawn version; anything missing silently falls back to the code drawing. No error, no broken frame. You can ship art piece by piece.

## Where
```
v2/assets/city/      building sprites, scaffold, ground tiles
v2/assets/heroes/    hero face thumbnails (and later portraits)
v2/assets/manifest.js   list of files that exist (generate it, don't hand-edit)
```
After adding or removing images run: `python3 v2/tools/art-manifest.py`
(the manifest is what stops the browser asking for files that aren't there). `?art=0` in the URL turns art off for comparison.

Format: PNG with transparent background, sRGB (sprites are generated on flat magenta #FF00FF and keyed out, see ART-ORDER.md section 8). (Build step will convert to WebP for the APK; the loader reads `.png`.)

## Buildings: `city/bld_<id>.png` (one image per building, levels 1 to 30)
- Canvas **512 × 512**, transparent.
- Ground footprint = an isometric diamond **2:1**, **384 × 192 px**, centred horizontally (x = 256). Its **bottom corner sits at y = 448** and the diamond rises from there (centre at y = 352). Everything taller than the diamond rises above it. Leave ~64 px of empty margin below y = 448 (the game draws the shadow there).
- Light from the top-left. **No shadow is baked into the sprite**: the sprite is generated on flat magenta without a shadow or ground and the game draws the shadow itself (loader change pending, made before the first image arrives; see ART-ORDER.md, art direction section 1 and 8).
- Castle: same 512 × 512 canvas, but the footprint diamond is **512 × 256** (bottom corner still at y = 448). It is drawn about 250 world-px wide, so it is the largest thing in the city.
- Wall gate piece (`bld_wall.png`): canvas **512 × 256**, the gate piece centred at x = 256, base line at **y = 224**. Drawn 300 world-px wide at the bottom gate.
- **No tiers for the interior** (fixed-shape rule, 2026-12-20): the level is a number on a name plate, never a new image. If a file is missing the loader draws the code building. Only the castle on the world map has tiers (`map_castle_t1..t5`, not read yet).
- `<id>` = `castle, wall, farm, lumber, quarry, mint, houses, barracks, range, stable, workshop, hospital, storehouse, market, academy, heroes`. (Several plots share one type, e.g. three farms use the same `farm` sprites.)
- 16 buildings = 16 files, e.g. `city/bld_farm.png`, `city/bld_castle.png`.

## Construction: `city/fx_scaffold.png`
512 × 512, same anchor as buildings (footprint 384 × 192, bottom corner y = 448): scaffolding, ropes, planks. Drawn on top of the building while it is being upgraded, and alone on an empty plot being built. Timer bar, level badge, and collect/upgrade markers stay in code.

## Ground: `city/ground_grass.png`, `city/ground_stone.png`
**256 × 256**, seamlessly tileable, flat (already in the game's isometric look). Grass tiles over the whole base; stone is used for the roads (if only grass exists, roads stay code-drawn). `ground_water.png` (same spec) is reserved for the later map, not read yet.

## Heroes: `heroes/thumb_<heroId>.png`
**256 × 256**, face thumbnail, shown cropped to a circle in the hero list. `<heroId>` = `qutuz, nurdin, baybars, abdrahman, tashfin, alp, salah, mansur, qalawun, khalil, shirkuh, imad, ayyub, mehmed, tughril, malikshah`.
Full portraits (1024 × 1365 cutouts, `heroes/full_<heroId>.png`) are specified but not read yet; the card frame, stars and icons will stay in code.

## Stays in code (don't paint)
Level badge, timers and progress bars, collect/upgrade markers, selection glow, locked-plot overlay, day/night tint, UI panels.
