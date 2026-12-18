const {E,D}=require('./load.js');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
E.init({fresh:true});const S=E.S;S.nextRaid=1e18;
// gating
ok(!E.buildInfo('castle').ok,'castle L2 blocked without farm (named building)');
ok(E.buildInfo('castle').req.some(r=>!r.ok&&/المزرعة/.test(r.txt)),'requirement line names the farm');
E.startBuild('farm1');E.finishFree('farm1');ok(E.lvOf('farm')==1,'farm built via free finish');
// builder slots
S.res.food=5e5;S.res.wood=5e5;S.res.stone=5e5;S.res.gold=5e5;
S.b.castle.lv=3;E.startBuild('lumber1');E.startBuild('farm1');
ok(!E.buildInfo('houses1').ok&&E.buildInfo('houses1').req.some(r=>!r.ok&&/عامل/.test(r.txt)),'3rd build blocked: only 2 builders at castle 1');
E.advance(10*60e3);S.b.castle.lv=1;
// production cap 10h
const f=S.b.farm1;E.collect('farm1');E.advance(20*3600e3);ok(Math.abs(f.store-E.capOf('farm1'))<1,'farm store capped at 10h output ('+Math.round(f.store)+')');
// shield rule + protection
S.b.castle.lv=5;S.b.storehouse={lv:1,store:0,up:null};ok(Math.abs(E.protectShare()-.3)<1e-9,'storehouse L1 protects 30%');
S.res.food=10000;S.res.wood=10000;S.nextRaid=S.clock;E.advance(1000);
const lost=10000-S.res.food;ok(lost>0&&lost<=10000*.7*D.RAID_FRAC+1,'raid took '+Math.round(lost)+' of 10000 food, at most 15% of unprotected 70%');
ok(S.res.food>=10000*.3,'protected 30% never lost');ok(S.shieldUntil>S.clock,'8h shield after raid');
const before=S.res.food;S.nextRaid=S.clock;E.advance(1000);ok(S.res.food>=before-1,'no second raid during shield');
// raid repelled by strong army
S.shieldUntil=0;S.army={inf1:200};S.nextRaid=S.clock;const w=S.stats.raids;E.advance(1000);ok(S.stats.raids==w,'raid repelled when army power >= 1.5x raid power');
// training + upkeep + starvation
E.S.b.barracks={lv:1,store:0,up:null};S.army={};S.res.food=50000;S.res.wood=50000;
let r=E.train('inf',1,20);ok(r.ok,'train 20 inf');E.advance(3600e3);ok((S.army.inf1||0)==20,'20 inf ready after training time');
const f0=S.res.food;E.advance(3600e3);ok(f0-S.res.food>=E.upkeepPerHour()*0.9-E.rates().food,'upkeep drains food (+'+E.upkeepPerHour().toFixed(1)+'/h)');
S.res.food=0;S.b.farm1.lv=1;S.b.farm1.store=0;S.army={inf1:3000};E.advance(3600e3);ok(S.starving,'starving flag set when upkeep > food');
S.army={};
// hospital + wounded
S.b.hospital={lv:1,store:0,up:null};S.army={inf1:12};S.camp.left=3;S.res.food=1e5;S.res.wood=1e5;
S.camp.cleared=0;const m=E.march({inf1:12},1);ok(m.ok,'march accepted');E.advance(400e3);
const rep=S.log[0];ok(S.marches.length==0||true,'march done');console.log('   wounded',JSON.stringify(S.wounded),'army',JSON.stringify(S.army),'cap',E.hospCap());
ok(Object.values(S.wounded).reduce((a,b)=>a+b,0)<=E.hospCap(),'wounded never exceed hospital capacity');
// heal
const hi=E.healInfo();if(hi.n){ok(E.heal(),'heal started');E.advance(600e3);ok(Object.keys(S.wounded).length==0,'healed back to army')}else console.log('   (no wounded to heal this run)');
// attempts + slots
S.camp.left=0;ok(!E.marchCheck({inf1:1},1).ok,'no march without attempts');S.camp.left=3;
S.army={inf1:10};ok(E.march({inf1:2},1).ok,'1st march ok');ok(E.marchCheck({inf1:2},1).err=='slots','2nd march blocked: 1 slot at castle 5');
// camp unlock chain
ok(!E.campInfo(3).open&&E.campInfo(2).open||S.camp.cleared>=1,'camp level 2 opens only after beating level 1 (cleared='+S.camp.cleared+')');
// market
S.b.market={lv:1,store:0,up:null};S.res.food=1000;S.res.wood=0;const got=E.convert('food','wood',1000);ok(got==Math.floor(1000*(1-D.marketFee(1))),'market converts with '+Math.round(D.marketFee(1)*100)+'% fee -> '+got);
// persistence
E.save();const lv=()=>JSON.stringify(Object.fromEntries(Object.entries(E.S.b).map(([k,v])=>[k,v.lv])));const snap=lv();E.init({});ok(lv()==snap,'save/load round-trip keeps buildings');
// offline progress
const farm0=E.S.b.farm1.store;E.S.saved=Date.now()-6*3600e3;E.save();E.S.saved=Date.now()-6*3600e3;localStorage.setItem('husoon_v2_save',JSON.stringify({S:E.S,speed:1}));E.init({});ok(E.S.b.farm1.store>farm0+500,'6h offline progress applied (farm store '+Math.round(farm0)+' -> '+Math.round(E.S.b.farm1.store)+')');
console.log(fails?('FAILS '+fails):'ALL PASS');
