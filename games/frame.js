// Общая рамка мини-игр: заставка, пауза, итог с носками, рекорд, «Ещё раз», «В город». Как подключить: games/README.md.
function Frame(game) {
  const HOME = '../../index.html', db = World.open(), $ = id => document.getElementById(id), body = document.body, pic = k => svgURL(ICON[k]);
  const plural = (n, [a, b, c]) => { const d = n % 10, h = n % 100; return `${n.toLocaleString('ru')}\u00a0${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; }, SOCKS = ['носок', 'носка', 'носков'];
  const mine = () => Purse.shelf(db, game.id), kinds = game.kinds || [{ id: 'all' }]; let gone = false, bell = false, kind = kinds.find(k => k.id === mine().kind) || kinds[0], round = null, boost = 1, mode = 'home', timer = 0, focusT = 0;
  const town = '<a class="btn" data-town href="' + HOME + '">В город</a>', best = k => mine().best[k.id] || 0;

  const [first, ...rest] = game.title.split(' '); // первое слово живыми буквами, остальные простыми
  const top = document.createElement('div'); top.id = 'frame';
  top.innerHTML = `<header id="hud" class="roped"><a id="tohub" class="btn back" data-town href="${HOME}" aria-label="В город"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20"/></svg></a><button id="bpause" class="chip" type="button" aria-label="Пауза"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></button>
    <div id="stat" class="pill"></div><div id="way" aria-hidden="true"><i></i></div><div id="purse" data-sock><img src="${pic('🧦')}" alt="Носки"><b></b></div><button id="mute" class="chip" type="button" aria-label="Звук"></button></header>
    <section id="home"><h1><span data-fur>${first}</span>${rest.length ? `<span class="sub">${rest.join(' ')}</span>` : ''}</h1>
      <p id="cast" aria-hidden="true">${World.HEROES.map(h => `<span>${game.prop || ''}<img src="${monURL(h.m)}" alt=""></span>`).join('')}</p>
      <div id="kinds" role="group" aria-label="Что играем"></div><p id="record"></p><div class="acts"><button id="begin" class="go" type="button">${game.begin || 'Начать'}</button></div><div id="help"><button id="meal" type="button" hidden></button>${Show.button('how')}${game.setup ? `<button id="setup" type="button">${game.setup.name}</button>` : ''}</div><div class="sr"><p>${game.lead}</p><ul>${World.HEROES.map((h, i) => `<li>${h.name}. ${game.trio[i]}</li>`).join('')}</ul><p>${game.keys}</p></div></section>
    <div id="count" aria-hidden="true" hidden></div><div id="veil" class="veil" hidden><section id="sheet" class="panel window" role="dialog" aria-modal="true" aria-labelledby="st"></section></div>`;
  body.append(top);

  const setMode = m => { mode = F.mode = body.dataset.mode = m; };
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function sheet(html, wait = 0) { $('sheet').innerHTML = html; Kit.cap($('sheet')); $('veil').hidden = false; $('sheet').scrollTop = 0; for (const el of [$('hud'), $('home')]) el.inert = true; clearTimeout(focusT); focusT = setTimeout(() => $('sheet').querySelector('.go')?.focus({ preventScroll: true }), wait); }
  function shut() { $('veil').hidden = true; for (const el of [$('hud'), $('home')]) el.inert = false; }
  const sound = () => { const off = mine().mute; $('mute').innerHTML = `<img src="${pic(off ? '🔇' : '🔊')}" alt="">`; $('mute').setAttribute('aria-pressed', off); game.sound?.(!off); };
  const flip = () => { db.change(() => { const g = mine(); g.mute = !g.mute; }); sound(); };
  function home() {
    if (game.quick && !gone) return begin(); meal.draw();
    clearInterval(timer); $('count').hidden = true; round = null; setMode('home'); shut(); put($('purse').lastChild, db.s.socks.toLocaleString('ru'));
    $('kinds').hidden = kinds.length < 2; const at = kinds.indexOf(kind), side = d => { const k = kinds[(at + d + kinds.length) % kinds.length]; return `<button type="button" class="back ${d > 0 ? 'fwd' : ''}" data-kind="${k.id}" data-d="${d}" aria-label="${d > 0 ? 'Следующая' : 'Предыдущая'}: ${k.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20"/></svg></button>`; };
    $('kinds').innerHTML = side(-1) + `<b aria-live="polite">${kind.name}</b>` + side(1);
    const left = Purse.toBell(db, game.id), town = [left === 0 ? 'Будильник звенит: эта партия вдвое дороже' : left ? `До звонка будильника: ${plural(left, ['партия', 'партии', 'партий'])}` : '', World.perk(db.s, 'tv') ? 'Зрители уже сели' : ''].filter(Boolean).join('. ');
    put($('record'), (db.saved ? best(kind) ? `Рекорд: ${game.score(best(kind))}` : '' : 'Браузер не даёт сохранять: носки пропадут, когда закроешь страницу') + (town ? (best(kind) || !db.saved ? '. ' : '') + town : '')); $('record').hidden = !$('record').textContent;
  }
  // Съесть миску за эту партию. Один номер ест один раз. game.late: партия начинается не сразу (распевка), тогда F.eat() зовёт сама игра. Не хватило: назад на заставку
  function eat() { if (meal.pay(game.id + ':' + round)) return true; round = null; if (mode !== 'home') home(); return false; }
  function begin(show) { if (mode === 'play' || mode === 'count') return; /* второй клик вдогонку вторую партию не начинает */ if (!game.quick && !meal.can()) return meal.open(); F.teach = show === true; hints.did(game.id + '.begin'); clearInterval(timer); $('count').hidden = true; shut(); round = Purse.roundId(); if (!game.quick && !game.late && !eat()) return; bell = Purse.toBell(db, game.id) === 0; boost = Purse.boost(Purse.levels(db.s)) * (bell ? Purse.BELL_MUL : 1); setMode('play'); F.hud('', 0, 0); $('begin').blur(); game.start(kind.id, Purse.levels(db.s)); }
  function pause() {
    if (mode !== 'play' && mode !== 'count') return; $('sheet').classList.remove('party'); clearInterval(timer); $('count').hidden = true; setMode('pause'); game.pause?.();
    sheet(`<h2 id="st">Пауза</h2><p>${game.rest || 'Мохнатики замерли и делают вид, что так и стояли.'}</p><div class="acts"><button class="go" type="button" data-a="resume">Дальше</button><button type="button" data-a="again">Сначала</button>${game.replay ? Show.button('bshow') : ''}<button type="button" data-a="mute">${mine().mute ? 'Включить звук' : 'Выключить звук'}</button>${town}</div><p><small>${game.quick ? 'Куча подождёт. Она никуда не ходит.' : 'Если уйти сейчас, носки за эту партию не дадут.'}</small></p>`);
  }
  function resume() { // после паузы короткий отсчёт, чтобы пальцы успели вернуться
    if (mode !== 'pause') return; shut(); setMode('count'); let n = 3; const el = $('count'), show = () => { el.textContent = n; el.hidden = false; }; show(); clearInterval(timer);
    timer = setInterval(() => { if (--n) return show(); clearInterval(timer); el.hidden = true; setMode('play'); game.resume?.(); }, 500);
  }
  // r: { head, big, text, rows: [[что, сколько]], socks, score, xp }
  function finish(r) {
    if (!round || mode === 'end') return; setMode('end'); const fans = Purse.fans(db.s, r.socks), hero = boost / (bell ? Purse.BELL_MUL : 1), got = Purse.finish(db, game.id, round, { ...r, socks: r.socks + fans, kind: kind.id }) || { socks: 0, grew: [], rec: false, best: best(kind) };
    put($('purse').lastChild, db.s.socks.toLocaleString('ru'));
    $('sheet').classList.toggle('party', got.rec);
    sheet(`${got.rec ? '<h2 id="st" data-fur>Рекорд!</h2>' : `<h2 id="st">${r.head}</h2>`}<div class="big">${r.big}</div><p class="won"><img src="${pic('🧦')}" alt=""> <b>+${plural(got.socks, SOCKS)}</b></p><div id="extra"></div>
      ${got.grew.length ? `<p class="grew"><b>Подросли!</b> ${got.grew.map(h => `${h.name}: уровень ${h.l}`).join(', ')}</p>` : ''}
      <details><summary>Подробнее</summary><p>${r.text}</p><dl>${[...r.rows, ['Рекорд', game.score(got.best)], ...(hero > 1 ? [['Надбавка за уровни героев', `+${Math.round((hero - 1) * 100)}%`]] : []), ...(bell ? [['Будильник прозвенел', `×${Purse.BELL_MUL}`]] : []), ...(fans ? [['Зрители из Телетеатра кинули', `+${fans}`]] : [])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>
      ${db.saved ? '' : '<p class="grew">Браузер не даёт сохранять: носки пропадут, когда закроешь страницу.</p>'}
      <div class="acts"><button class="go" type="button" data-a="again">Ещё раз</button><button type="button" data-a="home">${kinds.length > 1 ? 'Выбрать другое' : 'К началу'}</button>${town}</div>`, 700); FurText.all($('sheet'));
    Reel.put($('extra'), { db, what: 'round', id: round, done: () => put($('purse').lastChild, db.s.socks.toLocaleString('ru')) });
  }
  const meal = EnergyView.start({ db, el: $('meal'), todo: () => ({ text: 'В город', go: () => document.querySelector('#tohub').click() }) });
  const F = {
    eat, leave() { gone = true; if (parent !== window) parent.postMessage('mohnatiki:home', '*'); else location.href = HOME; }, // game.quick: без заставки, каши и итога (разбор завала). Кончила сама, leave() ведёт в город
    // Вторая попытка посреди партии: предложить в элементе box. Один раз за партию
    again: (box, o) => { db.change(s => Bonus.slip(s, 'again', round)); return Reel.put(box, { db, what: 'again', id: round, ...o }); },
    db, mode, sheet, shut, home, pause, plural, mine, finish, save: fn => db.change(() => fn(mine())),
    get boost() { return boost; } /* уровни на начало партии */, get best() { return best(kind); },
    hud(text, socks, part) { put($('stat'), text); $('stat').hidden = !text; put($('purse').lastChild, '+' + socks + (bell ? ' ×' + Purse.BELL_MUL : '')); const w = Math.round(part * 200) / 2 + '%', i = $('way').firstChild; if (i.style.width !== w) i.style.width = w; },
  };
  top.addEventListener('click', e => {
    const k = e.target.closest('[data-kind]'); if (k) { kind = kinds.find(x => x.id === k.dataset.kind); db.change(() => { mine().kind = kind.id; }); home(); $('kinds').querySelector(`[data-d='${k.dataset.d}']`).focus(); return; }
    if (e.target.closest('[data-town]') && parent !== window) { e.preventDefault(); parent.postMessage('mohnatiki:home', '*'); return; } // открыты внутри города
    if (e.target.closest('#bshow')) { resume(); game.replay(); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'resume') resume(); else if (a === 'again') begin(); else if (a === 'home') home(); else if (a === 'mute') { flip(); e.target.closest('button').textContent = mine().mute ? 'Включить звук' : 'Выключить звук'; } else game.setup?.on(a);
  });
  $('begin').onclick = () => begin(); $('how').onclick = () => begin(true); $('bpause').onclick = pause; $('mute').onclick = flip; if (game.setup) $('setup').onclick = () => { $('sheet').classList.remove('party'); game.setup.open(); };
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'pause') resume(); else if (mode === 'home') { if (!$('veil').hidden) { game.setup?.on('close'); home(); } } else pause(); } if (e.code === 'KeyM') flip(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('storage', () => { db.reload(); if (mode === 'home' && $('veil').hidden) home(); });
  addEventListener('pageshow', e => { if (e.persisted) { db.reload(); if (mode === 'home') home(); } });
  // Подсказки показом: на заставке палец на кнопке, в игре сцены даёт сама игра. teach: игрок нажал «?», показать даже то, что он умеет
  const hints = F.hints = Show.start({ db, scenes: () => mode === 'home' ? [{ key: game.id + '.begin', beats: [{ tap: '#begin' }], wait: 2 }] : mode === 'play' ? game.scenes?.() || [] : [], busy: () => meal.on || !$('veil').hidden || mode === 'play' && !!game.busy?.() });
  Frame.now = F; // для проверок из консоли
  setTimeout(() => { sound(); home(); FurText.all(); }); // сначала игра досоздаёт своё
  return F;
}
