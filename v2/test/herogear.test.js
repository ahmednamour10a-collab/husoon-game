const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
E.init({fresh:true});let S=E.S;S.nextRaid=1e18;S.b.castle.lv=12;S.heroes.own={qutuz:{lv:3,medals:0}};
ok(D.HG.kinds.length===4&&D.HG.mult.join()==='1,1.25,1.5,1.8,2.2','four pieces, five load multipliers');
ok(D.hgColour(0)===0&&D.hgColour(3)===0&&D.hgColour(4)===1&&D.hgColour(8)===2&&D.hgColour(12)===3&&D.hgColour(16)===4&&D.hgColour(20)===4,'colour from points, 20 points max');
const base=E.heroInfo('qutuz').capBonus;ok(E.hgEquip('qutuz','sword',1)===false,'cannot equip a piece you do not own');
E.hgAdd('sword',1);ok(E.hgEquip('qutuz','sword',1)&&E.hgPoints('qutuz')===1&&!E.HG().inv['sword:1'],'equip moves piece off the inventory');
E.hgAdd('sword',1);ok(!E.hgEquip('qutuz','sword',1),'no equip of equal or lower tier');
for(const k of ['shield','helm','boots'])for(let i=0;i<3;i++)E.hgAdd(k,1);
ok(E.hgMerge('shield',1)&&E.HG().inv['shield:2']===1&&!E.HG().inv['shield:1'],'3 pieces merge into 1 of the next tier');ok(!E.hgMerge('sword',1),'two pieces cannot merge');
E.hgAdd('helm',5);E.hgAdd('helm',5);E.hgAdd('helm',5);ok(!E.hgMerge('helm',5),'tier 5 is the top');
const g=E.HG();g.on.qutuz={sword:5,shield:5,helm:5,boots:5};ok(E.hgPoints('qutuz')===20&&E.hgMult('qutuz')===2.2&&E.heroInfo('qutuz').capBonus===Math.round(D.heroCap(3)*2.2)&&E.heroInfo('qutuz').capBonus>base,'full set: gold colour, load x2.2');
ok(E.heroCapOf(['qutuz'])===E.heroInfo('qutuz').capBonus,'march capacity uses the multiplier');
E.hgEquip('qutuz','sword',5);E.hgAdd('sword',4);E.HG().on.qutuz.sword=3;ok(E.hgEquip('qutuz','sword',4)&&E.HG().inv['sword:3']===1,'replaced piece returns to inventory');
// drops
E.reset();S=E.S;S.nextRaid=1e18;const inv0=Object.keys(E.HG().inv).length;S.prince.wins=2;const L=E.hg||0;
ok(D.HG.shardsFor(1)===2&&D.HG.shardsFor(9)===4&&D.HG.shardsFor(20)===7&&D.HG.shardsFor(30)===11&&D.HG.shardsFor(40)===16,'shards by camp level');
S.b.campaign={lv:1,store:0,up:null};S.army={inf1:60};S.res.food=1e8;E.march({inf1:60},1,[]);E.advance(36e5*3);ok(Object.keys(E.HG().inv).length===0&&E.HG().shards===2,'a camp win gives shards, never a full piece');
ok(!E.hgCraft('sword'),'not enough shards to craft');E.HG().shards=30;ok(E.hgCraft('sword')&&E.HG().inv['sword:1']===1&&E.HG().shards===0,'30 shards craft a tier-1 piece');
// event heroes box
S.heroes.own={qutuz:{lv:1,medals:0}};while(E.evCur().id!=='heroes')E.advance(D.DAY_MS);E.evScore('heroes',1e6);const n=Object.values(E.HG().inv).reduce((a,b)=>a+b,0);ok(n===1&&E.HG().shards===D.HG.eventShards,'heroes event gives hero shards, no whole pieces');
// watchtower tiers
E.reset();S=E.S;S.nextRaid=1e18;S.b.castle.lv=12;S.shieldUntil=0;ok(E.watchInfo().lv===0,'no tower, no info');
const t=l=>{S.b.watch={lv:l,store:0,up:null};return E.watchInfo()};
ok(t(1).inMs!==undefined&&t(1).power===undefined,'level 1: timer only');ok(t(2).power>0&&t(2).verdict===undefined,'level 2: power');ok(['hold','strain','loss'].includes(t(3).verdict),'level 3: verdict');
ok(t(4).comp===undefined&&t(4).tiers.filter(x=>x.on).length===4,'level 4: no composition yet');ok(t(5).comp&&t(5).tiers.every(x=>x.on),'level 5: composition');ok(t(9).lv===5&&t(9).tiers.length===5,'levels above 5 add nothing');
S.b.watch.lv=4;S.nextRaid=S.clock+10*60e3;S.shieldUntil=0;let warned=0;E.on&&0;const h=E.advance;S.warned=false;E.advance(1000);ok(S.warned===true,'warning fires 30 min before the raid');
// old saves: horse pieces become boots, nothing is lost
E.reset();E.S.hgear={inv:{'horse:2':2,'boots:2':1},on:{qutuz:{horse:4,sword:1}},shards:7};E.save();E.init({});
const m=E.HG();ok(m.inv['boots:2']===3&&!m.inv['horse:2']&&m.on.qutuz.boots===4&&!('horse' in m.on.qutuz)&&m.on.qutuz.sword===1&&m.shards===7,'horse pieces migrate to boots');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
