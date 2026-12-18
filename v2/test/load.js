const fs=require('fs'),vm=require('vm');
global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}};
const src=fs.readFileSync(''+__dirname+'/../data.js','utf8')+fs.readFileSync(''+__dirname+'/../engine.js','utf8')+';({E,D})';
module.exports=vm.runInThisContext(src);
