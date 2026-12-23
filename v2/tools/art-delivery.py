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
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, '..', 'assets')
ap = argparse.ArgumentParser(); ap.add_argument('--long-side', type=int, default=768)
a = ap.parse_args()
# (مجلد المصدر، نمط الأسماء، مجلد التسليم، أطول ضلع، اسم ملف التسليم)
RULES = [
    ('city-src', ('bld_*.png', 'fx_*.png'), 'city', a.long_side, lambda n: n),        # مبانٍ ومؤثرات (السقالة)
    ('city-src', ('ground_*.png',), 'city', 640, lambda n: n),                       # خامات الأرض (تُبلَّط)
    ('ui-src', ('unit_*.png',), 'ui', 128, lambda n: n),                             # شارات الوحدات
    ('ui-src', ('gear_*.png',), 'ui', 128, lambda n: n),                             # أيقونات عتاد القائد
    ('heroes-src', ('hero_*.png',), 'heroes', 256, lambda n: 'thumb_' + n[5:]),      # صور القادة المصغّرة
]
# عرض شريط الدمج عند الحافتين. الرصف مستثنى: دمجه يضاعف خطوط المفاصل.
HEAL = {'ground_sand.png': 40, 'ground_water.png': 40}

def heal_seams(im, b):
    """يجعل الخامة تتكرر بلا خط: يذوّب آخر b بكسل في أول b (أفقياً ثم عمودياً). الناتج أصغر بـ b."""
    x = np.asarray(im.convert('RGBA')).astype(float)
    for axis in (0, 1):
        x = np.moveaxis(x, axis, 0); n = x.shape[0] - b
        t = (np.arange(b) / b)[:, None, None]
        out = x[:n].copy(); out[:b] = x[n:] * (1 - t) + x[:b] * t
        x = np.moveaxis(out, 0, axis)
    return Image.fromarray(np.clip(x + .5, 0, 255).astype(np.uint8), 'RGBA')

tot_in = tot_out = 0
jobs = []
for src, pats, dst, side, rename in RULES:
    src_dir, dst_dir = os.path.join(root, src), os.path.join(root, dst)
    os.makedirs(dst_dir, exist_ok=True)
    for f in sorted(x for p in pats for x in glob.glob(os.path.join(src_dir, p))):
        jobs.append((f, os.path.join(dst_dir, rename(os.path.basename(f))), side))
for f, out, side in jobs:
    name = os.path.basename(f)
    im = Image.open(f).convert('RGBA')
    if name in HEAL: im = heal_seams(im, HEAL[name])
    w, h = im.size; k = side / max(w, h)
    if k >= 1 and name not in HEAL:
        shutil.copyfile(f, out)
    else:
        nw, nh = max(1, round(w * min(k, 1))), max(1, round(h * min(k, 1)))
        pm = im.convert('RGBa').resize((nw, nh), Image.LANCZOS).convert('RGBA')
        pm.save(out, optimize=True)
    i, o = os.path.getsize(f), os.path.getsize(out); tot_in += i; tot_out += o
    print(f'{name}: {w}x{h} {i/1e6:.2f} MB -> {Image.open(out).size[0]}x{Image.open(out).size[1]} {o/1e6:.2f} MB')
print(f'total {tot_in/1e6:.2f} MB -> {tot_out/1e6:.2f} MB')
