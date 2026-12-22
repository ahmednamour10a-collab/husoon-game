const {E,D}=require('./load.js');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
E.init({fresh:true});const S=E.S;S.nextRaid=1e18;
ok(D.HEROES.length===10,'10 heroes in the launch roster');
ok(new Set(D.HEROES.map(h=>h.id)).size===10,'hero ids unique');
const banned=['حمزة','سالم','ليلى','طارق','عمرو بن العاص','خالد بن الوليد','أوسمة','وسام'];
ok(!D.HEROES.some(h=>banned.some(b=>(h.n+h.t+h.sk.n).includes(b))),'no removed names / forbidden words in hero data');
ok(D.HERO.alp&&D.HERO.mehmed&&D.HERO.jawhar,'older heroes stay in the data (D.HERO) but are not in the launch roster');ok(!D.HEROES.some(h=>D.HEROES_OLD.some(o=>o.id===h.id)),'launch roster has none of the old six-teen');
ok(D.HEROES.every(h=>h.st===3),'all ten launch heroes are fixed three-star');ok(D.HEROES.filter(h=>h.cls==='cav').length===6&&D.HEROES.filter(h=>h.cls==='arc').length===2&&D.HEROES.filter(h=>h.cls==='inf').length===1&&D.HEROES.filter(h=>h.cls==='sie').length===1,'launch mix 6 cav, 2 arc, 1 inf, 1 sie');
ok(D.HEROES.every(h=>[1,2,3,4,5].includes(h.st)),'stars are a stored value');
ok(D.HEROES.every((h,i)=>i==0||h.unlock>D.HEROES[i-1].unlock),'unlock levels strictly increase');
ok(Object.keys(S.heroes.own).join()==='jawhar','only Jawhar at castle 1 (no draws)');
ok(S.heroes.squad.join()==='jawhar','Jawhar auto-assigned to squad (1 slot with no hall)');
ok(S.heroes.own.jawhar.medals===D.HERO_START_MEDALS,'starter medals granted');
// castle unlocks
S.b.castle.lv=5;E.advance(1000);ok(Object.keys(S.heroes.own).join()==='jawhar,qilij','castle 5 unlocks 2 heroes');
ok(S.heroes.squad.length===1,'one slot only: extra heroes stay in reserve');
S.b.castle.lv=30;S.b.heroes={lv:30,store:0,up:null};E.advance(1000);
ok(Object.keys(S.heroes.own).length===10,'castle 30 owns all 10');
ok(E.slots()===5&&S.heroes.squad.length===5,'5 slots at hall 24+, new heroes fill free slots');
ok(!E.squadToggle('mardanish'),'6th hero refused when squad is full');ok(E.squadToggle('jawhar')&&S.heroes.squad.length===4,'hero can be removed from squad');ok(E.squadToggle('mardanish')&&S.heroes.squad.includes('mardanish'),'then another takes the slot');
// level up with medals
E.reset();const S2=E.S;S2.nextRaid=1e18;S2.b.castle.lv=3;S2.b.heroes={lv:3,store:0,up:null};E.advance(1000);
let i=E.heroInfo('jawhar');ok(i.lv===1&&i.ok,'starter medals pay the first level-up ('+i.medals+'/'+i.up+')');
E.heroUp('jawhar');i=E.heroInfo('jawhar');ok(i.lv===2&&!i.ok&&i.err==='medals','next level needs more medals');E.addMedals('jawhar',100);ok(E.heroUp('jawhar')&&E.heroInfo('jawhar').lv===3,'levels with medals');
E.addMedals('jawhar',500);ok(!E.heroUp('jawhar')&&E.heroInfo('jawhar').err==='hall','level capped by hall level 3');
ok(E.heroInfo('jawhar').stars===3&&(E.heroUp('jawhar'),E.heroInfo('jawhar').stars===3),'stars stay 3 whatever the level');
// bonus affects battle
const army={inf1:30,arc1:10};
const base=E.simulate(army,D.campComp(2),{});const bon=E.simulate(army,D.campComp(2),{attBonus:E.heroBonus(['jawhar'])});
ok(bon.attPower>base.attPower,'hero bonus raises army power ('+Math.round(base.attPower)+' -> '+Math.round(bon.attPower)+')');
const lossBase=Object.values(base.attDead).reduce((a,b)=>a+b,0),lossBon=Object.values(bon.attDead).reduce((a,b)=>a+b,0);
ok(lossBon<=lossBase,'hero cuts own losses ('+lossBase+' -> '+lossBon+')');
// march: capacity includes heroes, medals on win, heroes busy while away
E.reset();const S3=E.S;S3.nextRaid=1e18;S3.b.castle.lv=5;S3.b.barracks={lv:1,store:0,up:null};E.advance(1000);
S3.army={inf1:60};ok(E.heroInfo('jawhar').lv===1,'hero lv1 at march time');const capNo=D.marchCap(5),capH=E.marchCheck({inf1:1},1).cap;
ok(capH===capNo+D.heroCap(1),'march cap includes hero capacity ('+capNo+' -> '+capH+')');
const m0=S3.heroes.own.jawhar.medals;const r=E.march({inf1:60},1);ok(r.ok&&r.m.heroes.join()==='jawhar','march carries squad hero');
ok(E.freeSquad().length===0,'hero busy while marching');
E.advance(10*60e3);const m1=S3.heroes.own.jawhar.medals;
ok(S3.stats.wins===1&&m1===m0+D.campMedals(1),'winner earns medals ('+m0+' -> '+m1+')');ok(E.freeSquad().join()==='jawhar','hero free after return');
// save/load keeps heroes
E.save();const raw=JSON.parse(localStorage.getItem('husoon_v2_save'));ok(raw.S.heroes.own.jawhar.lv===1,'save keeps heroes');
// old save with a hero outside the launch roster: kept as data, removed from squad, nothing crashes
E.reset();E.S.heroes.own.qutuz={lv:4,medals:7};E.S.heroes.squad=['qutuz'];E.save();E.init({});
ok(!E.S.heroes.squad.includes('qutuz')&&E.S.heroes.own.qutuz.lv===4,'old save: non-launch hero leaves the squad, its data stays');
ok(E.heroInfo('qutuz').stars===3&&E.heroInfo('jawhar').stars===3,'heroInfo works for old and new ids');
console.log(fails?'FAILURES: '+fails:'ALL PASS');process.exit(fails?1:0);
