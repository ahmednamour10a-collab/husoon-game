const {E,D}=require('./load.js');E.init&&E.init({fresh:true});
for(let lv=1;lv<=5;lv++){const comp=D.campComp(lv),rec=D.campPower(lv);const out=[];
 for(const [nm,mix] of Object.entries({inf:{inf:1},bal:{inf:.4,arc:.3,cav:.3},cav:{cav:1},arc:{arc:1}})){
  // scale a tier-1 army until it wins; report power ratio needed
  let lo=.2,hi=6;for(let k=0;k<18;k++){const f=(lo+hi)/2,army={};for(const u in mix)army[u+'1']=Math.max(1,Math.round(f*rec*mix[u]/D.stat(u,1).pow));const r=E.simulate(army,comp,{});if(r.win)hi=f;else lo=f}
  out.push(nm+' '+hi.toFixed(2))}
 console.log('camp',lv,'needs (x rec power):',out.join(' | '))}
