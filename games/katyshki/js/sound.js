// Звуки «Катышков»: шлёп, чавк, который с каждым звеном цепочки выше, пинок, пылесос, чих. Синтезируются на лету.
const Snd = (() => {
  let ac, out, buf, on = true; const last = {};
  function init() { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .7 : 0; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) {} }
  function tone(type, a, b, len, vol, at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(t); o.stop(t + len); }
  function noise(a, b, len, vol, at = 0, q = 1.5) { const t = ac.currentTime + at, n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = buf; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(v).connect(out); n.start(t, Math.random() * .4); n.stop(t + len); }
  const STEP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], hz = m => 440 * 2 ** ((m - 69) / 12);
  const fx = {
    drop: () => tone('sine', 420, 260, .09, .12),
    hit: (v, k) => { tone('sine', 190 - k * 11, 70, .09, Math.min(.35, v / 900)); noise(500 - k * 30, 200, .05, Math.min(.25, v / 1100)); },
    // Чавк: мокрый щелчок вниз, потом нота вверх. gen: звено, k: размер. Большие комки чавкают гуще
    merge: (gen, k) => { const m = 57 + STEP[Math.min(STEP.length - 1, gen - 1)], h = hz(m); noise(1700, 380, .08, .4, 0, 3); tone('sine', h * .7, h * 1.5, .15, .34, .02); tone('triangle', h * 2, h * 2.02, .18, .13, .06); if (k > 5) { tone('sine', 130, 46, .3, .4); noise(240, 90, .25, .5); } },
    fresh: () => [72, 76, 79, 84].forEach((m, i) => tone('triangle', hz(m), hz(m), .2, .13, .1 + i * .07)),
    kasha: () => { noise(300, 140, .4, .7, 0, 4); tone('sine', 90, 210, .25, .35); }, kick: () => { noise(160, 60, .3, .9); tone('sine', 150, 38, .35, .7); noise(2600, 1800, .12, .2, .05); }, gulp: () => { noise(300, 2200, .6, .4, 0, 3); [0, .12, .22, .3].forEach((t, i) => tone('sine', 300 + i * 90, 620 + i * 120, .09, .2, .25 + t)); },
    sock: () => [79, 83, 86, 91].forEach((m, i) => tone('square', hz(m), hz(m), .13, .06, i * .06)),
    fear: p => tone('sine', 300 + p * 260, 330 + p * 300, .12, .07 + p * .06), sneeze: () => { noise(500, 2400, .3, .25); noise(1500, 260, .55, .9, .3, .7); tone('sawtooth', 420, 90, .4, .2, .3); },
  };
  return { init, set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .02); }, play(k, ...a) { if (!on || !ac || ac.state !== 'running') return; const t = performance.now(); if (t - (last[k] || 0) < 40) return; last[k] = t; try { fx[k](...a); } catch (e) {} } };
})();
