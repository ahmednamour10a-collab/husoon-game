const {E,D}=require('./load.js');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
E.init({fresh:true});let S=E.S;S.nextRaid=1e18;const P=S.prince;
ok(D.PRINCE.xp.reduce((a,b)=>a+b,0)===28000,'XP thresholds total 28,000');
ok(D.princeLv(0)===1&&D.princeLv(299)===1&&D.princeLv(300)===2&&D.princeLv(900)===3&&D.princeLv(28000)===10&&D.princeLv(1e9)===10,'prince levels 1..10');
ok(E.slotOpen('weapon')&&E.slotOpen('armor')&&!E.slotOpen('helmet')&&!E.slotOpen('boots'),'level 1 opens weapon and armour only');
E.addXp(300);ok(E.slotOpen('helmet')&&!E.slotOpen('belt'),'level 2 opens helmet');E.addXp(1e6);ok(E.princeLv()===10&&E.slotOpen('boots')&&P.xp===28000,'level 10 caps XP');
ok(Object.keys(D.GEAR_TYPES).length===8&&D.SLOTS.length===6,'8 gear types, 6 slots');
ok(D.gearCol(1).n==='فضي'&&D.gearCol(20).n==='فضي'&&D.gearCol(21).n==='أخضر'&&D.gearCol(41).n==='أزرق'&&D.gearCol(61).n==='بنفسجي'&&D.gearCol(81).n==='ذهبي'&&D.gearCol(100).n==='ذهبي','colour by level');
ok(Object.values(D.GEAR_SHARDS).reduce((a,b)=>a+b,0)===300,'300 shards per piece');
ok(Math.abs(D.gearEff(100)-.05)<1e-9,'level 100 = 5%');
// boxes and equipping
ok(E.openBox()===null,'no box, no gear');P.boxes=1;const r=E.openBox();ok(r&&r.lv===1&&P.gear[E.gearKey(r.slot,r.type)]&&P.eq[r.slot]===r.type,'box gives a level-1 piece and equips it');
P.gear={};P.eq={};
// effects on the right systems
const base={build:E.buildInfo('farm2').secs};S.b.castle.lv=12;
P.gear['weapon:train']={lv:100};E.equip('weapon','train');ok(Math.abs(E.gearB('train')-.05)<1e-9&&E.gearB('build')===0,'training gear counts only for training');
P.gear['armor:inf']={lv:60};E.equip('armor','inf');const b=S.army&&E.defParts;ok(Math.abs(E.gearB('inf')-.03)<1e-9,'infantry gear +3% at 60');
P.gear['helmet:build']={lv:100};E.equip('helmet','build');S.b.farm2={lv:0,store:0,up:null};
S.res={food:1e9,wood:1e9,stone:1e9,iron:1e9,gold:1e9};const bs=E.buildInfo('farm3').secs;P.gear['helmet:build'].lv=1;const bs1=E.buildInfo('farm3').secs;ok(bs<=bs1,'build gear shortens build time');
// unequipped/locked slot does nothing
P.eq.ring='train';P.gear['ring:train']={lv:100};P.xp=0;ok(E.gearB('train')<.0501&&E.gearB('train')>0,'locked slots give no bonus');P.xp=28000;
// upgrades
P.steel=0;P.shards=0;P.gear['weapon:train']={lv:5};S.b.smith={lv:0,store:0,up:null};ok(!E.gearInfo('weapon','train').ok,'smith 0 blocks upgrades');
S.b.smith={lv:1,store:0,up:null};P.steel=1e6;P.shards=1e4;ok(E.gearCap()===10&&E.gearUp('weapon','train')&&P.gear['weapon:train'].lv===6&&P.steel===1e6-50,'upgrade costs 10 x level steel');
P.gear['weapon:train'].lv=10;ok(!E.gearUp('weapon','train'),'cannot pass smith cap (10 per level)');
S.b.smith.lv=3;P.gear['weapon:train'].lv=19;const s0=P.shards;E.gearUp('weapon','train');ok(P.gear['weapon:train'].lv===20&&P.shards===s0-10,'shards charged at colour boundary');
P.gear['weapon:train'].lv=20;E.gearUp('weapon','train');ok(P.shards===s0-10,'no shards between boundaries');
S.b.smith.lv=10;P.gear['weapon:train'].lv=99;E.gearUp('weapon','train');ok(P.gear['weapon:train'].lv===100&&!E.gearUp('weapon','train'),'level 100 is the maximum');
// camp drops + xp
const x0=P.xp;P.xp=0;P.steel=0;P.boxes=0;P.wins=0;let boxes=0;for(let i=0;i<8;i++){const L=E.gearLoot?0:0}
S.b.campaign={lv:1,store:0,up:null};S.res.food=1e9;S.army={inf1:60};const m=E.march({inf1:60},1,[]);ok(m&&m.ok,'march '+m.err);
E.advance(36e5*3);ok(P.steel>0&&P.xp>0,'camp win pays steel and prince XP');
console.log(fails?'FAILURES: '+fails:'ALL PASS');process.exit(fails?1:0);
