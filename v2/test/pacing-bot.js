const {E,D}=require('./load.js');E.init({fresh:true});E.S.nextRaid=1e18;
const S=E.S;let events=[];E.on((t,d)=>events.push(t));
const day=()=> (S.clock/D.DAY_MS).toFixed(1);
const order=['farm1','lumber1','quarry1','mint1','barracks','storehouse','hospital','houses1','houses2'];
function tryBuild(id){const r=E.startBuild(id);return r.ok}
function step(){E.collectAll();
  // free finishing
  for(const p of E.busyBuilds()){E.finishFree(p.id)}
  const cl=E.castleLv();
  if(cl>=TARGET) return 'done';
  const ci=E.buildInfo('castle');
  if(ci.ok){tryBuild('castle');return}
  // missing requirement
  const to=cl+1,need=D.NEED[to];
  const needIds=D.PLOTS.filter(p=>p.type===need&&cl>=p.unlock).map(p=>p.id);
  const wl=E.lvOf('wall'),nl=E.lvOf(need);
  let did=false;
  if(wl<to-1) did=tryBuild('wall');
  if(!did&&nl<to-1){ // upgrade lowest built or new
     const best=needIds.map(i=>[i,E.plotLv(i)]).sort((a,b)=>b[1]-a[1])[0]; if(best) did=tryBuild(best[0]) }
  if(!did){ // economy boost: producers
     for(const id of ['farm1','lumber1','farm2','lumber2','quarry1','mint1','farm3','lumber3','quarry2','mint2']){ if(D.PLOT[id].unlock<=cl && E.buildInfo(id).ok){ if(tryBuild(id)){did=true;break} } } }
  if(!did){ // idle builder: pre-build upcoming named buildings and wall up to cap
    for(let L=to+1;L<=Math.min(30,to+6)&&!did;L++){const nm=D.NEED[L];const ids=D.PLOTS.filter(p=>p.type===nm&&cl>=p.unlock).map(p=>p.id);
      for(const id of ids){ if(E.plotLv(id)<cl && tryBuild(id)){did=true;break} } }
    if(!did&&E.lvOf('wall')<cl) did=tryBuild('wall'); }
  return did?'built':'wait';
}
const TARGET=+process.argv[2]||12;
let guard=0,marks={};
while(E.castleLv()<TARGET&&guard++<400000){
  const r=step(); if(r==='done')break;
  if(r!=='built'&&r!==undefined) E.advance(r==='wait'?30*60e3:60e3); else if(r===undefined) E.advance(1000);
  const cl=E.castleLv(); if(!marks[cl]){marks[cl]=day()}
}
console.log('castle',E.castleLv(),'day',day(),'iters',guard);
console.log('milestones (castle: day)',JSON.stringify(marks));
console.log('res',JSON.stringify(Object.fromEntries(Object.entries(S.res).map(([k,v])=>[k,Math.round(v)]))),'rates',JSON.stringify(E.rates()));
console.log('levels',JSON.stringify(Object.fromEntries(Object.entries(S.b).map(([k,v])=>[k,v.lv]))));
const ci=E.buildInfo('castle');console.log('castle info',JSON.stringify(ci.req),ci.err,ci.maxed);
console.log('busy',E.busyBuilds().map(p=>p.id),'builders',E.builders());
console.log('wall info',JSON.stringify(E.buildInfo('wall')));
console.log('castle-only days',D.totalCastleDays().toFixed(1));
