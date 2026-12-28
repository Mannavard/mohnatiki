// Пушистые буквы для названий и крупных криков. Кнопки, цифры и описания набираются обычным шрифтом из look.css.
// Меховые буквы. Готового шрифта нет: у каждой буквы свой скелет (осевые линии), мех растёт от него по правилам шкуры.
// Результат буквы: список простых команд {d, f, s, w, dash, cap}: контур, заливка, обводка, толщина. Без фильтров и масок,
// поэтому на Flutter это те же Path + Paint в CustomPainter, один раз сложенные в картинку.
const FurText = (() => {
  const INK = '#33253f', TAU = Math.PI * 2;
  // Высота буквы 100, первое число: ширина. Прописные, вся кириллица.
  const G = {
    'А': [66, 'M4 100L20 2H46L62 100M13 68H53'], 'Б': [66, 'M58 2H8V100H38Q62 100 62 74Q62 48 38 48H8'],
    'В': [66, 'M8 100V2H34Q56 2 56 25Q56 48 34 48H8M34 48Q62 50 62 74Q62 100 36 100H8'], 'Г': [58, 'M56 2H8V100'],
    'Д': [74, 'M3 110V88H71V110M14 88L28 2H60V88'], 'Е': [62, 'M56 2H8V100H58M8 50H48'], 'Ё': [62, 'M56 2H8V100H58M8 50H48M20 -26H20.1M46 -26H46.1'],
    'Ж': [84, 'M42 2V100M6 2Q10 48 42 50Q74 48 78 2M6 100Q10 52 42 50Q74 52 78 100'], 'З': [64, 'M6 14Q14 0 32 0Q56 2 56 25Q56 48 28 48Q62 48 62 74Q62 100 32 100Q12 100 4 84'],
    'И': [78, 'M8 2V100L70 2V100'], 'Й': [78, 'M8 2V100L70 2V100M26 -25Q39 -15 52 -25'], 'К': [74, 'M8 2V100M66 2L16 56M32 42L68 100'],
    'Л': [72, 'M4 100L28 2H64V100'], 'М': [94, 'M6 100L13 2L47 64L81 2L88 100'], 'Н': [68, 'M8 2V100M60 2V100M8 50H60'],
    'О': [76, 'M38 0C82 0 82 100 38 100C-6 100 -6 0 38 0'], 'П': [68, 'M8 100V2H60V100'], 'Р': [66, 'M8 100V2H34Q62 4 62 30Q62 58 34 58H8'],
    'С': [66, 'M60 17Q50 0 35 0C-3 0 -3 100 35 100Q52 100 62 82'], 'Т': [70, 'M3 2H67M35 2V100'], 'У': [68, 'M6 2Q8 52 40 54M62 2L46 70Q38 100 12 100'],
    'Ф': [86, 'M43 -6V106M43 16C-8 16 -8 80 43 80C94 80 94 16 43 16'], 'Х': [74, 'M7 2L67 100M67 2L7 100'], 'Ц': [74, 'M8 2V90H56V2M56 90H72V112'],
    'Ч': [66, 'M8 2V34Q8 58 32 58H58M58 2V100'], 'Ш': [88, 'M8 2V100H80V2M44 2V100'], 'Щ': [98, 'M8 2V90H78V2M43 2V90M78 90H94V112'],
    'Ъ': [70, 'M2 2H22V100H44Q66 98 66 74Q66 50 44 50H22'], 'Ы': [86, 'M8 2V100H28Q50 98 50 74Q50 50 28 50H8M78 2V100'], 'Ь': [66, 'M8 2V100H36Q62 98 62 74Q62 50 36 50H8'],
    'Э': [66, 'M6 16Q16 0 32 0C70 0 70 100 32 100Q14 100 4 84M26 50H58'], 'Ю': [96, 'M8 2V100M8 50H34M62 0C100 0 100 100 62 100C24 100 24 0 62 0'],
    'Я': [66, 'M58 100V2H32Q6 4 6 30Q6 58 32 58H58M30 58L6 100'], '!': [26, 'M13 0V60M13 99H13.1'], '?': [60, 'M6 18Q12 0 30 0Q54 2 54 26Q54 44 30 54V66M30 99H30.1'], '-': [44, 'M8 52H36'], '.': [24, 'M12 99H12.1'],
    ',': [26, 'M15 96L9 114'], ':': [24, 'M12 32H12.1M12 88H12.1'], '…': [84, 'M12 99H12.1M42 99H42.1M72 99H72.1'], '×': [48, 'M7 38L41 74M41 38L7 74'], '+': [52, 'M26 32V76M6 54H46'],
    '0': [70, 'M35 0C78 0 78 100 35 100C-8 100 -8 0 35 0'], '1': [40, 'M8 20L28 2V100'], '2': [64, 'M6 22Q10 0 32 0Q58 2 56 28Q52 50 8 100H60'], '3': [64, 'M6 14Q14 0 32 0Q56 2 56 25Q56 48 28 48Q62 48 62 74Q62 100 32 100Q12 100 4 84'], '4': [66, 'M46 100V2L4 70H62'],
    '5': [64, 'M54 2H12V44Q60 34 60 70Q58 100 30 100Q12 100 4 86'], '6': [66, 'M52 6Q8 10 8 66Q10 100 34 100Q60 98 60 72Q58 48 34 48Q14 50 8 66'], '7': [62, 'M4 2H58L24 100'], '8': [66, 'M33 48C4 46 4 0 33 0C62 0 62 46 33 48C-4 50 -4 100 33 100C70 100 70 50 33 48'], '9': [64, 'M12 94Q56 90 56 34Q54 0 30 0Q4 2 4 28Q6 52 30 52Q50 50 56 34'],
  };
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const n = v => Math.round(v * 10) / 10;

  // Скелет в точки с шагом около 3
  const cache = {};
  function bones(ch) {
    if (cache[ch]) return cache[ch];
    const out = []; let cur, x = 0, y = 0;
    const seg = (f, len) => { const k = Math.max(1, Math.round(len / 3)); for (let i = 1; i <= k; i++) cur.push(f(i / k)); [x, y] = f(1); };
    for (const [, c, a] of G[ch][1].matchAll(/([MLHVQC])([^MLHVQC]*)/g)) {
      const v = a.trim().split(/\s+/).map(Number), X = x, Y = y;
      if (c === 'M') { out.push(cur = [v]); [x, y] = v; continue; }
      const e = c === 'H' ? [v[0], Y] : c === 'V' ? [X, v[0]] : v.slice(-2), len = Math.hypot(e[0] - X, e[1] - Y);
      if (c === 'Q') seg(t => { const u = 1 - t; return [u * u * X + 2 * u * t * v[0] + t * t * v[2], u * u * Y + 2 * u * t * v[1] + t * t * v[3]]; }, len * 1.15);
      else if (c === 'C') seg(t => { const u = 1 - t; return [u * u * u * X + 3 * u * u * t * v[0] + 3 * u * t * t * v[2] + t * t * t * v[4], u * u * u * Y + 3 * u * u * t * v[1] + 3 * u * t * t * v[3] + t * t * t * v[5]]; }, len * 1.3);
      else seg(t => [X + (e[0] - X) * t, Y + (e[1] - Y) * t], len);
    }
    return cache[ch] = out;
  }
  const near = (pts, x, y) => { let m = 1e9; for (const p of pts) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
  // Точки на краю толстой буквы и направление наружу. room = 1 на свободе, меньше внутри О, А, Д, чтобы просвет не зарастал
  function rim(ch, R, gap) {
    const key = ch + R + '/' + gap; if (cache[key]) return cache[key];
    const pts = bones(ch).flat(), res = [];
    for (const [cx, cy] of pts) for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      if (near(pts, x, y) < R - .25 || res.some(q => (q.x - x) ** 2 + (q.y - y) ** 2 < gap * gap)) continue;
      let room = 1; for (const k of [10, 18, 28]) if (near(pts, x + k * Math.cos(a), y + k * Math.sin(a)) < R + k * .7) { room = k === 28 ? .6 : .3; break; }
      res.push({ x, y, a, room });
    }
    return cache[key] = res;
  }
  // Одна прядь: острый изогнутый язычок
  function lock(x, y, a, len, w, bend) {
    const c = Math.cos(a), s = Math.sin(a), h = w / 2, tx = x + c * len - s * bend, ty = y + s * len + c * bend, mx = x + c * len * .55, my = y + s * len * .55;
    return `M${n(x + s * h)} ${n(y - c * h)}Q${n(mx + s * h)} ${n(my - c * h)} ${n(tx)} ${n(ty)}Q${n(mx - s * h * .8)} ${n(my + c * h * .8)} ${n(x - s * h)} ${n(y + c * h)}Z`;
  }
  const disc = (x, y, r, ry = r) => `M${n(x - r)} ${n(y)}A${n(r)} ${n(ry)} 0 1 1 ${n(x + r)} ${n(y)}A${n(r)} ${n(ry)} 0 1 1 ${n(x - r)} ${n(y)}Z`;
  const eye = (x, y, r, lx, ly, line = 3) => [{ d: disc(x, y, r), f: '#fff', s: INK, w: line }, { d: disc(x + lx * r, y + ly * r, r * .56), f: '#24102e' }, { d: disc(x + lx * r - r * .2, y + ly * r - r * .22, r * .2), f: '#fff' }];

  // 1. Пух-мох: круглые радужные буквы, короткий плотный пух, толстый контур с тенью вниз, глаз в букве О
  const RAINBOW = [['#ffb9ab', '#ff5a5f', '#b5213f'], ['#ffe2a0', '#ff9f1c', '#c65a00'], ['#fff8b5', '#ffd23f', '#dc8f00'], ['#d2f7a4', '#5cc85a', '#1f8249'], ['#b4f5f0', '#27b8d6', '#0d6d9c'], ['#bcd6ff', '#3d7be0', '#2745a6'], ['#ffd6ea', '#ff6fa8', '#ba2769']];
  function puh(ch, o) {
    const r = o.r, R = 13, col = RAINBOW[o.i % 7], body = G[ch][1], long = o.shout ? 1.5 : 1;
    const fluff = rim(ch, R - 2, 5).map(p => lock(p.x, p.y, p.a + .25, (8 + r() * 4) * long * p.room + 2, 9, 3 * p.room)).join('');
    const ink = (dy, w) => [{ d: body, s: INK, w: 2 * R + w, dy }, { d: fluff, f: INK, s: INK, w, dy }];
    const fill = { at: [G[ch][0] * .35, 14], r: 118, c: col }, curl = (list, len) => list.map(p => lock(p.x, p.y, p.a + 2.6 + r() * .9, len + r() * 3, 3.4, 2)).join('');
    const inner = rim(ch, R - 4, 8), up = inner.filter(p => Math.sin(p.a) < -.1), low = inner.filter(p => Math.sin(p.a) > .3);
    return [...ink(9, 8), ...ink(0, 8), { d: body, s: fill, w: 2 * R }, { d: fluff, f: fill }, { d: curl(low, 8), f: col[2] }, { d: curl(up, 7), f: col[0] },
      ...(ch === 'О' ? eye(38, 50, o.shout ? 17 : 15, [.2, -.25, 0][o.i % 3], .1, 3.5) : [])];
  }

  // Шкуры. Игра пользуется только «puh», остальные добавляет страница сравнения через FurText.add
  const KIND = { puh: { f: puh, gap: 14, pad: 48, room: 26, tilt: 6 } };

  function paint(cv, L, pad, px) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), k = px * dpr / 100; cv.width = Math.ceil((L.w + 2 * pad) * k); cv.height = Math.ceil((100 + 2 * pad) * k);
    const g = cv.getContext('2d'); g.lineJoin = g.lineCap = 'round';
    const ink = c => { if (typeof c === 'string') return c; const q = c.at ? g.createRadialGradient(...c.at, 0, ...c.at, c.r) : g.createLinearGradient(c.x[0], 0, c.x[1], 0); c.c.forEach((v, i) => q.addColorStop(c.at ? [0, .42, 1][i] : i / (c.c.length - 1), v)); return q; };
    for (const o of L.ops) { const p = o.path || (o.path = new Path2D(o.d)); g.setTransform(k, 0, 0, k, pad * k, (pad + (o.dy || 0)) * k); if (o.f) { g.fillStyle = ink(o.f); g.fill(p); } if (o.s) { g.lineWidth = o.w; g.strokeStyle = ink(o.s); g.setLineDash(o.dash || []); g.stroke(p); } }
  }


  // Расстановка: слова, буквы, наклон и размер. Одна и та же фраза всегда выглядит одинаково
  const DONE = {};
  function place(text, name, shout) {
    const kind = KIND[name], r = rng([...text].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7)); let i = 0;
    return text.toUpperCase().split(' ').map(word => {
      const chs = [...word].filter(c => G[c]), adv = chs.map(c => G[c][0] + kind.gap), total = adv.reduce((a, b) => a + b, 0); let x = 0;
      const letters = chs.map((ch, j) => {
        const o = { i, x, total, shout, first: j === 0, last: j === chs.length - 1 }, key = name + ch + (kind.whole ? JSON.stringify(o) : i % 7 + (shout ? '!' : ''));
        const L = { ch, w: G[ch][0], x, rot: (j % 2 ? 1 : -1) * kind.tilt * (.5 + r() * .5) * (shout ? 1.7 : 1), dy: (r() - .5) * (shout ? 18 : 8), s: 1 + (r() - .4) * (shout ? .22 : .1), lag: r() * 4,
          get ink() { return DONE[key] = DONE[key] || { w: G[ch][0], ops: kind.f(ch, { ...o, r: rng((kind.whole ? i : o.i % 7) * 97 + 13) }) }; } };
        x += adv[j]; i++; return L;
      });
      return { letters, total };
    }).filter(w => w.letters.length);
  }

  // Настоящий текст элемента остаётся для озвучки, рядом встаёт рисованный. Каждое слово переносится целиком.
  function mount(el, now) {
    const text = el.textContent.trim(), name = el.dataset.fur || 'puh', kind = KIND[name], shout = 'shout' in el.dataset, words = place(text, name, shout), all = [];
    const real = document.createElement('span'), art = document.createElement('span'); real.className = 'fur-real'; real.textContent = text; art.className = 'fur-art'; art.setAttribute('aria-hidden', 'true');
    for (const w of words) {
      const box = document.createElement('span'); box.className = 'fur-word';
      for (const L of w.letters) { const cv = document.createElement('canvas'); all.push([cv, L]); box.append(cv);
        cv.style.cssText = `width:${(L.w + 2 * kind.pad) / 100}em;height:${(100 + 2 * kind.pad) / 100}em;margin:${-kind.pad / 100}em ${(kind.gap / 2 - kind.pad) / 100}em;--r:${n(L.rot)}deg;--y:${n(L.dy) / 100}em;--s:${n(L.s * 100) / 100};--d:${-n(L.lag)}s`; }
      art.append(box, ' ');
    }
    el.style.setProperty('--em', (Math.max(0, ...words.map(w => w.total)) + kind.room) / 100); el.replaceChildren(real, art);
    let px = 0; const draw = () => { const size = parseFloat(getComputedStyle(art).fontSize); if (!size || Math.abs(size - px) < 1) return; px = size; for (const [cv, L] of all) paint(cv, L.ink, kind.pad, px); };
    if (now && el.isConnected) draw();
    // Рисуем, когда надпись рядом с экраном; двигаем, только пока видна
    let shown = false, timer; new IntersectionObserver(([e]) => { shown = e.isIntersecting; art.classList.toggle('fur-live', shown); if (shown) draw(); }, { rootMargin: '200px' }).observe(el);
    new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => shown && draw(), 120); }).observe(el);
  }

  // Крик прямо на canvas игры: по центру (x, y), высота буквы px, но не шире room. Буквы растрируются один раз и дальше берутся готовыми
  const STAMP = {}, SPACE = 45;
  const wide = words => words.reduce((a, w) => a + w.total, 0) + SPACE * (words.length - 1);
  function shout(g, text, x, y, px, room = 1e9) {
    const words = place(text, 'puh', true), W = wide(words), k = Math.min(px, room / (W + 26) * 100) / 100, pad = KIND.puh.pad; let at = -W / 2;
    for (const w of words) { for (const L of w.letters) {
      const cv = stamp(L);
      const cw = L.w + 2 * pad, chh = 100 + 2 * pad; g.save(); g.translate(x + (at + L.x + (L.w + KIND.puh.gap) / 2) * k, y + L.dy * k); g.rotate(L.rot * Math.PI / 180); g.scale(L.s * k, L.s * k); g.drawImage(cv, -cw / 2, -chh / 2, cw, chh); g.restore();
    } at += w.total + SPACE; }
  }
  function stamp(L) { const ink = L.ink, key = L.ch + DONE_ID(ink); if (!STAMP[key]) paint(STAMP[key] = document.createElement('canvas'), ink, KIND.puh.pad, 90 / Math.min(window.devicePixelRatio || 1, 2)); return STAMP[key]; }
  // Приготовить буквы криков заранее, по паре за раз, чтобы первый крик не дёрнул игру
  function warm(texts) { const all = texts.flatMap(t => place(t, 'puh', true).flatMap(w => w.letters)); (function some() { for (const L of all.splice(0, 2)) stamp(L); if (all.length) setTimeout(some, 16); })(); }
  let ids = 0; const DONE_ID = ink => ink.id = ink.id || ++ids;
  return { mount, shout, warm, all: (root = document, now = false) => root.querySelectorAll('[data-fur]').forEach(el => mount(el, now)), add: (name, kind) => KIND[name] = kind, tools: { INK, G, n, bones, rim, near, lock, disc, eye },
    jump: el => { el.classList.remove('fur-jump'); void el.offsetWidth; el.classList.add('fur-jump'); } };
})();
