// Таймер стройки поверх карты: полоска со временем, «−20 мин», кнопка ускорения и значок «Готово!». Правил нет, что показать говорит хаб.
// Всё рисуется в точках экрана, поэтому не меняется от приближения и лежит выше деревьев, мохнатиков, Ужасия и облачков.
// Стройка ушла за край: полоска остаётся у края, стрелка показывает, где искать.
// Шрифт, цвета и размер букв берутся из переменных css: --font, --ink, --paper, --gold, --fill, --soft и --timer (hub.css).
const TimerView = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = window.matchMedia('(prefers-reduced-motion:reduce)');
  const css = () => { const c = getComputedStyle(document.documentElement), v = (k, d) => c.getPropertyValue(k).trim() || d; return { font: v('--font', 'system-ui,sans-serif'), ink: v('--ink', '#33253f'), paper: v('--paper', '#fff7e8'), gold: v('--gold', '#ffd45e'), soft: v('--soft', '#dff2fe'), fill: v('--timer-fill', '#5fc6fb'), px: parseFloat(v('--timer', '18')) || 18 }; };

  class Marks {
    constructor(view) { this.v = view; this.list = []; this.css = css(); this.p = null; this.jump = null; this.cells = {}; document.fonts?.addEventListener('loadingdone', () => { this.cells = {}; }); /* шрифт дозагрузился: ширину цифр меряем заново */ }
    get g() { return this.v.g; }
    font(px) { return this.g.font = `700 ${px}px ${this.css.font}`; }
    // Все цифры одной ширины, поэтому текст не дрожит. Без x и y только меряет
    text(t, px, x, y, stroke) {
      const g = this.g, f = this.font(px), cell = this.cells[f] ??= Math.max(...[...'0123456789'].map(d => g.measureText(d).width)); let w = 0; g.textAlign = 'left'; g.textBaseline = 'middle';
      for (const ch of t) { const d = ch >= '0' && ch <= '9', cw = d ? cell : g.measureText(ch).width; if (x !== undefined) { const at = x + w + (d ? (cell - g.measureText(ch).width) / 2 : 0); if (stroke) g.strokeText(ch, at, y); else g.fillText(ch, at, y); } w += cw; } return w;
    }
    // Место под полоску: у края держим и саму полоску, и стрелку. tx, ty: куда показывать
    dock(kind, x, y, w, h, tx, ty) {
      const k = this.v.on.keep(), W = this.v.w, H = this.v.h, away = tx < 0 || tx > W || ty < k.top || ty > H - k.bottom, m = away ? 24 : 8; if (away) { x = tx; y = ty + h / 2; }
      const L = k.left + m, R = W - k.right - m, T = k.top + m, B = H - k.floor - m, l = clamp(x - w / 2, L, Math.max(L, R - w)); let t = clamp(y - h, T, Math.max(T, B - h));
      for (let i = 0; i < 3; i++) for (const q of this.list) if (l < q.l + q.w + 6 && q.l < l + w + 6 && t < q.t + q.h + 8 && q.t < t + h + 8) t = q.t + q.h + 8 + h <= B ? q.t + q.h + 8 : Math.max(T, q.t - h - 8);
      const r = { kind, l, t, w, h, away, tx, ty }; this.list.push(r); return r;
    }
    // Разложить до облачков и имён: они обходят всё, что лежит в tags
    lay() {
      const v = this.v, { px } = this.css; this.list = []; for (const b of v.built) if (b.wait) { const p = TOWN.PLOTS[b.plot], h = TOWN.build(b.b).h, lift = soft.matches ? 0 : Math.abs(Math.sin(v.time * 3.4 + b.plot)) * 12; this.dock('ready', v.sx(p.x), v.sy(p.y + TOWN.BASE - h) - 14, 58 + this.text('Готово!', px + 2), 50, v.sx(p.x), v.sy(p.y - h * .3)).b = { ...b, lift }; }
      const s = v.site; if (s) {
        const b = TOWN.build(s.b), p = TOWN.PLOTS[s.plot], roof = s.stage === 2 ? 14 + 150 * clamp((1 - s.p) / .35, 0, 1) : 14, last = Span.full(v.on.left()); // у младшей единицы место всегда под две цифры
        const w = 48 + this.text(last.replace(/\d+(?=\D*$)/, d => d.padStart(2, '0')), px), tx = v.sx(p.x), ty = v.sy(p.y - 30), out = tx < 0 || tx > v.w, cut = s.cut && !out ? 46 + this.text('−' + s.cut, px - 1) : 0;
        const q = this.dock('site', tx, v.sy(p.y + TOWN.BASE - (s.stage ? b.h : 70) - roof), w + (cut && cut + 6), 40, tx, ty); q.text = last; q.bar = w; if (cut) { if (q.away) q.w = w; else q.cut = { kind: 'cut', l: q.l + w + 6, t: q.t, w: cut, h: 40 }; }
      }
      for (const q of this.list) v.tags.push({ l: q.l, t: q.t - 6, w: q.w, h: q.h + 6 });
    }
    // Что под пальцем. Цель не меньше 44 точек
    hit(x, y) { const on = q => { const dx = Math.max(0, 44 - q.w) / 2, dy = Math.max(4, (46 - q.h) / 2); return x >= q.l - dx && x <= q.l + q.w + dx && y >= q.t - dy && y <= q.t + q.h + dy; }; for (const q of [...this.list].reverse()) { if (q.cut && on(q.cut)) return ['cut']; if (on({ ...q, w: q.cut ? q.bar : q.w })) return [q.kind === 'ready' ? 'ready' : 'timer', q]; } return null; }
    // Время сократилось рывком: «−20 мин» взлетает над полоской. Ждёт, пока карту ничто не закрывает
    leap(ms) { const j = this.jump; this.jump = { ms: ms + (j && j.t < .6 ? j.ms : 0), t: 0 }; }
    step(dt) { const v = this.v, s = v.site; if (this.jump && v.on.clear() && (this.jump.t += dt) > 3.2) this.jump = null; if (!s) this.p = null; else if (this.p === null || this.key !== s.b) { this.p = s.p; this.key = s.b; } else this.p += (s.p - this.p) * Math.min(1, dt * 4); }

    plate(l, t, w, h, bg, line = 3) { const g = this.g; g.fillStyle = bg; g.strokeStyle = this.css.ink; g.lineWidth = line; g.beginPath(); g.roundRect(l, t, w, h, h / 2); g.fill(); g.stroke(); }
    arrow(q, bg) { // нос у края полоски, смотрит на стройку
      const g = this.g, x = q.l + q.w / 2, y = q.t + q.h / 2, a = Math.atan2(q.ty - y, q.tx - x), k = Math.min(q.w / 2 / Math.max(1e-6, Math.abs(Math.cos(a))), q.h / 2 / Math.max(1e-6, Math.abs(Math.sin(a)))), push = soft.matches ? 0 : Math.sin(this.v.time * 5) * 2;
      g.save(); g.translate(x + Math.cos(a) * (k + push), y + Math.sin(a) * (k + push)); g.rotate(a); g.fillStyle = bg; g.strokeStyle = this.css.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(-3, -13); g.lineTo(17, 0); g.lineTo(-3, 13); g.closePath(); g.stroke(); g.fill(); g.restore();
    }
    draw() {
      const g = this.g, c = this.css; g.lineJoin = g.lineCap = 'round'; for (const q of this.list) if (q.kind === 'ready') this.ready(q); else {
        const { l, t, h, bar: w } = q, y = t + h / 2, x = l + 36; if (q.away) this.arrow({ ...q, w }, c.paper); this.plate(l, t, w, h, c.paper);
        g.save(); g.beginPath(); g.roundRect(l + 1.5, t + 1.5, w - 3, h - 3, h / 2); g.clip(); g.fillStyle = c.fill; g.fillRect(l, t, Math.max(8, w * clamp(this.p ?? 0, 0, 1)), h); g.restore(); g.strokeStyle = c.ink; g.lineWidth = 3; g.beginPath(); g.roundRect(l, t, w, h, h / 2); g.stroke();
        this.hammer(l + 21, y); g.fillStyle = c.ink; this.text(q.text, c.px, x, y + 1);
        if (q.cut) { const b = q.cut; g.save(); g.setLineDash([5, 5]); this.plate(b.l, b.t, b.w, b.h, c.soft, 2.4); g.restore(); g.fillStyle = c.ink; for (const dx of [13, 21]) { g.beginPath(); g.moveTo(b.l + dx, y - 7); g.lineTo(b.l + dx + 9, y); g.lineTo(b.l + dx, y + 7); g.fill(); } this.text('−' + this.v.site.cut, c.px - 1, b.l + 34, y + 1); }
        if (this.jump) this.leaped({ ...q, w }); }
    }
    hammer(x, y) { const g = this.g, t = soft.matches ? 0 : Math.max(0, Math.sin(this.v.time * 5)) * .5; g.save(); g.translate(x, y + 7); g.rotate(-.35 + t); g.drawImage(TownView.PIC.hammer, -12, -20, 24, 27); g.restore(); }
    leaped(q) {
      const g = this.g, j = this.jump, k = j.t < .25 ? .6 + j.t * 1.8 : 1.05, up = q.t > this.v.on.keep().top + 78, go = soft.matches ? 26 : 16 + 34 * (1 - (1 - Math.min(1, j.t / 1.2)) ** 3), text = '−' + Span.full(j.ms), px = 27; if (!j.t) return;
      g.save(); g.globalAlpha = clamp((3.2 - j.t) * 2, 0, 1); const w = this.text(text, px) + 26, x = clamp(q.l + q.w / 2, w / 2 + 8, this.v.w - w / 2 - 8), y = up ? q.t - go : q.t + q.h + go; g.translate(x, y); g.scale(k, k); this.plate(-w / 2, -21, w, 42, this.css.paper); g.fillStyle = this.css.ink; this.text(text, px, -w / 2 + 13, 2); g.restore();
    }
    // Готовый дом: золотая плашка с подарком подпрыгивает и ждёт нажатия
    ready(q) {
      const g = this.g, c = this.css, up = q.away ? 0 : q.b.lift; g.save(); g.translate(0, -up); if (q.away) this.arrow(q, c.gold); else { g.fillStyle = c.gold; g.strokeStyle = c.ink; g.lineWidth = 3; const x = clamp(q.tx, q.l + 28, q.l + q.w - 28); g.beginPath(); g.moveTo(x - 11, q.t + q.h - 3); g.lineTo(x, q.t + q.h + 13); g.lineTo(x + 11, q.t + q.h - 3); g.closePath(); g.stroke(); g.fill(); }
      this.plate(q.l, q.t, q.w, q.h, c.gold); const x = q.l + 27, y = q.t + q.h / 2; g.strokeStyle = c.ink; g.lineWidth = 2.6; const box = (a, b, w, h, f) => { g.fillStyle = f; g.beginPath(); g.rect(x + a, y + b, w, h); g.fill(); g.stroke(); }; box(-11, -3, 22, 16, '#ff5a5f'); box(-13, -8, 26, 7, '#ff8a80'); box(-3, -8, 6, 21, '#fffaf0'); g.fillStyle = '#fffaf0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 6, y - 12, 6, 4, s * .5, 0, TAU); g.fill(); g.stroke(); }
      g.fillStyle = c.ink; this.text('Готово!', c.px + 2, q.l + 46, y + 1); g.restore();
    }
  }
  return { Marks };
})();
