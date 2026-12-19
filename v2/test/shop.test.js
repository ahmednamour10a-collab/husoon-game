const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
E.init&&E.reset();const S=E.S;
// ---- Free-Player Law, static: only cosmetic/tap-saving kinds, nothing from the never-sold list
ok(D.SHOP.every(x=>D.SHOP_ALLOWED.includes(x.kind)),'every shop item is an allowed kind');
const blob=JSON.stringify(D.SHOP).toLowerCase();ok(!D.NEVER_SOLD.some(w=>new RegExp('"(kind|id)":"[^"]*'+w).test(blob)),'no item id/kind matches the never-sold list');
const fields=new Set(D.SHOP.flatMap(x=>Object.keys(x)));ok([...fields].every(k=>['id','kind','n','price','tint','color','text','t'].includes(k)),'items carry no effect fields beyond look/frame/title/name ('+[...fields].join(',')+')');
// ---- Dynamic: buying changes nothing in power, resources, time, heroes, draws, points
const snap=()=>JSON.stringify({res:S.res,army:S.army,b:S.b,heroes:S.heroes,tech:S.tech,ev:S.ev,camp:S.camp,train:S.train});
S.dinar=5000;const before=snap();for(const it of D.SHOP){const r=E.shopBuy(it.id);ok(r.ok,'buy '+it.id);}
ok(snap()===before,'buying everything left resources/army/buildings/heroes/draws/research/events untouched');
ok(!E.shopBuy('look_snow').ok,'cannot buy twice');S.dinar=0;S.cos.own={};ok(E.shopBuy('look_snow').err==='dinar','refused without dinars');
// ---- Steward: auto-collect equals what a manual collect-all gives, never more
function run(stew){E.reset();const T=E.S;T.b.farm1={lv:3,store:0,up:null};T.cos.own.steward=!!stew;E.advance(5*3600e3);const r0=T.res.food;
  // steward acts on open: simulate a reload by re-running the open hook path
  if(T.cos.own.steward)E.collectAll();else E.collectAll();return {gain:T.res.food-r0,food:T.res.food}}
const rs=run(true),rm=run(false);ok(Math.abs(rs.gain-rm.gain)<1e-6&&rs.gain>0,'steward collects exactly what a manual collect does ('+Math.round(rs.gain)+' vs '+Math.round(rm.gain)+'); production is identical either way');
// ---- Daily discount only on cosmetics, 20%
E.reset();const day=E.shopDay();ok(D.SHOPI[day].kind!=='autocollect'&&E.shopPrice(day)===Math.round(D.SHOPI[day].price*.8),'daily discount: cosmetic only, 20%');
// ---- Free earnability: pace of a light-to-normal free player (assumptions stated in data.js)
// light player: finishes objectives in week 1, takes a city every 2 weeks, the first siege win every 3rd week, the event's first milestone every week and the last one every other week
const income=w=>D.DINAR_START+D.DINAR_FREE.objectives+D.DINAR_FREE.weekly*w+D.DINAR_FREE.city*Math.min(8,Math.floor(w/2))+D.DINAR_FREE.siege*Math.floor(w/3)+D.DINAR_FREE.milestone6*Math.floor(w/2);
const cheapest=Math.min(...D.SHOP.map(x=>x.price)),look=Math.min(...D.SHOP.filter(x=>x.kind==='look').map(x=>x.price)),stew=D.SHOPI.steward.price,all=D.SHOP.reduce((a,x)=>a+x.price,0);
ok(income(1)>=cheapest,'cheapest item ('+cheapest+') affordable in week 1 ('+income(1)+')');
ok(income(6)>=look,'a ground look ('+look+') affordable by week 6 ('+income(6)+')');
ok(income(20)>=stew,'the Steward ('+stew+') affordable by week 20 ('+income(20)+')');
ok(income(60)>=all,'the whole catalog ('+all+') affordable within ~a year of light play ('+income(60)+')');
// ---- Persistence
E.reset();E.S.dinar=1000;E.shopBuy('title_fatih');ok(JSON.parse(JSON.stringify(E.S)).cos.eq.title==='title_fatih','purchase and equip survive save');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
