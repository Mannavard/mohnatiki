// Правила оркестра: ноты, попадания, комбо, носки. Ни DOM, ни звука, ни часов: время песни в секундах приходит снаружи.
// Три вида нот. k: макаронина Киселя, левая рука, держать. v: горошина Валенка, правая рука. g: яичница Глазуньи, обе руки разом.
const Orkestr = (() => {
  const HIT = { nose: .06, ok: .135, early: .2 };   // «в нос», «сойдёт», а раньше этого мохнатик чихает и ноту теряет
  const TAIL = .2;                                   // макаронину можно отпустить чуть раньше конца
  const KASHA_FROM = 5, HEAT = 10;                   // с какого комбо каша его спасает; каждые HEAT нот подряд зал разогревается
  const PAY = { nose: 1.05, ok: .75, half: .4, heat: 5, guest: 22, least: 5 }; // guest: гонорар за выход, по носку с попадания, не больше
  // Из каждой пары букв 8 восьмых: левая строка Кисель, правая Валенок. k начало макаронины, = тянется, v горошина, g яичница
  const SONGS = [
    { id: 'march', name: 'Чих-марш', note: 'шагом', bpm: 100, pay: 1.6, bars: 23, seed: 26, minor: false, bank: ['k===....|....v.v.', '........|v...v...', 'k==.k==.|........', '........|v.v.v...', 'k===g...|........', '....g...|v.v.....'], end: 'g...g...|........' },
    { id: 'polka', name: 'Полька мокрого платка', note: 'вприпрыжку', bpm: 118, pay: 1.1, bars: 28, seed: 70, minor: true, bank: ['k=..k=..|..v...v.', '........|v.v.vv..', 'k===....|....v.vv', '..g...g.|v...v...', 'k=..g...|......v.', '........|vv..vv..', 'k==.k==.|......v.'], end: 'g..g..g.|........' },
    { id: 'galop', name: 'Галоп насморка', note: 'держите носы', bpm: 134, pay: 1, bars: 32, seed: 232, minor: true, bank: ['k===k===|..v...v.', '........|vv.vv.v.', 'k=======|..v.v.v.', '..g...g.|vv..v...', 'k=.k=...|.....vv.', 'g..g..g.|........', '........|v.vvv.v.', 'k===....|.v.v.vv.'], end: 'g.g...g.|........' },
    { id: 'impro', name: 'Импровизация', note: 'никто не знает нот', bpm: 112, pay: 1.15, bars: 26, seed: null, minor: false, bank: ['k===....|....v.v.', 'k==.k==.|..v...v.', '........|v.v.vv..', '..g...g.|v...v...', 'k===g...|......v.', 'k=======|..v...v.', '........|vv..v.v.'], end: 'g..g..g.|........' },
  ];
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // Партитура: { step, lead, end, chords: [[тон, минор]], notes: [{ id, k, t, len, bar, p: высота MIDI }] }. Первый такт пустой: отсчёт
  function score(song, seed = song.seed ?? 1) {
    const R = rng(seed), pick = a => a[Math.floor(R() * a.length)], step = 30 / song.bpm, ROOT = 57, scale = song.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    const round = pick([[0, 3, 4, 0], [0, 5, 3, 4], [0, 4, 0, 4], [0, 3, 0, 4]]), notes = [], chords = [], bank = [...song.bank];
    // Куплет из четырёх тактов A B A C. Сперва рисунки попроще: банк упорядочен от лёгких к трудным
    let phrase = []; const pat = [];
    for (let b = 0; b < song.bars - 1; b++) { if (b % 8 === 0) { const open = Math.min(bank.length, 3 + Math.floor(b / 4)), set = bank.slice(0, open), a = pick(set), rest = set.filter(x => x !== a), c = pick(rest); phrase = [a, c, a, pick(rest)]; } pat.push(phrase[b % 4]); }
    pat[pat.length - 1] = song.end; let deg = 4;
    pat.forEach((p, b) => {
      const c = b === pat.length - 1 ? 0 : round[b % 4], bar = b + 1, [L, V] = p.split('|'); chords.push(c);
      for (let i = 0; i < 8; i++) for (const row of [L, V]) { const ch = row[i]; if (ch === '.' || ch === '=') continue;
        let len = 1; while (ch === 'k' && row[i + len] === '=') len++;
        // Мелодия шагает рядом, а на сильную долю садится на аккорд
        deg = i % 4 === 0 ? c + pick([0, 2, 4]) : deg + pick([-2, -1, -1, 1, 1, 2]); deg = Math.max(0, Math.min(10, deg));
        notes.push({ id: 0, k: ch, t: (bar * 8 + i) * step, len: ch === 'k' ? len * step * .9 : 0, bar, p: ROOT + scale[deg % 7] + 12 * Math.floor(deg / 7) + (ch === 'g' ? 12 : ch === 'k' ? -12 : 0) }); }
    });
    notes.sort((a, b) => a.t - b.t); notes.forEach((n, i) => { n.id = i; });
    return { song, step, scale, root: ROOT, chords, notes, end: song.bars * 8 * step + .6 };
  }

  // Для импровизации: случайная партитура, где работы хватает всем троим
  function fresh(song, rand) { for (let i = 0; ; i++) { const s = score(song, rand() * 2 ** 32 >>> 0), few = k => s.notes.filter(n => n.k === k).length < s.notes.length * .12; if (i > 40 || !['k', 'v', 'g'].some(few)) return s; } }

  // Что даёт уровень героя
  const gifts = ([k, v, g]) => ({ kasha: 1 + Math.floor((k - 1) / 4), kick: 2 + (v >= 5 ? 1 : 0) + (v >= 10 ? 1 : 0), find: 1 + Math.floor(g / 5) });

  // Концерт: down/up от игрока, update по часам. События складываются в ev: их превращают в звук и крошки
  class Concert {
    constructor({ sheet, levels = [1, 1, 1], boost = 1 }) {
      this.sheet = sheet; this.gifts = gifts(levels); this.boost = boost; this.notes = sheet.notes.map(n => ({ ...n, s: 0, q: 0 })); // s: 0 летит, 1 тянется, 2 сыграна, 3 мимо
      this.head = 0; this.combo = 0; this.kasha = this.gifts.kasha; this.t = 0; this.done = false; this.ev = []; this.held = null; this.raw = 0; this.sum = 0;
      this.s = { nose: 0, ok: 0, half: 0, miss: 0, combo: 0, heat: 0, saved: 0, found: 0, blow: 0, by: [0, 0, 0] };
    }
    get socks() { return Math.round((this.raw * this.sheet.song.pay + Math.min(PAY.guest, this.s.by[0] + this.s.by[1] + this.s.by[2])) * this.boost); }
    get quality() { return this.sum / this.notes.length; } // 0..1, доля от идеального концерта
    emit(t, n, o = {}) { this.ev.push({ t, n, ...o }); }
    judge(d) { return Math.abs(d) <= HIT.nose ? 'nose' : 'ok'; }
    good(n, q, frac = 1) { // нота попала
      n.s = 2; n.q = q; this.s[q]++; this.s.by['kvg'.indexOf(n.k)]++; this.sum += (q === 'nose' ? 1 : q === 'ok' ? .75 : .5) * frac; this.raw += PAY[q] * frac;
      const was = this.combo; if (q !== 'half' && frac === 1) this.combo += n.k === 'v' && q === 'nose' ? this.gifts.kick : 1;
      this.s.combo = Math.max(this.s.combo, this.combo);
      if (n.k === 'g' && q === 'nose') { this.raw += this.gifts.find; this.s.found += this.gifts.find; this.emit('found', n, { k: this.gifts.find }); }
      if (Math.floor(this.combo / HEAT) > Math.floor(was / HEAT)) { this.s.heat++; this.raw += PAY.heat; this.emit('heat', n, { k: Math.floor(this.combo / HEAT) }); }
    }
    miss(n, early) {
      n.s = 3; this.s.miss++;
      if (this.combo >= KASHA_FROM && this.kasha > 0) { this.kasha--; this.s.saved++; this.emit('kasha', n); } else { this.emit('miss', n, { early, lost: this.combo }); this.combo = 0; }
    }
    // side: 'l' | 'r'. any: одна кнопка на всё (пробел, мышь, палец посередине)
    down(side, t, any = false) {
      if (this.done) return; let n = null;
      for (let i = this.head; i < this.notes.length; i++) { const c = this.notes[i]; if (c.t - t > HIT.early) break; if (c.s || t - c.t > HIT.ok) continue; if (any || c.k === 'g' ? !c.half || c.half.side !== side : c.k === (side === 'l' ? 'k' : 'v')) { n = c; break; } }
      if (!n) { this.s.blow++; this.emit('blow', null, { side }); return; }
      const d = t - n.t; if (d < -HIT.ok) { this.miss(n, true); return; }
      if (n.k === 'g' && !any && !n.half) { n.half = { side, d }; this.emit('half', n, { side }); return; }
      const q = this.judge(n.half && Math.abs(n.half.d) > Math.abs(d) ? n.half.d : d);
      if (n.k === 'k') { n.s = 1; n.q = q; n.side = any ? '*' : side; this.held = n; this.emit('slurp', n, { q }); return; }
      this.good(n, q); this.emit('hit', n, { q });
    }
    up(side, t, any = false) {
      const n = this.held; if (!n || n.side !== (any ? '*' : side)) return;
      if (t < n.t + n.len - TAIL) { this.held = null; const f = Math.max(.2, Math.min(1, (t - n.t) / n.len)); this.good(n, n.q, f * .8); this.emit('bite', n, { f }); } else this.finish(n);
    }
    finish(n) { this.held = null; this.good(n, n.q); this.emit('slurped', n, { q: n.q }); }
    update(t) {
      if (this.done) return; this.t = t;
      if (this.held && t >= this.held.t + this.held.len) this.finish(this.held);
      for (let i = this.head; i < this.notes.length && this.notes[i].t < t - HIT.ok; i++) { const n = this.notes[i]; if (n.s) continue; if (n.half) { this.good(n, 'half'); this.emit('halfhit', n); } else this.miss(n, false); }
      while (this.head < this.notes.length && this.notes[this.head].s > 1) this.head++;
      if (t >= this.sheet.end) { if (this.held) this.finish(this.held); this.done = true; this.raw = Math.max(this.raw, PAY.least); this.emit('end', null); }
    }
    get xp() { const b = this.s.by; return [3 + b[0] * .45 + this.s.saved * 3, 3 + b[1] * .28, 3 + b[2] * .7].map(Math.round); }
  }

  // Часы песни идут по AudioContext. performance.now() нужен только для плавности между его редкими отсчётами и для точного времени касания
  class Clock {
    constructor() { this.off = null; }
    sync(perf, audio) { const o = audio - perf; if (this.off === null || Math.abs(o - this.off) > .05) this.off = o; else this.off += (o - this.off) * .06; }
    at(perf) { return perf + (this.off ?? 0); }
  }
  // Настройка задержки: игрок стучит под щелчки, берём середину отклонений, чтобы пара промахов ничего не испортила
  function tapDelay(taps, beats) {
    const d = taps.map(t => beats.reduce((m, b) => Math.abs(t - b) < Math.abs(m) ? t - b : m, 9)).filter(x => Math.abs(x) < .4).sort((a, b) => a - b);
    return d.length < 4 ? null : Math.max(-100, Math.min(400, Math.round(d[d.length >> 1] * 100) * 10));
  }
  return { HIT, HEAT, KASHA_FROM, SONGS, rng, score, fresh, gifts, Concert, Clock, tapDelay };
})();
if (typeof module !== 'undefined') module.exports = Orkestr;
