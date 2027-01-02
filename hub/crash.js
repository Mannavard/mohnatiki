// Проигрыватель сцен города: короткие разговоры (tales-view.js), находка корабля (find.js) и отлёт (sail.js). Свой холст поверх города, звук, перелистывание. О сохранении не знает: в конце зовёт done. Начало игры играет start.js.
// Crash.play({ reel, view, home, calm, mute, onMute, short, from, done }). reel: { plan, label, scenes, sounds, say, open, before, hide, end, close }, from: с какой секунды начать. Crash.on значит «идёт сцена». Crash.kit: холст, камера и рубка для сцен.
// Реплики: plan.CUES говорит, какая и когда, слова берутся из say(key) сцены (lines.js), показывает их общая панель через speech.js. Пока реплику читают, время сцены доходит до hold и стоит, а всё живое дышит по часам S.live. Нажатие листает, сама она уходит не раньше Say.auto.
// short: пересмотр, долгое нажатие закрывает сразу, без названия. done(skipped) один раз. Crash.stop(): закрыть молча.
const Crash = (() => {
  const A = CrashArt, { ease, at, lerp, clamp, back: pop, rnd } = CrashPlan, TAU = Math.PI * 2, HOLD = 700, TAP = 420; // мс: сколько держать, чтобы пропустить всё, и сколько длится нажатие
  const IDS = ['kisel', 'valenok', 'glaz'];
  const S = { on: false, t: 0, live: 0, say: null, heads: {}, ms: [], play, stop, seek, go, line }; let el, cv, g, w, h, dpr, o, raf, was, snd, slow = 0, cam = null, press = null, rate = 1, sky = null, stars = null, reel = null, talk = null, cue = null, li = 0, rush = 0, alone = true; // talk: облачко, cue: какая реплика на экране, li: следующая по счёту, rush: догоняем её конец, alone: игрок листает пальцем, а не клавишами: реплика может уйти сама

  // ---- холст и камера ----
  function size() { lay = null; const r = cv.getBoundingClientRect(); w = r.width || innerWidth; h = r.height || innerHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); sky = null; }
  // Кадр: середина x, y и что должно влезть. foot: на какой доле высоты держать y, если экран высокий
  function shot(c, calmShake = 0, foot = .5) { const z = Math.min(w / c.w, h / c.h), k = o.calm ? 0 : calmShake; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(w / 2 + Math.sin(S.live * 47) * k * z, h * foot + Math.cos(S.live * 41) * k * .8 * z); g.scale(z, z); g.translate(-c.x, -c.y); return z; }
  const flat = () => g.setTransform(dpr, 0, 0, dpr, 0, 0), grad = (...c) => { const q = g.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  function space(dx = 0, dy = 0) {
    sky ||= { space: grad('#1d1740', '#33265f', '#4b3a86'), pink: grad('#6f4fb0', '#c86fc0', '#ff9fc0', '#ffd9b0') }; flat(); g.fillStyle = sky.space; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const d = .3 + rnd(i, 3) * .7, x = ((rnd(i, 1) * w * 1.1 + dx * d) % (w * 1.1) + w * 1.1) % (w * 1.1), y = ((rnd(i, 2) * h * 1.1 + dy * d) % (h * 1.1) + h * 1.1) % (h * 1.1), r = .8 + d * 1.6; g.fillStyle = i % 7 ? '#fff6d8' : '#ffd1ea'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
  const wob = k => o.calm ? 0 : Math.sin(S.live * k); // всё, что само качается, в спокойном варианте стоит

  // ---- кто говорит ----
  // Запомнить, где на экране макушка: туда смотрит хвостик облачка. side: облачко под ним. lim: правее этого места облачку нельзя, считая от середины экрана
  function mark(id, x, y, side, lim) { const m = g.getTransform(); S.heads[id] = { x: (m.a * x + m.c * y + m.e) / dpr, y: (m.b * x + m.d * y + m.f) / dpr, side, lim: lim === undefined ? undefined : w / 2 + lim }; }
  const FACES = { calm: {}, warm: { mouth: 'smile', brow: .15 }, wow: { brow: 1 }, firm: { brow: 0 }, sly: { mouth: 'smile', brow: .5 }, sleepy: { open: .45 } }, speaks = id => S.say?.who === id, chat = () => !o.calm && S.say && S.say.age < S.say.talk; // chat: губы ещё двигаются
  function human(id, p) { // человек с репликой: лицо из таблицы, губы шевелятся
    if (speaks(id)) { const f = FACES[S.say.face] || {}; p = { ...p, ...f, mouth: chat() && Math.sin(S.live * 15) > 0 ? 'o' : f.mouth || 'flat', nod: (p.nod || 0) + (chat() ? Math.sin(S.live * 5) * .035 : 0) }; } A.man(g, id, p); const k = p.k || 1; mark(id, p.x + (p.lean || 0) * 120 * k, p.y + (A.MEN[id].head - (p.dome === null || p.dome === undefined ? 32 : 41)) * k);
  }
  function pet(i, p, ground = p.y) { // мохнатик с репликой: подпрыгивает на каждом слове
    const id = IDS[i]; if (speaks(id) && chat()) { const q = Math.sin(S.live * 13); p = { ...p, sq: (p.sq ?? 1) + q * .035, rot: (p.rot || 0) + Math.sin(S.live * 6.5) * .05 }; } A.mon(g, World.HEROES[i], { ...p, ...(speaks(id) && S.say.face === 'sleepy' ? { open: .5 } : {}) }); mark(id, p.x, ground - 92 * (p.k || 1));
  }
  function extra(id, key, p) { const q = speaks(id) && chat() ? Math.sin(S.live * 13) : 0; A.folk(g, key, { ...p, sq: (p.sq ?? 1) + q * .035, rot: q * .05 }); mark(id, p.x, p.y - 92 * (p.k || 1)); } // любой другой житель

  // ---- рубка: её показывает последний отлёт ----
  function room(t, tilt) {
    const z = shot({ x: 10, y: 0, w: 470, h: 262 }, 0, h > w ? .66 : .9); g.rotate(tilt); // tilt: наклон. За стеклом своя картинка поверх
    g.fillStyle = '#dfe7f5'; g.fillRect(-1400, -1600, 2800, 1700); g.fillStyle = '#cad5ea'; for (const x of [-700, -460, 480, 720]) g.fillRect(x, -1600, 12, 1600);
    // лобовое стекло: там звёзды и планета, куда все летят
    g.fillStyle = '#271d52'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-226, -620, 472, 590, 46); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff6d8'; for (let i = 0; i < 44; i++) { g.beginPath(); g.arc(-226 + rnd(i, 4) * 472, -620 + rnd(i, 5) * 600, 1.4 + rnd(i, 6) * 1.9, 0, TAU); g.fill(); } A.planet(g, 150, -440 - tilt * 300, 88, S.t); g.restore(); g.lineWidth = 14; g.strokeStyle = '#f4f8ff'; g.beginPath(); g.roundRect(-226, -620, 472, 590, 46); g.stroke(); g.lineWidth = 4.5; g.strokeStyle = INK; for (const d of [-8, 8]) { g.beginPath(); g.roundRect(-226 - d, -620 - d, 472 + 2 * d, 590 + 2 * d, 46 + d); g.stroke(); }
    // пульт
    g.fillStyle = '#8fa3cf'; g.beginPath(); g.roundRect(-262, -52, 544, 60, 12); g.fill(); g.stroke(); for (let i = 0; i < 17; i++) { g.fillStyle = ['#7fe0c8', '#ffd23f', '#fffaf0'][i % 3]; g.beginPath(); g.arc(-240 + i * 31, -30, 6, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke(); }
    // под полом спят остальные: видно, за кого отвечает кнопка
    g.fillStyle = '#f4f8ff'; g.fillRect(-1400, 8, 2800, 1400); g.fillStyle = '#2f9fa6'; g.fillRect(-1400, 14, 2800, 9); g.lineWidth = 5; g.beginPath(); g.moveTo(-1400, 8); g.lineTo(1400, 8); g.stroke();
    for (let r = 0; r < 4; r++) for (let i = -8; i < 9; i++) A.sleeper(g, 10 + i * 78, 72 + r * 82, 30, i + 40 + r * 3); return z;
  }
  // ---- на карте города ----
  const mapX = x => (x - cam.x) * cam.z + w / 2, mapY = y => (y - cam.y) * cam.z + h / 2, toMap = () => { flat(); g.translate(w / 2, h / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y); };
  function aim(c, shake = 0, end = null, q = 0) { // камера города: держим в пределах ковра, он растёт вместе с островами
    let z = Math.min(w / c.w, h / c.h), { x, y } = c; if (end) { const e = ease(q); z = z * (end.z / z) ** e; x = lerp(x, end.x, e); y = lerp(y, end.y, e); } const [top, low] = o.view.rug; z = Math.max(z, w / TOWN.CFG.W, h / (low - top)); const a = w / 2 / z, b = h / 2 / z, k = o.calm ? 0 : shake;
    cam = { x: clamp(x, a, TOWN.CFG.W - a) + Math.sin(S.t * 47) * k, y: clamp(y, top + b, Math.max(low, end?.low ? lerp(low, end.low, ease(q)) : 0) - b) + Math.cos(S.t * 41) * k, z }; Object.assign(o.view.cam, cam);
  }
  function dust(q) { // пыль с ковра закрывает весь экран и оседает
    if (q <= 0 || q >= 1) return; flat(); const cx = mapX(TOWN.WRECK.x), cy = mapY(TOWN.WRECK.y - 30), far = Math.hypot(w, h), B = [], nx = Math.ceil(w / 92) + 1, ny = Math.ceil(h / 92) + 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + (j % 2) * .5 + rnd(i * 7 + j, 1) * .4 - .2) * 92 - 20, y = (j + rnd(j * 5 + i, 3) * .4 - .2) * 92, d = Math.hypot(x - cx, y - cy) / far, k = pop(at(q, d * .2, d * .2 + .14)) * (1 - ease(at(q, .36 + (1 - d) * .3 + rnd(i + j * 20, 2) * .12, .74 + (1 - d) * .24))); if (k > .02) B.push([x, y - q * 40, (82 + rnd(i, j) * 30) * k, (i + j) % 3]); }
    g.fillStyle = INK; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r + 4, y); g.arc(x, y, r + 4, 0, TAU); } g.fill(); g.fillStyle = '#e4d8f6'; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); g.fillStyle = '#eadffa'; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r * .24, y - r * .34); g.arc(x - r * .18, y - r * .34, r * .42, 0, TAU); } g.fill();
  }
  function letters(text, s, out) {
    if (s < 0) return; flat(); const one = text.length < 2, fit = (text, px) => { const L = FurText.cells(text); return Math.min(px, (one && w > h ? w - 230 : w * .9) / 1.34 / (L.at(-1).x - L[0].x + 1)); }, big = fit(text[0], Math.min(h * .115, 120) * (one ? .8 : 1)), sub = one ? 0 : fit(text[1], big * .62), wide = w > h, y0 = h - (wide ? 14 : one ? 142 : 92) - sub * .62, rows = one ? [[text[0], big, y0 - big * .6]] : [[text[0], big, y0 - sub * .62 - big * .68], [text[1], sub, y0]]; let n = 0;
    for (const [line, px, y] of rows) { const L = FurText.cells(line); for (const { c, x } of L) { const i = n++, q = o.calm ? 1 : pop(at(s, i * .035, i * .035 + .28)), f = o.calm ? 0 : Math.max(0, out - .12 - (i * 7 % 5) * .05); if (q <= 0) continue; const Y = y + f * f * 1500 - f * 240; if (Y > h + px || o.calm && out > 0) continue; g.save(); g.translate(w * (wide && !one && h < 560 ? .66 : .5) + x * px * 1.34, Y); g.rotate((i % 2 ? 1 : -1) * (.05 + f * 2.2)); g.scale(q, q); FurText.shout(g, c, 0, 0, px); g.restore(); } }
  }
  function draw(t) { S.t = t; const R = reel.plan, q = o.calm ? R.still(t) : t, k = R.scene(q); S.t = q; if (o.calm) S.live = q; S.heads = {}; S.say = cue && { key: cue.key, who: talk.row.who, face: talk.row.face, age: talk.age, talk: Math.max(.5, Say.after(talk.row.text).length / 17), share: talk.share, wild: talk.wild }; reel.before?.(k); reel.scenes[k](q - R.T[k], q); S.t = t; const bare = reel.hide(k, q); if (bare !== S.bare) document.documentElement.classList.toggle('crashing', S.bare = bare); } // кнопки города появляются на месте осыпавшегося названия

  function Sound(on, sounds) {
    let ac, out, buf, dead = false; const V = { on, get live() { return !!ac && ac.state === 'running'; } };
    const may = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : false; // до касания браузер звук не даёт: не просим и не шумим в консоли
    const init = () => { if (ac || dead || !V.on || !may()) return; try { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.onstatechange = () => V.change?.(); ac.resume(); } catch (e) { ac = null; dead = true; } };
    const env = (s, a, len, v) => { const q = ac.createGain(); q.gain.setValueAtTime(.0001, s); q.gain.linearRampToValueAtTime(v, s + a); q.gain.exponentialRampToValueAtTime(.0001, s + len); q.connect(out); return q; };
    const tone = (f0, f1, len, v, type = 'triangle', d = 0, a = .012) => { const s = ac.currentTime + d, n = ac.createOscillator(); n.type = type; n.frequency.setValueAtTime(f0, s); n.frequency.exponentialRampToValueAtTime(f1, s + len); n.connect(env(s, a, len, v)); n.start(s); n.stop(s + len + .02); };
    const noise = (fr, len, v, type = 'lowpass', d = 0, a = .01) => { const s = ac.currentTime + d, n = ac.createBufferSource(), b = ac.createBiquadFilter(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = fr; n.connect(b).connect(env(s, a, len, v)); n.start(s, Math.random()); n.stop(s + len + .02); };
    const bell = (f, d = 0, v = .14) => { tone(f, f * .995, .7, v, 'sine', d, .004); tone(f * 2.76, f * 2.7, .25, v * .35, 'sine', d, .004); }, pif = (v = .5, f = 520) => { noise(900, .22, v, 'bandpass'); tone(f, f * 2.3, .13, v * .5, 'sine'); tone(150, 60, .18, v * .7, 'sine'); }, boing = (d = 0) => { tone(180, 430, .2, .25, 'sine', d); tone(430, 240, .22, .18, 'sine', d + .18); }, hum = n => { for (const f of [130.8, 164.8, 196]) tone(f, f, n, .06, 'triangle', 0, .25); }, plan = sounds({ tone, noise, bell, pif, boing, hum });
    V.tick = (a, b) => { if (!V.on) return; init(); if (!ac) return; try { for (const [t, f] of plan) if (t >= a && t < b) f(); } catch (e) { console.error(e); V.on = false; } };
    V.say = f => { if (!V.on) return; init(); if (!ac) return; try { f({ tone, noise, bell, pif, boing }); } catch (e) { console.error(e); V.on = false; } }; V.set = v => { V.on = v; if (v) init(); if (ac) out.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .02); }; V.hold = v => { try { v ? ac?.suspend() : ac?.resume(); } catch (e) {} }; V.cut = () => { if (!ac) return; const old = out; out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination); old.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => old.disconnect(), 300); }; // пропустили кадр: его звуки не тянутся в следующий
    V.end = () => { dead = true; if (!ac) return; const x = ac; ac = null; try { out.gain.setTargetAtTime(0, x.currentTime, .12); setTimeout(() => x.close(), 700); } catch (e) {} }; return V;
  }

  // ---- реплики ----
  const cues = () => reel.plan.CUES || [];
  const voice = row => snd.say(({ tone }) => { const f = { kisel: 300, valenok: 190, glaz: 430, guest: 360, beast: 90, slick: SLICK.VOICE[0] }[row.who] || MONSTER.of(row.who)?.voice?.[0] || 300, mad = talk.wild > .5, n = Math.min(7, Math.ceil(Say.after(row.text).length / 7)); for (let i = 0; i < n; i++) { const q = f * (1 + .22 * rnd(i, row.key.length)); tone(q, q * (mad ? .7 + rnd(i, 9) * .9 : 1.05), mad ? .11 : .09, .09, mad ? 'triangle' : 'sine', i * .12); } }); // голос это несколько ровных нот, у мохнатика они кувыркаются
  function speak(c) { cue = c; rush = 0; const row = reel.say(c.key); talk.open(row, { wild: c.wild, name: LINES.names[row.who] }); voice(row); }
  function hush1() { if (!cue) return; talk.shut(); rush = (talk.turned || !cue.stay ? cue.stay || cue.hold : cue.hold); cue = null; S.say = null; }
  const skipTo = t => { talk.shut(); cue = null; S.say = null; rush = 0; li = cues().findIndex(c => c.at >= t - .001); if (li < 0) li = 1e9; }; // прыгнули по времени: какая реплика следующая
  function around() { const r = el.querySelector('[data-snd]').getBoundingClientRect(); return { w, h, top: 0, left: r.right + 8 }; }
  // Время сцены через dt: реплика держит его у hold, после подмены слова отпускает до stay
  function tick(dt) {
    const a = S.t; if (cue) { const cap = talk.turned && cue.stay ? cue.stay : cue.hold; if (alone && talk.age >= Say.auto(talk.row.text)) { hush1(); return tick(dt); } return Math.max(a, Math.min(cap, a + dt * rate)); }
    const b = a + dt * rate * (a < rush ? 4 : 1), c = cues()[li]; if (c && b >= c.at) { li++; speak(c); return Math.max(a, c.at); } return b;
  }
  const point = dt => { if (cue) talk.step(dt, S.heads[talk.row.who] || { x: w / 2, y: h * .5 }, lay ||= around()); }; let lay = null;

  // ---- ход и пропуск: нажал, дальше; держишь, кольцо заполнилось, конец ----
  const SKIP = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="rim" cx="32" cy="32" r="27"/><circle class="run" cx="32" cy="32" r="27" pathLength="100"/><path class="one" d="M22 20L38 32L22 44ZM43 20V44"/><path class="all" d="M14 21L28 32L14 43ZM30 21L44 32L30 43ZM50 21V43"/></svg>`;
  function jump(t) { snd.cut(); skipTo(t); S.t = t; draw(t); }
  function one() { if (cue) { if (!talk.hurry()) { hush1(); if (S.t >= rush && cues()[li]?.at - S.t < .35) S.t = cues()[li].at; /* следующая уже рядом: без паузы */ } return; } const t = reel.plan.next(S.t); if (t >= reel.plan.T.end) return finish(true); jump(t); }
  function all() { const { title } = reel.plan; if (o.short || S.t >= title) return finish(true); rate = 1.5; jump(title + .25); } // в первый раз название всё-таки покажем, но быстро
  function down(e) { if (e.button || e.target.closest?.('[data-snd]')) return; e.preventDefault(); release(); press = { id: e.pointerId, at: e.timeStamp }; const mine = press; el.classList.remove('demo'); el.classList.add('hold'); const r = el.querySelector('.ring'); r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; press.timer = setTimeout(() => requestAnimationFrame(() => { if (press === mine) { release(); all(); } }), HOLD); /* кадр ждём, чтобы на медленном телефоне уже поднятый палец не сошёл за долгое нажатие */ }
  function release() { if (!press) return; clearTimeout(press.timer); press = null; el.classList.remove('hold'); }
  function lift(e) { if (!press || e.pointerId !== press.id) return; const quick = e.timeStamp - press.at < TAP; release(); if (quick && e.type === 'pointerup') one(); }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Shift|Control|Alt|Meta|AltGraph|CapsLock)$/.test(e.key)) return; e.stopImmediatePropagation(); const b = [...el.querySelectorAll('button')];
    if (e.code === 'Tab') { e.preventDefault(); b[(b.indexOf(document.activeElement) + 1) % b.length].focus(); } else if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) all(); } else if (['Space', 'Enter', 'ArrowRight'].includes(e.code) && !(document.activeElement?.matches('[data-snd]') && e.code !== 'ArrowRight')) { e.preventDefault(); alone = false; /* листает сам: торопить не будем */ if (e.repeat) { if (!press && !S.held) { S.held = true; all(); } } else { S.held = false; one(); } }
  }
  function speaker() { const b = el.querySelector('[data-snd]'), on = snd.on && (snd.live || navigator.userActivation?.hasBeenActive); b.innerHTML = `<img src="${svgURL(ICON[on ? '🔊' : '🔇'])}" alt="">`; b.setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук'); b.classList.toggle('no', !on); S.loud = on; }
  function loop(now) {
    if (!S.on) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, Math.max(0, (now - was) / 1000)); was = now; if (document.hidden) return; if (!o.calm) S.live += dt; const a = S.t, b = tick(dt), t0 = performance.now(); if (b >= reel.plan.T.end && !cue) return finish(false);
    snd.tick(a, b); o.view.step(Math.min(.05, dt)); draw(b); point(dt); S.ms.push(performance.now() - t0); S.gaps.push(dt * 1000); if (S.loud !== (snd.on && (snd.live || !!navigator.userActivation?.hasBeenActive))) speaker(); slow = dt > .027 ? slow + 1 : Math.max(0, slow - 2); if (slow > 40 && dpr > 1) { slow = 0; dpr = Math.max(1, dpr - .5); size(); }
  }
  function play(opts) {
    if (S.on || !opts.reel) return false; o = { calm: false, mute: false, short: false, home: false, ...opts }; reel = o.reel; const t0 = o.from || 0; Object.assign(S, { on: true, t: t0, live: t0, say: null, heads: {}, ms: [], gaps: [], held: false, bare: null }); slow = 0; rate = 1; press = null; dpr = Math.min(devicePixelRatio || 1, 2);
    el = document.createElement('section'); el.id = 'crash'; el.className = reel.quiet ? '' : 'demo'; { const mine = el; setTimeout(() => mine.classList.remove('demo'), 6500); } /* палец показал один раз и ушёл, даже когда анимации выключены */ el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', reel.label);
    el.innerHTML = `<canvas aria-hidden="true"></canvas><button type="button" class="chip" data-snd></button><button type="button" class="next" aria-label="Дальше. Чтобы пропустить всё, держи или нажми Escape">${SKIP}<span class="tip" aria-hidden="true">${Show.FINGER}</span></button><i class="ring" aria-hidden="true">${SKIP}</i>`; document.body.append(el); cv = el.querySelector('canvas'); g = cv.getContext('2d'); talk = Speech(el, { calm: o.calm, guest: o.guest }); talk.onswap = (n, last) => snd.say(({ pif, tone }) => { tone(700 + n * 130, 1500 + n * 200, .12, .18, 'sine'); if (!last) pif(.25, 480 + n * 70); }); alone = true; lay = null; skipTo(t0);
    snd = Sound(!o.mute, reel.sounds); snd.change = () => S.on && speaker(); speaker(); el.querySelector('[data-snd]').onclick = () => { const on = !S.loud; snd.set(on); if (on === o.mute) { o.mute = !on; o.onMute?.(o.mute); } speaker(); }; el.querySelector('.next').onclick = e => { if (!e.detail) { alone = false; one(); } }; // с клавиатуры и для чтения с экрана
    el.addEventListener('pointerdown', down); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, lift); el.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', size); document.addEventListener('visibilitychange', hush); addEventListener('keydown', key, true); el.querySelector('.next').focus({ preventScroll: true });
    size(); o.view.user = true; o.view.stop(); reel.open(o); draw(t0); was = performance.now(); raf = requestAnimationFrame(loop); return true;
  }
  S.kit = { mark, chat, human, pet, extra, shot, flat, space, aim, toMap, dust, room, wob, letters, get g() { return g; }, get w() { return w; }, get h() { return h; }, get cam() { return cam; }, get o() { return o; } };
  const hush = () => { was = performance.now(); release(); snd?.hold(document.hidden); };
  // Всё вернуть городу: настоящих жителей, корабль или шлюпку, троих у первого участка
  function stop() { if (!S.on) return false; S.on = false; document.documentElement.classList.remove('crashing'); cancelAnimationFrame(raf); release(); snd.end(); removeEventListener('resize', size); for (const k of ['pointerup', 'pointercancel']) removeEventListener(k, lift); document.removeEventListener('visibilitychange', hush); removeEventListener('keydown', key, true); reel.close(o); el.remove(); return true; }
  function finish(skipped) { const f = o.done; reel.end(o); o.view.user = true; if (!stop()) return; const eat = e => { e.stopPropagation(); e.preventDefault(); }; if (skipped) { addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 350); } f?.(skipped); } // тот же палец не должен нажать кнопку города под сценой
  // Для проверок: показать миг t и замереть, потом go() дальше
  // line: показать реплику и замереть. done: слова уже подменились
  function seek(t) { cancelAnimationFrame(raf); skipTo(t); S.live = t; draw(t); } function line(key, done) { const c = cues().find(c => c.key === key); seek(c.at); speak(c); if (done) for (let i = 0; i < 90; i++) talk.step(.1, { x: 0, y: 0 }, around()); S.t = done && c.stay || c.hold; for (let i = 0; i < 3; i++) { draw(S.t); talk.step(1, S.heads[talk.row.who] || { x: w / 2, y: h / 2 }, around()); } }
  function go() { was = performance.now(); raf = requestAnimationFrame(loop); }
  return S;
})();
