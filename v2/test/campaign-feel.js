// For each city: which army composition wins best? If two cities share the same best mix and similar margins they play the same.
const {E,D}=require('./load.js');E.init&&E.init({fresh:true});
const tier=cl=>{let t=1;for(let i=1;i<=5;i++)if(cl>=D.TIER_NEED[i])t=i;return t};
function lossFrac(c,mix,frac){const t=tier(c.lv),cap=Math.round((D.marchCap(c.lv)+D.heroCap(c.lv))*frac);const pw=u=>D.stat(u,t).pow;
 // mix = power shares
 const army={};let tot=0;const W={};for(const u in mix)W[u]=mix[u]/pw(u),tot+=W[u];for(const u in mix)army[u+t]=Math.max(0,Math.round(cap*W[u]/tot));
 const cb=E.cityBonus(c,army),bon=E.heroBonus([]);for(const u of D.UTYPES)bon.atk[u]=(bon.atk[u]||0)+(cb.att[u]||0);
 const r=E.simulate(army,D.cityComp(c),{attBonus:bon,defBonus:cb.def});const lost=Object.values(r.attDead).reduce((a,b)=>a+b,0),n=Object.values(army).reduce((a,b)=>a+b,0);
 return r.win?lost/n:9;}
const mixes=[];for(let a=0;a<=10;a+=2)for(let b=0;a+b<=10;b+=2)for(let c=0;a+b+c<=10;c+=2){const d=10-a-b-c;mixes.push({inf:a/10,arc:b/10,cav:c/10,sie:d/10})}
for(const c of D.CITIES){const res=mixes.map(m=>({m,l:lossFrac(c,m,.85)})).sort((x,y)=>x.l-y.l);const best=res[0];
 const wins=res.filter(r=>r.l<9).length;
 const f=m=>Object.entries(m).filter(([,v])=>v).map(([u,v])=>u+Math.round(v*100)).join(' ');
 console.log(c.id.padEnd(15),'best',f(best.m).padEnd(28),'loss',(best.l*100).toFixed(0)+'%','winning mixes',wins+'/'+res.length,'| pure inf',lossFrac(c,{inf:1,arc:0,cav:0,sie:0},.85).toFixed(2),'pure cav',lossFrac(c,{inf:0,arc:0,cav:1,sie:0},.85).toFixed(2),'pure arc',lossFrac(c,{inf:0,arc:1,cav:0,sie:0},.85).toFixed(2))}
