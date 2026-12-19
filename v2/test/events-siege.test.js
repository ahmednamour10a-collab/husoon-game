const {E,D}=require('./load.js');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
E.init&&E.init({fresh:true});const S=E.S;S.b.castle.lv=14;E.advance(D.DAY_MS*14+1000);S.b.castle.lv=14;S.res.food=S.res.wood=S.res.gold=S.res.stone=1e9;
const v=E.evInfo();ok(v.siege,'siege active in week 2');const c=v.siege.city;
const cap=E.capNow([]);const army={inf3:Math.round(cap*.45),arc3:Math.round(cap*.3),cav3:cap-Math.round(cap*.45)-Math.round(cap*.3)};S.army={...army};
const p0=S.ev.pts,got0=S.ev.got;const r=E.march({...army},c.tg,[]);ok(r.ok,'march '+r.err);E.advance(1e6);
const lg=S.log[0];ok(lg&&lg.city===c.n,'logged '+(lg&&lg.city));console.log('win',lg&&lg.win);
if(lg&&lg.win){ok(S.camp.cc[c.id]===true,'first win recorded');ok(S.ev.pts-p0>=D.EV_PTS.siege||S.ev.got>got0,'siege win gives event points');}
// event siege garrison scales with the castle, same tier rule as campaign
const small=D.evSiegeAt(2,8),big=D.evSiegeAt(2,25);ok(D.cityRaw(big)>D.cityRaw(small)*10,'garrison scales with castle level');
console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
