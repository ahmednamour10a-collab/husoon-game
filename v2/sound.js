/* مؤثرات صوتية مولّدة بالكود (Web Audio): بلا ملفات ولا تراخيص. لا موسيقى ولا محتوى ديني. */
'use strict';
window.SFX = (() => {
  const KEY = 'husoon_v2_sfx';
  let on = true, ac = null, out = null, noiseBuf = null;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  /* المتصفح لا يسمح بالصوت قبل أول لمسة */
  function unlock() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C || !on) return;
    if (!ac) { ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  }
  const env = (t, dur, peak) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(out); return g; };
  const tone = (t, f, dur, type, peak, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); o.connect(env(t, dur, peak)); o.start(t); o.stop(t + dur + .02); };
  const noise = (t, dur, freq, q, peak) => { if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(env(t, dur, peak)); s.start(t); s.stop(t + dur + .02); };
  const S = {
    tap: t => { tone(t, 320, .06, 'triangle', .25, 190); },
    build: t => { [0, .16, .32].forEach(d => { noise(t + d, .07, 2200, 3, .5); tone(t + d, 150, .1, 'square', .12, 80); }); },
    done: t => { [523, 659, 784].forEach((f, i) => tone(t + i * .09, f, .32, 'triangle', .3)); },
    collect: t => { [988, 1319, 1760].forEach((f, i) => tone(t + i * .055, f, .14, 'sine', .28)); },
    train: t => { [0, .13, .26].forEach((d, i) => { noise(t + d, .08, 500, 1.2, .7); tone(t + d, i === 2 ? 110 : 90, .11, 'sine', .4, 55); }); },
    march: t => { tone(t, 196, .5, 'sawtooth', .14); tone(t + .28, 294, .7, 'sawtooth', .16); noise(t, .12, 300, 1, .5); noise(t + .28, .12, 300, 1, .5); },
    win: t => { [392, 523, 659, 784].forEach((f, i) => tone(t + i * .13, f, i === 3 ? .7 : .2, 'sawtooth', .14)); noise(t + .39, .5, 6000, .7, .15); },
    lose: t => { [330, 262, 196].forEach((f, i) => tone(t + i * .22, f, i === 2 ? .7 : .26, 'triangle', .3)); },
    hero: t => { [440, 554, 659, 880].forEach((f, i) => tone(t + i * .08, f, .4, 'triangle', .22)); },
    alert: t => { [0, .28].forEach(d => { tone(t + d, 740, .2, 'square', .1); tone(t + d + .1, 554, .16, 'square', .1); }); },
  };
  const last = {};
  function play(name) {
    if (!on || !ac || ac.state !== 'running' || !S[name]) return false;
    const now = ac.currentTime; if (last[name] !== undefined && now - last[name] < .12) return false;   /* دفعة أحداث معاً لا تتكدّس */
    last[name] = now; S[name](now + .01); return true;
  }
  function toggle() { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (on) unlock(); else if (ac) ac.suspend(); return on; }
  addEventListener('pointerdown', unlock, true);
  addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) { unlock(); play('tap'); } });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (on) ac.resume(); });
  return { play, toggle, get on() { return on; }, get state() { return ac ? ac.state : 'none'; }, names: Object.keys(S) };
})();
