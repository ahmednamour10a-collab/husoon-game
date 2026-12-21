#!/usr/bin/env python3
"""Measure a building sprite in the real game at real size.

  python3 v2/tools/art-measure.py LABEL=sprite.png [LABEL=sprite.png ...] [--plot castle] [--slot bld_castle.png] [--out DIR]

Copies v2 to a temp folder (the repo is never touched), drops each sprite in as assets/city/<slot>, opens the game
(Chromium via Playwright, 420x800 at 2x, fresh save) and saves, per sprite: a full screenshot and a crop around the
plot. A baseline with art off (the code-drawn building) is saved too. Prints per sprite:
  - the contrast of the sprite's pixels against the ground that is really under that lot (taken from the game's own
    ground canvas, so it follows the painted or code surface),
  - the darkest and lightest thirds, and the share of the sprite that nearly disappears (contrast below 1.25).
Needs: Chromium via Playwright (node, global), Pillow, numpy.
"""
import os, sys, shutil, subprocess, tempfile, time, json, argparse
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); V2 = os.path.abspath(os.path.join(HERE, '..'))

def lin(c):
    c = c / 255.0; return np.where(c <= .03928, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def lum(rgb):
    l = lin(np.asarray(rgb, float)); return .2126 * l[..., 0] + .7152 * l[..., 1] + .0722 * l[..., 2]
def contrast(l1, l2):
    return (np.maximum(l1, l2) + .05) / (np.minimum(l1, l2) + .05)

NODE = r"""
const {chromium}=require('playwright');
(async()=>{const [url,out,w,h,plot]=process.argv.slice(2);
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:2});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()=='error')errs.push(m.text())});
await p.goto(url);await p.waitForTimeout(1200);
await p.evaluate(id=>{if(!(E.S&&E.S.b&&E.S.b[id]&&E.S.b[id].lv>0)){E.startBuild(id);}const [x,y]=pos(D.PLOT[id]);camY=y-VH/scale*.55;clampCam();},plot);await p.waitForTimeout(2500);
const info=await p.evaluate(id=>{const pl=D.PLOT[id],[x,y]=pos(pl),lw=LOTS[id][2],K=1.5;
  const d=groundCv.getContext('2d').getImageData(Math.round((x-lw*.35)*K),Math.round((y-lw*.12)*K),Math.round(lw*.7*K),Math.round(lw*.24*K)).data;let r=0,g=0,bb=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];bb+=d[i+2];n++}
  const xy=plotXY(id);return {xy,lotW:lw,ground:[r/n,g/n,bb/n],scale:document.querySelector('canvas').getBoundingClientRect().width/1000}},plot);
await p.screenshot({path:out+'_full.png'});
const cw=+w,cx=Math.max(0,info.xy[0]-190),cy=Math.max(0,info.xy[1]-300);
await p.screenshot({path:out+'_crop.png',clip:{x:cx,y:cy,width:Math.min(380,cw-cx),height:Math.min(400,+h-cy)}});
console.log(JSON.stringify({errs,...info}));await b.close();})();
"""

def run_shot(port, qs, out, w, h, plot):
    js = os.path.join(os.path.dirname(out), '_shot.js'); open(js, 'w').write(NODE)
    env = dict(os.environ, NODE_PATH=subprocess.check_output(['npm', 'root', '-g']).decode().strip())
    r = subprocess.run(['node', js, f'http://localhost:{port}/index.html?{qs}', out, str(w), str(h), plot], capture_output=True, text=True, env=env, timeout=120)
    if r.returncode: sys.exit('screenshot failed: ' + r.stderr[-500:])
    return json.loads(r.stdout.strip().splitlines()[-1])

def stats(sprite_png, ground_rgb):
    sp = np.asarray(Image.open(sprite_png).convert('RGBA')); op = sp[..., 3] > 8
    l = lum(sp[..., :3][op]); lg = float(lum(ground_rgb)); c = contrast(l, lg); order = np.argsort(l); n = len(l)
    return dict(contrast_mean=float(c.mean()), invisible_share=float((c < 1.25).mean()), dark_tercile=float(c[order[:n // 3]].mean()),
                light_tercile=float(c[order[-(n // 3):]].mean()), bbox_w=int(np.ptp(np.where(op.any(0))[0]) + 1), bbox_h=int(np.ptp(np.where(op.any(1))[0]) + 1))

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('items', nargs='+'); ap.add_argument('--out', default=None)
    ap.add_argument('--plot', default='castle', help='plot id the sprite is drawn on (castle, farm1, houses1, ...)')
    ap.add_argument('--slot', default=None, help='file name in assets/city (default bld_<type of the plot>.png)')
    ap.add_argument('--width', type=int, default=420); ap.add_argument('--height', type=int, default=800); a = ap.parse_args()
    out = a.out or tempfile.mkdtemp(prefix='artmeasure_'); os.makedirs(out, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='v2copy_'); dst = os.path.join(tmp, 'v2')
    shutil.copytree(V2, dst, ignore=shutil.ignore_patterns('test', '.git', '__pycache__', 'staged'))
    ptype = ''.join(ch for ch in a.plot if not ch.isdigit()); slot = a.slot or f'bld_{ptype}.png'
    port = 8700 + (os.getpid() % 200)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port)], cwd=dst, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.0)
    try:
        for f in os.listdir(os.path.join(dst, 'assets', 'city')): os.remove(os.path.join(dst, 'assets', 'city', f))   # only the sprite under test
        subprocess.check_call([sys.executable, os.path.join(dst, 'tools', 'art-manifest.py')], stdout=subprocess.DEVNULL)
        base = run_shot(port, 'debug=1&fresh=1&speed=500&art=0', os.path.join(out, 'baseline_codedrawn'), a.width, a.height, a.plot)
        g = np.array(base['ground']); print('ground under the lot (from the game): rgb %s; lot width %d world px = %.0f CSS px' % (np.round(g).astype(int).tolist(), base['lotW'], base['lotW'] * base['scale']))
        for it in a.items:
            label, path = it.split('=', 1)
            shutil.copy(path, os.path.join(dst, 'assets', 'city', slot))
            subprocess.check_call([sys.executable, os.path.join(dst, 'tools', 'art-manifest.py')], stdout=subprocess.DEVNULL)
            info = run_shot(port, 'debug=1&fresh=1&speed=500', os.path.join(out, label), a.width, a.height, a.plot)
            st = stats(path, g)
            print('\n[%s] console errors: %s' % (label, info['errs'] or 'none'))
            print('  sprite opaque box %dx%d of 512' % (st['bbox_w'], st['bbox_h']))
            print('  contrast vs ground: mean %.2f, darkest third %.2f, lightest third %.2f' % (st['contrast_mean'], st['dark_tercile'], st['light_tercile']))
            print('  nearly invisible against the ground (contrast < 1.25): %.0f%% of its area' % (100 * st['invisible_share']))
            print('  files: %s_full.png, %s_crop.png' % (os.path.join(out, label), os.path.join(out, label)))
    finally:
        srv.terminate(); shutil.rmtree(tmp, ignore_errors=True)
    b = os.path.join(out, 'baseline_codedrawn'); print('\nbaseline (code-drawn building): %s_full.png, %s_crop.png' % (b, b))

if __name__ == '__main__':
    main()
