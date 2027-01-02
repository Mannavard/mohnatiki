// node hub/proba/flow.js [минут]: темп первого часа. Новичок идёт по целям настоящей игры (quest.js, next.js, samovar.js, rules.js, log.js, rubble.js), выдуманы только секунды игрока: TAKE.
// Печатает минуту за минутой, что на кнопке. «пока» значит: цель ещё зреет, игрок летает за людьми. ЖДЁТ: делать совсем нечего. До 40-й минуты такого быть не должно, иначе падает.
const assert = require('assert'), D = '../', W = require('../../world/world.js'), T = require(D + 'config.js'), R = require(D + 'rules.js'), K = require(D + 'ship.js'), H = require(D + 'haul.js'), U = require(D + 'unlock.js'), Q = require(D + 'quest.js'), N = require(D + 'next.js'), L = require(D + 'lights.js'), LOG = require(D + 'log.js'), B = require(D + 'rubble.js'), V = require(D + 'samovar.js'), C = require(D + 'scout.js'), TL = require(D + 'till.js'), Y = require(D + 'daily.js'), E = require('../../world/energy.js'), DW = require(D + 'dawn.js');
// Секунды игрока: по живой партии 02.01.2027 на телефонном размере, с чтением реплик. Поход и прокачка прикинуты
const TAKE = { start: 165, pick: 4, fly: 85, miss: 55, wake: 25, tap: 6, kick: 9, dig: 75, talk: 25, trip: 240, shop: 20, scout: 8 }, END = (Number(process.argv[2]) || 60) * 60, CALM = 40 * 60;
const s = W.fresh(), T0 = Date.UTC(2027, 0, 2, 18), rows = []; let t = 0, filler = 0, wait = 0, flights = 0, last = '', calm = 0;
const now = () => T0 + t * 1000, mm = x => String(Math.floor(x / 60)).padStart(3) + ':' + String(Math.round(x % 60)).padStart(2, '0'), say = (what, mark = '') => rows.push(`${mm(t)}  ${String(Q.chapter(s).name).padEnd(16)} ${what}${mark ? '   ' + mark : ''}`);
// Всё, что само дозрело, и награды
function settle() {
  U.all(s); LOG.tick(s); Y.visit(s, now(), '2027-01-02', []); TL.tick(s, now()); V.tick(s, now()); DW.tick(s, now()); R.tick(s, now()); H.tick(s, now()); K.tick(s, now()); C.tick?.(s, now()); for (let p; (p = Q.take(s));) if (p.end) { say(`конец главы, +${p.socks}`); t += TAKE.talk; U.all(s); } U.all(s); LOG.tick(s);
}
// Полёт к огоньку. Каждый третий не долетает: половина пути остаётся
function fly(why) { const l = L.target(s), fail = !L.sure(s) && ++flights % 3 === 0; const d = s.games.divan ??= {}; d.flights = (d.flights || 0) + 1; W.count(s, 'flights'); if (!L.sure(s) && !E.spend(s, 'f' + t, now()).ok) return false; say(`полёт ${l.left} м${l.who ? ', ' + LOG.WHO[l.who] : ''}${fail ? ', не долетел' : ''}`, why); t += fail ? TAKE.miss : TAKE.fly + TAKE.wake; if (fail) { L.miss(s, l.id, l.left * .6); W.earn(s, 10); } else { W.earn(s, L.pay(l)); L.win(s, l.id); L.meet(s); } return true; }
// Одно нажатие жёлтой кнопки. false: цель ещё зреет
function act(a) {
  const q = N.step(s), go = (what, sec) => { say(what); t += sec; return true; };
  const site = R.look(s, now()), sam = V.look(s, now()), w = R.waiting(s)[0];
  if (w) { go('новоселье: ' + T.build(w.b).name, TAKE.tap); R.open(s, w.b); if (DW.on(s)) U.grow(s, 'till'); return true; }
  if (H.waiting(s).length) { go('приехал кусок корабля', TAKE.tap); H.take(s); return true; }
  if (C.look(s, now()).st === 'back') { go('отряд вернулся', TAKE.talk); C.take(s, now()); return true; }
  if (a.do === 'go' && a.to === 'divan' && !L.shelf(s).n) return fly('');
  if (site?.free) { say('пинки: дом'); t += TAKE.kick; for (let i = 0; i < 12 && R.shelf(s).site; i++) R.kick(s, now()); return true; }
  if (sam.up && sam.free) { say('пинки: самовар'); t += TAKE.kick; for (let i = 0; i < 12 && s.samovar.up; i++) V.kick(s, now()); return true; }
  if (a.do === 'dawn') { const k = DW.step(s); if (k === 'radar') { say('пинаем радар'); t += TAKE.kick; for (let i = 0; i < 9 && DW.step(s) === 'radar'; i++) DW.kick(s, now()); DW.end(s); U.grow(s, 'divan'); t += TAKE.talk; return true; } go({ junk: 'обломок', couch: 'копаем кучу', socks: 'носок с ветки' }[k], TAKE.pick); if (k === 'couch') { DW.dig(s); if (DW.step(s) !== k) t += TAKE.talk; } else DW.pick(s, k, s.dawn[k][0]); return true; }
  if (a.do === 'log' && LOG.unread(s)) { const id = LOG.unread(s); go('журнал: ' + LOG.NOTES.find(n => n.id === id).from, TAKE.talk); LOG.open(s, id); return true; }
  if (a.do === 'gifts') { Y.takeCal(s); return go('подарки', TAKE.tap * 2); }
  if (a.do === 'till' && TL.take(s, now())) { W.count(s, 'till'); return go('носки с домов', TAKE.tap); }
  if (['up', 'wake'].includes(a.do) || q.do === 'up') { const who = K.asleep(s).slice(0, K.beds(s).free); if (who.length) { K.wake(s, who, now()); return go('разбудили: ' + who.length, TAKE.tap * 2); } }
  if (B.next(s) != null && (a.do === 'rubble' || q.do === 'rubble')) { const p = B.next(s); go('завал', TAKE.dig); B.clear(s, p); B.shown(s); return true; }
  if (!V.why(s)) { V.start(s, now()); return go(`греем самовар до ${V.level(s) + 1}`, TAKE.tap); }
  if (q.do === 'build' && R.start(s, R.free(s)[0].id, q.b, now())) return go('строим: ' + T.build(q.b).name, TAKE.tap * 2);
  if (q.do === 'mend' && K.start(s, q.p, now())) return go('делаем деталь', TAKE.tap * 2);
  if (U.open(s, 'scout') && C.look(s, now()).st === 'idle' && !C.look(s, now()).price && C.send(s, C.look(s, now()).next.id, now())) return go('отряд ушёл', TAKE.scout);
  if (a.do === 'go' && a.to === 'pohod' && E.spend(s, 'p' + t, now()).ok) { go('поход', TAKE.trip); W.count(s, 'trips'); const r = W.queue(77).filter(k => !W.has(s, k)); for (const k of r.slice(0, 4)) W.meet(s, W.toMon(k)); W.earn(s, 28); return true; }
  if (a.do === 'go' && a.to === 'divan' && Q.look(s, now()).row?.id === 'shop' && s.socks >= 15) { const d = s.games.divan; d.up = { ...d.up, skid: 1 }; W.pay(s, 15); return go('прокачка дивана', TAKE.shop); }
  if (a.do === 'go' && a.to === 'divan') return fly(''); return false;
}
// Вступление ведёт сцена start.js: оно кончается рассветом, самовар уже починен, один спасён. Дальше первое утро, dawn.js
K.land(s, now()); U.land(s); W.meet(s, '2011'); U.grow(s, 'folk'); DW.begin(s); B.land(s); LOG.land(s); Q.land(s); V.shelf(s); say('авария, костёр, первый спасённый, самовар 2'); t += TAKE.start; s.samovar.lv = 2;
for (let guard = 0; t < END && guard < 2000; guard++) {
  settle(); const g = Q.look(s, now()), a = g.act || {}; if (act(a)) { calm = 0; continue; }
  const why = g.text + (a.do ? ` (${a.do})` : ''); if (fly('пока: ' + why)) { filler++; last = why; continue; }
  if (!wait || calm) { say('ЖДЁТ: ' + why); } if (t < CALM) wait += 10; t += 10; calm = 0;
}
console.log(rows.join('\n'));
const folk = s.residents.length - W.HEROES.length, homes = s.town.built.filter(x => !x.wait).length;
console.log(`\nпрошло ${mm(t).trim()}: домов ${homes}, самовар ${V.level(s)}, спасено ${folk}, записок ${LOG.NOTES.filter(n => LOG.read(s, n.id)).length}, завалов ${B.n(s)}, корабль ${K.found(s) ? 'найден' : 'ещё в тумане'}. Полётов, пока цель зреет: ${filler}. Ждал до 40-й минуты: ${wait} с`);
const h = a => (a.reduce((x, y) => x + y, 0) / 3600).toFixed(1).replace('.', ','); console.log(`таймеры острова: самовар ${h(V.ROWS.filter(Boolean).map(r => r[0] / 1000))} ч, дома ${h(T.CFG?.TIMES || T.TIMES)} ч`);
assert(wait === 0, 'до 40-й минуты есть простой');
