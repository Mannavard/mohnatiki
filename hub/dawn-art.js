// Вид первого утра на карте: обломки, носки на ветках, куча с диваном, радар. Правила в dawn.js, нажатия в hub.js.
// view.dawn = { step, junk, dug, socks, radar: null | 1 | { p, at } } или null. collect(view, all): положить в порядок рисования. hit(view, x, y, near): [что, номер]. box(view): куда показать пальцем.
// take(view, k, i, calm): вещь уже взята по правилам, тут она ещё летит. wave(view, calm): радар позвал, от него идут круги.
const DawnArt = (() => {
  const TAU = Math.PI * 2, soft = matchMedia('(prefers-reduced-motion:reduce)'), o = w => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, p = (d, f, w = 5) => `<path d="${d}" fill="${f}" ${o(w)}/>`, svg = (w, h, b) => `<svg ${XM} viewBox="0 0 ${w} ${h}">${b}</svg>`;
  const sock = (x, y, r, a, b, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${p('M-11 -26H11V2Q12 10 24 12Q36 15 33 25Q30 32 14 31H-2Q-13 30 -12 16Z', a, 4.5)}<path d="M-9 -16H9M-9 -7H9" stroke="${b}" stroke-width="5"/></g>`;
  const ART = {
    junk0: [110, 84, p('M10 66L24 14L92 8L102 60L58 76Z', '#8d9db0') + '<path d="M28 20L88 14M20 58L54 68" stroke="#dde6ec" stroke-width="5" stroke-linecap="round"/>' + `<circle cx="62" cy="40" r="17" fill="#8dffd0" ${o(5)}/><path d="M54 36Q58 28 66 30" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`],
    junk1: [110, 84, p('M12 26L60 10L100 24V62L54 78L12 62Z', '#d99a58') + p('M12 26L54 40L100 24L60 10Z', '#f0c98f') + `<path d="M54 40V78M22 44V60M78 46V60" ${o(5)} fill="none"/>` + p('M64 50L90 41V53L64 62Z', '#e8472b', 4)],
    junk2: [110, 84, p('M10 60Q6 22 50 12Q98 8 102 44Q104 72 60 76Q16 78 10 60Z', '#a63a32') + '<path d="M22 50Q24 28 50 23" stroke="#e88a7a" stroke-width="6" fill="none" stroke-linecap="round"/>' + `<circle cx="60" cy="44" r="16" fill="none" ${o(11)}/><circle cx="60" cy="44" r="16" fill="none" stroke="#ffc531" stroke-width="5"/><path d="M60 28V60M44 44H76" stroke="#ffc531" stroke-width="5"/>`],
    junk3: [110, 84, p('M6 48L88 10L98 24L16 64Z', '#c98a4b') + p('M10 22L24 12L104 60L94 74Z', '#8d9db0') + '<path d="M26 24L90 62" stroke="#dde6ec" stroke-width="5" stroke-linecap="round"/><path d="M26 48L52 36" stroke="#f0c98f" stroke-width="5" stroke-linecap="round"/>' + p('M40 30L62 42L56 54L34 42Z', '#33465a', 4)],
    twig: [96, 150, p('M40 146Q44 92 34 52Q30 30 46 10L54 14Q46 34 48 54Q56 92 56 146Z', '#8a5a2c') + p('M44 76Q62 66 74 46L80 52Q70 78 48 92Z', '#8a5a2c', 4) + p('M30 148Q38 128 48 142Q58 126 68 148Z', '#4fae6a', 4)],
    // Пара завязана бантом: мохнатые бантов не вяжут. Кто это делал, скажет не первый остров
    ...Object.fromEntries([['#ff7fae', '#fffaf0'], ['#ffc531', '#e8472b'], ['#5fc6fb', '#fffaf0'], ['#9be08a', '#2f7a4a'], ['#c9a4ff', '#fffaf0']].map(([a, b], i) => ['sock' + i, [100, 92, sock(34, 44, 16, a, b, 1.05) + sock(62, 46, -10, a, b, 1.05) + p('M48 20Q30 2 26 16Q26 28 48 22Q70 30 72 16Q68 2 48 20Z', '#e8472b', 4) + `<circle cx="48" cy="20" r="5" fill="#ffc531" ${o(3)}/>`]])),
    mast: [120, 150, p('M52 8H68L74 126H46Z', '#8d9db0') + '<path d="M58 20L55 118" stroke="#dde6ec" stroke-width="5" stroke-linecap="round"/>' + p('M50 92L14 142H30L60 108L90 142H106L70 92Z', '#a63a32') + `<circle cx="60" cy="72" r="8" fill="#8dffd0" ${o(4)}/>`],
    dish: [150, 120, p('M8 30Q14 104 75 108Q136 104 142 30Q76 62 8 30Z', '#5fc6fb') + `<path d="M31 41Q34 80 54 104L74 108L74 49Q50 48 31 41Z" fill="#ff7fae"/><path d="M118 41Q114 84 96 105Q128 98 139 52L142 30Z" fill="#ffc531"/><path d="M74 49V108M31 41Q34 82 54 104M118 41Q114 84 96 105" ${o(4)} fill="none" stroke-dasharray="7 8"/>` + p('M8 30Q14 104 75 108Q136 104 142 30Q76 62 8 30Z', 'none') + p('M8 30Q76 -6 142 30Q76 62 8 30Z', '#fffaf0') + '<path d="M26 30Q76 8 124 30" stroke="#dcd2c0" stroke-width="5" fill="none" stroke-linecap="round"/>' + sock(74, 14, 4, '#e8472b', '#fffaf0', .72)],
  };
  const pics = {}, pic = k => pics[k] ||= Object.assign(new Image(), { src: svgURL(svg(...ART[k]).replace('<svg ', `<svg width="${ART[k][0] * 2}" height="${ART[k][1] * 2}" `)) }), draw = (g, k, x, y, s = 1, r = 0, sx = 1) => { const m = pic(k), [w, h] = ART[k]; if (!m.naturalWidth) return; g.save(); g.translate(x, y); g.rotate(r); g.scale(s * sx, s); g.drawImage(m, -w / 2, -h, w, h); g.restore(); };
  const load = () => Promise.all(Object.keys(ART).map(k => pic(k).decode().catch(() => 0))), icon = k => svgURL(svg(...(k === 'radar' ? [150, 176, `<g transform="translate(15 50) scale(1 .84)">${ART.mast[2]}</g><g transform="rotate(-10 75 60)">${ART.dish[2]}</g>`] : ART[{ junk: 'junk0', socks: 'sock0' }[k]])));
  const ease = q => q * q * (3 - 2 * q), lerp = (a, b, q) => a + (b - a) * q, COUCH = TOWN.HEARTH.sofa, AT = Dawn.AT, PILE = TOWN.PLOTS[Dawn.HOME];
  // Вещи в пути. Обломок летит сам, за носком летит диван: они стоят в очереди
  const fx = v => v.dawnFx ||= { junk: [], socks: [], wave: null, hop: 0 }, SEC = { junk: .7, socks: 1.25 };
  function step(v, dt) { const f = v.dawnFx; if (!f) return; for (const j of f.junk) j.t += dt / SEC.junk; for (const j of f.junk.filter(j => j.t >= 1)) v.dust(...pileAt(j.i)); f.junk = f.junk.filter(j => j.t < 1); const s = f.socks[0]; if (s) { s.t += dt / (SEC.socks / Math.min(2, f.socks.length)); if (s.t >= 1) { f.socks.shift(); f.hop = 1; } } f.hop = Math.max(0, f.hop - dt * 3); if (f.wave && (f.wave.t += dt) > 7) f.wave = null; }
  const take = (v, k, i, calm) => { if (!calm) fx(v)[k].push({ i, t: 0 }); }, busy = v => !!v.dawnFx && v.dawnFx.junk.length + v.dawnFx.socks.length > 0, wave = (v, calm) => { fx(v).wave = { t: 0, calm }; };
  const pileAt = i => [PILE.x + [-46, 42, -4, 8][i], PILE.y + [6, 10, 24, -18][i]], heapAt = i => [AT.x + [-34, 30, -2, -20, 20][i], AT.y + [4, 6, 14, -12, -10][i]];
  // Где диван: висит у костра или летит за носком и роняет его у радара
  function sofa(v) {
    const s = v.dawnFx?.socks[0]; if (!s) return { x: COUCH.x, y: COUCH.y }; const a = [COUCH.x, COUCH.y], b = [Dawn.SOCKS[s.i].x, Dawn.SOCKS[s.i].y - 62], c = [AT.x, AT.y - 40], t = s.t, [m, n, q] = t < .42 ? [a, b, t / .42] : t < .78 ? [b, c, (t - .42) / .36] : [c, a, (t - .78) / .22], e = ease(q); return { x: lerp(m[0], n[0], e), y: lerp(m[1], n[1], e) - Math.sin(e * Math.PI) * 46, load: t >= .42 && t < .78 ? s.i : null };
  }
  const ring = (g, x, y, r, t) => { const q = t ? t % 1.3 / 1.3 : .35; g.strokeStyle = `rgba(255,214,80,${1 - q})`; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, r + q * 24, (r + q * 24) * .8, 0, 0, TAU); g.stroke(); };
  const shadow = (g, x, y, k) => Hearth.shadow(g, x, y, k);
  // Обломки, которые лежат. Общий рисунок для вступления: там их ещё не трогают
  const lying = (g, i, t) => { const { x, y } = Dawn.JUNK[i]; shadow(g, x, y + 2, 1.6); if (t) ring(g, x, y - 26, 40, t + i * .2); draw(g, 'junk' + i, x, y + 8, .86, [-.06, .05, .08, -.05][i]); };
  const hanging = (g, i, t, still) => { const { x, y } = Dawn.SOCKS[i], a = still ? 0 : Math.sin(t * 1.7 + i * 2) * .07; shadow(g, x, y, 1); draw(g, 'twig', x, y + 4, .8); g.save(); g.translate(x + 2, y - 104); g.rotate(a); draw(g, 'sock' + i, 0, 66, .78); g.restore(); };
  function radar(g, t, { x = AT.x, y = AT.y, still = false, k = 1 } = {}) { shadow(g, x, y, 2); g.save(); g.translate(x, y); g.scale(k, k); draw(g, 'mast', 0, 6, .9); const a = still ? .2 : t * .9; draw(g, 'dish', 0, -66, .82, Math.sin(a) * .12 - .1, .72 + .28 * Math.cos(a)); g.restore(); }
  function collect(v, all) {
    const g = v.g, d = v.dawn, t = soft.matches ? 0 : v.time, f = v.dawnFx, add = (y, fn) => all.push([y, 8, fn]); if (v.radar) add(AT.y, () => radar(g, v.time, { still: soft.matches })); if (!d) return;
    const hot = k => d.step === k, pulse = k => hot(k) ? v.time + .01 : 0; for (const i of d.junk) add(Dawn.JUNK[i].y, () => lying(g, i, pulse('junk')));
    if (!v.built.length && !v.site) for (const i of [3, 0, 1, 2]) if (!d.junk.includes(i) && !f?.junk.some(j => j.i === i)) { const [x, y] = pileAt(i); add(PILE.y + i * .1, () => draw(g, 'junk' + i, x, y + 8, .82, [-.2, .15, .1, 1.2][i])); }
    for (const j of f?.junk || []) add(1e5, () => { const a = Dawn.JUNK[j.i], b = pileAt(j.i), e = ease(Math.min(1, j.t)); draw(g, 'junk' + j.i, lerp(a.x, b[0], e), lerp(a.y, b[1], e) - Math.sin(e * Math.PI) * 130, .86, e * TAU * (j.i % 2 ? 1 : -1)); });
    const wait = (f?.socks || []).filter((s, n) => n || s.t < .42).map(s => s.i); for (const i of [...d.socks, ...wait]) add(Dawn.SOCKS[i].y, () => { hanging(g, i, t, soft.matches); if (hot('socks') && !wait.includes(i)) ring(g, Dawn.SOCKS[i].x, Dawn.SOCKS[i].y - 76, 42, v.time + i * .2 + .01); });
    if (d.radar !== 1) { const mine = [0, 1, 2, 3, 4].filter(i => !d.socks.includes(i) && !(f?.socks || []).some(s => s.i === i)), r = d.radar, q = r ? Math.min(1, r.p + (performance.now() - r.at) / Dawn.NEED) : 0;
      for (const i of mine.slice(0, r ? Math.ceil(mine.length * (1 - q)) : 9)) { const [x, y] = heapAt(i); add(AT.y + i * .1, () => draw(g, 'sock' + i, x, y + 10, .62, [-.3, .4, .1, 1, -.9][i])); }
      if (hot('radar') && !busy(v)) add(AT.y + 1, () => { if (!r) { ring(g, AT.x, AT.y - 20, 56, v.time + .01); return; } const j = soft.matches ? 0 : Math.sin(v.time * 34) * 1.6; g.globalAlpha = .35 + q * .65; radar(g, 0, { x: AT.x + j, still: true, k: .55 + q * .45 }); g.globalAlpha = 1; Hearth.pill(g, AT.x, AT.y - 178, q); }); }
  }
  // Диван в утре: под кучей, копают или уже летает. Ответ: что передать Hearth.sofa
  const couch = v => { const d = v.dawn; if (!d) return {}; if (d.dug < Dawn.DIG) return { junk: Dawn.DIG - d.dug, still: soft.matches || d.step !== 'couch' }; const { x, y } = sofa(v); return { x, y }; };
  function over(v) { // поверх всего: ноша дивана, круг у кучи
    const g = v.g, d = v.dawn; if (d?.step === 'couch') ring(g, COUCH.x, COUCH.y - 36, 74, v.time + .01); if (!d) return; const s = sofa(v); if (s.load != null) draw(g, 'sock' + s.load, s.x, s.y + 46, .7);
  }
  // Круги от радара идут и над туманом: рисуются после него. Где круг прошёл, вспыхивает огонёк: их там много. Потом гаснут, остаётся ближний, к нему и лететь
  const FAR = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4 + .5, r = .36 + Land.rnd(i + 5) * .5; return [TOWN.FIRE.x + Math.cos(a) * r * 1000, TOWN.FIRE.y + Math.sin(a) * r * 760, r]; });
  function rings(v) { const w = v.dawnFx?.wave; if (!w) return; const g = v.g; for (const [x, y, r] of FAR) { const t = w.calm ? w.t : w.t - r * 2, a = Math.min(1, t * 4) * Math.min(1, (7 - w.t) / 2.5) * (w.calm ? .9 : .7 + .3 * Math.sin(w.t * 5 + x)); if (a <= 0) continue; g.globalAlpha = a; g.fillStyle = Space.rad(g, x, y, 46, '#f4feff', 'rgba(110,215,255,.55)', 'rgba(110,215,255,0)'); g.fillRect(x - 46, y - 46, 92, 92); g.globalAlpha = 1; } for (let i = 0; i < 3; i++) { const q = w.calm ? .5 : (w.t - i * .45) / 2; if (q <= 0 || q >= 1) continue; g.strokeStyle = `rgba(141,255,208,${(1 - q) * .9})`; g.lineWidth = 12 * (1 - q) + 3; g.beginPath(); g.ellipse(AT.x, AT.y - 100, q * 1000, q * 800, 0, 0, TAU); g.stroke(); } }
  function hit(v, x, y, near) {
    const d = v.dawn, r = Math.max(48, near), at = (a, b, k = r) => Math.hypot(x - a, y - b) < k; if (v.radar && Math.abs(x - AT.x) < Math.max(50, near) && y < AT.y + 12 && y > AT.y - 165) return ['radar']; if (!d) return null;
    for (const i of d.junk) if (at(Dawn.JUNK[i].x, Dawn.JUNK[i].y - 26)) return ['junk', i]; for (const i of d.socks) if (at(Dawn.SOCKS[i].x, Dawn.SOCKS[i].y - 66, Math.max(58, near))) return ['socks', i];
    if (d.dug < Dawn.DIG && Math.abs(x - COUCH.x) < 92 && y < COUCH.y + 18 && y > COUCH.y - 104) return ['couch']; if (d.step === 'radar' && at(AT.x, AT.y - (d.radar ? 80 : 20), Math.max(d.radar ? 96 : 66, near))) return ['radar']; return null;
  }
  const spot = d => d.step === 'junk' ? [Dawn.JUNK[d.junk[0]].x, Dawn.JUNK[d.junk[0]].y - 26] : d.step === 'couch' ? [COUCH.x, COUCH.y - 36] : d.step === 'socks' ? [Dawn.SOCKS[d.socks[0]].x, Dawn.SOCKS[d.socks[0]].y - 66] : d.step === 'radar' ? [AT.x, AT.y - 30] : null;
  const box = v => { const a = v.dawn && !busy(v) && spot(v.dawn); if (!a) return null; const r = 40 * v.cam.z; return [v.sx(a[0]) - r, v.sy(a[1]) - r, r * 2, r * 2]; };
  return { load, icon, step, take, busy, wave, collect, couch, over, rings, hit, spot, box, lying, hanging, radar };
})();
