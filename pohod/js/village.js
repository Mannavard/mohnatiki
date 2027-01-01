// Старая деревня из оригинала: додики и энергия, сохранение mohnatiki-vil. Когда додики переехали в город (World.settle),
// она замирает: ключ остаётся запасной копией и больше не меняется. До переезда всё считает как раньше. Жители города живут отдельно, в world/.
const db=World.open(),game=Pohod.create({camp:Camp.camp(db.s)});
const B=[[20,'🛁','Ванна коллективного бульканья'],[50,'🧦','Музей одиноких носков'],[100,'🍌','Институт поскальзывания'],[200,'🎺','Оркестр носовых труб'],[300,'🧀','Сырный лифт в никуда'],[500,'🩴','Памятник потерянному тапку'],[750,'🎡','Колесо принудительных обнимашек'],[1000,'🚀','Космодром диванов'],[2000,'🛸','Посольство инопланетных бабушек'],[5000,'🌋','Вулкан манной каши']];
const DO=['нюхаю облако','крашу воздух','учу камень петь','ем суп вилкой','глажу кактус','кормлю пылесос','ищу свой нос','продаю вчерашний ветер','сплю стоя. Строго','дрессирую носок'];
const fresh=()=>({pop:Camp.shelf(db.s).home,energy:30,mult:1,turbo:0,last:Date.now()});
let V=fresh(),el=null,sure2=false;
try{Object.assign(V,JSON.parse(localStorage.getItem('mohnatiki-vil')))}catch(e){}
const built=()=>B.filter(b=>V.pop>=b[0]).length,rate=()=>.3*(1+built())*V.mult*(Date.now()<V.turbo?5:1);
const moved=()=>Object.hasOwn(db.s.imported,'crowd');
function vsave(){if(moved())return;try{localStorage.setItem('mohnatiki-vil',JSON.stringify(V))}catch(e){}}
function tick(){if(moved())return;const was=built(),now=Date.now();V.pop+=rate()*Math.min((now-V.last)/1000,7200);V.last=now;vsave();
  if(!el)return;
  if(built()>was){shout('ПОСТРОИЛИ! 🎉');fireworks(5);tone([523,659,784,1047])}
  update()}
function update(){const q=c=>el.querySelector(c),n=built(),next=B[n],pop=Math.floor(V.pop);
  q('.vpop').innerHTML=iconize(`🐾 ${pop} · +${rate().toFixed(1)}/с · ⚡ ${V.energy}`);
  q('.vnext').innerHTML=next?`До новой постройки: ${next[0]-pop}<br><progress max="${next[0]}" value="${pop}"></progress>`:'Всё построено. Додики довольны и бесполезны.';
  q('[data-v=mult]').innerHTML=iconize(`🎺 Навсегда ×${V.mult+1} · ${20*V.mult} ⚡`);
  if(el.dataset.n!=n){el.dataset.n=n;q('.builds').innerHTML=iconize(B.slice(0,n+1).map((b,i)=>`<div class="b">${i<n?b[1]:'❓'}<br>${i<n?b[2]:'Откроется на '+b[0]}</div>`).join(''))}
  const yard=q('.yard'),want=Math.min(4+Math.floor(pop/10),28);
  while(yard.children.length<want){const e=document.createElement('div');e.className='dweller';e.style.cssText=`left:${rnd(75)}%;top:${60+rnd(150)}px;animation-duration:${3+rnd(5)}s`;
    e.innerHTML=`<span class="say">${DO[rnd(DO.length)]}</span>${mon([rnd(3),rnd(3),rnd(3),rnd(3)])}`;yard.append(e)}
  const who=yard.children[rnd(Math.min(8,yard.children.length))];who.querySelector('.say').textContent=DO[rnd(DO.length)]}
function village(){el=document.createElement('div');el.className='vil';
  el.innerHTML=iconize(`<button class="go" data-v="close">← К походу</button><br><h2>Старая деревня</h2><p class="now vpop"></p><p class="vnext"></p><div class="yard"></div>
  <div class="row"><button data-v="turbo">🚀 Турбо ×5 на 30 с · 10 ⚡</button><button data-v="mult"></button><button data-v="buy">⚡ +100 (демо)</button></div>
  <p>Оплаты здесь нет: демо-кнопка даёт энергию бесплатно. Нажимай на додиков, это тоже ускоряет. В лагере ждут: ${game.camp.length}.</p><div class="builds"></div><p><button data-v="wipe">Начать деревню заново</button></p>`);
  document.body.append(el);update();
  el.onclick=e=>{const t=e.target.closest('[data-v],.dweller');if(!t)return;const a=t.dataset.v;
    if(a=='close'){el.remove();el=null;draw();return}
    if(a=='turbo'&&V.energy>=10){V.energy-=10;V.turbo=Date.now()+30000;shout('ТУРБО! 🚀')}
    if(a=='mult'&&V.energy>=20*V.mult){V.energy-=20*V.mult;V.mult++;shout('×'+V.mult+'! 🔥')}
    if(a=='buy')V.energy+=100;
    if(a=='wipe'){if(!sure2){sure2=true;t.textContent='Точно? Жители города и лагерь останутся';return}V={...fresh(),pop:0};sure2=false;vsave();el.remove();el=null;draw();return}
    if(!a){V.pop+=V.mult;burst(e.clientX,e.clientY,6,50);tone([880,1320]);t.querySelector('.say').textContent='ой! щекотно'}
    vsave();update()}}
setInterval(tick,1000);
