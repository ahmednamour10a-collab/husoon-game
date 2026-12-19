// Matrix: how five stock armies (power shares) fare in each city at FRAC of a full march. Shows why cities want different armies.
const {E,D}=require('./load.js');E.init&&E.init({fresh:true});const FRAC=+process.argv[2]||.8;
const tier=cl=>{let t=1;for(let i=1;i<=5;i++)if(cl>=D.TIER_NEED[i])t=i;return t};
const ARMIES={'inf-wall':{inf:.6,arc:.2,cav:.2,sie:0},'archers':{inf:.2,arc:.6,cav:.2,sie:0},'cavalry':{inf:.2,arc:.1,cav:.7,sie:0},'siege':{inf:.3,arc:.2,cav:.1,sie:.4},'balanced':{inf:.3,arc:.25,cav:.25,sie:.2}};
function lost(c,mix){const t=tier(c.lv),cap=Math.round((D.marchCap(c.lv)+D.heroCap(c.lv))*FRAC);const W={};let tot=0;for(const u in mix){W[u]=mix[u]/D.stat(u,t).pow;tot+=W[u]}
 const army={};for(const u in mix)army[u+t]=Math.round(cap*W[u]/tot);const cb=E.cityBonus(c,army),bon=E.heroBonus([]);for(const u of D.UTYPES)bon.atk[u]=(bon.atk[u]||0)+(cb.att[u]||0);
 const r=E.simulate(army,D.cityComp(c),{attBonus:bon,defBonus:cb.def});const l=Object.values(r.attDead).reduce((a,b)=>a+b,0),n=Object.values(army).reduce((a,b)=>a+b,0);return r.win?Math.round(100*l/n)+'%':'LOSS'}
console.log('frac',FRAC,'(cell = casualties if won)');console.log(''.padEnd(15),Object.keys(ARMIES).map(k=>k.padEnd(10)).join(''));
for(const c of D.CITIES)console.log(c.id.padEnd(15),Object.values(ARMIES).map(m=>lost(c,m).padEnd(10)).join(''));
