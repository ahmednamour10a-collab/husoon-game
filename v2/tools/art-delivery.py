#!/usr/bin/env python3
"""Build the lighter delivery copies the game loads.

  python3 v2/tools/art-delivery.py [--long-side 768]

Reads the SOURCE pictures in assets/city-src/ (keyed at native size by art-key-only.py; never
modified here) and writes one delivery copy per picture into assets/city/, which is the folder the
game and art-manifest.py read. A copy is the same picture scaled uniformly (aspect ratio and framing
unchanged, nothing trimmed, padded or moved) so its longest side is --long-side px. Sources already
smaller than that are copied as they are. Scaling is done on premultiplied alpha so edges do not
pick up dark or pink fringes. Lossless PNG.

Order of the art pipeline: art-key-only.py (magenta -> transparent, native size) -> city-src/ ->
art-delivery.py -> city/ -> art-manifest.py.
"""
import argparse, glob, os, shutil
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, '..', 'assets')
ap = argparse.ArgumentParser(); ap.add_argument('--long-side', type=int, default=768)
a = ap.parse_args()
src_dir, dst_dir = os.path.join(root, 'city-src'), os.path.join(root, 'city')
os.makedirs(dst_dir, exist_ok=True)
tot_in = tot_out = 0
for f in sorted(glob.glob(os.path.join(src_dir, 'bld_*.png')) + glob.glob(os.path.join(src_dir, 'fx_*.png'))):   # مبانٍ ومؤثرات (السقالة)
    name = os.path.basename(f); out = os.path.join(dst_dir, name)
    im = Image.open(f).convert('RGBA'); w, h = im.size; k = a.long_side / max(w, h)
    if k >= 1:
        shutil.copyfile(f, out)
    else:
        nw, nh = max(1, round(w * k)), max(1, round(h * k))
        pm = im.convert('RGBa').resize((nw, nh), Image.LANCZOS).convert('RGBA')
        pm.save(out, optimize=True)
    i, o = os.path.getsize(f), os.path.getsize(out); tot_in += i; tot_out += o
    print(f'{name}: {w}x{h} {i/1e6:.2f} MB -> {Image.open(out).size[0]}x{Image.open(out).size[1]} {o/1e6:.2f} MB')
print(f'total {tot_in/1e6:.2f} MB -> {tot_out/1e6:.2f} MB')
