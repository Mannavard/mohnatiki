// Подсказки похода показом. Lesson: чистые сценки к 10 испытаниям, что кто делает и почему. Внизу: где это на экране и когда уместно.
// Сценка знает только то, что и так видно игроку: заказ, сколько просят, какая черта названа. Тайны испытания сюда не передают, это сверяет tools/teach-test.js.
// Актёры в примере свои, не из отряда игрока, поэтому ответ не подсмотреть. Сами сценки ничего в игре не трогают: ни фонари, ни подсказки героев.
const Lesson = (() => {
  const ALL = Array.from({ length: 81 }, (_, n) => [27, 9, 3, 1].map(d => Math.floor(n / d) % 3)), same = (x, y) => x.filter((v, i) => v === y[i]).length, eyes = list => list.reduce((n, m) => n + m[2] + 1, 0);
  // seen: { K, T, trait, order: { a, va, b, vb }, party: мохнатики на экране }. art: { mon, pic, ask, all, yes, no, what }. Ответ: { beats, facts }, facts нужен проверке
  function make(t, seen, art) {
    const { mon, pic } = art, mine = new Set((seen.party || []).map(String)), pick = f => ALL.find(m => !mine.has('' + m) && f(m)) || ALL.find(f), S = 50;
    const put = (n, html, at, size) => ({ put: n, html, at, size }), who = (n, m, at) => put(n, mon(m), at, S), tap = at => ({ tap: at, sec: .85 }), hop = (n, to) => ({ hop: n, to }), no = n => ({ shake: n }), w = sec => ({ wait: 1, sec });
    const card = (html, more = '') => put('card', `<div class="sh-card ${more}">${html}</div>`, 'C'), pair = (q, x, y) => `<span class="${x[q] === y[q] ? 'eq' : 'ne'}">${pic(q, x[q])}${pic(q, y[q])}</span>`, cmp = (x, y, list = [0, 1, 2, 3]) => list.map(q => pair(q, x, y)).join('');
    const dots = (n, of) => `<span class="dots">${'<i class="got"></i>'.repeat(n)}${'<i></i>'.repeat(of - n)}</span>`, look = (n, of) => `<span class="looks">${'<i class="got"></i>'.repeat(n)}${'<i></i>'.repeat(of - n)}</span>`, yes = put('sign', art.yes, 'S'), nope = put('sign', art.no, 'S'), off = (...a) => a.map(n => ({ off: n }));
    const which = card([0, 1, 2, 3].map(q => `<span>${pic(q, 1)}</span>`).join('') + `<span class="what">${art.ask}</span>`), end = [w(.5), ...off('a', 'b', 'c', 'd', 'card', 'sign'), { ...tap('field'), sec: 1.2 }]; // в конце палец зовёт на поляну, ни на кого не показывая
    const [kisel, valenok, glaz] = [[0, 0, 1, 0], [1, 1, 2, 1], [2, 2, 0, 2]];
    return [
      () => { // три норы: зверёк идёт в нору, берут ли его, тайна. Над норами мелькают все черты подряд
        const m = seen.party[seen.first ?? 0], over = f => [0, 1, 2].map(i => put('n' + i, `<div class="sh-card">${f(i)}</div>`, 'n' + i)).map((b, i) => ({ ...b, sec: i === 2 ? .6 : .01 }));
        return { beats: [tap('m'), put('a', mon(m), 'm', 46), { ...tap('h1'), still: true }, hop('a', 'h1'), put('q', art.what, 'n1'), w(.5), { off: 'q' }, hop('a', 'm'), { off: 'a' }, ...[0, 1, 2, 3].flatMap(q => over(i => pic(q, i))), ...over(() => art.ask), w(.6)], facts: { actor: m } };
      },
      () => { const s = pick(m => m[0] === 2 && m[1] === 1), a = pick(m => same(m, s) === 2); return { beats: [put('d', `<div class="sh-dark">${mon(s)}</div>`, 'R2', S), who('a', a, 'L1'), who('b', s, 'L2'), tap('L1'), { ...card(dots(2, 4)), sec: .9 }, no('a'), { ...tap('L2'), still: true }, { ...card(dots(4, 4)), sec: .5 }, who('d', s, 'R2'), yes, ...end], facts: { secret: s, near: a, n: 2 } }; },
      () => { const x = pick(m => m[0] === 0 && m[1] === 2), y = pick(m => m[0] === 1 && m[1] === 2); return { beats: [who('a', x, 'L2'), who('b', y, 'R2'), tap('L2'), tap('R2'), hop('a', 'T0'), hop('b', 'T2'), { ...card(cmp(x, y, [1, 0])), sec: 1.5, still: true }, yes, { ...which, sec: 1 }, ...end], facts: { pair: [x, y], eq: 1, ne: 0 } }; },
      () => { const p = pick(m => m[0] === 1 && m[1] === 0), b = pick(m => same(m, p) === 2), c = pick(m => same(m, p) === 1); return { beats: [who('a', p, 'T1'), who('b', b, 'L2'), who('c', c, 'R2'), tap('R2'), { ...card(cmp(p, c)), sec: .9 }, nope, no('c'), { off: 'sign' }, tap('L2'), { ...card(cmp(p, b)), sec: .9, still: true }, yes, hop('b', 'T0'), ...end], facts: { prev: p, good: b, bad: c } }; },
      () => { const { a, va, b, vb } = seen.order, good = pick(m => m[a] === va && m[b] !== vb), bad = pick(m => m[a] === va && m[b] === vb); // заказ настоящий, он и так висит над поляной, а мохнатики чужие
        return { beats: [{ ...tap('now'), sec: 1.1 }, who('a', good, 'L2'), who('b', bad, 'R2'), w(.3), tap('R2'), no('b'), nope, w(.3), { off: 'sign' }, { ...tap('L2'), still: true }, hop('a', 'T1'), yes, ...end], facts: { good, bad } }; },
      () => ({ beats: [who('a', kisel, 'L2'), who('b', valenok, 'T1'), who('c', glaz, 'R2'), w(.3), hop('c', 'R2'), hop('a', 'L2'), hop('b', 'T1'), w(.3), { ...tap('R2'), still: true }, tap('L2'), tap('T1'), yes, ...end.slice(0, -1), { wait: 1, sec: 3.4, flash: true }], facts: { order: ['c', 'a', 'b'] } }),
      () => { const a = pick(m => m[2] === 1), b = pick(m => m[2] === 0), c = pick(m => m[2] === 2), n = eyes([a, b]); return { beats: [card(look(0, n)), who('a', a, 'L2'), who('b', b, 'R2'), tap('L2'), hop('a', 'T0'), { ...card(look(2, n)), sec: .6 }, { ...tap('R2'), still: true }, hop('b', 'T2'), { ...card(look(3, n)), sec: .6 }, yes, ...end], facts: { target: n, team: [a, b], spare: c } }; },
      () => { const a = pick(m => m[0] === 0), b = pick(m => m[0] === 0 && same(m, a) < 3), c = pick(m => m[0] === 1); return { beats: [who('a', a, 'L1'), who('b', b, 'L2'), who('c', c, 'R2'), tap('L2'), hop('b', 'T1'), { off: 'b' }, tap('R2'), no('c'), nope, { off: 'sign' }, { ...tap('L1'), still: true }, hop('a', 'T1'), { off: 'a' }, tap('R2'), hop('c', 'T1'), yes, { ...which, sec: 1 }, ...end], facts: { queue: [b, a, c], trait: 0 } }; },
      () => { const x = pick(m => m[0] === 2), y = pick(m => same(m, x) === seen.K); return { beats: [who('a', x, 'L2'), who('b', y, 'R2'), tap('L2'), tap('R2'), hop('a', 'T0'), hop('b', 'T2'), { ...card(cmp(x, y)), sec: 1.8, still: true }, yes, ...end], facts: { pair: [x, y] } }; },
      () => { const [x, y, z] = [0, 1, 2].map(v => [[v, v, 1, v], [v, v, v, v]].find(m => m[seen.trait] === v && !mine.has('' + m)) || pick(m => m[seen.trait] === v)); return { beats: [who('a', x, 'L2'), who('b', y, 'R2'), who('c', z, 'R1'), tap('L2'), tap('R2'), tap('R1'), hop('a', 'T0'), hop('b', 'T1'), hop('c', 'T2'), { ...card([0, 1, 2].map(v => `<span class="ne">${pic(seen.trait, v)}</span>`).join('')), sec: 1.5, still: true }, yes, ...end], facts: { team: [x, y, z] } }; },
    ][t]();
  }
  // Что из состояния испытания видно на экране. Всё остальное тайна
  const seenIn = g => { const { d, party } = g, t = d.type; return { party, first: d.wait[0], ...(t === 4 ? { order: { a: d.a, va: d.va, b: d.b, vb: d.vb } } : t === 6 ? { T: d.T } : t === 8 ? { K: d.K } : t === 9 ? { trait: d.a } : {}) }; };
  return { make, seenIn, same, eyes };
})();

// ---- экран ----
const teach = (() => {
  if (typeof document === 'undefined') return null; const $ = q => document.querySelector(q), rect = e => e?.getBoundingClientRect();
  const art = { mon: m => `<div>${mon(m)}</div>`, pic: Trait.pic, ask: Trait.ask, yes: Show.SIGN.yes, no: Show.SIGN.no, what: Show.SIGN.ask };
  function spot(n) {
    if (n === 'field') return $('.meadow'); if (n === 'now') return $('.now'); if (n === 'm') return $('.meadow .slot>button'); if (/^h\d/.test(n)) return document.querySelectorAll('.den>button')[n[1]];
    if (/^n\d/.test(n)) { const r = rect(document.querySelectorAll('.den>button')[n[1]]); return r && [r.x + r.width / 2, r.y + 6]; }
    const r = rect($('.totem .art')); if (!r) return null; const x = r.x + r.width / 2, low = r.bottom - 28, side = r.width / 2;
    return { L1: [x - side - 86, low], L2: [x - side - 32, low], R2: [x + side + 32, low], R1: [x + side + 86, low], T0: [x - 27, low], T1: [x, low], T2: [x + 27, low], C: [x, r.y + 12], S: [x + side, r.y + 34] }[n];
  }
  function lesson(g) { const t = g.d.type, seen = Lesson.seenIn(g), tag = JSON.stringify([seen.order, seen.K, seen.trait, t ? 0 : '' + seen.party[seen.first], g.lvl]); return { key: 'trial.' + t, tag, beats: () => Lesson.make(t, seen, art).beats, at: spot, wait: t === 5 ? 4.6 : 1.3, again: 9, play: t === 5 ? ({ beat }) => { if (beat?.flash && !g.d.taught && !hints.guide.force) { g.d.taught = g.d.show = true; draw(); } } : undefined }; } // светлячки после примера прыгают ещё раз: пока смотрел пример, забыл
  function scenes(g) {
    if ($('dialog.card[open]')) return [$('.card .go') && { key: 'pohod.go', beats: [{ tap: '.card .go' }], wait: 1.1 }];
    if (!g.lvl) { // на старте видно весь поход: мохнатик идёт через испытание домой
      const r = rect($('.start')), h = rect($('.start h1')), q = rect($('.start>.row')), room = r && q.top - h.bottom > 84, y = room && (q.top + h.bottom) / 2, x = k => [r.x + r.width * k, y];
      const walk = [{ put: 'a', html: art.mon([0, 2, 1, 2]), at: 'p0', size: 52 }, { put: 'b', html: `<div class="sh-pic">${sceneIcon(2)}</div>`, at: 'p1', size: 56 }, { put: 'c', html: `<svg viewBox="0 14 100 80">${SCENES.houses()}</svg>`, at: 'p2', size: 74 }, { hop: 'a', to: 'p1' }, { hop: 'a', to: 'p2' }, { off: 'a' }];
      return [$('.start .go') && { key: 'pohod.play', tag: room ? 'walk' : '', beats: [...(room ? walk : []), { tap: '.start .go', still: true }], at: n => ({ p0: x(.2), p1: x(.48), p2: x(.8) })[n], wait: 1.2 }];
    }
    if (g.lvl > 5) return [];
    if (g.d.type == null) { const road = $('.road'), top = road && getComputedStyle(road).position === 'sticky' ? rect(road).bottom : 0, ids = g.map.nodes[g.at].to.filter(id => { const r = rect($(`[data-a="look:${id}"]`)); return r && r.top > top && r.bottom < innerHeight; }); return [ids.length && { key: 'pohod.node', tag: ids.join(), beats: ids.map(id => ({ tap: `[data-a="look:${id}"]`, sec: .95 })), wait: 1.3 }]; }
    if (g.d.over) return []; const face = rect($('.guide:not(:disabled)')), low = face && face.bottom > innerHeight - 4; // герои уехали за край: палец сперва листает
    const guide = g.d.lives < 6 && face && (low ? { key: 'pohod.guide', tag: 'down', beats: [{ lead: 'from', to: 'to' }], bare: true, wait: 2, at: n => [innerWidth / 2, innerHeight * (n === 'from' ? .8 : .45)] } : { key: 'pohod.guide', beats: [{ tap: '.guide:not(:disabled)' }], wait: 2 });
    return g.d.lives < 5 ? [guide, lesson(g)] : [lesson(g), guide];
  }
  return { scenes, art };
})();
if (typeof module !== 'undefined') module.exports = Lesson;
