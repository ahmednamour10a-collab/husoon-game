#!/usr/bin/env python3
"""Delivery copies keep the framing of the sources: same aspect ratio, same opaque box proportions."""
import glob, os, sys
import numpy as np
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
fails = 0
def box(im):
    a = np.asarray(im.convert('RGBA'))[..., 3] > 40; ys, xs = np.where(a)
    w, h = im.size
    return (xs.min() / w, (xs.max() + 1) / w, ys.min() / h, (ys.max() + 1) / h)
srcs = sorted(glob.glob(os.path.join(root, 'city-src', 'bld_*.png')) + glob.glob(os.path.join(root, 'city-src', 'fx_*.png')))
if not srcs: print('FAIL no sources'); sys.exit(1)
for f in srcs:
    n = os.path.basename(f); d = os.path.join(root, 'city', n)
    if not os.path.exists(d): print('FAIL', n, 'missing delivery copy'); fails += 1; continue
    s, c = Image.open(f), Image.open(d)
    if abs(s.size[0] / s.size[1] - c.size[0] / c.size[1]) > 0.01: print('FAIL', n, 'aspect changed'); fails += 1
    if max(c.size) > 768: print('FAIL', n, 'delivery copy larger than 768'); fails += 1
    bs, bc = box(s), box(c)
    if max(abs(x - y) for x, y in zip(bs, bc)) > 0.006: print('FAIL', n, 'opaque box moved', bs, bc); fails += 1
    else: print('PASS', n, 'framing identical')
for src, dst, pat, side, ren in (('ui-src', 'ui', 'unit_*.png', 128, lambda n: n), ('ui-src', 'ui', 'gear_*.png', 128, lambda n: n), ('heroes-src', 'heroes', 'hero_*.png', 256, lambda n: 'thumb_' + n[5:]), ('city-src', 'city', 'ground_*.png', 640, lambda n: n)):
    found = sorted(glob.glob(os.path.join(root, src, pat)))
    if not found: print('FAIL no sources for', pat); fails += 1
    for f in found:
        d = os.path.join(root, dst, ren(os.path.basename(f)))
        if not os.path.exists(d): print('FAIL', d, 'missing'); fails += 1; continue
        c = Image.open(d)
        if max(c.size) > side or abs(c.size[0] / c.size[1] - 1) > .01: print('FAIL', d, 'bad size', c.size); fails += 1
        else: print('PASS', os.path.basename(d), c.size)
# الخامتان المعالَجتان: فرق الحافتين المتقابلتين قريب من فرق بكسلين متجاورين
for n in ('ground_sand.png', 'ground_water.png'):
    a = np.asarray(Image.open(os.path.join(root, 'city', n)).convert('RGB')).astype(float)
    for ax in (0, 1):
        b = np.moveaxis(a, ax, 0); wrap = np.abs(b[0] - b[-1]).mean(); inner = np.abs(b[1:] - b[:-1]).mean()
        if wrap > inner * 1.6 + 1: print('FAIL', n, 'seam axis', ax, round(wrap, 2), round(inner, 2)); fails += 1
        else: print('PASS', n, 'seam axis', ax)
print('ALL PASS' if not fails else f'{fails} FAIL')
sys.exit(1 if fails else 0)
