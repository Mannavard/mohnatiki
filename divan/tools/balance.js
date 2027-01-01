// node tools/balance.js [ловкость] [дома] — боты разной ловкости играют карьеру; смотрим, за сколько полётов доходят до дома
// Со словом «дома» город помогает: сапог, баня, самовар и сосед из клубка (самый частый из пойманных)
const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const { CFG, UPS, UP_MAX, upCost, OBJ, Flight, DT, rng, heroXP, heroLevel, guestLevel } = new Function(src('../../world/world.js') + src('config.js') + src('sim.js') + ';return {CFG,UPS,UP_MAX,upCost,OBJ,Flight,DT,rng,heroXP,heroLevel,guestLevel}')();
const TOWN = process.argv.includes('дома'), perks = TOWN ? { boot: true, washer: true, samovar: true } : {}, only = +process.argv[2];
function fly(up, team, seed, skill, known) {
  const f = new Flight({ team, up, home: CFG.HOME, seed, known, perks }), R = rng(seed + 9); f.launch(30 + R() * 20, .85 + R() * .15);
  let next = 0; while (!f.done && f.t < 600) {
    if (f.t >= next) { next = f.t + .1;
      f.dive = false;
      if (R() < skill && f.vy < 5) { // если камнем вниз попадём в полезное — ПЛЮХ
        const g = CFG.G * CFG.DIVE, t = (f.vy + Math.sqrt(f.vy ** 2 + 2 * g * f.y)) / g, x = f.x + f.vx * t;
        f.dive = f.objs.some(o => !o.used && !OBJ[o.k].air && !OBJ[o.k].bad && Math.abs(o.x - x) < OBJ[o.k].r * .7);
      }
      if (f.kasha && f.vy < 0 && f.y < 8 && R() < .5 * skill + .05) f.boost();
    } f.step(); f.ev.length = 0; } return f;
}
const neighbour = met => { const k = Object.keys(met).sort((a, b) => met[b] - met[a])[0]; return k ? { m: [...k].map(Number), l: guestLevel(met[k]) } : null; };
for (const skill of only >= 0 ? [only] : [0, .4, .9]) {
  const res = []; for (let c = 0; c < 15; c++) {
    const up = Object.fromEntries(UPS.map(u => [u.id, 0])), known = new Set(), met = {}; let xp = [0, 0, 0], socks = 0, n = 0, log = [], f, secs = 0;
    do { f = fly(up, { heroes: xp.map(x => heroLevel(x).l), guest: null, guest2: TOWN ? neighbour(met) : null }, c * 1000 + n, skill, known); n++; secs += f.t; log.push(Math.round(f.s.dist)); socks += f.s.pay; heroXP(f.s).forEach((x, i) => xp[i] += x); f.found.forEach(m => { const k = m.join(''); known.add(k); met[k] = (met[k] || 0) + 1; });
      for (;;) { const u = UPS.filter(u => up[u.id] < UP_MAX).sort((a, b) => upCost(a, up[a.id]) - upCost(b, up[b.id]))[0]; if (!u || upCost(u, up[u.id]) > socks) break; socks -= upCost(u, up[u.id]); up[u.id]++; }
    } while (!f.won && n < 60); res.push({ n, log, secs, k: known.size, h: xp.map(x => heroLevel(x).l) });
  }
  res.sort((a, b) => a.n - b.n); const m = res[7];
  console.log(`ловкость ${skill}: до дома ${res[0].n}/${m.n}/${res[14].n} полётов (мин/медиана/макс), ${Math.round(m.secs / 60)} мин в воздухе, видов ${m.k}, герои ${m.h}\n  ${m.log.join(' ')}`);
}
