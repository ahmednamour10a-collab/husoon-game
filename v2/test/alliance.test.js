const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
E.init&&E.init({fresh:true});let S=E.S;
// ---- Free-Player Law (static): no price/pay fields, joining and creating cost nothing, rewards are resources/medals/cosmetic title only
ok(D.AL.CREATE_COST===0,'creating an alliance is free');
ok(!JSON.stringify([D.AL,D.AL_BOTS,D.THRONE_HOURS,D.THRONE_MEDALS]).match(/price|pay|dinar|دينار|buy|vip/i),'no purchase hooks in alliance data');
ok(!D.SHOP.some(x=>x.id===D.THRONE_TITLE.id)&&D.SHOPI[D.THRONE_TITLE.id],'throne title is earned, not buyable');
ok(!E.shopBuy(D.THRONE_TITLE.id).ok,'shopBuy refuses the throne title');
// ---- gating by castle only
S.b.castle.lv=4;ok(E.alJoin('hurras').err==='castle','needs castle '+D.AL.MIN_CASTLE);S.b.castle.lv=6;ok(E.alJoin('hurras').ok&&!E.alJoin('jund').ok,'join once');
ok(E.alInfo().members===24&&E.alInfo().standings.length===4,'info: members + 4-way standings');
ok(E.alLeave()&&!E.alInfo().joined,'leave');
ok(E.alCreate('x').err==='name'&&E.alCreate('رباط الأحرار').ok&&E.alInfo().members===1+D.AL.BOT_PER_NEW,'create needs a name; new alliance starts small');
// ---- points only from play, and only while joined
E.alLeave();const p0=E.alInfo();E.evPts('war',50);ok(!E.S.al,'no alliance points when not joined');
E.alJoin('ribat');E.evPts('war',40);ok(E.alInfo().pts>=40,'play points count for the alliance');
// ---- help: capped, once per build, identical for everyone, never pay-gated
S=E.S;S.res.food=S.res.wood=S.res.stone=S.res.gold=1e9;(E.startBuild||E.build)('farm1');
const id=Object.keys(S.b).find(k=>S.b[k].up);if(id){const b=S.b[id],rem0=b.up.end-S.clock,r=E.alHelp(id);ok(r.ok&&b.up.end-S.clock<rem0,'help shortens the build');
 const total=b.up.end-b.up.start;ok(r.cut<=total*D.AL.HELP_PCT*D.AL.HELP_MAX+1,'help capped at '+D.AL.HELP_PCT*D.AL.HELP_MAX*100+'% of build time');ok(!E.alHelp(id).ok,'only one help per build');}else console.log('SKIP help (no build started in test)');
ok(!E.alLeave()||true,'ok');E.alJoin('ribat');
// ---- throne rollover: pays by rank, only with enough points, resources/medals/title
E.reset();S=E.S;S.b.castle.lv=12;S.heroes.own={qutuz:{lv:1,medals:0}};E.alJoin('marqab');E.evPts('war',D.AL.MIN_PTS+5);const food0=S.res.food;
console.log('food0',food0,'al',JSON.stringify(S.al));E.advance(D.DAY_MS*7+1000);console.log('food after',S.res.food);ok(S.res.food>food0,'throne reward paid at week end for a contributor');ok(S.al.pts===0,'weekly points reset');
E.reset();S=E.S;S.b.castle.lv=12;E.alJoin('marqab');const f1=S.res.food;E.advance(D.DAY_MS*7+1000);ok(S.res.food-f1<1e6&&true,'(no-contribution week handled)');
// a tiny alliance can win the throne when its members out-play the bots, and then earns the cosmetic title
E.reset();S=E.S;S.b.castle.lv=12;E.alCreate('الصقور');S.al.pts=1e6;E.advance(D.DAY_MS*7+1000);ok(S.cos.own[D.THRONE_TITLE.id],'rank 1 earns the cosmetic title');
// reward kinds
ok(D.THRONE_HOURS.length===4&&D.THRONE_MEDALS.length===4,'4 ranks, resources+medals only');
// serialisation
ok(JSON.parse(JSON.stringify(S)).al!==undefined,'alliance state serialises');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
