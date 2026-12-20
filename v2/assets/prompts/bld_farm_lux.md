# bld_farm_lux.png

Luxury pass on the farm (Ahmed, 2026-12-20). Same building: a farmstead with house, granary silo, wheat bed, well. Richer craft and colour, no gold (gold is reserved for the castle, see ART-ORDER section 4). Candidate for Gate 1; if approved it is renamed `bld_farm.png`. `bld_farm.md` stays untouched.

- Generator: Gemini (Nano Banana, Adaptive), new chat, one message, send once.
- Reference image: none (nothing approved yet; the family check is done by me afterwards).
- Save unedited as `bld_farm_lux`. It comes back for keying (`art-key.py --fit-top 160`), `art-measure.py --plot farm1`, then a verdict.

What changed against `bld_farm.md`:
1. Banded cream and honey courses on the house and silo, carved lintels and corbels, moulded door arches.
2. Teal glazed ridge cap and a teal-glazed band on the silo roof edge, deeper terracotta tiles.
3. Painted timber shutters and carved porch posts, mosaic-pattern paving round the well, a carved stone well head, ceramic jars, a flowering vine on the porch.
4. A darker wheat bed with deep golden ears so it separates from the ochre ground (measured: 26 percent of the first farm sat within contrast 1.25 of the ground).
5. Narrower composition and the edge margin rule (the first farm came back 91 percent wide against the 75 asked).

## PROMPT
```
Isometric 2:1 game sprite of a richly built medieval Levantine farmstead for a mobile strategy game; fixed camera about 30 degrees above the horizon, seen from the south-east, light from the top-left. Hand-painted gouache illustration, not a 3D render: flat painterly shading in three clear value steps (lit left faces, mid front faces, dark right faces), visible brush strokes, matte surfaces, no glossy highlights, rich saturated colour. No thick black outlines; where a line is needed use a thin dark-brown one. Palette: limestone #D9C8A0 and honey stone #C99B66 laid in alternating courses, shadow #6B5A5C, timber #5F4128, terracotta roof #A94B30, teal glazed tile #2F8F8A on small details only, wheat #C98A1E with darker stalks #8F5F14, olive green #5E7F3E on one awning only. The building stands directly on a plain flat magenta #FF00FF background like a cut-out sticker: NO ground, NO dirt, NO grass, NO earth slab or soil edge, NO cast shadow, NO sky, NO text, NO letters, NO calligraphy, NO people, NO animals, NO smoke, NO glow, NO gold, NO dome, NO minaret, NO crescent, NO religious symbol. Crisp clean edges. One building group only, centred, nothing cropped, nothing touching the image edge.

SUBJECT: the farm, a prosperous finished farmstead: a two-storey limestone farmhouse built in alternating cream and honey courses with a deep terracotta tile roof capped by a teal glazed ridge, carved stone lintels and corbels under the eaves, a moulded arched door, painted timber shutters, and a small porch with carved timber posts, an olive-green awning and a flowering vine; a round stone granary silo in the same banded stone with a conical terracotta roof edged in a band of teal tile; a stone-edged raised bed of dense golden wheat rows covering the front half of the footprint; a carved stone well with a small mosaic-pattern paved yard around it; a stack of sacks and two ceramic jars. Compact, orderly, clearly wealthier than a plain farm.

COMPOSITION: square image. The building group fills about 70 percent of the image width and stands on an isometric diamond footprint twice as wide as it is tall; its lowest corner sits about 14 percent above the bottom edge; the silo tip and the farmhouse ridge reach about 28 percent below the top edge. The wheat bed ends exactly at the diamond edge, with the magenta showing beneath it. At least 10 percent of empty magenta on the left and on the right.
```
