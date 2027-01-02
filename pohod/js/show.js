// Праздник и звук: салют, мемы, музыка. Из оригинала, к правилам отношения не имеет.
const app=document.getElementById('app'),rnd=n=>Math.random()*n|0;
let combo=0,stars=0,mute=false,ac;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const hud=document.createElement('button');hud.className='hud';
const score=()=>hud.innerHTML=iconize(`${combo>1?'🔥×'+combo+'  ':''}⭐ ${stars}`);
score();
try{mute=localStorage.getItem('mohnatiki-mute')=='1'}catch(e){}
const snd=document.createElement('button');snd.className='snd chip';
// Звук и звёзды лежат в своей полосе, а не поверх экрана: так они не закрывают ни кнопки, ни карту
const tools=document.createElement('div');tools.className='tools';tools.append(snd,hud);document.body.append(tools);
const sndLabel=()=>snd.innerHTML=iconize(mute?'🔇':'🔊')+`<span class="sr">${mute?'Включить звук':'Выключить звук'}</span>`;sndLabel();
snd.onclick=()=>{mute=!mute;sndLabel();try{localStorage.setItem('mohnatiki-mute',mute?'1':'0')}catch(e){}
  if(mute){ac?.suspend();window.speechSynthesis?.cancel()}else{ac?.resume();music()}};
document.addEventListener('visibilitychange',()=>{try{if(document.hidden){ac?.suspend();window.speechSynthesis?.cancel()}else if(!mute)ac?.resume()}catch(e){}}); // в скрытой вкладке звук спит
function tone(notes){if(mute||document.hidden)return;try{ac=ac||new AudioContext();ac.resume();notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.08;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.22)})}catch(e){}}
function burst(x,y,n,r){if(calm)return;const E=['⭐','✨','💖','🎉','🍬','💎','🌈'];
  for(let i=0;i<n;i++){const s=document.createElement('span'),a=Math.random()*6.28,v=r*(.3+Math.random()),dx=Math.cos(a)*v,dy=Math.sin(a)*v;
    s.className='fx';s.innerHTML=iconize(E[rnd(E.length)]);s.style.cssText=`left:${x}px;top:${y}px;font-size:${14+rnd(20)}px`;document.body.append(s);
    s.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(1.3) rotate(${rnd(360)}deg)`,opacity:1,offset:.7},{transform:`translate(${dx}px,${dy+90}px)`,opacity:0}],{duration:700+rnd(600),easing:'ease-out'}).onfinish=()=>s.remove()}}
function shout(t){const s=document.createElement('div');s.className='shout';
  // слова пушистые, значки остаются картинками рядом
  const words=t.replace(/[^А-ЯЁа-яё0-9×!?.,:… +-]/g,'').trim();s.innerHTML=`<span data-fur data-shout>${words}</span>${iconize(t.replace(words,'').trim())}`;document.body.append(s);FurText.all(s,true);
  const c='translate(-50%,-50%) ';
  s.animate(calm?[{transform:c},{transform:c}]:[{transform:c+'scale(0) rotate(-15deg)'},{transform:c+'scale(1.25) rotate(5deg)',offset:.25},{transform:c+'scale(1)',opacity:1,offset:.75},{transform:'translate(-50%,-160%)',opacity:0}],{duration:1100}).onfinish=()=>s.remove()}
function fx(css,frames,ms,delay=0,html=''){const e=document.createElement('div');e.className='fx';e.style.cssText=css;e.innerHTML=iconize(html);document.body.append(e);e.animate(frames,{duration:ms,delay,fill:'both',easing:'ease-out'}).onfinish=()=>e.remove()}
function boom(){if(mute||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(35,t+.5);g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.6)}catch(e){}}
function mega(x,y,k){
  boom();memes(Math.min(1+k,8));try{navigator.vibrate?.([60,40,60,40,60+k*30])}catch(e){}
  if(calm)return;
  const mid='left:50%;top:40%;border-radius:50%;';
  fx(mid+'width:200vmax;height:200vmax;margin:-100vmax;z-index:15;background:repeating-conic-gradient(#fffaf055 0 10deg,transparent 0 20deg)',[{opacity:0,transform:'rotate(0)'},{opacity:1,offset:.2},{opacity:0,transform:'rotate(90deg)'}],1800);
  fx('inset:0;background:#fff3a8',[{opacity:.25},{opacity:0}],600);
  fx('inset:0;box-shadow:inset 0 0 50px 12px #ff6fa8',[{opacity:0},{opacity:1,offset:.3},{opacity:0}],1500);
  for(let i=0;i<3;i++)fx(`left:${x}px;top:${y}px;width:60px;height:60px;margin:-30px;border-radius:50%;border:8px solid ${['#ff4fa3','#ffd93b','#3fd0ff'][i]}`,[{transform:'scale(.2)',opacity:1},{transform:'scale(12)',opacity:0}],800,i*130);
  const s=Math.min(4+k*3,20);
  app.animate([0,1,-1,1,-1,0].map(v=>({transform:`translate(${v*s}px,${-v*s/2}px) rotate(${v*s/10}deg)`})),{duration:500});
  const h=hud.getBoundingClientRect();
  for(let i=0;i<Math.min(10+k*6,50);i++)fx(`left:${x}px;top:${y}px;font-size:30px`,[{transform:'translate(0,0) scale(.5)'},{transform:`translate(${rnd(240)-120}px,${rnd(240)-160}px) scale(1.6)`,offset:.35},{transform:`translate(${h.x-x}px,${h.y-y}px) scale(.7)`}],900+rnd(300),i*25,'🪙');
  hud.animate([{transform:'scale(1)'},{transform:'scale(1.8)'},{transform:'scale(1)'}],{duration:350,delay:900,iterations:2});
  if(k>2)for(let i=0;i<Math.min(k*5,30);i++)fx(`left:${rnd(95)}%;top:-80px`,[{transform:'translateY(0) rotate(0)'},{transform:`translateY(${innerHeight+160}px) rotate(${rnd(720)-360}deg)`}],1400+rnd(900),rnd(800),mon([rnd(3),rnd(3),rnd(3),rnd(3)]));
  if(k>1&&k==combo){epic(k);const t=['ДВОЙНОЙ УДАР','ВЫ В ОГНЕ','БЕЗУМИЕ','МЕГАБЕЗУМИЕ','ЛЕГЕНДА','ПОВЕЛИТЕЛЬ ДОДИКОВ','САЛЮТ!','ЦУНАМИ УДАЧИ','ГИГАДОДИК','КОСМОС','РАДУЖНЫЙ ВЗРЫВ','РЕАЛЬНОСТЬ ТРЕЩИТ','КОРОЛЬ ВСЕЛЕННОЙ','БОГ ДОДИКОВ'][k-2]||'АБСОЛЮТ +'+(k-15);
    fx('left:0;right:0;top:56%;text-align:center;z-index:22',[{transform:'scale(4)',opacity:0},{transform:'scale(1)',opacity:1,offset:.2},{transform:'scale(1.1)',opacity:1,offset:.8},{opacity:0}],1700,150,`<b class="rank">${t}</b>`)}
}
function siren(sec){if(mute||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(600,t);
  for(let i=1;i*.4<=sec;i++)o.frequency.linearRampToValueAtTime(i%2?1250:600,t+i*.4);
  g.gain.setValueAtTime(.1,t);g.gain.setValueAtTime(.1,t+sec-.4);g.gain.linearRampToValueAtTime(0,t+sec);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+sec)}catch(e){}}
function victory(title,team,then){
  const w=document.createElement('div');w.className='win party';w.setAttribute('role','dialog');
  w.innerHTML=`<div style="font-size:96px">🏆</div><div class="wt" data-fur data-shout>${title}</div><div class="row">${team.map(mon).join('')}</div><button class="go">Забрать +500 ⭐</button>`;
  w.innerHTML=iconize(w.innerHTML);document.body.append(w);FurText.all(w,true);
  const close=()=>{if(!w.isConnected)return;stars+=500;score();w.remove();if(then)then();else{mega(innerWidth/2,innerHeight/2,7);tone([784,988,1175,1568])}};
  w.querySelector('button').onclick=close;if(then)setTimeout(close,4500);memes(14);
  duck(4);siren(4);boom();setTimeout(()=>tone([523,523,523,659,784,659,784,1047]),4000);
  try{navigator.vibrate?.([300,100,300,100,600])}catch(e){}
  if(calm)return;
  w.animate([{transform:'scale(0)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:600});
  [['left:0',90,'#ff1f4b'],['right:0',270,'#1f7bff']].forEach(([side,deg,c],i)=>{const e=document.createElement('div');e.className='fx';e.style.cssText=`${side};top:0;bottom:0;width:40vw;background:linear-gradient(${deg}deg,${c},transparent)`;document.body.append(e);
    e.animate([{opacity:0},{opacity:.3},{opacity:0}],{duration:800,delay:i*400,iterations:5,fill:'both'}).onfinish=()=>e.remove();
    fx(`${side};top:10px;font-size:64px`,[{transform:'rotate(-30deg) scale(1)'},{transform:'rotate(30deg) scale(1.4)'},{transform:'rotate(-30deg) scale(1)'},{transform:'rotate(30deg) scale(1.4)'},{transform:'rotate(0)'}],4000,0,'🚨')});
  party_show();setTimeout(party_show,2000);
  for(let i=0;i<60;i++)fx(`left:${rnd(96)}%;top:-50px;font-size:${24+rnd(24)}px`,[{transform:'translateY(0) rotate(0)'},{transform:`translateY(${innerHeight+120}px) rotate(720deg)`}],1500+rnd(1200),rnd(2500),['🪙','💎','🎉','⭐'][rnd(4)]);
}
const W=['ВАААУ!','ЁМАЁ!','АААА!','УУУУ!','ОФИГЕТЬ!','ВОТ ЭТО ДА!','КРАСАВА!','ЖЕСТЬ!'];
function memes(n){const t=W[rnd(W.length)];
  if(!mute)try{const u=new SpeechSynthesisUtterance(t);u.lang='ru-RU';u.pitch=1.8;u.rate=1.2;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}
  if(calm)return;
  for(let i=0;i<n;i++){const s=rnd(4),p=12+rnd(65),[l,top,dx,dy]=[['-170px',p+'vh',200,0],['100vw',p+'vh',-200,0],[p+'vw','-180px',0,220],[p+'vw','100vh',0,-220]][s],at=`translate(${dx}px,${dy}px) scale(1.15) rotate(`;
    fx(`left:${l};top:${top};z-index:23;text-align:center`,[{transform:'rotate(-40deg) scale(.5)'},{transform:at+'12deg)',offset:.25},{transform:at+'-12deg)',offset:.5},{transform:at+'8deg)',offset:.75},{transform:'rotate(40deg)'}],1700,i*170,`<div class="bub">${i?W[rnd(W.length)]:t}</div>${mon([rnd(3),rnd(3),rnd(3),rnd(3)])}`)}}
function fireworks(n){if(calm)return;const c=document.createElement('canvas'),g=c.getContext('2d');c.className='fx';c.style.cssText='left:0;top:0;width:100%;height:100%;z-index:19';c.width=innerWidth;c.height=innerHeight;document.body.append(c);
  let p=[],f=0,left=n;
  (function tick(){g.clearRect(0,0,c.width,c.height);
    if(left&&f++%10==0){left--;boom();const x=c.width*(.1+Math.random()*.8),y=c.height*(.1+Math.random()*.45),hue=rnd(360);
      for(let i=0;i<72;i++){const a=i/72*6.283,v=i%2?6:2+Math.random()*3;p.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,h:hue+(i%2)*60,t:70})}}
    for(const q of p){q.x+=q.vx;q.y+=q.vy;q.vx*=.97;q.vy=q.vy*.97+.08;q.t--;g.fillStyle=`hsla(${q.h},100%,62%,${Math.max(q.t,0)/70})`;g.beginPath();g.arc(q.x,q.y,3.5,0,7);g.fill()}
    p=p.filter(q=>q.t>0);left||p.length?requestAnimationFrame(tick):c.remove()})()}
function epic(k){if(calm)return;
  if(k>=8)fireworks(k-5);
  const giant=rev=>fx(`${rev?'right':'left'}:-300px;bottom:40px;z-index:21`,[0,1,2,3,4,5,6].map(i=>({transform:`translate(${(rev?-1:1)*i*(innerWidth+600)/6}px,${i%2?-60:0}px) rotate(${i%2?12:-12}deg)`})),2800,0,`<div style="transform:scale(5);transform-origin:${rev?'right':'left'} bottom">${mon([rnd(3),rnd(3),2,rnd(3)])}</div>`);
  if(k>=10)giant(false);
  if(k>=15)giant(true);
  if(k>=12){fx('inset:0;z-index:14;background:conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)',[{opacity:0,filter:'hue-rotate(0deg)'},{opacity:.3,offset:.3},{opacity:0,filter:'hue-rotate(360deg)'}],2500);
    fx('left:50%;top:8%;margin-left:-50px;font-size:100px;z-index:22',[{transform:'translateY(-200px)'},{transform:'translateY(0) scale(1.3)',offset:.4},{transform:'translateY(0)',offset:.8},{opacity:0}],2200,0,'👑')}}
function bleat(){if(mute)return;try{ac=ac||new AudioContext();ac.resume();
  [[0,.3,350],[.42,.3,310],[.84,1.4,280]].forEach(([s,len,f])=>{const o=ac.createOscillator(),v=ac.createOscillator(),vg=ac.createGain(),fl=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+s;
    o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*.75,t+len);v.frequency.value=11;vg.gain.value=24;v.connect(vg).connect(o.frequency);
    fl.type='bandpass';fl.frequency.value=900;g.gain.setValueAtTime(.35,t);g.gain.setValueAtTime(.3,t+len*.8);g.gain.exponentialRampToValueAtTime(.001,t+len);
    o.connect(fl).connect(g).connect(ac.destination);o.start(t);v.start(t);o.stop(t+len);v.stop(t+len)})}catch(e){}}
const JEER=['МИМО! 🤦','Ну ты даёшь… 🙄','Додики в шоке 😬','Даже улитка бы справилась 🐌','Это было жалко 🥲','Додики ржут: ХА-ХА-ХА 🤣','Бабуля прошла бы лучше 👵'];
function shame(lv){stars=Math.max(0,stars-20*lv);score();try{speechSynthesis.cancel()}catch(e){}bleat();duck(3);
  const hold=[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.85},{opacity:0}];
  fx('left:0;right:0;top:28%;z-index:24;text-align:center;white-space:normal',hold,3000,0,`<div class="jeer">МЕЕЕК… МЕЕЕК… МЕЕЕЕЕЕ<br>${lv>1?'ПОЛНЫЙ ПРОВАЛ 💩':JEER[rnd(JEER.length)]}</div>`);
  if(calm)return;
  fx('inset:0;z-index:17;background:#333c',hold,3000);
  app.animate([{transform:'none'},{transform:'translateY(30px) rotate(-3deg)',offset:.3},{transform:'translateY(30px) rotate(-3deg)',offset:.8},{transform:'none'}],{duration:3000});
  fx('left:50%;bottom:-150px;margin-left:-70px;font-size:130px;z-index:23',[{transform:'none'},{transform:'translateY(-170px) rotate(-15deg)',offset:.2},{transform:'translateY(-170px) rotate(15deg)',offset:.5},{transform:'translateY(-170px) rotate(-15deg)',offset:.8},{transform:'none'}],3000,0,'🐐');
  for(let i=0;i<7*lv;i++)fx(`left:${rnd(88)}%;top:${rnd(85)}%;font-size:56px;z-index:22`,[{transform:'scale(4)',opacity:0},{transform:'scale(1)',opacity:1,offset:.2},{transform:'translateY(50px) scale(1.3,.7)',opacity:.8,offset:.8},{opacity:0}],2200,i*100,'🍅')}
const TUNE=('72 0 79 76 72 76 79 84 83 81 79 0 76 0 79 0 81 0 77 81 84 81 77 74 79 80 81 83 0 74 0 79 76 72 76 79 0 84 79 0 81 76 72 76 81 0 84 83 81 0 78 81 86 84 81 78 79 0 83 0 86 0 91 89 '
  +'89 0 89 84 81 0 84 0 88 86 84 79 0 76 79 0 86 0 83 79 74 79 83 86 84 85 84 79 88 0 84 0 77 81 84 89 0 86 84 81 80 0 83 80 88 0 86 83 81 84 88 84 81 0 76 0 79 81 83 85 86 0 91 0').split(' ').map(Number);
const BASS=[48,48,53,43,48,45,50,43,53,48,43,48,53,52,45,43];
let bus,next_t=0,step=0;
function note(m,t,len,type,vol){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(bus);o.start(t);o.stop(t+len)}
function pump(){if(mute||document.hidden||ac.state!='running')return;
  if(next_t<ac.currentTime)next_t=ac.currentTime+.05;
  while(next_t<ac.currentTime+.2){const i=step%TUNE.length,loop=step/TUNE.length|0,up=[0,2,4][loop%3],root=BASS[i/8|0]+up,t=next_t,b=i%8;
    if(TUNE[i])note(TUNE[i]+up,t,.16,'square',.035);
    if(b%4==0){note(root,t,.2,'triangle',.16);note(30,t,.08,'sine',.2)}
    else if(b%4==2){note(root+19,t,.09,'square',.025);note(root+24,t,.09,'square',.025)}
    if(b%2)note(125,t,.02,'square',.012);
    next_t+=[.17,.16,.15][loop%3];step++}}
function music(){if(mute)return;try{ac=ac||new AudioContext();ac.resume();if(!bus){bus=ac.createGain();bus.connect(ac.destination);setInterval(pump,40)}}catch(e){}}
function duck(sec){if(!bus)return;const g=bus.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(.001,t);g.setValueAtTime(.001,t+sec);g.linearRampToValueAtTime(1,t+sec+.5)}
const party_show=()=>{for(let i=0;i<7;i++)setTimeout(()=>burst(rnd(innerWidth),rnd(innerHeight*.6),28,150),i*280)};
