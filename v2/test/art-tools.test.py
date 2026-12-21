#!/usr/bin/env python3
"""Tests for tools/art-key.py and tools/art-paint.py on a synthetic fixture drawn here in code.
The fixture is a flat stand-in, not art; nothing from an image generator is used or stored.
Run: python3 v2/test/art-tools.test.py"""
import os, sys, importlib.util, tempfile, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); TOOLS = os.path.join(HERE, '..', 'tools')
def load(name, file):
    sp = importlib.util.spec_from_file_location(name, os.path.join(TOOLS, file)); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
key = load('artkey', 'art-key.py'); paint = load('artpaint', 'art-paint.py')
fails = []
def check(c, msg):
    print(('ok   ' if c else 'FAIL ') + msg)
    if not c: fails.append(msg)

def fixture(path, S=1024):
    """A smooth-shaded iso tower on a diamond, on flat magenta, with soft edges and a little noise."""
    big = Image.new('RGB', (S * 2, S * 2), (255, 0, 255)); d = ImageDraw.Draw(big); k = 2 * S / 512
    def poly(pts, col): d.polygon([(x * k, y * k) for x, y in pts], fill=col)
    poly([(256, 448), (448, 352), (256, 256), (64, 352)], (170, 150, 110))        # footprint
    poly([(120, 352), (256, 420), (256, 300), (120, 250)], (200, 185, 145))       # lit face
    poly([(256, 420), (392, 352), (392, 250), (256, 300)], (120, 104, 106))       # shaded face
    poly([(120, 250), (256, 300), (392, 250), (256, 190)], (182, 90, 60))         # roof
    poly([(226, 200), (286, 200), (286, 150), (226, 150)], (154, 106, 68))        # tower
    im = big.resize((S, S), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    # smooth gradient shading and mild noise, the way a render looks
    yy = np.linspace(0, 1, S)[:, None, None]
    solid = (np.abs(a - np.array([255, 0, 255])).sum(-1, keepdims=True) > 60)
    a = np.where(solid, np.clip(a * (1.08 - .16 * yy) + np.random.RandomState(1).randn(S, S, 1) * 3, 0, 255), a)
    Image.fromarray(a.astype(np.uint8)).save(path)

tmp = tempfile.mkdtemp(); src = os.path.join(tmp, 'fx.png'); fixture(src)
# ---- key
keyed = os.path.join(tmp, 'keyed.png')
mt = key.main([src, keyed])
k = np.asarray(Image.open(keyed))
check(k.shape == (512, 512, 4), 'key: output is 512x512 RGBA')
check(k[0, 0, 3] == 0 and k[511, 511, 3] == 0 and k[5, 256, 3] == 0, 'key: corners and background are transparent')
check(k[300, 256, 3] == 255, 'key: building interior is opaque')
check(mt['magenta_left'] < 60, 'key: leftover magenta fringe under 60 px (%d)' % mt['magenta_left'])
fit = os.path.join(tmp, 'fit.png'); mf = key.main([src, fit, '--fit-foot', '512'])
check(mf['y_bottom'] in range(446, 451), 'key --fit-foot: lowest point on y=448 (%d)' % mf['y_bottom'])
check(abs(mf['width'] - 512) <= 3, 'key --fit-foot: opaque width 512 (%d)' % mf['width'])
# ---- clip-diamond (cuts a baked ground rim, never touches the upper half)
full = np.zeros((512, 512, 4), np.uint8); full[..., :] = 255
cl = key.clip_diamond(full, 400, 6)
check(cl[440, 256, 3] == 255, 'clip-diamond: centre of the footprint stays')
check(cl[440, 60, 3] == 0 and cl[440, 450, 3] == 0, 'clip-diamond: ground rim outside the lower edges is removed')
check((cl[:348, :, 3] == 255).all(), 'clip-diamond: the upper half is never touched')
# ---- paint
res = {}
for st in ('light', 'medium', 'strong'):
    out = os.path.join(tmp, st + '.png'); paint.main([keyed, out, '--strength', st]); res[st] = np.asarray(Image.open(out))
m = res['medium']
check((m[..., 3] == k[..., 3]).all(), 'paint: alpha is unchanged')
out2 = os.path.join(tmp, 'again.png'); paint.main([keyed, out2, '--strength', 'medium'])
check((np.asarray(Image.open(out2)) == m).all(), 'paint: deterministic, a re-run is byte-identical')
def chroma_dist(img):
    op = img[..., 3] > 8
    lab = cv2.cvtColor(img[..., :3], cv2.COLOR_RGB2LAB).astype(np.float32)[op][:, 1:]
    pal = paint.palette_lab()[:, 1:]
    return np.sqrt(((lab[:, None] - pal[None]) ** 2).sum(-1)).min(1).mean()
d0, d1 = chroma_dist(k), chroma_dist(m)
check(d1 < d0 * .8, 'paint: hues move toward the palette (%.1f -> %.1f)' % (d0, d1))
def levels(img):
    # distinct lightness bins in the interior only (edge pixels would swamp the count)
    op = (img[..., 3] > 8).astype(np.uint8); deep = cv2.erode(op, np.ones((3, 3), np.uint8), iterations=8).astype(bool)
    l = cv2.cvtColor(img[..., :3], cv2.COLOR_RGB2LAB)[..., 0][deep]
    return np.unique(np.round(l / 3)).size
# value steps are judged with the grain switched off, because grain is meant to add variation back
saved = paint.PRESETS['medium']['grain']; paint.PRESETS['medium']['grain'] = 0
ng = paint.paint(np.asarray(Image.open(keyed).convert('RGBA')), 'medium', 1); paint.PRESETS['medium']['grain'] = saved
check(levels(ng) < levels(k) * .6, 'paint: gradients become steps, lightness levels drop without grain (%d -> %d)' % (levels(k), levels(ng)))
check(levels(m) > levels(ng), 'paint: grain adds texture back (%d -> %d)' % (levels(ng), levels(m)))
# rim darker than just inside
mask = m[..., 3] > 8; inner = cv2.erode(mask.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=2).astype(bool)
band = mask & ~inner; deep = cv2.erode(mask.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=6).astype(bool)
lum = lambda im: cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2GRAY).astype(float)
check(lum(m)[band].mean() < lum(m)[deep].mean() * .95, 'paint: rim is darker than the body (%.0f vs %.0f)' % (lum(m)[band].mean(), lum(m)[deep].mean()))
check((m[~mask, :3] == 0).all(), 'paint: nothing drawn outside the silhouette')
print('\nALL PASS' if not fails else '\n%d FAILED' % len(fails)); sys.exit(1 if fails else 0)
