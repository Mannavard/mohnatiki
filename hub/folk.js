// Жизнь города: кто куда идёт, кто строит, кто болтает. Ни DOM, ни картинок. Экран крутит step(dt) и рисует list.
// Мохнатик: { k, hero, x, y, z, dir, st, t, at }. st: idle, walk, in (дома), fire, chat, work, yard (чинит корабль, job: id из CREW в ship-config.js). train: учит щекотать подушку, ride: едет на Ужасии. job: дело на стройке, id из WORK, nap или help. at: узел тропинок, у которого он стоит.
const Folk = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), K = typeof Talk !== 'undefined' ? { TALK, Talk } : require('./talk.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), M = typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js');
  const { CFG, NODES, EDGES, PLOTS, LANDS, FOOT, FIRE, BASE, GATE, FRIDGE, WAY, AWAY } = T, SEATS = 12, SQUASH = .62; // SQUASH: по вертикали карта сплющена, шаг туда короче
  const next = {}; for (const [a, b] of EDGES) { (next[a] ??= []).push(b); (next[b] ??= []).push(a); }
  const far = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) / SQUASH);
  const SPOTS = [[T.HEARTH.samovar, 66, 26], [T.HEARTH.sofa, 84, 26], [T.HEARTH.radar, 44, 18]]; // самовар, диван и радар: сквозь них не ходят
  const inFoot = (x, y, q = 1) => SPOTS.some(([p, a, b]) => ((x - p.x) / (a * q)) ** 2 + ((y - p.y) / (b * q)) ** 2 < 1) || ((x - FRIDGE.x) / (62 * q)) ** 2 + ((y - FRIDGE.y) / (34 * q)) ** 2 < 1 || PLOTS.some(p => ((x - p.x) / (FOOT.rx * q)) ** 2 + ((y - p.y) / (FOOT.ry * q)) ** 2 < 1);
  const nearFire = (x, y) => ((x - FIRE.x) / 105) ** 2 + ((y - FIRE.y) / 58) ** 2 < 1;
  const onLand = (x, y, id, m = 30) => { const l = LANDS.find(l => l.id === id); return ((x - l.x) / (l.rx - m)) ** 2 + ((y - l.y) / (l.ry - m * .7)) ** 2 < 1; };
  function route(from, to, ok) { // кратчайшая дорога по открытым узлам
    const best = { [from]: 0 }, back = {}, todo = new Set([from]);
    while (todo.size) { let k = null; for (const q of todo) if (k === null || best[q] < best[k]) k = q; todo.delete(k); if (k === to) break;
      for (const o of next[k] || []) if (ok(o)) { const d = best[k] + far(NODES[k], NODES[o]); if (!(d >= best[o])) { best[o] = d; back[o] = k; todo.add(o); } } }
    if (!(to in best)) return null; const out = [to]; while (out[0] !== from) out.unshift(back[out[0]]); return out;
  }
  // Места на стройке относительно участка: на земле и на лесах (z: высота, доля дома). Кому что делать, решают черты: WORK в config.js
  const GROUND = [[104, 46], [-78, 54], [52, 68], [142, 16], [-28, 72], [136, 66], [12, 76], [-104, 74], [172, 46], [88, 88]], UP = [[4, 22, .78], [-58, 24, .42], [54, 24, .42], [-46, 23, .78], [52, 23, .78], [0, 25, .42]];
  const IDLE = { nap: { id: 'nap', way: 'nap', one: 'спит на досках' }, help: { id: 'help', way: 'route', one: 'подаёт гвозди' } }; // дела на этой стадии не нашлось: один спит, остальные на подхвате
  // Бригада у корабля: места перед ним на ковре. Учёные и инженеры те, у кого есть черта для этой детали, одного такого не нашлось: он думает, с какого конца начать
  const ship = () => typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), ROLES = ['sci', 'eng'], YARD = [[560, 1436], [706, 1444], [430, 1428], [808, 1462], [628, 1474], [360, 1470], [494, 1486]], PONDER = { id: 'ponder', one: 'думает, с какого конца начать' };
  const jobOf = id => IDLE[id] || T.WORK.find(w => w.id === id) || (id === 'ponder' ? PONDER : ship().job(id));
  const PILE = [-146, 34];

  class Life {
    constructor(rng = Math.random) { this.rng = rng; this.list = []; this.pool = []; this.town = { built: [], site: null, open: 0 }; this.ring = Array(SEATS).fill(null); this.said = []; this.talkT = 1; this.time = 0; this.canSay = () => true; this.calm = false; this.beast = null; this.drill = false; this.out = []; /* out: кто вот-вот выйдет из корабля */ this.home = null; /* home(a): разбуженный вошёл в дом */ /* beast: Ужасий, beast.js. drill: идёт сбор ополчения, герои у подушек */ this.top = 1; /* докуда доросли леса, доля дома */ }
    ok = k => NODES[k] && k !== GATE && LANDS.find(l => l.id === NODES[k][2]).open <= (this.town.open ?? this.town.built.length); // open: reach из isles.js, по неоткрытому не ходят
    pick(a) { return a[Math.floor(this.rng() * a.length)]; }
    // town: { built: [{ b, plot }], site: { b, plot, stage }, open }; folk: ключи жителей в порядке прихода; fresh: сколько последних новенькие
    sync(town, folk, fresh = 0) {
      const old = this.town.site, first = !this.list.length; this.line = 0; this.town = town; const heroes = W.HEROES.map(h => W.toKey(h.m)), known = new Set([...this.list.map(a => a.k), ...this.pool, ...this.out.map(o => o.k)]), here = new Set(folk);
      this.list = this.list.filter(a => here.has(a.k)); this.pool = this.pool.filter(k => here.has(k));
      const add = folk.filter(k => !known.has(k)), news = first && !fresh ? [] : add.slice(-(fresh || add.length)), rest = add.filter(k => !news.includes(k));
      for (const k of [...rest.filter(k => heroes.includes(k)), ...rest.filter(k => !heroes.includes(k)).reverse()]) this.list.length < CFG.SHOWN ? this.enter(k, false) : this.pool.push(k);
      for (const k of news) { if (this.list.length >= CFG.SHOWN) { const i = this.list.findIndex(a => !a.hero && !a.fresh && !a.mate); if (i < 0) { this.pool.push(k); continue; } this.drop(this.list[i]); this.pool.push(this.list[i].k); this.list.splice(i, 1); } this.enter(k, true); }
      if (old && town.site?.plot === old.plot && (town.site.stage || 0) !== (old.stage || 0)) this.shift();
      if (old && (!town.site || town.site.plot !== old.plot)) for (const a of this.list) if (a.st === 'work' || a.then === 'work') this.free(a, 'd' + old.plot);
      this.hire(first); this.staff(first);
    }
    // Двое поменялись чертами: те же люди на тех же местах, только вид другой. to: { старый ключ: новый }
    rename(to) { for (const a of this.list) if (to[a.k]) { a.k = to[a.k]; a.hop = Math.max(a.hop, 1.2); } this.pool = this.pool.map(k => to[k] || k); for (const o of this.out) if (to[o.k]) o.k = to[o.k]; }
    // Дом переехал: кто сидел внутри, едет вместе с ним. Кто к нему шёл, идёт дальше по своим делам. to: { старый участок: новый }
    shifted(to) { const was = this.list.filter(a => a.plot in to && (a.st === 'in' || a.then === 'in')).map(a => [a, to[a.plot]]); for (const [a, plot] of was) if (a.st === 'in') { const h = this.town.built.find(h => h.plot === a.plot), b = h && T.build(h.b), p = PLOTS[plot]; a.plot = plot; a.at = 'd' + plot; if (b) { a.x = p.x + b.door[0]; a.y = p.y + BASE + b.door[1]; } } else { this.leave(a); a.st = 'idle'; a.then = null; a.plot = null; a.pts = []; a.at = this.close(a); a.t = 1; } }
    enter(k, fresh) {
      const h = W.HEROES.find(h => W.toKey(h.m) === k), r = this.rng, a = { k, hero: h?.id || null, x: 0, y: 0, z: 0, dir: r() < .5 ? -1 : 1, st: 'idle', t: r() * 5, at: 'a', step: r() * 9, lx: (r() - .5) * 26, ly: (r() - .5) * 13, sp: (h ? 74 : 54) + r() * 22, hop: 0, fresh: 0, seed: r() };
      this.list.push(a);
      if (fresh) { a.at = GATE; [a.x, a.y] = NODES[GATE]; const i = this.line++; a.x += i * 27 + (r() - .5) * 24; a.y += i * 21 + r() * 24; a.fresh = 40 + i * 2; a.t = r() * 2; } // толпа стоит очередью вдоль трапа
      else { a.at = h ? this.pick(['a', 'b', 'd']) : this.pick(Object.keys(NODES).filter(this.ok)); [a.x, a.y] = this.spot(a.at); }
    }
    // Разбуженные выходят из корабля по одному и бегут домой. list: [{ k, plot }]
    depart(list, wait = 0) { list.forEach((o, i) => this.out.push({ ...o, t: wait + i * Math.min(.42, 7 / list.length) })); }
    hatch({ k, plot }) {
      if (this.list.some(a => a.k === k)) return; this.pool = this.pool.filter(q => q !== k); if (this.list.length >= CFG.SHOWN) { const i = this.list.findIndex(a => !a.hero && !a.fresh && !a.mate && !a.wake); if (i < 0) { this.pool.push(k); return; } this.drop(this.list[i]); this.pool.push(this.list[i].k); this.list.splice(i, 1); }
      this.enter(k, false); const a = this.list.at(-1), h = this.town.built.find(h => h.plot === plot), p = h && PLOTS[plot], b = h && T.build(h.b); [a.x, a.y] = WAY[0]; a.z = 52; a.at = AWAY; a.pace = a.sp; a.sp = 250; a.wake = true; a.quiet = 30;
      if (!(h ? this.go(a, 'd' + plot, [p.x + b.door[0], p.y + BASE + b.door[1]], 'in', { plot }) : this.go(a, 'c', this.spot('c'), 'idle'))) { this.free(a, AWAY); a.to = AWAY; a.pts = []; a.st = 'walk'; a.then = 'idle'; } a.pts = [...WAY.slice(1).map(q => [...q]), ...(a.pts.length ? a.pts : [[...NODES[AWAY]]])];
    }
    spot(k) { // свободная точка возле узла: не в доме, не в костре, не за краем земли
      const [x, y, land] = NODES[k], wide = 'abcdj'.includes(k) ? 1.7 : 1;
      for (let i = 0; i < 12; i++) { const p = [x + (this.rng() - .5) * 110 * wide, y + (this.rng() - .5) * 54 * wide]; if (!inFoot(...p, 1.12) && !nearFire(...p) && onLand(...p, land) && !this.list.some(a => a.at === k && a.st !== 'walk' && Math.abs(a.x - p[0]) < 34 && Math.abs(a.y - p[1]) < 14)) return p; }
      return [x, y];
    }
    // Дойти до узла и ещё чуть-чуть. then: чем заняться на месте
    go(a, to, end, then, extra = {}) {
      const r = route(a.at, to, k => this.ok(k) || k === a.at || k === to); if (!r) return false; this.leave(a);
      const pts = r.map(k => [NODES[k][0] + a.lx, NODES[k][1] + a.ly]); if (r.length > 1 && far([a.x, a.y], pts[1]) < far(pts[0], pts[1]) && !this.cuts([a.x, a.y], pts[1])) pts.shift(); if (end) { if (pts.length > 1 && !this.cuts(pts.at(-2), end)) pts.pop(); pts.push(end); }
      Object.assign(a, { st: 'walk', pts, to, then: 'idle', t: 0, job: null, spot: null, plot: null }, { then }, extra); return true;
    }
    cuts(p, q) { for (let i = 0; i <= 10; i++) { const x = p[0] + (q[0] - p[0]) * i / 10, y = p[1] + (q[1] - p[1]) * i / 10; if (inFoot(x, y, 1.05) || ((x - FIRE.x) / 62) ** 2 + ((y - FIRE.y) / 34) ** 2 < 1) return true; } return false; }
    leave(a) { const i = this.ring.indexOf(a); if (i >= 0) this.ring[i] = null; if (a.mate) { const b = a.mate; a.mate = b.mate = null; if (b.st === 'chat') { b.st = 'idle'; b.t = 1 + this.rng() * 2; } } a.line = null; }
    drop(a) { this.leave(a); a.say = null; }
    free(a, at) { a.st = 'idle'; a.then = null; a.job = null; a.spot = null; a.t = 3 + this.rng() * 4; a.hop = 0; a.at = at || a.at; }
    // ---- чем заняться дальше ----
    plan(a) {
      if (this.drill && this.coach(a) && this.rng() < .7 && this.toDrill(a)) return;
      const r = this.rng(), nodes = Object.keys(NODES).filter(this.ok), houses = this.town.built.filter(h => this.list.filter(o => o.plot === h.plot && (o.st === 'in' || o.then === 'in')).length < T.build(h.b).seats);
      if (r < .26 && houses.length) { const h = this.pick(houses), p = PLOTS[h.plot], b = T.build(h.b); return this.go(a, 'd' + h.plot, [p.x + b.door[0], p.y + BASE + b.door[1]], 'in', { plot: h.plot }); }
      if (r < .46) { const i = this.pick([...this.ring.keys()].filter(i => !this.ring[i])); if (i !== undefined) { const an = i / SEATS * Math.PI * 2 + .26, x = FIRE.x + Math.cos(an) * 118, y = FIRE.y + Math.sin(an) * 64, k = ['a', 'b', 'c', 'd'].sort((p, q) => far(NODES[p], [x, y]) - far(NODES[q], [x, y]))[0]; if (this.go(a, k, [x, y], 'fire')) this.ring[i] = a; return; } }
      if (r < .68) { const b = this.pick(this.list.filter(o => o !== a && o.st === 'idle' && !o.mate && !o.say && !o.fresh && this.ok(o.at))); if (b) { const s = a.x < b.x ? -1 : 1, x = b.x + s * 52; if (!inFoot(x, b.y) && !nearFire(x, b.y) && onLand(x, b.y, NODES[b.at][2], 12) && this.go(a, b.at, [x, b.y + 2], 'chat')) { a.mate = b; b.mate = a; b.t = 30; return; } } }
      const to = this.pick(nodes); this.go(a, to, this.spot(to), 'idle');
    }
    // ---- учёба: двое героев щекочут подушки у трапа, Валенок остаётся на стройке ----
    coach(a) { return a.hero && a.hero !== 'valenok'; }
    toDrill(a) { const i = M.PILLOWS.findIndex((_, i) => !this.list.some(o => o !== a && o.pillow === i && (o.st === 'train' || o.then === 'train'))); if (i < 0) return false; const [x, y] = M.PILLOWS[i]; return this.go(a, GATE, [x - 56, y + 2], 'train', { pillow: i }); }
    setDrill(on, now) { // now: только что открыли город, герои уже на месте
       if (this.drill === on) return; this.drill = on; if (on) for (const a of this.list) if (this.coach(a) && !a.mate && a.st !== 'in') { if (a.st === 'work') this.free(a, 'd' + a.plot); if (a.st === 'yard' || a.then === 'yard') { this.dismiss(a); continue; } if (this.toDrill(a) && now) { [a.x, a.y] = a.pts.at(-1); this.arrive(a); } } if (!on) for (const a of this.list) if (a.st === 'train') a.t = this.rng() * 3; }
    crew() { return this.list.filter(a => a.then === 'work' || a.st === 'work'); }
    hire(now) { // набрать бригаду: видна часть, считаются все. Первыми зовём новеньких, героев и тех, кто умеет нужное на этой стадии
      const s = this.town.site; if (!s) return; const stage = this.stage(), p = PLOTS[s.plot], want = Math.min(CFG.BUILDERS, Math.max(3, Math.ceil(this.list.length * .4))), team = this.crew(), fits = a => T.workOf(a.k, stage).length;
      const idle = this.list.filter(a => !team.includes(a) && a.st !== 'in' && a.st !== 'ride' && a.st !== 'train' && a.then !== 'train' && a.st !== 'yard' && a.then !== 'yard' && !(this.drill && this.coach(a)) && !a.mate && (now || a.st === 'idle' || a.st === 'fire' || a.fresh || a.hero)).sort((a, b) => (b.fresh > 0) - (a.fresh > 0) || (b.hero ? 1 : 0) - (a.hero ? 1 : 0) || (fits(b) > 0) - (fits(a) > 0) || a.seed - b.seed);
      for (const a of idle) { if (team.length >= want && !a.fresh || team.length >= CFG.BUILDERS + 3) break; const job = this.choose(a, stage, team), spot = this.place(job, p, team); if (!this.go(a, 'd' + s.plot, [spot[0], spot[1]], 'work', { plot: s.plot, job: job.id, spot, stage })) continue; team.push(a);
        if (now && !a.fresh) { [a.x, a.y] = spot; this.arrive(a); } } // новенькие идут по трапу сами
    }
    // ---- корабль: вторая бригада. town.yard: { p, stage }: какая деталь и какая половина, 0 придумать, 1 собрать ----
    mending() { return this.list.filter(a => a.st === 'yard' || a.then === 'yard'); }
    tasks() { const y = this.town.yard, p = y && ship().part(y.p); return p ? p[ROLES[y.stage]].map(ship().job) : []; }
    staff(now) {
      const y = this.town.yard, tag = y ? y.p + y.stage : '', jobs = this.tasks(), can = k => jobs.filter(c => +k[c.t] === c.v), had = this.mending();
      if (this.yardTag !== tag) { this.yardTag = tag; for (const a of had) { if (y && can(a.k).length) { a.job = this.duty(a, can(a.k)); continue; } this.dismiss(a); } } if (!y) return;
      const team = this.mending(), want = Math.min(6, Math.max(2, Math.ceil(this.list.length * .2))), free = a => !a.mate && !a.wake && !(this.drill && this.coach(a)) && a.then !== 'yard' && a.then !== 'work' && a.then !== 'train' && (now ? a.st !== 'work' : a.st === 'idle' || a.st === 'fire');
      if (now) for (const a of this.list) { if (team.length + this.list.filter(b => free(b) && can(b.k).length).length >= want) break; if (!a.hero && free(a) && !can(a.k).length) { const i = this.pool.findIndex(k => can(k).length); if (i < 0) break; const k = this.pool.splice(i, 1)[0]; this.pool.push(a.k); a.k = k; } } // нужные сидят дома: город только открыли, пусть сразу будут тут
      const fit = this.list.filter(a => free(a) && a.st !== 'yard' && can(a.k).length).sort((a, b) => a.seed - b.seed), any = this.list.filter(a => free(a) && a.st !== 'yard' && !can(a.k).length && !a.hero);
      while (team.length < want) { const a = fit.shift() || (team.length ? null : any.shift()); if (!a) break; const spot = YARD.find(q => !team.some(o => o.spot === q)); if (!spot || !this.go(a, AWAY, null, 'yard')) break; a.spot = spot; a.job = can(a.k).length ? this.duty(a, can(a.k)) : 'ponder'; a.pts.push([...WAY[4]], [...WAY[3]], [...WAY[2]], [...spot]); team.push(a); if (now) { [a.x, a.y] = spot; this.arrive(a); } }
    }
    duty(a, can) { const n = id => this.mending().filter(o => o !== a && o.job === id).length; return can.reduce((b, c) => n(c.id) < n(b.id) ? c : b).id; } // дела два: берём то, где рук меньше
    dismiss(a) { const there = a.st === 'yard' || a.y > WAY[3][1]; if (!there) { a.then = 'idle'; a.pts = a.pts.slice(0, Math.max(1, a.pts.length - 4)); a.job = null; a.spot = null; return; } Object.assign(a, { st: 'walk', then: 'idle', to: AWAY, job: null, spot: null, pts: [[...WAY[2]], [...WAY[3]], [...WAY[4]], [...NODES[AWAY]]] }); }
    stage() { return Math.min(this.town.site?.stage || 0, CFG.STAGES.length - 1); }
    // Дело по чертам. Умеет несколько: берёт то, где рук меньше
    choose(a, stage, team) { const n = id => team.filter(o => o !== a && o.job === id).length, can = T.workOf(a.k, stage); return can.length ? can.reduce((b, w) => n(w.id) < n(b.id) ? w : b) : n('nap') ? IDLE.help : IDLE.nap; }
    place(job, p, team) { // свободное место для дела: [x, y, высота]
      if (job.way === 'nap') return [p.x + PILE[0], p.y + PILE[1] + 3, 0]; if (job.way === 'route') return [p.x + PILE[0] + 34, p.y + PILE[1] + 16, 0];
      const all = (job.way === 'up' ? UP : GROUND).map(([x, y, z = 0]) => [p.x + x, p.y + y, z]), busy = q => team.filter(o => o.spot && o.spot[0] === q[0] && o.spot[1] === q[1] && o.spot[2] === q[2]).length; return all.reduce((b, q) => busy(q) < busy(b) ? q : b);
    }
    shift() { // началась новая стадия: кому тут нечего делать, тот свободен, остальные меняют дело
      const stage = this.stage(), p = PLOTS[this.town.site.plot], team = this.crew(); let left = team.length;
      for (const a of team) if (!a.hero && !a.fresh && left > 3 && !T.workOf(a.k, stage).length) { left--; a.spot = null; if (a.st === 'work') { this.free(a, 'd' + a.plot); a.t = 0; } else a.then = 'idle'; }
      const stay = this.crew(); for (const a of stay) { a.job = null; a.spot = null; } for (const a of stay) { const job = this.choose(a, stage, stay); Object.assign(a, { job: job.id, spot: this.place(job, p, stay), stage, load: 0, leg: 0, back: false, wait: 0 }); }
    }
    arrive(a) {
      if (a.wake) { a.wake = false; a.sp = a.pace; a.quiet = 2; if (a.then === 'in') this.home?.(a); }
      a.at = a.to; const then = a.then; a.then = null; a.st = then || 'idle'; a.pts = null;
      if (then === 'idle') a.t = 1.5 + this.rng() * 5; else if (then === 'in') a.t = 5 + this.rng() * 14; else if (then === 'train') { const [p, q] = M.CFG.TRAIN; a.t = p + this.rng() * (q - p); a.dir = 1; } else if (then === 'fire') { a.t = 9 + this.rng() * 14; a.dir = a.x < FIRE.x ? 1 : -1; }
      else if (then === 'chat') { const b = a.mate; if (!b || b.st !== 'idle') { a.st = 'idle'; a.t = 1; a.mate = null; return; } b.st = 'chat'; a.t = b.t = 9; a.dir = a.x < b.x ? 1 : -1; b.dir = -a.dir; const d = this.pick(K.TALK.duo); a.line = [d[0], .3]; b.line = [d[1], 3.4]; }
      else if (then === 'yard') { a.t = this.rng(); a.dir = a.x < 640 ? 1 : -1; }
      else if (then === 'work') { a.t = this.rng(); a.load = 0; a.leg = 0; a.back = false; a.dir = this.face(a); if (a.fresh) a.fresh = Math.min(a.fresh, 14); }
    }
    face(a) { return a.job === 'nap' ? 1 : a.x < PLOTS[a.plot].x ? 1 : -1; } // лицом к дому
    work(a, dt) {
      const j = jobOf(a.job), p = PLOTS[a.plot], b = T.build(this.town.site.b); a.t += dt;
      if (j.way !== 'up' && j.way !== 'nap' && a.z > 0) { a.z = Math.max(0, a.z - 160 * dt); return; } // сначала слезть
      if (j.way !== 'route') { const far = Math.hypot(a.spot[0] - a.x, a.spot[1] - a.y); if (far > .5) { if (a.z > 0) { a.z = Math.max(0, a.z - 160 * dt); return; } if (this.move(a, a.spot, dt)) { a.dir = this.face(a); a.moving = false; } return; } }
      if (j.way === 'up') { const lvl = [a.spot[2], .42, 0].find(z => this.top > z + .02 || !z), z = b.h * lvl; a.z += Math.max(-90 * dt, Math.min(60 * dt, z - a.z)); }
      if (j.way === 'nap') a.z = 34;
      if (j.way === 'route') { // от досок к дому и обратно. Колёса быстрее всех
        const k = a.seed * 4 | 0, way = [[p.x + PILE[0] + 34, p.y + PILE[1] + 16], [p.x - 70, p.y + 66 + k * 4], [p.x + 74 - k * 16, p.y + 62 + k * 4]], to = way[a.leg];
        if (a.wait > 0) { a.wait -= dt; a.moving = false; return; } if (this.move(a, to, dt * (a.job === 'cart' ? 1.5 : .9))) { if (a.leg === 2) { a.load = 0; a.back = true; a.wait = .7; } if (a.leg === 0) { a.load = 1; a.back = false; a.wait = .5; } a.leg += a.back ? -1 : 1; }
      }
    }
    move(a, to, dt) { const dx = to[0] - a.x, dy = (to[1] - a.y) / SQUASH, d = Math.hypot(dx, dy), v = a.sp * dt; a.moving = true; a.step += dt * a.sp / 9; if (Math.abs(dx) > 3) a.dir = dx < 0 ? -1 : 1; if (d <= v) { a.x = to[0]; a.y = to[1]; return true; } a.x += dx / d * v; a.y += dy / d * v * SQUASH; return false; }
    step(dt) {
      this.time += dt; this.hireT = (this.hireT || 0) - dt; if (this.town.site && this.hireT < 0) { this.hireT = 1.5; this.hire(false); } this.staffT = (this.staffT || 0) - dt; if (this.town.yard && this.staffT < 0) { this.staffT = 1.7; this.staff(false); }
      this.beast?.step(dt); this.mobs?.step(dt); this.slick?.step(dt); if (this.out.length) { for (const o of this.out) o.t -= dt; while (this.out[0]?.t <= 0) this.hatch(this.out.shift()); }
      for (const a of this.list) {
        a.moving = false; if (a.quiet > 0) a.quiet -= dt; if (a.hop > 0) a.hop = Math.max(0, a.hop - dt); if (a.fresh > 0) a.fresh = Math.max(0, a.fresh - dt); if (a.say && (a.say.t -= dt) <= 0) a.say = null;
        if (a.z > 0 && a.st !== 'work' && a.st !== 'ride') a.z = Math.max(0, a.z - 160 * dt);
        if (a.st === 'ride') { if (this.beast?.riders.includes(a)) continue; this.free(a); } // место на голове ведёт Ужасий
        if (a.say && a.st === 'walk') continue; // говорит стоя: облачко успевают прочитать
        if (a.st === 'walk') { if (this.move(a, a.pts[0], dt)) { a.pts.shift(); if (!a.pts.length) this.arrive(a); } }
        else if (a.st === 'work') { if (this.town.site?.plot === a.plot) this.work(a, dt); else this.free(a); }
        else if (a.st === 'yard') a.t += dt;
        else if ((a.t -= dt) <= 0) {
          if (a.st === 'in') { const p = PLOTS[a.plot]; if (this.pool.length && !a.hero && !a.fresh) { const need = this.tasks(), i = Math.max(0, need.length && this.mending().length < 6 ? this.pool.findIndex(k => need.some(c => +k[c.t] === c.v)) : 0), k = this.pool.splice(i, 1)[0]; this.pool.push(a.k); a.k = k; } a.y = Math.max(a.y, p.y + 10); } // вышел сосед, который сидел дома
          if (a.st === 'chat') { this.leave(a); a.st = 'idle'; } this.leave(a); this.plan(a);
        }
      }
      this.chatter(dt);
    }
    // ---- разговоры ----
    talking() { const l = [...this.list, ...(this.mobs?.list || []), ...(this.slick ? [this.slick] : [])].filter(a => a.say); return this.beast?.say ? [...l, this.beast] : l; }
    where(a) { const h = this.town.built.find(h => 'd' + h.plot === a.at); return { st: a.job === 'nap' && a.st === 'work' ? 'nap' : a.st, role: a.st === 'yard' ? ship().job(a.job)?.role || 'sci' : null, job: a.job, hero: a.hero, house: a.st === 'walk' ? null : h?.b, fresh: a.fresh > 0, wild: !this.town.built.length, scare: this.beast?.st === 'here' }; }
    speak(a, text) { a.say = { text, t: 2.4 + text.length * .06 }; a.quiet = 14; // потом помолчит и дойдёт, куда шёл
      this.said = [...this.said, text].slice(-24); }
    chatter(dt) {
      if (this.calm) return; for (const a of this.list) if (a.line) { a.line[1] -= dt; if (a.line[1] <= 0) { const t = a.line[0]; a.line = null; if (a.mate) a.mate.say = null; if (this.talking().length < CFG.TALK && this.canSay(a, t)) this.speak(a, t); } }
      if ((this.talkT -= dt) > 0) return; this.talkT = .7 + this.rng() * 1.2; if (this.talking().length >= CFG.TALK) return;
      const may = this.list.filter(a => !a.say && !(a.quiet > 0) && a.st !== 'in' && a.st !== 'chat' && !a.mate && a.then !== 'in'), news = may.filter(a => a.fresh > 0);
      for (let i = 0; i < 8 && may.length; i++) { const a = this.pick(!i && news.length ? news : may), t = K.Talk.pick(this.where(a), this.rng, this.said); if (this.canSay(a, t)) return this.speak(a, t); } // за краем экрана говорить некому, ищем другого
    }
    poke(a) { a.hop = .6; const list = this.rng() < .3 ? K.TALK.poke : null; for (const o of this.talking()) if (o !== a) o.say = null; this.speak(a, list ? this.pick(list) : K.Talk.pick(this.where(a), this.rng, this.said)); }
    party(plot, p = PLOTS[plot], says = K.TALK.hooray) { for (const a of this.list) if (a.st !== 'in' && Math.abs(a.x - p.x) < 420 && Math.abs(a.y - p.y) < 300) { a.hop = 3 + this.rng() * 1.5; if (a.st === 'walk') { a.st = 'idle'; a.then = null; a.t = 4; this.leave(a); a.at = this.close(a); } a.say = null; } const near = this.list.filter(a => a.hop > 1 && a.st !== 'in'); for (let i = 0; i < 2 && near.length; i++) { const a = this.pick(near), t = this.pick(says); if (!a.say && this.canSay(a, t)) this.speak(a, t); } }
    close(a) { return Object.keys(NODES).filter(this.ok).sort((p, q) => far(NODES[p], [a.x, a.y]) - far(NODES[q], [a.x, a.y]))[0]; }
    // Честный счёт всех жителей: кто гуляет, кто на стройке, кто дома, кому дома ещё не хватило
    tally() {
      const work = this.list.filter(a => a.st === 'work' || a.then === 'work' || a.st === 'yard' || a.then === 'yard').length, inside = this.list.filter(a => a.st === 'in').length, seats = this.town.built.reduce((n, h) => n + T.build(h.b).seats, 0), home = inside + Math.min(this.pool.length, Math.max(0, seats - inside));
      return { all: this.list.length + this.pool.length, work, walk: this.list.length - work - inside, home, grass: this.list.length + this.pool.length - work - (this.list.length - work - inside) - home };
    }
  }
  return { Life, route, inFoot, jobOf, PILE };
})();
if (typeof module !== 'undefined') module.exports = Folk;
