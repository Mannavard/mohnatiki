// Правила похода: 10 испытаний, фонари, подсказки героев, ходьба по карте из map.js. Ни DOM, ни сохранений, ни текстов подсказок.
// Экран вызывает act() и hint() и рисует поля. Испытания, случай и сообщения в них совпадают с оригиналом: это сверяет tools/test.js.
// На Dart: mix() зависит от сортировки движка, там возьми обычный shuffle.
const Pohod = (() => {
  const M = typeof PohodMap !== 'undefined' ? PohodMap : require('./map.js');
  const N = 12, STEPS = M.ROWS, LIVES = 6, SIZE = { 2: 2, 8: 2, 9: 3 }; // SIZE: сколько зверьков в одном ходе
  const T = { holes: 0, owl: 1, boat: 2, chain: 3, wizard: 4, flies: 5, raft: 6, falls: 7, photo: 8, trio: 9 };
  const same = (x, y) => x.filter((v, i) => v == y[i]).length;
  const combos = (a, n) => n ? a.flatMap((x, i) => combos(a.slice(i + 1), n - 1).map(c => [x, ...c])) : [[]];

  // camp: мохнатики из лагеря. seed: номер карты, без него карта случайная. lvl: 0 меню, 1..5 какое испытание впереди или идёт, 6 конец пути
  // tea: чай из Чайник-дома, каждая чашка это ещё одна подсказка любого героя.
  // at: узел, где стоит отряд. path: пройденные узлы. find: лёгкий узел, на который только что пришли
  function create({ camp = [], rng = Math.random, seed = null } = {}) {
    const rnd = n => rng() * n | 0, mix = a => a.sort(() => rng() - .5);
    const g = { lvl: 0, party: [], pick: [0, 0, 0, 0], d: {}, msg: '', camp, seed, map: null, at: null, path: [], find: null, used: {}, tea: 0, hints: [] };
    const twin = m => g.party.filter(p => '' + p == '' + m).length > 1, eyes = ids => ids.reduce((q, i) => q + g.party[i][2] + 1, 0);

    function gen() { g.map = M.make(g.seed ?? rnd(2 ** 31)); g.at = g.map.start; g.path = [g.at]; g.find = null; }
    const canGo = id => g.lvl >= 1 && g.lvl <= STEPS && g.d.type == null && g.map.nodes[g.at].to.includes(id);
    function walk(id) { // лёгкий узел только запоминаем, отряд и испытания он не меняет
      if (!canGo(id)) return; const n = g.map.nodes[id]; g.at = id; g.path.push(id); g.find = null;
      if (n.kind === 'trial') enter(n.t); else g.find = n;
    }
    function test(ids) { // подходит ли пара или трио
      const { d, party } = g, [x, y] = ids.map(i => party[i]);
      if (d.type == T.boat) return x[d.a] == y[d.a] && x[d.b] != y[d.b];
      if (d.type == T.photo) return same(x, y) == d.K;
      return new Set(ids.map(i => party[i][d.a])).size == 3;
    }
    function cross(ids) { g.d.done.push(...ids); g.d.wait = g.d.wait.filter(i => !ids.includes(i)); }
    function after() {
      const { d, party } = g, t = d.type;
      if (SIZE[t] && d.wait.length && !combos(d.wait, SIZE[t]).some(test)) { g.msg += ' Подходящих больше нет, остальные проходят сами.'; cross([...d.wait]); }
      if (!d.wait.length) { d.over = true; return; }
      if (t == T.wizard) { const m = party[d.wait[rnd(d.wait.length)]]; d.va = m[d.a]; d.vb = (m[d.b] + 1 + rnd(2)) % 3; }
      if (t == T.flies) { d.seq = mix([...d.wait]).slice(0, 3); d.step = 0; d.show = true; }
      if (t == T.raft) d.T = eyes(mix([...d.wait]).slice(0, 2 + rnd(2)));
    }
    function enter(t) {
      const { party } = g; g.msg = ''; g.hints = [];
      const d = g.d = { type: t, wait: party.map((_, i) => i), done: [], lives: LIVES, sel: [], log: [], holes: [[], [], []], tries: 0 };
      const varied = mix([0, 1, 2, 3]).sort((a, b) => new Set(party.map(m => m[b])).size - new Set(party.map(m => m[a])).size);
      [d.a, d.b] = mix([0, 1, 2, 3]);
      if (t == T.holes) { d.t = varied[0]; d.map = mix([0, 1, 2]); }
      if (t == T.owl) d.secret = party[rnd(party.length)];
      if (t == T.falls) { d.a = varied[0]; d.ord = mix([0, 1, 2]); }
      if (t == T.photo) d.K = mix(combos(d.wait, 2).map(([i, j]) => same(party[i], party[j])))[0] ?? 1;
      after();
    }
    function miss(t) { const { d } = g; d.bad = true; d.lives--; g.msg = t; if (!d.lives) { d.over = true; g.msg += ' Фонари погасли: кто не успел, вернулся в лагерь.'; } }
    const current = () => g.d.ord.find(o => g.d.wait.some(j => g.party[j][g.d.a] == o)); // чья очередь у водопада
    function choose(i) {
      const { d, party } = g, t = d.type, m = party[i];
      const bad = (txt, ids) => { d.oops = ids.map(x => [x]); d.sel = []; miss(txt); }, good = (ids, txt) => { cross(ids); d.sel = []; g.msg = txt; after(); };
      if (t == T.holes) d.sel = [i];
      else if (t == T.owl) {
        const c = same(m, d.secret);
        if (c == 4) { g.msg = 'Это он! Сова пропускает всех.'; cross([...d.wait]); d.over = true; return; }
        d.log.push([i, c]); g.msg = `Совпало ${c} из 4. Бесплатных попыток: ${Math.max(0, 4 - d.tries)}.`;
        if (++d.tries > 5) { miss(g.msg); if (!d.lives) { cross(d.wait.slice(0, Math.ceil(d.wait.length / 2))); g.msg = 'Сова проснулась! Проскочила только половина.'; } }
      } else if (SIZE[t] || t == T.raft) {
        const at = d.sel.indexOf(i); at < 0 ? d.sel.push(i) : d.sel.splice(at, 1);
        if (t == T.raft) { const w = eyes(d.sel); if (w == d.T) good([...d.sel], 'Плот поплыл!'); else if (w > d.T) bad('Перевес! Плот нырнул.', d.sel); }
        else if (d.sel.length == SIZE[t]) { const ids = [...d.sel]; if (t == T.boat) d.log.push([...ids, test(ids)]); test(ids) ? good(ids, 'Получилось!') : bad('Не подходит.', ids); }
      } else if (t == T.chain) {
        if (!d.prev || same(m, d.prev) >= 2) { d.prev = m; good([i], 'Звено есть!'); if (!d.wait.some(j => same(party[j], m) >= 2)) d.prev = null; } else bad('Слишком мало общего.', [i]);
      } else if (t == T.wizard) m[d.a] == d.va && m[d.b] != d.vb ? good([i], 'Заказ выполнен!') : bad('Не тот!', [i]);
      else if (t == T.flies) {
        if (i == d.seq[d.step]) { d.step++; d.sel = d.seq.slice(0, d.step); if (d.step == d.seq.length) good(d.seq, 'Память что надо!'); } else { d.step = 0; d.show = true; bad('Сбился. Смотри ещё раз.', [i]); }
      } else if (t == T.falls) m[d.a] == current() ? good([i], 'Проплыл!') : bad('Водопад не пускает.', [i]);
    }

    g.act = a => {
      const [k, x, y] = a.split(':'), i = +x, { d } = g; d.bad = false;
      if (k == 'play') { g.act('take'); g.act('fill'); g.act('go'); }
      if (k == 'cyc') g.pick[i] = (g.pick[i] + 1) % 3;
      if (k == 'take') g.camp = g.camp.filter(m => { if (g.party.length < N && !twin(m)) { m.c = true; g.party.push(m); return false; } return true; });
      if (k == 'set') g.pick[i] = +y;
      if (k == 'add' && g.party.length < N && !twin(g.pick)) g.party.push([...g.pick]);
      if (k == 'fill') while (g.party.length < N) { const m = [rnd(3), rnd(3), rnd(3), rnd(3)]; if (!twin(m)) g.party.push(m); }
      if (k == 'drop') { const [m] = g.party.splice(i, 1); if (m.c) g.camp.push(m); }
      if (k == 'go') { gen(); g.lvl = 1; g.d = {}; g.msg = ''; g.used = {}; g.tea = 0; g.hints = []; }
      if (k == 'next' && d.over) { g.camp.push(...g.party.filter((_, j) => !d.done.includes(j))); g.party = d.done.map(j => g.party[j]); g.lvl = g.party.length && g.lvl < STEPS ? g.lvl + 1 : 6; g.d = {}; g.msg = ''; g.hints = []; }
      if (k == 'new') { g.party = []; g.lvl = 0; }
      if (k == 'node') walk(i);
      if (k == 'sel') choose(i);
      if (k == 'hole' && d.sel.length) {
        const j = d.sel[0]; d.sel = [];
        if (d.map[g.party[j][d.t]] == i) { d.holes[i].push(j); cross([j]); g.msg = 'Нора приняла!'; if (!d.wait.length) d.over = true; }
        else { d.oops = [[j, i]]; miss(`Нора ${i + 1} таких не берёт. Попробуй другую.`); }
      }
    };
    // Кто уже точно в деревне. Известно сразу после последнего испытания, ещё до экрана «Дома»
    g.home = () => g.lvl === STEPS && g.d.over ? g.d.done.map(i => g.party[i]) : g.lvl === 6 ? g.party : null;

    // ---- подсказки героев: только смотрят на состояние, ничего в испытании не меняют и случай не тратят ----
    const most = (a, f) => a.reduce((b, x) => b === undefined || f(x) > f(b) ? x : b, undefined);
    const kinds = tr => new Set(g.party.map(m => m[tr])).size;
    function groups() { // все верные наборы для пары, трио или плота; сначала те, где уже выбранные
      const { d } = g, all = d.type == T.raft ? [1, 2, 3].flatMap(n => combos(d.wait, n)).filter(c => eyes(c) == d.T) : combos(d.wait, SIZE[d.type]).filter(test);
      const mine = all.filter(c => d.sel.every(i => c.includes(i))); return { all, mine };
    }
    const fits = i => { const { d, party } = g, m = party[i]; return d.type == T.chain ? !d.prev || same(m, d.prev) >= 2 : d.type == T.wizard ? m[d.a] == d.va && m[d.b] != d.vb : d.type == T.flies ? i == d.seq[d.step] : m[d.a] == current(); };
    const friends = i => g.d.wait.filter(j => j != i && same(g.party[i], g.party[j]) >= 2).length;
    const link = () => most(g.d.wait.filter(fits), friends); // звено, после которого цепочка не оборвётся

    const HINTS = {
      kisel() { // объясняет: кусочек тайного правила или что искать
        const { d, party } = g, t = d.type;
        if (t == T.holes) return { say: 'by', trait: d.t, keep: true };
        if (t == T.boat) return { say: 'equal', trait: d.a, keep: true };
        if (t == T.falls) return { say: 'by', trait: d.a, keep: true };
        if (t == T.owl) { const half = tr => -Math.abs(d.wait.filter(i => party[i][tr] == d.secret[tr]).length - d.wait.length / 2), tr = most([0, 1, 2, 3], half); return d.wait.length > 1 ? { say: 'dream', trait: tr, value: d.secret[tr], keep: true } : null; }
        if (t == T.chain) { if (!d.prev) return null; const m = party[link()]; return { say: 'link', traits: [0, 1, 2, 3].filter(q => m[q] == d.prev[q]) }; }
        if (t == T.wizard) return { say: 'count', n: d.wait.filter(fits).length };
        if (t == T.flies) return { say: 'again' };
        if (t == T.raft) { const { all, mine } = groups(); return { say: 'eyes', eyes: (mine[0] || all[0]).map(i => party[i][2] + 1).sort((a, b) => b - a) }; }
        if (t == T.photo) { if (!d.K) return null; const { all, mine } = groups(), [x, y] = (mine[0] || all[0]).map(i => party[i]); return { say: 'common', traits: [0, 1, 2, 3].filter(q => x[q] == y[q]) }; }
        const left = v => d.wait.filter(i => party[i][d.a] == v).length, v = most([0, 1, 2], q => -left(q)); return { say: 'rare', trait: d.a, value: v, n: left(v) };
      },
      valenok() { // отпинывает лишнее: черту, которая ни при чём, или до трёх зверьков, которые не подходят
        const { d } = g, t = d.type, none = (ids, more) => ids.length ? { say: 'no', no: ids.slice(0, 3), ...more } : null;
        if (t == T.holes || t == T.boat || t == T.falls) return { say: 'notrait', trait: most([0, 1, 2, 3].filter(q => t == T.holes ? q != d.t : t == T.boat ? q != d.a && q != d.b : q != d.a), kinds), keep: true };
        if (t == T.owl) { const fresh = d.wait.filter(i => !d.log.some(l => l[0] == i)), wrong = fresh.filter(i => same(g.party[i], d.secret) < 4); return none(wrong.slice(0, Math.max(0, fresh.length - 2)), { keep: true }); }
        if (t == T.chain || t == T.wizard) return none(d.wait.filter(i => !fits(i)));
        if (t == T.flies) return none(d.wait.filter(i => !d.seq.includes(i)));
        const { all, mine } = groups(), out = from => d.wait.filter(i => !d.sel.includes(i) && !from.some(c => c.includes(i)));
        if (d.sel.length) return none(out(mine), { withSel: true });
        if (out(all).length) return none(out(all));
        const apart = i => d.wait.filter(j => j != i && !all.some(c => c.includes(i) && c.includes(j))), one = most(d.wait, i => apart(i).length); return none(apart(one), { one });
      },
      glaz() { // высматривает один верный ход
        const { d, party } = g, t = d.type;
        if (t == T.holes) { const i = d.sel[0] ?? d.wait[0]; return { say: 'hole', yes: [i], hole: d.map[party[i][d.t]], keep: true }; }
        if (t == T.owl) { const near = d.wait.filter(i => !d.log.some(l => l[0] == i) && same(party[i], d.secret) < 4), i = most(near, q => same(party[q], d.secret)); return i === undefined ? null : { say: 'near', yes: [i], n: same(party[i], d.secret), keep: true }; }
        if (SIZE[t] || t == T.raft) { const { all, mine } = groups(); return { say: 'set', yes: mine[0] || all[0] }; }
        return { say: 'one', yes: [t == T.chain ? link() : d.wait.find(fits)] };
      },
    };
    // Подсказка живёт, пока верна: тайны до конца испытания, советы про ход до следующего хода
    const stamp = h => [g.d.done.length, g.d.type == T.flies ? g.d.step : 0, h.withSel ? '' + g.d.sel : ''].join('|');
    g.canHint = id => id in HINTS && g.lvl >= 1 && g.lvl <= STEPS && g.d.type != null && !g.d.over && (!g.used[id] || g.tea > 0);
    g.hint = id => { // null: герою нечего добавить, подсказка не потрачена
      if (!g.canHint(id)) return null; const h = HINTS[id](); if (!h) return null;
      if (g.used[id]) { if (g.live().some(o => o.who === id && Object.keys(h).every(k => '' + o[k] === '' + h[k]))) return null; g.tea--; } // то же самое второй раз не продаём
      g.used[id] = true; h.who = id; h.at = stamp(h); g.hints.push(h); return h;
    };
    g.live = () => g.hints.filter(h => h.keep || h.at === stamp(h));
    Object.assign(g, { twin, eyes, same, canGo });
    return g;
  }
  return { N, STEPS, LIVES, SIZE, T, create };
})();
if (typeof module !== 'undefined') module.exports = Pohod;
