// Shared tools: waits, cards, faces, sounds and the saved profile
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const still=FX.still;
const NF=new Intl.NumberFormat('en-IN'),fmt=n=>n>=1e7?+(n/1e7).toFixed(2)+' Cr':n>=1e6?+(n/1e5).toFixed(2)+' L':NF.format(n);
const naps=new Set(),sleep=ms=>new Promise(r=>{const f=()=>{clearTimeout(t);naps.delete(f);r()},t=setTimeout(f,ms);naps.add(f)}); // naps: waits that a tap on the table may cut short, see simple.js
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);

/* drawing */
const SUIT=['<path d="M10 1C7 6 1 8 1 13a4.300 4.300 0 0 0 7.600 2.600L7 19h6l-1.600-3.400A4.300 4.300 0 0 0 19 13c0-5-6-7-9-12z"/>','<path d="M10 19C4 13.500 1 10.500 1 6.500A4.600 4.600 0 0 1 10 4.700a4.600 4.600 0 0 1 9 1.800c0 4-3 7-9 12.500z"/>','<path d="M10 1a4.300 4.300 0 0 1 3.600 6.700A4.400 4.400 0 1 1 11.600 14L13 19H7l1.400-5A4.400 4.400 0 1 1 6.400 7.700 4.300 4.300 0 0 1 10 1z"/>','<path d="M10 .5 17.500 10 10 19.500 2.500 10z"/>'];
const SN=['spades','hearts','clubs','diamonds'];
const suit=(s,c='')=>`<svg class="${c}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">${SUIT[s]}</svg>`;
function face(o,c=''){
  const{bg,skin,shade,hair,top,trim,h,mo,gl,bi,ear,be}=o,f=[];
  f.push(`<rect width="100" height="100" fill="${bg}"/>`);
  if(h==='long')f.push(`<path d="M24 46C22 16 78 16 76 46l5 42H19z" fill="${hair}"/>`);
  if(h==='bun')f.push(`<circle cx="50" cy="15" r="11" fill="${hair}"/>`);
  f.push(`<path d="M8 104C9 80 26 74 50 74s41 6 42 30z" fill="${top}"/><path d="M62 75c18 3 29 9 30 29H70z" fill="#000" opacity=".16"/>`);
  f.push(`<path d="M34 75l16 18 16-18" fill="none" stroke="${trim}" stroke-width="5"/><path d="M41 60h18v15l-9 10-9-10z" fill="${shade}"/>`);
  if(ear)f.push(`<circle cx="27" cy="58" r="3.500" fill="${ear}"/><circle cx="73" cy="58" r="3.500" fill="${ear}"/>`);
  f.push(`<ellipse cx="50" cy="47" rx="22" ry="25" fill="${skin}"/><path d="M60 25c16 12 14 40-8 47 24-1 27-39 8-47z" fill="${shade}"/>`);
  if(be)f.push(`<path d="M28 48c0 34 44 34 44 0-3 9-10 10-22 10S31 57 28 48z" fill="${hair}"/>`);
  if(h==='short')f.push(`<path d="M27 46C23 18 42 15 54 17c18 1 22 15 19 29-3-9-8-13-14-14-12 2-24 1-27 4-3 2-4 6-5 10z" fill="${hair}"/>`);
  if(h==='spike')f.push(`<path d="M27 44C22 30 27 26 25 18l10 4 4-10 9 8 9-9 4 10 12-3-2 11c4 6 3 10 2 15-3-9-9-11-23-11S31 35 27 44z" fill="${hair}"/>`);
  if(h==='long'||h==='bun')f.push(`<path d="M27 46C25 22 40 20 50 20s25 2 23 26c-3-11-12-16-23-18-11 2-20 7-23 18z" fill="${hair}"/>`);
  if(h==='turban')f.push(`<path d="M24 37C22 12 40 7 52 7s28 6 24 30c-8-7-17-10-26-10s-18 3-26 10z" fill="${trim}"/><path d="M27 30C38 19 56 13 73 22M30 20c11-7 24-9 38-6M50 27l-4-9" fill="none" stroke="#0003" stroke-width="3"/>`);
  if(h==='crown')f.push(`<path d="M27 45c-3-18 8-21 23-21s26 3 23 21c-4-9-10-11-23-11S31 36 27 45z" fill="${hair}"/><path d="M27 28 24 8l13 9L50 4l13 13 13-9-3 20z" fill="${trim}"/><circle cx="50" cy="20" r="3.500" fill="${bg}"/>`);
  f.push(`<path d="M35 42q5-4 10-1M55 41q5-3 10 1" stroke="${hair}" stroke-width="2.400" fill="none" stroke-linecap="round"/><circle class="eye" cx="41" cy="48" r="2.700" fill="#25110d"/><circle class="eye" cx="59" cy="48" r="2.700" fill="#25110d"/><path d="M50 49l-2 7h4" fill="none" stroke="#0004" stroke-width="1.800"/>`);
  f.push(`<path d="M42 63q8 6 16 0" fill="none" stroke="#7a1f22" stroke-width="2.600" stroke-linecap="round"/>`);
  if(mo)f.push(`<path d="M50 59c-5-3-10 0-15 1 5 4 11 4 15 1 4 3 10 3 15-1-5-1-10-4-15-1z" fill="${hair}"/>`);
  if(gl)f.push(`<g fill="#fff3" stroke="#42202b" stroke-width="2"><circle cx="41" cy="48" r="7.500"/><circle cx="59" cy="48" r="7.500"/></g>`);
  if(bi)f.push(`<circle cx="50" cy="37" r="2.300" fill="${bi}"/>`);
  return`<svg class="${c}" viewBox="0 0 100 100" aria-hidden="true">${f.join('')}</svg>`;
}
const CAST=[
 {name:'Nani',note:'loves to stay blind',ai:{look:.05,stay:.14,agg:.26,bluff:.08,tight:.85,vpip:.48,pfr:.1,call:.76},f:{bg:'#ffd166',skin:'#d99a6c',shade:'#c08052',hair:'#d9d6d3',top:'#7a2e8e',trim:'#ffd166',h:'bun',gl:1,bi:'#c4122f',ear:'#ffb52e'}},
 {name:'Bunty',note:'raises a lot',ai:{look:.1,stay:.09,agg:.72,bluff:.26,tight:.8,vpip:.45,pfr:.28,call:.86},f:{bg:'#7fd6cf',skin:'#c98a5c',shade:'#ad6f43',hair:'#1f1512',top:'#ff7a2f',trim:'#fff',h:'spike'}},
 {name:'Meera',note:'careful',ai:{look:.24,stay:.28,agg:.42,bluff:.07,tight:1.15,vpip:.27,pfr:.18,call:1.04},f:{bg:'#ffb3cb',skin:'#e0a577',shade:'#c98a5d',hair:'#2b1512',top:'#0a7d6c',trim:'#ffb52e',h:'long',bi:'#b8155a',ear:'#ffb52e'}},
 {name:'Jassi',note:'steady',ai:{look:.15,stay:.2,agg:.52,bluff:.15,tight:1,vpip:.34,pfr:.22,call:.95},f:{bg:'#bfe0ff',skin:'#cf9364',shade:'#b4774a',hair:'#2a1a14',top:'#f4efe6',trim:'#2463c9',h:'turban',be:1,mo:1}}];
const COURT={11:{h:'turban',mo:1},12:{h:'crown',ear:'#ffb52e',bi:'#c4122f'},13:{h:'crown',mo:1,be:1}};
const BACK=`<svg viewBox="0 0 50 72" preserveAspectRatio="none"><rect width="50" height="72" fill="#c9331c"/>${Array.from({length:20},(_,i)=>`<path d="M25 36L${(25+Math.cos(i*.31416)*60).toFixed(1)} ${(36+Math.sin(i*.31416)*60).toFixed(1)} ${(25+Math.cos(i*.31416+.157)*60).toFixed(1)} ${(36+Math.sin(i*.31416+.157)*60).toFixed(1)}z" fill="#a82413"/>`).join('')}<rect x="2.500" y="2.500" width="45" height="67" rx="2" fill="none" stroke="#fcc33a" stroke-width="1.600"/><g transform="translate(25 36)"><circle r="14" fill="#fff4de"/>${Array.from({length:12},(_,i)=>`<circle cy="-13.500" r="3" fill="#fcc33a" transform="rotate(${i*30})"/>`).join('')}<circle r="11" fill="#1d2150"/><path d="M0-9C4.500-4 4-1 0 1.500-4-1-4.500-4 0-9z" fill="#fcc33a"/><path d="M-8 2.500H8Q6 8 0 8T-8 2.500z" fill="#f58a1f"/></g></svg>`;
function faceHTML(c,jk){
  const red=c.s%2,ct=COURT[c.r];
  return`<div class="fc ${red?'r':''}"><b>${R(c.r)}</b>${suit(c.s)}${ct?face({bg:red?'#ffd9d2':'#cfe9ea',skin:'#dda074',shade:'#c48558',hair:'#2a1712',top:red?'#c4122f':'#0b5560',trim:'#ffb52e',...ct},'court'):suit(c.s,'big')}${jk?'<i class="jk" title="Joker"></i>':''}</div>`;
}
const cardHTML=(c,jk)=>`<div class="card ${c?'up flat':''}"><div><div class="bk">${BACK}</div>${c?faceHTML(c,jk):''}</div></div>`;
function setCards(box,cards,up,v){
  const key=cards&&up?cards.map(c=>c.r+'-'+c.s).join():cards?'down':'none';if(box.dataset.k===key)return;box.dataset.k=key;
  if(!cards){box.innerHTML='';return}
  box.dataset.n=cards.length;const w=v?wilds(cards,v):null;box.innerHTML=cards.map(()=>cardHTML()).join('');if(!up)[...box.children].forEach(e=>e.classList.add('flat'));
  if(!still&&!up)[...box.children].forEach((el,k)=>el.animate([{transform:'translateY(-40px) scale(.3) rotate(-30deg)',opacity:0},{opacity:1}],{duration:460,delay:k*90,easing:'cubic-bezier(.2,1.4,.4,1)',fill:'backwards'}));
  if(up)[...box.children].forEach((el,k)=>{el.firstChild.insertAdjacentHTML('beforeend',faceHTML(cards[k],w&&w(cards[k])));el.offsetWidth;el.firstChild.style.transitionDelay=k*110+'ms';el.classList.add('up');if(!still)el.animate([{scale:1},{scale:1.14,offset:.4},{scale:1}],{duration:520,delay:k*110,easing:'ease-in-out'})});
}
for(const t of['transitionend','transitioncancel'])document.addEventListener(t,e=>{const d=e.target,c=d.parentNode;if(e.propertyName==='transform'&&c?.classList?.contains('card')&&!d.getAnimations().some(a=>a.transitionProperty==='transform'))c.classList.add('flat')});
{ // room: rooftops on the moonless Diwali night, rows of small lamps along every parapet, a toran across the top. Whatever moves is its own element
  const s=[],o=[],W=1200,dot=(x,y,r=2.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd27a"/>`,lamp=(x,y,d)=>still?s.push(dot(x,y)):FX.lamps.push([x,y,d%2.2]);
  const house=(x,y,w,v,dome)=>{const p=[`M${x} 800V${y}h${w}V800z`];if(dome){const c=x+w/2,r=Math.min(w*.3,46);p.push(`M${c-r} ${y}v-${r*.5}q-${r*.35}-${r}  ${r}-${r*1.9} ${r*1.35} ${r*.9} ${r} ${r*1.9}v${r*.5}z`,`M${c-2} ${y-r*2.3}h4v${r*.8}h-4z`)}s.push(`<path d="${p.join('')}" style="fill:var(--${v})"/>`);
    for(let k=8;k<w-4;k+=w>130?26:22)lamp(x+k,y-3,k*.07+x*.013);
    for(let j=0,wy=y+34;wy<770;wy+=62,j++)for(let k=0,n=Math.max(1,w/52|0);k<n;k++)if((j*5+k*3+x)%4)s.push(`<path d="M${x+(k+.5)*w/n-9} ${wy+26}v-16q9-14 18 0v16z" fill="${(j+k+x)%3?'#f3a83a':'#ffd27a'}" opacity="${v==='r1'?.5:.8}"/>`)};
  s.push('<path d="M0 0h1200v800H0z" style="fill:var(--r1)"/><path d="M0 330Q600 250 1200 330V800H0z" style="fill:var(--wall)"/><path d="M0 470Q600 410 1200 470V800H0z" style="fill:var(--r2)"/>');
  for(let i=0;i<46;i++)s.push(`<circle cx="${(i*263+40)%1200}" cy="${(i*97+110)%330}" r="${i%7?1.3:2.2}" fill="#fff4de" opacity="${i%3?.5:.85}"/>`);
  [[-20,560,150],[126,500,120,1],[250,590,170],[424,530,110],[540,480,150,1],[694,575,130],[828,515,140],[972,600,110],[1084,505,140,1]].forEach(([x,y,w,d])=>house(x,y,w,'wall2',d));
  [[-30,690,210],[176,640,150,1],[330,705,230],[566,660,170],[740,715,200],[944,650,140,1],[1090,700,150]].forEach(([x,y,w,d])=>house(x,y,w,'r1',d));
  for(let k=0;k<8;k++){const n=9;o.push(`<svg class="gar" viewBox="-14 -4 178 74" style="left:${(k*150-14)/12}%;animation-delay:-${k*.7}s">`);
    const pt=j=>[j/n*150,6+Math.sin(j/n*Math.PI)*17];
    for(let j=0;j<=n;j++){const[x,y]=pt(j);o.push(`<path d="M${x} ${y}c-9 12-8 27 0 ${j%2?44:36} 8-${j%2?17:9} 9-32 0-${j%2?44:36}z" fill="${j%2?'#2f8a4a':'#236b3a'}"/><path d="M${x} ${y+6}v${j%2?30:22}" stroke="#7cc07a" stroke-width="1.200"/>`)}
    for(let j=0;j<=n;j++){const[x,y]=pt(j);o.push(`<g transform="translate(${x} ${y})"><circle r="8.500" style="fill:var(${j%2?'--g1':'--g2'})"/>${Array.from({length:8},(_,i)=>`<circle cx="${(Math.cos(i*.785)*7).toFixed(1)}" cy="${(Math.sin(i*.785)*7).toFixed(1)}" r="3" style="fill:var(${j%2?'--g1':'--g2'})"/>`).join('')}<circle r="4" style="fill:var(--g3)" opacity=".55"/></g>`)}
    o.push('</svg>')}
  window.SKYLINE=s.join('');
  $('#room').innerHTML=`<svg class="bg" viewBox="0 0 ${W} 800">${s.join('')}</svg>`+o.join('');
  const ring=(n,r,f)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${360/n*i})">${f(r)}</g>`).join('');
  $('#rangoli').innerHTML=`<g fill="none" stroke="#ff9fc1" stroke-width="1.300">${ring(16,0,()=>'<path d="M0-58C13-74 9-88 0-97-9-88-13-74 0-58z"/><circle cy="-80" r="3"/>')}${ring(8,0,()=>'<path d="M0-22C20-36 14-52 0-60-14-52-20-36 0-22z"/>')}<circle r="57"/><circle r="20"/></g><g fill="#ffb52e">${ring(16,0,()=>'<circle cy="-57" r="2"/>')}</g>`;
}

/* sound */
let ac=null;
function tone(f,d,t=0,type='triangle',v=.12){if(!S.sound||!ac||document.hidden)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,n);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)}
function swish(){if(!S.sound||!ac)return;const n=ac.sampleRate*.07|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.frequency.value=2600;g.gain.value=.16;s.buffer=b;s.connect(f).connect(g).connect(ac.destination);s.start()}
const snd={chip(){tone(1900,.06);tone(2500,.08,.05)},card:swish,turn(){tone(660,.12,0,'sine',.08)},pack(){tone(220,.15,0,'sine',.12)},win(){[523,659,784,1047].forEach((f,i)=>tone(f,.28,i*.1))},lose(){tone(330,.2,0,'sine');tone(247,.35,.16,'sine')}};
addEventListener('pointerdown',()=>{try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}});
document.addEventListener('visibilitychange',()=>{if(ac)(document.hidden?ac.suspend():ac.resume()).catch(()=>{})});

/* saved profile */
const KEY='teenpatti-v1',FRESH=()=>({chips:20000,bought:20000,pk:{},bj:{},so:{},hg:{},rm:{},cb:{},ar:{},day:{},rd:{},hands:0,won:0,big:0,best:null,bestP:0,sound:true,hint:true,variant:'classic',boot:100,opp:4,speed:'normal',play:0});
let tabOwner
function displaced(){
  if(moved)return true
  if(!tabOwner)return false
  try{const owner=localStorage.getItem(KEY+'-tab');return !!owner&&owner!==tabOwner}catch{return false}
}
let S=FRESH(),moved=false; // moved: the game was opened in a newer tab, which now owns the saved profile
const stakes=[],stamp=()=>S.play=stakes.reduce((a,f)=>a+(f()||0),0); // S.play: chips lying in a solo round right now. start() gives them back if the page closed mid round
const save=()=>{if(displaced())return;stamp();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const own=(o,k)=>Object.hasOwn(o,k),num=(v,d,lo=0,hi=1e15)=>typeof v==='number'&&Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):d;
function mend(o){ // an old, odd or damaged save: keep every part that makes sense, replace only what doesn't
  const f=FRESH();if(!o||typeof o!=='object'||Array.isArray(o))return f;const s={...f,...o};
  for(const k of['pk','bj','so','hg','rm','cb','ar','day','rd'])if(!s[k]||typeof s[k]!=='object'||Array.isArray(s[k]))s[k]={};
  for(const k of['pk','bj','rm','cb','rd'])for(const q in s[k]){
    const v=s[k][q]
    if(q==='level'&&['pk','rm','cb'].includes(k)&&['easy','normal','hard'].includes(v))continue
    if(q==='style'&&k==='pk'&&['classic','social','sticky'].includes(v))continue
    if(typeof v==='string'||v===null)delete s[k][q]
  }
  for(const k of['so','hg','ar'])for(const q in s[k]){const v=s[k][q];if(!v||typeof v!=='object'||Array.isArray(v)){if(typeof v!=='number')delete s[k][q];continue}for(const z in v)if(z!=='lv'&&z!=='now'&&(typeof v[z]==='string'||v[z]===null))delete v[z]}
  s.chips=Math.floor(num(o.chips,f.chips));s.bought=num(o.bought,s.chips);for(const k of['hands','won','big','bestP','play'])s[k]=num(o[k],0);
  s.opp=[2,3,4].includes(o.opp)?o.opp:4;s.boot=[10,100,1000].includes(o.boot)?o.boot:100;if(!own(SP,s.speed))s.speed='normal';if(!own(VAR,s.variant)&&s.variant!=='mix')s.variant='classic';
  for(const k of['sound','hint'])if(typeof s[k]!=='boolean')s[k]=true;
  if(!Array.isArray(s.best)||s.best.length!==3||!s.best.every(c=>c&&c.r>1&&c.r<15&&c.s>=0&&c.s<4)){s.best=null;s.bestP=0}
  if(![0,1,2].includes(s.pk.stake))delete s.pk.stake;s.pk.stack=num(s.pk.stack,0);return s;
}
