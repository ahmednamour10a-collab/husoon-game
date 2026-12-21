# bld_castle_lux.png

Luxury pass on the interior castle (Ahmed, 2026-12-20: "a more luxurious, more beautiful look", choice left to Claude). Same building type as `bld_castle.png`: a sturdy limestone fortress keep. Luxury comes from materials, carving, colour and small gilded metalwork, never from a different building type. Candidate for Gate 1; if approved it is renamed `bld_castle.png`. `bld_castle.md` stays untouched.

- Generator: Gemini (Nano Banana, Adaptive), new chat, one message, send once.
- Reference image: none (nothing approved yet).
- Save the file unedited as `bld_castle_lux`. It comes back to me for keying (`art-key.py --fit-top 80`), `art-measure.py --plot castle`, then a verdict.

What changed against `bld_castle.md` (so the result can be judged on exactly this):
1. Two-tone banded masonry (cream and honey courses) on the keep and the gate bay.
2. Carved stone: corbel frieze under every parapet, moulded arch with alternating light and honey voussoirs on the gate.
3. A small band of teal glazed tile under the pyramid roof; deeper terracotta roofs.
4. Gold in small metal parts only (finials, banner fringe, door studs and straps), under 3 percent of the area.
5. A darker, cooler stone value so the keep separates from the pale city terrace (measured: the first castle had 24 percent of its area within contrast 1.25 of the ground, limit 15).
6. Composition margin rule (the long test image ran off the canvas edges).

## PROMPT
```
Isometric 2:1 game sprite of a luxurious medieval Levantine fortress keep for a mobile strategy game; fixed camera about 30 degrees above the horizon, seen from the south-east, light from the top-left. Hand-painted gouache illustration, not a 3D render: flat painterly shading in three clear value steps (lit left faces, mid front faces, dark right faces), visible brush strokes, matte surfaces, no glossy highlights, rich saturated colour. No thick black outlines; where a line is needed use a thin dark-brown one. Palette: limestone #D9C8A0 and honey stone #C99B66 laid in alternating courses, shadow #6B5A5C, basalt plinth #4A4747, timber #5F4128, terracotta roof #A94B30, teal glazed tile #2F8F8A in one small band only, gold #D6AE45 on small metal parts only. The building stands directly on a plain flat magenta #FF00FF background like a cut-out sticker: NO ground, NO dirt, NO grass, NO earth slab or soil edge, NO cast shadow, NO sky, NO text, NO letters, NO calligraphy, NO people, NO smoke, NO glow, NO dome, NO minaret, NO crescent, NO religious symbol. Crisp clean edges. One building only, centred, nothing cropped, nothing touching the image edge.

SUBJECT: the castle, the strongest building of a fortress city, a finished limestone keep made luxurious by its craft, not by a different shape: a tall square central tower built in alternating cream and honey stone courses, with a carved corbel frieze under its crenellated parapet, a pyramid roof in deep terracotta tiles with a narrow band of teal glazed tile at its eave and a small gilded finial at the tip; four round corner turrets with conical terracotta caps and carved corbelled bases; a lower hall wrapped around the base with a flat crenellated roof and a carved frieze under the parapet; on the front-left face a deep arched double gate in dark timber with gilded door studs and iron straps, framed by a moulded arch of alternating cream and honey voussoirs; tall narrow arched windows with carved stone surrounds; a dark basalt plinth. Heavy walls, chunky proportions. One red cloth banner #A33A2D with a thin gold fringe hangs on the tower. Gold appears only as the finial, banner fringe, door studs and straps, together under 3 percent of the building area. No gold walls, no gold roof, no palisade, no ground.

COMPOSITION: square image. The whole building fills about 82 percent of the image width and stands on an isometric diamond footprint twice as wide as it is tall; the lowest corner of its base sits about 14 percent above the bottom edge of the image; the tip of the tower roof reaches about 17 percent below the top edge. At least 8 percent of empty magenta on the left and on the right.
```
