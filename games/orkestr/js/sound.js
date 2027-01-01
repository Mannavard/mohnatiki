// Звук оркестра: всё синтезируется на лету. Часы игры это часы AudioContext. Если их нет или они встали, идём по обычным.
const Snd = (() => {
  let ac, out, noiseBuf, on = true, fake = null, seen = -1, seenAt = 0, timer, sheet, t0 = 0, next = 0;
  const hz = m => 440 * 2 ** ((m - 69) / 12), perf = () => performance.now() / 1000;
  function init() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); out = ac.createGain(); out.gain.value = on ? .8 : 0;
        const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (!fake && ac.state !== 'running') ac.resume().catch(() => {}); seen = -1; seenAt = perf();
    } catch (e) { if (!fake) fake = { t: 0, p: perf(), run: true }; }
  }
  // Который час по звуку. Часы стоят дольше 0,7 с (нет устройства, браузер не дал): переходим на обычные, играть можно по картинке
  function time() {
    if (fake) return fake.t + (fake.run ? perf() - fake.p : 0);
    const t = ac.currentTime; if (t !== seen) { seen = t; seenAt = perf(); } else if (perf() - seenAt > .7) { fake = { t, p: perf(), run: true }; }
    return t;
  }
  const alive = () => !!fake || (ac && ac.state === 'running' && ac.currentTime > 0);
  function hold(stop) { // пауза: часы замирают вместе с уже назначенными звуками
    if (fake) { if (stop) { fake.t = time(); fake.run = false; } else { fake.p = perf(); fake.run = true; } return; }
    try { stop ? ac.suspend() : ac.resume(); } catch (e) {} seen = -1; seenAt = perf();
  }
  const auto = () => { const l = ac && on ? ac.outputLatency || ac.baseLatency || 0 : 0; return Math.min(.3, l); };

  function tone(type, f0, f1, len, vol, at, o = {}) {
    if (!ac || fake) return; const t = Math.max(at, ac.currentTime), s = ac.createOscillator(), v = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol, t + (o.a || .008)); if (o.hold) v.gain.setValueAtTime(vol, t + len * .7); v.gain.exponentialRampToValueAtTime(.0008, t + len);
    let end = v; if (o.nose) { const q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = o.nose; q.Q.value = 1.6; v.connect(q); end = q; }
    s.connect(v); end.connect(out); s.start(t); s.stop(t + len + .02); return { s, v, t };
  }
  function noise(f, len, vol, at) { if (!ac || fake) return; const t = Math.max(at, ac.currentTime), n = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = noiseBuf; q.type = 'bandpass'; q.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(q).connect(v).connect(out); n.start(t, Math.random() * .5); n.stop(t + len); }

  // Аккомпанемент: туба, «пам-пам», хлопки. Партию носов играет сам игрок
  function eighth(i, at) {
    const bar = i >> 3, k = i % 8, S = sheet; if (bar === 0) { if (k % 2 === 0) { tone('square', k ? 880 : 1320, k ? 880 : 1320, .06, .12, at); noise(5000, .04, .15, at); } return; }
    const deg = S.chords[bar - 1]; if (deg === undefined) return; const note = d => S.root + S.scale[d % 7] + 12 * Math.floor(d / 7);
    if (k % 4 === 0) { const b = note(deg + (k ? 4 : 0)) - 24; tone('triangle', hz(b), hz(b) * .985, .3, .5, at); tone('sine', 120, 45, .12, .45, at); }
    if (k % 4 === 2) { for (const d of [0, 2, 4]) tone('square', hz(note(deg + d)), hz(note(deg + d)), .09, .03, at, { nose: 900 }); noise(1700, .09, .22, at); }
    if (k % 2) noise(8000, .03, .07, at);
  }
  function pump() { if (!sheet || document.hidden) return; const now = time(); while (t0 + next * sheet.step < now + .25 && next < sheet.song.bars * 8) { const at = t0 + next * sheet.step; if (at > now - .05) eighth(next, at); next++; } }
  function play(s, lead) { init(); sheet = s; next = 0; t0 = time() + lead; clearInterval(timer); timer = setInterval(pump, 40); return t0; }
  function stop() { sheet = null; clearInterval(timer); cut(); }

  // Носы. Кисель тянет и булькает, Валенок отрывисто топает, Глазунья дудит на два голоса
  let long = null;
  function cut() { if (!long) return; const { s, v, l } = long; long = null; try { const t = ac.currentTime; v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, .03); s.stop(t + .2); l.stop(t + .2); } catch (e) {} }
  const say = {
    slurp(n) { if (!ac || fake) return; cut(); const t = ac.currentTime, h = tone('sawtooth', hz(n.p) * .8, hz(n.p), .12, .3, t, { nose: 520 }), l = ac.createOscillator(), d = ac.createGain(); if (!h) return;
      const s = ac.createOscillator(), v = ac.createGain(), q = ac.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.setValueAtTime(hz(n.p) * .86, t); s.frequency.exponentialRampToValueAtTime(hz(n.p), t + .09); l.frequency.value = 9; d.gain.value = hz(n.p) * .035; l.connect(d).connect(s.frequency); q.type = 'lowpass'; q.frequency.setValueAtTime(500, t); q.frequency.linearRampToValueAtTime(1500, t + n.len);
      v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(.3, t + .03); s.connect(q).connect(v).connect(out); s.start(t); l.start(t); s.stop(t + n.len + .6); l.stop(t + n.len + .6); long = { s, v, l }; },
    slurped(n) { cut(); tone('sine', 400, 1100, .09, .25, ac?.currentTime); },
    bite() { cut(); tone('sine', 700, 260, .1, .22, ac?.currentTime); },
    v(n) { const t = ac?.currentTime; tone('sawtooth', hz(n.p + 12) * .97, hz(n.p + 12), .17, .42, t, { nose: 1250 }); tone('square', hz(n.p), hz(n.p), .12, .1, t); noise(260, .06, .35, t); },
    g(n) { const t = ac?.currentTime; for (const d of [0, 7]) tone('sawtooth', hz(n.p + d) * .95, hz(n.p + d), .34, .34, t, { nose: 1700, hold: true }); tone('triangle', hz(n.p + 12), hz(n.p + 12), .3, .12, t); },
    miss() { tone('sawtooth', 210, 90, .22, .2, ac?.currentTime, { nose: 420 }); },
    sneeze() { const t = ac?.currentTime; tone('sine', 420, 760, .1, .14, t); noise(2600, .22, .4, t + .1); },
    blow() { tone('triangle', 330, 240, .1, .16, ac?.currentTime, { nose: 500 }); },
    heat() { const t = ac?.currentTime; noise(3000, .5, .22, t); [0, 4, 7].forEach((d, i) => tone('triangle', hz(76 + d), hz(76 + d), .13, .1, t + i * .06)); },
    end() { const t = ac?.currentTime; for (let i = 0; i < 26; i++) noise(1200 + Math.random() * 2200, .05, .22, t + Math.random() * 1.3); },
    click(at) { tone('square', 1000, 1000, .05, .2, at); },
  };
  return { init, time, alive, hold, auto, play, stop, say, set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .02); } };
})();
