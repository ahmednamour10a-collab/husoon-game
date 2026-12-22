# ground_paving.png

Seamless paving texture for the city terraces (the first of three painted ground materials). Direction chosen by Claude (2026-12-22) for the city ground and river: KEEP the geometry in code (terraces, stairs, wall, river course, bridge), because free generators do not honour exact geometry and the art plan itself says to shrink the surface kit in that case; PAINT the materials instead, three seamless textures that the code lays inside the existing shapes with the isometric transform: (1) paving for the terraces (this file), (2) sand and earth for the ground outside the wall, (3) river water. Claude makes each texture tile without seams (edge cross-blend tool) and applies it by code. Generator: ChatGPT, fresh chat, ATTACH the basalt castle as STYLE reference only. Save unedited as `ground_paving`.

## PROMPT
```
STYLE: use the attached image (the basalt castle) as the style reference for the painter's hand only: flat hand-painted gouache, matte, three value steps, thin dark-brown joint lines, brush texture, no 3D-render look, no gloss.

SUBJECT: a seamless, tileable flat TOP-DOWN texture of old limestone flagstone paving, perfectly straight-on (no perspective, no isometric tilt), filling the whole square edge to edge: irregular rectangular flagstones of several sizes laid with narrow dark-brown joints, slightly worn edges, tiny cracks and a few small chips. Warm sand-limestone colour: stones between #C9B98A and #A8966A, joints #6B5A3C. The overall value range is NARROW and mid-light so that dark buildings placed on top stand out strongly: no stone darker than #8F7E56, no stone lighter than #D4C69C.

NO shadows, NO lighting gradient, NO vignette, NO objects, NO plants, NO grass, NO moss, NO stains, NO text, NO people, NO cracks wider than a joint, NO circle or medallion, NO pattern repeating obviously: the left edge must continue into the right edge and the top edge into the bottom edge as if the image were repeated in every direction (stones cut by an edge continue on the opposite edge).

FINAL CHECK, OVERRIDES EVERYTHING ABOVE: warm sand-limestone only (red above blue), never grey or bluish; narrow mid-light value range; completely flat lighting; edges that tile.
```
