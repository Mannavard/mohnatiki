// Новые местные на карте города и их окно. Правила в monster.js, жизнь в mob.js, рисунки в mob-art.js. Здесь только кисти и разметка: на входе мир, на выходе HTML.
const MobView = (() => {
  const soft = window.matchMedia('(prefers-reduced-motion:reduce)'), { of } = MONSTER, TAU = Math.PI * 2;
  // ---- карта ----
  function collect(v, all, seen) {
    for (const m of v.life.mobs?.list || []) { if (!seen(m.x, m.y + 20, 230, 330)) continue; const t = soft.matches ? 0 : m.age, st = m.eat > 0 ? 'eat' : m.st; if (m.id === 'moth') all.push([m.y - 14, 8, () => line(v.g, m, t)]);
      all.push([m.y, 8, () => { const g = v.g; if (m.id !== 'draft' || m.st === 'kind') { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(m.x + 4, m.y + 1, ...of(m.id).shade, 0, 0, TAU); g.fill(); } g.save(); g.translate(m.x, m.y); g.scale(m.k, m.k); MobArt.draw(g, m.id, { t, st, still: !t }); g.restore(); }]); }
  }
  // Верёвка Моли: от голодной остались одни резинки, сытая развесила целые
  function line(g, m, t) {
    const x0 = m.x - 208, x1 = m.x + 208, y = m.y - 138; g.save(); g.lineJoin = g.lineCap = 'round'; for (const x of [x0, x1]) for (const [w, c] of [[15, INK], [7, '#c98f57']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, m.y - 4); g.lineTo(x, y - 6); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(m.x, y + 34, x1, y); g.stroke();
    [-176, -140, 140, 176].forEach((d, i) => { const u = (d + 208) / 416, yy = y + 34 * 2 * u * (1 - u), c = ['#ff5a5f', '#5fc6fb', '#8ed06a', '#ffb13d'][i]; g.save(); g.translate(m.x + d, yy); g.rotate(t ? Math.sin(t * 1.5 + i) * .08 : 0); if (m.st === 'kind') { g.translate(0, 21); g.scale(.72, .72); MobArt.sock(g, 0, 0, 1, 0, c); } else { g.fillStyle = '#fff1d2'; g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(10, 15); g.lineTo(5, 10); g.lineTo(1, 18); g.lineTo(-4, 11); g.lineTo(-10, 16); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = c; g.beginPath(); g.moveTo(-7, 5); g.lineTo(7, 5); g.stroke(); } g.restore(); }); g.restore();
  }
  function hit(v, x, y, near) { for (const m of v.life.mobs?.list || []) { const [w] = MobArt.BOX[m.id]; if (Math.abs(x - m.x) < Math.max(near, w * .42 * m.k) && y < m.y + 10 && y > m.y - Math.max(near * 2, m.tall)) return m; } return null; }
  const box = (v, id) => { const m = v.life.mobs?.get(id); return m && [v.sx(m.x - 60), v.sy(m.y - m.tall * .8), 120 * v.cam.z, m.tall * .75 * v.cam.z]; }; // куда показать пальцем

  // ---- окно ----
  const item = { socks: () => svgURL(ICON['🧦']), rare: () => svgURL(Rare.svg), kasha: () => svgURL(ENERGY.svg(1)) }, word = { socks: n => `${n} носков`, rare: n => Rare.count(n), kasha: n => ENERGY.count(n) };
  const percent = m => Math.round(Math.abs(1 - World.AIDS[m.aid].k) * 100);
  // c: { now, live, span }
  function html(s, id, c) {
    const m = of(id); if (Monster.friend(s, id)) { const n = Monster.shelf(s, id).n, near = n === Monster.isle(s), at = Ship.space(s).worlds.findIndex(w => w.n === n); return `<h2 id="st">${m.name}</h2><div class="mobbox"><div class="mob1 kind"><img class="him" src="${MobArt.img(id, 'kind')}" alt=""></div><p class="kin">${m.kin}</p><div class="perk"><i>${m.gives}</i><p>${m.job} ${percent(m)}%</p></div><div class="acts1 two">${near ? `<button type="button" data-mobgo="${id}">Показать</button>` : at < 0 ? '' : `<button type="button" data-world="${at}">В гости</button>`}<button type="button" data-film="${id}">Как подружились</button></div></div>`; }
    const a = Monster.ask(s, id, c.now, c.live); if (!a) return ''; const pic = item[a.what](), by = m.want.by, all = Math.round(a.need / by);
    const pips = all > 1 ? `<div class="pips" role="img" aria-label="Съедено ${a.fed} из ${a.need}">${Array.from({ length: all }, (_, i) => { const k = Math.max(0, Math.min(1, a.fed / by - i)); return `<i class="${k >= 1 ? 'full' : ''}"><img src="${pic}" alt=""><img class="in" src="${pic}" alt="" style="clip-path:inset(${Math.round(100 - k * 100)}% 0 0 0)"></i>`; }).join('')}</div>` : '';
    const poor = { socks: () => `<p class="none1"><img src="${pic}" alt=""><span>${Kit.num(Math.floor(a.have))} из ${a.n}</span></p>${c.divan ? '<a class="btn" href="divan/index.html">На диван</a>' : ''}`, rare: () => `<p class="none1"><img src="${pic}" alt=""><span>Нужен ${Rare.count(a.n)}. Их дают за детали и подарки</span></p>`, kasha: () => `<p class="none1"><img src="${pic}" alt=""><span>Каша ещё варится</span></p>` };
    return `<h2 id="st">${m.name}</h2><div class="mobbox"><div class="mob1"><img class="him" src="${MobArt.img(id, 'want')}" alt=""><span class="wish" aria-hidden="true"><img src="${pic}" alt=""></span></div>${pips}<div class="treat">${a.ok ? `<button type="button" class="go" data-give="${id}" data-at="${a.fed}" aria-label="${m.verb || 'Угостить'}: ${word[a.what](a.n)}"><span>${m.verb || 'Угостить'}</span><img src="${pic}" alt=""><b>${a.n}</b></button>` : poor[a.what]()}</div></div>`;
  }
  // Угощение летит в рот. Уже записано, это только показ. done(): дожевал
  function eat(root, id, what, done) {
    const him = root.querySelector('.him'), btn = root.querySelector('[data-give]'), wish = root.querySelector('.wish'); if (btn) btn.disabled = true; if (!him) return done(); if (wish) wish.hidden = true; const chew = () => { him.src = MobArt.img(id, 'eat'); if (!soft.matches) him.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07,.93)' }, { transform: 'scale(.97,1.04)' }, { transform: 'scale(1)' }], { duration: 300, iterations: 3 }); setTimeout(done, soft.matches ? 500 : 950); };
    if (soft.matches || !btn) return chew(); const a = btn.getBoundingClientRect(), b = him.getBoundingClientRect(); let left = 3; for (let i = 0; i < 3; i++) { const e = new Image(); e.src = item[what](); e.alt = ''; e.className = 'kfly'; document.body.append(e); const x = a.left + a.width / 2 + (i - 1) * 34, y = a.top; e.animate([{ transform: `translate(${x}px,${y}px) scale(.6)` }, { transform: `translate(${(x + b.left + b.width / 2) / 2}px,${Math.min(y, b.top) - 30}px) scale(1.3) rotate(${(i - 1) * 60}deg)`, offset: .55 }, { transform: `translate(${b.left + b.width / 2 - 14}px,${b.top + b.height * .55}px) scale(.3) rotate(${(i - 1) * 160}deg)` }], { duration: 560, delay: i * 90, fill: 'both', easing: 'ease-in-out' }).onfinish = () => { e.remove(); if (!--left) chew(); }; }
  }
  // Сытая Моль приносит своё: летит через экран с узелком к кошельку
  function bring(n, to) { if (soft.matches || !to.offsetWidth) return; const r = to.getBoundingClientRect(), e = document.createElement('span'); e.className = 'mothfly'; e.innerHTML = `<img src="${MobArt.img('moth', 'kind')}" alt=""><b><img src="${item.socks()}" alt="">+${n}</b>`; document.body.append(e); const x = r.left + r.width / 2 - 45, y = Math.max(8, r.top - 6); e.animate([{ transform: `translate(${innerWidth + 90}px,${innerHeight * .5}px) rotate(-8deg)` }, { transform: `translate(${innerWidth * .6}px,${innerHeight * .28}px) rotate(7deg)`, offset: .45 }, { transform: `translate(${x}px,${y + 40}px) rotate(-5deg)`, offset: .8 }, { transform: `translate(-140px,${innerHeight * .3}px) rotate(-14deg)` }], { duration: 2600, easing: 'ease-in-out', fill: 'both' }).onfinish = () => e.remove(); }
  const row = (s, m) => `<button type="button" class="beastrow" data-mob="${m.id}"><img src="${MobArt.img(m.id, Monster.friend(s, m.id) ? 'kind' : 'want')}" alt=""><span><b>${m.name}</b><small>${Monster.friend(s, m.id) ? m.gives : m.meet[1]}</small></span></button>`;
  const rows = s => { const a = [...Monster.pals(s), ...Monster.around(s).filter(m => !Monster.friend(s, m.id))]; return a.map(m => row(s, m)).join(''); };
  return { collect, hit, box, html, eat, bring, rows, percent, item };
})();
