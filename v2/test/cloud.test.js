const vm=require('vm'),fs=require('fs');
const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.setInterval=()=>1;
/* سحابة وهمية بنفس سلوك Firestore REST وقواعد الأمان */
let doc=null,ver=0,lose=false,down=false,replaced=null;
const res=(status,body)=>({status,ok:status<300,json:async()=>body});
global.fetch=async(url,o)=>{ if(down)throw new Error('offline'); const u=new URL(url);
  if(o.method==='GET')return doc?res(200,doc):res(404,{});
  if(o.method==='DELETE'){doc=null;return res(200,{});}
  const q=u.searchParams; if(q.get('currentDocument.exists')==='false'&&doc)return res(409,{}); if(q.has('currentDocument.updateTime')&&(!doc||doc.updateTime!==q.get('currentDocument.updateTime')))return res(400,{});
  const f=JSON.parse(o.body).fields; if(Object.keys(f).sort().join()!=='data,updated,v'||f.data.stringValue.length>=200000)return res(403,{});
  doc={fields:f,updateTime:'t'+(++ver)}; if(lose)throw new Error('response lost'); return res(200,doc); };
const user={uid:'u1',email:'a@b.c',getIdToken:async()=>'tok',delete:async()=>{}};let cb;
global.window={HUSOON_AUTH:{onAuthStateChanged:f=>{cb=f},signInWithPopup:async()=>{window.HUSOON_AUTH.currentUser=user;cb(user)},signOut:async()=>cb(null)}};
const C=vm.runInThisContext(fs.readFileSync(__dirname+'/../cloud.js','utf8')+';CLOUD');
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('PASS',m)};
const tick=()=>new Promise(r=>setTimeout(r,20));
let lv=2;const save=()=>localStorage.setItem('husoon_v2_save',JSON.stringify({S:{b:{castle:{lv}},stats:{wins:1},saved:5}}));
(async()=>{
  C.init({save,replace:r=>{replaced=r}});ok(C.st.state==='out','signed out by default');
  await C.signIn();await tick();ok(C.st.state==='on'&&doc&&doc.fields.v.integerValue==='1','first sign-in uploads the local save');
  lv=3;await C.sync();ok(JSON.parse(doc.fields.data.stringValue).S.b.castle.lv===3,'later sync uploads');
  lose=true;lv=4;await C.sync();lose=false;await C.sync();ok(C.st.state==='on','a lost reply is not a conflict');
  down=true;await C.sync();down=false;ok(C.st.state==='on'&&C.st.error,'offline keeps playing');
  const other={fields:{data:{stringValue:JSON.stringify({S:{b:{castle:{lv:9}},stats:{wins:7},saved:9}})},updated:{integerValue:'99'},v:{integerValue:'1'}},updateTime:'other'};
  doc=other;await C.sync(true);ok(doc===other,'leaving never overwrites another device');
  await C.sync();ok(C.st.state==='conflict'&&doc===other&&C.summary(C.st.remote.data).castle===9,'another device: the player is asked');
  await C.sync();ok(doc===other,'no upload while the question is open');
  await C.choose('cloud');ok(replaced===other.fields.data.stringValue&&doc===other,'choosing cloud loads it and leaves cloud as is');
  C.st.state='on';doc={...other,updateTime:'other2',fields:{...other.fields,updated:{integerValue:'100'}}};await C.sync();await C.choose('local');ok(C.st.state==='on'&&JSON.parse(doc.fields.data.stringValue).S.b.castle.lv===4,'choosing this device replaces the cloud');
  await C.remove();ok(doc===null&&C.st.state==='out'&&!localStorage.getItem('husoon_v2_cloud'),'delete removes cloud data and signs out');
  await C.signIn();await tick();user.delete=async()=>{const e=new Error('old');e.code='auth/requires-recent-login';throw e};
  await C.remove();ok(C.st.state==='out'&&C.st.error.includes('ادخل من جديد'),'old sign-in: the player is told the account is still there');user.delete=async()=>{};C.st.error='';
  /* داخل التطبيق */
  let asked=null;window.HusoonNative={googleSignIn:id=>{asked=id},googleSignOut:()=>{}};window.HUSOON_AUTH.signInWithCredential=async()=>{window.HUSOON_AUTH.currentUser=user;cb(user)};
  C.st.state='out';C.init({save,replace:()=>{}});ok(C.st.state==='off','app without a client id hides sign-in');
  C.cfg.webClientId='x.apps';C.st.state='out';C.init({save,replace:()=>{}});await C.signIn();ok(asked==='x.apps','app sign-in goes through the native bridge');
  await C.nativeToken('tok');await tick();ok(C.st.state==='on'&&doc,'native token signs in and uploads');
  console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);
})();
