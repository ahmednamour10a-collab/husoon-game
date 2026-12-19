// Minimum share of a full march each stock army needs to win each city (lower = better army for that city).
const {E,D}=require('./load.js');E.init&&E.init({fresh:true});
const tier=cl=>{let t=1;for(let i=1;i<=5;i++)if(cl>=D.TIER_NEED[i])t=i;return t};
const ARMIES={'inf-wall':{inf:.6,arc:.2,cav:.2,sie:0},'archers':{inf:.2,arc:.6,cav:.2,sie:0},'cavalry':{inf:.2,arc:.1,cav:.7,sie:0},'siege':{inf:.3,arc:.2,cav:.1,sie:.4},'balanced':{inf:.3,arc:.25,cav:.25,sie:.2}};
function wins(c,mix,frac){const t=tier(c.lv),cap=Math.round((D.marchCap(c.lv)+D.heroCap(c.lv))*frac);const W={};let tot=0;for(const u in mix){W[u]=mix[u]/D.stat(u,t).pow;tot+=W[u]}
 const army={};for(const u in mix)army[u+t]=Math.round(cap*W[u]/tot);const cb=E.cityBonus(c,army),bon=E.heroBonus([]);for(const u of D.UTYPES)bon.atk[u]=(bon.atk[u]||0)+(cb.att[u]||0);
 return E.simulate(army,D.cityComp(c),{attBonus:bon,defBonus:cb.def}).win}
function minFrac(c,m){let lo=.05,hi=3;for(let k=0;k<18;k++){const f=(lo+hi)/2;if(wins(c,m,f))hi=f;else lo=f}return hi}
console.log(''.padEnd(15),Object.keys(ARMIES).map(k=>k.padEnd(10)).join(''),' best  worst  spread');
for(const c of D.CITIES){const v=Object.entries(ARMIES).map(([k,m])=>[k,minFrac(c,m)]);const s=[...v].sort((a,b)=>a[1]-b[1]);
 console.log(c.id.padEnd(15),v.map(([,x])=>x.toFixed(2).padEnd(10)).join(''),s[0][0].padEnd(9),s[4][0].padEnd(9),(s[4][1]-s[0][1]).toFixed(2))}
