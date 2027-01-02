// Очередь новостей города: что показать в тихую минуту и чему подождать. Ни DOM, ни картинок. Показывает hub.js, раз в секунду.
// За раз одна новость. Порядок ORDER: сначала то, что игрок только что сделал или с чем проснулся, потом знакомства, в самом конце мелочи.
// Мелочи (IDLE) не начинаются, пока на полоске ждёт дело важнее: награда, готовый дом, деталь, кусок корабля, отряд с находкой.
const News = (() => {
  const ORDER = ['out', 'cleared', 'wonder', 'tale', 'grow', 'herald', 'slick', 'stroll', 'found', 'goal', 'pals', 'notes'], IDLE = ['goal', 'pals', 'notes'];
  const urgent = q => !!q && (!!q.prize || ['open', 'fit', 'haul'].includes(q.act.do) || q.act.do === 'scout' && q.act.st === 'back');
  // steps: { id: () => показал ли }. Ответ: что показали, или null. Взлёт держит только болтовню домов: про него самого герой ещё скажет
  const run = (steps, q) => ORDER.find(id => !(IDLE.includes(id) && urgent(q)) && !(id === 'pals' && q?.act.do === 'fly') && steps[id]?.()) || null;
  // Пары, о которых ещё не сказали, складываются в одну новость: примирение с пирогом, потом все ссоры разом, потом вся новая дружба. list меняется: рассказанное уходит
  function pals(list) {
    const e = ['peace', 'spat', 'pals'].map(t => list.find(e => e.t === t)).find(Boolean); if (!e) return null; const all = e.t === 'peace' ? [e] : list.filter(x => x.t === e.t); for (const x of all) list.splice(list.indexOf(x), 1); return { ...e, ids: all.map(x => x.id) };
  }
  return { ORDER, IDLE, urgent, run, pals };
})();
if (typeof module !== 'undefined') module.exports = News;
