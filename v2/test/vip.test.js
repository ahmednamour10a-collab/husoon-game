const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
E.init({fresh:true});let S=E.S;S.nextRaid=1e18;S.b.castle.lv=10;S.res={food:1e8,wood:1e8,stone:1e8,iron:1e8,gold:1e8};
ok(D.VIP.max===20&&D.vipLv(0)===0&&D.vipLv(44)===0&&D.vipLv(45)===1&&D.vipLv(135)===2&&D.vipNeed(20)===9450&&D.vipLv(1e9)===20,'levels 0..20 from points');
ok(D.vipMarch(2)===0&&D.vipMarch(3)===1&&D.vipMarch(10)===3&&D.vipMarch(18)===5&&D.vipMarch(20)===5,'+1 march at 3/6/10/14/18');
ok(D.VIP.tasks.reduce((a,t)=>a+t.pts,0)===100,'a full day of tasks gives 100 points');
ok(!JSON.stringify(D.VIP).match(/price|dinar|دينار|buy|pay/),'no purchase source in VIP data');
const i0=E.vipInfo();ok(i0.lv===0&&!i0.box.ok,'starts at 0, no box');
const f0=S.res.food,g1=E.vipCheckin();ok(g1&&g1.day===1&&S.res.food>f0&&E.vipInfo().pts===10,'check-in pays a gift and 10 points');ok(E.vipCheckin()===null,'check-in once per day');ok(E.vipInfo().pts===10,'no double points');
E.vipProg('build',1);ok(E.vipInfo().pts===10,'half a task gives nothing yet');E.vipProg('build',1);ok(E.vipInfo().pts===30,'finished task pays');
// real hooks
S.res.food=1e8;S.b.farm1={lv:1,store:100,up:null};E.collect('farm1');ok(E.vipInfo().tasks.find(t=>t.id==='collect').prog===1,'collect counts');
E.advance(D.DAY_MS);ok(E.vipInfo().pts===30&&E.vipInfo().tasks.every(t=>!t.done),'new day resets tasks, points stay');
// effects
S.vip.pts=D.vipNeed(10);ok(D.vipNeed(10)===2475,'level 10 needs 2,475');const L=E.vipLv();ok(L===10,'level 10');
const r0=(S.vip.pts=0,E.rates().food);S.b.farm1={lv:3,store:0,up:null};const base=E.rates().food;S.vip.pts=D.vipNeed(10);ok(E.rates().food>base&&Math.abs(E.rates().food/base-1.2)<.03,'+20% production at level 10');
S.vip.pts=0;const bt=E.buildInfo('castle').secs;S.vip.pts=D.vipNeed(10);const bt2=E.buildInfo('castle').secs;ok(bt2<bt&&Math.abs(bt/bt2-1.2)<.05,'+20% build speed at level 10');
S.b.campaign={lv:1,store:0,up:null};S.army={inf1:60};S.vip.pts=0;const m0=E.marchCheck({inf1:30},1,[]).secs;S.vip.pts=D.vipNeed(10);const m1=E.marchCheck({inf1:30},1,[]).secs;ok(m1<m0&&Math.abs(m0/m1-1.2)<.02,'+20% march speed at level 10');
S.vip.pts=D.vipNeed(3);S.marches=[];const slots0=D.marchSlots(10);S.marches=new Array(slots0).fill({});ok(E.marchCheck({inf1:30},1,[]).ok===true,'VIP 3 opens an extra march slot');S.vip.pts=0;ok(E.marchCheck({inf1:30},1,[]).err==='slots','without VIP slots are full');S.marches=[];
// daily box
S.vip.pts=D.vipNeed(5);const bx=E.vipInfo().box;ok(bx.ok,'box ready at VIP 5');const st=S.prince.steel,fd=S.res.food;const r=E.vipBoxOpen();ok(r&&S.prince.steel===st+25&&S.prince.shards>=1&&S.res.food>fd,'box pays resources, steel, shards');ok(E.vipBoxOpen()===null,'one box a day');E.advance(D.DAY_MS);ok(E.vipInfo().box.ok,'box again next day');
// streak gifts
E.reset();S=E.S;S.nextRaid=1e18;S.b.castle.lv=6;let st0;for(let d=1;d<=8;d++){const s0=S.prince.steel,g=E.vipCheckin();ok(g&&g.day===(d-1)%7+1&&(d%7===0?S.prince.steel===s0+20:S.prince.steel===s0),'streak day '+d+' gift');E.advance(D.DAY_MS);}
E.reset();S=E.S;S.nextRaid=1e18;E.vipCheckin();E.advance(D.DAY_MS*3);ok(E.vipCheckin().day===1,'a missed day restarts the streak');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);

