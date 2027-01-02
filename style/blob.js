// Крупные слова игры: название на заставке, «Рекорд!», крики на холсте. Ровный Bitter, белый с контуром, одной строкой.
//   <h1 data-fur>Город</h1>          крупная надпись, сама ужимается по ширине;  data-fur="num" синее число
//   FurText.all(корень)              примерить размер;  FurText.shout(g, текст, x, y, высота буквы, ширина) крик на canvas
//   FurText.cells(текст)             где стоит каждая буква, для тех, кто двигает их по одной
// Имя осталось от прежних живых букв, чтобы не менять все игры.
const FurText = (() => {
  const FACE = 'Bitter', FONT = `900 100px ${FACE},Georgia,serif`, INK = '#33253f', RATIO = 1.34; // высота заглавной буквы это 1/RATIO кегля
  let ready = false; const later = [], pen = document.createElement('canvas').getContext('2d'), known = {}, go = () => { ready = true; for (const f of later.splice(0)) f(); };
  const face = document.fonts.load(FONT, 'АЯ0×').then(go, go), clean = t => String(t).trim().toUpperCase();
  const wide = t => { if (known[t]) return known[t]; pen.font = FONT; const w = pen.measureText(t).width / 100; if (ready) known[t] = w; return w; };
  function mount(el) { const text = el.textContent.trim(), lay = () => el.style.setProperty('--em', (Math.max(...text.split(/\s+/).map(w => wide(w.toUpperCase()))) + .3).toFixed(3)); const art = document.createElement('span'); art.className = 'fur-art'; art.textContent = text; el.replaceChildren(art); lay(); if (!ready) later.push(lay); }
  function line(g, text, x, y, px, room, fill) {
    const f = Math.min(px * RATIO, room / (wide(text) + .26)), m = Math.max(2, f * .17); if (!(f > .5)) return; g.save(); g.font = `900 ${f}px ${FACE},Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = m; g.strokeStyle = INK; y += f * .35; g.strokeText(text, x, y + f * .05); g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); g.restore();
  }
  const shout = (g, text, x, y, px, room = 1e9) => line(g, clean(text), x, y, px, room, '#fff'), number = (g, text, x, y, px, room = 1e9) => line(g, String(text), x, y, px, room, '#bfe8ff');
  const cells = text => { const up = clean(text); let at = -wide(up) / 2; return [...up].map(c => { const step = wide(c); at += step; return { c, x: at - step / 2 }; }); };
  return { mount, shout, number, cells, warm: () => face, all: (root = document) => root.querySelectorAll('[data-fur]').forEach(mount), jump: el => el.animate([{ scale: .8 }, { scale: 1.08 }, { scale: 1 }], 350) };
})();
