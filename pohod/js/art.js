// Картинки похода как SVG-строки: мохнатик, пейзажи, сова, лодка, нора. Из оригинала. houses: сколько домиков в деревне.
const LIGHT=['#ffc1dd','#c4efff','#fff6a8'],MID=['#ff4f9a','#2fb2ff','#ffc414'],DARK=['#a80f58','#0a55ad','#d86a00'],LINE='#33253f';
document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[0,1,2].map(i=>`<radialGradient id="fur${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${LIGHT[i]}"/><stop offset=".45" stop-color="${MID[i]}"/><stop offset="1" stop-color="${DARK[i]}"/></radialGradient>`).join('')}</svg>`);
const FUR=(()=>{const d=Math.PI/11,P=(a,k)=>(30+23*k*Math.cos(a)).toFixed(1)+' '+(43+21*k*Math.sin(a)).toFixed(1);let s='M'+P(0,1);
  for(let i=0;i<22;i++){const a=i*d;s+=`Q${P(a+d*.2,1.15)} ${P(a+d*.85,1.23)}Q${P(a+d*.75,1.06)} ${P(a+d,1)}`}return s+'Z'})();
function mon([c,e,y,f]){
  const k=`fill="url(#fur${c})" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"`,pink='fill="#ff9ec4"';
  const ears=[`<circle cx="11" cy="22" r="11" ${k}/><circle cx="49" cy="22" r="11" ${k}/><circle cx="11" cy="21" r="5.5" ${pink}/><circle cx="49" cy="21" r="5.5" ${pink}/>`,
    `<path d="M7 36L5 2L12 9L15 7L29 22ZM53 36L55 2L48 9L45 7L31 22Z" ${k}/><path d="M11 27L9 10L22 22ZM49 27L51 10L38 22Z" ${pink}/>`,
    [[18,-16],[42,16]].map(([x,r])=>`<g transform="rotate(${r} ${x} 26)"><ellipse cx="${x}" cy="9" rx="7" ry="19" ${k}/><ellipse cx="${x}" cy="8" rx="3" ry="13" ${pink}/></g>`).join('')][e];
  const R=[12,8.5,6.3][y];
  const eyes=[[30],[21,39],[16.5,30,43.5]][y].map((x,i)=>{const cy=y==2&&i==1?33:37;return `<circle cx="${x}" cy="${cy}" r="${R}" fill="#fff" stroke="${LINE}" stroke-width="1.5"/><circle cx="${x+(i?-1:1)}" cy="${cy+1}" r="${R*.58}" fill="#24102e"/><circle cx="${x+(i?-1:1)-R*.2}" cy="${cy-R*.18}" r="${R*.22}" fill="#fff"/><circle cx="${x+(i?-1:1)+R*.24}" cy="${cy+R*.3}" r="${R*.1}" fill="#fff"/>`}).join('');
  const feet=[18,42].map(x=>[`<ellipse cx="${x}" cy="67" rx="10" ry="6" ${k}/><path d="M${x-4} 72v-4M${x+1} 73v-5M${x+6} 71v-3" stroke="${LINE}" stroke-width="1.4"/>`,
    `<path d="M${x-7} 60h13v7q9 0 8 8h-21z" fill="#8b3f1f" stroke="${LINE}" stroke-width="1.6"/><path d="M${x-7} 63h13" stroke="#ffd93b" stroke-width="3"/>`,
    `<path d="M${x-9} 63h18" stroke="${LINE}" stroke-width="4"/><circle cx="${x}" cy="70" r="7.5" fill="#2b2233"/><circle cx="${x}" cy="70" r="3.5" fill="#7dffcf"/>`][f]).join('');
  const label=World.TRAITS.map((t,i)=>t[0]+': '+t[1][[c,e,y,f][i]]).join(', ');
  return `<svg class="m" viewBox="0 0 60 76" role="img" aria-label="${label}"><title>${label}</title><ellipse cx="30" cy="74" rx="24" ry="3" fill="#0003"/>${ears}
  <path d="M9 45Q-6 42 0 56L3 53L5 58L12 52ZM51 45Q66 30 60 27L58 32L54 28Q55 40 47 42Z" ${k}/><path d="${FUR}" ${k}/>
  <path d="M28 23Q22 12 17 14Q26 15 27 23M30 22Q30 8 39 7Q33 13 34 22" ${k}/>
  <ellipse cx="30" cy="56" rx="14" ry="9" fill="${LIGHT[c]}" opacity=".55"/><path d="M11 36l3 4M49 36l-3 4M14 59l4-2M46 59l-4-2" stroke="${DARK[c]}" stroke-width="1.3" fill="none"/>
  <g class="eyes">${eyes}</g><ellipse cx="11" cy="49" rx="4" ry="2.5" fill="#ff3d7f" opacity=".6"/><ellipse cx="49" cy="49" rx="4" ry="2.5" fill="#ff3d7f" opacity=".6"/>
  <path d="M19 49Q30 53 41 49Q39 62 30 62Q21 62 19 49Z" fill="#5b1233" stroke="${LINE}" stroke-width="1.5"/><ellipse cx="33" cy="58.5" rx="5.5" ry="3" fill="#ff6f91"/><path d="M24 50.3h5v5h-5zM30 51h4v3.5h-4z" fill="#fff"/>${feet}</svg>`;
}
function land(n,houses=0,mill=false){
  const night=n==2,[s1,s2]=night?['#141b45','#46508f']:n==4?['#ff9e7a','#ffe3a1']:['#67c7f2','#d8f4ff'];
  const tree=(x,y)=>`<path d="M${x} ${y-90}l30 55h-14l24 40h-80l24-40h-14z" fill="${night?'#173f3a':'#2f8a4e'}"/>`;
  const house=(x,c)=>`<path d="M${x} 150h50v45h-50z" fill="#fff1d6"/><path d="M${x-8} 152l33-32 33 32z" fill="${c}"/><path d="M${x+18} 172h15v23h-15z" fill="#7a4a2b"/>`;
  return `<svg class="land" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="400" height="240" fill="${s1}"/><rect y="80" width="400" height="160" fill="${s2}"/>
  <circle cx="340" cy="45" r="24" fill="${night?'#fdf6c9':'#ffd93b'}"/>`
  +(night?[20,80,150,230,290].map((x,i)=>`<circle cx="${x}" cy="${20+i*37%50}" r="2" fill="#fff"/>`).join(''):'<path d="M30 50q10-22 32-10q22-14 32 8q20 4 8 16H32q-18-4-2-14zM190 34q8-18 26-8q20-8 24 12h-52z" fill="#fff"/>')
  +(n==1?'<path d="M20 190L130 50l70 90 60-70 130 130z" fill="#8d86b5"/><path d="M130 50l-26 33 18-6 12 12 18-8z" fill="#fff"/>':'')
  +`<path d="M0 160q90-60 200-10t200-20v110H0z" fill="${night?'#245246':'#7ccf5b'}"/>`
  +tree(30,190)+tree(375,180)
  +`<path d="M0 195q120-30 240 0t160-5v50H0z" fill="${night?'#1b3d36':'#58b146'}"/>`
  +(n==3?'<path d="M0 165q100-20 200 0t200 0v75H0z" fill="#3fa9d6"/><path d="M40 190q15-8 30 0t30 0M250 220q15-8 30 0t30 0" fill="none" stroke="#fff" stroke-width="3"/>':'')
  +(n==4?[[80,'#e5604d',0],[180,'#8a5bd1',0],[275,'#1f9e89',0],[130,'#e8a32e',-30],[230,'#4a8fe0',-30],[35,'#d9548a',-30],[318,'#58a146',-30],[2,'#c4553a',0]].slice(0,houses).sort((a,b)=>a[2]-b[2]).map(([x,c,y])=>`<g transform="translate(0 ${y})">${house(x,c)}</g>`).join(''):'')
  +(n==4&&mill?'<path d="M352 160l8-80h16l8 80z" fill="#d9c3a0"/><path d="M340 52l56 56M396 52l-56 56" stroke="#6b4328" stroke-width="7"/>':'')
  +'</svg>';
}
const hole=()=>`<svg class="art" style="width:76px;height:64px" viewBox="0 0 80 66" aria-hidden="true"><path d="M2 64Q4 6 40 6t38 58z" fill="#a9714b"/><path d="M18 64V42a22 22 0 0 1 44 0v22z" fill="#2b1a14" stroke="#e0b27a" stroke-width="5"/><path d="M20 14q8-12 18-6 12-10 22 8" fill="#58b146"/></svg>`;
const owl=up=>`<svg class="art" viewBox="0 0 130 110" role="img" aria-label="Сова"><path d="M5 96q60-10 120 0" stroke="#6b4328" stroke-width="10" fill="none"/><path d="M35 35L32 8l22 14h22L98 8l-3 27q14 55-30 60-44-5-30-60z" fill="#9a6a45"/><ellipse cx="65" cy="72" rx="22" ry="20" fill="#e8cfa6"/>`
  +[50,80].map(x=>`<circle cx="${x}" cy="42" r="15" fill="#fff"/>`+(up?`<circle cx="${x}" cy="42" r="7" fill="#222"/>`:`<path d="M${x-9} 42q9 9 18 0" stroke="#222" stroke-width="3" fill="none"/>`)).join('')
  +`<path d="M59 52h12l-6 12z" fill="#f4a12c"/>${up?'':'<text x="100" y="30" font-size="20" fill="#fff">Z z</text>'}</svg>`;
const boat=`<svg class="art boat" viewBox="0 0 130 110" aria-hidden="true"><path d="M64 8v72" stroke="#6b4328" stroke-width="5"/><path d="M68 12q45 25 40 55H68z" fill="#fff"/><path d="M68 16l26 10-26 10z" fill="#e5604d"/><path d="M8 74h114q-14 32-40 32H45Q20 100 8 74z" fill="#b9743f" stroke="#6b4328" stroke-width="4"/></svg>`;
const rainbow=t=>{let n=0;return t.split(' ').map(w=>'<span class="w">'+[...w].map(ch=>`<b style="color:${['#ff5a5f','#ff9f1c','#ffd23f','#5cc85a','#27b8d6','#3d7be0','#ff6fa8'][n++%7]}">${ch}</b>`).join('')+'</span>').join(' ')};
