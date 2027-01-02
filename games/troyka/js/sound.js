// Звуки «Тройки носков»: чавк, который с каждым звеном цепочки выше, шлепки, утюг, пылесос, стирка, топот. Синтезируются на лету.
const Snd = (() => {
  let ac, out, buf, on = true; const last = {};
  function init() { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .7 : 0; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) {} }
  function tone(type, a, b, len, vol, at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(t); o.stop(t + len); }
  function noise(a, b, len, vol, at = 0, q = 1.5) { const t = ac.currentTime + at, n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = buf; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(v).connect(out); n.start(t, Math.random() * .4); n.stop(t + len); }
  const STEP = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24], hz = m => 440 * 2 ** ((m - 69) / 12);
  const fx = {
    grab: () => tone('sine', 300, 380, .05, .07), swap: () => { noise(900, 1900, .08, .16); tone('sine', 260, 420, .08, .1); }, no: () => { tone('sine', 230, 190, .09, .2); tone('sine', 200, 150, .12, .2, .1); },
    // Три шажка вверх: троица ушла. gen: звено цепочки, n: сколько носков
    clear: (gen, n) => { const m = 60 + STEP[Math.min(STEP.length - 1, gen - 1)]; noise(1500, 420, .07, .34, 0, 3); [0, 4, 7].forEach((k, i) => { const h = hz(m + k); tone('sine', h * .8, h * 1.25, .1, .26, .02 + i * .045); tone('triangle', h * 2, h * 2, .12, .08, .03 + i * .045); }); if (n > 5) tone('sine', 120, 52, .25, .35); },
    land: n => { tone('sine', 170, 75, .07, Math.min(.26, .1 + n * .02)); noise(420, 200, .05, .12); },
    make: () => [67, 74, 79].forEach((m, i) => tone('triangle', hz(m), hz(m) * 1.01, .16, .14, .04 + i * .05)),
    iron: () => { noise(4200, 2600, .38, .3, 0, .8); tone('sawtooth', 130, 320, .28, .08); }, vac: () => { noise(260, 1900, .5, .45, 0, 3); tone('sawtooth', 95, 190, .5, .1); tone('sine', 180, 70, .12, .4, .5); },
    wash: () => { for (let i = 0; i < 4; i++) { noise(500 + i * 90, 260, .13, .4, i * .12, 2); tone('sine', 120 + i * 22, 80, .11, .25, i * .12); } }, mix: () => { noise(700, 1500, .3, .22, 0, 2); tone('sine', 240, 480, .28, .1); },
    lump: n => { noise(300, 130, .1, .4); tone('sine', 150, 60, .1, Math.min(.35, .15 + n * .03)); }, grow: () => { tone('sine', 62, 88, .16, .3); noise(170, 110, .14, .25); }, fear: () => { tone('sine', 330, 300, .1, .14); tone('sine', 330, 290, .12, .14, .15); },
    guest: () => { [72, 76, 79, 84, 88].forEach((m, i) => tone('triangle', hz(m), hz(m), .16, .13, i * .06)); for (let i = 0; i < 8; i++) tone('sine', 190, 90, .05, .2, .3 + i * .07); },
    kasha: () => { noise(300, 140, .4, .7, 0, 4); tone('sine', 90, 210, .25, .35); }, kick: () => { noise(160, 60, .3, .9); tone('sine', 150, 38, .35, .7); noise(2600, 1800, .12, .2, .05); }, bring: () => [64, 71, 76].forEach((m, i) => tone('square', hz(m), hz(m + 2), .1, .06, i * .09)),
    sock: () => [79, 83, 86, 91].forEach((m, i) => tone('square', hz(m), hz(m), .13, .06, i * .06)), fresh: () => [72, 76, 79, 84].forEach((m, i) => tone('triangle', hz(m), hz(m), .2, .13, .1 + i * .07)), fall: () => { noise(140, 60, .8, .9); tone('sine', 110, 34, .8, .6); noise(900, 200, .5, .3, .2); },
  };
  return { init, set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .02); }, play(k, ...a) { if (!on || !ac || ac.state !== 'running') return; const t = performance.now(); if (t - (last[k] || 0) < 40) return; last[k] = t; try { fx[k](...a); } catch (e) {} } };
})();
