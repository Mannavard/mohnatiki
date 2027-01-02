// Реплики: длина, пометки, порядок, время вступления. Запускается из test.js
const assert = require('assert'), L = require('../lines.js'), S = require('../say.js'), C = require('../crash-plan.js'), scenes = Object.keys(L.titles).filter(k => k !== 'space') /* это название фильма, реплики у него из end */, SAYS = { intro: [10, 22] };
module.exports = {
  'реплики: до 60 знаков и до подмены, и после, у каждой лицо и пометка'() {
    for (const id of [...scenes, 'goals']) { assert(Array.isArray(L[id]), id); const keys = new Set(); for (const [key, who, face, text, note, old] of L[id]) { const at = id + '.' + key; assert(!keys.has(key), at); keys.add(key); assert(L.names[who], at); assert(['calm', 'warm', 'wow', 'firm', 'sly', 'sleepy'].includes(face), at); for (const t of [S.before(text), S.after(text)]) assert(t.length && t.length <= S.MAX && !/[[\]|*]/.test(t), at + ': ' + t); assert(note?.length > 8, at + ': нет пометки'); assert([undefined, 'old'].includes(old), at); if (old) assert(!/[*[]/.test(text), at + ': прежний голос ровный'); assert(!/[—–]/.test(text + note), at); } }
    assert.deepEqual(Object.keys(L).filter(k => !['names', 'titles', 'goals', 'credits'].includes(k)).sort(), [...scenes].sort());
  },
  'реплики: короткие сцены и правда короткие, в каждой слышно прежний голос или людей'() {
    for (const id of scenes) { const [a, b] = SAYS[id] || [2, 5]; assert(L[id].length >= a && L[id].length <= b, id); if (!['intro', 'monster', 'end'].includes(id)) assert(L[id].some(r => r[5] === 'old'), id); }
  },
  'разбор: подмена, лохматое слово, обычный текст'() {
    assert.deepEqual(S.parse('А [вас|тебя], *кот*.').map(q => [q.t, q.a, q.b]), [['plain', 'А ', 'А '], ['swap', 'вас', 'тебя'], ['plain', ', ', ', '], ['fur', 'кот', 'кот'], ['plain', '.', '.']]); assert.equal(S.swaps('[а|б] [в|г]'), 2); const b = S.beats('[Господа|Мохнатые], мы [учёные|печёные]!'); assert(b.swap[1] - b.swap[0] >= .5, 'каждое слово видно отдельно'); assert(b.swap[0] >= .8, 'сначала успевают прочесть прежнее'); assert(b.auto > b.end + 2);
  },
  'реплика не убегает: сама уходит не раньше, чем дочитает медленный'() { for (const id of scenes) for (const r of L[id]) assert(S.auto(r[3]) >= 1.5 + S.before(r[3]).length / 10 && S.auto(r[3]) > S.reader(r[3]), id + '.' + r[0]); },
  'вступление: все реплики по порядку, внутри своих кадров, с нажатиями не длиннее полутора минут'() {
    assert.deepEqual(C.CUES.map(c => c.key), L.intro.map(r => r[0])); let prev = 0; for (const c of C.CUES) { assert(c.at > prev && c.hold >= c.at, c.key); prev = c.stay || c.hold; assert(prev < C.T[c.scene] + C.LEN[c.scene], c.key); assert.equal(!!S.swaps(S.row(L, 'intro', c.key).text), !!c.stay, c.key + ': подмене нужно место'); }
    const q = C.CUES.map(c => ({ ...c, text: S.row(L, 'intro', c.key).text })); assert(S.length(q, C.T.end) <= 90.01, String(S.length(q, C.T.end)));
  },
  'превращение: портятся по одному, «пуф» после последнего слова, вежливость между ними'() {
    const P = C.FLUFF.puff, at = k => C.CUES.find(c => c.key === k), F = C.T.fluff; for (const [i, k] of ['cutlet', 'order', 'socks'].entries()) { const c = at(k); assert(c.hold < F + P[i] && c.stay > F + P[i], k); assert.equal(c.wild[1], 1); } assert(at('meant').wild[1] === 0 && at('ears').wild[1] === 0); assert(P[1] - P[0] > 1.5 && P[2] - P[1] > 1.5);
    const first = C.CUES.findIndex(c => c.wild[1] > 0); assert(L.intro.slice(0, first).every(r => !/[*[]/.test(r[3])), 'до превращения ни одного лохматого слова');
  },
};
