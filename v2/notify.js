/* إشعارات محلية (تطبيق أندرويد فقط): عند مغادرة اللعبة نجدول مواعيد المؤقّتات الجارية، وعند العودة نلغيها. */
const NOTIFY = (() => {
  const PREF = 'husoon_v2_notes', MERGE = 10 * 60e3, MAX = 8, QUIET_FROM = 23, QUIET_TO = 8;
  const native = () => typeof window !== 'undefined' && window.HusoonNative;
  let on = true; try { on = localStorage.getItem(PREF) !== '0'; } catch (e) { }

  /* الليل (١١ مساءً – ٨ صباحاً) بلا إزعاج: الموعد يتأخر للصبح */
  function awake(at) { const d = new Date(at), h = d.getHours(); if (h >= QUIET_TO && h < QUIET_FROM) return at; if (h >= QUIET_FROM) d.setDate(d.getDate() + 1); d.setHours(QUIET_TO, 0, 0, 0); return d.getTime(); }

  /* دالة صافية: الحالة ← قائمة [{at, text}]. names(kind, obj) يعطي نص السطر */
  function plan(S, now, speed, names) {
    const list = [], add = (end, text) => { const at = now + (end - S.clock) / speed; if (at - now >= 60e3) list.push({ at: Math.round(awake(at)), text }); };
    for (const [id, b] of Object.entries(S.b)) if (b.up) add(b.up.end, names('build', { id, to: b.up.to }));
    for (const t of Object.values(S.train)) add(t.end, names('train', t));
    if (S.heal) add(S.heal.end, names('heal'));
    if (S.tech && S.tech.cur) add(S.tech.cur.end, names('tech', S.tech.cur));
    for (const m of S.marches) add(m.state === 'out' ? 2 * m.arrive - m.start : m.back, names('march'));
    list.sort((a, b) => a.at - b.at);
    /* المتقاربة (خلال ١٠ دقائق) إشعار واحد بموعد آخرها */
    const out = [];
    for (const n of list) { const g = out[out.length - 1]; if (g && n.at - g.first <= MERGE) { g.at = n.at; g.lines.push(n.text); } else out.push({ first: n.at, at: n.at, lines: [n.text] }); }
    return out.slice(0, MAX).map(g => ({ at: g.at, text: g.lines.join('، ') }));
  }

  return {
    plan, awake,
    get available() { return !!native(); },
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem(PREF, on ? '1' : '0'); } catch (e) { } if (native()) { if (on) native().askPermission(); else native().cancel(); } },
    ask() { if (on && native()) native().askPermission(); },
    leave(S, speed, names) { if (native()) native().schedule(JSON.stringify(on ? plan(S, Date.now(), speed, names) : [])); },
    back() { if (native()) native().cancel(); },
  };
})();
if (typeof window !== 'undefined') window.NOTIFY = NOTIFY;
