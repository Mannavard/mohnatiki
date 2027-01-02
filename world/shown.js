// Что игрок уже умеет, чтобы не показывать снова. Ни DOM, ни картинок. Показывает style/show.js.
// Лежит в общем мире: s.shown = { v: 1, n: { 'divan.pull': 2 } }, сколько раз действие получилось. Больше нужного не пишем.
// Новая подсказка: строка в KEYS. Первое число: после скольких успехов она больше не приходит. old: умел ли это игрок до появления подсказок.
const Shown = (() => {
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  const total = (s, k) => num(isObj(s.total) ? s.total[k] : 0), own = (s, id) => isObj(s.games) && isObj(s.games[id]) ? s.games[id] : {}, list = a => Array.isArray(a) ? a.length : 0;
  const built = s => isObj(s.town) ? list(s.town.built) : 0, flights = s => num(own(s, 'divan').flights), rounds = (s, id) => num(own(s, id).rounds);
  const trips = s => Math.max(list(own(s, 'pohod').done), total(s, 'trips')), walked = s => trips(s) > 0 || num(own(s, 'pohod').home) > 0;
  const mended = s => list(s.ship?.parts) > 0 || !!s.ship?.work;
  const KEYS = {
    'city.plot': [1, s => built(s) > 0 || !!s.town?.site], 'city.build': [1, s => built(s) > 0 || !!s.town?.site],
    'city.ship': [1, s => num(s.ship?.woke) > 0], 'city.pod': [1, s => num(s.ship?.woke) > 0], 'city.beds': [1, s => num(s.ship?.woke) > 4],
    'city.part': [1, mended], 'city.mend': [1, mended], 'city.fit': [1, s => list(s.ship?.parts) > 0], 'city.haul': [1, s => s.ship?.hauled === true],
    'city.divan': [1, s => flights(s) > 0], 'city.scout': [1, () => false], 'city.send': [1, () => false], 'city.pohod': [1, walked], 'city.games': [1, s => total(s, 'games') > 0 || rounds(s, 'orkestr') + rounds(s, 'institut') > 0], 'city.more': [1, s => rounds(s, 'institut') > 0], 'city.lint': [1, s => rounds(s, 'katyshki') > 0], 'city.trio': [1, s => rounds(s, 'troyka') > 0], 'city.case': [1, s => rounds(s, 'chemodan') > 0],
    'city.open': [1, s => built(s) > 1], 'city.site': [1, s => built(s) > 2], 'city.ask': [1, s => built(s) > 2], 'city.cut': [1, s => built(s) > 3], 'city.boot': [2, s => built(s) > 4], 'city.rubble': [2, s => total(s, 'rubble') > 2 || built(s) > 5], 'city.dig': [1, s => total(s, 'rubble') > 0], 'city.log': [2, () => false], 'city.logo': [2, () => false],
    'city.sam': [1, () => false], 'city.samup': [1, () => false], // самовар: открыть и согреть
    'dawn.junk': [2, () => false], 'dawn.couch': [1, () => false], 'dawn.socks': [2, () => false], 'dawn.radar': [2, () => false], // первое утро: hub/dawn.js
    'city.till': [1, () => false], 'city.goal': [1, () => false], 'city.meal': [1, () => false], 'city.fridge': [1, s => isObj(s.daily) && num(s.daily.cal) > 1], 'city.take': [1, s => isObj(s.daily) && num(s.daily.cal) > 1],
    'city.army': [1, s => s.monster?.st === 'friend'], 'city.tickle': [1, s => s.monster?.st === 'friend'],
    'city.mob': [1, () => false], 'city.treat': [1, () => false], // новые местные: нажать на него и угостить
    'city.bush': [1, () => false], 'city.trade': [1, () => false], // Гладкие: нажать на куст и положить носки
    'city.pals': [1, () => false], 'city.ears': [1, s => total(s, 'swaps') > 0], 'city.parcel': [1, s => total(s, 'parcels') > 0], // чудеса: hub/wonder.js
    'divan.pull': [2, s => flights(s) > 1], 'divan.dive': [2, s => flights(s) > 2], 'divan.kasha': [1, s => total(s, 'kasha') > 0 || flights(s) > 2],
    'divan.shop': [1, s => Object.values(isObj(own(s, 'divan').up) ? own(s, 'divan').up : {}).some(n => n > 0)], 'divan.crew': [1, s => !!own(s, 'divan').guest],
    'pohod.play': [1, walked], 'pohod.node': [2, walked], 'pohod.go': [1, walked], 'pohod.guide': [1, walked],
    ...Object.fromEntries(Array.from({ length: 10 }, (_, t) => ['trial.' + t, [2, s => trips(s) > 2]])), // за поход видно 5 испытаний из 10, какие именно, не записано
    'orkestr.begin': [1, s => rounds(s, 'orkestr') > 0], 'orkestr.k': [1, s => rounds(s, 'orkestr') > 1], 'orkestr.v': [1, s => rounds(s, 'orkestr') > 1], 'orkestr.g': [1, s => rounds(s, 'orkestr') > 1],
    'institut.begin': [1, s => rounds(s, 'institut') > 0], 'institut.pull': [2, s => rounds(s, 'institut') > 0], 'institut.pick': [1, s => rounds(s, 'institut') > 1],
    'institut.skill0': [1, s => rounds(s, 'institut') > 1], 'institut.skill1': [1, s => rounds(s, 'institut') > 1], 'institut.skill2': [1, s => rounds(s, 'institut') > 1],
    'katyshki.begin': [1, s => rounds(s, 'katyshki') > 0], 'katyshki.drop': [3, s => rounds(s, 'katyshki') > 0], 'katyshki.skill0': [1, s => rounds(s, 'katyshki') > 2], 'katyshki.skill1': [1, s => rounds(s, 'katyshki') > 2], 'katyshki.skill2': [1, s => rounds(s, 'katyshki') > 2],
    'troyka.begin': [1, s => rounds(s, 'troyka') > 0], 'troyka.swap': [3, s => rounds(s, 'troyka') > 0], 'troyka.wild': [1, s => rounds(s, 'troyka') > 1], 'troyka.skill0': [1, s => rounds(s, 'troyka') > 2], 'troyka.skill1': [1, s => rounds(s, 'troyka') > 2], 'troyka.skill2': [1, s => rounds(s, 'troyka') > 2],
    'chemodan.begin': [1, s => rounds(s, 'chemodan') > 0], 'chemodan.put': [3, s => rounds(s, 'chemodan') > 0], 'chemodan.skill0': [1, s => rounds(s, 'chemodan') > 2], 'chemodan.skill1': [1, s => rounds(s, 'chemodan') > 2], 'chemodan.skill2': [1, s => rounds(s, 'chemodan') > 2],
  };
  const need = key => KEYS[key] ? KEYS[key][0] : 1;
  // Полка. Первый раз отмечает то, что игрок давно умеет, дальше считает только настоящие успехи. Битое чинит
  function shelf(s) {
    if (!isObj(s.shown) || !isObj(s.shown.n)) { s.shown = { v: 1, n: {} }; for (const k in KEYS) if (KEYS[k][1](s)) s.shown.n[k] = need(k); }
    return s.shown;
  }
  const count = (s, key) => isObj(s.shown) && isObj(s.shown.n) ? num(s.shown.n[key]) : 0, knows = (s, key) => count(s, key) >= need(key);
  function did(s, key) { const n = shelf(s).n; if (knows(s, key)) return false; n[key] = num(n[key]) + 1; return true; }
  return { KEYS, need, shelf, count, knows, did };
})();
if (typeof module !== 'undefined') module.exports = Shown;
