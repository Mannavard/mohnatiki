// Экран похода: рисует состояние из rules.js, передаёт ему нажатия, итог отдаёт в общий мир через save.js.
const { N, STEPS, SIZE } = Pohod, TR = World.TRAITS, inHub = parent !== window;
const btn=(a,t,cls='',off)=>`<button class="${cls}" data-a="${a}" ${off?'disabled':''}>${t}</button>`;
const row=a=>`<div class="row">${a.map(mon).join('')}</div>`, who=i=>`<span class="who" data-id="${i}">${mon(game.party[i])}</span>`;
const plural=(n,[a,b,c])=>{const d=n%10,h=n%100;return `${n}\u00a0${d===1&&h!==11?a:d>1&&d<5&&(h<12||h>14)?b:c}`};
const low=t=>TR[t][0].toLowerCase(),trait=(t,v)=>`${low(t)}: ${TR[t][1][v]}`,isHero=k=>World.HEROES.some(h=>World.toKey(h.m)===k);

// 10 испытаний: имя на карте, вопрос на экране, правило одной строкой
const Q=[['Три норы','Кому какая нора?','Нажми на зверька, потом на нору. Каждая берёт своих по одной секретной черте.'],
['Сонная сова','Кто снится сове?','Сова скажет, сколько из 4 черт угадано. Пять попыток бесплатно.'],
['Капризная лодка','Кого посадить в лодку?','Нужны двое. Одна секретная черта у них общая, другая разная.'],
['Живая цепочка','Кто следующий?','Похожий на предыдущего: хотя бы 2 общие черты.'],
['Волшебник-заказчик','Кого он зовёт?','Читай внимательно, в заказе есть «НЕ».'],
['Светлячки','Кто за кем прыгал?','Запомни и повтори по порядку.'],
['Плот','Кого взять на плот?','Зверёк весит столько, сколько у него глаз.'],
['Водопад','Кто прыгнет первым?','По одному. Сначала все с одним видом секретной черты, потом с другим, потом с третьим.'],
['Фотограф','Кого на снимок?','Нужны двое. Общих черт ровно столько, сколько просят.'],
['Трио','Кто сыграет вместе?','Нужны трое, и по этой черте все разные.']];

// Для карточки на карте: что делать, одной фразой
const WHAT=['Рассели всех по трём норам: каждая берёт только своих.','Угадай, кто снится сове.','Сажай по двое так, чтобы пара понравилась лодке.','Выстрой отряд цепочкой: соседи должны быть похожи.','Приводи волшебнику тех, кого он заказал.','Запомни, кто за кем прыгал, и повтори.','Набери на плот ровно нужный вес.','Пускай по одному в правильной очереди.','Найди пару, у которой столько общего, сколько просят.','Собери трио, где все трое разные.'];

// Слова героев. Что именно подсказать, решает rules.js
// Те же подсказки картинкой: какие черты, сколько глаз. Слова остаются для озвучки и тем, кто читает
const DRAW={by:h=>Trait.all(h.trait),equal:h=>Trait.all(h.trait),dream:h=>Trait.pic(h.trait,h.value),link:h=>h.traits.map(t=>game.d.prev?Trait.pic(t,game.d.prev[t]):'').join(''),common:h=>h.traits.map(t=>Trait.pic(t,1)).join(''),rare:h=>Trait.pic(h.trait,h.value),notrait:h=>`<span class="off">${Trait.all(h.trait)}</span> ❌`,eyes:h=>h.eyes.map(n=>Trait.pic(2,n-1)).join('')};
const SAY={
  by:h=>`Тут всё решает одна черта: ${low(h.trait)}`, equal:h=>`У пары должно совпасть вот это: ${low(h.trait)}`, dream:h=>`Сова бормочет во сне: «${trait(h.trait,h.value)}»`,
  link:h=>`Бери того, у кого такие же ${h.traits.map(low).join(' и ')}`, count:h=>`Под заказ подходит: ${h.n}`, again:()=>'Смотри, они прыгают ещё раз', eyes:h=>`Положи на плот по глазам: ${h.eyes.join(' + ')}`,
  common:h=>`Есть подходящая пара. Общее у неё: ${h.traits.map(low).join(', ')}`, rare:h=>`Береги редких. ${TR[h.trait][0]}: ${TR[h.trait][1][h.value]}, таких осталось ${h.n}`,
  notrait:h=>`${TR[h.trait][0]} тут ни при чём. Пнул`, no:h=>h.keep?'Сове снятся точно не эти, я отметил':h.withSel?'С выбранным эти не подойдут, я отметил':h.one!=null?'Отмеченные крестиком не подойдут к тому, кто с галочкой':'Этих сейчас не бери, я отметил',
  hole:h=>`Вижу! Этому в нору ${h.hole+1}`, near:h=>`Вижу похожего на сон: совпадает ${h.n} из 4`, set:h=>h.yes.length>1?'Вижу! Вот эти вместе':'Вижу! Вот этот один', one:()=>'Вижу! Сейчас вот этот',
};
const QUIET={kisel:'Тут и без каши всё ясно. Подсказка пока при мне',valenok:'Пинать тут некого. Подсказка пока при мне',glaz:'Смотрю, а добавить нечего. Подсказка пока при мне'};

// Лёгкие узлы: название, что делать, что нашли (look выбирает строку), что нашли, когда носков ноль
const EASY={
  rest:['Привал','Посидеть, согреть лапы и высушить носки. Испытания тут нет.',['Пока сушили свои носки, прилипли чужие','Кисель сварил кашу. В кастрюле нашлись носки','Валенок храпел так, что с верёвки упали носки']],
  chest:['Сундук с носками','Открыть крышку и забрать носки. Испытания тут нет.',['Бабушка берегла их на праздник. Праздник настал','Все без пары, зато тёплые','Под носками лежал ещё один сундук. Очень маленький и тоже с носками']],
  event:['Чудо','Заглянуть за дверь. Что там, не знает даже бабушка.',['Пылесос чихнул и отдал всё, что съел за зиму','Кот обменял носки на чесание за ухом','Чайник сказал «спасибо» и выдал сдачу носками','Там прошлогодний Новый год. Подарки ещё не разобрали'],['Там моль. Она уже поужинала, но вам рада','Там зеркало. Мохнатики себе понравились и пошли дальше','Там ничего. Но очень красивое']],
};

const meal=EnergyView.start({db,el:tools.insertBefore(document.createElement('button'),hud),todo:()=>({text:'В город',go:()=>act('home')})}); // каша: одна карта стоит миску
let hints=null; // показ: teach.js решает, что и когда
let tab='',quiet=null,shown,trip='',came=null,stood=null; // stood: где герои стояли на карте. trip: номер похода, came: кто дошёл, как это записал общий мир
const refill=()=>{if(!game.lvl){db.reload();game.camp=Camp.camp(db.s)}};
function act(a){
  const [k,x]=a.split(':');quiet=null;
  const t0=game.d.type,n0=game.d.done?.length||0;if(k==='play'&&meal.can())hints?.did('pohod.play');
  if(k==='home'){if(inHub)parent.postMessage('mohnatiki:home','*');else location.href='../index.html';return}
  if(k==='vil'){if(moved())show(`${mon([1,2,1,2])}<h2>Тут пусто</h2><p>Додики переехали в город. Свет выключили, тапки забыли.</p><div class="row">${btn('stay','Понятно','go')}</div>`,'Старая деревня');else village();return}
  if(k==='ed')tab=tab?'':'ed';
  else if(k==='hint'){const h=game.hint(x);if(!h)quiet=x;else if(h.say==='again')game.d.show=true;if(h)hints?.did('pohod.guide')}
  else{
    if(k==='play'){if(game.lvl)return;if(!meal.pay('',Camp.pay))return;refill();game.seed=db.change(Camp.road).seed}
    game.act(a);
    if(k==='node'){hints?.did('pohod.node');hints?.did('pohod.go')}
    if((k==='sel'||k==='hole')&&t0!=null&&(t0===1||game.d.done.length>n0))hints?.did('trial.'+t0);
    if(k==='play'){trip=Camp.tripId();came=null;db.change(s=>Camp.start(s,game.party))}
    if(k==='new')refill();
    // Записываем сразу после последнего испытания: можно закрыть игру, не дожидаясь салюта
    const home=game.home();
    if(home&&!came){came=db.change(s=>Camp.arrive(s,trip,home,game.seed))||[];if(!moved())V.pop+=home.length*10;V.energy+=home.length;vsave()}
  }
  draw();meal.draw();
  if(k==='node'&&game.find&&game.find.id===+x)found(game.find);
}

// ---- карточка узла: сначала показываем, что там, и только потом идём ----
const card=document.createElement('dialog');card.className='card';card.innerHTML='<section class="window"></section>';document.body.append(card);const page=card.firstChild;
function show(h,label){page.innerHTML=iconize(h);Kit.cap(page);card.setAttribute('aria-label',label);if(!card.open)card.showModal();page.scrollTop=0;card.querySelector('.go,button').focus()}
function look(id){
  const n=game.map.nodes[id],st=spotState(game,id),trial=n.kind==='trial';if(n.kind==='start')return;
  const [title,what]=n.kind==='city'?['Город мохнатиков',`Сюда придут все, кто пройдёт ${STEPS} испытаний.`]:trial?[Q[n.t][0],WHAT[n.t]]:EASY[n.kind];
  const why={can:'',here:'Отряд стоит тут.',was:'Тут вы уже были.',far:n.kind==='city'?'':'Пока далеко, но нитка сюда ведёт.',shut:'С вашей тропы сюда уже не попасть.'}[st];
  const lit=!trial&&n.kind!=='city'&&World.perk(db.s,'lamp')&&(st==='can'||st==='far')?`<p class="won">🧦 ${loot(n)?plural(loot(n),socks3):'пусто'}</p>`:'',cup=n.kind==='rest'&&World.perk(db.s,'teapot')&&st!=='shut'&&st!=='was'?'<p><b>Чайник-дом нальёт чаю: любой герой подскажет ещё раз.</b></p>':'';
  show(`${sceneIcon(trial?n.t:n.kind,'pic')}<h2>${title}</h2><p>${what}</p>${lit}${cup}${why?`<p class="why">${why}</p>`:''}<div class="row">${st==='can'?btn('node:'+id,'Идём','go')+btn('stay','Передумать'):btn('stay','Понятно')}</div>`,title);
}
function found(n){
  const got=db.change(s=>Camp.take(s,game.seed,n.id,loot(n))),[title,,luck,none]=EASY[n.kind],say=got===null?'Тут пусто: носки отсюда вы уже забрали.':got||!none?luck[n.look%luck.length]:none[n.look%none.length];
  const tea=n.kind==='rest'&&Camp.tea(db.s);if(tea)game.tea+=tea;
  trailBar();show(`${sceneIcon(n.kind,'pic')}<h2>${title}</h2><p>${say}</p>${tea?'<p><b>Приехал чай из Чайник-дома!</b> '+(tea>1?'Две чашки: герои подскажут ещё два раза.':'Теперь любой герой может подсказать ещё раз.')+'</p>':''}${got?`<p class="won">🧦 +${plural(got,['носок','носка','носков'])}</p>`:''}<div class="row">${btn('stay','Дальше','go')}</div>`,title);
}

const loot=n=>Camp.loot(db.s,n.socks),socks3=['носок','носка','носков'];
const onMap=()=>game.lvl>0&&game.lvl<6&&game.d.type==null;
function draw(){
  const old={};app.querySelectorAll('[data-id]').forEach(e=>old[e.dataset.id]=e.getBoundingClientRect());
  const {d,lvl}=game,y=scrollY;render();
  const key=lvl+':'+d.type,fresh=shown!==key,oops=d.oops||[];shown=key;d.oops=null;
  if(onMap()){const el=app.querySelector('.trail');trailMap(game,el);trailBar();if(!fresh)scrollTo({top:y,behavior:'instant'});if(fresh||stood!==game.at)trailScroll(el,fresh);if(!fresh&&stood!==game.at&&!calm)trailHop(el,stood);stood=game.at;return}
  if(fresh)scrollTo(0,0);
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
  const said=game.live().map(h=>`<p><b>${World.HEROES.find(q=>q.id===h.who).name}:</b> ${SAY[h.say](h)}${DRAW[h.say]?DRAW[h.say](h):''}</p>`);if(quiet)said.push(`<p><b>${World.HEROES.find(q=>q.id===quiet).name}:</b> ${QUIET[quiet]}</p>`);
  return `<div class="guides" role="group" aria-label="Подсказки героев, по одной за поход">${Show.button('again')}${World.HEROES.map(h=>`<button class="guide ${game.used[h.id]&&!game.tea?'off':''}" data-a="hint:${h.id}" ${game.canHint(h.id)?'':'disabled'}>${mon(h.m)}<span>${h.name}</span></button>`).join('')}</div><div aria-live="polite">${said.length?`<div class="told">${said.join('')}</div>`:''}</div>`;
}
function arrival(){
  const s=db.s,fresh=came.filter(c=>c.isNew).length,late=came.filter(c=>c.boxed).length,box=late>0,n=came.length-late;
  return `<h1 ${n?'data-fur data-legs':'class="plain"'}>${n?'Дома!':'Отряд не дошёл'}</h1><div class="scene hero">${land(4,Math.min(8,Math.ceil(Camp.shelf(s).home/6)),Camp.shelf(s).home>=36)}${row(World.HEROES.map(h=>h.m))}</div>
  <p class="note">${n?`Дошли ${n} из ${N}.${fresh?` Новых: ${fresh}.`:''}`:'Никто не дошёл сам.'}${box?late>1?' Двое приехали в коробке.':' Один приехал в коробке.':''}</p>
  ${db.saved?'':'<p class="note">Браузер не дал сохранить. Жители пропадут, когда закроешь страницу</p>'}
  <div class="row">${btn('home','В город','go big')}${btn('new','Ещё поход')}</div>
  <ul class="came">${[...came].sort((a,b)=>!!b.boxed-!!a.boxed||b.isNew-a.isNew).map(c=>`<li class="${c.isNew?'new':''} ${c.boxed?'boxed':''}">${mon(World.toMon(c.k))}${c.boxed?'<b>В коробке!</b><br>':''}${c.isNew?'Новый житель':isHero(c.k)?'Двойник героя, ×'+c.n:'Знакомый, ×'+c.n}</li>`).join('')}</ul>`;
}
const help=()=>{const p=World.perks(db.s,'pohod');return p.length?`<p class="note"><b>Город помогает:</b> ${p.map(q=>q.short).join(', ')}.</p>`:''};
const den=i=>`<svg class="art" viewBox="-32 -43 64 52" aria-hidden="true">${SCENES.slipper(0,0,1,...[['#ff5a5f','#ffd9b8'],['#8a5bd1','#ffe08a'],['#2fa4a0','#d7fff0']][i])}</svg>`;
const sr=t=>`<span class="sr">${t}</span>`,fill=(n,of)=>'<i class="got"></i>'.repeat(Math.min(n,of))+'<i></i>'.repeat(Math.max(0,of-n));
function render(){
  const {lvl,d,party,msg,pick}=game;
  let h=lvl&&lvl<6&&d.type!=null?`<div class="map"><span class="steps" role="img" aria-label="Шаг ${lvl} из ${STEPS}, в отряде ${party.length}">${Array.from({length:STEPS},(_,i)=>`<i class="${i<lvl?'on':''}"></i>`).join('')}</span><span class="lamps" role="img" aria-label="Фонарей: ${d.lives}">${'🏮'.repeat(d.lives)||'Погасли'}</span></div>`:'';
  if(!lvl){
    h+=`<div class="scene hero start">${land(0)}<h1 data-fur data-legs>Мохнатики идут домой</h1>${row([...World.HEROES.map(q=>q.m),...game.camp.map(c=>c.m||c).filter(Array.isArray).slice(0,5)])}${btn('play','Пошли','go big')}</div>
    <p class="sr">Проведи ${N} зверьков через 5 испытаний. Кто дойдёт, станет жителем города. Герои идут рядом, каждый подскажет один раз за поход. Ошибка гасит фонарь, их 6.</p><div class="how">${Show.button('again')}</div>${help()}<div class="row">${btn('ed','🎨 Свой отряд',tab?'on':'')}${moved()&&!db.s.imported.crowd.folk.length?'':btn('vil','🏡 Старая деревня')}</div>${game.camp.length?`<p class="note">В лагере ждут: ${game.camp.length}. Они пойдут первыми.</p>`:''}`;
    if(tab)h+=`<div>${mon(pick)}</div><div class="row">${TR.map(([n,v],i)=>btn('cyc:'+i,n+': '+v[pick[i]]+' 🔄')).join('')}</div>
    <div class="row">${btn('add','➕ Взять в отряд','',party.length>=N||game.twin(pick))}</div><p class="note">В отряде ${party.length} из ${N}. Остальных добавим сами. Нажми на зверька, чтобы убрать.</p><div class="row">${party.map((m,i)=>btn('drop:'+i,mon(m))).join('')}</div>`;
  }else if(lvl==6)h+=arrival();
  else if(d.type==null){
    h+='<div class="road"></div><div class="trail"></div>';
  }else{
    const t=d.type,[,ask1,rule]=Q[t],tips=game.live(),near=tips.find(q=>q.say==='near'),yes=tips.filter(q=>q!==near).flatMap(q=>q.yes||(q.one!=null?[q.one]:[])),no=tips.flatMap(q=>q.no||[]),dens=tips.filter(q=>q.say==='hole'&&d.wait.includes(q.yes[0])).map(q=>q.hole);
    h+=`<div class="split"><div><h2>${ask1}</h2><p class="sr">${rule}</p><p aria-live="polite" class="${msg?'msg':''}">${msg}</p>`;
    const ask=d.over?'':t==4?`${sr(`${trait(d.a,d.va)}. ${TR[d.b][0]}: НЕ ${TR[d.b][1][d.vb]}`)}<span class="eq">${Trait.pic(d.a,d.va)}${Show.SIGN.yes}</span><span class="ne">${Trait.pic(d.b,d.vb)}${Show.SIGN.no}</span>`:t==6?`${sr(`Глаз: ${game.eyes(d.sel)} из ${d.T}`)}<span class="looks">${fill(game.eyes(d.sel),d.T)}</span>`:t==8?`Общих черт: ${d.K}<span class="dots" aria-hidden="true">${fill(d.K,4)}</span>`:t==9?`${sr(`Разные: ${low(d.a)}`)}${[0,1,2].map(v=>`<span class="ne">${Trait.pic(d.a,v)}</span>`).join('')}`:t==3?(d.prev?sr('После этого, хотя бы 2 общие черты')+mon(d.prev)+`<span class="dots" aria-hidden="true">${fill(2,4)}</span>`:''):'';
    h+=`${ask?`<p class="now">${ask}</p>`:''}${guides()}</div><div><div class="scene ${d.bad?'sad':''}">${land(t%3+1)}`;
    if(t==0)h+=`<div class="holes ${d.sel.length?'ready':''}">${d.holes.map((a,i)=>`<div class="den ${dens.includes(i)?'yes':''}">${btn('hole:'+i,den(i)+`<span class="sr">Нора ${i+1}</span>`,'',d.over||!d.sel.length)}<div class="home">${a.map(who).join('')}</div></div>`).join('')}</div>`;
    else h+=`<div class="totem">${sceneIcon(t,'art',d.over)}</div>`;
    h+=`<div class="meadow">${party.map((_,i)=>{const q=d.show&&d.seq?d.seq.indexOf(i):-1,here=d.wait.includes(i),mark=!here?'':near?.yes[0]===i?'near':yes.includes(i)?'yes':no.includes(i)?'no':'';return `<div class="slot ${q<0?'':'flash'} ${mark}" style="animation-delay:${.4+q*.8}s">${here?btn('sel:'+i,who(i),d.sel.includes(i)?'on':'',d.over):''}${mark?`<span class="mark" role="img" aria-label="${mark=='yes'?'Подходит':mark=='no'?'Не подходит':'Похож на сон'}">${mark=='near'?near.n+'/4':''}</span>`:''}</div>`}).join('')}</div>`;
    d.show=false;
    if(t>0&&d.done.length)h+=`<p>Уже на той стороне:</p><div class="shore">${d.done.map(who).join('')}</div>`;
    h+='</div>';
    if(t==1)h+=`<div class="row">${d.log.map(([i,c])=>`<span class="note">${mon(party[i])}<br>${sr(`${c} из 4`)}<span class="dots" aria-hidden="true">${fill(c,4)}</span></span>`).join('')}</div>`;
    if(t==2)h+=`<div class="row">${d.log.map(([x,y,g])=>`<span class="note">${mon(party[x])}${mon(party[y])}<br>${g?'✅':'❌'}</span>`).join('')}</div>`;
    if(d.over)h+=btn('next','Идти дальше','go');
    h+='</div></div>';
  }
  document.body.classList.toggle('party',lvl==6&&!!came&&came.some(c=>!c.boxed));app.innerHTML=iconize(h);FurText.all(app,true);
}
const press=e=>{if(e.target.closest('#again')){hints?.replay();return}
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const g=game,a=b.dataset.a;
  if(a.startsWith('look:')){look(+a.slice(5));tone([523]);return}
  if(card.contains(b)){card.close();if(a==='stay')return}
  const was={l:g.lvl,p:g.party.length,n:g.d.done?.length||0,h:g.d.lives};
  const r=b.getBoundingClientRect(),x=e.clientX||r.x+r.width/2||innerWidth/2,y=e.clientY||r.y+r.height/2||innerHeight/2;
  act(a);
  if(a==='home'||meal.on)return;
  if(a.startsWith('hint')){tone(quiet?[330,262]:[523,784,1047]);return}
  const {lvl,party,d}=g,n=d.done?.length||0;
  if(lvl!=was.l){if(!lvl||!was.l)combo=0;if(lvl==6&&!party.length)shame(2);else if(lvl&&was.h!==0){stars+=25;if(lvl<6)shout(lvl===1?'ПОШЛИ! 🚀':'ДАЛЬШЕ! 🚀');tone([523,784])}}
  else if(d.lives<was.h){combo=0;if(d.lives){shout('Упс! 🙈');tone([300,220])}else shame(2)}
  else if(n>was.n){combo++;stars+=10*combo;shout(combo>1?`КОМБО ×${combo}! 🔥`:['СУПЕР! 🎉','КРАСОТА! 💎','ЕСТЬ! ⚡'][rnd(3)]);burst(x,y,30+combo*6,190);burst(innerWidth/2,innerHeight*.4,24,230);tone([523,659,784,1047].map(f=>f*(1+Math.min(combo,6)/12)));mega(x,y,combo)}
  else{stars++;burst(x,y,9,75);tone([660,880]);if(party.length==N&&was.p<N){shout('ОТРЯД ГОТОВ! 🥳')}}
  score();
  const end=lvl==6&&was.l<6&&party.length==N&&was.h!==0;
  if(end){setTimeout(()=>{fireworks(35);epic(15)},900);const team=[...party];setTimeout(()=>victory('ВСЕ 12 ДОМА!',team),700)}
  else if(lvl>0&&lvl<6&&d.over&&!d.seen){d.seen=true;if(d.lives==6&&!d.wait.length)setTimeout(()=>{fireworks(16);shout('ФУЛЛ КОМБО! 👑')},900);const team=d.done.map(i=>party[i]),c=team.length,go=()=>app.querySelector('[data-a=next]')?.click();
    const big=!d.wait.length&&(c==N||d.lives==6);
    setTimeout(()=>big?victory(c==N?'ВСЕ 12 ПРОШЛИ!':'ПРОШЛИ ВСЕ!',team,go):go(),!d.lives?3400:big?700:1200)}};
app.onclick=press;card.onclick=e=>{if(e.target===card)card.close();else press(e)}; // нажали мимо карточки: передумали
card.onclose=()=>app.querySelector('.trail button.can')?.focus({preventScroll:true});
addEventListener('resize',()=>{const el=onMap()&&app.querySelector('.trail');if(!el||el.clientWidth===el.layout.W&&trailBig(el)===el.layout.big)return;trailMap(game,el);trailScroll(el,true)}); // повернули телефон
addEventListener('storage',e=>{if(e.key===World.KEY&&!game.lvl&&!el){refill();draw()}});
draw();
hints=Show.start({db,scenes:()=>teach.scenes(game),busy:()=>meal.on||!!el||!!document.querySelector('.win')});
