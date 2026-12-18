const {E,D}=require('./load.js');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
E.init({fresh:true});let S=E.S;S.nextRaid=1e18;
ok(E.drawInfo().left===3&&D.DRAWS_PER_DAY===3,'3 free draws at start');
const tot0=Object.values(S.heroes.own).reduce((a,h)=>a+h.medals,0);
let r=E.draw();ok(r&&r.kind==='medals'||r.kind==='recruit','a draw gives something');
E.draw();E.draw();ok(E.draw()===null&&E.drawInfo().left===0,'4th draw refused: only 3 per day');
E.advance(24*3600e3+1000);ok(E.drawInfo().left===3,'refilled next day to 3, not stacked');E.advance(5*24*3600e3);ok(E.drawInfo().left===3,'unused draws do not accumulate');
// no cost: draws must not touch resources
E.reset();S=E.S;S.nextRaid=1e18;const res0=JSON.stringify(S.res);E.draw();ok(JSON.stringify(S.res)===res0,'draw costs nothing');
// early recruit only within DRAW_AHEAD levels, pity guarantees it
E.reset();S=E.S;S.nextRaid=1e18;S.b.castle.lv=3;E.advance(1000);
ok(E.drawInfo().pool.every(id=>D.HERO[id].unlock>3&&D.HERO[id].unlock<=3+D.DRAW_AHEAD),'recruit pool = heroes unlocking within 6 castle levels ('+E.drawInfo().pool.join()+')');
S.heroes.draw.pity=D.DRAW_PITY-1;const before=Object.keys(S.heroes.own).length;r=E.draw();
ok(r.kind==='recruit'&&Object.keys(S.heroes.own).length===before+1,'pity guarantees a recruit ('+r.id+')');
const id=r.id,unl=D.HERO[id].unlock;ok(S.heroes.own[id].early&&D.HERO[id].unlock>E.castleLv(),'recruited hero is ahead of its castle level');
const m0=S.heroes.own[id].medals;S.b.castle.lv=unl;E.advance(1000);ok(S.heroes.own[id].medals===m0+D.DUP_MEDALS,'duplicate converts to '+D.DUP_MEDALS+' medals at its castle level');
E.advance(1000);ok(S.heroes.own[id].medals===m0+D.DUP_MEDALS,'conversion happens once');
// at castle 30 nothing left to recruit -> only medals
E.reset();S=E.S;S.nextRaid=1e18;S.b.castle.lv=30;E.advance(1000);S.heroes.draw.pity=99;r=E.draw();ok(r.kind==='medals','no recruit when roster is complete');
// stats over many draws: mostly medals, recruits rare, never bought
let rec=0,med=0;for(let i=0;i<600;i++){E.reset();S=E.S;S.nextRaid=1e18;S.b.castle.lv=5;E.advance(1000);S.clock+=i*977;const x=E.draw();x.kind==='recruit'?rec++:med++}
ok(rec>20&&rec<90,'recruit rate near 8% ('+rec+'/600)');
console.log(fails?'FAILURES: '+fails:'ALL PASS');process.exit(fails?1:0);
