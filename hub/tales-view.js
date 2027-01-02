// Короткие сцены троих: за спиной живой город, впереди на краю ковра стоят они и разговаривают. Играет тот же проигрыватель crash.js, облачко то же.
// TalesView.play(id, { view, calm, mute, onMute, guest: ключ разбуженного, done }). Правила, когда показывать, в tales.js, слова в lines.js. О сохранении не знает.
// 'end' проба для полной концовки: cue.wild [1, 0], слова встают на место, и говорящий снова человек.
const TalesView = (() => {
  const A = CrashArt, C = CrashPlan, { at, ease, lerp, clamp, back: pop } = C, IDS = ['kisel', 'valenok', 'glaz'], TAU = Math.PI * 2, FIRST = .7, STEP = .25;
  // Куда смотрит камера, что в кадре. big: за спинами встаёт Ужасий, sky: вместо города ночное небо
  const PLACE = {
    home(v) { const b = v.built[0], p = TOWN.PLOTS[b ? b.plot : 0]; return { x: p.x, y: p.y - 60, w: 460, h: 420 }; }, ship: () => ({ x: TOWN.WRECK.x - 70, y: TOWN.WRECK.y - 130, w: 700, h: 470 }), fire: () => ({ x: TOWN.FIRE.x, y: TOWN.FIRE.y - 60, w: 620, h: 460 }),
  }, WHERE = { home: 'home', monster: 'fire', friend: 'fire', moth: 'fire', draft: 'fire', hill: 'fire', slick: 'fire' }, BIG = { monster: 'evil', friend: 'smile' }, NEW = id => !!MobArt.ALL[id]; // сцены новых местных зовутся их именами
  let K, g, o, id, old, cast, mob, turned, extra, gone;
  const plan = id => { const rows = LINES[id], T = { talk: 0, end: +(FIRST + rows.length * STEP + .3).toFixed(2) }, back = id === 'end', CUES = rows.map((r, i) => ({ key: r[0], scene: 'talk', at: +(FIRST + i * STEP).toFixed(2), hold: +(FIRST + i * STEP + .1).toFixed(2), wild: back ? [1, 0] : r[5] === 'old' ? [0, 0] : [1, 1] })); return { T, ORDER: ['talk'], CUES, title: T.end, scene: () => 'talk', still: t => t, next: t => CUES.map(c => c.at).find(v => v > t + .001) ?? T.end }; };

  function back(u) { // город или ночь за спиной
    if (id === 'night') { K.space(); const r = Math.min(K.w, K.h) * .13, x = K.w * (K.w > K.h ? .2 : .26), y = K.h * .2; g.fillStyle = '#fff3c4'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#eedd9a'; for (const [a, b, c] of [[-.35, -.2, .2], [.3, .25, .26], [.1, -.5, .12]]) { g.beginPath(); g.arc(x + a * r, y + b * r, c * r, 0, TAU); g.fill(); } return slippers(K.w * (K.w > K.h ? .8 : .74), y + r * .2, r / 46); }
    const c = PLACE[WHERE[id] || 'ship'](o.view), top = K.h * .62, e = o.calm ? 1 : ease(at(u, 0, .65)), z = Math.min(K.w / c.w, top / c.h), y = c.y + (K.h / 2 - top / 2 - 12) / z; K.aim({ x: lerp(old.x, c.x, e), y: lerp(old.y, y, e), w: K.w / (old.z * (z / old.z) ** e), h: K.h / (old.z * (z / old.z) ** e) }); for (const a of o.life.list) a.say = null; if (o.life.beast) o.life.beast.say = null; if (o.life.slick) o.life.slick.say = null; /* пока говорят трое, город молчит */ o.view.draw(); K.flat(); g.clearRect(0, 0, K.w, K.h);
  }
  function slippers(x, y, k) { // вторая луна вышла, а тапки остались
    for (const s of [-1, 1]) { g.save(); g.translate(x + s * 24 * k, y + (s > 0 ? -5 : 4) * k); g.rotate(s * .16); g.scale(k, k); g.strokeStyle = INK; g.lineWidth = 4.5; g.fillStyle = '#fff3c4'; g.beginPath(); g.ellipse(0, 6, 17, 33, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#9fb4ff'; g.beginPath(); g.moveTo(-18, 4); g.quadraticCurveTo(-22, -32, 0, -33); g.quadraticCurveTo(22, -32, 18, 4); g.quadraticCurveTo(0, -6, -18, 4); g.fill(); g.stroke(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, -19, 8, 0, TAU); g.fill(); g.stroke(); g.restore(); }
  }
  // Край ковра: пушистая кромка во всю ширину, на ней стоят
  function rug(y) {
    const n = Math.ceil(K.w / 34) + 1, rise = x => Math.sin(x / K.w * Math.PI) * 16; g.beginPath(); g.moveTo(-20, K.h + 20); g.lineTo(-20, y); for (let i = 0; i < n; i++) { const a = i * 34 - 17, b = a + 34, m = y - rise(a + 17) - 13 - i % 3 * 4; g.quadraticCurveTo(a + 15, m, b, y - rise(b)); } g.lineTo(K.w + 40, K.h + 20); g.closePath(); g.fillStyle = id === 'night' ? A.skin.deep : A.skin.rug[0]; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.fill(); g.stroke();
  }
  function stage(u) {
    const wide = K.w > K.h, n = cast.length, k = Math.min(K.w / (n + .7) / 74, K.h * (wide ? .27 : .2) / 92, 2.3), gap = Math.min(K.w / (n + .35), 74 * k * 1.25), y = K.h - (wide ? Math.max(14, K.h * .05) : 104), e = o.calm ? 1 : pop(at(u, .05, .5)), rise = (1 - e) * 130 * k, xs = cast.map((c, i) => K.w / 2 + (i - (n - 1) / 2) * gap); K.flat(); g.lineJoin = g.lineCap = 'round';
    if (mob && NEW(id)) { const q = (wide ? K.h * .42 : Math.min(K.h * .36, K.w * .84)) / MobArt.BOX[id][1], by = (wide ? y - 64 * k : Math.min(y - 14 * k, y - 92 * k - 96 + 60 * q)) + (1 - e) * 300 * q, talks = Crash.say?.who === id; g.save(); g.translate(K.w / 2, by); g.scale(q, q * (1 + K.wob(talks ? 9 : 2) * (talks ? .018 : .008))); MobArt.draw(g, id, { st: 'kind', t: Crash.live, look: talks ? [0, .3] : [0, .6], still: o.calm }); K.mark(id, 0, -MobArt.BOX[id][2]); g.restore(); }
    else if (mob) { const q = (wide ? K.h * .56 : Math.min(K.h * .46, K.w * 1.05)) / 470, by = (wide ? y - 14 * k : Math.min(y - 14 * k, y - 92 * k - 112 + 196 * q)) + (1 - e) * 300 * q, /* на высоком экране отходит назад, чтобы облачко троих не закрыло ему морду */ roar = Crash.say?.key === 'roar' && Crash.say.age < 1.1, f = roar ? 'roar' : Crash.say?.key === 'again' ? 'sly' : Crash.say?.key === 'swears' ? 'what' : BIG[id]; mood = mood ? BeastArt.mix(mood, BeastArt.MOOD[f], o.calm ? 1 : .2) : { ...BeastArt.MOOD[f] }; g.save(); g.translate(K.w / 2, by); g.scale(q, q); BeastArt.draw(g, { f: mood, t: Crash.live, look: [0, .4], still: o.calm, sq: 1 + K.wob(2) * .008 }); K.mark('beast', 0, -462); g.restore(); }
    rug(y - 16 * k); const at1 = cast.indexOf(Crash.say?.who);
    cast.forEach((who, i) => {
      const x = xs[i], yy = y + rise, look = Crash.say ? at1 < 0 ? [0, -1] : at1 === i ? [0, 0] : [Math.sign(xs[at1] - x), 0] : id === 'night' ? [0, -1] : [0, -.2], sq = 1 + K.wob(2.1 + i * .3) * .012; g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(x, y + 1, 32 * k, 9 * k, 0, 0, TAU); g.fill();
      if (who === 'guest') return K.extra('guest', extra, { x, y: yy, k, sq });
      if (id === 'end') { if (Crash.say?.who === who && Crash.say.share >= 1 && !turned[who]) turned[who] = Crash.live + .001; const s = turned[who] ? Crash.live - turned[who] : -1; if (s >= 0 || o.calm && turned[who]) { K.human(who, { x, y: yy, k: k * .8, sq: o.calm ? 1 : .7 + .3 * pop(s / .35), look, mouth: 'smile' }); if (!o.calm) A.puff(g, x, y - 46 * k, 70 * k, s / .6, '#fff4fa'); return; } }
      K.pet(IDS.indexOf(who), { x, y: yy, k, sq, look, bump: o.view.bumps ? 1 : 0, bumps: o.view.bumps });
    });
  }
  let mood = null;
  const reel = (name, guest) => ({
    plan: plan(name), label: LINES.titles[name], quiet: true, say: key => Say.row(LINES, name, key), sounds: ({ bell }) => [[.05, () => [523, 659].forEach((f, i) => bell(f, i * .12, .08))]], scenes: { talk(u) { back(u); stage(u); } }, hide: () => true,
    open(opts) { o = opts; id = name; K = Crash.kit; g = K.g; old = { ...o.view.cam }; mood = null; turned = {}; extra = guest; cast = guest ? ['kisel', 'glaz', 'guest', 'valenok'] : ['kisel', 'glaz', 'valenok']; mob = !!BIG[id] || NEW(id); o.life = o.view.life; o.beast = o.life.beast; o.mobs = o.life.mobs?.list; if (NEW(id)) { if (o.mobs) o.life.mobs.list = o.mobs.filter(m => m.id !== id); } else if (mob) o.life.beast = null; /* он сейчас стоит крупно, второго в городе нет */ gone = o.life.list.filter(a => a.hero || a.k === guest); o.life.list = o.life.list.filter(a => !gone.includes(a)); /* и трое стоят тут, а не у костра */ },
    before() { g = K.g; }, end() {}, close() { if (NEW(id)) { if (o.mobs) o.life.mobs.list = o.mobs; } else if (mob) o.life.beast = o.beast; o.life.list = [...gone, ...o.life.list]; },
  });
  const play = (id, opts) => LINES[id] && Crash.play({ short: true, ...opts, reel: reel(id, LINES[id].some(r => r[1] === 'guest') ? opts.guest || '1012' : null) });
  return { play, plan };
})();
