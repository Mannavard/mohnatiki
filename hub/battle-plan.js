// Великая щекотка: сценарий катсцены. Всё считается от времени t, без случая и без DOM, поэтому любой миг можно показать отдельно.
// Поле: x вправо, y в глубину (больше значит ближе к нам), высота вверх. Монстр стоит в нуле, строй слева.
const BattlePlan = (() => {
  // Начало сцен в секундах
  const T = { army: 0, foe: 2.3, speech: 4.6, last: 13.6, run: 15.8, roar: 18.2, hit: 20.4, turn: 22.4, roll: 30.6, puff: 34.6, thanks: 37.4, end: 43.5 };
  const LINES = [ // who, text, от, до
    ['Валенок', 'Мохнатики! Он большой. Значит, мимо пуза не промахнёмся!', 4.8, 7.7], ['Валенок', 'Пальцы размяли? У кого колёса, щекочите колёсами!', 7.8, 10.6], ['Валенок', 'И быстрее. У меня дома суп стынет!', 10.7, 13.4],
    ['Валенок', 'Снизу вверх… По пяткам…', 13.7, 15.7], ['Ужасий', 'А? Вы что делаете?', 23.4, 25.2], ['Ужасий', 'Я ужа… ааа… не сме… хи…', 25.5, 27.6], ['Ужасий', 'Ой, не могу! Там пузо!', 30.8, 33.6],
    ['Все', 'Уф… уф… уф…', 34.8, 37.2], ['Ужасий', 'Спасибо. Триста лет спина чесалась, а попросить стеснялся.', 37.6, 40.6], ['Ужасий', 'Можно я у вас поживу? Я умею держать крышу.', 40.7, 43.5]];
  const CRIES = [['ААААА!', 15.8, 18.1], ['РРРААА!', 18.35, 20.3], ['ААА…', 25.3, 26.7], ['ХИ-ХИ', 27.0, 28.4], ['ХА-ХА-ХА!', 28.6, 30.5], ['ХО-ХО-ХО!', 31.0, 34.2]];
  // Морда: главный перелом разложен по шагам, между ними плавный переход
  const FACE = [['evil', 0], ['evil', 18.1], ['roar', 18.5], ['roar', 23.0], ['what', 23.5], ['what', 24.9], ['hold', 25.4], ['hold', 26.7], ['giggle', 27.1], ['giggle', 28.2], ['laugh', 28.8], ['laugh', 34.4], ['pant', 35.0], ['pant', 38.2], ['smile', 39.0], ['smile', 60]];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => { q = clamp(q); return q * q * (3 - 2 * q); }, lerp = (a, b, q) => a + (b - a) * q, at = (t, a, b) => clamp((t - a) / (b - a));
  function face(t) { let i = FACE.findLastIndex(f => t >= f[1]); i = Math.max(0, i); const a = FACE[i], b = FACE[i + 1] || a; return { from: a[0], to: b[0], q: a === b ? 0 : ease(at(t, a[1], b[1])) }; }
  const line = t => LINES.find(l => t >= l[2] && t < l[3]) || null, cry = t => CRIES.find(c => t >= c[1] && t < c[2]) || null;
  const scene = t => Object.keys(T).findLast(k => t >= T[k]);

  // Камера: что должно влезть в кадр, x и y середины, w и h размеры. Сцена меняется склейкой, внутри сцены медленный ход
  const hero = t => lerp(-1330, -470, ease(at(t, 4.4, 13.2))); // Валенок на пылесосе едет вдоль строя
  function camera(t) {
    const go = (a, b, c, d) => { const q = ease(at(t, c, d)); return { x: lerp(a[0], b[0], q), y: lerp(a[1], b[1], q), w: lerp(a[2], b[2], q), h: lerp(a[3], b[3], q) }; };
    switch (scene(t)) {
      case 'army': return go([-1250, -90, 480, 330], [-1020, -90, 480, 330], 0, 2.3); case 'foe': return go([-20, -190, 620, 560], [0, -210, 540, 500], 2.3, 4.6);
      case 'speech': return { x: hero(t) + 20, y: -85, w: 440, h: 330 }; case 'last': return go([-450, -80, 380, 270], [-450, -85, 300, 220], 13.6, 15.7);
      case 'run': return go([-640, -95, 470, 400], [-330, -110, 470, 400], 15.8, 18.2); case 'roar': return go([0, -270, 400, 380], [0, -272, 340, 330], 18.2, 20.3);
      case 'hit': return go([-90, -170, 640, 560], [0, -190, 520, 500], 20.4, 22.3); case 'turn': return go([0, -245, 420, 440], [0, -262, 350, 380], 22.4, 29);
      case 'roll': return { x: roll(t).x * .6, y: -150, w: 640, h: 520 }; case 'puff': return go([0, -150, 640, 520], [0, -165, 560, 480], 34.6, 37.3); default: return go([0, -180, 460, 460], [0, -205, 400, 430], 37.4, 41);
    }
  }
  // Катается по земле: туда и обратно, угол и смещение
  function roll(t) { const q = at(t, T.roll, T.puff), on = Math.sin(Math.PI * clamp(q * 1.02)) ** .5, s = Math.sin(q * Math.PI * 4); return q <= 0 || q >= 1 ? { x: 0, a: 0 } : { x: s * 120 * on, a: s * 1.25 * on }; }
  // Тряска: сила от 0 до 1
  const shake = t => t < T.run ? 0 : t < T.roar ? .6 : t < T.hit ? 1 : t < 21.4 ? .8 : t < 23 ? .3 : t > 28.8 && t < T.puff ? .4 : 0;
  const fog = t => t < T.speech ? 1 : t < T.run ? lerp(1, .75, at(t, 4.6, 8)) : lerp(.75, 0, at(t, T.run, T.hit));

  // Свои дробные числа у каждого бойца, всегда одни и те же
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ROWS = 5;
  function spot(i, n) { // где стоит: ближе к концу строя те, кто пришёл последним. Место в толпе и место у монстра
    const cols = Math.ceil(n / ROWS), c = Math.floor(i / ROWS), r = i % ROWS, home = [-1400 + c * (880 / Math.max(1, cols - 1)) + (rnd(i, 1) - .5) * 22 + r % 2 * 20, -58 + r * 24 + (rnd(i, 2) - .5) * 8];
    const side = rnd(i, 3) < .5 ? -1 : 1; // первая треть лезет на монстра, остальные щекочут с земли
    const on = i % 3 === 0 && i < 100 ? [[-128, 236], [130, 232], [-150, 160], [152, 150], [-134, 90], [136, 84], [-92, 52], [94, 48], [-46, 30], [48, 34], [0, 60], [-62, 104], [64, 100], [0, 122], [0, 438], [-150, 200], [154, 196], [-30, 78], [32, 88], [-112, 130], [114, 126], [-84, 20], [86, 18], [-156, 120], [158, 112], [-20, 22], [22, 20], [-104, 66], [106, 62], [-60, 60], [62, 66], [-140, 40], [142, 38], [0, 90]][(i / 3 | 0) % 34] : null;
    return { home, side, on, foot: [side * (132 + rnd(i, 4) ** .8 * 330), -40 + rnd(i, 5) * 110] };
  }
  // Боец i в миг t: x, y (глубина), z (высота), run: бежит, tick: щекочет, tired: пыхтит, dir: куда смотрит
  function fighter(i, n, t) {
    const s = spot(i, n), lag = rnd(i, 6), t0 = T.run + .1 + lag * .35, [hx, hy] = s.home, dash = lerp(4.0, 5.2, rnd(i, 7)), q = clamp((t - t0) / dash), end = s.on ? [s.on[0] * .96, 62 + (i % 7)] : s.foot; // наверх лезут те, кого рисуем перед монстром
    const p = { x: hx, y: hy, z: 0, run: false, tick: false, tired: false, dir: 1, seed: lag }; if (t <= t0) return p;
    const e = q < .15 ? q * q / .15 * .5 : q - .075, k = clamp(e / .925); p.x = lerp(hx, end[0], k); p.y = lerp(hy, end[1], k); p.run = q < 1;
    if (s.on) p.z = lerp(0, s.on[1], ease((q - .82) / .18)) + (q > .8 && q < 1 ? Math.sin((q - .8) / .2 * Math.PI) * 70 : 0);
    if (q >= 1) { p.tick = t < T.puff; p.dir = p.x < 0 ? 1 : -1; if (Math.abs(p.x) < 8) p.dir = i % 2 ? 1 : -1; }
    // пора кататься: слезли и скачут рядом
    if (s.on && t > T.roll - .5) { const d = ease(at(t, T.roll - .5, T.roll + .25)), gx = s.side * (190 + rnd(i, 8) * 240), gy = 30 + rnd(i, 9) * 70; p.x = lerp(p.x, gx, d); p.z = lerp(p.z, 0, d) + Math.sin(d * Math.PI) * 60; p.y = lerp(p.y, gy, d); p.dir = p.x < 0 ? 1 : -1; }
    if (t > T.roll && t < T.puff) { const r = roll(t); if (Math.abs(p.x - r.x) < 210 && p.z < 5) p.x = r.x + (p.x < r.x ? -210 : 210) - (r.x - p.x) * .15; } // от катящегося отпрыгивают
    if (t > T.puff + .5) { const d = ease(at(t, T.puff + .5 + lag, T.puff + 2.2 + lag)), gx = (rnd(i, 10) - .5) * 620, gy = 42 + rnd(i, 11) * 62; p.dir = d > 0 && d < 1 ? Math.sign(gx - p.x) || 1 : gx < 0 ? 1 : -1; p.x = lerp(p.x, gx, d); p.y = lerp(p.y, gy, d); } // отдышались и собрались вокруг него
    p.tired = t >= T.puff && t < T.thanks + 1; return p;
  }
  return { T, LINES, CRIES, FACE, ROWS, face, line, cry, scene, camera, hero, roll, shake, fog, spot, fighter, ease, at, lerp, clamp, rnd };
})();
if (typeof module !== 'undefined') module.exports = BattlePlan;
