/* الحفظ السحابي: دخول Google (نسخة الويب)، ووثيقة واحدة لكل لاعب saves/{uid} بحقول data و updated و v.
   الحفظ المحلي هو الأساس: أي فشل بالشبكة لا يمسّ اللعبة. ولا يُستبدل تقدّم بآخر بصمت أبداً. */
const CLOUD = (() => {
  const CFG = { apiKey: 'AIzaSyB6tiWFEFwRHkNMUc_i_fWS0_W_6Gu_CmM', authDomain: 'husoon-firebase.firebaseapp.com', projectId: 'husoon-firebase', appId: '1:252916278319:web:1235852a4524314039d2da',
    webClientId: '' };   // معرّف عميل الويب لدخول التطبيق الأصلي؛ فارغ = الدخول مخفي داخل التطبيق
  const DOCS = `https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/saves/`;
  const META = 'husoon_v2_cloud', KEY = 'husoon_v2_save', LIMIT = 200000, EVERY = 3 * 60e3;
  const read = () => { try { return JSON.parse(localStorage.getItem(META)) || null; } catch (e) { return null; } };
  const write = m => { try { if (m) localStorage.setItem(META, JSON.stringify(m)); else localStorage.removeItem(META); } catch (e) { } };
  /* state: off (داخل التطبيق) | out | loading | on | conflict */
  const st = { state: 'out', email: '', at: 0, error: '', remote: null };
  let user = null, game = null, auth = null, sdk = null, busy = false, timer = 0, notify = () => { };
  const inApp = () => typeof window !== 'undefined' && !!window.HusoonNative;
  const nativeReady = () => !!(CFG.webClientId && window.HusoonNative && window.HusoonNative.googleSignIn);
  const signedIn = () => { if (!read()) write({ uid: auth.currentUser.uid, ut: '', sent: 0 }); };

  function script(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load ' + src)); }; document.head.appendChild(s); }); }
  /* مكتبة الدخول تُحمَّل فقط عند الحاجة، ونسختها داخل المستودع */
  function load() {
    if (!sdk) sdk = (async () => {
      if (!(typeof window !== 'undefined' && window.HUSOON_AUTH)) { await script('vendor/firebase-app-compat.js'); await script('vendor/firebase-auth-compat.js'); firebase.initializeApp(CFG); auth = firebase.auth(); }
      else auth = window.HUSOON_AUTH;
      auth.onAuthStateChanged(u => { user = u; if (u) { st.email = u.email || ''; sync(); } else { st.state = 'out'; st.remote = null; notify(); } });
    })().catch(e => { sdk = null; st.error = 'تعذّر الاتصال'; st.state = 'out'; notify(); throw e; });
    return sdk;
  }

  async function call(method, query, body, keepalive) {
    const token = await user.getIdToken();
    return fetch(DOCS + user.uid + (query || ''), { method, keepalive: !!keepalive, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body });
  }
  function parse(doc) { const f = doc.fields; return { data: f.data.stringValue, updated: +f.updated.integerValue, ut: doc.updateTime }; }
  async function fetchRemote() { const r = await call('GET'); if (r.status === 404) return null; if (!r.ok) throw new Error('get ' + r.status); return parse(await r.json()); }
  const meta = () => { const m = read(); return m && user && m.uid === user.uid ? m : null; };

  /* يرفع التقدّم المحلي. ut: نسخة السحابة التي نعرفها؛ إن تغيّرت من جهاز آخر يفشل الرفع ونسأل اللاعب. */
  async function push(ut, keepalive) {
    game.save(); const data = localStorage.getItem(KEY); if (!data || data.length >= LIMIT) throw new Error('size');
    const updated = Date.now(); write({ uid: user.uid, ut: ut || '', sent: updated });
    const body = JSON.stringify({ fields: { data: { stringValue: data }, updated: { integerValue: String(updated) }, v: { integerValue: '1' } } });
    const r = await call('PATCH', ut ? '?currentDocument.updateTime=' + encodeURIComponent(ut) : '?currentDocument.exists=false', body, keepalive && body.length < 60000);
    if (!r.ok) { const e = new Error('patch ' + r.status); e.status = r.status; throw e; }
    const doc = await r.json(); write({ uid: user.uid, ut: doc.updateTime, sent: updated }); st.at = updated; st.error = '';
  }
  /* يقارن السحابة بما نعرفه ثم يرفع، أو يطلب الاختيار */
  async function sync(keepalive) {
    if (!user || busy || st.state === 'conflict') return; busy = true;
    if (st.state !== 'on') { st.state = 'loading'; notify(); }
    try {
      const m = meta();
      if (keepalive && m && m.ut) await push(m.ut, true);
      else {
        const rem = await fetchRemote();
        if (!rem) await push('');
        else if (m && (rem.ut === m.ut || rem.updated === m.sent)) await push(rem.ut);   // آخر رفع لنا، حتى لو ضاع الرد
        else { st.remote = rem; st.state = 'conflict'; notify(); return; }
      }
      st.state = 'on';
    } catch (e) { st.error = 'تعذّر الحفظ السحابي الآن'; st.state = 'on'; }
    finally { busy = false; }
    notify();
  }
  function summary(raw) { try { const s = JSON.parse(raw).S; return { castle: (s.b.castle && s.b.castle.lv) || 1, wins: (s.stats && s.stats.wins) || 0, saved: s.saved || 0 }; } catch (e) { return null; } }
  async function choose(which) {
    if (st.state !== 'conflict' || busy) return; const rem = st.remote; busy = true;
    try {
      if (which === 'cloud') { if (!summary(rem.data)) throw new Error('bad'); write({ uid: user.uid, ut: rem.ut, sent: rem.updated }); game.replace(rem.data); return; }
      await push(rem.ut); st.state = 'on'; st.remote = null;
    } catch (e) { st.error = 'لم تنجح العملية، أعد المحاولة'; if (e.status) { st.state = 'loading'; st.remote = null; setTimeout(() => sync(), 0); } }
    finally { busy = false; }
    notify();
  }

  return {
    st, summary, sync, choose, load,
    /* game = { save(), replace(raw) } */
    init(g, onChange) {
      game = g; notify = onChange || notify; if (inApp() && !nativeReady()) { st.state = 'off'; return; }
      if (read()) load().catch(() => { });
      timer = timer || setInterval(() => { if (typeof document === 'undefined' || !document.hidden) sync(); }, EVERY);
    },
    async signIn() {
      st.error = '';
      try { await load(); if (inApp()) { window.HusoonNative.googleSignIn(CFG.webClientId); return; }   // الرد يصل إلى nativeToken
        const p = window.HUSOON_AUTH ? undefined : new firebase.auth.GoogleAuthProvider(); await auth.signInWithPopup(p); signedIn(); }
      catch (e) { st.error = e && e.code === 'auth/popup-blocked' ? 'المتصفح منع نافذة الدخول، اسمح بها وأعد المحاولة' : e && e.code === 'auth/popup-closed-by-user' ? '' : 'لم ينجح الدخول'; notify(); }
    },
    async nativeToken(token) {
      try { await load(); await auth.signInWithCredential(window.HUSOON_AUTH ? { token } : firebase.auth.GoogleAuthProvider.credential(token)); signedIn(); }
      catch (e) { st.error = 'لم ينجح الدخول'; notify(); }
    },
    nativeFailed() { st.error = 'لم ينجح الدخول'; notify(); },
    cfg: CFG,
    leave() { if (st.state === 'on') sync(true); },
    async signOut() { write(null); st.state = 'out'; if (inApp() && window.HusoonNative.googleSignOut) window.HusoonNative.googleSignOut(CFG.webClientId); if (auth) await auth.signOut(); notify(); },
    async remove() {
      if (!user) return;
      try { const r = await call('DELETE'); if (!r.ok && r.status !== 404) throw new Error('delete ' + r.status); try { await user.delete(); }
        catch (e) {
          if (!e || e.code !== 'auth/requires-recent-login') throw e;
          st.error = 'حُذف الحفظ السحابي. لإكمال حذف الحساب ادخل من جديد ثم احذف مرة ثانية';
        }
        await this.signOut(); }
      catch (e) { st.error = 'تعذّر الحذف، أعد المحاولة'; notify(); }
    },
  };
})();
if (typeof window !== 'undefined') window.CLOUD = CLOUD;
