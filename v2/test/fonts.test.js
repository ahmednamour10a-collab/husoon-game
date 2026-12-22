const fs=require('fs'),path=require('path');let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}};
const R=p=>path.join(__dirname,'..',p);
for(const f of ['Cairo-arabic.woff2','ReemKufi-arabic.woff2']){const b=fs.readFileSync(R('assets/fonts/'+f));ok(b.slice(0,4).toString()==='wOF2',f+' is woff2');ok(b.length>8000&&b.length<200000,f+' size sane')}
const css=fs.readFileSync(R('style.css'),'utf8'),html=fs.readFileSync(R('index.html'),'utf8'),ui=fs.readFileSync(R('ui.js'),'utf8');
ok(/font-family:'Cairo'[^}]*assets\/fonts\/Cairo-arabic\.woff2/.test(css),'Cairo face points at local file');
ok(/font-family:'Reem Kufi'[^}]*assets\/fonts\/ReemKufi-arabic\.woff2/.test(css),'Reem Kufi face points at local file');
ok(!/fonts\.googleapis|fonts\.gstatic/.test(css+html),'no remote font host');
ok(/OFL|Open Font License/.test(fs.readFileSync(R('assets/fonts/OFL-NOTICE.txt'),'utf8')),'licence notice present');
ok(/document\.fonts\.load\('700 14px Cairo'\)/.test(ui),'canvas fonts requested');
console.log(fail?fail+' FAIL':'ALL PASS fonts');
