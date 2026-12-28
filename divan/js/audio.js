// Все звуки синтезируются на лету. На Flutter проще записать их в файлы и играть через audioplayers/flame_audio.
const Snd = (() => {
  let ac, bus, mus, on = true, nextT = 0, step = 0, noiseBuf;
  function init() { if (!on) return; try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = .8; bus.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .5; mus.connect(bus);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; setInterval(pump, 50); } if (ac.state !== 'running') ac.resume(); } catch (e) {} }
  function osc(type, f0, f1, len, vol, at = 0, out = bus) { if (!on || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(t); o.stop(t + len); }
  function noise(f, len, vol, at = 0, out = bus) { if (!on || !ac) return; const t = ac.currentTime + at, n = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = noiseBuf; q.type = 'bandpass'; q.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(q).connect(v).connect(out); n.start(t, Math.random() * .5); n.stop(t + len); }
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  // полька для тубы и расстроенного пианино
  const BASS = [45, 52, 45, 52, 50, 57, 50, 57, 52, 47, 52, 47, 45, 52, 45, 40], LEAD = [69, 0, 72, 71, 69, 0, 64, 0, 74, 0, 77, 76, 74, 0, 69, 0, 71, 71, 0, 68, 71, 0, 76, 74, 72, 71, 69, 68, 69, 0, 57, 0];
  function pump() { if (!on || document.hidden || ac.state !== 'running') return; if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .2) { const at = nextT - ac.currentTime, i = step % 32; if (i % 2 === 0) osc('triangle', hz(BASS[i / 2]), hz(BASS[i / 2]) * .97, .2, .34, at, mus); else { osc('square', hz(BASS[i >> 1] + 12), hz(BASS[i >> 1] + 12), .06, .035, at, mus); noise(6000, .04, .05, at, mus); }
      if (LEAD[i] && (step >> 5) % 4 !== 3) osc('square', hz(LEAD[i]) * 1.004, hz(LEAD[i]) * .996, .13, .05, at, mus); nextT += .155; step++; } }
  const fx = {
    pull: p => osc('triangle', 90 + p * 160, 100 + p * 180, .05, .12), launch: () => { osc('sawtooth', 120, 900, .35, .2); noise(900, .4, .3); }, bump: v => { osc('sine', 150, 45, .18, Math.min(.5, v / 70)); noise(300, .12, .25); },
    boost: () => { for (let i = 0; i < 6; i++) osc('sawtooth', 95 + Math.random() * 50, 60, .07, .22, i * .055); noise(500, .35, .25); }, sock: n => osc('triangle', 620 * 2 ** (n % 12 / 12), 700 * 2 ** (n % 12 / 12), .09, .13), stray: () => [0, 4, 7, 12].forEach((s, i) => osc('square', hz(76 + s), hz(77 + s), .1, .07, i * .06)),
    banana: () => osc('sine', 1500, 260, .4, .22), bath: () => { for (let i = 0; i < 5; i++) osc('sine', 280 + i * 60, 700 + i * 90, .09, .18, i * .05); }, slipper: () => { noise(1800, .09, .7); osc('sine', 320, 80, .16, .35); }, trumpet: () => [[58, 0], [62, .1], [65, .2]].forEach(([m, t]) => osc('sawtooth', hz(m), hz(m) * 1.01, .22, .16, t)),
    volcano: () => { noise(220, .7, .6); osc('sine', 70, 220, .5, .4); }, cactus: () => { osc('sawtooth', 700, 1500, .1, .15); osc('sawtooth', 1400, 500, .3, .15, .1); }, cheese: () => osc('triangle', 260, 1040, .5, .22), ufo: () => { osc('sine', 700, 1300, .22, .2); osc('sine', 1300, 600, .3, .2, .2); say('Внучок! Покушай!'); },
    paws: () => { osc('square', 500, 900, .1, .1); osc('square', 600, 1100, .12, .1, .12); }, end: () => { osc('sawtooth', hz(57), hz(56), .3, .1); osc('sawtooth', hz(54), hz(49), .7, .1, .3); }, win: () => [60, 64, 67, 72, 67, 72, 76, 79].forEach((m, i) => osc('square', hz(m), hz(m), .22, .1, i * .13)), buy: () => { osc('square', 880, 880, .07, .08); osc('square', 1320, 1320, .14, .08, .07); }, tap: () => osc('triangle', 500, 380, .05, .1),
  };
  let said = 0; function say(t) { if (Date.now() - said < 6000) return; said = Date.now(); try { const u = new SpeechSynthesisUtterance(t); u.lang = 'ru-RU'; u.pitch = 1.7; u.rate = 1.25; u.volume = .7; speechSynthesis.speak(u); } catch (e) {} }
  return { init, play(k, ...a) { if (on && ac && fx[k]) try { fx[k](...a); } catch (e) {} }, set(v) { on = v; try { if (v) init(); else { ac && ac.suspend(); speechSynthesis.cancel(); } } catch (e) {} } };
})();
