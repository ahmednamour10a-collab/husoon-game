// Fixed 300-unit army, tier by unlock level, at the engine's cap? Prints result per stock army so the top slot is visible.
const {E,D}=require('./load.js');E.init&&E.init({fresh:true});
const tier=cl=>{let t=1;for(let i=1;i<=5;i++)if(cl>=D.TIER_NEED[i])t=i;return t};
const A={'inf':[.6,.2,.2,0],'arc':[.2,.6,.2,0],'cav':[.2,.1,.7,0],'sie':[.2,.1,.1,.6],'bal':[.3,.25,.25,.2]};
for(const c of D.CITIES){const t=tier(c.lv),cap=D.marchCap(c.lv)+D.heroCap(c.lv),N=300;let row=c.id.padEnd(15)+('cap '+cap).padEnd(9);
 for(const [k,[i,a,v,s]] of Object.entries(A)){const army={['inf'+t]:Math.round(N*i),['arc'+t]:Math.round(N*a),['cav'+t]:Math.round(N*v)};if(s)army['sie'+t]=Math.round(N*s);
  const cb=E.cityBonus(c,army),bon=E.heroBonus([]);for(const u of D.UTYPES)bon.atk[u]=(bon.atk[u]||0)+(cb.att[u]||0);
  const r=E.simulate(army,D.cityComp(c),{attBonus:bon,defBonus:cb.def});const l=Object.values(r.attDead).reduce((x,y)=>x+y,0);row+=(k+':'+(r.win?Math.round(100*l/N)+'%':'LOSS')).padEnd(12)}
 console.log(row)}
