// Кошелёк мини-игр: награда, рекорд и опыт героев. Ни DOM, ни картинок. Мир меняется только через db.change().
// Полка игры games.<id>: best: { вариант: рекорд }, rounds: сколько партий сыграно, paid: номера оплаченных партий, mute, delay.
const Purse = (() => {
  const W = typeof World !== 'undefined' ? World : require('../world/world.js'), B = typeof Bonus !== 'undefined' ? Bonus : require('../world/bonus.js');
  const KEEP = 40, PER_LEVEL = .22, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  const defaults = () => ({ best: {}, rounds: 0, paid: [], mute: false, delay: 0 });
  function shelf(db, id) { // чинит битое, незнакомые поля не трогает
    if (!isObj(db.s.games[id])) db.s.games[id] = {};
    const g = db.game(id, defaults()); if (!isObj(g.best)) g.best = {}; if (!Array.isArray(g.paid)) g.paid = []; g.rounds = num(g.rounds); if (!Number.isFinite(g.delay)) g.delay = 0; return g;
  }
  const levels = s => W.HEROES.map(h => W.level(s, h.id));
  // Герои растут во всех играх сразу, поэтому и платят им везде одинаково
  const boost = lv => 1 + lv.reduce((a, l) => a + l - 1, 0) / lv.length * PER_LEVEL;
  // У дома есть друг (World.perk ответил 2): будильник звенит каждую вторую партию, зрители кидают по FANS_PAL носка.
  // Помощь города. bell: Будильня, каждая третья партия вдвое. fans: Телетеатр, жители кидают по носку, но не больше, чем заработал сам
  const BELL = 3, BELL_PAL = 2, BELL_MUL = 2, toBell = (db, id) => { const p = W.perk(db.s, 'clock'), every = p === 2 ? BELL_PAL : BELL; return p ? every - 1 - shelf(db, id).rounds % every : null; }; // сколько партий до звонка, 0: эта и есть, null: будильни нет
  const FANS_PAL = 2, fans = (s, socks) => { const p = W.perk(s, 'tv'); return p ? Math.min(s.residents.length * (p === 2 ? FANS_PAL : 1), num(socks)) : 0; };
  const roundId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  // Закончить партию. Один номер оплачивается один раз, второй вызов вернёт null и ничего не изменит
  function finish(db, id, round, { socks = 0, score = 0, kind = 'all', xp = [0, 0, 0] }) {
    return db.change(s => {
      const g = shelf(db, id); if (g.paid.includes(round)) return null;
      g.paid = [...g.paid, round].slice(-KEEP); g.rounds++;
      const n = num(socks), was = levels(s), old = num(g.best[kind]), rec = num(score) > old; if (rec) g.best[kind] = num(score);
      W.earn(s, n); W.HEROES.forEach((h, i) => W.train(s, h.id, xp[i])); W.count(s, 'games'); W.count(s, 'play:' + id); W.count(s, 'socks', n); if (n) B.slip(s, 'round', round, n); // квитанция, чтобы удвоить: ровно то, что заплатили
      return { socks: n, rec: rec && old > 0, best: num(g.best[kind]), grew: levels(s).map((l, i) => l > was[i] ? { name: W.HEROES[i].name, l } : null).filter(Boolean) };
    });
  }
  return { shelf, levels, boost, BELL_MUL, toBell, fans, roundId, finish };
})();
if (typeof module !== 'undefined') module.exports = Purse;
