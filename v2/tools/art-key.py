#!/usr/bin/env python3
"""Key a sprite generated on flat magenta (#FF00FF) into a transparent 512x512 PNG.

  python3 v2/tools/art-key.py IN.png OUT.png [--fit-foot W | --fit-top Y] [--size 512]

Without --fit-foot the whole image is scaled to --size, because the prompt files
already ask for the composition in percentages (footprint bottom corner about 12
percent above the bottom edge). With --fit-foot W (384 for most buildings, 512 for
the castle and the wall) the sprite is trimmed, scaled so its opaque width is W
px and placed with its lowest opaque point on y = 448, centred on x = 256.

It prints what it measured so a bad composition is visible, not silently fixed:
bounding box, top of the sprite (y), bottom (y), and leftover magenta.
Needs Pillow and numpy only.

Measured on castle t1 attempts A and B: the generator draws the tower much taller than the spec (width:height about
1.2, spec about 1.7), so --fit-foot 512 puts the top at y=20 (A) and y=0 (B), against the spec's y=150. For tiered
buildings use --fit-top Y: the bottom corner stays at y=448 and the foot comes out narrower.
"""
import sys, argparse
import numpy as np
from PIL import Image

CANVAS_BOTTOM = 448  # footprint bottom corner (ART-ORDER.md section 1)


def smoothstep(x, a, b):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def key_magenta(rgb):
    """rgb: float array HxWx3 in 0..255. Returns (rgb_despilled, alpha 0..1)."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    m = np.minimum(r, b) - g  # how magenta a pixel is: high R and B with low G
    alpha = 1.0 - smoothstep(m, 80.0, 190.0)
    # Despill: only blue is pulled down. Warm browns and reds have B < G already,
    # so they are untouched; a magenta fringe has B > G and loses that excess.
    spill = (b > g) & (alpha < 0.999)
    # also treat the one-pixel ring around transparent areas as edge
    edge = alpha < 0.999
    k = edge.copy()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        k |= np.roll(np.roll(edge, dy, 0), dx, 1)
    sel = k & (b > g)
    b2 = np.where(sel, g + (b - g) * 0.1, b)
    r2 = np.where(sel & (r > g), g + (r - g) * 0.75, r)  # a little red too, spill tints red
    out = np.stack([r2, g, b2], axis=-1)
    # Edge colour: the outer two pixels of every silhouette take the colour of the nearest solid interior pixel.
    # Anti-aliased edge pixels against magenta are pink however much is despilled; this removes the pink rim.
    from scipy import ndimage as ndi
    interior = ndi.binary_erosion(alpha > 0.98, iterations=2)
    if interior.any():
        idx = ndi.distance_transform_edt(~interior, return_distances=False, return_indices=True)
        near = out[idx[0], idx[1]]
        ring = ~interior & (alpha > 0.0)
        out = np.where(ring[..., None], near, out)
    return out, alpha


def measure(rgba):
    a = rgba[..., 3] > 8
    ys, xs = np.where(a)
    if len(ys) == 0:
        return None
    rgb = rgba[..., :3].astype(float)
    m = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
    left_mag = int(((m > 70) & a).sum())
    return dict(x0=int(xs.min()), x1=int(xs.max()), y_top=int(ys.min()), y_bottom=int(ys.max()),
                width=int(xs.max() - xs.min() + 1), opaque_px=int(a.sum()), magenta_left=left_mag)


def clip_diamond(rgba, width, margin=6, cx=256, bottom=448):
    """Remove everything below the lower edges of the footprint diamond (bottom corner at (cx,bottom), given width).
    Used to cut a ground rim the generator painted outside a building's walls. The upper half is never touched."""
    hw, hh = width / 2.0, width / 4.0
    cy = bottom - hh
    ys, xs = np.mgrid[0:rgba.shape[0], 0:rgba.shape[1]]
    limit = hh * (1 - np.abs(xs - cx) / hw) + margin
    outside = (ys > cy) & ((ys - cy) > limit)
    out = rgba.copy(); out[outside, 3] = 0
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('dst')
    ap.add_argument('--fit-foot', type=float, default=None, help='opaque width in px after fitting (384 or 512)')
    ap.add_argument('--fit-top', type=float, default=None, help='instead of a width: scale so the top of the sprite lands on this y (bottom stays at 448)')
    ap.add_argument('--clip-diamond', type=float, default=None, help='after fitting: cut everything below the footprint diamond of this width (px), to remove a baked ground rim')
    ap.add_argument('--clip-margin', type=float, default=6)
    ap.add_argument('--size', type=int, default=512)
    a = ap.parse_args(argv)

    im = Image.open(a.src).convert('RGB')
    rgb = np.asarray(im).astype(float)
    rgb2, alpha = key_magenta(rgb)
    rgba = np.dstack([np.clip(rgb2, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    out = Image.fromarray(rgba, 'RGBA')

    if a.fit_foot or a.fit_top:
        arr = np.asarray(out)
        opq = arr[..., 3] > 8
        ys, xs = np.where(opq)
        if len(ys) == 0:
            sys.exit('nothing opaque after keying: is the background really #FF00FF?')
        crop = out.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        s = a.fit_foot / crop.width if a.fit_foot else (CANVAS_BOTTOM - a.fit_top) / crop.height
        if crop.width * s > a.size + 0.5:
            sys.exit('fitted width %d exceeds the canvas; use a lower --fit-top' % round(crop.width * s))
        crop = crop.resize((max(1, round(crop.width * s)), max(1, round(crop.height * s))), Image.LANCZOS)
        canvas = Image.new('RGBA', (a.size, a.size), (0, 0, 0, 0))
        x = a.size // 2 - crop.width // 2
        y = CANVAS_BOTTOM - crop.height
        canvas.paste(crop, (x, y), crop)
        out = canvas
    else:
        if out.size != (a.size, a.size):
            if out.width != out.height:
                sys.exit(f'image is {out.width}x{out.height}, not square; use --fit-foot')
            # premultiplied resize so the edge does not pick up a dark halo
            arr = np.asarray(out).astype(float)
            pm = arr[..., :3] * (arr[..., 3:4] / 255.0)
            def rs(chan):
                return np.asarray(Image.fromarray(chan.astype(np.float32), 'F').resize((a.size, a.size), Image.LANCZOS))
            al = rs(arr[..., 3])
            cs = [rs(pm[..., i]) for i in range(3)]
            al_c = np.clip(al, 0, 255)
            div = np.maximum(al_c / 255.0, 1e-4)
            col = np.stack([np.clip(c / div, 0, 255) for c in cs], axis=-1)
            out = Image.fromarray(np.dstack([col, al_c]).astype(np.uint8), 'RGBA')

    if a.clip_diamond:
        out = Image.fromarray(clip_diamond(np.asarray(out), a.clip_diamond, a.clip_margin), 'RGBA')
    out.save(a.dst)
    mt = measure(np.asarray(out))
    print('keyed ->', a.dst)
    if mt:
        print('  bbox x %d..%d (width %d), top y %d, bottom y %d, magenta left over: %d px' %
              (mt['x0'], mt['x1'], mt['width'], mt['y_top'], mt['y_bottom'], mt['magenta_left']))
        print('  spec: bottom corner near y=448, top y per tier (castle t1 about 150)')
    return mt


if __name__ == '__main__':
    main()
