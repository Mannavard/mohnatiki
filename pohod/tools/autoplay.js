// Проверка в браузере: сам проходит поход настоящими нажатиями. Вставь в консоль страницы pohod/ или подключи тегом script,
// потом: await autoplay({ skill: 1, hints: true, stopAt: 0 }). skill: доля верных ходов, stopAt: остановиться у этого шага.
async function autoplay({ skill = 1, hints = true, stopAt = 0, leave = false, limit = 90 } = {}) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), g = game, log = [], { T } = Pohod, until = Date.now() + limit * 1000;
  const sets = (a, n) => n ? a.flatMap((x, i) => sets(a.slice(i + 1), n - 1).map(c => [x, ...c])) : [[]];
  const right = () => {
    const { d, party: p } = g, w = d.wait, t = d.type;
    if (t === T.holes) return d.sel.length ? 'hole:' + d.map[p[d.sel[0]][d.t]] : 'sel:' + w[0];
    if (t === T.owl) return 'sel:' + w.find(i => g.same(p[i], d.secret) === 4);
    if (t === T.chain) return 'sel:' + w.find(i => !d.prev || g.same(p[i], d.prev) >= 2);
    if (t === T.wizard) return 'sel:' + w.find(i => p[i][d.a] === d.va && p[i][d.b] !== d.vb);
    if (t === T.flies) return 'sel:' + d.seq[d.step];
    if (t === T.falls) { const v = d.ord.find(o => w.some(j => p[j][d.a] === o)); return 'sel:' + w.find(j => p[j][d.a] === v); }
    const ok = c => t === T.raft ? g.eyes(c) === d.T : t === T.boat ? p[c[0]][d.a] === p[c[1]][d.a] && p[c[0]][d.b] !== p[c[1]][d.b] : t === T.photo ? g.same(p[c[0]], p[c[1]]) === d.K : new Set(c.map(i => p[i][d.a])).size === 3;
    const c = (t === T.raft ? [1, 2, 3].flatMap(n => sets(w, n)) : sets(w, Pohod.SIZE[t])).filter(ok).find(c => d.sel.every(i => c.includes(i))); return 'sel:' + (c ? c.find(i => !d.sel.includes(i)) : d.sel[0]);
  };
  const press = a => { const b = q(`[data-a="${a}"]`); if (!b || b.disabled) throw Error('нет кнопки ' + a); b.click(); };
  if (!g.lvl) press('play');
  while (g.lvl < 6 && Date.now() < until) {
    if (leave && g.home()) break; // дошли, но экран «Дома» ещё не показан
    if (stopAt && g.lvl === stopAt && g.d.type != null) break;
    if (g.d.type == null) { if (q('dialog.card').open) q('dialog.card .go').click(); else { const all = document.querySelectorAll('.trail button.can'); all[Math.random() * all.length | 0].click(); log.push(g.lvl + ': ' + q('dialog.card h2').textContent); q('dialog.card .go').click(); } }
    else if (g.d.over) q('.win .go')?.click();
    else { if (hints) for (const h of World.HEROES) if (Math.random() < .15 && g.canHint(h.id)) { press('hint:' + h.id); log.push(q('.told')?.textContent.trim()); } press(Math.random() < skill || g.d.type === T.holes ? right() : 'sel:' + g.d.wait[Math.random() * g.d.wait.length | 0]); }
    await wait(60);
  }
  return { lvl: g.lvl, дошли: g.party.length, log, wide: document.documentElement.scrollWidth - innerWidth };
}
