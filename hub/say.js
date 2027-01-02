// Реплика без картинки: разбор текста, сколько ждать, когда слово подменяется. Без браузера.
// Текст из lines.js: [было|стало] подмена, *слово* лохматое слово.
const Say = (() => {
  const MAX = 60, RE = /\[([^|\]]*)\|([^\]]*)\]|\*([^*]+)\*/g;
  // Куски по порядку: { t: 'plain' | 'fur' | 'swap', a: что видно сначала, b: что потом }
  function parse(text) { const out = []; let at = 0; for (const m of text.matchAll(RE)) { if (m.index > at) out.push({ t: 'plain', a: text.slice(at, m.index) }); out.push(m[3] ? { t: 'fur', a: m[3] } : { t: 'swap', a: m[1], b: m[2] }); at = m.index + m[0].length; } if (at < text.length) out.push({ t: 'plain', a: text.slice(at) }); return out.map(q => ({ b: q.a, ...q })); }
  const before = text => parse(text).map(q => q.a).join(''), after = text => parse(text).map(q => q.b).join(''), swaps = text => parse(text).filter(q => q.t === 'swap').length;
  // Секунды от появления. swap: когда подменяется каждое слово, end: всё подменилось, auto: сама уйдёт дальше. Ждём медленного читателя: десять знаков в секунду и полторы сверху
  const SLOW = 10, LAG = 1.5, GAP = .65, TURN = .4;
  function beats(text) { const n = swaps(text), a = before(text).length; if (!n) return { swap: [], end: 0, auto: LAG + a / SLOW }; const first = .8 + a / 20, swap = Array.from({ length: n }, (_, i) => first + i * GAP), end = swap[n - 1] + TURN; return { swap, end, auto: end + LAG + after(text).length / SLOW }; }
  // Сколько смотрит тот, кто читает обычным шагом и нажимает сам: 20 знаков в секунду. Подмену он досматривает и перечитывает только новые слова
  const reader = text => { const q = beats(text); return swaps(text) ? q.end + .3 + after(text).length / 50 : .4 + before(text).length / 20; };
  const row = (L, scene, key) => { const r = L[scene].find(r => r[0] === key); return r && { key, who: r[1], face: r[2], text: r[3] }; };
  // Вся сцена для того, кто её листает. cues: [{ at, hold, stay, text }], end: длина самой сцены. Пока реплика на экране, сцена идёт до hold и ждёт
  const length = (cues, end, read = reader) => cues.reduce((t, c) => t + Math.max(0, read(c.text) - ((c.stay ?? c.hold) - c.at)), end);
  return { MAX, parse, before, after, swaps, beats, reader, row, length, auto: text => beats(text).auto };
})();
if (typeof module !== 'undefined') module.exports = Say;
