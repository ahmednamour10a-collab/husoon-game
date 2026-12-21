const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
E.init&&E.reset();let S=E.S;
// 1. one event per day, eight in a cycle of eight days
const ids=[];for(let k=0;k<8;k++){ids.push(E.evCur().id);E.advance(D.DAY_MS);}ok(new Set(ids).size===8&&ids[0]==='build'&&ids[1]==='research','eight different events, one per day');
ok(E.evInfo().idx===0&&E.evInfo().cap===60000&&D.EVT_TIERS.join()==='0.05,0.1,0.25,0.4,1','cap 60,000 and ladder 5/10/25/40/100');
// 2. only the matching category scores
E.reset();S=E.S;S.b.castle.lv=12;S.heroes.own={qutuz:{lv:1,medals:0}};E.advance(1);
E.evScore('train',1000);ok(S.evt.pts===0,'wrong category scores nothing');E.evScore('build',2999);ok(S.evt.pts===2999&&S.evt.got===0,'just under 5%');
const before={...S.res};E.evScore('build',1);ok(S.evt.got===1&&S.res.food>before.food,'5% tier pays resources');
const p=S.prince;E.evScore('build',3000);ok(S.evt.got===2&&p.steel===30,'10% tier pays steel');
E.evScore('build',9000);ok(S.evt.got===3&&p.steel===110&&p.shards===5,'25% tier pays steel and shards');
E.evScore('build',9000);ok(S.evt.got===4&&p.steel===260&&p.shards===20,'40% tier');
ok(Object.keys(p.gear).length===0,'no box before the cap');
E.evScore('build',1e6);ok(S.evt.got===5&&S.evt.pts===60000,'100% tier reached, points stop at the cap');
const boxPiece=Object.keys(p.gear);ok(boxPiece.length===1&&boxPiece[0].endsWith(':build')&&p.gear[boxPiece[0]].lv===D.EVT_BOX_LV,'building event gives a building box (gear of type build, level '+D.EVT_BOX_LV+')');
const g=S.evt.got;E.evScore('build',1e6);ok(S.evt.got===g&&S.evt.pts===60000,'no double payment');
// 3. research event: fire challenge gives hero medals and a research box
E.advance(D.DAY_MS);ok(E.evCur().id==='research'&&S.evt.pts===0,'next day: the fire challenge, points reset');
S.heroes.own.qutuz.medals=0;E.evScore('research',D.EVT_TIERS[1]*60000);ok(S.heroes.own.qutuz.medals===D.EVT_RW[1].medals*Math.ceil(12/6),'fire challenge pays hero medals');
E.evScore('research',1e6);ok(Object.keys(p.gear).some(k=>k.endsWith(':research')),'research box');
// 4. every event has its own box type
ok(D.EVT.every(x=>D.GEAR_TYPES[x.box])&&new Set(D.EVT.map(x=>x.box)).size===8,'eight boxes, all different types');
// 5. real actions score: training of a class counts in its own day only
E.reset();S=E.S;S.nextRaid=1e18;S.b.castle.lv=8;S.b.barracks={lv:3,store:0,up:null};S.b.stable={lv:3,store:0,up:null};S.res={food:1e8,wood:1e8,stone:1e8,iron:1e8,gold:1e8};E.advance(D.DAY_MS*4);ok(E.evCur().id==='cav','day 5 is cavalry');
const q0=S.evt.pts;E.train('cav',1,10);E.advance(36e5);ok(S.evt.pts-q0===10*D.EVP.cls,'cavalry training scores x'+D.EVP.cls+' on cavalry day');
// 6. ranking: simulated rivals, gated by the cap
S.evt.pts=1000;const r1=E.evRank();ok(r1>1,'below the cap you rank among rivals ('+r1+')');S.evt.pts=0;S.evt.capRound=null;
E.evScore('cav',1e6);const rk=E.evRank();ok(S.evt.pts===60000&&rk>=1&&rk<=21,'at the cap: rank '+rk);
const g0=S.prince.steel;E.advance(D.DAY_MS);ok(S.evt.last&&S.evt.last.rank===rk&&S.evt.last.rw&&S.prince.steel>g0-1,'ranking reward settled at day end');
E.evScore('arc',1);S.evt.pts=500;const s1=S.prince.steel,sh1=S.prince.shards;E.advance(D.DAY_MS);ok(S.evt.last.rank===null&&S.prince.steel===s1&&S.prince.shards===sh1,'no ranking reward without the cap');
// 7. market with simulated merchants
S.b.market={lv:2,store:0,up:null};S.b.castle.lv=8;const of=E.marketOffers();ok(of.length===D.MARKET_OFFERS&&of.every(o=>o.give!==o.want&&o.gAmt>0&&o.wAmt>0),'market shows simulated offers');
const f0=of[0];S.res[f0.want]=f0.wAmt+5;const gv=S.res[f0.give];ok(E.marketAccept(0)&&S.res[f0.give]===gv+f0.gAmt&&!E.marketAccept(0),'accept an offer once');
// 8. Free-player law: nothing for sale
ok(!JSON.stringify([D.EVT,D.EVT_RW,D.EVP]).match(/price|pay|dinar|دينار|buy/),'no purchase hooks in event data');
// 6. siege event: active on days 0-2 of every 3rd week, scaled to the player's castle
E.reset();const S2=E.S;S2.nextRaid=1e18;E.advance(D.DAY_MS*14);ok(E.evInfo().week===2&&E.evInfo().siege,'week 2 has the siege event');
const sc=E.evInfo().siege.city;ok(sc.ev&&sc.tg>D.SIEGE_BASE,'event city flagged');
S2.b.castle.lv=14;S2.b.campaign={lv:1,store:0,up:null};S2.army={inf3:90,arc3:60,cav3:50};S2.res.food=S2.res.wood=1e9;
const lvBefore=sc.lv;const mc=E.marchCheck(S2.army,sc.tg,[]);ok(mc.ok||mc.err==='cap'||mc.err==='lack','siege march check '+(mc.err||'ok'));
// attempts are separate from camps and cities
const campLeft=S2.camp.left,cityLeft=S2.camp.cleft;const r=E.march({inf3:60,arc3:40,cav3:30},sc.tg,[]);ok(r.ok,'siege march '+r.err);ok(S2.ev.sleft===D.SIEGE_ATTEMPTS-1&&S2.camp.left===campLeft&&S2.camp.cleft===cityLeft,'siege uses its own attempts');
E.advance(D.DAY_MS*2);ok(S2.marches.length===0,'march resolved after event days');
// 7. event ends after 3 days
E.advance(D.DAY_MS*3);ok(!E.evInfo().siege,'siege event closed after day 3');
// save round trip
const js=JSON.stringify(S2);ok(JSON.parse(js).ev.week===S2.ev.week&&JSON.parse(js).evt,'event state serialises');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
