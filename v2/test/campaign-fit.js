// Fits each city's r so that its BEST army needs TARGET of a full march; prints r and what a lazy 40/30/30 army needs.
const {E,D}=require('./load.js');E.init&&E.init({fresh:true});const TARGET=+process.argv[2]||.6;
const tier=cl=>{let t=1;for(let i=1;i<=5;i++)if(cl>=D.TIER_NEED[i])t=i;return t};
function wins(c,mix,frac){const t=tier(c.lv),cap=Math.round((D.marchCap(c.lv)+D.heroCap(c.lv))*frac);const W={};let tot=0;for(const u in mix){W[u]=mix[u]/D.stat(u,t).pow;tot+=W[u]}
 const army={};for(const u in mix)army[u+t]=Math.round(cap*W[u]/tot);const cb=E.cityBonus(c,army),bon=E.heroBonus([]);for(const u of D.UTYPES)bon.atk[u]=(bon.atk[u]||0)+(cb.att[u]||0);
 return E.simulate(army,D.cityComp(c),{attBonus:bon,defBonus:cb.def}).win}
const mixes=[];for(let a=0;a<=10;a+=2)for(let b=0;a+b<=10;b+=2)for(let c=0;a+b+c<=10;c+=2)mixes.push({inf:a/10,arc:b/10,cav:c/10,sie:(10-a-b-c)/10});
function minFrac(c,mix){let lo=.05,hi=3;for(let k=0;k<18;k++){const f=(lo+hi)/2;if(wins(c,mix,f))hi=f;else lo=f}return hi}
const bestMin=c=>Math.min(...mixes.map(m=>minFrac(c,m)));
const out={};
for(const c of D.CITIES){let lo=.2,hi=2.5;for(let k=0;k<14;k++){c.r=(lo+hi)/2;const b=bestMin(c);if(b>TARGET)hi=c.r;else lo=c.r}c.r=+((lo+hi)/2).toFixed(3);out[c.id]=c.r;
 console.log(c.id.padEnd(15),'r',c.r,'best-mix needs',bestMin(c).toFixed(2),'| 40/30/30 needs',minFrac(c,{inf:.4,arc:.3,cav:.3,sie:0}).toFixed(2))}
console.log(JSON.stringify(out));
