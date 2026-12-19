#!/usr/bin/env python3
"""Measure a castle sprite in the real game at real size.

  python3 v2/tools/art-measure.py LABEL=sprite.png [LABEL=sprite.png ...] [--out DIR] [--width 420] [--height 800]

For each sprite: copies v2 to a temp folder (the repo is never touched), drops the sprite in as
assets/city/bld_castle_t1.png, opens the game in Chromium (Playwright) at a phone viewport, and
saves a screenshot plus a crop of the castle at device pixels. A baseline with art off (the
code-drawn castle) is saved too. Then prints, per sprite:
  - on-screen width in CSS px,
  - WCAG luminance contrast of the sprite's pixels against the ground (ground sampled from the
    flattest empty patches of the baseline screenshot),
  - the share of the sprite's area that is nearly invisible against the ground (contrast < 1.25),
  - the contrast of its darkest and lightest tercile.
Needs: Chromium via Playwright (node, global), Pillow, numpy.
"""
import os, sys, shutil, subprocess, tempfile, time, json, argparse
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); V2 = os.path.abspath(os.path.join(HERE, '..'))

def lin(c):
    c = c / 255.0; return np.where(c <= .03928, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def lum(rgb):
    rgb = np.asarray(rgb, float); l = lin(rgb); return .2126 * l[..., 0] + .7152 * l[..., 1] + .0722 * l[..., 2]
def contrast(l1, l2):
    hi = np.maximum(l1, l2); lo = np.minimum(l1, l2); return (hi + .05) / (lo + .05)

NODE = r"""
const {chromium}=require('playwright');
(async()=>{const [url,out,w,h,clip]=process.argv.slice(2);const c=JSON.parse(clip);
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:2});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()=='error')errs.push(m.text())});
await p.goto(url);await p.waitForTimeout(900);
await p.screenshot({path:out+'_full.png'});
const info=await p.evaluate(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return {left:r.left,top:r.top,width:r.width}});
const s=info.width/1000;
await p.screenshot({path:out+'_crop.png',clip:{x:info.left+(500-c.hw)*s,y:info.top+(262-c.hh)*s,width:2*c.hw*s,height:2*c.hh*s}});
console.log(JSON.stringify({scale:s,errs}));await b.close();})();
"""

def run_shot(port, qs, out, w, h):
    js = os.path.join(os.path.dirname(out), '_shot.js'); open(js, 'w').write(NODE)
    env = dict(os.environ, NODE_PATH=subprocess.check_output(['npm', 'root', '-g']).decode().strip())
    r = subprocess.run(['node', js, f'http://localhost:{port}/index.html?{qs}', out, str(w), str(h), json.dumps({'hw': 190, 'hh': 190})],
                       capture_output=True, text=True, env=env, timeout=120)
    if r.returncode: sys.exit('screenshot failed: ' + r.stderr[-400:])
    return json.loads(r.stdout.strip().splitlines()[-1])

def ground_sample(img):
    """Mean colour of the empty ground: the open band below the perimeter wall (no roads, no UI)."""
    a = np.asarray(img.convert('RGB')).astype(float); H, W = a.shape[:2]
    y0, y1 = int(H * .70), int(H * .83); band = a[y0:y1, int(W * .03):int(W * .97)]
    return band.reshape(-1, 3).mean(0), float(band.std(axis=(0, 1)).mean())

def stats(sprite_png, ground_rgb, onscreen_w):
    sp = np.asarray(Image.open(sprite_png).convert('RGBA')); op = sp[..., 3] > 8
    l = lum(sp[..., :3][op]); lg = float(lum(ground_rgb)); c = contrast(l, lg)
    order = np.argsort(l); n = len(l)
    return dict(opaque_px=int(op.sum()), contrast_mean=float(c.mean()), invisible_share=float((c < 1.25).mean()),
                dark_tercile=float(c[order[:n // 3]].mean()), light_tercile=float(c[order[-(n // 3):]].mean()),
                bbox_w=int(np.ptp(np.where(op.any(0))[0]) + 1), bbox_h=int(np.ptp(np.where(op.any(1))[0]) + 1))

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('items', nargs='+'); ap.add_argument('--out', default=None)
    ap.add_argument('--width', type=int, default=420); ap.add_argument('--height', type=int, default=800); a = ap.parse_args()
    out = a.out or tempfile.mkdtemp(prefix='artmeasure_'); os.makedirs(out, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='v2copy_'); dst = os.path.join(tmp, 'v2')
    shutil.copytree(V2, dst, ignore=shutil.ignore_patterns('test', '.git', '__pycache__'))
    port = 8700 + (os.getpid() % 200)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port)], cwd=dst, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    try:
        base = run_shot(port, 'debug=1&fresh=1&art=0', os.path.join(out, 'baseline_codedrawn'), a.width, a.height)
        g, gstd = ground_sample(Image.open(os.path.join(out, 'baseline_codedrawn_full.png')))
        print('ground sample (device px): rgb %s, band std %.1f, CSS scale %.3f -> castle is %.0f CSS px wide' %
              (np.round(g).astype(int).tolist(), gstd, base['scale'], 250 * base['scale']))
        for it in a.items:
            label, path = it.split('=', 1)
            os.makedirs(os.path.join(dst, 'assets', 'city'), exist_ok=True)
            shutil.copy(path, os.path.join(dst, 'assets', 'city', 'bld_castle_t1.png'))
            subprocess.check_call([sys.executable, os.path.join(dst, 'tools', 'art-manifest.py')], stdout=subprocess.DEVNULL)
            info = run_shot(port, 'debug=1&fresh=1', os.path.join(out, label), a.width, a.height)
            st = stats(path, g, 250 * info['scale'])
            print('\n[%s] console errors: %s' % (label, info['errs'] or 'none'))
            print('  sprite opaque bbox %dx%d of 512; shown %.0f CSS px wide' % (st['bbox_w'], st['bbox_h'], 250 * info['scale']))
            print('  contrast vs ground: mean %.2f, darkest third %.2f, lightest third %.2f' % (st['contrast_mean'], st['dark_tercile'], st['light_tercile']))
            print('  nearly invisible against the ground (contrast < 1.25): %.0f%% of its area' % (100 * st['invisible_share']))
            print('  files: %s_full.png, %s_crop.png' % (os.path.join(out, label), os.path.join(out, label)))
    finally:
        srv.terminate(); shutil.rmtree(tmp, ignore_errors=True)
    b = os.path.join(out, 'baseline_codedrawn'); print('\nbaseline (code-drawn castle): %s_full.png, %s_crop.png' % (b, b))

if __name__ == '__main__':
    main()
