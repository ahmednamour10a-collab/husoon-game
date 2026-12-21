const fs=require('fs'),vm=require('vm');
global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}};
const src=fs.readFileSync(''+__dirname+'/../data.js','utf8')+fs.readFileSync(''+__dirname+'/../engine.js','utf8')+';({E,D})';
const M=vm.runInThisContext(src);
// الاختبارات القديمة تفترض أن قاعة الحملات ومركز التحالف مبنيان؛ البوّابات نفسها تُختبر في gates.test.js بـ {bare:true}
const wrap=f=>(...a)=>{const r=f(...a);const o=a[0]||{};if(!M.E.bare){const b=M.E.S.b;b.campaign=b.campaign||{lv:1,store:0,up:null};b.alliance=b.alliance||{lv:1,store:0,up:null};}return r};
M.E.reset=wrap(M.E.reset);M.E.init=wrap(M.E.init);
module.exports=M;
