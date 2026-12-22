# fx_scaffold.png

Construction scaffold (type `scaffold`, drawn by `drawSite` over any lot while a building is being built or upgraded; the renderer already looks for `assets/city/fx_scaffold.png`, so nothing in the code changes). One finished picture for every lot, so it must not look like any particular building. Generator: ChatGPT, fresh chat, ATTACH the basalt castle as STYLE reference only. Save unedited as `fx_scaffold`. Back to Claude for keying (`tools/art-key-only.py`, native size), delivery copy, screenshot, tests, publish.

Lessons built in: stone median = castle (RGB 89,83,83, warm); paving and ground dark warm basalt (#3E3A3A and below), never grey or bluish (the earlier cool drift came from a bluish paving value in my own prompts); contrast at least 3.0 against sand #B5A375; deep-coloured cloth; no text, no people, no smoke or glow, no crescent, no cross, no religious symbol. Judge on stone tone and shape only (margins and width in the picture do not matter: the renderer fits the measured box).

## PROMPT
```
STYLE: use the attached image (the basalt castle) as the style reference only: same painter, same isometric 2:1 projection with the camera about 30 degrees above the horizon from the south-east, same light from the top-left, flat hand-painted gouache with three clear value steps (lit left faces, mid front faces, dark right faces), thin dark-brown lines, matte, same level of detail and the same rich saturated finish. Do NOT draw a castle or any finished building: draw a building site.

SUBJECT, A BUILDING SITE: a square plot of dark basalt paving with a half-built stone building standing on it: the lower half is finished dark basalt walls with the stone courses clearly visible and empty arched window openings, the upper half is only timber scaffolding. Around and over it: a framework of deep-brown timber poles and cross-braces with planked platforms on two levels, two leaning timber ladders, a simple timber crane arm with a rope and pulley hoisting one cut stone block, a rope net of building stones on a pallet, stacks of cut basalt blocks beside the walls, a wooden wheelbarrow, a mortar trough, a coil of rope, two barrels, and a hand-cart with stones. One small deep-crimson #8A2428 pennant on the tallest pole. It must read at a glance as UNDER CONSTRUCTION and must not look like a specific building: no dome, no tower, no gate, no roof. No people, no text, no lettering, no crescent, no cross, no religious symbol.

STONE: dark WARM basalt exactly like the castle: mid faces #595353 (RGB 89,83,83, red higher than blue), lit faces #6E6868, shadow faces #2A2626 and #181616. The paving is the same warm basalt, darker: #3E3A3A and below. Never bluish, never medium or light grey. Cut blocks lit at most #6E6868.

TIMBER AND ORNAMENT: all wood is DEEP brown #5A3418 with lit faces #7A4A26 and shadow #2E1A0C, cut ends #9A6A3A with dark rings, never pale new wood. Ropes deep ochre #7A5A28. Planks deep brown. A thin band of turquoise #1E8F8A tile (shading #14625F) may mark the finished top course of the walls, and one tiny gold #D6AE45 ball finial may sit on a corner post: nothing else is coloured.

SILHOUETTE TEST: filled in black it must read as a compact square group with a lattice of poles, one crane arm and one pole with a pennant sticking up, nothing else.

BACKGROUND: the site stands directly on a plain flat pure magenta #FF00FF background like a cut-out sticker: NO ground beyond its own paving, NO grass, NO cast shadow, NO sky, NO text, NO people, NO smoke, NO glow, NO beige or sand-coloured stone, NO light grey stone or paving, NO white or cream cloth, NO pale wood. Every part is clearly darker than a light sand ground (#B5A375), contrast ratio at least 3. One complete site only, nothing cropped.

COMPOSITION: square image, the whole site on an isometric diamond footprint twice as wide as it is tall, about the size of one city lot; the lowest corner of the base about 14 percent above the bottom edge; the crane and pennant about 14 percent below the top edge; clear magenta margins left and right.

FINAL CHECK, OVERRIDES EVERYTHING ABOVE: every stone and every paving tile is the castle's dark warm basalt (RGB 89,83,83, red above blue), never bluish and never medium or light grey; the paving is dark warm basalt, not grey; all wood is deep brown, not pale.
```
