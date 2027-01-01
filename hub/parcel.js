// Чудо «Посылка из колонии»: раз в день одна колония шлёт три коробки, открыть можно одну. Числа, приветы и правила. Ни DOM, ни картинок.
// Лежит в s.space.post = { day, n }, поэтому отлёт в тот же день вторую посылку не даст. n: сколько посылок открыли, по нему колонии шлют по очереди.
// Не открыл сегодня: завтра придёт другая, посылки не копятся. День игровой, из daily.js: за часами следит он.
const Parcel = (() => {
  const W = typeof World !== 'undefined' ? World : require('../world/world.js'), T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js'), Y = typeof Daily !== 'undefined' ? Daily : require('./daily.js'), D = typeof DAILY !== 'undefined' ? DAILY : require('./daily-config.js'), P = typeof Pals !== 'undefined' ? Pals : require('./pals.js'), E = typeof Ears !== 'undefined' ? Ears : require('./ears.js');
  // Носки: доля от сундука за записки. Чем больше домов и чем больше носков осталось в колонии, тем толще коробка
  const CFG = { BASE: .5, HOUSE: .05, RICH: 4000, RICH_MAX: .5 };
  // Глупость делает дом, который стоит в колонии: есть у них баня, пришлют мочалку. on: «дом получил ...»
  const SILLY = { box: ['коробочку для коробки', 'Внутри ещё одна'], boot: ['правый шнурок', 'Левый передаёт привет'], teapot: ['носик на запас', 'Вдруг простудится'], yarn: ['шарф для трубы', 'Длиннее трубы в девять раз'], jar: ['гнома из огурца', 'Сторожит. Хрустит'], clock: ['кукушку на пенсии', 'Кукует, когда захочет'], washer: ['утку-начальника', 'Крякает на грязное'], tv: ['рога-антенну', 'Ловит соседей и погоду'], lamp: ['ночник для дома', 'Дом боялся спросить'], samovar: ['медаль из сушки', 'За что, не помнят'] };
  const HELLO = {
    any: ['У нас всё хорошо. Мы проверяли', 'Суп доели. Варим второй', 'Тебя ждёт твой стул. Он ждёт стоя', 'Мы выучили буквы. Три', 'Скучаем по вторникам', 'Твой камень вырос. Поливаем'],
    friend: ['Ужасий машет. У нас ветер', 'Ужасий связал мост. Из носков'], rich: ['Носков столько, что в них ходим', 'Банк открыли. Он в корзине'], site: ['Дом достроили. Дверь на потолке'], samovar: ['Самовар выбрали мэром. Опять'], tv: ['По телевизору видели тебя. Ты махал?'], clock: ['Будильня проспала. Мы гордимся'], lamp: ['Светим тебе лампой. Видно?'],
  };
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, HERO = W.HEROES.map(h => W.toKey(h.m)), isKey = k => typeof k === 'string' && /^[0-2]{4}$/.test(k), on = s => K.feat(s, 'parcel');
  const shelf = s => { const o = K.space(s), q = o.post = isObj(o.post) ? o.post : {}; if (typeof q.day !== 'string') q.day = ''; q.n = int(q.n); return q; }, day = s => Y.shelf(s).date;
  const ready = s => on(s) && Y.active(s) && !!day(s) && shelf(s).day !== day(s) && K.space(s).worlds.length > 0;
  // Кто остался в колонии: без героев и без тех, кто уже приехал к нам
  const stay = c => (Array.isArray(c.folk) ? c.folk : []).filter(k => isKey(k) && !HERO.includes(k) && !(Array.isArray(c.gone) && c.gone.includes(k)));
  const from = s => { const o = K.space(s); return shelf(s).n % o.worlds.length; };
  // Что лежит в коробках. Ничего не меняет и от перезагрузки не меняется. needs: кого не хватает (Ears.needs), гостя выберут подходящего
  function look(s, needs = E.needs(s)) {
    if (!ready(s)) return null; const i = from(s), c = K.space(s).worlds[i], n = shelf(s).n, here = stay(c), built = (c.built || []).filter(x => T.build(x.b)), sleep = K.asleep(s), pick = (a, k = n) => a[k % a.length];
    const socks = Math.max(5, Math.round(Y.chestSocks(s) * (CFG.BASE + CFG.HOUSE * built.length + Math.min(CFG.RICH_MAX, int(c.socks) / CFG.RICH)) / 5) * 5);
    const can = here.filter(k => !W.has(s, k) && !sleep.includes(k)), fit = k => needs.reduce((m, q, j) => m + (+k[q.t] === q.v ? (q.at === 'next' ? 1 : 3) / (j + 2) : 0), 0), guest = can.length ? can.reduce((a, k) => fit(k) > fit(a) ? k : a) : null, want = guest && needs.find(q => +guest[q.t] === q.v) || null;
    const homes = R.shelf(s).built.filter(x => !x.wait), sad = homes.filter(x => !x.pal), target = (sad.length ? sad : homes).reduce((a, x) => T.build(x.b).cost > T.build(a.b).cost ? x : a, (sad.length ? sad : homes)[0])?.b || null, silly = target && built.length ? { id: pick(built).b, b: target } : null;
    const low = W.HEROES.reduce((a, h) => s.heroes[h.id] < s.heroes[a.id] ? h : a), says = [...HELLO.any, ...(c.friend ? HELLO.friend : []), ...(c.socks > 2000 ? HELLO.rich : []), ...(c.site ? HELLO.site : []), ...['samovar', 'tv', 'clock', 'lamp'].flatMap(b => built.some(x => x.b === b) ? HELLO[b] : [])];
    return { key: day(s) + ':' + n, i, name: c.name, who: here.length ? pick(here, n * 7 + 3) : HERO[0], say: pick(says, n * 5 + 1), boxes: [{ t: 'socks', socks }, guest ? { t: 'guest', k: guest, want } : { t: 'kasha', id: low.id, xp: D.CFG.XP }, ...(silly ? [{ t: 'silly', ...silly }] : [])] };
  }
  // Открыть одну. key: какую посылку видел игрок: вчерашнее окно и вторая вкладка получат null
  function take(s, t, key, now, needs) {
    const p = look(s, needs), x = p && p.key === key && p.boxes.find(q => q.t === t); if (!x) return null; const q = shelf(s), c = K.space(s).worlds[p.i]; q.day = day(s); q.n++; W.count(s, 'parcels');
    if (t === 'socks') W.earn(s, x.socks); else if (t === 'guest') { c.gone = [...(Array.isArray(c.gone) ? c.gone : []), x.k]; W.meet(s, x.k); } else if (t === 'kasha') W.train(s, x.id, x.xp); else { const o = R.shelf(s); o.silly = { ...(isObj(o.silly) ? o.silly : {}), [x.b]: x.id }; P.cheer(s, x.b, now); } return { ...x, i: p.i, name: p.name };
  }
  return { CFG, SILLY, HELLO, on, shelf, ready, stay, look, take };
})();
if (typeof module !== 'undefined') module.exports = Parcel;
