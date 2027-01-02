// Тайна островов: что из земель видно. Одно правило на всю игру. Ни DOM, ни картинок, в сохранение ничего не пишет: ступени всегда считаются заново.
// Ступеней три: открытые, один следующий, из тумана там глядят, и край за ним. Остальных для игрока нет, их не отдаёт никто.
// Isles.steps(list, isOpen, edge): общее правило для любого списка по порядку. Карта разведки (шаг 12) и полка «Игры» зовут его же.
// Isles.known(town): сколько земель открыто: самовар и дома (rules.js). Isles.look(town): ступени города. reach: по нему жители знают, куда можно ходить. Земля показывается, когда дом, который её открыл, распаковали: сначала праздник дома, потом остров.
// Isles.box(q): край ковра сейчас, [верх, низ]. Дальше камера не смотрит.
const Isles = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), { LANDS, PLOTS, MIST, RUG, CFG } = T;
  // edge: облако, за которым пока ничего нет. Оно выглядит как все, поэтому конец списка ничем себя не выдаёт
  function steps(list, isOpen, edge = null) { const open = list.filter(isOpen), rest = list.filter(l => !isOpen(l)); return { open, next: rest[0] || null, cloud: rest[1] || edge }; }
  // Сколько земель уже открыто по записи. town.lands ведёт rules.js и назад не сжимает. Нет записи (старое сохранение, колония): как раньше, по числу домов
  function known(town) { const built = town?.built || [], used = [...built, ...(town?.site ? [town.site] : []), ...(town?.more ? [town.more] : [])].map(x => LANDS.findIndex(l => l.id === PLOTS[x.plot]?.land) + 1); return Math.max(1, Math.min(LANDS.length, Math.floor(town?.lands) || LANDS.filter(l => l.open <= built.length).length), ...used); }
  // Сколько домов показывает карта: открытые игроком. Но где уже стоит дом или стройка, та земля открыта, что бы ни говорил счёт
  function count(town) {
    const built = town?.built || [], used = [...built, ...(town?.site ? [town.site] : []), ...(town?.more ? [town.more] : [])].map(x => LANDS.find(l => l.id === PLOTS[x.plot]?.land)?.open || 0); return Math.max(built.filter(x => !x.wait).length, ...used);
  }
  // n: счёт домов, open: id открытых. need: по месту на каждый дом до следующей земли: 'on' стоит, 'gift' ждёт, когда распакуют, 'off' ещё не построен
  function look(town) {
    const n = count(town), k = known(town), q = steps(LANDS, l => LANDS.indexOf(l) < k && l.open <= n, MIST), from = Math.max(0, ...q.open.map(l => l.open)), gifts = (town?.built || []).filter(x => x.wait).length;
    return { n, reach: from, open: q.open.map(l => l.id), next: q.next, cloud: q.cloud, need: q.next ? Array.from({ length: q.next.open - from }, (_, i) => from + i < n ? 'on' : from + i < n + gifts ? 'gift' : 'off') : [] };
  }
  const shown = q => [...LANDS.filter(l => q.open.includes(l.id)), q.next, q.cloud].filter(Boolean);
  const box = q => shown(q).reduce(([a, b], l) => [Math.max(0, Math.min(a, l.y - l.ry - RUG.up)), Math.min(CFG.H, Math.max(b, l.y + l.ry + RUG.down))], [RUG.top, RUG.bottom]);
  // Сдвиг на одну ступень празднуем. Всё остальное (старое сохранение, другая вкладка, новый остров) показываем сразу
  const opened = (a, b) => a && b && b.open.length === a.open.length + 1 ? b.open.find(id => !a.open.includes(id)) : null;
  return { steps, count, known, look, shown, box, opened };
})();
if (typeof module !== 'undefined') module.exports = Isles;
