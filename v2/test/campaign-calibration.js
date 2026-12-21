const {E,D}=require('./load.js');
const tier=cl=>{let t=1;for(let i=1;i<=5;i++)if(cl>=D.TIER_NEED[i])t=i;return t};
E.init&&E.init({fresh:true});
function run(c,sieShare,lvOff=0,mulBonus=0){const cl=c.lv+lvOff,t=tier(cl),cap=D.marchCap(cl)+D.heroCap(cl);const army={};
 const mix={inf:.4*(1-sieShare),arc:.3*(1-sieShare),cav:.3*(1-sieShare)};
 // sie units: choose count so power share = sieShare
 const base=Object.entries(mix).reduce((a,[u,f])=>a+f*cap*D.stat(u,t).pow,0);
 for(const u in mix)army[u+t]=Math.round(cap*mix[u]);
 if(sieShare>0){const need=base*sieShare/(1-sieShare);army['sie'+t]=Math.round(need/D.stat('sie',t).pow);}
 const cb=E.cityBonus(c,army),bon=E.heroBonus([]);for(const u of D.UTYPES)bon.atk[u]=(bon.atk[u]||0)+(cb.att[u]||0)+mulBonus;
 const r=E.simulate(army,D.cityComp(c),{attBonus:bon,defBonus:cb.def});
 const lost=Object.values(r.attDead).reduce((a,b)=>a+b,0),tot=Object.values(army).reduce((a,b)=>a+b,0);
 return (r.win?'W':'L')+' lost '+Math.round(100*lost/tot)+'% fort '+cb.fort.toFixed(2);}
for(const c of D.CITIES)console.log(c.id.padEnd(15),'no-siege',run(c,0),'| 15%siege',run(c,.15),'| +hero-ish 12%',run(c,.15,0,.12));
function minFrac(c,sieShare,mb){let lo=.1,hi=1.6;for(let k=0;k<20;k++){const f=(lo+hi)/2;const cl=c.lv,t=tier(cl),cap=Math.round((D.marchCap(cl)+D.heroCap(cl))*f);const army={};const mix={inf:.4*(1-sieShare),arc:.3*(1-sieShare),cav:.3*(1-sieShare)};
 const base=Object.entries(mix).reduce((a,[u,fr])=>a+fr*cap*D.stat(u,t).pow,0);for(const u in mix)army[u+t]=Math.round(cap*mix[u]);if(sieShare>0)army['sie'+t]=Math.round(base*sieShare/(1-sieShare)/D.stat('sie',t).pow);
 const cb=E.cityBonus(c,army),bon=E.heroBonus([]);for(const u of D.UTYPES)bon.atk[u]=(bon.atk[u]||0)+(cb.att[u]||0)+mb;
 const r=E.simulate(army,D.cityComp(c),{attBonus:bon,defBonus:cb.def});if(r.win)hi=f;else lo=f;}return hi.toFixed(2)}
console.log('--- min army fraction of full cap needed to win');
for(const c of D.CITIES)console.log(c.id.padEnd(15),'bare',minFrac(c,0,0),'siege15+12%',minFrac(c,.15,.12));
