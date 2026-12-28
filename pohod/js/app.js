// Экран похода: рисует состояние из rules.js, передаёт ему нажатия, итог отдаёт в общий мир через save.js.
const { N, STEPS, SIZE } = Pohod, TR = World.TRAITS, inHub = parent !== window;
const btn=(a,t,cls='',off)=>`<button class="${cls}" data-a="${a}" ${off?'disabled':''}>${t}</button>`;
const row=a=>`<div class="row">${a.map(mon).join('')}</div>`, who=i=>`<span class="who" data-id="${i}">${mon(game.party[i])}</span>`;
const plural=(n,[a,b,c])=>{const d=n%10,h=n%100;return `${n} ${d===1&&h!==11?a:d>1&&d<5&&(h<12||h>14)?b:c}`};
const low=t=>TR[t][0].toLowerCase(),trait=(t,v)=>`${low(t)}: ${TR[t][1][v]}`,isHero=k=>World.HEROES.some(h=>World.toKey(h.m)===k);

// 10 испытаний: название, цель и ход, правило
const Q=[['Три норы','Рассели всех: нажми на зверька, потом на нору.','Норы делят по одной секретной черте.'],
['Сонная сова','Найди того, кто снится сове.','Она говорит, сколько из 4 черт совпало. 5 попыток бесплатны.'],
['Капризная лодка','Сажай по двое.','Одна секретная черта у пары совпадает, другая различается.'],
['Живая цепочка','Переводи по одному.','У следующего минимум 2 черты такие же, как у предыдущего.'],
['Волшебник-заказчик','Приведи того, кого он просит.','Читай заказ внимательно: там есть «НЕ».'],
['Светлячки','Запомни, кто подпрыгнул, и повтори по порядку.','Порядок важен.'],
['Плот','Набери зверьков точно на нужный вес.','Вес зверька равен числу его глаз.'],
['Водопад','Пускай по одному.','Есть секретная черта: сначала все с одним её видом, потом с другим, потом с третьим.'],
['Фотограф','Выбери двоих для снимка.','У пары должно быть ровно столько общих черт, сколько просят.'],
['Трио','Собери троих музыкантов.','По названной черте все трое разные.']];

// Слова героев. Что именно подсказать, решает rules.js
const SAY={
  by:h=>`Тут всё решает одна черта: ${low(h.trait)}`, equal:h=>`У пары должно совпасть вот это: ${low(h.trait)}`, dream:h=>`Сова бормочет во сне: «${trait(h.trait,h.value)}»`,
  link:h=>`Бери того, у кого такие же ${h.traits.map(low).join(' и ')}`, count:h=>`Под заказ подходит: ${h.n}`, again:()=>'Смотри, они прыгают ещё раз', eyes:h=>`Положи на плот по глазам: ${h.eyes.join(' + ')}`,
  common:h=>`Есть подходящая пара. Общее у неё: ${h.traits.map(low).join(', ')}`, rare:h=>`Береги редких. ${TR[h.trait][0]}: ${TR[h.trait][1][h.value]}, таких осталось ${h.n}`,
  notrait:h=>`${TR[h.trait][0]} тут ни при чём. Пнул`, no:h=>h.keep?'Сове снятся точно не эти, я отметил':h.withSel?'С выбранным эти не подойдут, я отметил':h.one!=null?'Отмеченные крестиком не подойдут к тому, кто с галочкой':'Этих сейчас не бери, я отметил',
  hole:h=>`Вижу! Этому в нору ${h.hole+1}`, near:h=>`Вижу похожего на сон: совпадает ${h.n} из 4`, set:h=>h.yes.length>1?'Вижу! Вот эти вместе':'Вижу! Вот этот один', one:()=>'Вижу! Сейчас вот этот',
};
const QUIET={kisel:'Тут и без каши всё ясно. Подсказка пока при мне',valenok:'Пинать тут некого. Подсказка пока при мне',glaz:'Смотрю, а добавить нечего. Подсказка пока при мне'};

let tab='',quiet=null,shown,trip='',came=null; // trip: номер похода, came: кто дошёл, как это записал общий мир
const refill=()=>{if(!game.lvl){db.reload();game.camp=Camp.camp(db.s)}};
function act(a){
  const [k,x]=a.split(':');quiet=null;
  if(k==='home'){if(inHub)parent.postMessage('mohnatiki:home','*');else location.href='../index.html';return}
  if(k==='vil'){village();return}
  if(k==='ed')tab=tab?'':'ed';
  else if(k==='hint'){const h=game.hint(x);if(!h)quiet=x;else if(h.say==='again')game.d.show=true}
  else{
    if(k==='play')refill();
    game.act(a);
    if(k==='play'){trip=Camp.tripId();came=null;db.change(s=>Camp.start(s,game.party))}
    if(k==='new')refill();
    // Записываем сразу после последнего испытания: можно закрыть игру, не дожидаясь салюта
    const home=game.home();
    if(home&&!came){came=db.change(s=>Camp.arrive(s,trip,home))||[];V.pop+=home.length*10;V.energy+=home.length;vsave()}
  }
  draw();
}

function draw(){
  const old={};app.querySelectorAll('[data-id]').forEach(e=>old[e.dataset.id]=e.getBoundingClientRect());
  const {d,lvl}=game;render();
  const key=lvl+':'+d.type,fresh=shown!==key,oops=d.oops||[];shown=key;d.oops=null;
  if(fresh){scrollTo(0,0);app.querySelector('.can')?.scrollIntoView({block:'center'})}
  if(calm)return;
  app.querySelectorAll('[data-id]').forEach((e,n)=>{const i=+e.dataset.id;
    if(fresh){e.animate([{transform:'translateY(-70px) scale(0)'},{transform:'translateY(6px) scale(1.2,.8)',offset:.7},{transform:'none'}],{duration:550,delay:n*70,fill:'backwards'});return}
    const a=old[i],b=e.getBoundingClientRect(),bad=oops.find(o=>o[0]==i);
    if(bad){const h=app.querySelector(`[data-a="hole:${bad[1]}"]`)?.getBoundingClientRect();
      if(!h){e.animate([0,-18,18,-14,14,0].map(r=>({transform:`rotate(${r}deg)`})),{duration:600});return}
      const dx=h.x+h.width/2-b.x-b.width/2,dy=h.y+h.height/3-b.y-b.height/2,at=`translate(${dx}px,${dy}px) `;
      e.animate([{transform:'none'},{transform:at+'scale(.5)',offset:.35},{transform:at+'scale(.15)',offset:.55},{transform:`translate(${dx/2}px,${dy/2-90}px) scale(1.3) rotate(360deg)`,offset:.75},{transform:'translateY(6px) scale(1.25,.75) rotate(720deg)',offset:.92},{transform:'rotate(720deg)'}],{duration:1100})}
    else if(a&&Math.hypot(a.x-b.x,a.y-b.y)>30){const dx=a.x+a.width/2-b.x-b.width/2,dy=a.y+a.height/2-b.y-b.height/2,s=a.width/b.width;
      e.animate([{transform:`translate(${dx}px,${dy}px) scale(${s})`},{transform:`translate(${dx}px,${dy+8}px) scale(${s*1.25},${s*.7})`,offset:.15},{transform:`translate(${dx/2}px,${dy/2-100}px) scale(1,1.3) rotate(${dx>0?-25:25}deg)`,offset:.55},{transform:'translateY(5px) scale(1.3,.7)',offset:.85},{transform:'translateY(-8px) scale(.95,1.08)',offset:.93},{transform:'none'}],{duration:800,easing:'ease-in-out'})}
  })}
function guides(){
  const said=game.live().map(h=>`<p><b>${World.HEROES.find(q=>q.id===h.who).name}:</b> ${SAY[h.say](h)}</p>`);if(quiet)said.push(`<p><b>${World.HEROES.find(q=>q.id===quiet).name}:</b> ${QUIET[quiet]}</p>`);
  return `<div class="guides" role="group" aria-label="Подсказки героев, по одной за поход">${World.HEROES.map(h=>`<button class="guide ${game.used[h.id]?'off':''}" data-a="hint:${h.id}" ${game.canHint(h.id)?'':'disabled'}>${mon(h.m)}<span>${h.name}<small>${game.used[h.id]?'уже подсказал'+(h.id==='glaz'?'а':''):game.canHint(h.id)?'подсказка':'1 подсказка'}</small></span></button>`).join('')}</div><div aria-live="polite">${said.length?`<div class="told">${said.join('')}</div>`:''}</div>`;
}
function arrival(){
  const s=db.s,fresh=came.filter(c=>c.isNew).length,n=came.length;
  return `<h1 data-fur>${n?'Дома!':'Отряд не дошёл'}</h1><div class="scene hero">${land(4,Math.min(8,Math.ceil(Camp.shelf(s).home/6)),Camp.shelf(s).home>=36)}${row(World.HEROES.map(h=>h.m))}</div>
  <p class="note">${n?`До города добрались ${n} из ${N}. ${fresh?`Новых: ${fresh}.`:'Все уже знакомые.'}`:'В этот раз никто не добрался.'} Жителей в городе: ${s.residents.length} из 81. В лагере ждут: ${game.camp.length}.</p>
  ${db.saved?'':'<p class="note">Браузер не дал сохранить. Жители пропадут, когда закроешь страницу</p>'}
  <div class="row">${btn('home','В город','go big')}${btn('new','За следующим отрядом')}</div>
  <ul class="came">${[...came].sort((a,b)=>b.isNew-a.isNew).map(c=>`<li class="${c.isNew?'new':''}">${mon(World.toMon(c.k))}${c.isNew?'Новый житель':isHero(c.k)?'Двойник героя, ×'+c.n:'Знакомый, ×'+c.n}</li>`).join('')}</ul>`;
}
function render(){
  const {lvl,d,party,msg,pick}=game;
  let h=lvl&&lvl<6?`<div class="map" style="justify-content:center">Шаг ${lvl} из ${STEPS} · Отряд: ${party.length}</div>`:'';
  if(!lvl){
    h+=`<h1 data-fur>Мохнатики идут домой</h1><div class="rules"><p>Проведи ${N} зверьков по тропинкам: в каждом походе 5 испытаний из 10. Кто дойдёт, станет жителем города.</p><p>Кисель, Валенок и Глазунья идут рядом. У каждого одна подсказка на весь поход.</p></div>
    <div class="scene hero">${land(0)}${row(World.HEROES.map(q=>q.m))}</div>
    ${btn('play','▶ ИГРАТЬ','go big')}<div class="row">${btn('ed','🎨 Свой отряд',tab?'on':'')}${btn('vil','🏡 Старая деревня')}</div>${game.camp.length?`<p class="note">В лагере ждут: ${game.camp.length}. Они пойдут первыми.</p>`:''}`;
    if(tab)h+=`<div>${mon(pick)}</div><div class="row">${TR.map(([n,v],i)=>btn('cyc:'+i,n+': '+v[pick[i]]+' 🔄')).join('')}</div>
    <div class="row">${btn('add','➕ Взять в отряд','',party.length>=N||game.twin(pick))}</div><p class="note">В отряде ${party.length} из ${N}. Остальных добавим сами. Нажми на зверька, чтобы убрать.</p><div class="row">${party.map((m,i)=>btn('drop:'+i,mon(m))).join('')}</div>`;
  }else if(lvl==6)h+=arrival();
  else if(d.type==null){
    h+=`<div class="split"><div><h2>Выбери тропинку</h2><br><p class="note">Наверху город. Нажми на светящийся кружок.</p>${guides()}</div>${trailMap(game)}</div>`;
  }else{
    const t=d.type,[title,goal,rule]=Q[t],tips=game.live(),near=tips.find(q=>q.say==='near'),yes=tips.filter(q=>q!==near).flatMap(q=>q.yes||(q.one!=null?[q.one]:[])),no=tips.flatMap(q=>q.no||[]),dens=tips.filter(q=>q.say==='hole'&&d.wait.includes(q.yes[0])).map(q=>q.hole);
    h+=`<div class="split"><div><h2>${title}</h2><div class="rules"><p>🎯 ${goal}</p><p>🔍 ${rule}</p><p>🏮 Ошибка гасит фонарь. Их 6.</p></div><p class="lamps" role="img" aria-label="Фонарей: ${d.lives}">${'🏮'.repeat(d.lives)||'Фонари погасли'}</p><p aria-live="polite" class="${msg?'msg':''}">${msg}</p>`;
    const ask=d.over?'':t==4?`Нужен: ${low(d.a)} — ${TR[d.a][1][d.va]}, и ${low(d.b)} — НЕ ${TR[d.b][1][d.vb]}`:t==6?`Нужный вес: ${d.T}. Набрано: ${game.eyes(d.sel)}`:t==8?`Общих черт должно быть: ${d.K}`:t==9?`Разными должны быть: ${low(d.a)}`:t==3?(d.prev?'Предыдущий: '+mon(d.prev):'Начни цепочку с любого'):t==0&&d.sel.length?'👉 Теперь нажми на нору':'👉 Нажми на зверька';
    h+=`${ask?`<p class="now">${ask}</p>`:''}${guides()}</div><div><div class="scene ${d.bad?'sad':''}">${land(t%3+1)}`;
    if(t==0)h+=`<div class="holes ${d.sel.length?'ready':''}">${d.holes.map((a,i)=>`<div class="den ${dens.includes(i)?'yes':''}">${btn('hole:'+i,hole()+'<br>Нора '+(i+1),'',d.over||!d.sel.length)}<div class="home">${a.map(who).join('')}</div></div>`).join('')}</div>`;
    else h+=t==1?owl(d.over):t==2?boat:`<div class="totem">${trialIcon(t)}</div>`;
    h+=`<div class="meadow">${party.map((_,i)=>{const q=d.show&&d.seq?d.seq.indexOf(i):-1,here=d.wait.includes(i),mark=!here?'':near?.yes[0]===i?'near':yes.includes(i)?'yes':no.includes(i)?'no':'';return `<div class="slot ${q<0?'':'flash'} ${mark}" style="animation-delay:${.4+q*.8}s">${here?btn('sel:'+i,who(i),d.sel.includes(i)?'on':'',d.over):''}${mark?`<span class="mark" role="img" aria-label="${mark=='yes'?'Подходит':mark=='no'?'Не подходит':'Похож на сон'}">${mark=='near'?near.n+'/4':''}</span>`:''}</div>`}).join('')}</div>`;
    d.show=false;
    if(t>0&&d.done.length)h+=`<p>Уже на той стороне:</p><div class="shore">${d.done.map(who).join('')}</div>`;
    h+='</div>';
    if(t==1)h+=`<div class="row">${d.log.map(([i,c])=>`<span class="note">${mon(party[i])}<br><b>${c} из 4</b></span>`).join('')}</div>`;
    if(t==2)h+=`<div class="row">${d.log.map(([x,y,g])=>`<span class="note">${mon(party[x])}${mon(party[y])}<br>${g?'✅':'❌'}</span>`).join('')}</div>`;
    if(d.over)h+=btn('next','Идти дальше','go');
    h+='</div></div>';
  }
  app.innerHTML=iconize(h);FurText.all(app,true);
}
app.onclick=e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const g=game,a=b.dataset.a,was={l:g.lvl,p:g.party.length,n:g.d.done?.length||0,h:g.d.lives};
  const r=b.getBoundingClientRect(),x=e.clientX||r.x+r.width/2||innerWidth/2,y=e.clientY||r.y+r.height/2||innerHeight/2;
  act(a);
  if(a==='home')return;
  if(a.startsWith('hint')){tone(quiet?[330,262]:[523,784,1047]);return}
  const {lvl,party,d}=g,n=d.done?.length||0;
  if(lvl!=was.l){if(!lvl||!was.l)combo=0;if(lvl==6&&!party.length)shame(2);else if(lvl&&was.h!==0){stars+=25;if(lvl<6)shout('НОВЫЙ УРОВЕНЬ! 🚀');tone([523,784])}}
  else if(d.lives<was.h){combo=0;if(d.lives){shout('Упс! 🙈');tone([300,220])}else shame(2)}
  else if(n>was.n){combo++;stars+=10*combo;shout(combo>1?`КОМБО ×${combo}! 🔥`:['СУПЕР! 🎉','КРАСОТА! 💎','ЕСТЬ! ⚡'][rnd(3)]);burst(x,y,30+combo*6,190);burst(innerWidth/2,innerHeight*.4,24,230);tone([523,659,784,1047].map(f=>f*(1+Math.min(combo,6)/12)));mega(x,y,combo)}
  else{stars++;burst(x,y,9,75);tone([660,880]);if(party.length==N&&was.p<N){shout('ОТРЯД ГОТОВ! 🥳')}}
  score();
  const end=lvl==6&&was.l<6&&party.length==N&&was.h!==0;
  if(end){setTimeout(()=>{fireworks(35);epic(15)},900);const team=[...party];setTimeout(()=>victory('ВСЕ 12 ДОМА!',team),700)}
  else if(lvl>0&&lvl<6&&d.over&&!d.seen){d.seen=true;if(d.lives==6&&!d.wait.length)setTimeout(()=>{fireworks(16);shout('ФУЛЛ КОМБО! 👑')},900);const team=d.done.map(i=>party[i]),c=team.length,go=()=>app.querySelector('[data-a=next]')?.click();
    const big=!d.wait.length&&(c==N||d.lives==6);
    setTimeout(()=>big?victory(c==N?'ВСЕ 12 ПРОШЛИ!':'ПРОШЛИ ВСЕ!',team,go):go(),!d.lives?3400:big?700:1200)}};
addEventListener('storage',e=>{if(e.key===World.KEY&&!game.lvl&&!el){refill();draw()}});
draw();
