const {E,D}=require('./load.js');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const cnt={};D.PLOTS.forEach(p=>cnt[p.type]=(cnt[p.type]||0)+1);
ok(D.PLOTS.length===52,'52 lots ('+D.PLOTS.length+')');ok(Object.keys(D.B).length===22,'22 building types');
ok(['farm','lumber','quarry','tent','hospital'].every(t=>cnt[t]===6)&&cnt.arrow===6,'six lots of each repeated type');
ok(new Set(D.PLOTS.map(p=>p.id)).size===52,'unique plot ids');
ok(Object.keys(D.B).every(t=>cnt[t]>=1),'every type has a lot');
ok(D.PLOTS.filter(p=>['arrow','wall','gate','watch'].includes(p.type)).length===9,'9 lots on the wall');
let bad=[];for(let to=2;to<=30;to++){const n=D.NEED[to];if(D.unlockOf(n)>to-1)bad.push(to+':'+n)}ok(!bad.length,'every castle requirement is unlocked in time '+bad);
ok(D.RES.includes('iron')&&D.cost('gate',3).wood>0&&!D.cost('gate',3).iron&&D.cost('gate',6).iron>0,'iron costs paid in wood before castle 4');
E.bare=true;E.init({fresh:true});let S=E.S;S.nextRaid=1e18;
ok(!E.marchCheck({inf1:1},1).ok&&E.marchCheck({inf1:1},1).err==='nocamp','march needs the campaign hall');
S.b.castle.lv=6;ok(E.alJoin('hurras').err==='nobuild','alliance needs the alliance centre');
S.res={food:1e7,wood:1e7,stone:1e7,iron:1e7,gold:1e7};
// quarry: stone + iron
S.b.castle.lv=8;S.b.quarry1={lv:3,store:0,up:null};E.advance(3600e3);ok(S.b.quarry1.store>0&&S.b.quarry1.store2>0&&E.rates().iron>0,'quarry makes stone and iron');
const i0=S.res.iron;E.collect('quarry1');ok(S.res.iron>i0,'collect pays iron');
// tents
const b0=E.trainInfo('inf',1);S.b.barracks={lv:2,store:0,up:null};const m0=E.trainInfo('inf',1).max;S.b.tent1={lv:4,store:0,up:null};ok(E.trainInfo('inf',1).max===m0+8&&E.tentSpeed()>0,'tents widen batch (+8) and speed');
// popcap
ok(E.popCap()===D.popCap(8,2),'pop cap from castle + military buildings');
// traps / arrows / gate
S.b.wall.lv=4;ok(E.trapInfo(21).ok===false&&E.trapInfo(20).ok&&E.trapBuy(20)&&S.traps===20,'trap cap = 5 x wall level');
const d0=E.defPower();S.b.arrow1={lv:3,store:0,up:null};ok(E.defPower()-d0===3*D.ARROW_POW,'arrow tower adds permanent power');
S.b.gate={lv:2,store:0,up:null};S.army={inf1:300};ok(E.garrisonSet('inf1',500)&&E.garN()===100&&S.army.inf1===200,'garrison capped by gate level');
const d1=E.defPower();ok(E.garrisonSet('inf1',-40)&&E.garN()===60&&E.defPower()<d1,'garrison can be recalled');
ok(E.defParts().reinf===0,'no reinforcement slot without alliance');
S.al={name:'x',bot:'hurras',pts:0,week:0};ok(E.defParts().reinf===D.GATE.reinfPer*8*D.reinfSlots(2),'alliance adds reinforcement power');S.al=null;
S.castle=0;S.b.castle.lv=8;S.shieldUntil=0;S.nextRaid=0;E.advance(1000);ok(S.traps===0,'traps consumed by a raid');
// watchtower
ok(E.watchInfo().lv===0,'no watch info without tower');S.b.watch={lv:5,store:0,up:null};ok(E.watchInfo().comp&&E.watchInfo().power>0,'watch level 5 shows composition');
// ship
S.b.ship={lv:2,store:0,up:null};const sh=E.shipInfo();ok(sh.cap===2*D.SHIP.cap&&sh.prices.iron>0,'ship daily cap by level');
const g0=S.res.gold,gg=E.shipTrade('wood','sell',1000);ok(gg>0&&S.res.gold===g0+gg,'ship sells for gold');
ok(E.shipTrade('wood','sell',2*D.SHIP.cap)===0&&E.shipInfo().left===2*D.SHIP.cap-1000,'ship daily cap enforced');
E.advance(D.DAY_MS);ok(E.shipInfo().left===2*D.SHIP.cap,'ship cap resets next day');
// migration of an old save
const old=JSON.parse(JSON.stringify(S));old.v=1;old.b={castle:{lv:3,store:0,up:null},wall:{lv:2,store:0,up:null},houses1:{lv:2,store:0,up:null},mint1:{lv:1,store:0,up:null},hospital:{lv:2,store:0,up:null},farm1:{lv:4,store:0,up:null}};delete old.res.iron;delete old.traps;
localStorage.setItem('husoon_v2_save',JSON.stringify({S:old,speed:1}));E.init({});S=E.S;
ok(S.v===2&&S.b.hospital1.lv===2&&!S.b.houses1&&!S.b.mint1&&S.b.farm1.lv===4&&S.res.iron===0,'old save migrated');
console.log(fails?'FAILURES: '+fails:'ALL PASS');process.exit(fails?1:0);
