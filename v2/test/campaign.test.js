const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}};
E.init&&E.init({fresh:true});const S=E.S;
ok(D.CITIES.length===8,'8 cities');
const lv=[8,8,8,13,15,17,20,25];ok(D.CITIES.every((c,i)=>c.lv===lv[i]),'castle levels');
ok(D.CITIES.map(c=>c.n).join()==='قرطبة,ملاذكرد,دمياط,الرها,عكا,المرقب,أنطاكية,القسطنطينية','names/order');
// locked below level
S.b.castle.lv=7;ok(!E.cityInfo(0).open,'locked at 7');S.b.castle.lv=8;ok(E.cityInfo(0).open&&E.cityInfo(2).open&&!E.cityInfo(3).open,'open at 8');
// siege neutralises walls, moat halves it
const acre=D.CITY.acre,none=E.cityBonus(acre,{arc4:100}),sie=E.cityBonus(acre,{inf4:50,sie4:50});
ok(sie.fort<none.fort,'siege reduces fort');ok(Math.abs(none.fort-D.cityFort(acre))<1e-9,'no siege full fort');
const ed=D.CITY.edessa,qu=D.CITY.qurtuba;ok(D.siegeNeutral(ed,1)<D.siegeNeutral(qu,1),'moat limits siege');
// terrain: mountain penalises cav
ok(E.cityBonus(D.CITY.marqab,{}).att.cav<0,'terrain att');
// full run: send an army, first win pays once, repeat win pays less
const t=2;S.army={['inf'+t]:70,['arc'+t]:40,['cav'+t]:38};S.res.food=S.res.wood=1e9;
const cl=E.castleLv();const mc=E.marchCheck(S.army,D.CITY.qurtuba.tg,[]);ok(mc.ok||mc.err==='cap','check '+JSON.stringify(mc.err));
S.army={['inf'+t]:70,['arc'+t]:40,['cav'+t]:38};
let r=E.march({...S.army},D.CITY.qurtuba.tg,[]);ok(r.ok,'march '+r.err);
E.advance(1e6);ok(S.camp.cc.qurtuba===true,'first win recorded');ok(S.camp.cleft===D.CITY_ATTEMPTS-1,'city attempt used, camp attempts untouched '+S.camp.cleft);ok(S.camp.left===D.CAMP_ATTEMPTS,'camp attempts intact');
const first=S.log[0];ok(first.city==='قرطبة'&&first.win,'logged win');
// attempts reset daily
E.advance(D.DAY_MS);ok(S.camp.cleft===D.CITY_ATTEMPTS,'daily reset');
// old camps still work
ok(E.campInfo(1).lv===1&&!E.campInfo(1).city,'camp 1 intact');
// free player: every city reachable with zero spending: no cost field uses real money
ok(!JSON.stringify(D.CITIES).match(/price|pay|dinar|دينار/),'no money in city data');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
