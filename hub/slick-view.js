// Гладкие на карте и их окно. Правила slick.js, рисунок slick-art.js, нажатия в hub.js. Здесь только кисти и разметка: на входе мир, на выходе HTML.
// Crew живёт в life.slick: at как в Slick.around, время, тряска и облачко. Ездят по кругу перед кустом, дороги прохожим не занимают, в сохранение не пишут ничего.
const SlickView = (() => {
  const soft = window.matchMedia('(prefers-reduced-motion:reduce)'), { AT, NAME, JUNK, SAY } = SLICK, TAU = Math.PI * 2;
  class Crew {
    constructor(life) { this.life = life; this.at = null; this.st = 'bush'; this.t = life.rng() * 9; this.talk = 5; this.shake = 0; this.say = null; this.x = AT.x; this.y = AT.y; this.z = 0; this.tall = AT.tall; life.slick = this; }
    set(at, rest = false) { this.at = at; this.st = at === 'bush' && rest ? 'rest' : at; if (!at) this.say = null; }
    speak() { if (this.life.calm) return; const t = this.life.pick(SAY[this.st]); if (this.life.canSay(this, t)) this.say = { text: t, t: 2.6 + t.length * .06 }; }
    poke() { if (!this.at) return; for (const a of this.life.talking()) a.say = null; this.shake = 1; this.speak(); }
    step(dt) { if (!this.at) return; this.t += dt; this.shake = Math.max(0, this.shake - dt * 1.4); if (this.say && (this.say.t -= dt) <= 0) this.say = null; if (!this.say && (this.talk -= dt) < 0) { this.talk = 11 + this.life.rng() * 9; if (this.life.talking().length < 2) this.speak(); } }
  }
  // Где капля номер i: скользит туда и обратно с остановками, на краю разворачивается
  function spot(i, t) {
    const [cx, y, r, w] = [[-8, 34, 62, .30], [26, 54, 46, .24], [-46, 66, 34, .42]][i], a = t * w + i * 2.2, s = Math.sin(a), x = Math.sign(s) * Math.pow(Math.abs(s), .7), v = Math.cos(a); return { x: cx + x * r, y, dir: v < 0 ? -1 : 1, lean: v * .09 };
  }
  function collect(v, all, seen) {
    const c = v.life.slick; if (!c?.at || !seen(c.x, c.y + 70, 190, 260)) return; const g = v.g, t = soft.matches ? 0 : c.t, still = !t;
    all.push([c.y, 8, () => { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(c.x + 3, c.y + 1, 76, 16, 0, 0, TAU); g.fill(); g.save(); g.translate(c.x, c.y); g.scale(AT.k + .14, AT.k + .14); SlickArt.bush(g, { t, st: c.st, still, wob: c.shake }); g.restore(); }]);
    if (c.at === 'home') for (let i = 0; i < 3; i++) { const p = spot(i, t); all.push([c.y + p.y, 8, () => { g.save(); g.translate(c.x + p.x, c.y + p.y); g.strokeStyle = '#ffffff66'; g.lineWidth = 7; g.lineCap = 'round'; if (!still) { g.beginPath(); g.moveTo(-p.dir * 20, 3); g.lineTo(-p.dir * (20 + Math.abs(p.lean) * 330), 3); g.stroke(); } g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(2, 1, SlickArt.WHO[i].w * .5 + 6, 7, 0, 0, TAU); g.fill(); g.scale(.5, .5); SlickArt.drop(g, i, { t, still, dir: p.dir, lean: p.lean }); g.restore(); }]); }
  }
  const hit = (v, x, y, near) => { const c = v.life.slick; return c?.at && Math.abs(x - c.x) < Math.max(near, c.at === 'home' ? 108 : 84) && y < c.y + (c.at === 'home' ? 74 : 12) && y > c.y - Math.max(near * 2, c.tall) ? c : null; };
  const box = v => { const c = v.life.slick, z = v.cam.z; return c?.at && [v.sx(c.x - 56), v.sy(c.y - 126), 112 * z, 116 * z]; };

  // ---- окно ----
  const sock = () => svgURL(ICON['🧦']), pic = { rare: () => svgURL(Rare.svg), kasha: () => svgURL(ENERGY.svg(1)) }, word = ([what, n]) => what === 'rare' ? Rare.count(n) : ENERGY.count(n);
  const shelf = s => { const l = Slick.junk(s); return l.length ? `<ul class="junk">${l.map(id => `<li><img src="${SlickArt.junk(id)}" alt=""><span>${JUNK[id][0]}</span></li>`).join('')}</ul>` : ''; };
  // c: { now, live, divan }
  function html(s, c) {
    const a = Slick.look(s, c.now, c.live); if (!a) return ''; const old = Slick.friend(s), him = old && a.at === 'home' ? 'kind' : a.at === 'post' ? 'post' : a.rest ? 'rest' : 'bush';
    const poor = `<p class="none1"><img src="${sock()}" alt=""><span>${Kit.num(Math.floor(a.have))} из ${a.cost}</span></p>${c.divan ? '<a class="btn" href="divan/index.html">На диван</a>' : ''}`, wait = `<p class="none1"><span>${old ? SLICK.WIND : SLICK.WAIT}</span></p>`;
    const go = `<button type="button" class="go" data-trade="${a.no}" aria-label="${old ? 'Поменять' : 'Положить'}: ${a.cost} носков${old ? ' на ' + word(a.gift) : ''}"><span>${old ? '' : 'Положить'}</span><b>${a.cost}</b><img src="${sock()}" alt="">${old ? `<i class="to1" aria-hidden="true"></i><img src="${pic[a.gift[0]]()}" alt=""><b>${a.gift[1]}</b>` : ''}</button>`;
    return `<h2 id="st">${old ? NAME.who : NAME.bush}</h2><div class="mobbox slick"><div class="mob1${old ? ' kind' : ''}"><img class="him" src="${SlickArt.img(him)}" alt="">${old || a.rest ? '' : `<span class="wish" aria-hidden="true"><img src="${sock()}" alt=""></span>`}</div>${old ? `<p class="kin">${a.at === 'home' ? SLICK.KIN : SLICK.POST}</p>` : ''}<div class="treat">${a.rest ? wait : a.poor ? poor : go}</div>${shelf(s)}${old ? `<div class="acts1 two"><button type="button" data-slickgo>Показать</button><button type="button" data-film="slick">Как познакомились</button></div>` : ''}</div>`;
  }
  // Обмен. Уже записан, это только показ: носки летят в куст, он думает и выталкивает вещь. done(): всё показали
  function swap(root, r, old, done) {
    const him = root.querySelector('.him'), btn = root.querySelector('[data-trade]'), box1 = root.querySelector('.mob1'), calm = soft.matches; if (btn) btn.disabled = true; root.querySelector('.wish')?.remove(); if (!him) return done();
    const think = () => { const b = document.createElement('span'); b.className = 'think'; b.innerHTML = '<i></i><i></i><i></i>'; if (!old) box1.append(b); if (!calm) him.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-2.4deg)' }, { transform: 'rotate(2.4deg)' }, { transform: 'rotate(0)' }], { duration: 420, iterations: old ? 1 : 4 }); setTimeout(() => { b.remove(); if (him.isConnected) push(); else done(); }, calm ? 700 : old ? 450 : 1750); };
    const push = () => { const t = root.querySelector('.treat'), j = r.junk; t.innerHTML = `<div class="out1"><img class="gift" src="${pic[r.gift[0]]()}" alt=""><b>+${word(r.gift)}</b>${j ? `<img class="gift j" src="${SlickArt.junk(j)}" alt=""><span><b>${JUNK[j][0]}</b>${JUNK[j][1]}</span>` : ''}</div><button type="button" class="go" data-got>${r.won ? 'Кто там?' : 'Спасибо, куст'}</button>`; if (old) t.querySelector('.go').textContent = 'Ага'; if (!calm) t.querySelectorAll('.gift').forEach((e, i) => e.animate([{ transform: 'translateY(-110px) scale(.3) rotate(-30deg)', opacity: 0 }, { transform: 'translateY(8px) scale(1.12) rotate(6deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 320, fill: 'backwards', easing: 'ease-out' })); done(); };
    if (calm || !btn) return think(); const a = btn.getBoundingClientRect(), b = him.getBoundingClientRect(); let left = 3; for (let i = 0; i < 3; i++) { const e = new Image(), x = a.left + a.width / 2 + (i - 1) * 34, y = a.top; e.src = sock(); e.alt = ''; e.className = 'kfly'; document.body.append(e); e.animate([{ transform: `translate(${x}px,${y}px) scale(.6)` }, { transform: `translate(${(x + b.left + b.width / 2) / 2}px,${Math.min(y, b.top) - 20}px) scale(1.2) rotate(${(i - 1) * 60}deg)`, offset: .55 }, { transform: `translate(${b.left + b.width / 2 - 14}px,${b.top + b.height * .6}px) scale(.3) rotate(${(i - 1) * 160}deg)` }], { duration: 560, delay: i * 90, fill: 'both', easing: 'ease-in-out' }).onfinish = () => { e.remove(); if (!--left) think(); }; }
  }
  const row = s => Slick.friend(s) ? `<button type="button" class="beastrow" data-slick><img src="${SlickArt.img('kind')}" alt=""><span><b>${NAME.who}</b><small>Меняют носки на ${Rare.count(1)}</small></span></button>` : '';
  return { Crew, collect, hit, box, html, swap, row };
})();
