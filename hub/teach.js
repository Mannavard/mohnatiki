// Что показать в городе. Сам показ живёт в style/show.js, здесь только: какое действие сейчас уместно и где его место на карте.
// Сцены идут по важности, видна всегда одна. c: { db, view, life, cut(w), note() } от хаба. note: полоска занята новостью, тогда она ведёт не туда.
const Teach = (() => {
  const $ = id => document.getElementById(id), tap = (key, at, more) => ({ key, beats: [{ tap: 'it' }], at: () => at(), ...more });
  const box = q => q && [q.l, q.t, q.w, q.h], sheet = sel => $('sheet').querySelector(sel);
  const slot = c => c.note() ? null : $('slot');
  const LATER = ['city.pals', 'city.ears', 'city.parcel', 'city.meal', 'city.site', 'city.cut', 'city.army', 'city.games']; // пока на полоске новость или награда, палец сюда не зовёт: за раз одно
  // Свободное место, которое видно и ничем не закрыто. Плюс рисует view.js, формула его середины та же
  function plus(c) {
    const v = c.view, k = v.on.keep(), r = Math.max(30, 23 / v.cam.z), list = (v.can || []).map(id => TOWN.PLOTS[id]).map(p => [v.sx(p.x), v.sy(p.y - 26 - r * .4)]).filter(([x, y]) => x > 34 && x < v.w - 34 && y > k.top + 30 && y < v.h - k.floor - 30);
    const d = ([x, y]) => Math.hypot(x - v.w / 2, y - v.h / 2), at = list.sort((a, b) => d(a) - d(b))[0], R = r * v.cam.z; return at ? [at[0] - R, at[1] - R, R * 2, R * 2] : slot(c);
  }
  // Кого не хватает стройке: такие жители подпрыгивают, пока палец зовёт нажать
  const lack = (s, w) => Town.lack(s, TOWN.build(w.b), Math.min(w.stage, 2))[0];
  // Место на карте, но только если оно сейчас на экране и не под кнопками
  const seen = (v, [x, y, w, h]) => { const k = v.on.keep(); return x > 0 && y > k.top && x + w < v.w && y + h < v.h - k.floor ? [x, y, w, h] : null; };
  function scenes(c) {
    const { db, view } = c, s = db.s; if (LightsView.on) return LightsView.scenes(); if (view.ferry) return [];
    if (view.place) { const t = c.place(); return [t && tap('city.pals', () => t.go ? $('place').querySelector('.go') : [view.sx(t.x) - 30, view.sy(t.y) - 30, 60, 60], { tag: t.go ? 'go' : 'spot', wait: .8 })]; }
    if (!$('veil').hidden) {
      if (sheet('[data-doswap]:not(:disabled)')) return [tap('city.ears', () => sheet('[data-doswap]'), { tag: 'go', wait: 1.6 })]; if (sheet('[data-ears]') && WonderView.can(s)) return [tap('city.ears', () => sheet('[data-ears]'), { tag: 'in', wait: .8 })];
      if (sheet('[data-pick]')) return [tap('city.parcel', () => sheet('[data-open]:not(:disabled)') || sheet('[data-pick]:nth-child(2)'), { tag: sheet('[data-open]:not(:disabled)') ? 'go' : 'pick', wait: 1.4 })]; if (sheet('[data-move]')) return [tap('city.pals', () => sheet('[data-move]'), { tag: 'in', wait: .9 })];
      if (sheet('[data-kick]')) return [tap('city.samup', () => sheet('[data-kick]'), { tag: 'kick', wait: .6 })]; if (sheet('[data-heat]:not(:disabled)')) return [tap('city.samup', () => sheet('[data-heat]'), { wait: 1 })];
      if (sheet('[data-dig]')) return [tap('city.dig', () => sheet('[data-dig]'), { wait: .9 })]; if (sheet('[data-logfly],[data-logrub],[data-logship]')) return [tap('city.logo', () => sheet('[data-logfly],[data-logrub],[data-logship]'), { wait: 3 })];
      if (sheet('[data-boot]')) return [tap('city.boot', () => sheet('[data-boot]'), { tag: 'kick', wait: .6 })]; if (sheet('#dobuild:not(:disabled)')) return [tap('city.build', () => sheet('#dobuild'), { wait: 1 })];
      if (sheet('.bunks [data-fit]')) return [tap('city.fit', () => sheet('.bunks [data-fit]'), { wait: .8 })]; if (sheet('.bunks [data-mend]')) return [tap('city.mend', () => sheet('.bunks [data-mend]'), { wait: 1.6 })];
      if (sheet('.pod.z') && sheet('[data-up]')) return [tap('city.pod', () => sheet('.pod.z'), { wait: .9 })]; if (sheet('.pods') && sheet('.bunks .go[data-house]')) return [tap('city.beds', () => sheet('.bunks .go'), { wait: 1.2 })];
      if (sheet('[data-give]')) return [tap('city.treat', () => sheet('[data-give]:not(:disabled)'), { wait: 1 })];
      if (sheet('[data-trade]')) return [tap('city.trade', () => sheet('[data-trade]:not(:disabled)'), { wait: 1 })];
      if (sheet('[data-battle]')) return [tap('city.tickle', () => sheet('[data-battle]'), { wait: 1 })];
      if (sheet('[data-take]')) return [tap('city.take', () => sheet('[data-take]'), { wait: 1 })];
      if (sheet('.atlas')) return [c.want() ? tap(c.want().key, c.want().at, { tag: 'lead' }) : Unlock.pending(s) === 'pohod' && sheet('.trip') ? tap('city.pohod', () => sheet('.trip'), { tag: 'in', wait: 1.6 }) : sheet('[data-send]') && tap('city.send', () => sheet('[data-send]'), { wait: 1.2 })];
      if (sheet('.arcade') && c.want()) return [tap(c.want().key, c.want().at, { tag: 'lead' })]; if (sheet('.arcade')) { const id = Unlock.pending(s), fresh = { institut: 'city.more', katyshki: 'city.lint', troyka: 'city.trio', chemodan: 'city.case' }[id]; return [tap(fresh || 'city.games', () => sheet(fresh ? `[data-door=${id}]` : '.arcade a'), { tag: 'in', wait: 1 })]; }
      return [sheet('.ask .btn') && tap('city.ask', () => sheet('.ask .btn'), { wait: 1.2 })];
    }
    const wait = Town.waiting(s)[0], w = wait ? null : Town.look(s, Date.now()), mark = k => view.marks.list.find(q => q.kind === k), no = w && Unlock.open(s, 'folk') && lack(s, w), door = id => $('games').querySelector(`[data-door=${id}]`), away = ['divan', 'scout'].every(k => !door(k) || Shown.knows(s, 'city.' + k));
    // Только что выросло и ждёт: сначала это. Зуба два раза подряд не показываем, дальше он как все
    const NEW = { fridge: ['city.log', () => null], divan: ['city.divan', () => door('divan')], scout: ['city.scout', () => door('scout')], pohod: ['city.pohod', () => door('scout')], daily: ['city.fridge', () => $('daily')], chemodan: ['city.case', () => slot(c)] }[Unlock.pending(s)];
    const step = Next.step(s), poor = !TOWN.BUILDS.some(b => !Town.why(s, Town.free(s)[0]?.id, b.id)), army = $('army'), dream = !wait && !Shown.knows(s, 'city.pals') && Pals.bestMove(s);
    const mob = Monster.near(s) && Monster.around(s).find(m => m.id === Monster.near(s).id && view.life.mobs?.get(m.id)), g = c.goal(), led = c.want(), KEY = { samovar: 'city.sam', rubble: 'city.rubble', log: 'city.log', haul: 'city.haul', build: 'city.plot', mend: 'city.part', up: 'city.ship', till: 'city.till', gifts: 'city.fridge', army: 'city.army', mob: 'city.mob', slick: 'city.bush', scout: 'city.scout' }, now = g && !g.prize && (g.meanwhile || g.act), first = now && (now.do === 'dawn' ? 'dawn.' + now.k : now.do === 'go' ? { divan: 'city.divan', pohod: 'city.pohod', orkestr: 'city.games', institut: 'city.more', katyshki: 'city.lint', troyka: 'city.trio', chemodan: 'city.case' }[now.to] : KEY[now.do]); // палец и полоска зовут в одно место
    const list = [
      wait && tap('city.open', () => box(mark('ready')) || slot(c), { tag: wait.b }),
      !army.hidden && army.classList.contains('go') && tap('city.tickle', () => army, { tag: 'go' }),
      step.do === 'fit' && tap('city.fit', () => box(mark('fit')) || slot(c), { tag: step.p }),
      step.do === 'haul' && tap('city.haul', () => box(mark('haul')) || slot(c)),
      g?.prize && tap('city.goal', () => slot(c), { wait: 1 }),
      view.wait?.free > 0 && tap('city.ship', () => box(mark('ship'))), step.do === 'mend' && tap('city.part', () => slot(c), { tag: step.p }),
      NEW && NEW[1]() && !(g && !g.meanwhile && g.act.do === 'go' && first !== NEW[0]) && tap(NEW[0], NEW[1], { tag: 'new', wait: 1.2 }),
      !Shown.knows(s, 'city.till') && view.till && tap('city.till', () => TillView.spots(view).map(b => seen(view, b)).filter(Boolean)[0], { tag: 'map' }),
      now?.do === 'dawn' && tap('dawn.' + now.k, () => seen(view, DawnArt.box(view) || [-1, 0, 0, 0]) || (DawnArt.busy(view) ? null : slot(c)), { tag: 'map', wait: .8 }),
      now?.do === 'rubble' && tap('city.rubble', () => seen(view, RubbleArt.box(view) || [-1, 0, 0, 0]) || slot(c), { tag: 'map' }),
      now?.do === 'log' && tap('city.log', () => { const z = view.cam.z, { x, y } = TOWN.FRIDGE; return seen(view, [view.sx(x - 48), view.sy(y - 130), 96 * z, 134 * z]) || slot(c); }, { tag: 'map' }),
      now?.do === 'samovar' && tap('city.sam', () => { const a = TOWN.HEARTH.samovar, z = view.cam.z, h = Hearth.top(view.sam?.lv || 1); return seen(view, [view.sx(a.x - 50), view.sy(a.y - h), 100 * z, h * z]) || slot(c); }, { tag: 'map' }),
      !wait && !w && !poor && !['dawn', 'till'].includes(now?.do) && tap('city.plot', () => plus(c)),
      !$('daily').hidden && $('daily').classList.contains('wait') && tap('city.fridge', () => $('daily')),
      view.post && tap('city.parcel', () => { const z = view.cam.z, { x, y } = TOWN.FRIDGE; return seen(view, [view.sx(x - 150), view.sy(y - 82), 108 * z, 98 * z]); }, { tag: 'map' }),
      !Shown.knows(s, 'city.mob') && mob && tap('city.mob', () => seen(view, MobView.box(view, mob.id) || [-1, 0, 0, 0]) || (now?.do === 'mob' ? slot(c) : null), { tag: 'map' }),
      !Shown.knows(s, 'city.bush') && Slick.around(s) === 'bush' && tap('city.bush', () => seen(view, SlickView.box(view) || [-1, 0, 0, 0]) || (now?.do === 'slick' ? slot(c) : null), { tag: 'map' }),
      dream && tap('city.pals', () => { const b = TOWN.build(dream.b), h = Town.shelf(s).built.find(q => q.b === dream.b), p = TOWN.PLOTS[h.plot], z = view.cam.z; return seen(view, [view.sx(p.x - b.w * .3), view.sy(p.y + TOWN.BASE - b.h * .7), b.w * .6 * z, b.h * .5 * z]); }, { tag: dream.b }),
      !Shown.knows(s, 'city.meal') && !$('meal').hidden && tap('city.meal', () => $('meal')),
      !Shown.knows(s, 'city.ears') && WonderView.can(s) && Ears.best(s, Ears.needs(s, Date.now()))?.worth > 0 && tap('city.ears', () => $('folk'), { tag: 'map' }),
      door('divan') && tap('city.divan', () => door('divan')), door('scout') && tap('city.scout', () => door('scout')),
      away && no && tap('city.site', () => { const q = mark('site'); return q && !q.away ? [q.l, q.t, q.bar, q.h] : slot(c); }, { tag: no.id, play({ hand, still }) { if (!still && hand?.press > .4) for (const a of c.life.list) if (+a.k[no.t] === no.v && a.st !== 'in' && !(a.hop > 0)) a.hop = .6; } }),
      w?.free && w.left > 6000 && tap('city.boot', () => box(mark('site')?.cut) || slot(c), { tag: 'kick', wait: 1 }),
      w && !w.free && c.cut(w) && away && tap('city.cut', () => box(mark('site')?.cut)), !army.hidden && tap('city.army', () => army),
    ].filter(x => x && !((c.note() || News.urgent(g)) && !led && LATER.includes(x.key))), top = ['city.open', 'city.tickle', 'city.fit', 'city.haul', 'city.goal'];
    if (led) return [tap(led.key, led.at, { tag: 'lead' }), ...list.filter(x => x.key !== led.key)]; const i = list.findIndex(x => x.key === first); if (i > 0) { const [x] = list.splice(i, 1); let at = 0; while (top.includes(list[at]?.key)) at++; list.splice(at, 0, x); } return list;
  }
  return { scenes, lack };
})();
