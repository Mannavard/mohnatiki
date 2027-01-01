// Подсказка показом: призрачный палец (на компьютере курсор) делает жест на настоящем экране. Один вид и один ритм на все игры.
// Сверху чистые правила без DOM: plan, frame, Guide. На Dart это обычные классы. Внизу вид: слой поверх игры, он ничего не перехватывает.
// Игра даёт сцены { key, beats, at(имя), play(кадр), stop() }, а что уже показано, помнит world/shown.js. Как подключить: style/README.md.
const Show = (() => {
  const CFG = { FIRST: 1.4, AGAIN: 6, GAP: .8, LOOPS: 3, NAP: 14 }; // секунды: пауза новичку, пауза тому, кто уже видел, между повторами; сколько повторов подряд и отдых после них
  // Жесты: tap нажми, hold держи, pull тяни и отпусти, lead веди. Предметы показа: put появился, hop прыгнул, shake помотал головой, off убран. wait просто ждёт
  const DUR = { tap: 1.15, hold: 2, pull: 3, lead: 2.4, put: .4, hop: .7, shake: .6, off: .05, wait: .6 }, HAND = ['tap', 'hold', 'pull', 'lead'];
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, span = (p, a, b) => clamp((p - a) / (b - a));

  // Список шагов превращается в расписание
  function plan(beats) {
    let t = 0; const list = beats.map(b => { const kind = Object.keys(DUR).find(k => k in b), sec = b.sec ?? DUR[kind]; if (!kind) throw Error('Show: незнакомый шаг'); return { ...b, kind, name: b[kind], t0: t, t1: t += sec }; });
    list.forEach((b, i) => { b.next = HAND.includes(list[i + 1]?.kind); });
    const s = list.find(b => b.still) || list.find(b => HAND.includes(b.kind)) || list[0]; // неподвижная картинка: миг, когда палец нажал
    return { list, len: t, still: s.t0 + (s.t1 - s.t0) * ({ tap: .6, pull: .68, hold: .6, lead: .7 }[s.kind] ?? .99) };
  }
  // Кадр в миг t. hand: { at, from, move, press, a, to, k, fill }, где at, from и to это имена мест. things: предметы по имени
  function frame(p, t) {
    const things = {}; let hand = null, was = null, now = null;
    for (const b of p.list) {
      if (t < b.t0) break; const q = clamp((t - b.t0) / (b.t1 - b.t0)), live = t < b.t1; if (live) now = { ...b, q };
      if (HAND.includes(b.kind)) {
        const end = b.kind === 'pull' || b.kind === 'lead' ? b.to : b.name; if (!live) { was = b.next ? end : null; hand = null; continue; }
        const h = hand = { kind: b.kind, at: b.name, from: was, move: 1, press: 0, a: 1, to: b.to, k: 0, fill: 0 }, come = was ? 1 : ease(q / .2);
        if (b.kind === 'tap') { h.move = ease(q / .42); h.press = Math.min(span(q, .42, .52), 1 - span(q, .64, .76)); h.a = Math.min(come, b.next ? 1 : 1 - ease(span(q, .8, 1))); }
        if (b.kind === 'hold') { h.move = ease(q / .18); h.press = Math.min(span(q, .16, .24), 1 - span(q, .88, .96)); h.fill = span(q, .24, .88); h.a = Math.min(come, 1 - ease(span(q, .92, 1))); }
        if (b.kind === 'pull') { h.move = ease(q / .14); h.press = q < .72 ? span(q, .12, .18) : 0; h.k = ease(span(q, .2, .6)); h.free = q >= .72; h.a = Math.min(come, 1 - ease(span(q, .74, .9))); }
        if (b.kind === 'lead') { h.move = ease(q / .15); h.press = Math.min(span(q, .12, .2), 1 - span(q, .86, .94)); h.k = ease(span(q, .2, .84)); h.a = Math.min(come, 1 - ease(span(q, .92, 1))); }
      } else if (live) hand = null;
      const o = things[b.name]; if (b.kind === 'put') things[b.name] = { html: b.html, at: b.at, size: b.size, from: null, k: 1, scale: o ? 1 : .3 + .7 * ease(q * 1.4) + Math.sin(q * Math.PI) * .2, tilt: 0 };
      if (b.kind === 'off') delete things[b.name];
      if (o && b.kind === 'hop') Object.assign(o, { from: q < 1 ? o.at : null, at: b.to, k: q, scale: 1 + Math.sin(q * Math.PI) * .12 });
      if (o && b.kind === 'shake') o.tilt = live ? Math.sin(q * 18) * 14 * (1 - q) : 0;
    }
    return { hand, things, beat: now };
  }

  // Когда показывать. know(key): игрок это уже умеет. Одна подсказка за раз: первая из списка, которой он ещё не научился
  class Guide {
    constructor(know, { calm = false, cfg = CFG } = {}) { Object.assign(this, { know, calm, cfg, cur: null, top: null, idle: 0, seen: new Set(), force: null, again: null, lost: 0 }); }
    // Ответ: { scene, t } или null. busy: идёт действие, окно или катсцена
    step(dt, list, busy) {
      if (busy) { this.cur = null; this.idle = 0; return null; }
      let s = this.force && list.find(x => x.key === this.force); this.lost = this.force && !s ? this.lost + dt : 0; if (this.lost > 1) this.force = null; /* сцена вот-вот появится: ждём её секунду */ s ||= list.find(x => !this.know(x.key));
      if (!s) { this.cur = this.top = null; return null; } const id = s.key + (s.tag ?? ''); if (id !== this.top) { this.top = id; this.idle = 0; this.cur = null; }
      const C = this.cfg, wait = this.force ? 0 : this.seen.has(id) ? s.again ?? C.AGAIN : s.wait ?? C.FIRST;
      if (!this.cur) { this.idle += dt; if (this.idle < wait) return null; this.cur = { t: 0, n: 0 }; } else this.cur.t += dt;
      const p = s.plan; if (this.calm) return { scene: s, t: p.still }; // картинка стоит, пока игрок не начнёт сам
      if (this.cur.t > p.len + C.GAP) { this.seen.add(id); if (this.force) { this.force = this.cur = null; this.idle = 0; return null; } if (++this.cur.n >= C.LOOPS) { this.cur = null; this.idle = -C.NAP; return null; } this.cur.t = 0; }
      return { scene: s, t: this.cur.t };
    }
    touch() { if (this.cur) this.seen.add(this.top); this.cur = this.force = null; this.idle = 0; }
    // «Как играть»: показать ещё раз, даже если игрок уже умеет. Нажал снова: следующая из тех, что подходят сейчас
    replay(list) { if (!list.length) return null; const i = list.findIndex(x => x.key === this.again), s = list[(i + 1) % list.length]; this.again = this.force = this.top = s.key; this.cur = null; this.idle = 0; return s.key; }
  }

  // ---- вид ----
  const I = '#33253f';
  const FINGER = `<svg viewBox="0 0 64 80"><path d="M25 45V12Q25 4 32 4Q39 4 39 12V32Q47 30 49 36Q57 35 58 43V56Q58 76 38 76H33Q24 76 18 66L6 48Q3 41 9 39Q14 38 18 44L25 52Z" fill="#fffdf6" stroke="${I}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M39 34V44M49 38V46" stroke="${I}" stroke-width="4" stroke-linecap="round"/></svg>`;
  const ARROW = `<svg viewBox="0 0 64 80"><path d="M6 4V60L20 47L30 70L41 65L31 43H50Z" fill="#fffdf6" stroke="${I}" stroke-width="5" stroke-linejoin="round"/></svg>`;
  // Знаки на маленькой плашке: получилось, не подошло, тайна
  const sign = d => `<svg viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="${I}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const SIGN = { yes: `<span class="sh-sign yes">${sign('M4 13L10 19L20 6')}</span>`, no: `<span class="sh-sign no">${sign('M6 6L18 18M18 6L6 18')}</span>`, ask: `<span class="sh-sign ask">${sign('M7 9Q7 4 12 4Q17 4 17 9Q17 12 12 14M12 20V20.1')}</span>` };

  // o: { db, scenes(): список сцен для этого экрана, busy(): сейчас не до подсказок }
  function start({ db, scenes, busy = () => false }) {
    if (!db.s.shown) db.change(Shown.shelf); const soft = matchMedia('(prefers-reduced-motion:reduce)'), G = new Guide(k => Shown.knows(db.s, k), { calm: soft.matches }), plans = {}, held = new Set();
    const el = document.createElement('div'); el.id = 'show'; el.setAttribute('aria-hidden', 'true'); el.hidden = true; el.innerHTML = '<i class="sh-ring"></i><svg class="sh-way"><path/><path/></svg><div class="sh-things"></div><i class="sh-wave"></i><div class="sh-hand"></div>';
    const [ring, way, box, wave, hand] = el.children, live = {}; let mouse = matchMedia('(hover:hover) and (pointer:fine)').matches, list = [], old = 1, last = 0, on = null, kind = '';
    soft.addEventListener('change', () => { G.calm = soft.matches; });
    const ask = () => { old = 0; list = scenes().filter(Boolean); for (const s of list) { const id = s.key + (s.tag ?? ''); s.plan = plans[id] ??= plan(typeof s.beats === 'function' ? s.beats() : s.beats); } };
    // Место: элемент, [x, y], [x, y, ширина, высота] или null, если его сейчас не видно
    function place(s, name) {
      let p = s.at ? s.at(name) : undefined; if (p === undefined && /^[#.[]/.test(name)) p = document.querySelector(name); if (!p) return null;
      if (p.getBoundingClientRect) { const r = p.getBoundingClientRect(), l = Math.max(4, r.left), t = Math.max(4, r.top), w = Math.min(innerWidth - 4, r.right) - l, h = Math.min(innerHeight - 4, r.bottom) - t; if (w < Math.min(24, r.width * .5) || h < Math.min(24, r.height * .5) || !r.width) return null; return { x: l + w / 2, y: t + h / 2, l, t, w, h, r: parseFloat(getComputedStyle(p).borderTopLeftRadius) || 14 }; }
      const [x, y, w, h] = p; if (w) return { x: x + w / 2, y: y + h / 2, l: x, t: y, w, h, r: 24 }; return x < 0 || y < 0 || x > innerWidth || y > innerHeight ? null : { x, y };
    }
    function hide() { if (!on) return; const s = on; on = null; el.hidden = true; for (const k in live) { live[k].remove(); delete live[k]; } s.stop?.(); }
    const touch = () => { G.touch(); hide(); old = 1; };
    function draw(s, t) {
      const f = frame(s.plan, t), h = f.hand, at = h && place(s, h.at), from = h?.from && place(s, h.from), to = h?.to && place(s, h.to), still = G.calm; if (h && !at || h?.to && !to) return hide();
      if (on && on.key !== s.key) hide(); on = s; const top = document.querySelector('dialog[open]') || document.body; if (el.parentNode !== top) top.append(el); el.hidden = false; s.play?.({ ...f, still });
      const size = Math.max(54, Math.min(84, innerWidth * .17)), skin = mouse ? 'mouse' : 'finger'; if (kind !== skin) { kind = skin; hand.className = 'sh-hand ' + skin; hand.innerHTML = mouse ? ARROW : FINGER; }
      hand.style.opacity = wave.style.opacity = ring.style.opacity = way.style.opacity = 0;
      if (h) {
        const a = from || { x: at.x + (h.from ? 0 : 14), y: at.y + (h.from ? 0 : 40) }, k = still ? 1 : h.move, x = (a.x + (at.x - a.x) * k) + (to ? (to.x - at.x) * h.k : 0), y = (a.y + (at.y - a.y) * k) + (to ? (to.y - at.y) * h.k : 0), z = size * (mouse ? .62 : 1);
        hand.style.cssText = `opacity:${h.a};width:${z}px;transform:translate(${x}px,${y}px) ${mouse ? '' : 'rotate(-14deg)'} scale(${1.14 - h.press * .2}) translate(${mouse ? '-9%,-5%' : '-50%,-5%'})`;
        if (h.press > .5 || still) { const w = h.kind === 'hold' ? 46 + h.fill * 46 : 40 + h.press * 26; wave.style.cssText = `opacity:${h.a * .9};width:${w}px;height:${w}px;transform:translate(${x - w / 2}px,${y - w / 2}px)`; }
        if (!s.bare) { const pad = 7 + (still ? 0 : Math.sin(t * 5) * 3), r = at.w ? at : { l: at.x - 30, t: at.y - 30, w: 60, h: 60, r: 60 }; ring.style.cssText = `opacity:${h.a};width:${r.w + pad * 2}px;height:${r.h + pad * 2}px;border-radius:${r.r + pad}px;transform:translate(${r.l - pad}px,${r.t - pad}px)`; }
        if (to && (still || h.kind === 'lead')) { const an = Math.atan2(to.y - at.y, to.x - at.x), tip = (d, l) => `${to.x - Math.cos(an + d) * l} ${to.y - Math.sin(an + d) * l}`, d = `M${at.x} ${at.y}L${to.x} ${to.y}M${tip(.55, 20)}L${to.x} ${to.y}L${tip(-.55, 20)}`; way.style.opacity = h.a; for (const q of way.children) q.setAttribute('d', d); }
      }
      for (const k in live) if (!f.things[k]) { live[k].remove(); delete live[k]; }
      for (const k in f.things) {
        const o = f.things[k], b = place(s, o.at), a = o.from ? place(s, o.from) : null; if (!b) { live[k]?.remove(); delete live[k]; continue; } let e = live[k]; if (!e) { e = live[k] = document.createElement('div'); e.className = 'sh-thing'; box.append(e); } if (e.src !== o.html) { e.src = o.html; e.innerHTML = o.html; }
        const q = ease(o.k), x = a ? a.x + (b.x - a.x) * q : b.x, y = (a ? a.y + (b.y - a.y) * q : b.y) - (a ? Math.sin(o.k * Math.PI) * 46 : 0); e.style.cssText = `${o.size ? `width:${o.size}px;` : ''}transform:translate(${x}px,${y}px) translate(-50%,-50%) scale(${still ? 1 : o.scale}) rotate(${still ? 0 : o.tilt}deg)`;
      }
    }
    (function tick(now) {
      requestAnimationFrame(tick); const dt = Math.min(.05, Math.max(0, (now - last) / 1000 || 0)); last = now; if (document.hidden) return; if ((old += dt) > .12) ask();
      const r = G.step(dt, list, held.size > 0 || busy()); if (r) draw(r.scene, r.t); else hide();
    })(performance.now());
    // Любое касание убирает подсказку сразу, ещё до самой игры, и никогда его не съедает
    addEventListener('pointerdown', e => { mouse = e.pointerType === 'mouse'; held.add(e.pointerId); touch(); }, true); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { held.delete(e.pointerId); }, true);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.movementX | e.movementY) mouse = true; }, { capture: true, passive: true }); addEventListener('blur', () => held.clear()); for (const t of ['keydown', 'wheel']) addEventListener(t, touch, { capture: true, passive: true });
    return {
      did(key) { if (!Shown.knows(db.s, key)) db.change(s => Shown.did(s, key)); old = 1; }, knows: key => Shown.knows(db.s, key),
      replay() { ask(); return G.replay(list); }, touch, get now() { return on?.key || null; }, guide: G,
    };
  }
  // Круглая кнопка «?»: повторяет показ. Одна на всю игру
  const button = id => `<button id="${id}" class="sh-again" type="button" aria-label="Как играть: показать ещё раз"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9Q7 4 12 4Q17 4 17 9Q17 12 12 14M12 20V20.1"/></svg></button>`;
  return { CFG, DUR, SIGN, FINGER, plan, frame, Guide, start, button };
})();
if (typeof module !== 'undefined') module.exports = Show;
