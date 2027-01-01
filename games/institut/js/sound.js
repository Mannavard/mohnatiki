// Звуки института: шарканье, шлепки, банан. Синтезируются на лету.
const Snd = (() => {
  let ac, out, buf, on = true; const last = {};
  function init() { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .7 : 0; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) {} }
  function tone(type, a, b, len, vol, at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(t); o.stop(t + len); }
  function noise(f, len, vol, at = 0) { const t = ac.currentTime + at, n = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = buf; q.type = 'bandpass'; q.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(q).connect(v).connect(out); n.start(t, Math.random() * .5); n.stop(t + len); }
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const fx = {
    pull: p => tone('triangle', 110 + p * 200, 120 + p * 220, .05, .12), pick: () => tone('triangle', 520, 640, .07, .14),
    launch: () => { noise(1400, .35, .35); tone('sine', 300, 900, .22, .2); }, hit: v => { tone('sine', 260 + v, 90, .1, Math.min(.5, .1 + v / 400)); noise(700, .05, Math.min(.4, v / 400)); },
    wall: v => { tone('sine', 130, 60, .12, Math.min(.4, v / 400)); }, post: () => { tone('sine', 240, 620, .16, .3); }, banana: () => tone('sine', 1500, 260, .4, .22),
    fall: n => { const m = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81][Math.min(9, n - 1)]; tone('square', hz(m), hz(m), .16, .09); tone('triangle', hz(m + 12), hz(m + 12), .2, .12, .03); },
    kasha: () => { noise(280, .5, .7); tone('sine', 90, 240, .3, .4); }, kick: () => { noise(1800, .1, .6); tone('sine', 340, 80, .18, .4); }, turn: () => { tone('sawtooth', 700, 1500, .18, .09); tone('sawtooth', 900, 1900, .16, .07, .05); },
    clear: () => [60, 64, 67, 72, 76].forEach((m, i) => tone('square', hz(m), hz(m), .2, .09, i * .09)), sad: () => { tone('sawtooth', 220, 180, .25, .09); tone('sawtooth', 170, 110, .5, .09, .25); },
  };
  return { init, set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .02); }, play(k, ...a) { if (!on || !ac || ac.state !== 'running') return; const t = performance.now(); if (t - (last[k] || 0) < 35) return; last[k] = t; try { fx[k](...a); } catch (e) {} } };
})();
