// Миска в шапке и окно каши. Одно на город, диван, поход и мини-игры. Правил нет: energy.js. Имя, слова и рисунки: energy-config.js. Вид: energy.css.
// const meal = EnergyView.start({ db, el, now, passed, todo, done }). el: кнопка-миска, пустая. passed: сколько мс прошло с прошлого подсчёта, по часам, которые не переводят (город считает сам).
// meal.pay(id): начать партию id. true: миска съедена или партии бесплатны. false: каши нет, окно уже открыто. meal.can(): хватит ли. meal.draw(): обновить миску.
// helper(): кто помогает варить: { img, text } или null. Знает только город.
// todo(): что делать, пока варится: { text, go }. Само окно не открывается никогда: только по нажатию на миску или когда партию начать не на что.
const EnergyView = (() => {
  const { NAME, SHOP, PICS, CFG } = ENERGY, uri = svg => 'data:image/svg+xml,' + encodeURIComponent(svg), made = {}, bowl = k => { const q = Math.round(Math.max(0, Math.min(1, k)) * 4) / 4; return made[q] ??= uri(ENERGY.svg(q)); }, big = n => `+${n.toLocaleString('ru')}`;
  const mins = ms => ms < 6e4 ? 'меньше минуты' : `${Math.ceil(ms / 6e4)} мин`, soft = matchMedia('(prefers-reduced-motion:reduce)');
  function start({ db, el, now = Date.now, passed, todo = () => null, changed = () => {}, opened = () => {}, helper = () => null }) {
    let mark = performance.now(), key = '', shown = '', back = null, busy = false; const own = !passed, live = passed || (() => performance.now() - mark), look = () => Energy.look(db.s, now(), live());
    const veil = document.createElement('div'); veil.className = 'veil mealveil'; veil.hidden = true; veil.innerHTML = '<section class="window panel" role="dialog" aria-modal="true" aria-labelledby="mealname"></section>'; document.body.append(veil); const win = veil.firstChild;
    el.classList.add('meal'); el.type = 'button'; el.onclick = () => open();
    function draw() {
      const q = look(); el.hidden = !q; if (!q) return; const k = [q.all, q.cap].join(); if (k !== key) { key = k; el.innerHTML = `<img src="${bowl(q.all ? Math.max(.25, q.all / q.cap) : 0)}" alt=""><b class="${q.all > 99 ? 'many' : ''}">${q.all}</b>`; el.setAttribute('aria-label', `${NAME.what}: ${ENERGY.count(q.all)}. ${NAME.cost}`); } if (!veil.hidden) fill();
    }
    // Ряд мисок: полные, одна варится, пустые. Сверху докупленные
    const row = q => `<div class="bowls" role="img" aria-label="${ENERGY.count(q.have)} из ${q.cap}">${Array.from({ length: q.cap }, (_, i) => `<img src="${bowl(i < q.have ? 1 : i === q.have ? Math.floor(q.part * 4) / 4 : 0)}" class="${i < q.have ? '' : i === q.have ? 'now' : 'no'}" alt="">`).join('')}</div>`;
    function fill(force) { // перерисовываем, только когда изменилось то, что видно: окно не дёргается
      const q = look(); if (!q) return; const t = q.left ? `${NAME.next} ${mins(q.left)}` : NAME.full, job = q.all < CFG.COST ? todo() : null, pal = helper(), k = [q.all, q.extra, q.cap, Math.floor(q.part * 4), t, job?.text].join('|'); if (k === shown && !force) return; shown = k; const at = win.scrollTop, had = win.contains(document.activeElement) && document.activeElement.dataset.pack;
      win.innerHTML = `<h2 id="mealname">${q.all < CFG.COST ? NAME.empty : NAME.what}</h2>${row(q)}${q.extra ? `<p class="over"><img src="${bowl(1)}" alt=""><b>${big(q.extra)}</b> ${NAME.over}</p>` : ''}<p class="next">${t}</p>${pal ? `<p class="helper"><img src="${pal.img}" alt="">${pal.text}</p>` : ''}
        ${job ? `<div class="acts"><button type="button" class="go" data-job>${job.text}</button></div>` : ''}
        <section class="packs"><h3>${NAME.more}</h3><p class="fake">${SHOP.REAL ? '' : NAME.fake}</p><div>${SHOP.PACKS.map(p => `<button type="button" data-pack="${p.id}"><img src="${uri(PICS[p.id])}" alt=""><b>${big(p.n)}</b><small>${p.name}</small>${p.price ? `<small>${p.price}</small>` : ''}</button>`).join('')}</div></section><p class="sr" role="status"></p>`;
      Kit.cap(win, { close: shut }); win.scrollTop = at; if (had) win.querySelector(`[data-pack="${had}"]`)?.focus({ preventScroll: true });
    }
    function open() { if (!Energy.on(db.s)) return; db.reload(); draw(); back = document.activeElement; veil.hidden = false; fill(true); win.scrollTop = 0; opened(); (win.querySelector('.go') || veil.querySelector('[data-close]'))?.focus({ preventScroll: true }); }
    function shut() { if (veil.hidden) return; veil.hidden = true; (back?.isConnected ? back : el).focus?.({ preventScroll: true }); changed(); }
    const settle = f => { const r = db.change(f); if (own) mark = performance.now(); return r; }; // свой подсчёт закончен, время пошло заново
    // Понарошку: денег никто не просит, каша просто приезжает. Номер покупки выдаётся один раз, а пока миски летят, вторая не начнётся
    function buy(id, b) {
      if (busy) return; const order = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), n = settle(s => { Energy.tick(s, now(), own ? live() : 0); return Energy.give(s, id, order); }); if (!n) return; busy = true; const r = b.querySelector('img').getBoundingClientRect(); draw(); win.querySelector('[role=status]').textContent = `${big(n)}. ${NAME.got}`;
      const to = win.querySelector('.over')?.getBoundingClientRect(); win.querySelector('.over')?.classList.add('pop'); win.scrollTo({ top: 0, behavior: soft.matches ? 'instant' : 'smooth' }); if (to && !soft.matches) for (let i = 0; i < 5; i++) { const e = new Image(); e.src = bowl(1); e.className = 'kfly'; veil.append(e); e.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(.5)` }, { transform: `translate(${r.left + (i - 2) * 34}px,${r.top - 60 - i % 2 * 24}px) scale(1.2) rotate(${(i - 2) * 14}deg)`, offset: .4 }, { transform: `translate(${to.left + to.width / 2}px,${to.top}px) scale(.6)` }], { duration: 620, delay: i * 50, fill: 'both', easing: 'ease-in-out' }).onfinish = () => e.remove(); }
      setTimeout(() => { busy = false; }, 900); changed();
    }
    veil.addEventListener('click', e => { const p = e.target.closest('[data-pack]'); if (p) return buy(p.dataset.pack, p); if (e.target.closest('[data-job]')) { const job = todo(); shut(); job?.go(); } else if (e.target === veil) shut(); });
    addEventListener('keydown', e => { // пока окно открыто, игра под ним клавиш не слышит
      if (veil.hidden) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); shut(); } if (e.code === 'Tab') { const f = [...veil.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetWidth), i = e.shiftKey ? 0 : f.length - 1; if (document.activeElement === f[i] || !veil.contains(document.activeElement)) { e.preventDefault(); f[f.length - 1 - i]?.focus(); } }
    }, true);
    const can = () => Energy.can(db.s, now(), live());
    function pay(id, eat = Energy.spend) {
      const r = settle(s => eat === Energy.spend ? eat(s, id, now(), live()) : eat(s, now(), live())); draw(); if (!r.ok) { open(); return false; }
      if (!r.free && !r.again && el.offsetWidth && !soft.matches) { const b = el.getBoundingClientRect(), e = document.createElement('b'); e.className = 'bite'; e.textContent = '−' + CFG.COST; e.style.left = b.left + b.width / 2 + 'px'; e.style.top = b.bottom + 'px'; document.body.append(e); e.animate([{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-6px) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,14px)', opacity: 0 }], 1100).onfinish = () => e.remove(); }
      return true;
    }
    if (own) { setInterval(() => { if (!document.hidden) draw(); }, 5000); addEventListener('pagehide', () => { if (Energy.on(db.s) && !db.locked) settle(s => Energy.tick(s, now(), live())); }); addEventListener('storage', () => { db.reload(); draw(); }); addEventListener('pageshow', e => { if (e.persisted) { db.reload(); draw(); } }); }
    draw(); return { draw, open, shut, pay, can, get on() { return !veil.hidden; } };
  }
  return { start };
})();
