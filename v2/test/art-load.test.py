"""Browser test: art images survive a failed request, wait instead of showing old sprites, and one bad frame never stops the render loop.
Needs `python3 -m http.server 8765` running inside v2/ ."""
import sys, time
from playwright.sync_api import sync_playwright
fail = 0
def ok(c, m):
    global fail
    if not c: fail += 1; print('FAIL', m)
URL = 'http://localhost:8765/index.html?debug=1&fresh=1'
with sync_playwright() as pw:
    b = pw.chromium.launch()
    # A: first request of every picture is aborted; retries must bring them in
    p = b.new_page(viewport={'width': 420, 'height': 800}); seen = {}
    def route(r):
        u = r.request.url.split('?')[0]
        if '/city/' in u and u not in seen: seen[u] = 1; r.abort()
        else: r.continue_()
    p.route('**/*.png', route); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(URL); p.wait_for_timeout(1000)
    ok(p.evaluate("ART.building('castle')") is None and p.evaluate("ART.waiting('castle')") is True, 'after a failed first request the picture is waiting, not drawn in code')
    p.wait_for_timeout(5500)
    ok(p.evaluate("ART.building('castle') !== null"), 'castle picture arrives after the retry')
    ok(p.evaluate("ART.waiting('castle')") is False, 'no longer waiting')
    p.close()
    # B: a throwing frame must not stop the loop
    p = b.new_page(viewport={'width': 420, 'height': 800}); p.goto(URL); p.wait_for_timeout(800)
    p.evaluate("""() => { const o = E.tick; window.__n = 0; window.__calls = 0; E.tick = dt => { window.__calls++; if (window.__n++ < 3) throw new Error('boom'); return o.call(E, dt); }; }""")
    p.wait_for_timeout(1200)
    ok(p.evaluate("window.__calls") > 20, 'render loop still running after three throwing frames')
    p.close()
    # C: permanently failing picture falls back to the code sprite
    p = b.new_page(viewport={'width': 420, 'height': 800}); p.route('**/city/bld_castle.png*', lambda r: r.abort()); p.goto(URL); p.wait_for_timeout(12500)
    ok(p.evaluate("ART.building('castle')") is None and p.evaluate("ART.waiting('castle')") is False, 'after three failed tries the code sprite takes over')
    # D: even when requestAnimationFrame never fires again, a picture that arrives late triggers a repaint
    p = b.new_page(viewport={'width': 420, 'height': 800})
    p.add_init_script("window.__first = false; const o = window.requestAnimationFrame; window.requestAnimationFrame = f => { if (!window.__first) { window.__first = true; return o(f); } return 0; };")
    p.route('**/city/bld_*.png*', lambda r: (time.sleep(.6), r.continue_()))   # المباني فقط: التأخير متسلسل وعدد الصور يكبر
    p.goto(URL, wait_until='domcontentloaded')   # العدّاد يُركَّب فوراً قبل وصول الصور
    p.evaluate("() => { window.__sprites = 0; const o = ART.drawSprite; ART.drawSprite = function () { window.__sprites++; return o.apply(this, arguments); }; }")
    for _ in range(30):
        p.wait_for_timeout(500)
        if p.evaluate("window.__sprites") > 0: break
    ok(p.evaluate("window.__sprites") > 0, 'a late picture repaints the city although the frame loop is stalled')
    b.close()
print('ALL PASS' if not fail else f'{fail} FAIL')
sys.exit(1 if fail else 0)
