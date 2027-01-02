// Реплики: длина, пометки, порядок. Запускается из test.js
const assert = require('assert'), L = require('../lines.js'), S = require('../say.js'), scenes = Object.keys(L.titles).filter(k => !['space', 'intro'].includes(k)) /* space: реплики у него из end, intro: слова начала лежат в start.js */;
module.exports = {
  'реплики: до 60 знаков и до подмены, и после, у каждой лицо и пометка'() {
    for (const id of [...scenes, 'goals']) { assert(Array.isArray(L[id]), id); const keys = new Set(); for (const [key, who, face, text, note, old] of L[id]) { const at = id + '.' + key; assert(!keys.has(key), at); keys.add(key); assert(L.names[who], at); assert(['calm', 'warm', 'wow', 'firm', 'sly', 'sleepy'].includes(face), at); for (const t of [S.before(text), S.after(text)]) assert(t.length && t.length <= S.MAX && !/[[\]|*]/.test(t), at + ': ' + t); assert(note?.length > 8, at + ': нет пометки'); assert([undefined, 'old'].includes(old), at); if (old) assert(!/[*[]/.test(text), at + ': прежний голос ровный'); assert(!/[—–]/.test(text + note), at); } }
    for (const [who, text, face] of [...Object.values(L.city).flat(), ...require('../log.js').NOTES.flatMap(n => n.talk)]) { assert(L.names[who] && ['calm', 'warm', 'wow', 'firm', 'sly', 'sleepy'].includes(face), text); assert(text.length <= S.MAX && !/[—–*[]/.test(text), text); }
    assert.deepEqual(Object.keys(L).filter(k => !['names', 'titles', 'goals', 'credits', 'city'].includes(k)).sort(), [...scenes].sort());
  },
  'реплики: короткие сцены и правда короткие, в каждой слышно прежний голос или людей'() {
    for (const id of scenes) { assert(L[id].length >= 2 && L[id].length <= 5, id); if (!['monster', 'end'].includes(id)) assert(L[id].some(r => r[5] === 'old'), id); }
  },
  'разбор: подмена, лохматое слово, обычный текст'() {
    assert.deepEqual(S.parse('А [вас|тебя], *кот*.').map(q => [q.t, q.a, q.b]), [['plain', 'А ', 'А '], ['swap', 'вас', 'тебя'], ['plain', ', ', ', '], ['fur', 'кот', 'кот'], ['plain', '.', '.']]); assert.equal(S.swaps('[а|б] [в|г]'), 2); const b = S.beats('[Господа|Мохнатые], мы [учёные|печёные]!'); assert(b.swap[1] - b.swap[0] >= .5, 'каждое слово видно отдельно'); assert(b.swap[0] >= .8, 'сначала успевают прочесть прежнее'); assert(b.auto > b.end + 2);
  },
  'реплика не убегает: сама уходит не раньше, чем дочитает медленный'() { for (const id of scenes) for (const r of L[id]) assert(S.auto(r[3]) >= 1.5 + S.before(r[3]).length / 10 && S.auto(r[3]) > S.reader(r[3]), id + '.' + r[0]); },
};
