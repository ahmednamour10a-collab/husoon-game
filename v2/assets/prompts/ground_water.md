# ground_water.png

Seamless river-water texture (the third of three painted ground materials; see `ground_paving.md`). The code keeps the river's course and bridge and fills the course with this texture along the isometric transform; the sand bank and the foam edge stay in code. Written by Claude 2026-12-22. Generator: ChatGPT, fresh chat, ATTACH the basalt castle as STYLE reference only. Save unedited as `ground_water`. Claude makes it tile (edge cross-blend tool).

Colour note: the "never bluish" rule in the other prompts is about STONE and paving. Water is the one material here that is supposed to be blue-green, matched to the river already in the game (#4F8199 body, #6FA3B9 light).

## PROMPT
```
STYLE: use the attached image (the basalt castle) as the style reference for the painter's hand only: flat hand-painted gouache, matte, three value steps, visible brush strokes, thin lines, no 3D-render look, no gloss, no photographic reflections.

SUBJECT: a seamless, tileable flat TOP-DOWN texture of calm river water, perfectly straight-on (no perspective, no isometric tilt), filling the whole square edge to edge: a body colour of #4F8199 with softer areas of #3F6F88 and lighter areas of #6FA3B9, drawn as gentle wavy brush-stroke ripples that all run in the SAME direction, left to right, in long thin curved lines, with a few short pale highlight dashes #A8CBD8 and some small curling ripple rings. The value range is NARROW and calm; the water is clear but opaque, with no visible riverbed.

NO shadows, NO sun glare, NO reflections of sky or objects, NO foam lines at an edge, NO bank, NO sand, NO stones, NO fish, NO boats, NO bridge, NO plants, NO text, NO people, NO vignette, NO lighting gradient, NO obvious repeating pattern: the left edge continues into the right edge and the top edge into the bottom edge as if the image were repeated in every direction (anything cut by an edge continues on the opposite edge).

FINAL CHECK, OVERRIDES EVERYTHING ABOVE: flat painted gouache; blue-green water in the stated colours only, never grey, never purple, never turquoise-green; ripples run left to right; completely flat lighting; edges that tile.
```
