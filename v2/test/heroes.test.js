const {E,D}=require('./load.js');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
E.init({fresh:true});const S=E.S;S.nextRaid=1e18;
ok(D.HEROES.length===16,'16 heroes in roster');
ok(new Set(D.HEROES.map(h=>h.id)).size===16,'hero ids unique');
const banned=['حمزة','سالم','ليلى','طارق','عمرو بن العاص','خالد بن الوليد','أوسمة','وسام'];
ok(!D.HEROES.some(h=>banned.some(b=>(h.n+h.t+h.sk.n).includes(b))),'no removed names / forbidden words in hero data');
ok(D.HERO.alp&&D.HERO.mehmed,'Alp Arslan and Mehmed are in the roster');
ok(D.HEROES.every((h,i)=>i==0||h.unlock>D.HEROES[i-1].unlock),'unlock levels strictly increase');
ok(Object.keys(S.heroes.own).join()==='qutuz','only Qutuz at castle 1 (no draws)');
ok(S.heroes.squad.join()==='qutuz','Qutuz auto-assigned to squad (1 slot with no hall)');
ok(S.heroes.own.qutuz.medals===D.HERO_START_MEDALS,'starter medals granted');
// castle unlocks
S.b.castle.lv=5;E.advance(1000);ok(Object.keys(S.heroes.own).join()==='qutuz,nurdin,baybars','castle 5 unlocks 3 heroes');
ok(S.heroes.squad.length===1,'one slot only: extra heroes stay in reserve');
S.b.castle.lv=30;S.b.heroes={lv:30,store:0,up:null};E.advance(1000);
ok(Object.keys(S.heroes.own).length===16,'castle 30 owns all 16');
ok(E.slots()===5&&S.heroes.squad.length===5,'5 slots at hall 24+, new heroes fill free slots');
ok(!E.squadToggle('mehmed'),'6th hero refused when squad is full');ok(E.squadToggle('qutuz')&&S.heroes.squad.length===4,'hero can be removed from squad');ok(E.squadToggle('mehmed')&&S.heroes.squad.includes('mehmed'),'then another takes the slot');
// level up with medals
E.reset();const S2=E.S;S2.nextRaid=1e18;S2.b.castle.lv=3;S2.b.heroes={lv:3,store:0,up:null};E.advance(1000);
let i=E.heroInfo('qutuz');ok(i.lv===1&&i.ok,'starter medals pay the first level-up ('+i.medals+'/'+i.up+')');
E.heroUp('qutuz');i=E.heroInfo('qutuz');ok(i.lv===2&&!i.ok&&i.err==='medals','next level needs more medals');E.addMedals('qutuz',100);ok(E.heroUp('qutuz')&&E.heroInfo('qutuz').lv===3,'levels with medals');
E.addMedals('qutuz',500);ok(!E.heroUp('qutuz')&&E.heroInfo('qutuz').err==='hall','level capped by hall level 3');
ok(E.heroInfo('qutuz').stars===1&&D.heroStars(7)===2&&D.heroStars(30)===5,'stars 1..5 from level');
// bonus affects battle
const army={inf1:30,arc1:10};
const base=E.simulate(army,D.campComp(2),{});const bon=E.simulate(army,D.campComp(2),{attBonus:E.heroBonus(['qutuz'])});
ok(bon.attPower>base.attPower,'hero bonus raises army power ('+Math.round(base.attPower)+' -> '+Math.round(bon.attPower)+')');
const lossBase=Object.values(base.attDead).reduce((a,b)=>a+b,0),lossBon=Object.values(bon.attDead).reduce((a,b)=>a+b,0);
ok(lossBon<=lossBase,'hero cuts own losses ('+lossBase+' -> '+lossBon+')');
// march: capacity includes heroes, medals on win, heroes busy while away
E.reset();const S3=E.S;S3.nextRaid=1e18;S3.b.castle.lv=5;S3.b.barracks={lv:1,store:0,up:null};E.advance(1000);
S3.army={inf1:60};ok(E.heroInfo('qutuz').lv===1,'hero lv1 at march time');const capNo=D.marchCap(5),capH=E.marchCheck({inf1:1},1).cap;
ok(capH===capNo+D.heroCap(1),'march cap includes hero capacity ('+capNo+' -> '+capH+')');
const m0=S3.heroes.own.qutuz.medals;const r=E.march({inf1:60},1);ok(r.ok&&r.m.heroes.join()==='qutuz','march carries squad hero');
ok(E.freeSquad().length===0,'hero busy while marching');
E.advance(10*60e3);const m1=S3.heroes.own.qutuz.medals;
ok(S3.stats.wins===1&&m1===m0+D.campMedals(1),'winner earns medals ('+m0+' -> '+m1+')');ok(E.freeSquad().join()==='qutuz','hero free after return');
// save/load keeps heroes
E.save();const raw=JSON.parse(localStorage.getItem('husoon_v2_save'));ok(raw.S.heroes.own.qutuz.lv===1,'save keeps heroes');
console.log(fails?'FAILURES: '+fails:'ALL PASS');process.exit(fails?1:0);
