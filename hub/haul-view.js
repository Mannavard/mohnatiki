// Перевозка на картинке: толпа тянет кусок по краю ковра, привезённые куски ждут кучкой, по нажатию прыгают на своё место. Правила в haul.js, сами куски рисует crash-art.js.
// Ходка видна в двух местах: на карте разведки весь путь (scout-view.js), у города вторая половина, когда возвращаются с куском.
const HaulView = (() => {
  const TAU = Math.PI * 2, soft = window.matchMedia('(prefers-reduced-motion:reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LANE = { x0: 10, x1: 190, y: 1540, k: .5 }, PILE = [[430, 1516], [590, 1520], [740, 1514], [300, 1510]], HALF = { bunk: 47, belly: 35, nose: 42, tail: 52 }; // PILE: где лежит первый приехавший, второй. HALF: полширины куска на ковре
  const ids = () => SHIP.HAUL.map(p => p.id), icon = id => CrashArt.chunkIcon(id);
  // Кто тянет: не те, кто ушёл с отрядом. Своих мало: впрягаются герои. Последний сидит сверху и руководит
  function crew(s) { const hero = new Set(World.HEROES.map(h => World.toKey(h.m))), own = s.residents.map(r => r.k).filter(k => !hero.has(k)), list = (own.length > 6 ? own.slice(3) : own).slice(0, 6); for (const id of ['glaz', 'valenok', 'kisel']) if (list.length < 3) list.push(World.toKey(World.HEROES.find(h => h.id === id).m)); return list; }
  // Для карты города. null: везти нечего
  const look = (s, now, live) => { const q = Haul.look(s, now, live); return q && { ...q, crew: crew(s) }; };
  const pulling = v => { const t = v.tow; return !!t && !!t.id && t.p > .5 && !v.hid && !v.mine && !v.place; }, took = (v, k) => pulling(v) && v.tow.crew.includes(k); // took: этот житель сейчас под верёвкой, второго в городе нет
  const at = v => LANE.x0 + (LANE.x1 - LANE.x0) * clamp((v.tow.p - .5) * 2, 0, 1), pile = v => v.tow?.here.length ? [(PILE[0][0] + PILE[Math.min(v.tow.here.length, PILE.length) - 1][0]) / 2, PILE[0][1]] : null;

  function shadow(g, x, y, w) { g.fillStyle = '#33253f38'; g.beginPath(); g.ellipse(x, y + 2, w, w * .2, 0, 0, TAU); g.fill(); }
  // Кусок едет в тапках: так его мягче тащить
  function slippers(g, w) { for (const s of [-1, 1]) { g.save(); g.translate(s * w * .55, -3); g.fillStyle = '#ff8fb5'; g.strokeStyle = INK; g.lineWidth = 3.4; g.beginPath(); g.ellipse(0, 0, 20, 8, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffc4dc'; g.beginPath(); g.moveTo(-2, 1); g.quadraticCurveTo(0, -17, 13, -11); g.quadraticCurveTo(22, -6, 20, 2); g.closePath(); g.fill(); g.stroke(); g.restore(); } }
  function piece(g, id, x, y, t, rot = 0, k = LANE.k) { g.save(); g.translate(x, y - 98 * k); g.rotate(rot); g.scale(k, k); CrashArt.chunk(g, id, t, soft.matches); g.restore(); g.lineJoin = g.lineCap = 'round'; }
  function gang(v) {
    const g = v.g, { id, crew } = v.tow, x = at(v), y = LANE.y, t = soft.matches ? 0 : v.time, heave = soft.matches ? .5 : Math.max(0, Math.sin(t * 2.6)), n = crew.length - 1, w = HALF[id], from = [x + w - 6 + heave * 4, y - 40], last = x + w + 42 + (n - 1) * 46;
    shadow(g, x, y, w + 12); piece(g, id, x + heave * 4, y - 8, v.time, -.05 - heave * .03); g.save(); g.translate(x + heave * 4, y); slippers(g, w); g.restore();
    CrashArt.folk(g, crew[n], { x: x + heave * 4 - 4, y: y - 98, k: .72, dir: 1, rot: soft.matches ? 0 : Math.sin(t * 5.2) * .07, hop: heave > .9 ? 4 : 0 });
    for (const [l, c] of [[9, INK], [4.5, '#ffc531']]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(...from); g.quadraticCurveTo(x + w + 24, y - 24 - heave * 8, last + 14, y - 32); g.stroke(); }
    for (let i = 0; i < n; i++) { const px = x + w + 42 + i * 46; shadow(g, px, y, 19); CrashArt.folk(g, crew[i], { x: px + heave * 5, y, k: .8, dir: 1, rot: .2 + heave * .12, step: soft.matches ? undefined : t * 3.6 + i * 1.7 }); }
  }
  function collect(v, all) {
    if (!v.tow || v.hid || v.mine || v.place) return; if (!v.carry?.haul) v.tow.here.forEach((id, i) => { const [x, y] = PILE[i % PILE.length]; all.push([y, 8, () => { shadow(v.g, x, y, HALF[id] + 10); const t = soft.matches ? 9 : v.time % 4 - i * .25, hop = t > 0 && t < .5 ? Math.sin(t / .5 * Math.PI) * 9 : 0; piece(v.g, id, x, y - hop, v.time, (i % 2 ? -1 : 1) * .07); }]); });
    if (pulling(v)) all.push([LANE.y, 8, () => gang(v)]);
  }
  // Спорят, кто главный: реплика, пауза, ответ другого
  let said = null; function talk(v) { if (!pulling(v)) return []; const n = Math.floor(v.time / 7), t = v.time % 7, c = v.tow.crew, who = n % 2 ? c.length - 2 : c.length - 1; /* отвечает самый дальний: его облачко не закрывает того, кто сверху */ if (t > 3.6) return []; if (said?.n !== n) said = { n, text: TALK.haul[n % TALK.haul.length], t: 0 }; const x = at(v); return [{ x: who === c.length - 1 ? x : x + HALF[v.tow.id] + 42 + who * 46, y: LANE.y, z: 0, tall: who === c.length - 1 ? 172 : 78, say: said }]; }
  function hit(v, x, y, near) {
    if (!v.tow || v.hid || v.mine) return null; for (const [i, id] of v.tow.here.entries()) { const [a, b] = PILE[i % PILE.length]; if (Math.abs(x - a) < Math.max(HALF[id], near) && y < b + 12 && y > b - 108) return ['haul']; }
    if (pulling(v)) { const a = at(v), w = HALF[v.tow.id]; if (x > a - w && x < a + w + 60 + v.tow.crew.length * 46 && y < LANE.y + 14 && y > LANE.y - (x < a + w ? 170 : 80)) return ['tow']; } return null;
  }
  // Поставить: куски прыгают из кучки на свои места, спальня первой. land(id): встал, done: встали все. Записано уже раньше, тут только показ
  function put(v, list, land, done) { const n = list.length, from = Object.fromEntries(list.map((id, i) => { const j = v.tow?.here.indexOf(id) ?? i; return [id, PILE[(j < 0 ? i : j) % PILE.length]]; })); v.carry = { haul: list, from, land, down: [], boat: v.boat === 0 && list.includes('bunk'), t: 0, sec: soft.matches ? .05 : .95 + (n - 1) * .4 + .1, done() { for (const id of list) if (!this.down.includes(id)) land?.(id); done?.(); } }; }
  const age = (c, i) => soft.matches ? 1 : clamp((c.t - i * .4) / .95, 0, 1);
  // Какие куски рисовать стоящими, пока остальные в полёте
  function standing(v) { const got = v.yard?.got || ids(), c = v.carry; return c?.haul ? got.filter(id => !c.haul.includes(id) || age(c, c.haul.indexOf(id)) >= 1) : v.yard?.got; }
  function fly(v) {
    const g = v.g, c = v.carry; if (c.boat) CrashArt.flung(g, clamp(c.t / 1.05, 0, 1), v.time);
    c.haul.forEach((id, i) => { const q = age(c, i), [x0, y0] = c.from[id]; if (q >= 1) { if (!c.down.includes(id)) { c.down.push(id); c.land?.(id); } return; } const [x1, y1] = CrashArt.spot(CrashArt.CX[id], 0), e = q * q * (3 - 2 * q), k = LANE.k + (CrashArt.AT.k - LANE.k) * e; g.save(); g.translate(x0 + (x1 - x0) * e, y0 - 49 + (y1 - y0 + 49) * e - Math.sin(e * Math.PI) * 190); g.rotate(CrashArt.AT.lean * e + (1 - e) * .07 + Math.sin(e * Math.PI) * -.5); g.scale(k, k); CrashArt.chunk(g, id, v.time, soft.matches); g.restore(); g.lineJoin = g.lineCap = 'round'; });
  }
  // Ряд из четырёх кусков: стоит, едет, лежит. Для карточек
  const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13L10 19L20 6"/></svg>';
  const row = q => `<span class="bits">${SHIP.HAUL.map(p => { const st = q.got.includes(p.id) ? 'got' : q.here.includes(p.id) ? 'here' : q.id === p.id ? 'now' : ''; return `<i class="${st}"><img src="${icon(p.id)}" alt="${p.name}${{ got: ': стоит у города', here: ': приехал', now: ': везут' }[st] || ': лежит вдали'}">${st === 'got' ? TICK : ''}</i>`; }).join('')}</span>`;
  const bar = (q, span) => q.id ? `<div class="road"><b data-haul-left>${span(q.left)}</b><span class="bar"><i data-haul-bar style="width:${(q.p * 100).toFixed(1)}%"></i></span></div>` : '';
  const card = (q, span) => `<div class="find1 tug"><p><b>${SCOUT.SAY.wreck[0]}</b>${SCOUT.SAY.wreck[1]}</p>${row(q)}${q.here.length ? '<button type="button" data-put>Поставить</button>' : bar(q, span)}</div>`;
  return { icon, look, crew, pulling, took, at, pile, collect, talk, hit, put, standing, fly, row, bar, card, LANE, PILE };
})();
