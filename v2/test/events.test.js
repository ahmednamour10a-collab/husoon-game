const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
E.init&&E.init({fresh:true});const S=E.S;
// 1. theme rotates weekly, points scale x3 for the theme category
let i=E.evInfo();ok(i.theme.id==='build'&&i.week===0,'week 0 is build theme');
const p0=S.ev.pts;E.evPts('build',10);ok(S.ev.pts-p0===30,'theme category x3');E.evPts('war',10);ok(S.ev.pts-p0===40,'other category x1');
// 2. milestones auto-pay once, resources+medals only
S.b.castle.lv=12;S.heroes.own={qutuz:{lv:1,medals:0}};S.ev.pts=0;S.ev.got=0;const before={...S.res};E.evPts('war',30);ok(S.ev.got===1&&S.res.food>before.food,'milestone 1 pays resources');
E.evPts('war',50);ok(S.ev.got===2&&S.heroes.own.qutuz.medals===D.EV_MEDALS[1]*Math.ceil(12/6),'milestone 2 pays hero medals');
E.evPts('war',1e5);ok(S.ev.got===6,'all 6 milestones reached, none repeated');const g=S.ev.got;E.evPts('war',1e5);ok(S.ev.got===g,'no double payment');
// 3. rollover resets, never loses paid rewards
E.advance(D.DAY_MS*7+1);ok(E.evInfo().week===1&&S.ev.pts===0&&S.ev.got===0,'next week resets');ok(E.evInfo().theme.id==='war','week 1 theme is war');
// 4. Free-player law: rewards are only resources/medals; points have no price field
for(let k=0;k<6;k++){const r=D.evReward(k,20);ok(Object.keys(r).every(x=>x==='res'||x==='medals'),'reward '+k+' is resources/medals only');}
ok(!JSON.stringify([D.THEMES,D.EV_PTS,D.EV_MILES,D.EV_SIEGES]).match(/price|pay|dinar|دينار|buy/),'no purchase hooks in event data');
// 5. a casual week reaches 5/6 without theme, all 6 with focus on the theme (law: whole event reachable by play)
const casual=7*(3*D.EV_PTS.build+3*D.EV_PTS.camp+10*D.EV_PTS.trainPer10);ok(casual>=D.EV_MILES[4],'casual non-theme week reaches milestone 5 ('+casual+')');
const focus=7*(3*D.EV_PTS.camp*D.THEME_MUL+3*D.EV_PTS.build+10);ok(focus>=D.EV_MILES[5],'focused theme week reaches milestone 6 ('+focus+')');
// 6. siege event: active on days 0-2 of every 3rd week, scaled to the player's castle
const S2=E.S;E.advance(D.DAY_MS*7);ok(E.evInfo().week===2&&E.evInfo().siege,'week 2 has the siege event');
const sc=E.evInfo().siege.city;ok(sc.ev&&sc.tg>D.SIEGE_BASE,'event city flagged');
S2.b.castle.lv=14;S2.army={inf3:90,arc3:60,cav3:50};S2.res.food=S2.res.wood=1e9;
const lvBefore=sc.lv;const mc=E.marchCheck(S2.army,sc.tg,[]);ok(mc.ok||mc.err==='cap'||mc.err==='lack','siege march check '+(mc.err||'ok'));
// attempts are separate from camps and cities
const campLeft=S2.camp.left,cityLeft=S2.camp.cleft;const r=E.march({inf3:60,arc3:40,cav3:30},sc.tg,[]);ok(r.ok,'siege march '+r.err);ok(S2.ev.sleft===D.SIEGE_ATTEMPTS-1&&S2.camp.left===campLeft&&S2.camp.cleft===cityLeft,'siege uses its own attempts');
E.advance(D.DAY_MS*2);ok(S2.marches.length===0,'march resolved after event days');
// 7. event ends after 3 days
E.advance(D.DAY_MS*3);ok(!E.evInfo().siege,'siege event closed after day 3');
// save round trip
const js=JSON.stringify(S2);ok(JSON.parse(js).ev.week===S2.ev.week,'ev state serialises');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
