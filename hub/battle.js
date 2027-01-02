// Катсцена «Великая щекотка»: рисует battle-plan.js на своём холсте поверх города и озвучивает. О сохранении не знает: в конце зовёт done.
// Battle.play({ band, calm, mute, onMute, done }): band ключи ополченцев, done(skipped) один раз. Battle.stop(): закрыть молча, без итога.
const Battle = (() => {
  const B = BattlePlan, { T } = B, TAU = Math.PI * 2, F = 'Rubik,system-ui,sans-serif', S = { on: false, play, stop, seek, ms: [], t: 0 };
  let el, cv, g, w, h, dpr, o, raf, was, back, clouds, sheetK, crew = [], snd, cap = 0, slow = 0, top = 0;

  // ---- бойцы: у каждого вида три готовых кадра, поэтому один боец это один drawImage ----
  const FR = {}, Q = 1.7;
  function sprite(k, i) { // i: 0 стоит, 1 и 2 шаг
    const key = k + i; if (FR[key]) return FR[key]; const c = FR[key] = document.createElement('canvas'); c.width = 72 * Q; c.height = 100 * Q; const g = c.getContext('2d'), [a, e, y, f] = k; g.scale(Q, Q); const up = [i === 1 ? 9 : 0, i === 2 ? 9 : 0];
    for (const s of [0, 1]) g.drawImage(TownView.PIC['f' + a + f + s], s ? 28 : 4, 76 - up[s], 30, 22); g.drawImage(TownView.PIC['m' + a + e + y], 0, 6 - (i ? 3 : 0), 72, 92); return c;
  }

  // ---- холст ----
  function size() { const r = cv.getBoundingClientRect(); w = r.width || innerWidth; h = r.height || innerHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cap = el.querySelector('.say').offsetHeight; top = el.querySelector('.tools').offsetHeight; }
  function cloud() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.scale(1, .5); const q = g.createRadialGradient(128, 128, 10, 128, 128, 126); q.addColorStop(0, '#f4effcff'); q.addColorStop(.5, '#f4effc99'); q.addColorStop(1, '#f4effc00'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return c; }
  const FUZZ = (() => { let d = 'M-20 200'; for (let x = -20, i = 0; x <= 1220; x += 24, i++) { const y = 70 + Math.sin(x / 190) * 34 + Math.sin(x / 71) * 9; d += `L${x} ${y}L${x + 14} ${y - 13 - i % 3 * 4}`; } return new Path2D(d + 'L1240 200Z'); })();

  function draw(t) {
    S.t = t; const calm = o.calm, c = B.camera(t), fog = B.fog(t), k0 = B.shake(t) * (calm ? 0 : 1), room = Math.max(120, h - cap - top - 16), z = Math.min(w / c.w, room / c.h), cx = c.x + Math.sin(t * 47) * 7 * k0, cy = c.y + Math.cos(t * 41) * 6 * k0, mid = top + 8 + room / 2;
    const X = x => (x - cx) * z + w / 2, Y = y => (y - cy) * z + mid, gy = Y(-96);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; const warm = B.at(t, T.turn, T.roll);
    g.fillStyle = back[0]; g.fillRect(0, 0, w, h); if (warm > 0) { g.globalAlpha = warm; g.fillStyle = back[1]; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    // дальние пушистые холмы и поле
    for (const [par, dy, col, s] of [[.25, 86, '#8fb9c9', 1.25], [.5, 48, '#79b89f', 1]]) { const q = s * Math.max(.7, z * .8), span = 1200 * q; let x = -((cx * par * z + 9e3 * q) % span); for (; x < w; x += span) { g.save(); g.translate(x, gy - dy * q - 60 * q); g.scale(q, q); g.fillStyle = col; g.fill(FUZZ); g.restore(); } }
    g.fillStyle = '#7ccb66'; g.fillRect(0, gy, w, h - gy); g.fillStyle = INK; g.fillRect(0, gy - 3, w, 4);
    g.strokeStyle = '#58ad55'; g.lineWidth = Math.max(2, 4 * z); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 150; i++) { const x = X(-1700 + i * 17.3 + B.rnd(i, 1) * 9), y = Y(-84 + B.rnd(i, 2) * 260); if (x < -20 || x > w + 20 || y > h) continue; g.moveTo(x - 6 * z, y - 9 * z); g.lineTo(x, y); g.lineTo(x + 6 * z, y - 11 * z); } g.stroke();
    // все по глубине
    const list = [], n = crew.length; for (let i = 0; i < n; i++) { const p = B.fighter(i, n, t), x = X(p.x); if (x < -60 * z || x > w + 60 * z) continue; p.k = crew[i]; p.i = i; list.push(p); } list.push({ y: 0, foe: true }); if (t < T.hit) list.push({ y: 74, boss: true }); if (t < 4.6 && !calm) list.push({ y: 60, sock: true });
    list.sort((a, b) => a.y - b.y); g.fillStyle = '#33253f3d'; g.beginPath(); for (const p of list) if (p.k) { const r = 21 * z * (1 - Math.min(.7, p.z / 200)); if (p.z > 60) continue; g.moveTo(X(p.x) + r, Y(p.y)); g.ellipse(X(p.x), Y(p.y), r, r * .36, 0, 0, TAU); } g.fill();
    for (const p of list) p.foe ? foe(t, X, Y, z) : p.boss ? boss(t, X, Y, z) : p.sock ? tumble(t, X, Y, z) : mon(p, t, X, Y, z);
    // пыль из-под ног
    if (t > T.run && t < 22) { g.fillStyle = '#f3e6bd'; for (let i = 0; i < 26; i++) { const a = (t * 1.6 + B.rnd(i, 3)) % 1, p = B.fighter(i * 3 % n, n, t - a * .35); if (!p.run) continue; g.globalAlpha = (1 - a) * .7; g.beginPath(); g.arc(X(p.x - 16 - a * 30), Y(p.y - a * 26), (7 + a * 17) * z, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    if (fog > .01) for (let i = 0; i < 11; i++) { const cw = w * (.75 + B.rnd(i, 4) * .5), drift = calm ? 0 : t * (12 + i * 3), x = ((B.rnd(i, 5) * (w + cw) + drift * (i % 2 ? 1 : -1) - cx * z * .3) % (w + cw) + w + cw) % (w + cw) - cw; g.globalAlpha = fog * (.42 + .3 * B.rnd(i, 6)); g.drawImage(clouds, x, gy - h * .22 + B.rnd(i, 7) * h * .55, cw, cw * .42); }
    g.globalAlpha = 1; shout(t, X, Y, z);
    if (!calm) for (const s of [0, T.foe, T.speech, T.last, T.roll, T.puff, T.thanks]) { const q = t - s; if (q >= 0 && q < .22) { g.globalAlpha = 1 - q / .22; g.fillStyle = back[0]; g.fillRect(0, 0, w, h); g.globalAlpha = 1; } }
  }
  function mon(p, t, X, Y, z) {
    const calm = o.calm, ph = t * 15 + p.seed * 20, run = p.run, still = t < T.run, breath = calm ? 0 : Math.sin(t * (p.tired ? 7 : 2.4) + p.seed * 9), hop = calm ? 0 : run ? Math.abs(Math.sin(ph)) * 13 : p.tick ? Math.abs(Math.sin(t * 11 + p.seed * 20)) * (p.z ? 5 : 12) : t > 41 ? Math.abs(Math.sin(t * 6 + p.seed * 9)) * 16 : 0;
    const lean = run ? .13 : p.tick && !calm ? Math.sin(t * 19 + p.seed * 30) * .17 : 0, sq = p.tired ? 1 + breath * .07 - .05 : 1 + breath * .014, s = z * .78, i = calm && !run ? 0 : run || p.tick ? 1 + (Math.sin(ph) > 0) : 0;
    g.save(); g.translate(X(p.x), Y(p.y - p.z - hop)); g.rotate(lean * p.dir); g.scale(s * p.dir * (2 - sq), s * sq); g.drawImage(sprite(p.k, i), -36, -95, 72, 100);
    if (p.tick) { g.strokeStyle = INK; g.lineWidth = 3; const a = calm ? 0 : Math.sin(t * 24 + p.seed * 9) * 4; g.beginPath(); g.moveTo(34, -52 + a); g.lineTo(42, -56 + a); g.moveTo(35, -44 - a); g.lineTo(44, -44 - a); g.moveTo(33, -36 + a); g.lineTo(41, -32 + a); g.stroke(); } // «тык-тык»
    if (still && p.i % 9 === 4 && !calm && Math.sin(t * 1.4 + p.seed * 9) > .3) { g.scale(p.dir, 1); g.fillStyle = '#7fd4ff'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(25, -76, 5, 0, TAU); g.fill(); g.stroke(); } g.restore();
  }
  function foe(t, X, Y, z) {
    const f = B.face(t), calm = o.calm, r = B.roll(t), sc = B.scene(t), laugh = t > 28.4 && t < T.puff, roar = t > 18.3 && t < 23, mood = BeastArt.mix(BeastArt.MOOD[f.from], BeastArt.MOOD[f.to], f.q), sit = B.ease(B.at(t, T.puff - .25, T.puff)), shiver = !calm && t > 25 && t < T.puff ? Math.sin(t * (laugh ? 24 : 38)) * (laugh ? .035 : .02) : 0;
    const wipe = B.ease(B.at(t, 37.9, 38.3)) * (1 - B.ease(B.at(t, 39.2, 39.6))), wave = B.ease(B.at(t, 41.3, 41.7)), L = [-176, -96], R = [176, -96], to = (a, b, q) => [B.lerp(a[0], b[0], q), B.lerp(a[1], b[1], q)], jig = calm ? 0 : Math.sin(t * 13) * 14;
    let al = L, ar = R; if (roar) { const q = B.ease(B.at(t, 18.3, 18.6)) * (1 - B.ease(B.at(t, 22.7, 23))); al = to(L, [-225, -330 + jig], q); ar = to(R, [225, -330 - jig], q); } if (laugh) { const q = B.ease(B.at(t, 28.4, 28.9)); al = to(L, [-118, -112 + jig], q); ar = to(R, [118, -108 - jig], q); }
    if (wipe) ar = to(R, [62 + (calm ? 0 : Math.sin(t * 9) * 12), -292], wipe); if (wave) ar = to(R, [220 + (calm ? 0 : Math.sin(t * 9) * 26), -330], wave);
    const br = calm ? 0 : Math.sin(t * (t > T.puff && t < T.thanks + .8 ? 7 : 2)), sq = 1 + br * (t > T.puff && t < T.thanks + .8 ? .035 : .012) + (roar && !calm ? Math.sin(t * 30) * .012 : 0), a = calm ? r.a * .18 : r.a;
    g.fillStyle = '#33253f44'; g.beginPath(); g.ellipse(X(r.x), Y(2), 190 * z, 34 * z, 0, 0, TAU); g.fill(); g.save(); g.translate(X(r.x), Y(-Math.abs(Math.sin(a)) * 34)); g.scale(z, z); g.translate(0, -170); g.rotate(a); g.translate(0, 170);
    const look = sc === 'foe' ? [-1, .2] : t > 23 && t < 25.3 ? [Math.sin(t * 5), .9] : t > T.thanks ? [Math.sin(t * .9) * .6, .5] : t < T.hit ? [-.7, .3] : [0, 0]; if (wipe > .5) mood.eye = Math.min(mood.eye, .1);
    BeastArt.draw(g, { f: mood, t, look, arms: [al, ar], sq, sit: Math.max(sit, 0), lean: shiver, still: calm }); g.restore();
  }
  // Валенок верхом на пылесосе. Хобот впереди, пылесос тоже боится
  function boss(t, X, Y, z) {
    const run = t > T.run ? (t - T.run) * 110 : 0, x = B.hero(t) + run, bob = o.calm ? 0 : Math.sin(t * 9) * (run ? 6 : 2.5), up = B.ease(B.at(t, 13.7, 15.4)); g.save(); g.translate(X(x), Y(74 + bob * .4)); g.scale(z, z); g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(0, 2, 62, 13, 0, 0, TAU); g.fill();
    const hose = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(44, -26); g.quadraticCurveTo(86, -86 + bob * 2, 96, -34); g.lineTo(104, -12); g.stroke(); }; hose(INK, 18); hose('#ffd15c', 10); g.fillStyle = '#e8472b'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(84, -14, 42, 14, 6); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-52, -46 + bob * .3, 102, 38, 19); g.fillStyle = '#ff5a5f'; g.fill(); g.stroke(); g.fillStyle = '#fff'; for (const e of [26, 40]) { g.beginPath(); g.arc(e, -30, 7, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(e + 2, -29, 3, 0, TAU); g.fill(); g.fillStyle = '#fff'; }
    g.fillStyle = '#2b2233'; for (const e of [-34, 30]) { g.beginPath(); g.arc(e, -7, 10, 0, TAU); g.fill(); } const s = 1.05; g.save(); g.translate(-10, -34 + bob); g.rotate((run ? .16 : Math.sin(t * 3) * .03 * !o.calm) - up * .1 * (run ? 0 : 1)); g.scale(s, s * (1 + up * .1 * (run ? 0 : 1))); CrashArt.mon(g, World.HEROES[1], { x: 0, y: 0 }); /* Валенок яркий, как везде, а не рядовой его вида */
    g.save(); g.translate(30, -46); g.rotate(-.5 - up * .9 + (o.calm ? 0 : Math.sin(t * 7) * .12)); g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(38, 0); g.stroke(); g.strokeStyle = '#c98a4b'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 3; g.fill(PLUME); g.stroke(PLUME); g.restore(); // перо вместо меча
    g.restore(); g.restore();
  }
  const PLUME = new Path2D('M34 0Q44 -20 66 -16L62 -8L78 -8L72 0L80 6L64 8L66 16Q46 18 34 0Z');
  function tumble(t, X, Y, z) { const x = -1560 + t * 330, p = TownView.PIC.sock; if (t > 2.4) return; g.save(); g.translate(X(x), Y(60 - Math.abs(Math.sin(t * 4)) * 40 - 14)); g.rotate(t * 6); g.drawImage(p, -24 * z, -19 * z, 48 * z, 38 * z); g.restore(); } // перекати-носок
  function shout(t, X, Y, z) {
    const c = B.cry(t); if (!c) return; const [text, a, b] = c, k = o.calm ? 1 : Math.min(1, (t - a) / .18) * Math.min(1, (b - t) / .15), big = Math.min(92, w * .17, h * .16), wob = o.calm ? 0 : Math.sin(t * 40) * 3; if (k < .06) return; const run = B.scene(t) === 'run', side = w / 2 - 200 * z; if (!run && side > 190) return FurText.shout(g, text, side / 2 + 8 + wob, h * .4, big * k, (side - 24) * k); // на широком экране крик сбоку, чтобы не закрыть морду
    const y = Math.max(top + big * .9, run ? Y(-250) : top + big * .9); FurText.shout(g, text, (run && w > h ? w * .34 : w / 2) + wob, y, big * k, w * .9 * k);
  }

  // ---- звук. Без него всё понятно: крики и реплики есть на экране ----
  function Sound(on) {
    let ac, out, buf, dead = false; const V = { on };
    const init = () => { if (ac || dead || !V.on) return; try { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .75; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.resume(); } catch (e) { ac = null; dead = true; } };
    const env = (at, a, len, v) => { const q = ac.createGain(), s = ac.currentTime + at; q.gain.setValueAtTime(.0001, s); q.gain.linearRampToValueAtTime(v, s + a); q.gain.setValueAtTime(v, s + Math.max(a, len * .6)); q.gain.exponentialRampToValueAtTime(.0001, s + len); q.connect(out); return q; };
    // Голос: пила через две форманты. f0 и f1 высота в начале и в конце, open: насколько открыт рот, wob: дрожь
    const voice = (at, f0, f1, len, vol, open = 1, wob = 0, a = .04) => { const s = ac.currentTime + at, q = env(at, a, len, vol), o1 = ac.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(f0, s); o1.frequency.exponentialRampToValueAtTime(f1, s + len); if (wob) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = wob; lg.gain.value = f0 * .09; l.connect(lg).connect(o1.frequency); l.start(s); l.stop(s + len); } for (const [fr, v] of [[450 + open * 350, 1], [1150 + open * 150, .5]]) { const b = ac.createBiquadFilter(), v1 = ac.createGain(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = 4; v1.gain.value = v * 2.2; o1.connect(b).connect(v1).connect(q); } o1.start(s); o1.stop(s + len + .02); };
    const noise = (at, type, fr, len, vol, a = .005) => { const s = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBiquadFilter(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = fr; n.connect(b).connect(env(at, a, len, vol)); n.start(s, Math.random()); n.stop(s + len + .02); };
    const thump = (at, v) => { const s = ac.currentTime + at, q = env(at, .004, .13, v), o1 = ac.createOscillator(); o1.frequency.setValueAtTime(120 + Math.random() * 40, s); o1.frequency.exponentialRampToValueAtTime(42, s + .12); o1.connect(q); o1.start(s); o1.stop(s + .14); };
    const ha = (at, f, v) => { noise(at, 'highpass', 2400, .05, v * .3); voice(at + .025, f * 1.12, f * .86, .14, v, 1, 0, .012); };
    const plan = [ // когда что звучит
      [0, () => noise(0, 'lowpass', 340, 4.4, .16, 1)], [2.6, () => voice(0, 62, 52, 1.7, .5, .1, 7, .4)], [4.6, () => noise(0, 'bandpass', 210, 9, .1, .5)],
      ...[4.9, 7.9, 10.8, 13.8].map(t => [t, () => { for (let i = 0; i < 9; i++) voice(i * .2 + (i % 3) * .03, 300 + (i * 5 % 4) * 45, 270 + (i * 7 % 4) * 40, .15, .16, i % 2, 0, .02); }]),
      [15.8, () => { for (let i = 0; i < 9; i++) voice(i * .03, 260 + i * 47, 300 + i * 52, 2.7, .1, 1, 5 + i % 3, .12); noise(0, 'bandpass', 1300, 2.6, .12, .2); }],
      [18.3, () => { voice(0, 96, 70, 2.3, .8, .9, 26, .08); voice(0, 64, 48, 2.3, .6, .6, 17, .08); noise(0, 'lowpass', 700, 2.2, .3, .1); }],
      [20.6, () => { for (let i = 0; i < 9; i++) thump(i * .07, .5); voice(.1, 90, 80, 2.3, .5, .8, 21, .1); }],
      [23.5, () => voice(0, 105, 190, .5, .5, .5, 0)], [25.3, () => voice(0, 120, 210, 1.5, .5, .9, 11, .1)], [27.0, () => { for (let i = 0; i < 4; i++) ha(i * .3, 250 + i * 14, .4); }],
      [28.6, () => { for (let i = 0; i < 9; i++) ha(i * .21, 210 - i % 4 * 14, .62); }], [30.8, () => { for (let i = 0; i < 17; i++) ha(i * .2, 180 - i % 5 * 11, .66); }],
      ...[34.8, 35.5, 36.2, 36.9].map(t => [t, () => noise(0, 'bandpass', 900, .38, .16, .14)]), [37.7, () => { for (let i = 0; i < 9; i++) voice(i * .28, 125 + (i * 3 % 4) * 12, 112, .22, .3, i % 2, 0, .03); }], [40.8, () => { for (let i = 0; i < 8; i++) voice(i * .28, 130 + (i * 3 % 4) * 14, 122, .22, .3, i % 2, 0, .03); }],
      [42.6, () => [392, 494, 587, 784].forEach((f, i) => { const s = ac.currentTime + i * .09, q = env(i * .09, .01, .5, .16), o1 = ac.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f; o1.connect(q); o1.start(s); o1.stop(s + .52); })] ];
    let step = 0;
    V.tick = (a, b) => { if (!V.on) return; init(); if (!ac) return; try { for (const [t, f] of plan) if (t >= a && t < b) f(); if (b > T.run && b < 21.2) { if (step < b) step = b; for (; step < b + .12; step += .06) { thump(step - b, .28 + Math.random() * .16); } } if (b > 21.2 && b < T.puff && Math.floor(b * 7) !== Math.floor(a * 7)) voice(0, 500 + Math.random() * 300, 640 + Math.random() * 300, .07, .06, 1, 0, .01); } catch (e) { console.error(e); V.on = false; } };
    V.set = v => { V.on = v; if (ac) out.gain.setTargetAtTime(v ? .75 : 0, ac.currentTime, .02); if (v) init(); }; V.hold = v => { try { v ? ac?.suspend() : ac?.resume(); } catch (e) {} }; V.end = () => { dead = true; if (!ac) return; const x = ac; ac = null; try { out.gain.setTargetAtTime(0, x.currentTime, .06); setTimeout(() => x.close(), 500); } catch (e) {} }; return V;
  }

  // ---- ход ----
  let said = null, drawn = -1;
  const WHO = { 'Валенок': 'valenok', 'Ужасий': 'beast' };
  // Лицо у подписи: говорит тот, кого видно. За всех отвечает первый ополченец
  function face(t) { if (!said || Math.abs(t - drawn) < .05) return; drawn = t; const c = el.querySelector('.say canvas'), who = WHO[said[0]] || crew[0]; Chat.face(c.getContext('2d'), { who, mood: who === 'beast' ? B.face(t).to : undefined }, { t, talk: !o.calm && t < said[3] - .6 && Math.floor(t * 7) % 2 === 0, calm: o.calm }); }
  function words(t) { const l = B.line(t); if (l === said) return face(t); said = l; drawn = -1; const p = el.querySelector('.say p'); p.className = l ? '' : 'none'; p.innerHTML = l ? `<b>${l[0]}</b>${l[1]}` : ''; el.querySelector('.say canvas').classList.toggle('none', !l); face(t); }
  function loop(now) {
    if (!S.on) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - was) / 1000); was = now; if (document.hidden) return; const a = S.t, b = a + dt, t0 = performance.now();
    if (b >= T.end) return finish(false); snd.tick(a, b); draw(b); words(b); S.ms.push(performance.now() - t0); slow = dt > .027 ? slow + 1 : Math.max(0, slow - 2); if (slow > 45 && dpr > 1) { slow = 0; dpr = Math.max(1, dpr - .5); size(); } // телефон не тянет: чуть меньше чёткость
  }
  function play(opts) {
    if (S.on) return; o = { calm: false, mute: false, ...opts }; S.on = true; S.t = 0; S.ms = []; said = null; slow = 0; crew = o.band.length ? o.band : ['0010']; dpr = Math.min(devicePixelRatio || 1, 2);
    el = document.createElement('section'); el.id = 'battle'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Великая щекотка');
    el.innerHTML = `<canvas aria-hidden="true"></canvas><div class="tools"><button type="button" data-snd></button><button type="button" data-skip>Пропустить</button></div><div class="say" role="status"><div><canvas class="none" width="440" height="440" aria-hidden="true"></canvas><p class="none"></p></div></div>`; CrashArt.load(); document.body.append(el); cv = el.querySelector(':scope > canvas'); g = cv.getContext('2d', { alpha: false }); clouds ||= cloud();
    const mute = () => { const b = el.querySelector('[data-snd]'); b.innerHTML = `<img src="${svgURL(ICON[o.mute ? '🔇' : '🔊'])}" alt="">`; b.setAttribute('aria-label', o.mute ? 'Включить звук' : 'Выключить звук'); }; snd = Sound(!o.mute); mute();
    el.onclick = e => { if (e.target.closest('[data-skip]')) finish(true); else if (e.target.closest('[data-snd]')) { o.mute = !o.mute; snd.set(!o.mute); mute(); o.onMute?.(o.mute); } };
    const G = (a, b, c) => { const q = g.createLinearGradient(0, 0, 0, innerHeight * .7); q.addColorStop(0, a); q.addColorStop(.6, b); q.addColorStop(1, c); return q; }; back = [G('#7f8fc4', '#b7c3e0', '#e6e2f0'), G('#74cdf0', '#bdeaf0', '#fff3cf')];
    for (const k of new Set(crew)) for (const i of [0, 1, 2]) sprite(k, i); size(); addEventListener('resize', size); document.addEventListener('visibilitychange', hush); addEventListener('keydown', key, true); el.querySelector('[data-skip]').focus({ preventScroll: true }); draw(0); was = performance.now(); raf = requestAnimationFrame(loop);
  }
  const hush = () => { was = performance.now(); snd?.hold(document.hidden); };
  function key(e) { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(true); } else if (e.code === 'Tab') { e.preventDefault(); const b = [...el.querySelectorAll('button')]; b[(b.indexOf(document.activeElement) + 1) % b.length].focus(); } }
  function stop() { if (!S.on) return false; S.on = false; cancelAnimationFrame(raf); snd.end(); removeEventListener('resize', size); document.removeEventListener('visibilitychange', hush); removeEventListener('keydown', key, true); el.remove(); for (const k in FR) delete FR[k]; return true; }
  function finish(skipped) { const f = o.done; if (stop()) f?.(skipped); }
  // Для проверок: показать миг t и замереть
  function seek(t) { cancelAnimationFrame(raf); S.t = t; draw(t); words(t); }
  S.go = () => { was = performance.now(); raf = requestAnimationFrame(loop); };
  return S;
})();
