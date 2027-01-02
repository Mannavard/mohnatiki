// node games/tools/balance.js: сколько носков в минуту дают игры ботам разной ловкости, рядом с диваном на той же стадии
const fs = require('fs'), path = require('path'), O = require('../orkestr/js/rules.js'), { orkestr, institut, katyshki, LEVELS, HANDS } = require('./bots.js');
const read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), began = Date.now(), mean = a => a.reduce((x, y) => x + y, 0) / a.length, N = 25;
const D = new Function(read('world/world.js') + read('divan/js/config.js') + read('divan/js/sim.js') + ';return { CFG, UPS, OBJ, Flight, rng }')();
function divan(up, levels, seed, skill) { // тот же бот, что в divan/tools/balance.js
  const { CFG, OBJ } = D, f = new D.Flight({ team: { heroes: levels, guest: null }, up: Object.fromEntries(D.UPS.map(u => [u.id, up])), home: CFG.HOME, seed, known: new Set() }), R = D.rng(seed + 9); f.launch(30 + R() * 20, .85 + R() * .15);
  for (let next = 0; !f.done && f.t < 600; f.step(), f.ev.length = 0) if (f.t >= next) { next = f.t + .1; f.dive = false;
    if (R() < skill && f.vy < 5) { const g = CFG.G * CFG.DIVE, t = (f.vy + Math.sqrt(f.vy ** 2 + 2 * g * f.y)) / g, x = f.x + f.vx * t; f.dive = f.objs.some(o => !o.used && !OBJ[o.k].air && !OBJ[o.k].bad && Math.abs(o.x - x) < OBJ[o.k].r * .7); }
    if (f.kasha && f.vy < 0 && f.y < 8 && R() < .5 * skill + .05) f.boost(); }
  return { socks: f.s.pay, sec: f.t };
}
const REST = 8, rate = a => Math.round(mean(a.map(x => x.socks)) / (mean(a.map(x => x.sec)) + REST) * 60), many = f => Array.from({ length: N }, (_, i) => f(i + 1)); // REST: итог и новый старт
let bad = 0;
Object.entries(LEVELS).forEach(([stage, levels], k) => { console.log(`\n${stage}, герои ${levels[0]} уровня. Носков в минуту вместе с передышкой:`);
  HANDS.forEach(([name, o, i, c], h) => { const d = rate(many(s => divan(k * 2, levels, s, [0, .4, .9][h]))), songs = O.SONGS.map(song => many(s => orkestr({ song, seed: s, levels, ...o }))), inst = many(s => institut({ seed: s, levels, ...i }));
    const lint = many(s => katyshki({ seed: s, levels, ...c }));
    const line = [...songs.map((a, j) => [O.SONGS[j].name, a]), ['Институт', inst], ['Катышки', lint]].map(([n, a]) => { const v = rate(a), q = v / d; if (q < .4 || q > 2) bad++; return `${n} ${v} (×${q.toFixed(1)})`; });
    console.log(`  ${name}: диван ${d}. ${line.join(', ')}\n    точность ${songs.map(a => Math.round(mean(a.map(x => x.score))) + '%').join(' ')}; институт: ${Math.round(mean(inst.map(x => x.score)))} баллов, кабинетов ${mean(inst.map(x => x.clears)).toFixed(1)} из 5, бросков ${mean(inst.map(x => x.throws)).toFixed(1)}, цепочка ${mean(inst.map(x => x.best)).toFixed(1)}, ${Math.round(mean(inst.map(x => x.sec)))} с, опыт ${[0, 1, 2].map(j => Math.round(mean(inst.map(x => x.xp[j])))).join('/')} и ${[0, 1, 2].map(j => Math.round(mean(songs[1].map(x => x.xp[j])))).join('/')}\n    катышки: ${Math.round(mean(lint.map(x => x.score)))} очков, ${Math.round(mean(lint.map(x => x.socks)))} носков, ${Math.round(mean(lint.map(x => x.sec)))} с (от ${Math.round(Math.min(...lint.map(x => x.sec)))} до ${Math.round(Math.max(...lint.map(x => x.sec)))}), ступень ${mean(lint.map(x => x.best)).toFixed(1)}, опыт ${[0, 1, 2].map(j => Math.round(mean(lint.map(x => x.xp[j])))).join('/')}`); }); });
const m = orkestr({ song: O.SONGS[1], mash: .09 }); console.log(`\nКто молотит по кнопке: точность ${Math.round(m.score)}%, носков ${m.socks}`);
// Катышки: чужие способы заработать. Сыпать без остановки, в одну точку, бросать партию в угол. Не должны быть выгоднее обычной игры
const fair = rate(many(s => katyshki({ seed: s, smart: 1, aim: 1, pause: .5 }))), cheat = { 'сыпать не глядя': { smart: 0, pause: 0, help: false }, 'в одну точку': { smart: 0, pause: 0, wall: 50, aim: 0, help: false }, 'в угол': { smart: 0, pause: 0, wall: 0, aim: 0, help: false }, 'сыпать на похожих': { smart: 1, pause: 0, aim: 1 } };
console.log('Катышки, хитрости: ' + Object.entries(cheat).map(([n, o]) => { const a = many(s => katyshki({ seed: s, ...o })), v = rate(a); if (v > fair * 1.25) bad++; return `${n} ${v} в минуту, ${Math.round(mean(a.map(x => x.socks)))} за миску`; }).join('; ') + `. Ловкий ${fair} в минуту`);
console.log(`${bad ? `Выбились из коридора ×0,4..2 от дивана: ${bad}` : 'Все в коридоре ×0,4..2 от дивана'}. ${((Date.now() - began) / 1000).toFixed(1)} с`); process.exitCode = bad ? 1 : 0;
