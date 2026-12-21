# Art plan: reaching the level of the seven games on free quotas

Written 2026-12-20 after Ahmed's decision: the art must reach the level of the seven reference games, the code-drawn city surface is not accepted as final, money stays at zero, free quotas are the ceiling, no other game's assets as a reference (only our own approved images). Generation is done on Ahmed's side with his tools; Claude writes the prompt files, sets the order and the pass criteria, and judges what comes back. Companion files: `ART-ORDER.md` (direction and the 38-file list), `prompts/` (one file per image), `prompts/BATCH-1.md` (what to paste first).

## 1. What "the level of the seven" means here (the bar)
I will not claim a level I cannot measure. A result passes when all of these hold, judged on the real game screen at 420x800, 2x, side by side with a real gameplay screenshot of Conquerors at the same size:
1. **Structure (already decided, fixed-shape rule):** continuous terraced surface, river and curved wall, 24 lots in fixed positions, floating name plates.
2. **Finish:** painted, matte, three value steps, no 3D-render gloss, no baked ground, no thick black outline.
3. **Legibility:** every building recognisable at 128 px; at most 15 percent of a sprite within contrast 1.25 of the ground (measured by `art-measure.py`).
4. **Family:** one palette and one light direction across the set (checked on a contact sheet, plus a palette-distance number against the Gate 1 pair).
5. **Density:** no empty-looking ground inside the walls: props, paving, stairs and water fill the gaps.
6. **Ahmed's eye:** the final judge. He said "like the seven"; if he says it is not, it is not.

**What I expect, so nobody is surprised later:** the seven are professionally modelled and painted city renders with one lighting pass over the whole city. Single images from a free generator, composed in code, will probably reach points 1 to 5 and fall short of that unified lighting. How far short is unknown until the opening-view test in section 4. If it falls short, I say so after that test and we choose, with numbers, not after 100 images.

## 2. What gets painted, and why this does not break the fixed-shape law
Because the city's shape is fixed, **the surface can be painted as a few large plates instead of tiling thousands of pieces**: one plate per terrace, a few river and wall pieces, stairs, props. Plates and buildings are placed in code at fixed positions. Nothing changes with level, nothing unlocks as terrain, no per-tier art for the interior. **Only the castle on the world map changes with level (`map_castle_t1..t5`).**
Two rules so the law is not broken by accident:
- Plates are painted **empty**: no buildings, no lot pads, no foundations, no scaffolding baked in. Lots are drawn by code (open pad, stakes and rope), so a locked lot and an open lot sit on the same ground.
- Lot positions are provisional until the plates exist. They are re-fitted to the painted plates **once**, then frozen for good. That is one-time layout work, not a city that grows.
Nothing else in this plan conflicts with the law. If a later step would (for example a building with two looks), I will say so and stop.

## 3. The list and the budget
Generations include retries (about 2 per sprite, 3 per surface piece, because geometry must fit; stop and ask after 3 on one file).

| Wave | What | Kept images | Generations |
|---|---|---|---|
| 0 Gate 0 and 1 | controlled test, interior castle, farm | 2 (+1 test) | 7 |
| 1 Opening-view test | castle terrace plate, stairs, front wall, tower, river middle piece, bridge, gate piece `bld_wall`, houses, lumber, barracks | 10 | 22 |
| 2 Rest of the buildings | quarry, scaffold, mint, range, stable, workshop, hospital, storehouse, market, academy, hall of heroes | 11 | 22 |
| 3 Rest of the surface | terrace 1 and terrace 3 plates, river upper and lower, two curved wall pieces, two palms, a tent, a crate and barrel cluster | 10 | 24 |
| 4 Map castle | `map_castle_t2..t5` (t1 already exists) | 4 | 8 |
| 5 Heroes | 16 thumbnails (portrait style decided first) | 16 | 32 |
| optional | variant B for repeated lots (farm, lumber, quarry, houses, mint) | 5 | 10 |
| **Total** | | **53 + 5 optional** | **115 (+10)** |

**Days = generations / what the free quota allows per day.** Gemini's real daily number is unknown: the first batch measures it. For planning:

| Images per day | Opening-view verdict (29 generations) | Everything but heroes (83) | Everything (115) |
|---|---|---|---|
| 5 | day 6 | day 17 | day 23 |
| 10 | day 3 | day 9 | day 12 |
| 20 | day 2 | day 5 | day 6 |

The ChatGPT account adds about one image a day on top; I use it only for second opinions and a hero-portrait trial, not for the plan.

## 4. Order and gates (stop-loss built in)
1. **Batch 1 (now):** `test_gemini_long_castle_t1` (model versus prompt length), `bld_castle`, `bld_farm`. Paste order and instructions are in `prompts/BATCH-1.md`.
2. **Gate 1 (my verdict, then Ahmed's):** castle and farm as a pair. If the pair fails, nothing else is made and I rewrite from what is wrong.
3. **Wave 1 = the opening-view test.** The first screen of the real game with painted terrace, wall, river, bridge, gate and four buildings, rendered from the branch at phone size. **This is the decision point for the whole plan.** Pass: Ahmed says it is the level, or close enough to continue. Fail: I report exactly which of the bar's six points fail and offer the honest choices (paint more, fix in code, or accept the gap) before any further images.
4. Waves 2 to 5 follow only after that pass. Before wave 1, no hero or map images are made.
5. From the first approved pair on, every prompt names our own approved image as the reference (castle and farm for buildings; the approved plate for plates). Never another game's art.

## 5. How each image is processed when it comes back
`art-key.py` (magenta to alpha, edge colour pass, fit by height, optional diamond clip) then, for buildings, the contrast and family checks, then the game screen at phone size (`art-measure.py`). The paint pass stays off unless a measurement says it helps. I give a verdict per image and one line on what to change in the next prompt, never a rewrite of the direction.

## 6. What could still go wrong
- Free generators do not honour exact geometry: plates will need their lot positions fitted by hand, and seams between plates may need soft edges or props to hide them.
- Consistency across 50 images depends on the reference chain and on using one chat per kind; one failure here costs a regeneration of a whole kind.
- If the daily quota is 3 or fewer, the plan takes more than a month; then I recommend shrinking the surface kit (river and walls in code, plates and buildings painted) and say so.
- Terms of use: check each service's terms for commercial use of outputs, and for any required AI-content disclosure, before Google Play. I cannot verify them from here.
