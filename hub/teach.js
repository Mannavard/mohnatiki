// Что показать в городе. Сам показ живёт в style/show.js, здесь только: какое действие сейчас уместно и где его место на карте.
// Сцены идут по важности, видна всегда одна. c: { db, view, life, cut(w), note() } от хаба. note: полоска занята новостью, тогда она ведёт не туда.
const Teach = (() => {
  const $ = id => document.getElementById(id), tap = (key, at, more) => ({ key, beats: [{ tap: 'it' }], at: () => at(), ...more });
  const box = q => q && [q.l, q.t, q.w, q.h], sheet = sel => $('sheet').querySelector(sel);
  const slot = c => c.note() ? null : $('slot');
  // Свободное место, которое видно и ничем не закрыто. Плюс рисует view.js, формула его середины та же
  function plus(c) {
    const v = c.view, k = v.on.keep(), r = Math.max(30, 23 / v.cam.z), list = (v.can || []).map(id => TOWN.PLOTS[id]).map(p => [v.sx(p.x), v.sy(p.y - 26 - r * .4)]).filter(([x, y]) => x > 34 && x < v.w - 34 && y > k.top + 30 && y < v.h - k.floor - 30);
    const d = ([x, y]) => Math.hypot(x - v.w / 2, y - v.h / 2), at = list.sort((a, b) => d(a) - d(b))[0], R = r * v.cam.z; return at ? [at[0] - R, at[1] - R, R * 2, R * 2] : slot(c);
  }
  // Кого не хватает стройке: такие жители подпрыгивают, пока палец зовёт нажать
  const lack = (s, w) => Town.lack(s, TOWN.build(w.b), Math.min(w.stage, 2))[0];
  function scenes(c) {
    const { db, view } = c, s = db.s;
    if (!$('veil').hidden) {
      if (sheet('#dobuild:not(:disabled)')) return [tap('city.build', () => sheet('#dobuild'), { wait: 1 })];
      if (sheet('.bunks [data-fit]')) return [tap('city.fit', () => sheet('.bunks [data-fit]'), { wait: .8 })]; if (sheet('.bunks [data-mend]')) return [tap('city.mend', () => sheet('.bunks [data-mend]'), { wait: 1.6 })];
      if (sheet('.pod.z') && sheet('[data-up]')) return [tap('city.pod', () => sheet('.pod.z'), { wait: .9 })]; if (sheet('.pods') && sheet('.bunks .go[data-house]')) return [tap('city.beds', () => sheet('.bunks .go'), { wait: 1.2 })];
      if (sheet('[data-battle]')) return [tap('city.tickle', () => sheet('[data-battle]'), { wait: 1 })];
      if (sheet('[data-take]')) return [tap('city.take', () => sheet('[data-take]'), { wait: 1 })];
      if (sheet('.arcade')) return [tap('city.games', () => sheet('.arcade a'), { tag: 'in', wait: 1 })];
      return [sheet('.ask .btn') && tap('city.ask', () => sheet('.ask .btn'), { wait: 1.2 })];
    }
    const wait = Town.waiting(s)[0], w = wait ? null : Town.look(s, Date.now()), mark = k => view.marks.list.find(q => q.kind === k), no = w && lack(s, w), away = ['city.divan', 'city.pohod'].every(k => Shown.knows(s, k));
    const step = Next.step(s), poor = !TOWN.BUILDS.some(b => !Town.why(s, Town.free(s)[0]?.id, b.id)), army = $('army');
    return [
      wait && tap('city.open', () => box(mark('ready')) || slot(c), { tag: wait.b }),
      !army.hidden && army.classList.contains('go') && tap('city.tickle', () => army, { tag: 'go' }),
      step.do === 'fit' && tap('city.fit', () => box(mark('fit')) || slot(c), { tag: step.p }),
      view.wait?.free > 0 && tap('city.ship', () => box(mark('ship'))), step.do === 'mend' && tap('city.part', () => slot(c), { tag: step.p }),
      !wait && !w && !poor && tap('city.plot', () => plus(c)),
      !$('daily').hidden && $('daily').classList.contains('wait') && tap('city.fridge', () => $('daily')),
      tap('city.divan', () => $('games').querySelector('a[href="divan/index.html"]')), tap('city.pohod', () => $('games').querySelector('a[href="#pohod"]')),
      away && no && tap('city.site', () => { const q = mark('site'); return q && !q.away ? [q.l, q.t, q.bar, q.h] : slot(c); }, { tag: no.id, play({ hand, still }) { if (!still && hand?.press > .4) for (const a of c.life.list) if (+a.k[no.t] === no.v && a.st !== 'in' && !(a.hop > 0)) a.hop = .6; } }),
      w && c.cut(w) && away && tap('city.cut', () => box(mark('site')?.cut)), !army.hidden && tap('city.army', () => army),
      away && $('more') && tap('city.games', () => $('more')),
    ];
  }
  return { scenes, lack };
})();
