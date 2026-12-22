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
print('ALL PASS' if not fails else f'{fails} FAIL')
sys.exit(1 if fails else 0)
