// Чудеса (улучшения за старты): о каком ещё не рассказали. Без браузера. Сами правила: pals.js, ears.js, parcel.js, место Ужасия и порядки островов в world.js, вторая бригада в rules.js, диван сам в till.js, попутчики и последний носок в ship.js. Показ открытия: wonder-view.js.
// s.space.met: каким чудесам открытие уже показали. Закрыл игру посреди показа, увидит ещё раз.
const Wonder = (() => {
  const S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js');
  const shelf = s => { const o = K.space(s); o.met = [...new Set(Array.isArray(o.met) ? o.met : [])].filter(id => o.feats.includes(id)); return o.met; };
  const fresh = s => S.FEATS.find(f => K.feat(s, f.id) && !shelf(s).includes(f.id)) || null, met = (s, id) => { const l = shelf(s); if (l.includes(id) || !K.feat(s, id)) return false; l.push(id); return true; };
  return { fresh, met };
})();
if (typeof module !== 'undefined') module.exports = Wonder;
