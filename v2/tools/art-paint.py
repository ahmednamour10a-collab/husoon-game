#!/usr/bin/env python3
"""Paint pass: make every generated sprite one family (ART-ORDER.md, art direction).

  python3 v2/tools/art-paint.py IN.png OUT.png [--strength light|medium|strong] [--seed N]

IN is the keyed RGBA sprite from art-key.py. The same pass runs on every file, which is
what makes 99 separate generations read as one set whatever the generator drifted to.

What it does, in order:
  1. flatten: edge-preserving mean-shift filter turns smooth 3D gradients into patches
  2. palette pull: in Lab, chroma (a,b) of each pixel is pulled toward the nearest colour
     of the direction's palette, so hues belong to the Husoon family
  3. value steps: lightness is quantised toward a small number of steps per sprite
  4. grain: a faint paper and dry-brush texture (seeded from the file name, so a re-run
     gives byte-identical output)
  5. rim: a thin darker band inside the silhouette so it separates from the ground
Alpha is never changed except that nothing is drawn outside it.

What it cannot do: add real brush structure, fix bad drawing, or restore detail that
the flattening removes. It is judged on the real castle, before and after.
Needs Pillow, numpy and OpenCV (cv2).
"""
import sys, argparse, zlib, os
import numpy as np
import cv2
from PIL import Image

PALETTE_HEX = {
    'limeLit': 'F0E4C6', 'limeMid': 'CDBB92', 'limeShade': '76686A', 'basalt': '4F4B4C',
    'mudbrick': '9A6A44', 'timber': '5F4128', 'thatch': '8E7B3C', 'terracotta': 'B65A3C',
    'red': 'A33A2D', 'green': '5E7F3E', 'turquoise': '2E9C9A', 'indigo': '2F4468',
    'gold': 'D6AE45', 'deep': '3A3433',
}

PRESETS = {
    #            ab pull, L pull, L steps, mean-shift range, grain, rim darkening
    'light':  dict(s_ab=.45, s_l=.45, steps=8, sr=14, grain=.020, rim=.80),
    'medium': dict(s_ab=.65, s_l=.75, steps=7, sr=20, grain=.035, rim=.70),
    'strong': dict(s_ab=.80, s_l=.92, steps=6, sr=26, grain=.050, rim=.62),
}


def hex_rgb(h):
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def palette_lab():
    rgb = np.array([hex_rgb(h) for h in PALETTE_HEX.values()], np.uint8).reshape(1, -1, 3)
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)  # OpenCV 8-bit Lab


def paint(rgba, strength='medium', seed=0):
    p = PRESETS[strength]
    rgba = np.asarray(rgba)
    rgb, alpha = rgba[..., :3].copy(), rgba[..., 3].copy()
    mask = alpha > 8
    # 0. fill the transparent area so the filters do not pull the background colour into the edge
    hole = (~mask).astype(np.uint8) * 255
    filled = cv2.inpaint(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), hole, 4, cv2.INPAINT_TELEA)
    # 1. flatten
    flat = cv2.pyrMeanShiftFiltering(filled, sp=6, sr=p['sr'], maxLevel=1)
    flat = cv2.bilateralFilter(flat, 5, 25, 5)
    lab = cv2.cvtColor(cv2.cvtColor(flat, cv2.COLOR_BGR2RGB), cv2.COLOR_RGB2LAB).astype(np.float32)
    # 2. palette pull (chroma only; OpenCV 8-bit Lab has a,b centred on 128)
    pal = palette_lab()
    h, w = lab.shape[:2]
    ab = lab[..., 1:].reshape(-1, 2)
    d = ((ab[:, None, :] - pal[None, :, 1:]) ** 2).sum(-1)
    near = pal[d.argmin(1)][:, 1:]
    ab2 = ab * (1 - p['s_ab']) + near * p['s_ab']
    L = lab[..., 0].reshape(-1)
    # 3. value steps, computed over the opaque pixels only so a big empty margin cannot skew them
    lo, hi = np.percentile(lab[..., 0][mask], [1, 99]) if mask.any() else (0, 255)
    step = max((hi - lo) / p['steps'], 1.0)
    Lq = np.clip(np.round((L - lo) / step) * step + lo, 0, 255)
    L2 = L * (1 - p['s_l']) + Lq * p['s_l']
    # 4. grain: paper (fine) and dry-brush (short horizontal streaks), seeded
    rng = np.random.RandomState(seed & 0xFFFFFFFF)
    fine = cv2.GaussianBlur(rng.randn(h, w).astype(np.float32), (0, 0), 1.2)
    fine /= max(fine.std(), 1e-6)
    streak = cv2.GaussianBlur(rng.randn(h, w).astype(np.float32), (0, 0), sigmaX=5.0, sigmaY=0.9)
    streak /= max(streak.std(), 1e-6)
    grain = (fine * .6 + streak * .8).reshape(-1)
    L2 = np.clip(L2 + grain * p['grain'] * 255, 0, 255)
    out_lab = np.dstack([L2.reshape(h, w), ab2.reshape(h, w, 2)]).astype(np.uint8)
    out = cv2.cvtColor(out_lab, cv2.COLOR_LAB2RGB).astype(np.float32)
    # 5. rim: darken a 2 px band just inside the silhouette
    inner = cv2.erode(mask.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=2).astype(bool)
    band = mask & ~inner
    soft = cv2.GaussianBlur(band.astype(np.float32), (0, 0), .8)
    out = out * (1 - soft[..., None] * (1 - p['rim']))
    res = np.dstack([np.clip(out, 0, 255), alpha]).astype(np.uint8)
    res[~mask, :3] = 0
    return res


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('dst')
    ap.add_argument('--strength', default='medium', choices=list(PRESETS))
    ap.add_argument('--seed', type=int, default=None)
    a = ap.parse_args(argv)
    seed = a.seed if a.seed is not None else zlib.crc32(os.path.basename(a.src).encode())
    im = Image.open(a.src).convert('RGBA')
    res = paint(np.asarray(im), a.strength, seed)
    Image.fromarray(res, 'RGBA').save(a.dst)
    print('painted (%s, seed %d) -> %s' % (a.strength, seed, a.dst))


if __name__ == '__main__':
    main()
