'use strict';
/* =====================================================================
   حصون المجد v2 — المحرك (بلا أي لمس للصفحة)
   الوقت كله بمللي ثانية «زمن اللعبة»: S.clock. السرعة تُضرب من الخارج (للاختبار فقط).
   ===================================================================== */
const E = (() => {
  const KEY = 'husoon_v2_save';
  let S = null, speed = 1, listeners = [];
  const emit = (t, d) => listeners.forEach(f => { try { f(t, d); } catch (e) { console.error(e); } });
  const on = f => listeners.push(f);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- الحالة ---------- */
  function fresh() {
    return {
      v: 2, clock: 0, saved: Date.now(), traps: 0, garrison: {}, ship: { day: -1, used: 0 },
      res: { ...D.START },
      b: { castle: { lv: 1, store: 0, up: null }, wall: { lv: 1, store: 0, up: null } },
      army: {}, wounded: {}, train: {}, heal: null, marches: [], nextId: 1,
      camp: { cleared: 0, left: D.CAMP_ATTEMPTS, day: 0, cc: {}, cleft: D.CITY_ATTEMPTS }, evt: { day: -1, pts: 0, got: 0, capRound: null, wk: 0, last: null }, mk: { day: -1, taken: [] }, ev: { week: -1, siege: null, sleft: D.SIEGE_ATTEMPTS, sday: -1 }, dinar: D.DINAR_START, cos: { own: {}, eq: {} }, al: null,
      shieldUntil: 0, nextRaid: 6 * 3600e3, log: [], obj: 0, tokenDay: -1, starving: false,
      prince: { xp: 0, steel: 0, shards: 0, boxes: 0, gear: {}, eq: {}, wins: 0 },
      stats: { trained: 0, wins: 0, losses: 0, raids: 0 },
      heroes: { own: {}, squad: [], draw: { left: D.DRAWS_PER_DAY, day: 0, pity: 0, n: 0 } }, tech: { lv: {}, cur: null },
    };
  }
  const plotType = id => D.PLOT[id].type;
  const bOf = id => S.b[id];
  const lvlOfPlot = id => (S.b[id] && S.b[id].lv) || 0;
  const lvOf = type => { let m = 0; for (const p of D.PLOTS) if (p.type === type) m = Math.max(m, lvlOfPlot(p.id)); return m; };
  const sumLv = type => { let m = 0; for (const p of D.PLOTS) if (p.type === type) m += lvlOfPlot(p.id); return m; };
  const castleLv = () => S.b.castle.lv;
  const dayIdx = () => Math.floor(S.clock / D.DAY_MS);
  const sumVals = o => Object.values(o).reduce((a, b) => a + b, 0);

  /* ---------- حسابات مشتقة ---------- */
  const outOf = id => { const b = S.b[id]; if (!b || b.lv < 1) return 0; const t = D.B[plotType(id)]; return t.res ? Math.round(D.outPerHour(t.mult * D.PLOT[id].m, b.lv) * (1 + (S.tech ? techB(t.res) : 0)) * (1 + vipB())) : 0; };
  const out2Of = id => { const b = S.b[id], t = D.B[plotType(id)]; if (!b || b.lv < 1 || !t.also) return 0; return Math.round(D.outPerHour(t.mult * D.PLOT[id].m * t.also.iron, b.lv) * (1 + vipB())); };
  const capOf = id => outOf(id) * D.STORE_HOURS, cap2Of = id => out2Of(id) * D.STORE_HOURS;
  function rates() { const r = { food: 0, wood: 0, stone: 0, iron: 0, gold: 0 };
    for (const p of D.PLOTS) { const t = D.B[p.type]; if (t.res) r[t.res] += outOf(p.id); if (t.also) r.iron += out2Of(p.id); } return r; }
  function troopsAll() { let n = sumVals(S.army); for (const m of S.marches) n += sumVals(m.army); for (const k in S.train) n += S.train[k].n; return n; }
  function upkeepPerHour() { let u = 0; const add = m => { for (const [k, n] of Object.entries(m)) u += n * D.upkeep(D.parse(k).t); };
    add(S.army); for (const m of S.marches) add(m.army); return u; }
  const popCap = () => D.popCap(castleLv(), lvOf('barracks') + lvOf('range') + lvOf('stable') + lvOf('workshop'));
  const popNow = () => troopsAll() + sumVals(S.wounded);
  const hospCap = () => { let c = 0; for (const p of D.PLOTS) if (p.type === 'hospital') c += D.hospitalCap(lvlOfPlot(p.id)) / 3; return Math.round(c * (1 + techB('heal'))); };
  const protectShare = () => Math.min(.8, D.protect(lvOf('storehouse')) + (lvOf('storehouse') > 0 ? techB('store') : 0));
  const NOB = { atk: {}, def: {}, hp: {}, volley: {}, loot: 0, saved: 0 };
  const statB = (u, t, b) => { const s = D.stat(u, t); b = b || NOB; const a = 1 + (b.atk[u] || 0), d = 1 + (b.def[u] || 0), h = 1 + (b.hp[u] || 0);
    return { ...s, atk: s.atk * a, def: s.def * d, hp: s.hp * h, pow: (s.atk * a + s.def * d) * (s.hp * h) / 60, vol: 1 + (b.volley[u] || 0) }; };
  const armyPower = (m, b) => Object.entries(m).reduce((a, [k, n]) => { const { u, t } = D.parse(k); return a + n * statB(u, t, b).pow; }, 0);
  const builders = () => D.builders(castleLv());
  const busyBuilds = () => D.PLOTS.filter(p => S.b[p.id] && S.b[p.id].up);
  const can = c => Object.entries(c).every(([r, v]) => S.res[r] >= v);
  const pay = c => { for (const [r, v] of Object.entries(c)) S.res[r] -= v; };
  const give = c => { for (const [r, v] of Object.entries(c)) S.res[r] += v; };

  /* ---------- البناء (قرارات 22-27) ---------- */
  function buildInfo(id) {
    const p = D.PLOT[id], t = p.type, b = S.b[id], cur = b ? b.lv : 0, to = cur + 1, cl = castleLv();
    const req = []; let ok = true; const add = (txt, v) => { req.push({ txt, ok: v }); if (!v) ok = false; };
    const info = { id, type: t, cur, to, req, cost: null, secs: 0, ok: false, err: '', maxed: false };
    if (cl < p.unlock) { info.err = 'locked'; info.unlockAt = p.unlock; return info; }
    if (b && b.up) { info.err = 'busy'; return info; }
    if (t === 'castle') {
      if (cur >= D.MAXL) { info.maxed = true; return info; }
      const need = D.NEED[to];
      add('السور مستوى ' + (to - 1), lvOf('wall') >= to - 1);
      add(D.B[need].n + ' مستوى ' + (to - 1), lvOf(need) >= to - 1);
    } else {
      if (cur >= cl) { info.err = 'cap'; info.capAt = cl; return info; }
      if (cur >= D.MAXL) { info.maxed = true; return info; }
      add('القلعة مستوى ' + to, cl >= to);
    }
    info.cost = D.cost(t, to); info.secs = Math.max(D.buildSecs(t, to) <= 15 ? D.buildSecs(t, to) : 15, Math.round(D.buildSecs(t, to) * Math.max(.3, 1 - Math.min(.25, techB('build')) - gearB('build')) / (1 + vipB())));
    add('الموارد كافية', can(info.cost));
    for (const [r, v] of Object.entries(info.cost)) if (S.res[r] < v && rates()[r] === 0) { const pr = Object.entries(D.B).find(([, x]) => x.res === r || (x.also && x.also[r])); if (pr) add('لا إنتاج من ' + D.RN[r] + ': ابنِ ' + pr[1].n, false); }
    add('عامل بناء فارغ', busyBuilds().length < builders());
    info.ok = ok; return info;
  }
  function startBuild(id) {
    const i = buildInfo(id); if (!i.ok) return { ok: false, err: i.err || 'req' };
    pay(i.cost);
    const b = S.b[id] || (S.b[id] = { lv: 0, store: 0, up: null });
    b.up = { to: i.to, start: S.clock, end: S.clock + i.secs * 1000 };
    emit('build', { id, to: i.to }); return { ok: true };
  }
  /* ---------- الأحداث ---------- */
  const weekIdx = () => Math.floor(dayIdx() / D.EV_WEEK);
  function evPts(cat, base) { if (base > 0) alPts(base); }          // نقاط التحالف الأسبوعية فقط؛ نقاط الأحداث اليومية في evScore
  /* ---- الأحداث اليومية الثمانية ---- */
  const evIdx = () => dayIdx() % D.EVT.length, evCur = () => D.EVT[evIdx()];
  const evCap = () => D.EVT_CAP, evRound = () => Math.min(D.EVT_ROUNDS - 1, Math.floor((S.clock % D.DAY_MS) / (D.DAY_MS / D.EVT_ROUNDS)));
  const rivalPts = (ev, i, round) => Math.min(evCap(), Math.round(D.rivalFrac(ev, i) * evCap() * (round + 1) / D.EVT_ROUNDS));
  const rivalCapRound = (ev, i) => { const f = D.rivalFrac(ev, i); return f < 1 ? Infinity : Math.ceil(D.EVT_ROUNDS / f) - 1; };
  function evRank() { const v = S.evt, ev = v.day, r = evRound(); let ahead = 0;
    for (let i = 0; i < D.EVT_RIVALS; i++) { if (v.pts >= evCap() && v.capRound != null) { if (rivalCapRound(ev, i) <= v.capRound) ahead++; } else if (rivalPts(ev, i, r) >= v.pts && v.pts < evCap()) ahead++; }
    return 1 + ahead; }
  function grantGear(type, startLv) { const p = P(), pool = [];
    for (const s of D.SLOTS) if (slotOpen(s.id) && !p.gear[gearKey(s.id, type)]) pool.push(s.id);
    if (pool.length) { const slot = pool[Math.floor(Math.random() * pool.length)]; p.gear[gearKey(slot, type)] = { lv: startLv }; if (!p.eq[slot]) p.eq[slot] = type; return { slot, type, lv: startLv }; }
    for (const s of D.SLOTS) { const g = p.gear[gearKey(s.id, type)]; if (g && g.lv < startLv) { g.lv = startLv; return { slot: s.id, type, lv: startLv, raised: true }; } }
    p.shards += D.BOX_DUP_SHARDS; return { dup: true, type, shards: D.BOX_DUP_SHARDS }; }
  function evScore(cat, n) { const v = S.evt, cur = evCur(); if (!v || !(n > 0)) return;
    if (cur.id !== cat) return;
    if (v.pts >= evCap()) return; v.pts = Math.min(evCap(), v.pts + Math.round(n));
    if (v.pts >= evCap() && v.capRound == null) v.capRound = evRound();
    while (v.got < D.EVT_TIERS.length && v.pts >= D.EVT_TIERS[v.got] * evCap()) evClaim(v.got++); }
  function evClaim(i) { const rw = D.EVT_RW[i], cl = castleLv(), h = D.outPerHour(1, Math.max(1, cl)) * rw.h, p = P(), cur = evCur(), out = { i, res: {}, steel: rw.steel, shards: rw.shards };
    out.res = { food: Math.round(h), wood: Math.round(h) }; if (cl >= D.RES_UNLOCK.stone) out.res.stone = Math.round(h * .5); if (cl >= D.RES_UNLOCK.iron) out.res.iron = Math.round(h * .3); if (cl >= D.RES_UNLOCK.gold) out.res.gold = Math.round(h * .15);
    give(out.res); p.steel += rw.steel; p.shards += rw.shards;
    if (rw.medals && cur.id === 'research') { out.medals = rw.medals * Math.ceil(cl / 6); for (const id of Object.keys(H().own)) addMedals(id, out.medals); }
    if (rw.box && cur.id === 'heroes') { HG().shards = (HG().shards || 0) + D.HG.eventShards; out.hgShards = D.HG.eventShards; }
    if (rw.box) { out.box = grantGear(cur.box, D.EVT_BOX_LV); addDinar(D.DINAR_FREE.milestone6); }
    S.evt.wk = (S.evt.wk || 0) + 1; emit('evmile', { i, rw: out, ev: cur.id }); return out; }
  function evSettle() { const v = S.evt; if (v.day < 0) return; const done = v.pts >= evCap(); let res = null;
    if (done) { const rank = evRank(), t = D.EVT_RANK.find(x => rank <= x.max); if (t) { const p = P(); p.steel += t.steel; p.shards += t.shards; S.res.gold += t.gold * (castleLv() >= D.RES_UNLOCK.gold ? 1 : 0); res = { rank, ...t }; } else res = { rank };
      v.last = { ev: v.day % D.EVT.length, pts: v.pts, rank, rw: res }; emit('evrank', v.last); }
    else v.last = { ev: v.day % D.EVT.length, pts: v.pts, rank: null }; }
  function evInfo() { const w = weekIdx(), v = S.ev, t = S.evt, cur = evCur(), inW = dayIdx() - w * D.EV_WEEK, round = evRound(), cap = evCap();
    const rivals = []; for (let i = 0; i < D.EVT_RIVALS; i++) rivals.push({ n: D.RIVAL_NAMES[i % D.RIVAL_NAMES.length], pts: rivalPts(t.day, i, round) });
    rivals.push({ n: 'أنت', me: true, pts: t.pts }); rivals.sort((a, b) => b.pts - a.pts);
    return { week: w, ev: cur, idx: evIdx(), daysLeft: D.EV_WEEK - inW, pts: t.pts, cap, got: t.got, round: round + 1, rounds: D.EVT_ROUNDS, msLeft: D.DAY_MS - (S.clock % D.DAY_MS), rank: evRank(), board: rivals.slice(0, 8), capped: t.pts >= cap, last: t.last || null,
      tiers: D.EVT_TIERS.map((f, i) => ({ at: Math.round(f * cap), done: i < t.got, rw: D.EVT_RW[i] })), next: D.EVT.map((x, i) => ({ n: x.n, id: x.id, in: (i - evIdx() + D.EVT.length) % D.EVT.length })),
      siege: D.EVC ? { city: D.EVC, left: v.sleft, days: D.SIEGE_DAYS - inW, cleared: !!S.camp.cc[D.EVC.id] } : null }; }
  /* ---- السوق: عروض تجار محاكون «مؤقت» ---- */
  function marketOffers() { const d = dayIdx(), ml = lvOf('market'), tk = S.mk && S.mk.day === d ? S.mk.taken : [], base = D.SHIP.base, R = ['food', 'wood', 'stone', 'iron'].filter(r => castleLv() >= D.RES_UNLOCK[r]), out = [];
    if (ml < 1 || R.length < 2) return out;
    for (let i = 0; i < D.MARKET_OFFERS; i++) { const g = R[Math.floor(D.hash01(d + 3, i * 2) * R.length)]; let w = R[Math.floor(D.hash01(d + 5, i * 2 + 1) * R.length)]; if (w === g) w = R[(R.indexOf(g) + 1) % R.length];
      const amt = Math.round((300 + 200 * ml) * (.6 + .8 * D.hash01(d + 9, i)) / 10) * 10, rate = .85 + .3 * D.hash01(d + 11, i), want = Math.max(10, Math.round(amt * base[g] / base[w] * rate / 10) * 10);
      out.push({ i, who: D.RIVAL_NAMES[(i * 3 + d) % D.RIVAL_NAMES.length], give: g, gAmt: amt, want: w, wAmt: want, taken: tk.includes(i) }); }
    return out; }
  function marketAccept(i) { const o = marketOffers()[i]; if (!o || o.taken || S.res[o.want] < o.wAmt) return false; S.res[o.want] -= o.wAmt; S.res[o.give] += o.gAmt;
    if (!S.mk || S.mk.day !== dayIdx()) S.mk = { day: dayIdx(), taken: [] }; S.mk.taken.push(i); return true; }
  function watchWarn() { if (lvOf('watch') >= 4 && !S.warned && castleLv() >= D.SHIELD_UNTIL_CASTLE && S.clock >= S.shieldUntil && S.nextRaid - S.clock <= D.WATCH_SOON && S.nextRaid > S.clock) { S.warned = true; emit('raidsoon', { inMs: S.nextRaid - S.clock }); } }
  function evSync() {
    watchWarn(); vipSync();                                              // تدوير الأسبوع والحصار واليوم والحدث
    const w = weekIdx(), v = S.ev, t = S.evt, inW = dayIdx() - w * D.EV_WEEK;
    if (t.day !== dayIdx()) { evSettle(); t.day = dayIdx(); t.pts = 0; t.got = 0; t.capRound = null; }
    if (v.week !== w) { if (v.week >= 0 && (t.wk || 0) >= 1) addDinar(D.DINAR_FREE.weekly); t.wk = 0; v.week = w; v.siege = null; v.sday = -1; }
    const active = w % D.SIEGE_EVERY === D.SIEGE_EVERY - 1 && inW < D.SIEGE_DAYS;
    if (active && !v.siege) v.siege = { lv: Math.max(8, castleLv()) };
    if (!active) v.siege = null;
    D.EVC = v.siege ? D.evSiegeAt(w, v.siege.lv) : null;
    if (v.sday !== dayIdx()) { v.sday = dayIdx(); v.sleft = D.SIEGE_ATTEMPTS; } }
  /* ---------- المتجر (دنانير تُكسب باللعب؛ لا شراء بمال حقيقي في هذه النسخة) ---------- */
  function addDinar(n) { S.dinar += n; emit('dinar', { n }); }
  const shopDay = () => D.SHOP.filter(x => x.kind !== 'autocollect')[dayIdx() % D.SHOP.filter(x => x.kind !== 'autocollect').length].id;
  const shopPrice = id => { const it = D.SHOPI[id]; return id === shopDay() ? Math.round(it.price * (1 - D.SHOP_DAILY_OFF)) : it.price; };
  function shopBuy(id) { const it = D.SHOP.find(x => x.id === id); if (!it) return { ok: false, err: 'none' }; if (S.cos.own[id]) return { ok: false, err: 'owned' };
    const p = shopPrice(id); if (S.dinar < p) return { ok: false, err: 'dinar' }; S.dinar -= p; S.cos.own[id] = true; if (it.kind !== 'autocollect') S.cos.eq[it.kind] = id; emit('shopbuy', { id }); return { ok: true }; }
  function shopEquip(kind, id) { if (id && !S.cos.own[id]) return false; if (id) S.cos.eq[kind] = id; else delete S.cos.eq[kind]; return true; }
  const eqItem = kind => D.SHOPI[S.cos.eq[kind]] || null;
  /* ---------- التحالف والعرش (محاكاة محلية؛ واجهة واحدة ليبدّلها Firebase لاحقاً) ---------- */
  const weekFrac = () => (S.clock - weekIdx() * D.EV_WEEK * D.DAY_MS) / (D.EV_WEEK * D.DAY_MS);
  const alMembers = () => !S.al ? 0 : S.al.bot ? D.AL_BOT[S.al.bot].members : 1 + D.AL.BOT_PER_NEW;
  function alScore(id, w, frac) { if (id === 'me') { const base = S.al && !S.al.bot ? 40 * Math.min(1, frac) : S.al && S.al.bot ? D.alBotScore(S.al.bot, w, frac) : 0; return base + (S.al ? S.al.pts : 0); } return D.alBotScore(id, w, frac); }
  function alStandings(w, frac) { if (!S.al) return []; const rows = D.AL_BOTS.filter(b => b.id !== S.al.bot).map(b => ({ id: b.id, n: b.n, members: b.members, score: alScore(b.id, w, frac) }));
    rows.push({ id: 'me', n: S.al.name, members: alMembers(), score: alScore('me', w, frac), me: true }); return rows.sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, rank: i + 1 })); }
  function alJoin(botId) { if (S.al) return { ok: false, err: 'in' }; if (castleLv() < D.AL.MIN_CASTLE) return { ok: false, err: 'castle' }; if (lvOf('alliance') < 1) return { ok: false, err: 'nobuild' };
    const b = D.AL_BOT[botId]; if (!b) return { ok: false, err: 'none' }; S.al = { name: b.n, bot: botId, pts: 0, week: weekIdx() }; emit('alliance', { joined: b.n }); return { ok: true }; }
  function alCreate(name) { if (S.al) return { ok: false, err: 'in' }; if (castleLv() < D.AL.MIN_CASTLE) return { ok: false, err: 'castle' }; if (lvOf('alliance') < 1) return { ok: false, err: 'nobuild' };
    name = String(name || '').trim().slice(0, 24); if (name.length < 2) return { ok: false, err: 'name' }; S.al = { name, bot: null, pts: 0, week: weekIdx() }; emit('alliance', { joined: name }); return { ok: true }; }
  function alLeave() { if (!S.al) return false; S.al = null; return true; }
  function alPts(n) { if (S.al && n > 0) S.al.pts += n; }
  function alHelp(id) { const b = S.b[id]; if (!S.al || !b || !b.up || b.up.helped) return { ok: false };
    const n = Math.min(D.AL.HELP_MAX, Math.floor((alMembers() - 1) / 2)), total = b.up.end - b.up.start, cut = Math.min(total * D.AL.HELP_PCT * n, Math.max(0, b.up.end - S.clock));
    b.up.end -= cut; b.up.helped = n; return { ok: true, n, cut }; }
  function alSync() { if (!S.al || S.al.week === weekIdx()) return; const w = S.al.week; S.al.week = weekIdx();   // أسبوع جديد: احسم العرش للأسبوع الماضي
    const st = alStandings(w, 1), me = st.find(r => r.me), mine = S.al.pts; S.al.pts = 0;
    if (mine < D.AL.MIN_PTS) { emit('althrone', { rank: me.rank, rw: null, short: true }); return; }
    const k = me.rank - 1, h = D.outPerHour(1, Math.max(1, castleLv())) * D.THRONE_HOURS[k], res = { food: h, wood: h, stone: Math.round(h * .5), gold: Math.round(h * .3) }, medals = D.THRONE_MEDALS[k] * Math.ceil(castleLv() / 6);
    give(res); if (medals) for (const id of Object.keys(H().own)) addMedals(id, medals); if (me.rank === 1) S.cos.own[D.THRONE_TITLE.id] = true;
    emit('althrone', { rank: me.rank, rw: { res, medals }, holder: st[0].n }); }
  function alInfo() { if (!S.al) return { joined: false, castleOk: castleLv() >= D.AL.MIN_CASTLE, bots: D.AL_BOTS };
    const w = weekIdx(), st = alStandings(w, weekFrac()); return { joined: true, name: S.al.name, members: alMembers(), pts: Math.floor(S.al.pts), need: D.AL.MIN_PTS, standings: st, holder: st[0].n, rank: st.find(r => r.me).rank, daysLeft: D.EV_WEEK - (dayIdx() - w * D.EV_WEEK) }; }
  function finishBuild(id) {
    const b = S.b[id]; b.lv = b.up.to; b.up = null; emit('built', { id, lv: b.lv }); evPts('build', D.EV_PTS.build); evScore('build', D.EVP.build(b.lv)); vipProg('build', 1); addXp(D.PXP.build(b.lv));
    if (D.PLOT[id].type === 'castle') emit('castle', { lv: b.lv });
  }
  function freeFinishInfo(id) { const b = S.b[id]; if (!b || !b.up) return null;
    const left = Math.max(0, (b.up.end - S.clock) / 1000), token = S.tokenDay !== dayIdx() && left <= D.TOKEN_SECS;
    return { left, free: left <= D.FREE_SECS, token }; }
  function finishFree(id) { const f = freeFinishInfo(id); if (!f) return false;
    if (f.free) { finishBuild(id); return true; }
    if (f.token) { S.tokenDay = dayIdx(); finishBuild(id); return true; } return false; }

  /* ---------- الجمع ---------- */
  function collect(id) { const b = S.b[id]; if (!b || !(b.store > 0 || b.store2 > 0)) return 0; const t = D.B[plotType(id)];
    const n = Math.floor(b.store); S.res[t.res] += n; b.store -= n; vipProg('collect', 1); if (t.also) { const n2 = Math.floor(b.store2 || 0); S.res.iron += n2; b.store2 = (b.store2 || 0) - n2; } evPts('eco', n / Math.max(1, D.outPerHour(1, castleLv())) * D.EV_PTS.ecoPerHour); return n; }
  function collectAll() { let n = 0; for (const p of D.PLOTS) if (D.B[p.type].res) n += collect(p.id); return n; }

  /* ---------- التدريب ---------- */
  function trainInfo(u, t) {
    const bt = D.U[u].bld, bl = lvOf(bt), inf = { u, t, bt, bl, ok: false, err: '', max: 0 };
    if (bl < 1) { inf.err = 'nobuild'; return inf; }
    if (bl < D.TIER_NEED[t]) { inf.err = 'tier'; inf.need = D.TIER_NEED[t]; return inf; }
    if (S.train[bt]) { inf.err = 'busy'; return inf; }
    const pc = D.unitCost(u, t); let m = 25 * bl + D.TENT.batch * sumLv('tent');
    for (const [r, v] of Object.entries(pc)) m = Math.min(m, Math.floor(S.res[r] / v));
    m = Math.min(m, popCap() - popNow());
    inf.max = Math.max(0, m); inf.ok = inf.max > 0; if (!inf.ok) inf.err = popCap() - popNow() <= 0 ? 'pop' : 'res';
    return inf;
  }
  const tentSpeed = () => Math.min(D.TENT.speedMax, D.TENT.speed * sumLv('tent'));
  function train(u, t, n) {
    const inf = trainInfo(u, t); n = Math.floor(n);
    if (!inf.ok || n < 1 || n > inf.max) return { ok: false, err: inf.err || 'qty' };
    const pc = D.unitCost(u, t), tot = {}; for (const r in pc) tot[r] = pc[r] * n; pay(tot);
    S.train[inf.bt] = { key: D.key(u, t), n, start: S.clock, end: S.clock + n * D.unitSecs(u, t, inf.bl) / (1 + techB('train') + tentSpeed() + gearB('train')) * 1000 };
    emit('train', { u, t, n }); return { ok: true };
  }
  function healInfo() { const w = S.wounded, cost = {}; let n = 0;
    for (const [k, c] of Object.entries(w)) { const { u, t } = D.parse(k); n += c;
      for (const [r, v] of Object.entries(D.unitCost(u, t))) cost[r] = (cost[r] || 0) + Math.ceil(v * D.healShare * c); }
    return { n, cost, busy: !!S.heal, ok: n > 0 && !S.heal && can(cost), secs: n * D.healSecs / (1 + .04 * (lvOf('hospital') - 1)) / (1 + techB('heal')) }; }
  function heal() { const i = healInfo(); if (!i.ok) return false; pay(i.cost);
    S.heal = { items: { ...S.wounded }, start: S.clock, end: S.clock + i.secs * 1000 }; S.wounded = {}; emit('heal', i); return true; }



  /* ---------- البحوث ---------- */
  const techLv = id => (S.tech.lv[id] || 0);
  const techB = id => techLv(id) * D.TECH[id].per;
  /* ---------- الأمير والعتاد ---------- */
  const P = () => S.prince || (S.prince = { xp: 0, steel: 0, shards: 0, boxes: 0, gear: {}, eq: {}, wins: 0 });
  const princeLv = () => D.princeLv(P().xp);
  const slotOpen = id => princeLv() >= D.SLOTS.find(s => s.id === id).at;
  const gearKey = (slot, type) => slot + ':' + type;
  const gearCap = () => Math.min(D.GEAR_MAX, D.SMITH_STEP * lvOf('smith'));
  function gearB(type) { let v = 0; const p = P(); for (const [slot, t] of Object.entries(p.eq)) { if (t !== type || !slotOpen(slot)) continue; const g = p.gear[gearKey(slot, t)]; if (g) v += D.gearEff(g.lv); } return v; }
  function addXp(n) { const p = P(), before = princeLv(); p.xp = Math.min(p.xp + n, D.PRINCE.xp.reduce((a, b) => a + b, 0)); if (princeLv() > before) emit('princeup', { lv: princeLv() }); }
  function gearInfo(slot, type) { const g = P().gear[gearKey(slot, type)]; if (!g) return { own: false };
    const to = g.lv + 1, info = { own: true, lv: g.lv, to, cap: gearCap(), req: [], ok: false };
    if (g.lv >= D.GEAR_MAX) { info.err = 'max'; return info; }
    info.cost = { steel: D.gearSteel(g.lv), shards: D.gearShards(to) };
    info.req.push({ txt: 'الحدّاد يسمح بمستوى ' + to, ok: to <= info.cap }); info.req.push({ txt: 'حديد الصلب والشظايا كافية', ok: P().steel >= info.cost.steel && P().shards >= info.cost.shards });
    info.ok = info.req.every(r => r.ok); return info; }
  function gearUp(slot, type) { const i = gearInfo(slot, type); if (!i.ok) return false; const p = P(); p.steel -= i.cost.steel; p.shards -= i.cost.shards; p.gear[gearKey(slot, type)].lv = i.to; return true; }
  function equip(slot, type) { const p = P(); if (!slotOpen(slot)) return false; if (type === null) { delete p.eq[slot]; return true; } if (!p.gear[gearKey(slot, type)]) return false; p.eq[slot] = type; return true; }
  function openBox(startLv) { const p = P(); if (p.boxes < 1) return null; p.boxes--;
    const pool = []; for (const s of D.SLOTS) if (slotOpen(s.id)) for (const t of Object.keys(D.GEAR_TYPES)) if (!p.gear[gearKey(s.id, t)]) pool.push([s.id, t]);
    if (!pool.length) { p.shards += D.BOX_DUP_SHARDS; return { dup: true, shards: D.BOX_DUP_SHARDS }; }
    const [slot, type] = pool[Math.floor(Math.random() * pool.length)]; p.gear[gearKey(slot, type)] = { lv: startLv || 1 }; if (!p.eq[slot]) p.eq[slot] = type; return { slot, type, lv: startLv || 1 }; }
  function gearLoot(campLv) { const p = P(); p.wins++; const L = { steel: D.GEAR_DROP.steel(campLv), shards: D.GEAR_DROP.shards(campLv), box: p.wins % D.GEAR_DROP.boxEvery === 0 ? 1 : 0 };
    p.steel += L.steel; p.shards += L.shards; p.boxes += L.box; L.hgShards = D.HG.shardsFor(campLv); HG().shards = (HG().shards || 0) + L.hgShards; return L; }
  const acadLv = () => lvOf('academy');
  function techInfo(id) { const t = D.TECH[id], cur = techLv(id), to = cur + 1, info = { id, cur, to, req: [], ok: false, err: '', cost: null, secs: 0 };
    if (t.res && castleLv() < D.RES_UNLOCK[t.res]) { info.err = 'locked'; info.unlockAt = D.RES_UNLOCK[t.res]; return info; }
    if (cur >= D.TECH_MAX) { info.err = 'max'; return info; }
    if (S.tech.cur && S.tech.cur.id === id) { info.err = 'doing'; return info; }
    info.cost = D.techCost(id, to); info.secs = Math.round(D.techSecs(to) / (1 + gearB('research')));
    const add = (txt, v) => { info.req.push({ txt, ok: v }); };
    add('دار العلوم مستوى ' + to * D.TECH_ACAD_PER, acadLv() >= to * D.TECH_ACAD_PER);
    add('الموارد كافية', can(info.cost)); add('لا بحث جارٍ', !S.tech.cur);
    info.ok = info.req.every(r => r.ok); return info; }
  function techStart(id) { const i = techInfo(id); if (!i.ok) return false; pay(i.cost); S.tech.cur = { id, to: i.to, start: S.clock, end: S.clock + i.secs * 1000 }; emit('tech', { id }); return true; }
  function techFinish() { const c = S.tech.cur; S.tech.lv[c.id] = c.to; S.tech.cur = null; evPts('build', D.EV_PTS.tech); evScore('research', D.EVP.research(c.to)); vipProg('tech', 1); emit('techdone', { id: c.id, lv: c.to }); }

  /* ---------- الأبطال ---------- */
  const H = () => S.heroes;
  const heroLv = id => (H().own[id] || { lv: 0 }).lv;
  const hallLv = () => lvOf('heroes');
  const slots = () => D.heroSlots(hallLv());
  const busyHeroes = () => { const s = new Set(); for (const m of S.marches) for (const id of (m.heroes || [])) s.add(id); return s; };
  const freeSquad = () => { const b = busyHeroes(); return H().squad.filter(id => !b.has(id)); };
  function heroBonus(ids) {
    const b = { atk: {}, def: {}, hp: {}, volley: {}, loot: 0, saved: 0 };
    for (const u of D.UTYPES) { const g = gearB(u); b.atk[u] = techB('atk') + g; b.def[u] = techB('def') + g; b.hp[u] = techB('hp'); }
    for (const id of ids) { const h = D.HERO[id], lv = heroLv(id); if (!h || !lv) continue;
      const lvb = D.heroLvBonus(lv) * (1 + gearB('heroes'));
      for (const k of ['atk', 'def', 'hp']) b[k][h.cls] = (b[k][h.cls] || 0) + lvb;
      const v = D.skillVal(h), k = h.sk.k;
      if (k === 'loot' || k === 'saved') b[k] += v; else b[k][h.cls] = (b[k][h.cls] || 0) + v; }
    return b;
  }
    /* ---------- VIP: منفصل، نقاطه من المهام اليومية فقط ---------- */
  const VP = () => S.vip || (S.vip = { pts: 0, day: -1, prog: {}, done: {}, box: -1 });
  const vipLv = () => D.vipLv(VP().pts), vipB = () => D.VIP.speed * vipLv();
  function vipSync() { const v = VP(); if (v.day !== dayIdx()) { v.day = dayIdx(); v.prog = {}; v.done = {}; } }
  function vipProg(id, n) { vipSync(); const v = VP(), t = D.VIP.tasks.find(x => x.id === id); if (!t || v.done[id]) return false; v.prog[id] = Math.min(t.goal, (v.prog[id] || 0) + n);
    if (v.prog[id] >= t.goal) { const b = vipLv(); v.done[id] = true; v.pts += t.pts; emit('viptask', { id, pts: t.pts }); if (vipLv() > b) emit('viplv', { lv: vipLv() }); } return true; }
  function vipGiftDay() { const v = VP(), d = dayIdx(); return v.streakDay === d ? v.streak : (v.streakDay === d - 1 ? v.streak % D.VIP.streak + 1 : 1); }
  function vipCheckin() { vipSync(); const v = VP(); if (v.done.login) return null; const day = vipGiftDay(), g = D.VIP.gift(day), cl = castleLv(), h = D.outPerHour(1, Math.max(1, cl)) * g.hours, res = { food: Math.round(h), wood: Math.round(h) };
    if (cl >= D.RES_UNLOCK.stone) res.stone = Math.round(h * .5); if (cl >= D.RES_UNLOCK.iron) res.iron = Math.round(h * .3);
    vipProg('login', 1); v.streak = day; v.streakDay = dayIdx(); give(res); P().steel += g.steel; P().shards += g.shards; emit('vipgift', { day, res, ...g }); return { day, res, ...g }; }
  function vipBoxInfo() { vipSync(); const lv = vipLv(), v = VP(); return { lv, ok: lv >= 1 && v.box !== dayIdx(), got: v.box === dayIdx(), rw: D.VIP.box(lv) }; }
  function vipBoxOpen() { const i = vipBoxInfo(); if (!i.ok) return null; const cl = castleLv(), h = D.outPerHour(1, Math.max(1, cl)) * i.rw.hours, res = { food: Math.round(h), wood: Math.round(h) };
    if (cl >= D.RES_UNLOCK.stone) res.stone = Math.round(h * .5); if (cl >= D.RES_UNLOCK.iron) res.iron = Math.round(h * .3);
    give(res); P().steel += i.rw.steel; P().shards += i.rw.shards; VP().box = dayIdx(); return { res, steel: i.rw.steel, shards: i.rw.shards }; }
  function vipInfo() { vipSync(); const v = VP(), lv = vipLv(), nx = lv < D.VIP.max ? D.vipNeed(lv + 1) : null;
    const gd = vipGiftDay();
    return { streak: gd, gift: D.VIP.gift(gd), lv, pts: v.pts, from: lv ? D.vipNeed(lv) : 0, next: nx, speed: vipB(), march: D.vipMarch(lv), marchAt: D.VIP.marchAt, box: vipBoxInfo(),
      tasks: D.VIP.tasks.map(t => ({ ...t, prog: v.prog[t.id] || 0, done: !!v.done[t.id] })) }; }
  /* ---------- عتاد الأبطال ---------- */
  const HG = () => S.hgear || (S.hgear = { inv: {}, on: {} });
  const hgPoints = id => Object.values(HG().on[id] || {}).reduce((a, b) => a + b, 0);
  const hgColour = id => D.hgColour(hgPoints(id)), hgMult = id => D.HG.mult[hgColour(id)];
  const hgAdd = (kind, tier, n) => { const k = kind + ':' + tier, v = HG().inv; v[k] = (v[k] || 0) + (n || 1); };
  function hgEquip(id, kind, tier) { const g = HG(), o = g.on[id] || (g.on[id] = {}), k = kind + ':' + tier; if (!H().own[id] || !(g.inv[k] > 0) || tier <= (o[kind] || 0)) return false;
    g.inv[k]--; if (!g.inv[k]) delete g.inv[k]; if (o[kind]) hgAdd(kind, o[kind]); o[kind] = tier; return true; }
  function hgMerge(kind, tier) { const g = HG(), k = kind + ':' + tier; if (tier >= D.HG.maxTier || (g.inv[k] || 0) < D.HG.merge) return false; g.inv[k] -= D.HG.merge; if (!g.inv[k]) delete g.inv[k]; hgAdd(kind, tier + 1); return true; }
  function hgCraft(kind) { const g = HG(); if (!D.HG.kinds.some(k => k.id === kind) || (g.shards || 0) < D.HG.craft) return false; g.shards -= D.HG.craft; hgAdd(kind, 1); return true; }
  const hgDrop = tier => { const ks = D.HG.kinds, kind = ks[Math.floor(Math.random() * ks.length)].id; hgAdd(kind, tier); return { kind, tier }; };
  const heroCapOf = ids => ids.reduce((a, id) => a + Math.round(D.heroCap(heroLv(id)) * hgMult(id)), 0);
  const capNow = ids => Math.round((D.marchCap(castleLv()) + heroCapOf(ids)) * (1 + techB('cap')));
  function heroUnlocks() {
    for (const h of D.HEROES) { const o = H().own[h.id]; if (o && o.early && !o.conv && castleLv() >= h.unlock) { o.conv = true; o.medals += D.DUP_MEDALS; emit('dup', { id: h.id, n: D.DUP_MEDALS }); } }
    for (const h of D.HEROES) if (castleLv() >= h.unlock && !H().own[h.id]) {
      H().own[h.id] = { lv: 1, medals: D.HERO_START_MEDALS };
      if (H().squad.length < slots()) H().squad.push(h.id);
      emit('hero', { id: h.id }); }
    H().squad = H().squad.slice(0, Math.max(slots(), 0));
  }

  /* ---------- السحب اليومي المجاني ---------- */
  const rnd = () => { const d = H().draw; d.n = (d.n || 0) + 1; let x = Math.sin(d.n * 12.9898 + S.clock * 0.001 + (S.stats.trained + S.stats.wins) * 78.233) * 43758.5453; return x - Math.floor(x); };
  const drawPool = () => D.HEROES.filter(h => !H().own[h.id] && h.unlock > castleLv() && h.unlock <= castleLv() + D.DRAW_AHEAD);
  function drawInfo() { const d = H().draw; return { left: d.left, max: D.DRAWS_PER_DAY, pity: d.pity, pool: drawPool().map(h => h.id), ok: d.left > 0 && Object.keys(H().own).length > 0 }; }
  function draw() {
    const d = H().draw; if (d.left < 1) return null; const owned = Object.keys(H().own); if (!owned.length) return null;
    d.left--; evScore('heroes', D.EVP.draw); const pool = drawPool(), r = rnd(); let res;
    const wantRecruit = pool.length && (d.pity + 1 >= D.DRAW_PITY || r < D.DRAW_ODDS.recruit);
    if (wantRecruit) { const h = pool[Math.floor(rnd() * pool.length)]; H().own[h.id] = { lv: 1, medals: D.HERO_START_MEDALS, early: true };
      if (H().squad.length < slots()) H().squad.push(h.id); d.pity = 0; res = { kind: 'recruit', id: h.id }; }
    else { d.pity++; const big = r >= 1 - D.DRAW_ODDS.big, id = owned[Math.floor(rnd() * owned.length)], n = D.drawMedals(castleLv(), big);
      addMedals(id, n); res = { kind: 'medals', id, n, big }; }
    res.left = d.left; emit('draw', res); return res; }

  function heroInfo(id) { const h = D.HERO[id], o = H().own[id];
    if (!o) return { id, locked: true, unlock: h.unlock };
    const cap = hallLv(), up = D.heroUpCost(o.lv), info = { id, lv: o.lv, medals: o.medals, up, stars: D.heroStars(h), cap, squad: H().squad.includes(id), busy: busyHeroes().has(id),
      skill: D.skillVal(h), capBonus: Math.round(D.heroCap(o.lv) * hgMult(id)), hgPts: hgPoints(id), hgCol: hgColour(id), hgMult: hgMult(id), hgOn: { ...(HG().on[id] || {}) }, lvBonus: D.heroLvBonus(o.lv) };
    info.ok = o.lv < cap && o.lv < D.MAXL && o.medals >= up; info.err = o.lv >= D.MAXL ? 'max' : o.lv >= cap ? 'hall' : o.medals < up ? 'medals' : '';
    return info; }
  function heroUp(id) { const i = heroInfo(id); if (!i.ok) return false; H().own[id].medals -= i.up; H().own[id].lv++; evPts('train', D.EV_PTS.hero); evScore('heroes', D.EVP.hero(i.lv + 1)); emit('heroup', { id, lv: i.lv + 1 }); return true; }
  function squadToggle(id) { const sq = H().squad;
    if (!H().own[id] || busyHeroes().has(id)) return false;
    const i = sq.indexOf(id); if (i >= 0) { sq.splice(i, 1); return true; }
    if (sq.length >= slots()) return false; sq.push(id); return true; }
  function addMedals(id, n) { if (H().own[id]) H().own[id].medals += n; }

  /* ---------- السوق ---------- */
  function convert(from, to, amt) { const ml = lvOf('market');
    if (ml < 1 || from === to || castleLv() < D.RES_UNLOCK[to] || amt < 1 || S.res[from] < amt) return 0;
    const got = Math.floor(amt * (1 - D.marketFee(ml))); S.res[from] -= amt; S.res[to] += got; return got; }

  /* ---------- المعركة: مراحل (قرارات 1-3) ---------- */
  const K_LETHAL = 3.0;                                  // مؤقت: ضبط طول المعركة نحو ٨ جولات
  const PRI = { inf: ['cav', 'inf', 'sie', 'arc'], arc: ['inf', 'cav', 'sie', 'arc'], sie: ['inf', 'sie', 'cav', 'arc'], cav: ['inf', 'sie', 'cav', 'arc'] }, PRI_REAR = ['arc', 'sie', 'inf', 'cav'];   // كل صنف يلاحق من يتفوّق عليه
  function simulate(attMap, defMap, opt = {}) {
    const mk = (m, side) => Object.entries(m).filter(([, n]) => n > 0).map(([k, n]) => { const { u, t } = D.parse(k), s = D.stat(u, t);
      return { k, u, t, side, n0: n, s, hp: n * s.hp, n }; });
    const A = mk(attMap, 0), Dg = mk(defMap, 1), attMul = opt.attMul || 1, defMul = opt.defMul || 1;
    for (const [gs, b] of [[A, opt.attBonus], [Dg, opt.defBonus]]) if (b) for (const g of gs) { const s = statB(g.u, g.t, b); g.s = s; g.hp = g.n0 * s.hp; }
    const alive = g => g.hp > 0.0001, cnt = g => Math.ceil(g.hp / g.s.hp - 1e-9);
    const phaseOf = r => r <= 1 ? 1 : r <= 6 ? 2 : 3;
    const names = ['', 'الرمي', 'الاشتباك', 'الحسم'];
    const rep = { rounds: 0, phases: [null, { n: names[1], lostA: 0, lostD: 0 }, { n: names[2], lostA: 0, lostD: 0 }, { n: names[3], lostA: 0, lostD: 0 }], counters: {} };
    const power = gs => gs.filter(alive).reduce((a, g) => a + cnt(g) * g.s.pow, 0);
    const mulCounter = (au, du, r) => { const key = au + '>' + du; const m = D.COUNTER[key]; if (m) rep.counters[key] = (rep.counters[key] || 0) + 1; return m || 1; };
    for (let r = 1; r <= 10; r++) {
      if (!A.some(alive) || !Dg.some(alive)) break;
      rep.rounds = r; const ph = phaseOf(r), dmg = new Map();
      const act = (side, mine, foes) => { const mul = side === 0 ? attMul : defMul;
        for (const g of mine.filter(alive)) {
          if (ph === 1 && g.s.rng < 3) continue;                         // الرمي: ذوو المدى فقط
          const pri = (g.u === 'cav' && ph >= 2) ? PRI_REAR : PRI[g.u]; let tg = null;
          for (const pu of pri) { tg = foes.find(f => alive(f) && f.u === pu); if (tg) break; }
          if (!tg) continue;
          let screen = 1;                                                  // مشاة العدو تحجب فرساننا عن مؤخرته (مؤقت)
          if (g.u === 'cav' && ph >= 2 && tg.u !== 'inf') { const live = foes.filter(alive), tot = live.reduce((x, f) => x + f.hp, 0), inf = live.filter(f => f.u === 'inf').reduce((x, f) => x + f.hp, 0); screen = 1 - D.SCREEN * (tot ? inf / tot : 0); }
          const atk = g.s.atk * mul * (g.u === 'sie' ? D.SIEGE_FIELD : 1), raw = cnt(g) * atk * (atk / (atk + tg.s.def)) * mulCounter(g.u, tg.u) * screen * K_LETHAL * (ph === 1 ? (g.s.vol || 1) : 1);
          dmg.set(tg, (dmg.get(tg) || 0) + raw);
        } };
      act(0, A, Dg); act(1, Dg, A);
      for (const [g, d] of dmg) { const before = g.hp; g.hp = Math.max(0, g.hp - d); rep.phases[ph][g.side === 0 ? 'lostA' : 'lostD'] += (before - g.hp) / g.s.hp; }
    }
    const dead = gs => Object.fromEntries(gs.map(g => [g.k, g.n0 - (alive(g) ? cnt(g) : 0)]).filter(([, v]) => v > 0));
    const left = gs => Object.fromEntries(gs.filter(alive).map(g => [g.k, cnt(g)]));
    const pA = power(A), pD = power(Dg);
    rep.attDead = dead(A); rep.defDead = dead(Dg); rep.attLeft = left(A); rep.defLeft = left(Dg);
    rep.win = pD <= 0 ? true : pA <= 0 ? false : pA > pD;
    rep.attPower = armyPower(attMap, opt.attBonus); rep.defPower = armyPower(defMap, opt.defBonus);
    return rep;
  }

  /* ---------- الغزو ---------- */
  /* ---------- حملة المدن ---------- */
  function cityBonus(c, army) {                                    // أثر التحصين والأرض والقائد على الحامية، وأثر الأرض على المهاجم
    const tot = armyPower(army), shares = {}; for (const [k, n] of Object.entries(army)) { const { u, t } = D.parse(k); shares[u] = (shares[u] || 0) + (tot ? n * D.stat(u, t).pow / tot : 0); }
    const share = D.breakShare(c, shares), neu = D.cityFort(c) ? D.siegeNeutral(c, share) : 0, fort = D.cityFort(c) * (1 - neu), T = D.TERR[c.terr];
    const def = { atk: {}, def: {}, hp: {}, volley: {}, loot: 0, saved: 0 };
    for (const u of D.UTYPES) { def.atk[u] = 0; def.def[u] = fort + ((T.def || {})[u] || 0); def.hp[u] = fort; def.volley[u] = u === 'arc' ? c.dvol : 0; }
    def.atk[c.cmd.cls] += D.CMD_BONUS; def.def[c.cmd.cls] += D.CMD_BONUS;
    return { def, fort, neu, share, att: T.att || {} };
  }
  function cityForecast(army, heroes, i) { const c = typeof i === 'number' ? D.CITIES[i] : i, cb = cityBonus(c, army), bon = heroBonus(heroes || []);
    for (const u of D.UTYPES) bon.atk[u] = (bon.atk[u] || 0) + (cb.att[u] || 0);
    return { att: armyPower(army, bon), def: armyPower(D.cityComp(c), cb.def), fort: cb.fort, neu: cb.neu, share: cb.share }; }
  function cityInfo(i) { const c = typeof i === 'number' ? D.CITIES[i] : i, comp = D.cityComp(c), fb = cityBonus(c, {}), p = armyPower(comp, fb.def);
    return { lv: c.tg, city: c, name: c.n, comp, power: p, rec: Math.round(p), loot: D.cityLoot(c), first: D.cityFirst(c), fort: fb.fort,
      open: castleLv() >= c.lv, cleared: !!S.camp.cc[c.id], need: c.lv }; }
  function campInfo(lv) { if (D.isCity(lv)) { const c = D.cityOf(lv); return c ? cityInfo(c) : { lv, open: false, rec: 1, comp: {}, loot: {}, name: '—', power: 1 }; } const comp = D.campComp(lv); return { lv, comp, power: armyPower(comp), rec: D.campPower(lv), loot: D.campLoot(lv),
    open: lv <= clamp(S.camp.cleared + 1, 1, D.CAMP_MAX), cleared: S.camp.cleared >= lv }; }
  const marchSecs = army => { let sp = 9; for (const k of Object.keys(army)) if (army[k] > 0) sp = Math.min(sp, D.stat(D.parse(k).u, 1).spd);
    return sp > 8 ? 0 : D.CAMP_DIST / sp / (1 + vipB()); };
  function marchCheck(army, lv, heroes) {
    heroes = heroes || freeSquad();
    const a = Object.fromEntries(Object.entries(army).filter(([, n]) => n > 0)), n = sumVals(a), cap = capNow(heroes);
    if (lvOf('campaign') < 1) return { ok: false, err: 'nocamp' };
    if (n < 1) return { ok: false, err: 'empty' };
    for (const [k, v] of Object.entries(a)) if ((S.army[k] || 0) < v) return { ok: false, err: 'lack' };
    if (n > cap) return { ok: false, err: 'cap', cap };
    if (S.marches.length >= D.marchSlots(castleLv()) + D.vipMarch(vipLv())) return { ok: false, err: 'slots' };
    if ((lv > D.SIEGE_BASE ? S.ev.sleft : D.isCity(lv) ? S.camp.cleft : S.camp.left) < 1) return { ok: false, err: 'attempts' };
    if (!campInfo(lv).open) return { ok: false, err: 'locked' };
    return { ok: true, a, n, secs: marchSecs(a), cap, heroes };
  }
  function march(army, lv, heroes) {
    const c = marchCheck(army, lv, heroes); if (!c.ok) return c;
    for (const [k, v] of Object.entries(c.a)) { S.army[k] -= v; if (S.army[k] <= 0) delete S.army[k]; }
    if (lv > D.SIEGE_BASE) S.ev.sleft--; else if (D.isCity(lv)) S.camp.cleft--; else S.camp.left--; S.shieldUntil = 0;                                    // الإرسال يكسر درع ما بعد الغارة
    const m = { id: S.nextId++, army: c.a, lv, heroes: [...c.heroes], state: 'out', cobj: lv > D.SIEGE_BASE ? D.cityOf(lv) : null, start: S.clock, arrive: S.clock + c.secs * 1000, back: 0, rep: null, wounded: {}, loot: {} };
    S.marches.push(m); emit('march', m); return { ok: true, m };
  }
  function resolveArrival(m) {
    const bon = heroBonus(m.heroes || []), city = D.isCity(m.lv) ? (m.cobj || D.cityOf(m.lv)) : null; let cb = null;
    if (city) { cb = cityBonus(city, m.army); for (const u of D.UTYPES) bon.atk[u] = (bon.atk[u] || 0) + (cb.att[u] || 0); }
    const rep = simulate(m.army, city ? D.cityComp(city) : D.campComp(m.lv), { attMul: S.starving ? D.STARVE : 1, attBonus: bon, defBonus: cb && cb.def });
    rep.lv = m.lv; m.rep = rep;
    if (city) rep.city = { id: city.id, n: city.n, fort: D.cityFort(city), fortEff: cb.fort, neutral: cb.neu, terr: D.TERR[city.terr].n, cmd: city.cmd.n };
    const surv = rep.attLeft; let room = hospCap() - sumVals(S.wounded);
    if (S.heal) room -= sumVals(S.heal.items);
    m.wounded = {}; m.died = 0; m.hurt = 0;
    for (const [k, d] of Object.entries(rep.attDead)) { let w = Math.floor(d * Math.min(.95, .7 + bon.saved)); w = Math.max(0, Math.min(w, room)); room -= w; if (w) m.wounded[k] = w; m.hurt += w; m.died += d - w; }
    m.army = surv; m.loot = rep.win ? (city ? D.cityLoot(city) : D.campLoot(m.lv)) : {};
    let first = false; if (city && rep.win && !S.camp.cc[city.id]) { first = true; S.camp.cc[city.id] = true; for (const r in D.cityFirst(city).res) m.loot[r] = D.cityFirst(city).res[r]; }
    if (rep.win && bon.loot > 0) for (const r in m.loot) m.loot[r] = Math.round(m.loot[r] * (1 + bon.loot));
    m.medals = 0; if (rep.win) { m.medals = city ? (first ? D.cityFirst(city).medals : D.cityRepeatMedals(city)) : D.campMedals(m.lv); for (const id of (m.heroes || [])) addMedals(id, m.medals); }
    rep.heroes = [...(m.heroes || [])]; rep.medals = m.medals; rep.first = first;
    rep.loot = m.loot; rep.hurt = m.hurt; rep.died = m.died;
    S.stats[rep.win ? 'wins' : 'losses']++;
    if (rep.win && city && first) addDinar(city.ev ? D.DINAR_FREE.siege : D.DINAR_FREE.city);
    if (rep.win && !city) S.camp.cleared = Math.max(S.camp.cleared, m.lv);
    m.gear = null; if (rep.win) { vipProg('camp', 1); addXp(city ? D.PXP.city : D.PXP.camp(m.lv)); if (!city) m.gear = gearLoot(m.lv); }
    if (rep.win) evPts('war', city ? (city.ev ? D.EV_PTS.siege : D.EV_PTS.city) : D.EV_PTS.camp);
    m.state = 'back'; m.back = S.clock + (m.arrive - m.start);
    S.log.unshift({ t: S.clock, kind: 'camp', win: rep.win, lv: m.lv, city: city ? city.n : null }); S.log.length = Math.min(S.log.length, 30);
    emit('battle', { m, rep });
  }
  function resolveReturn(m) {
    for (const [k, v] of Object.entries(m.army)) S.army[k] = (S.army[k] || 0) + v;
    for (const [k, v] of Object.entries(m.wounded)) S.wounded[k] = (S.wounded[k] || 0) + v;
    give(m.loot); S.marches = S.marches.filter(x => x !== m); emit('return', m);
  }

  /* ---------- التحصينات (الخطوة ١، مؤقت) ---------- */
  const trapCap = () => D.TRAP.perWall * lvOf('wall');
  const garCap = () => D.GATE.cap * lvOf('gate');
  const garN = () => sumVals(S.garrison || {});
  const reinf = () => S.al ? D.reinfSlots(lvOf('gate')) * D.GATE.reinfPer * castleLv() : 0;
  const arrowPow = () => sumLv('arrow') * D.ARROW_POW;
  function defParts() { const b = heroBonus([]);
    return { army: armyPower(S.army, b), garrison: armyPower(S.garrison || {}, b) * D.GATE.mul, wall: lvOf('wall') * 30, arrow: arrowPow(), traps: (S.traps || 0) * D.TRAP.pow, reinf: reinf() }; }
  const defPower = () => sumVals(defParts());
  function trapInfo(n) { const cost = {}; for (const [r, v] of Object.entries(D.TRAP.cost)) cost[r] = v * n; const room = trapCap() - (S.traps || 0);
    return { cap: trapCap(), have: S.traps || 0, room, cost, ok: n > 0 && n <= room && can(cost) }; }
  function trapBuy(n) { n = Math.floor(n); const i = trapInfo(n); if (!i.ok) return false; pay(i.cost); S.traps = (S.traps || 0) + n; return true; }
  function garrisonSet(key, n) { const G = S.garrison || (S.garrison = {}); n = Math.floor(n); if (!n) return false;
    if (n > 0) { n = Math.min(n, S.army[key] || 0, garCap() - garN()); if (n < 1) return false; S.army[key] -= n; if (S.army[key] <= 0) delete S.army[key]; G[key] = (G[key] || 0) + n; return true; }
    n = Math.min(-n, G[key] || 0); if (n < 1) return false; G[key] -= n; if (G[key] <= 0) delete G[key]; S.army[key] = (S.army[key] || 0) + n; return true; }
  function watchInfo() { const wl = Math.min(5, lvOf('watch')); if (wl < 1) return { lv: 0 };
    const rp = D.raidPower(castleLv()), def = defPower(), shielded = S.clock < S.shieldUntil || castleLv() < D.SHIELD_UNTIL_CASTLE, inf = { lv: wl, shielded, tiers: D.WATCH_TIERS.map((t, i) => ({ n: t[1], on: wl >= i + 1, at: i + 1 })) };
    if (wl >= 1) inf.inMs = Math.max(0, Math.max(S.nextRaid, S.shieldUntil) - S.clock);
    if (wl >= 2) inf.power = rp;
    if (wl >= 3) { inf.def = def; inf.verdict = def >= rp * 1.5 ? 'hold' : def >= rp ? 'strain' : 'loss'; }
    if (wl >= 5) inf.comp = { inf: .5, cav: .3, arc: .2 };                      // التشكيل الثابت في النسخة الحالية (مؤقت)
    return inf; }
  /* ---------- السفينة ---------- */
  function shipInfo() { const sl = lvOf('ship'), d = dayIdx(), sh = S.ship || (S.ship = { day: -1, used: 0 }); if (sh.day !== d) { sh.day = d; sh.used = 0; }
    const cap = D.SHIP.cap * sl, prices = {}; for (const r of Object.keys(D.SHIP.base)) prices[r] = D.shipPrice(r, d);
    return { lv: sl, cap, used: sh.used, left: Math.max(0, cap - sh.used), prices }; }
  function shipTrade(res, mode, n) { const i = shipInfo(); n = Math.floor(n); if (i.lv < 1 || !i.prices[res] || n < 1 || n > i.left) return 0;
    if (mode === 'sell') { if (S.res[res] < n) return 0; const g = Math.floor(n * i.prices[res] * (1 + techB('gold'))); if (g < 1) return 0; S.res[res] -= n; S.res.gold += g; S.ship.used += n; return g; }
    const gc = Math.ceil(n * i.prices[res] * D.SHIP.buy); if (S.res.gold < gc) return 0; S.res.gold -= gc; S.res[res] += n; S.ship.used += n; return gc; }

  /* ---------- الغارات (قرار 14) ---------- */
  function raidCheck() {
    if (castleLv() < D.SHIELD_UNTIL_CASTLE || S.clock < S.nextRaid || S.clock < S.shieldUntil) return;
    S.warned = false;
    const [a, b] = D.RAID_EVERY; S.nextRaid = S.clock + a + (b - a) * ((S.clock / 977) % 1);   // موعد التالية (حتمي)
    const rp = D.raidPower(castleLv()), traps = S.traps || 0, def = defPower();
    const frac = clamp(1 - def / rp, .2, 1), prot = protectShare(), lost = {};
    let rep;
    if (def >= rp * 1.5) rep = { held: true, rp, def, lost };
    else { for (const r of D.RES) { if (castleLv() < D.RES_UNLOCK[r]) continue; const un = S.res[r] * (1 - prot), l = Math.floor(un * D.RAID_FRAC * frac); if (l > 0) { S.res[r] -= l; lost[r] = l; } }
      S.shieldUntil = S.clock + D.RAID_SHIELD; rep = { held: false, rp, def, lost, prot }; S.stats.raids++; }
    rep.traps = traps; S.traps = 0;                                          // الفخاخ تُستهلك في الغارة
    S.log.unshift({ t: S.clock, kind: 'raid', held: rep.held }); S.log.length = Math.min(S.log.length, 30);
    emit('raid', rep);
  }

  /* ---------- التقدّم في الزمن ---------- */
  function step(dt) {
    S.clock += dt; const h = dt / 3600e3;
    for (const p of D.PLOTS) { const b = S.b[p.id]; if (!b) continue; const o = outOf(p.id); if (o > 0) { b.store = Math.min(capOf(p.id), b.store + o * h); const o2 = out2Of(p.id); if (o2 > 0) b.store2 = Math.min(cap2Of(p.id), (b.store2 || 0) + o2 * h); } }
    const up = upkeepPerHour() * h; S.res.food -= up; S.starving = false; if (S.res.food < 0) { S.res.food = 0; S.starving = up > 0; }
    for (const p of D.PLOTS) { const b = S.b[p.id]; if (b && b.up && S.clock >= b.up.end) finishBuild(p.id); }
    for (const bt of Object.keys(S.train)) { const t = S.train[bt]; if (S.clock >= t.end) { S.army[t.key] = (S.army[t.key] || 0) + t.n;
      S.stats.trained += t.n; evPts('train', Math.max(1, Math.floor(t.n / 10)) * D.EV_PTS.trainPer10); evScore('train', t.n * D.EVP.train); vipProg('train', t.n); evScore(D.parse(t.key).u, t.n * D.EVP.cls); delete S.train[bt]; emit('trained', t); } }
    if (S.tech.cur && S.clock >= S.tech.cur.end) techFinish();
    if (S.heal && S.clock >= S.heal.end) { for (const [k, v] of Object.entries(S.heal.items)) S.army[k] = (S.army[k] || 0) + v; emit('healed', S.heal); S.heal = null; }
    for (const m of [...S.marches]) { if (m.state === 'out' && S.clock >= m.arrive) resolveArrival(m); if (m.state === 'back' && S.clock >= m.back) resolveReturn(m); }
    evSync(); alSync();
    if (S.camp.day !== dayIdx()) { S.camp.day = dayIdx(); S.camp.left = D.CAMP_ATTEMPTS; S.camp.cleft = D.CITY_ATTEMPTS; }
    if (S.heroes.draw.day !== dayIdx()) { S.heroes.draw.day = dayIdx(); S.heroes.draw.left = D.DRAWS_PER_DAY; }
    raidCheck(); heroUnlocks();
    while (S.obj < D.OBJ.length && D.OBJ[S.obj].ok(api)) { give(D.OBJ[S.obj].rw); emit('obj', S.obj); S.obj++; if (S.obj === D.OBJ.length) addDinar(D.DINAR_FREE.objectives); }
  }
  function nextEventDelta() { let m = 1e12; const at = t => { if (t > S.clock) m = Math.min(m, t - S.clock); };
    for (const p of D.PLOTS) { const b = S.b[p.id]; if (b && b.up) at(b.up.end); }
    for (const t of Object.values(S.train)) at(t.end); if (S.heal) at(S.heal.end); if (S.tech.cur) at(S.tech.cur.end);
    for (const x of S.marches) at(x.state === 'out' ? x.arrive : x.back); at(S.nextRaid); at((dayIdx() + 1) * D.DAY_MS); return m; }
  function advance(ms) { while (ms > 0.5) { const cap = ms > 3600e3 ? 600e3 : 60e3, d = Math.min(ms, nextEventDelta() + 1, cap); step(d); ms -= d; } }

  /* ---------- الحفظ ---------- */
  let frozen = false;
  /* استبدال الحفظ (من السحابة): نوقف الحفظ حتى لا تكتب اللعبة الجارية فوقه قبل إعادة التحميل */
  function replaceSave(raw) { frozen = true; localStorage.setItem(KEY, raw); }
  function save() { if (frozen) return; try { S.saved = Date.now(); localStorage.setItem(KEY, JSON.stringify({ S, speed })); } catch (e) { } }
  function init(opt = {}) {
    speed = opt.speed || 1; let loaded = false;
    try { if (!opt.fresh) { const raw = localStorage.getItem(KEY); if (raw) { S = JSON.parse(raw).S; loaded = true; } } } catch (e) { }
    if (!S) S = fresh(); if (!S.heroes) S.heroes = { own: {}, squad: [] }; if (!S.heroes.draw) S.heroes.draw = { left: D.DRAWS_PER_DAY, day: dayIdx(), pity: 0, n: 0 }; if (!S.tech) S.tech = { lv: {}, cur: null }; if (S.al === undefined) S.al = null; if (S.dinar === undefined) { S.dinar = D.DINAR_START; S.cos = { own: {}, eq: {} }; } if (!S.ev) S.ev = { week: -1, pts: 0, got: 0, siege: null, sleft: D.SIEGE_ATTEMPTS, sday: -1 }; if (!S.camp.cc) { S.camp.cc = {}; S.camp.cleft = D.CITY_ATTEMPTS; }
    migrate();
    let away = 0;
    if (loaded) { away = Math.min(14 * 86400e3, (Date.now() - S.saved) * speed); advance(away); }
    heroUnlocks(); if (loaded && S.cos.own.steward) collectAll();
    return { loaded, away };
  }
  function migrate() {
    if (!S.vip) S.vip = { pts: 0, day: -1, prog: {}, done: {}, box: -1 };
    if (!S.hgear) S.hgear = { inv: {}, on: {} };
    { const g = S.hgear;                                                  // خانة الجواد صارت حذاء: القطع تنتقل كما هي
      for (const k of Object.keys(g.inv)) if (k.startsWith('horse:')) { const to = 'boots:' + k.slice(6); g.inv[to] = (g.inv[to] || 0) + g.inv[k]; delete g.inv[k]; }
      for (const o of Object.values(g.on)) if (o.horse) { o.boots = Math.max(o.boots || 0, o.horse); delete o.horse; } }
    if (!S.evt) S.evt = { day: -1, pts: 0, got: 0, capRound: null, wk: 0, last: null }; if (!S.mk) S.mk = { day: -1, taken: [] };
    if (!S.prince) S.prince = { xp: 0, steel: 0, shards: 0, boxes: 0, gear: {}, eq: {}, wins: 0 };
    if (S.v < 2) { const nb = {}; for (const [id, b] of Object.entries(S.b)) { if (/^(houses|mint)/.test(id)) continue; nb[id === 'hospital' ? 'hospital1' : id] = b; } S.b = nb; S.v = 2; }
    if (S.res.iron === undefined) S.res.iron = 0; if (S.traps === undefined) S.traps = 0; if (!S.garrison) S.garrison = {}; if (!S.ship) S.ship = { day: -1, used: 0 };
    for (const id of Object.keys(S.b)) if (!D.PLOT[id]) delete S.b[id];
    S.heroes.squad = S.heroes.squad.filter(id => D.HEROES.some(h => h.id === id));   // أبطال خارج قائمة الإطلاق يبقون بياناتٍ فقط
  }
  function reset() { S = fresh(); heroUnlocks(); save(); }

  const api = { init, on, save, replaceSave, reset, advance, tick: dt => advance(dt * speed), get S() { return S; },
    lvOf, castleLv, plotLv: lvlOfPlot, outOf, capOf, rates, upkeepPerHour, popCap, popNow, hospCap, protectShare, armyPower, builders, busyBuilds,
    can, buildInfo, startBuild, finishFree, freeFinishInfo, collect, collectAll, trainInfo, train, healInfo, heal, convert,
    heroInfo, drawInfo, draw, heroUp, squadToggle, heroBonus, heroCapOf, freeSquad, slots, hallLv, heroUnlocks, addMedals,
    techInfo, techStart, techLv, techB, acadLv, capNow,
    vipInfo, vipProg, vipCheckin, vipBoxOpen, vipLv, hgCraft, hgEquip, hgMerge, hgPoints, hgColour, hgMult, hgAdd, HG, evInfo, evScore, evRank, evCur, grantGear, marketOffers, marketAccept, princeLv, gearB, gearInfo, gearUp, gearCap, equip, openBox, addXp, slotOpen, gearKey, trapInfo, trapBuy, garrisonSet, garCap, garN, trapCap, defParts, defPower, watchInfo, shipInfo, shipTrade, tentSpeed, out2Of, sumLv, simulate, campInfo, cityInfo, cityBonus, cityForecast, evInfo, evPts, alJoin, alCreate, alLeave, alHelp, alInfo, shopBuy, shopEquip, shopPrice, shopDay, eqItem, addDinar, marchCheck, march, marchSecs, troopsAll, setSpeed: v => speed = v, get speed() { return speed; } };
  return api;
})();
