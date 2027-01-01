// Кто чем занят у корабля: шапка учёного, очки инженера и двенадцать дел из CREW в ship-config.js.
// Начало координат у ног, мохнатик смотрит вправо. Зовёт view.js, здесь только рисунки.
const YardArt = (() => {
  const { shape, oval, rect, line, put, pen, start } = CrashArt.ink;
  const sci = job => SHIP.job(job)?.role !== 'eng';
  function hat(g, job) { // у учёных квадратная шапка с кисточкой, у инженеров очки на лбу
    start(g); if (sci(job)) { shape('M-16 -62Q0 -54 16 -62V-71H-16Z', '#4a4170', 2.6); shape('M0 -84L32 -74L0 -64L-32 -74Z', '#6b5fa0', 3); line([[0, -74], [25, -70], [26, -56]], 3, '#ffc531'); oval(26, -54, 4, 5, '#ffc531', 2.2); }
    else { line([[-25, -57], [25, -57]], 7); for (const x of [-10, 10]) { oval(x, -58, 9, 8, '#ffc531', 3); oval(x, -58, 5.4, 4.6, '#bfe9ff', 2); } }
  }
  const TOOL = {
    listen(t, w) { shape('M18 -40L46 -52V-20L18 -32Z', '#ffc531', 3.2); oval(47, -36, 6, 16, '#fff0a8', 3); for (let i = 0; i < 2; i++) { const q = (t * .12 + i / 2) % 1; pen(3.4, `rgba(51,37,63,${1 - q})`); G.beginPath(); G.arc(54 + q * 14, -36, 8 + q * 8, -.9, .9); G.stroke(); } },
    signal(t) { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const q = (t * .1 + i / 2) % 1; pen(3.6, `rgba(47,143,208,${1 - q})`); G.beginPath(); G.arc(s * 24, -82, 8 + q * 20, s > 0 ? -1.3 : Math.PI + .3, s > 0 ? -.3 : Math.PI + 1.3); G.stroke(); } line([[30, -4], [30, -46]], 7); line([[30, -4], [30, -46]], 3, '#cfd8ee'); put(30, -48, () => { shape('M-16 -14Q-14 10 8 12Z', '#f4f8ff', 3); oval(5, -9, 4, 4, '#ff5a5f', 2.2); }, 1, Math.sin(t * .3) * .4); },
    erase(t, w) { line([[30, 0], [36, -20]], 5); line([[66, 0], [60, -20]], 5); rect(16, -66, 64, 48, 5, '#2f9a6a', 3.4); pen(3.2, '#fffaf0'); for (const [x, y] of [[26, -54], [26, -42], [26, -30]]) { const n = 42 * (.5 + .5 * Math.sin(t * .4 + y)); G.beginPath(); G.moveTo(x, y); G.lineTo(x + n, y); G.stroke(); } put(28 + w * 12, -64, () => shape('M-8 -8H8V10H-8Z', '#ff9ec4', 2.6), 1, w * .3); },
    aim() { rect(20, -14, 40, 14, 3, '#e0a868', 3); line([[32, -16], [52, -16]], 7); line([[46, -18], [50, -36], [38, -46]], 8); line([[46, -18], [50, -36], [38, -46]], 4, '#a9b8d8'); put(34, -38, () => rect(-6, -18, 12, 32, 4, '#7fe0c8', 3), 1, .35); },
    read(t, w) { put(24, -34, () => { shape(`M-12 -22H32V20Q34 ${34 + w * 3} 44 30H2Q-12 32 -12 18Z`, '#fffaf0', 3.2); rect(-2, -14, 22, 16, 3, '#ffd0e4', 2.4); for (const y of [9, 17]) line([[-3, y], [22, y]], 2.8); }, 1, -.1 + w * .03); },
    count(t) { const n = Math.floor(t * .22) % 4; for (let i = 0; i < 3; i++) oval(-22 + i * 22, -102 + (i < n ? 0 : 3), 8, 8, i < n ? '#ffc531' : '#fffaf0', 3); },
    glue(t, w) { shape('M12 -30H64L58 0H18Z', '#a9b8d8', 3.4); oval(38, -30, 27, 7, '#ff9ec4', 3.2); for (let i = 0; i < 2; i++) { const q = (t * .09 + i / 2) % 1; oval(28 + i * 18, -32 - q * 20, 3 + q * 4, 3 + q * 4, '#ffd0e4', 2.2); } line([[38 + w * 12, -30], [26 + w * 7, -66]], 8); line([[38 + w * 12, -30], [26 + w * 7, -66]], 3.6, '#e8a45a'); },
    cool(t) { rect(52, -26, 30, 26, 6, '#ff7a3a', 3.4); rect(57, -21, 20, 9, 4, '#ffd23f', 0); for (let i = 0; i < 3; i++) { const q = (t * .14 + i / 3) % 1; G.globalAlpha = 1 - q; oval(20 + q * 34, -26 - Math.sin(q * 3) * 5, 3 + q * 7, 3 + q * 6, '#dff6ff', 2.2); } G.globalAlpha = 1; },
    glow(t, w) { G.globalAlpha = .4 + w * .08; G.fillStyle = '#fff07a'; G.beginPath(); G.moveTo(30, -66); G.lineTo(92, -100); G.lineTo(98, -34); G.fill(); G.globalAlpha = 1; V.pic('lantern', 14, -86, 34, 47); },
    crawl(t, w) { const y = Math.max(0, w) * 6; shape(`M-34 ${-34 + y}H34V4H-34Z`, '#a9b8d8', 3.4); oval(0, -34 + y, 35, 10, null, 3.4); rect(-38, -12, 76, 10, 4, '#dbe5f8', 3.2); }, // сидит в трубе по пояс
    kick(t) { const q = Math.max(0, Math.sin(t)) ** 3; put(46 + q * 8, -q * 8, () => { rect(-2, -32, 34, 32, 4, '#e0a868', 3.4); line([[4, -26], [26, -6]], 3, '#b97f45'); line([[26, -26], [4, -6]], 3, '#b97f45'); }, 1, q * .3); put(14 + q * 16, -4 - q * 12, () => shape('M-10 -14H4V-6Q16 -6 15 4H-10Z', '#8b3f1f', 3), 1, -q * .6); if (q > .7) for (const a of [-.9, -.2, .5]) line([[44 + Math.cos(a) * -8, -22 + a * 12], [36 - 4, -26 + a * 18]], 3); },
    haul(t, w) { put(56 + w * 10, -24, () => { shape('M24 0L12 21H-12L-24 0L-12 -21H12Z', '#cfd8ee', 3.6); oval(0, 0, 10, 10, '#8a93b8', 3.2); }, 1, w * .6); }, // гайка ростом с него
    ponder(t, w) { put(4, -106 + w * 3, () => { oval(-20, 20, 3.5, 3.5, '#fff', 2.4); oval(-13, 10, 5, 5, '#fff', 2.4); oval(10, -6, 22, 15, '#fff', 3); pen(4); G.beginPath(); G.moveTo(4, -10); G.quadraticCurveTo(5, -16, 11, -15); G.quadraticCurveTo(18, -12, 11, -5); G.stroke(); oval(11, 1, 2, 2, INK, 0); }); },
  };
  let G, V;
  function tool(view, a, job, beat, wave) { V = view; G = view.g; start(G); hat(G, job); TOOL[job]?.(beat, wave); }
  // Значки половин работы для экрана корабля
  const icon = role => { const k = 'i' + role; if (ICONS[k]) return ICONS[k]; const c = document.createElement('canvas'); c.width = c.height = 120; const q = c.getContext('2d'); q.scale(1.72, 1.72); q.translate(35, role === 'sci' ? 104 : 92); hat(q, role === 'sci' ? 'read' : 'glue'); return ICONS[k] = c.toDataURL(); }, ICONS = {};
  return { tool, hat, icon };
})();
