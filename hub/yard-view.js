// Ремонт на экране корабля: корабль крупно с пустыми местами, под ним шесть домов. От выбранного дома к его месту летит деталь.
// Ниже карточка выбранной детали: кого не хватает, время, цена или дом, который её откроет. Правила в ship.js, рисунки в parts-art.js.
const YardView = (() => {
  const house = id => svgURL(HOUSE[id]), sock = () => svgURL(ICON['🧦']), sr = t => `<span class="sr">${t}</span>`, rare = () => `<img src="${svgURL(Rare.svg)}" alt="">`;
  const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13L10 19L20 6"/></svg>', ARR = '<svg class="arr" viewBox="0 0 40 24" aria-hidden="true"><path d="M3 12H32M22 3L34 12L22 21"/></svg>';
  let pickId = null; // что выбрал игрок. Сам не выбирал: показываем то, что важнее
  const state = (s, id) => { const h = Ship.shelf(s), x = h.parts.find(x => x.p === id); return x ? x.wait ? 'wait' : 'have' : h.work?.p === id ? 'work' : Ship.why(s, id) === 'busy' ? Town.has(s, SHIP.part(id).house) ? 'busy' : 'house' : Ship.why(s, id) || 'hot'; };
  function auto(s) { const q = Next.step(s), h = Ship.shelf(s); return q.do === 'fit' || q.do === 'mend' ? q.p : Ship.waiting(s)[0]?.p || h.work?.p || Next.part(s)?.id || SHIP.PARTS.find(p => !Ship.has(s, p.id))?.id || 'button'; }
  const sel = s => pickId && !(state(s, pickId) === 'have' && Ship.waiting(s).length) ? pickId : auto(s);
  // Черта картинкой и сколько таких есть. Хватает: спокойная, мало: красный бок
  const hand = c => `<span class="hand${c.have < c.want ? ' few' : ''}">${Trait.pic(c.t, c.v)}<em>${Math.min(c.have, c.want)}/${c.want}</em>${sr(`${c.who} ${c.many}: ${c.have} из ${c.want}`)}</span>`;
  const halves = (s, p, now) => `<div class="halves">${['sci', 'eng'].map((r, i) => `<div class="${now === i ? 'now' : now > i ? 'past' : ''}"><span class="cap1"><img src="${YardArt.icon(r)}" alt="">${SHIP.ROLE[r].stage}</span>${Ship.team(s, p, i).map(hand).join('')}</div>`).join('')}</div>`;
  const price = (s, p) => `<span class="cost"><i class="${Ship.cost(s, p) > s.socks ? 'few' : ''}"><img src="${sock()}" alt="Носки:">${Ship.cost(s, p).toLocaleString('ru').replace(/^0$/, 'даром')}</i><i><img src="${svgURL(SIGN.clock)}" alt="Время:">${Span.full(Ship.time(s, p))}</i></span>`;
  function card(s, id, main) {
    const p = SHIP.part(id), st = state(s, id), b = TOWN.build(p.house), top = (text, pic = PartsArt.icon(id)) => `<div class="pt"><img src="${pic}" alt=""><div><b>${p.name}</b>${text}</div></div>`;
    if (st === 'have') return top(`<small>${p.what}</small>`) + TICK; if (st === 'wait') return top('<small>Готово! Осталось поставить</small>');
    if (st === 'work') { const w = Ship.look(s, Date.now()), have = Ship.space(s).rare, can = have >= SHIP.RARE.SPARK; return `${top(`<span class="bar"><i data-part-bar style="width:${w.done * 100}%"></i></span><em data-part-left></em>`)}${halves(s, p, w.stage)}${Ship.space(s).found && w.left > 6e4 ? `<button type="button" class="spark" data-spark ${can ? '' : 'aria-disabled="true"'} aria-label="Озарение: деталь ближе на ${Span.full(Math.min(w.left, SHIP.RARE.SPARK_MS))}. Цена ${Rare.count(SHIP.RARE.SPARK)}, есть ${have}"><svg viewBox="0 0 40 44" aria-hidden="true"><path d="M13 31Q5 25 6 16Q8 4 20 4Q32 4 34 16Q35 25 27 31Z" fill="#fff07a"/><path d="M13 31H27V38Q20 43 13 38Z" fill="#a9b8d8"/></svg><b>−${Span.full(Math.min(w.left, SHIP.RARE.SPARK_MS))}</b><i class="pay">${rare()}${can ? SHIP.RARE.SPARK : `${have}/${SHIP.RARE.SPARK}`}</i></button>` : ''}`; }
    if (st === 'house') return `<button type="button" class="way" data-way="${id}"><img src="${house(b.id)}" alt="">${ARR}<img src="${PartsArt.icon(id)}" alt=""><span><b>${b.name}</b><small>${Town.shelf(s).site?.b === b.id ? 'Строится. Показать' : 'Сначала этот дом'}</small></span></button>`;
    if (st === 'last') return `${top('<small>Самая последняя. Сначала эти:</small>')}<div class="left">${Ship.missing(s).filter(x => x !== id).map(x => `<img src="${PartsArt.icon(x, true)}" alt="${SHIP.part(x).name}">`).join('')}</div>`;
    if (st === 'apart') { const q = Haul.look(s, Date.now()); return `${top('<small>Сначала соберём корабль</small>')}${HaulView.row(q)}`; }
    const wait = st === 'busy' ? `<div class="queue"><img src="${PartsArt.icon(Ship.shelf(s).work?.p)}" alt="">${ARR}<img src="${PartsArt.icon(id)}" alt="">${sr('Мастера заняты, эта деталь следующая')}</div>` : '';
    return `${top(price(s, p))}${halves(s, p, -1)}${wait}${st === 'hot' && main !== 'mend' ? `<button type="button" data-mend="${id}">Чиним</button>` : ''}`;
  }
  const tile = (s, p, on) => { const st = state(s, p.id), b = TOWN.build(p.house), open = Town.has(s, p.house), say = { have: 'стоит на корабле', wait: 'готова, можно ставить', work: 'делают', busy: 'следующая', hot: 'можно делать', poor: 'не хватает носков', last: 'самая последняя', apart: 'сначала корабль', house: 'сначала дом' }[st]; return `<li><button type="button" data-part="${p.id}" class="${st}${open ? '' : ' shut'}${on ? ' sel' : ''}" aria-pressed="${on}" aria-label="${b.name} даёт: ${p.name}, ${say}"><img class="hs" src="${house(p.house)}" alt=""><i>${st === 'have' ? TICK : `<img src="${PartsArt.icon(p.id)}" alt="">`}</i></button></li>`; };
  // full: показать карточку. В самом начале, пока ни одного нужного дома нет, её заменяют капсулы
  const early = s => !pickId && !Ship.shelf(s).parts.length && !Ship.shelf(s).work && !SHIP.PARTS.some(p => Town.has(s, p.house));
  function html(s, main) { const id = sel(s), less = early(s); return `<div class="top"><div class="dock"></div><ul class="from" aria-label="Какой дом какую деталь даёт">${SHIP.PARTS.map(p => tile(s, p, !less && p.id === id)).join('')}</ul><canvas aria-hidden="true"></canvas></div>${less ? '' : `<div class="pcard">${card(s, id, main)}</div>`}`; }

  // Живой рисунок: корабль, нитка от дома к месту и деталь, которая по ней летит
  function run(box, getState, calm) {
    let raf = 0, was = 0, t = 0; const geo = () => { const cv = box.querySelector('canvas'), dock = box.querySelector('.dock'); if (!cv || !dock) return null; const r = cv.getBoundingClientRect(), d = dock.getBoundingClientRect(), W = d.width, H = d.height, k = Math.min(W / 800, H / 385); return { cv, r, W, H, k, x: W / 2 + 22 * k, y: H - 126 * k }; };
    const at = (g, x, y) => { const a = CrashArt.AT.lean, c = Math.cos(a), s = Math.sin(a); return [g.x + (x * c - y * s) * g.k, g.y + (x * s + y * c) * g.k]; };
    function draw(now) {
      raf = requestAnimationFrame(draw); const g = geo(); if (!g || !box.isConnected) return stop(); if (!g.r.width) return; const dt = Math.min(.05, (now - was) / 1000 || 0); was = now; t += dt; const q = Math.min(2, devicePixelRatio || 1), { cv, r } = g; if (cv.width !== Math.round(r.width * q)) cv.width = Math.round(r.width * q); if (cv.height !== Math.round(r.height * q)) cv.height = Math.round(r.height * q);
      const c = cv.getContext('2d'), { s, yard } = getState(), id = sel(s), st = state(s, id), A = PartsArt.AT[id], still = calm(); c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, r.width, r.height);
      c.fillStyle = CrashArt.skin.rug[0]; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(g.W / 2, g.H - 15 * g.k - 4, g.W * .46, 21 * g.k + 5, 0, 0, 7); c.fill(); c.stroke();
      c.save(); c.translate(g.x, g.y); c.rotate(CrashArt.AT.lean); c.scale(g.k, g.k); CrashArt.body(c, t, still, { ...yard, quiet: true, hot: early(s) ? null : ['hot', 'house', 'poor', 'last', 'busy'].includes(st) ? id : yard.hot }); c.restore(); if (early(s) || st === 'have' || st === 'apart' || yard.got) return;
      const b = box.querySelector(`[data-part="${id}"]`)?.getBoundingClientRect(); if (!b) return; const x0 = b.left + b.width / 2 - r.left, y0 = b.top - r.top + 10, [x1, y1] = at(g, A.x + (id === 'motor' ? -48 : 0), A.y - ({ pilot: 50, bell: 45 }[id] || 0)), mx = (x0 + x1) / 2 + (x0 < g.W / 2 ? -1 : 1) * 16, my = Math.min(y0, y1) + Math.abs(y0 - y1) * .35;
      c.lineCap = 'round'; for (const [w, col] of [[7, INK], [3.4, '#ffd45e']]) { c.lineWidth = w; c.strokeStyle = col; c.setLineDash([1, 11]); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); } c.setLineDash([]); if (st === 'work') return;
      const u = still ? .55 : t % 3 / 1.5; if (u > 1.25) return; const e = Math.min(1, u) ** 2 * (3 - 2 * Math.min(1, u)), i = 1 - e, px = i * i * x0 + 2 * i * e * mx + e * e * x1, py = i * i * y0 + 2 * i * e * my + e * e * y1, k = g.k * (.5 + e * .5 + Math.sin(e * Math.PI) * .25); const [bx, by] = id === 'motor' ? [A.x - 48, A.y] : [A.x, A.y - ({ pilot: 50, bell: 45 }[id] || 0)];
      c.save(); c.globalAlpha = u > 1 ? 1 - (u - 1) * 4 : 1; c.translate(px, py); c.rotate(CrashArt.AT.lean * e); c.scale(k, k); c.translate(-bx, -by); PartsArt.part(c, id, t); c.restore();
    }
    const stop = () => { cancelAnimationFrame(raf); raf = 0; }; raf = requestAnimationFrame(draw);
    return { stop, hit(ev) { const g = geo(); if (!g) return null; const x = ev.clientX - g.r.left - g.x, y = ev.clientY - g.r.top - g.y, a = -CrashArt.AT.lean; return PartsArt.find((x * Math.cos(a) - y * Math.sin(a)) / g.k, (x * Math.sin(a) + y * Math.cos(a)) / g.k); } };
  }
  return { html, run, sel, state, early, pick(id) { pickId = id; } };
})();
