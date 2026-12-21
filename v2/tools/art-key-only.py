#!/usr/bin/env python3
"""Key a sprite generated on flat magenta (#FF00FF) into a transparent PNG at its ORIGINAL size.

  python3 v2/tools/art-key-only.py IN.png OUT.png

Only the magenta becomes transparent (same keying and despill as art-key.py). The image is NOT
trimmed, padded, cropped, scaled or moved: OUT has exactly the pixel size of IN. Fitting the art to
a lot is the renderer's job (ui.js ART.drawSprite measures each sprite's opaque bounding box).
"""
import sys, importlib.util, os
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('artkey', os.path.join(here, 'art-key.py'))
ak = importlib.util.module_from_spec(spec); spec.loader.exec_module(ak)

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
rgb = np.asarray(im).astype(float)
out, alpha = ak.key_magenta(rgb)
rgba = np.dstack([np.clip(out, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
Image.fromarray(rgba, 'RGBA').save(dst, optimize=True)
m = ak.measure(rgba)
print(f'keyed {src} -> {dst}  size {im.size[0]}x{im.size[1]} (unchanged)')
print(f'  opaque bbox x {m["x0"]}..{m["x1"]} (width {m["width"]}), y {m["y_top"]}..{m["y_bottom"]}, magenta left over: {m["magenta_left"]} px')
