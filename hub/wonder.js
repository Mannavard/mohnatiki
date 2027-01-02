// Чудеса (улучшения за старты): о каком ещё не рассказали. Без браузера. Сами правила: pals.js, ears.js, parcel.js, место Ужасия и порядки островов в world.js, вторая бригада в rules.js, диван сам в till.js, попутчики и последний носок в ship.js. Показ открытия: wonder-view.js.
// s.space.met: каким чудесам открытие уже показали. Закрыл игру посреди показа, увидит ещё раз.
const Wonder = (() => {
  const S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js');
  const shelf = s => { const o = K.space(s); o.met = [...new Set(Array.isArray(o.met) ? o.met : [])].filter(id => o.feats.includes(id)); return o.met; };
  // Пропущено несколько (старое сохранение): показываем одно, самое новое. Остальные отмечаются вместе с ним и ждут в списке чудес на карте островов
  const fresh = s => S.FEATS.findLast(f => K.feat(s, f.id) && !shelf(s).includes(f.id)) || null, met = (s, id) => { const l = shelf(s); if (l.includes(id) || !K.feat(s, id)) return false; for (const f of S.FEATS.slice(0, S.FEATS.findIndex(f => f.id === id) + 1)) if (K.feat(s, f.id) && !l.includes(f.id)) l.push(f.id); return true; };
  return { fresh, met };
})();
if (typeof module !== 'undefined') module.exports = Wonder;
