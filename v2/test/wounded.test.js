const {E,D}=require('./load.js');E.init({fresh:true});const S=E.S;S.nextRaid=1e18;
S.b.castle.lv=6;S.b.hospital1={lv:2,store:0,up:null};S.camp.cleared=2;S.camp.left=3;S.army={inf1:12,arc1:10,cav1:6};
S.res.food=1e5;S.res.wood=1e5;
const r=E.march({inf1:12,arc1:10,cav1:6},3);console.log('march',r.ok);E.advance(500e3);
console.log('log',JSON.stringify(S.log[0]),'wounded',JSON.stringify(S.wounded),'army back',JSON.stringify(S.army),'hospCap',E.hospCap());
const hi=E.healInfo();console.log('heal info',JSON.stringify({n:hi.n,cost:hi.cost,secs:hi.secs}));
if(hi.n){S.res.gold=1e4;console.log('heal',E.heal());E.advance(hi.secs*1000+1000);console.log('after heal army',JSON.stringify(S.army),'wounded',JSON.stringify(S.wounded))}
console.log('farm req hint (castle 5, no quarry):');S.b.castle.lv=4;S.res.stone=0;S.b.wall.lv=4;S.b.barracks={lv:3,store:0,up:null};console.log(JSON.stringify(E.buildInfo('castle').req));
