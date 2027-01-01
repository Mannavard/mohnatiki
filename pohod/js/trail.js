// Вид карты похода: бабушкина квартира снизу вверх, нитки, узлы и герои. Кто где стоит и как идут нитки, считает map.js.
// trailMap(g, el): рисует карту внутрь el по его ширине. Узел это кнопка data-a="look:номер", app.js показывает по ней карточку.
// Состояния узла: can можно идти, here отряд тут, was пройден, far ещё впереди, shut с этой тропы уже не попасть. Отличаются значком и рамкой, а не только цветом.
function spotState(g,id){
  if(id===g.at)return 'here'; if(g.path.includes(id))return 'was'; if(g.canGo(id))return 'can';
  return PohodMap.ahead(g.map,g.at).has(id)?'far':'shut';
}
const SPOT_SAY={can:'можно идти',here:'отряд здесь',was:'пройдено',far:'впереди',shut:'сюда уже не попасть'};
const BADGE={can:'<path d="M5 13L12 6L19 13M5 20L12 13L19 20"/>',was:'<path d="M5 13L10 18L19 7"/>',shut:'<path d="M6 11H18V20H6ZM8 11V8Q8 4 12 4Q16 4 16 8V11"/>'};
const curveD=cs=>cs.map((c,i)=>{const p=q=>q.x.toFixed(1)+' '+q.y.toFixed(1);return (i?'':'M'+p(c.a))+`C${p(c.c1)} ${p(c.c2)} ${p(c.b)}`}).join('');

// Нитка: пройденная толстая и витая, доступная шнурок в полоску, будущая строчкой, закрытая редкие точки
function thread(d,kind){
  const s=(c,w,dash='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
  return kind==='was'?s(LINE,11)+s('#12806a',7)+s('#7fe0c8',7,'3 7'):kind==='can'?s(LINE,11)+s('#ff5a5f',7)+s('#fff',7,'7 9'):kind==='far'?s(LINE,7,'11 9')+s('#fffaf0',3.500,'11 9'):s('#6d6577',3.500,'.1 10');
}
// Комната под картой. Тише героев: без контура во всю силу, цвета приглушены
function flat(L){
  const {W,H,bands:b}=L,{P,sock}=SCENES,K='#7d6650',big=L.big?1:.8,r=(x,y,w,h,c,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" stroke="${K}" stroke-width="3"/>`,f=(x,y,w,h,c,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
  const at=(x,y,k,s)=>`<g transform="translate(${x} ${y}) scale(${k*big})">${s}</g>`,q=(d,c='none',w=3)=>`<path d="${d}" fill="${c}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const floor=b[0].top-16,seat=b[1].foot+12,s3=b[2].foot+12,s4=b[3].foot+12,roof=b[3].top-26,attic=b[4].foot+12,sky=b[4].top-22,m=W*.035;
  // Ковёр с ромбами
  let rug='';for(let y=floor+44,i=0;y<H+60;y+=62,i++)for(let x=i%2?0:W/6;x<=W+W/6;x+=W/3)rug+=`<path d="M${x} ${y-30}l${W/6} 30l${-W/6} 30l${-W/6} -30Z" fill="${i%2?'#b09ad6':'#c2afe2'}"/><path d="M${x} ${y-13}l${W/14} 13l${-W/14} 13l${-W/14} -13Z" fill="#d3c4ec"/>`;
  const jar=(c,t)=>q('M-15 0V-32Q-15 -40 -10 -42H10Q15 -40 15 -32V0Z',c)+q('M-12 -50H12V-42H-12Z',t),cup=c=>q('M-16 -26H14Q14 0 -1 0Q-16 0 -16 -26Z',c)+q('M13 -21Q25 -22 22 -12Q19 -6 11 -8'),plate=c=>q('M0 -52A26 26 0 1 1 -.1 -52Z',c)+`<circle cy="-26" r="15" fill="none" stroke="#fff" stroke-width="3"/>`;
  const pot=q('M-24 0Q-34 -34 -14 -42H16Q36 -34 26 0Z','#f2b8a8')+q('M-14 -42Q0 -56 16 -42Z','#e59a8a')+q('M28 -28Q42 -30 44 -44')+q('M-28 -30Q-46 -30 -40 -12Q-36 -6 -27 -8'),caseA=q('M-46 0V-52H46V0Z','#c98f77')+q('M-14 -52Q-14 -66 0 -66Q14 -66 14 -52')+q('M-28 0V-52M28 0V-52'),box=q('M-34 0V-40H34V0Z','#e3c08f')+q('M-34 -40L-44 -52M34 -40L44 -52M0 0V-14');
  const wood='#d3a983',dark='#bd9069',inside='#f0dfc4';
  return `<svg class="flat" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><pattern id="wp" width="96" height="96" patternUnits="userSpaceOnUse">${[[24,24],[72,72]].map(([x,y])=>`<g fill="#99cfc2"><circle cx="${x}" cy="${y-8}" r="6.400"/><circle cx="${x}" cy="${y+8}" r="6.400"/><circle cx="${x-8}" cy="${y}" r="6.400"/><circle cx="${x+8}" cy="${y}" r="6.400"/></g><circle cx="${x}" cy="${y}" r="4.400" fill="#b4e1d6"/>`).join('')}</pattern></defs>`
    +f(0,0,W,H,'#a6d9cd')+f(0,0,W,H,'url(#wp)')
    // город: вечернее окно под потолком
    +f(0,0,W,sky,'#ffd9a0')+`<circle cx="${W*.84}" cy="${sky*.24}" r="${22*big}" fill="#fff3c4"/>`+[[.16,.2],[.56,.1],[.9,.52]].map(([x,y])=>`<path d="M${W*x-34} ${sky*y+10}q4 -20 22 -14q16 -14 28 2q20 -2 16 12Z" fill="#fff3dd"/>`).join('')+`<path d="M0 ${sky*.72}Q${W*.25} ${sky*.56} ${W*.5} ${sky*.68}T${W} ${sky*.66}V${sky}H0Z" fill="#a9d493"/><path d="M0 ${sky*.86}Q${W*.3} ${sky*.74} ${W*.6} ${sky*.84}T${W} ${sky*.8}V${sky}H0Z" fill="#8fc07a"/>`
    // антресоль: дверцы настежь, внутри чемоданы
    +f(m,sky,W-m*2,attic-sky,inside)+at(W*.2,attic,1,caseA)+at(W*.5,attic,1,box)+at(W*.8,attic,1,jar('#cfe3b8','#e59a8a')+`<g transform="translate(38 0)">${jar('#f5cf94','#a9c7d8')}</g>`)+r(0,sky-10,W,14,dark)+r(0,attic,W,18,wood)+r(0,sky+4,m+4,attic-sky-4,wood)+r(W-m-4,sky+4,m+4,attic-sky-4,wood)
    // верёвка с носками между антресолью и буфетом
    +(roof-attic>90?`<path d="M0 ${attic+34}Q${W/2} ${attic+74} ${W} ${attic+34}" fill="none" stroke="${K}" stroke-width="2.500"/><g opacity=".55">${[[.09,'#ff9ec4'],[.3,'#ffe08a'],[.7,'#a8d8f5'],[.91,'#c9aef5']].map(([x,c],i)=>`<g transform="translate(0 ${attic+46+Math.sin(x*3.14)*18})">${sock(W*x,8,c,i%2?6:-6,.8)}</g>`).join('')}</g>`:'')
    // буфет до самого пола, сзади табуретка
    +f(m,roof,W-m*2,floor-roof,inside)+at(W*.13,s4,1,pot)+at(W*.5,s4,1,plate('#a8d3e0'))+at(W*.87,s4,1,plate('#f2b8a8'))+at(W*.12,s3,1,plate('#cfe3b8'))+at(W*.5,s3,1,cup('#f5cf94'))+at(W*.88,s3,1,jar('#f2b8a8','#cfe3b8'))
    +f(m,s3+14,W-m*2,floor-s3-14,wood)+[[m+10,W/2-m-14],[W/2+4,W/2-m-14]].map(([x,w])=>r(x,s3+30,w,floor-s3-52,'#ddb794',14)).join('')+`<circle cx="${W/2-13}" cy="${(s3+floor)/2}" r="6" fill="#ffd98a" stroke="${K}" stroke-width="3"/><circle cx="${W/2+13}" cy="${(s3+floor)/2}" r="6" fill="#ffd98a" stroke="${K}" stroke-width="3"/>`
    +r(m-4,s4,W-m*2+8,14,wood)+r(m-4,s3,W-m*2+8,16,wood)+r(m-6,roof,12,floor-roof,dark)+r(W-m-6,roof,12,floor-roof,dark)+q(`M4 ${roof}Q${W*.25} ${roof-6} ${W*.38} ${roof-8}Q${W/2} ${roof-34} ${W*.62} ${roof-8}Q${W*.75} ${roof-6} ${W-4} ${roof}V${roof+12}H4Z`,wood)
    +f(0,floor-10,W,H-floor+10,'#b9a4dc')+rug+r(-4,floor-16,W+8,14,'#fffaf0')
    // табуретка
    +q(`M${W*.2} ${seat+20}L${W*.1} ${floor+26}H${W*.17}L${W*.28} ${seat+20}ZM${W*.8} ${seat+20}L${W*.9} ${floor+26}H${W*.83}L${W*.72} ${seat+20}Z`,'#8fb8c9')+r(W*.15,(seat+floor)/2+10,W*.7,12,'#8fb8c9',5)+r(W*.05,seat,W*.9,24,'#a6cbd9',12)
    // тапки у старта
    +`<g opacity=".8">${SCENES.slipper(W*.13,H-34,.9*big,'#f08a8a','#ffd9b8')}${SCENES.slipper(W*.87,H-24,.9*big,'#f08a8a','#ffd9b8')}</g></svg>`;
}
const trailBig=el=>el.clientWidth>=520&&innerHeight>=600;
function trailMap(g,el){
  const W=el.clientWidth,L=PohodMap.layout(g.map,W,trailBig(el)),{at,s}=L,st=g.map.nodes.map(n=>spotState(g,n.id)),order={shut:0,far:1,can:2,was:3},px=o=>Object.entries(o).map(([k,v])=>`${k}:${v.toFixed(1)}px`).join(';');
  const kind=l=>{const i=g.path.indexOf(l.from);return i>=0&&g.path[i+1]===l.to?'was':l.from===g.at?'can':st[l.from]==='far'||st[l.from]==='can'?'far':'shut'};
  const lines=L.links.map(l=>[kind(l),curveD(l.curves)]).sort((a,b)=>order[a[0]]-order[b[0]]).map(([k,d])=>thread(d,k)).join('');
  const spots=g.map.nodes.map(n=>{const a=at[n.id],k=st[n.id],trial=n.kind==='trial';if(n.kind==='start')return '';
    const lamp=World.perk(db.s,'lamp'),title=n.kind==='city'?'Город мохнатиков':trial?Q[n.t][0]:EASY[n.kind][0],label=`aria-label="${title}: ${SPOT_SAY[k]}${lamp&&n.socks!=null&&(k==='can'||k==='far')?', носков '+Camp.loot(db.s,n.socks):''}"`;
    if(n.kind==='city')return `<button class="town" data-a="look:${n.id}" ${label} style="${px({left:a.x-a.size/2,top:a.y-a.size/2,width:a.size,height:a.size})}"><svg viewBox="0 14 100 80" aria-hidden="true">${SCENES.houses()}</svg><span>Город</span></button>`;
    return `<button class="spot ${k} ${trial?'':'light'}" data-a="look:${n.id}" ${label} style="${px({left:a.x-a.size/2,top:a.top,width:a.size,height:a.size})}">${sceneIcon(trial?n.t:n.kind)}${BADGE[k]?`<svg class="badge" viewBox="0 0 24 24" aria-hidden="true">${BADGE[k]}</svg>`:''}${!trial&&lamp&&(k==='can'||k==='far')?`<b class="loot">${Camp.loot(db.s,n.socks)}</b>`:''}</button><span class="tag ${k}" aria-hidden="true" style="${px({left:a.label.x,top:a.label.y,width:a.label.w,height:a.label.h,'font-size':L.font})}">${PohodMap.name(n)}</span>`}).join('');
  const c=at[g.at],start=g.at===g.map.start,h=start?(L.big?92:76):L.big?56:42;
  el.style.height=L.H+'px';el.innerHTML=`${flat(L)}<svg class="threads" width="${W}" height="${L.H}" viewBox="0 0 ${W} ${L.H}" fill="none" stroke-linecap="round" aria-hidden="true">${lines}</svg>${spots}<div class="team" style="left:${c.x.toFixed(1)}px;top:${(start?c.y+h/2:c.y+c.size*.36).toFixed(1)}px;--h:${h}px">${World.HEROES.map(q=>mon(q.m)).join('')}</div>`;
  el.layout=L;
}
const trailBar=()=>{const e=app.querySelector('.road');if(e)e.innerHTML=iconize(`<h2>Куда пойдём?</h2><p>Шаг ${game.lvl} из ${STEPS} · 🧦 ${db.s.socks}</p>`)};
// Герои внизу экрана, путь впереди виден над ними
function trailScroll(el,now){const y=el.getBoundingClientRect().top+scrollY+el.layout.at[game.at].y-innerHeight*(innerHeight<520?(game.at===game.map.start?.84:.88):.7);scrollTo({top:Math.max(0,y),behavior:now||calm?'instant':'smooth'})}
function trailHop(el,from){const a=el.layout.at[from],b=el.layout.at[game.at],t=el.querySelector('.team');if(!a)return;const x=a.x-b.x,y=a.y-b.y,at=(k,up)=>`translate(-50%,-100%) translate(${x*(1-k)}px,${y*(1-k)-up}px)`;
  t.animate([{transform:at(0,0)},{transform:at(.25,26)},{transform:at(.5,0)},{transform:at(.75,26)},{transform:at(1,0)}],{duration:750,easing:'ease-in-out'})}
