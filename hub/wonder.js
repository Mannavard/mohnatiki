// Чудеса: какие уже настоящие и о каком ещё не рассказали. Без браузера. Сами правила: pals.js, ears.js, parcel.js. Показ открытия: wonder-view.js.
// s.space.met: каким чудесам открытие уже показали. Закрыл игру посреди показа, увидит ещё раз.
const Wonder = (() => {
  const S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js'), real = f => !f.soon;
  const shelf = s => { const o = K.space(s); o.met = [...new Set(Array.isArray(o.met) ? o.met : [])].filter(id => o.feats.includes(id)); return o.met; };
  const fresh = s => S.FEATS.find(f => real(f) && K.feat(s, f.id) && !shelf(s).includes(f.id)) || null, met = (s, id) => { const l = shelf(s); if (l.includes(id) || !K.feat(s, id)) return false; l.push(id); return true; };
  return { fresh, met, real };
})();
if (typeof module !== 'undefined') module.exports = Wonder;
