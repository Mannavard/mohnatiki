// Живые буквы «Глазастый кисель» (вариант 9): названия и крики. Всё остальное набирается обычным шрифтом из look.css.
// Набор функций тот же, что был у пушистых букв (fur.js), поэтому игры зовут его по-прежнему FurText.
//   <h1 data-fur>Город</h1>          розовая надпись;  data-fur="num" синее число;  data-legs добавляет ножки
//   FurText.all(корень, true)        оживить разметку;  FurText.shout(g, текст, x, y, высота буквы, ширина) крик на canvas
//   FurText.number(g, '284', x, y, высота, ширина, t)  число на ножках, t: секунды для бега
const FurText = (() => {
  const FACE = '"M PLUS Rounded 1c"', FONT = FACE + ',Rubik,system-ui,sans-serif', INK = '#33253f', RATIO = 1.34; // высота заглавной буквы это 1/RATIO кегля
  const PAINT = { '': ['#ff7fae', '#dc4a80'], num: ['#5fc6fb', '#2b8fd1'] };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, HOLE = 'О0', TOPS = '8ВДЛРАПБМЗ24';
  let ready = false; const later = [];
  const face = document.fonts.load(`900 40px ${FACE}`, 'АЯ0×').then(() => { ready = true; for (const f of later.splice(0)) f(); }, () => { ready = true; for (const f of later.splice(0)) f(); });

  // Где у буквы дырка (туда садится глаз), макушка и место для блика. В долях кегля от левого верха строки высотой 1em
  const GLYPH = {};
  function glyph(ch) {
    if (GLYPH[ch]) return GLYPH[ch]; const c = document.createElement('canvas'), N = 160, F = 100; c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
    g.font = `900 ${F}px ${FONT}`; const m = g.measureText(ch), base = 50 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; g.fillText(ch, 20, base + 20);
    const d = g.getImageData(0, 0, N, N).data, on = (x, y) => d[(y * N + x) * 4 + 3] > 110; let top = 0, a = 0, Y;
    find: for (; top < N; top++) for (let x = 0; x < N; x++) if (on(x, top)) break find; Y = Math.min(N - 1, top + 13);
    while (a < N && !on(a, Y)) a++; let b = a; while (b < N && on(b, Y)) b++;
    // дырка: пустое место, со всех сторон закрытое буквой. Нужна только у О и нуля
    let hx = .35, hy = .5; if (HOLE.includes(ch)) { const mid = Math.round(20 + m.width / 2), bot = Math.round(base + 20); let u = top, v = bot; while (u < N && on(mid, u)) u++; while (v > u && !on(mid, v)) v--; while (v > u && on(mid, v)) v--; hx = (mid - 20) / F; hy = ((u + v) / 2 - 20) / F; }
    const r = { w: m.width / F, base: base / F, top: (top - 20) / F, sx: (a + Math.min(b - a, 24) / 2 - 20) / F, sy: (Y - 20) / F, hx, hy }; if (ready) GLYPH[ch] = r; return r;
  }
  const GAP = .07, clean = t => t.trim().toUpperCase();
  // Глаз сидит в каждой О и в нуле. Нет ни одной: одна пара выглядывает из-за буквы с широкой макушкой. Над У, И, Е глаза читаются как точки над буквой
  function eyes(text) { const all = [...text]; if (all.some(c => HOLE.includes(c))) return i => HOLE.includes(all[i]) ? 'o' : ''; const q = [...TOPS].find(c => all.includes(c)), at = q ? all.indexOf(q) : -1; return i => i === at ? 'e' : ''; }

  function mount(el) {
    const text = (el.querySelector('.fur-real') || el).textContent.trim(), up = clean(text), kind = eyes(up); let i = 0, at = 0;
    const words = up.split(/\s+/).map(w => { const from = up.indexOf(w, at); at = from + w.length; return [...w].map((c, j) => ({ c, i: i++, k: kind(from + j) })); });
    const real = document.createElement('span'), art = document.createElement('span'); real.className = 'fur-real'; real.textContent = text; art.className = 'fur-art'; art.setAttribute('aria-hidden', 'true');
    const lay = () => {
      const cell = (q, back) => { const v = glyph(q.c); return `<span class="l ${back ? '' : q.k}" style="--i:${q.i};--sx:${v.sx.toFixed(3)}em;--sy:${v.sy.toFixed(3)}em;--hx:${v.hx.toFixed(3)}em;--hy:${v.hy.toFixed(3)}em;--top:${v.top.toFixed(3)}em;--base:${v.base.toFixed(3)}em">${q.c}${q.k && !back ? '<i></i>' : ''}</span>`; };
      art.innerHTML = words.map(w => `<span class="w"><span class="bk">${w.map(q => cell(q, true)).join('')}</span>${w.map(q => cell(q)).join('')}</span>`).join(' ');
      el.style.setProperty('--em', (Math.max(...words.map(w => w.reduce((s, q) => s + glyph(q.c).w + GAP, 0))) + .26).toFixed(3)); };
    el.replaceChildren(real, art); lay(); if (!ready) later.push(() => el.isConnected && lay());
  }

  // ---- canvas: буква рисуется один раз в 100 px и дальше берётся готовой ----
  const STAMP = {}, PX = 120, PAD = .3, disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  function eye(g, x, y, r) { disc(g, x, y, r * 1.18, INK); disc(g, x, y, r * .88, '#fff'); disc(g, x + r * .16, y + r * .1, r * .48, INK); disc(g, x + r * .32, y - r * .1, r * .15, '#fff'); }
  // back: контур. Он кладётся под все буквы сразу, иначе соседняя буква срезает соседку
  function stamp(ch, tone, k, back) {
    const key = ch + tone + k + back; if (STAMP[key]) return STAMP[key]; const v = glyph(ch), c = document.createElement('canvas'), [fill, deep] = PAINT[tone]; c.width = Math.ceil((v.w + 2 * PAD) * PX); c.height = Math.ceil((1 + 2 * PAD) * PX);
    const g = c.getContext('2d'); g.scale(PX, PX); g.translate(PAD, PAD); g.font = `900 1px ${FONT}`; g.lineJoin = 'round';
    const text = (dy, col, w, stroke) => { g.save(); g.translate(0, v.base + dy); g.scale(.01, .01); g.font = `900 100px ${FONT}`; g.lineJoin = 'round'; g.lineWidth = w * 100; g.strokeStyle = g.fillStyle = col; g.strokeText(ch, 0, 0); if (!stroke) g.fillText(ch, 0, 0); g.restore(); };
    if (back) { text(.09, INK, .25); text(0, INK, .25); }
    else { text(.055, deep, .05); text(0, fill, .05); g.save(); g.translate(v.sx, v.sy); g.rotate(-.3); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, .065, .037, 0, 0, 7); g.fill(); g.restore(); if (k === 'o') eye(g, v.hx, v.hy, .15); if (k === 'e') { eye(g, v.w / 2 - .15, v.top - .07, .14); eye(g, v.w / 2 + .15, v.top - .07, .14); } }
    if (ready) STAMP[key] = c; return c;
  }
  // Бегущее число: без глаз и с цифрами одной ширины, иначе глаза скачут с цифры на цифру, а число дрожит
  let digit = 0; const digitW = () => { if (digit) return digit; const w = Math.max(...[...'0123456789'].map(c => glyph(c).w)); if (ready) digit = w; return w; };
  const WIDE = {}; const wide = t => { if (WIDE[t]) return WIDE[t]; const w = [...t].reduce((s, c) => s + (c === ' ' ? .34 : glyph(c).w + GAP), 0); if (ready) WIDE[t] = w; return w; };
  function line(g, text, x, y, px, room, tone, o) {
    const chs = [...text], num = tone === 'num', cw = num ? digitW() : 0, W = num ? chs.length * (cw + GAP) : wide(text), f = Math.min(px * RATIO, room / (W + .26)), kind = num ? () => '' : eyes(text);
    for (const back of [true, false]) { let at = -W / 2; chs.forEach((c, i) => { if (c === ' ') { at += .34; return; } const v = glyph(c), s = stamp(c, tone, back ? '' : kind(i), back), step = (num ? cw : v.w) + GAP, mid = at + step / 2; g.save(); g.translate(x + mid * f, y); g.rotate(o.tilt ? (i % 2 ? 1 : -1) * o.tilt : 0); g.scale(f, f); g.translate(0, .5 - (v.base + v.top) / 2 - .5);
      if (back && o.legs) legs(g, v.base, i, o.t); g.drawImage(s, -v.w / 2 - PAD, -PAD, s.width / PX, s.height / PX); g.restore(); at += step; }); }
  }
  function legs(g, base, i, t) { g.strokeStyle = INK; g.lineWidth = .085; g.lineCap = g.lineJoin = 'round'; for (const side of [-1, 1]) { const s = calm ? 0 : Math.sin(t * 13 + i * 1.9 + (side > 0 ? 3.1 : 0)) * .1, x = side * .11; g.beginPath(); g.moveTo(x, base); g.lineTo(x + s, base + .26); g.lineTo(x + s + .11, base + .26); g.stroke(); } }
  const shout = (g, text, x, y, px, room = 1e9) => line(g, clean(text), x, y, px, room, '', { tilt: .05 });
  const number = (g, text, x, y, px, room, t = 0) => line(g, String(text), x, y, px, room, 'num', { legs: true, t });
  // Где встанет каждая буква строки: середина от середины строки, в кеглях. Для тех, кто двигает буквы по одной
  const cells = text => { const up = clean(text); let at = -wide(up) / 2; return [...up].map(c => { const step = c === ' ' ? .34 : glyph(c).w + GAP; at += step; return { c, x: at - step / 2 }; }); };
  // Приготовить буквы заранее, понемногу, чтобы первый крик не дёрнул игру
  function warm(texts) { face.then(() => { const all = [...new Set(texts.flatMap(t => { const u = clean(t), k = eyes(u); return [...u].map((c, i) => c === ' ' ? '' : c + '|' + k(i)); }))].filter(Boolean); (function some() { for (const q of all.splice(0, 2)) { const [c, k] = q.split('|'); stamp(c, '', k, false); stamp(c, '', '', true); } if (all.length) setTimeout(some, 16); })(); }); }
  return { mount, shout, number, cells, warm, all: (root = document) => root.querySelectorAll('[data-fur]').forEach(mount), jump: el => { el.classList.remove('fur-jump'); void el.offsetWidth; el.classList.add('fur-jump'); } };
})();
