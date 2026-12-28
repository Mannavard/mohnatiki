// Вид карты троп и значки испытаний. Следующая сессия (шаг 3.2) меняет этот файл, правила в rules.js трогать не нужно.
// trialIcon(t): картинка испытания, её же показывает сцена внутри испытания.
// trailMap(g): вся карта. Доступный узел это кнопка с классом can и data-a="node:номер в ряду", app.js сам прокрутит к ней.
const TRIAL_ICONS=['🕳️', '🦉', '🛶', '🔗', '🪄', '✨', '🪵', '💦', '📷', '🎻'];
const trialIcon=t=>TRIAL_ICONS[t];
function trailMap(g){
  const {lvl,nodes,edges,path}=g;
  const at=lvl-1;
  const lines=edges.map((r0,r)=>r0.map((to,c)=>to.map(c2=>{const x=50+100*c,z=50+100*c2,y=450-100*r,walked=r<at-1&&path[r]==c&&path[r+1]==c2,open=r==at-1&&path[r]==c;
      return `<path d="M${x} ${y}C${x} ${y-55} ${z} ${y-45} ${z} ${y-100}" fill="none" stroke="${walked?'#2a9d8f':open?'#e8604c':'#fffdf7'}" stroke-width="${walked||open?9:6}" stroke-linecap="round" stroke-dasharray="${walked?'':'2 14'}"/>`}).join('')).join('')).join('');
  return `<div class="trail"><svg viewBox="0 0 300 500" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`
    +nodes.map((r0,r)=>r0.map((t,c)=>{const on=r==at&&g.canGo(c);return `<span class="spot" style="left:${c*33.33+16.67}%;top:${(4.5-r)*20}%">${btn('node:'+c,trialIcon(t),on?'can':r<at&&path[r]==c?'was':'',!on)}<small>${Q[t][0]}</small></span>`}).join('')).join('')+'</div>';
}
