{
/*ENGINE*/
const beats=(a,b,lead)=>a.s===b.s?a.r>b.r:a.s===0?true:b.s===0?false:a.s===lead; // spades are trumps
function top(T){let b=T[0];for(const t of T)if(t!==b&&beats(t.c,b.c,T[0].c.s))b=t;return b}
function legal(h,T){if(!T.length)return h;const L=T[0].c.s,b=top(T).c,f=h.filter(c=>c.s===L);
  if(f.length){if(b.s===L){const u=f.filter(c=>c.r>b.r);return u.length?u:f}return f}
  const u=h.filter(c=>c.s===0&&beats(c,b,L));return u.length?u:h}
function bid(h){let x=0;const by=[0,1,2,3].map(s=>h.filter(c=>c.s===s).map(c=>c.r).sort((a,b)=>b-a)),sp=by[0];
  sp.forEach((r,i)=>{x+=r===14?1:r===13?.95:r===12?(sp.length>2?.8:.5):r===11?(sp.length>3?.6:.3):0});const low=sp.filter(r=>r<11).length;x+=Math.max(0,sp.length-4)*.75;
  for(let s=1;s<4;s++){const a=by[s],n=a.length;if(a.includes(14))x+=n>6?.6:.92;if(a.includes(13))x+=n===1?.25:n>5?.4:.68;if(a.includes(12)&&n>2&&n<5)x+=.22;if(n===0)x+=Math.min(2,low)*.7;else if(n===1)x+=Math.min(1.500,low)*.45;else if(n===2&&low)x+=.15}
  return Math.max(1,Math.min(8,Math.round(x+.12)))}
function choose(h,T,gone,need,level='normal'){ // gone: every card already played, need: tricks still wanted
  const o=legal(h,T);if(o.length===1)return o[0];
  if(level==='easy'&&Math.random()<.5)return o[Math.floor(Math.random()*o.length)]
  const asc=a=>a.slice().sort((x,y)=>(x.s===0)-(y.s===0)||x.r-y.r),out=new Set([...gone,...T.map(t=>t.c),...h].map(c=>c.r*4+c.s));
  const boss=c=>{for(let r=c.r+1;r<15;r++)if(!out.has(r*4+c.s))return false;return true};
  if(!T.length){
    if(level==='hard'&&need>0){
      const trumps=o.filter(c=>c.s===0).sort((a,b)=>b.r-a.r)
      if(trumps.length>=3&&boss(trumps[0])&&gone.filter(c=>!c.s).length+trumps.length<13)return trumps[0]
    }
    const side=o.filter(c=>c.s);const b=side.filter(boss).sort((x,y)=>h.filter(c=>c.s===x.s).length-h.filter(c=>c.s===y.s).length);if(need>0&&b.length)return b[0];
    const sp=o.filter(c=>c.s===0);if(need>0&&sp.length>3&&boss(sp.sort((x,y)=>y.r-x.r)[0]))return sp[0];
    const len=s=>h.filter(c=>c.s===s).length;return(side.length?side:o).slice().sort((x,y)=>(boss(x)?20:0)-(boss(y)?20:0)||(x.r>11?6:0)-(y.r>11?6:0)||len(x.s)-len(y.s)||x.r-y.r)[0]}
  const b=top(T).c,L=T[0].c.s,win=asc(o.filter(c=>beats(c,b,L)));
  if(win.length){if(T.length===3)return win[0];const sure=win.filter(boss);if(sure.length&&need>0)return sure[sure.length-1].s===0&&L?win[0]:sure[sure.length-1];return win[0]}
  return asc(o)[0]}
const pts=(b,w)=>w>=b?b*10+(w-b):-b*10; // tenths of a point
/*END*/
const{$,fmt,sleep,snd,rnd}=K,N='callbreak',FEE=[100,500,2000],SEAT=[[50,83],[14,48],[50,13],[86,48]];
const V=K.mount(N,`<main class="stage" id="c-stage"><div class="tbl"><div class="cloth">${K.rgl()}</div></div><div id="c-seats"></div><div id="c-trick"></div><div id="c-msg" role="status" aria-live="polite"></div>
<div id="c-me"><div class="plate"><span>You</span><b></b></div></div><div id="c-hand"></div></main>
<footer><p class="status" id="c-status"></p><div id="c-bids"></div><div class="acts"><button id="c-score">Score sheet</button><button id="c-stop" hidden>Finish the game</button><button id="c-next" class="gold">Choose a table</button></div></footer>`,`
#v-callbreak .cloth{background:radial-gradient(ellipse at 50% 35%,#1b82b8,#0b5f8a 55%,#063b58)}#v-callbreak .cloth::after{border-color:#8fd4f5}#v-callbreak .rgl{opacity:.25}#v-callbreak .tbl{inset:10% 5% 17%}
#v-callbreak .s1{left:13%;top:45%}#v-callbreak .s2{left:50%;top:14%}#v-callbreak .s3{left:87%;top:45%}#v-callbreak .minis{display:none}
#c-trick{position:absolute;left:50%;top:46%;width:0;height:0;--w:clamp(48px,11cqmin,82px);z-index:4}#c-trick .card{position:absolute;margin:calc(var(--w)*-.7) calc(var(--w)*-.5)}#c-trick .best .fc{outline:4px solid var(--gold)}
#c-msg{position:absolute;left:50%;top:68%;transform:translate(-50%,-50%);width:80%;text-align:center;font-weight:600;z-index:3}
#c-me{position:absolute;left:50%;bottom:calc(var(--h) + 8px);transform:translateX(-50%);z-index:4}#c-me .plate{display:flex;gap:10px;margin:0;padding:3px 14px;border:3px solid transparent;white-space:nowrap}#c-me.turn .plate{border-color:var(--gold)}#v-callbreak .seat.off .av{filter:grayscale(1);opacity:.6}
#c-stage{--h:calc(clamp(56px,13cqmin,96px)*1.4)}
#c-hand{position:absolute;left:50%;bottom:2px;transform:translateX(-50%);display:flex;--w:clamp(56px,13cqmin,96px);z-index:5}
#c-hand .card+.card{margin-left:calc(var(--w)*-.48)}#c-hand .card{transition:translate .2s cubic-bezier(.2,1.7,.4,1),opacity .3s;cursor:pointer}#c-hand .card.no{filter:brightness(.62);cursor:default}#c-hand .card.ok{translate:0 -9px}#c-hand .card.ok:hover{translate:0 -24px}
#c-bids{display:flex;gap:6px;justify-content:center;margin-bottom:9px}#c-bids button{width:46px;height:46px;border-radius:12px;background:#0f6b75;font-size:19px;padding:0;transition:transform .15s}#c-bids button:hover{transform:translateY(-4px)}#c-bids .tip{background:var(--gold);color:var(--ink)}
.sheet{width:100%;border-collapse:collapse}.sheet td,.sheet th{padding:7px 4px;text-align:center;border-bottom:1px solid #f0bccf}.sheet tr:last-child{font-weight:800;font-size:18px}
@media(max-width:620px){#c-hand{--w:min(15cqw,62px)}#c-stage{--h:calc(min(15cqw,62px)*1.4)}#c-hand .card+.card{margin-left:calc(var(--w)*-.56)}#c-bids{gap:4px}#c-bids button{width:40px}#v-callbreak .acts{min-height:0}#v-callbreak .acts button{flex-basis:0}#v-callbreak .s1{left:13.500%}#v-callbreak .s3{left:86.500%}}`);
const table=K.hold();let mt=null,old=null,uid=0; // the shared table, if one is on, and the single player game behind it
let B=[],M=null,phase='idle',run=0,give=null;
const name=i=>i?B[i-1].name:'You',seat=i=>i?$(`#c-seats .s${i}`):$('#c-me'),one=x=>(x/10).toFixed(1),note=t=>$('#c-msg').textContent=t,pause=async ms=>{if(mt)return mt.pace(ms);await sleep(ms*K.SP[K.S.speed]);await table.wait(()=>mt,N)};
function hand(){const box=$('#c-hand'),h=M?M.h[0]:[],ok=phase==='play'?new Set(legal(h,M.T)):null,key=h.map(c=>c.r*4+c.s).join();
  if(box.dataset.k!==key){box.dataset.k=key;box.innerHTML=h.map(c=>K.cardHTML(c)).join('');[...box.children].forEach((e,i)=>{e.dataset.i=i;e.setAttribute('role','button');e.setAttribute('aria-label',K.R(h[i].r)+' of '+K.SN[h[i].s])})}
  [...box.children].forEach((e,i)=>{const g=ok?.has(h[i]);e.classList.toggle('ok',!!g);e.classList.toggle('no',!!ok&&!g);g?e.tabIndex=0:e.removeAttribute('tabindex')})}
const ended=()=>phase==='end'?'The game is over.':phase==='round'&&mt.next?`Next round in ${mt.secs()}.`:'';
function render(){
  if(K.view===N)K.info(M?`Round ${M.round} of 5${mt?'':`, entry ${fmt(M.fee)}`}`:'Five rounds');
  for(let i=0;i<4&&M;i++){const e=seat(i),t=M.bids[i]?`${M.won[i]} of ${M.bids[i]}`:'bidding';e.querySelector('.plate b').textContent=`${t} | ${one(M.tot[i])}`;e.classList.toggle('turn',M.turn===i&&phase!=='end');if(i){const off=!!(mt&&B[i-1].off),g=e.querySelector('.tag');g.hidden=!off;if(off){g.textContent='Away';g.className='tag out'}e.classList.toggle('off',off);e.querySelector('.dl').hidden=M.dealer!==i}}
  $('#c-me').style.visibility=M?'':'hidden';hand();
  $('#c-bids').hidden=phase!=='bid';if(phase==='bid'&&!$('#c-bids').children.length){const r=bid(M.h[0]);$('#c-bids').innerHTML=Array.from({length:8},(_,i)=>`<button class="${i+1===r?'tip':''}" aria-label="Bid ${i+1}">${i+1}</button>`).join('');[...$('#c-bids').children].forEach((b,i)=>b.onclick=()=>give?.(i+1))}else if(phase!=='bid')$('#c-bids').innerHTML='';
  const n=$('#c-next');n.hidden=!(phase==='idle'||phase==='round'||phase==='end');n.textContent=phase==='round'?'Next round':phase==='end'?'Play again':'Choose a table';$('#c-score').disabled=!M;if(mt){n.hidden=!(mt.host&&phase==='round'&&mt.next);$('#c-stop').hidden=n.hidden;if(mt.host&&M?.over){n.hidden=false;n.textContent='What next?'}}else $('#c-stop').hidden=true;
  $('#c-status').textContent=phase==='bid'?`How many tricks will you win? ${bid(M.h[0])} looks about right.`:phase==='play'?M.T.length?'Your turn. The raised cards are allowed.':'You lead. Play any card.':phase==='busy'&&M?M.turn>0?`Waiting for ${name(M.turn)}.`:'':mt?ended():`${fmt(K.S.chips)} chips.`;
}
const ask=p=>mt?want(0,p):new Promise(r=>{phase=p;give=v=>{give=null;phase='busy';r(v)};snd.turn();render()});
const play=e=>{const el=e.target.closest('.card');if(!el||phase!=='play')return;const c=M.h[0][+el.dataset.i];if(legal(M.h[0],M.T).includes(c))give(c);else{FX.shake(el,5);$('#c-status').textContent=M.T[0].c.s===c.s?'You have to beat the best card if you can.':M.h[0].some(x=>x.s===M.T[0].c.s)?`You have to follow with ${K.SN[M.T[0].c.s]}.`:'You have to play a spade that wins, if you have one.'}};
$('#c-hand').addEventListener('click',play);$('#c-hand').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();play(e)}});
function lay(i,c,quiet){const[x,y]=[[0,.62],[-.95,0],[0,-.62],[.95,0]][i],d=document.createElement('div');d.innerHTML=K.cardHTML(c);const e=d.firstChild,box=$('#c-trick');e.dataset.p=i;e.dataset.k=c.r*4+c.s;e.setAttribute('role','img');e.setAttribute('aria-label',`${name(i)}: ${K.R(c.r)} of ${K.SN[c.s]}`);const at=`translate(calc(var(--w)*${x}),calc(var(--w)*${y})) rotate(${[2,-7,4,8][i]}deg)`;e.style.transform=at;box.append(e);
  if(!K.still&&!quiet){const a=(i?seat(i).querySelector('.av'):$('#c-hand')).getBoundingClientRect(),b=box.getBoundingClientRect();e.animate([{transform:`translate(${a.left+a.width/2-b.left}px,${a.top+a.height/2-b.top}px) rotate(-120deg) scale(.6)`},{transform:at+' scale(1.18)',offset:.75},{transform:at}],{duration:380,easing:'cubic-bezier(.2,.8,.3,1)'})}
  const w=top(M.T).p;[...box.children].forEach(z=>z.classList.toggle('best',+z.dataset.p===w));if(!quiet&&c.s===0&&M.T.length>1&&M.T[0].c.s)FX.burst(e,18,['#ffb52e','#fff','#8fd4f5'],.8)}
const dealt=()=>{$('#c-trick').innerHTML='';FX.banner('Round '+M.round,'spades are trumps');note('');render();K.round?.($('#c-stage'),[...[1,2,3].map(i=>seat(i)?.querySelector('.av')),$('#c-hand')]);FX.rise($('#c-hand').children,38,70);if(!K.still)for(let k=0;k<7;k++)setTimeout(snd.card,k*70)};
const bade=i=>{snd.chip();note(`${name(i)} ${i?'bids':'bid'} ${M.bids[i]}.`);render()};
async function taken(w){const t=mt;if(!K.still){const a=(w?seat(w).querySelector('.av'):$('#c-me')).getBoundingClientRect(),b=$('#c-trick').getBoundingClientRect();[...$('#c-trick').children].forEach(e=>e.animate([{},{transform:`translate(${a.left+a.width/2-b.left}px,${a.top+a.height/2-b.top}px) scale(.25) rotate(200deg)`,opacity:.3}],{duration:330,easing:'ease-in',fill:'forwards'}));await sleep(320);if(!t&&mt)await table.wait(()=>mt,N)}}
const swept=w=>{$('#c-trick').innerHTML='';K.tone(w?420:880,.1);const z=w?seat(w).querySelector('.av'):$('#c-me');FX.ring(z,90);if(!w){FX.burst(z,16);if(M.won[0]===M.bids[0]){FX.stars(z,12,80);FX.floaty(z,'Bid made!')}}};
const scored=x=>{note(x>0?`You bid ${M.bids[0]} and took ${M.won[0]}. ${one(x)} points.`:`You bid ${M.bids[0]} but took ${M.won[0]}. ${one(x)} points.`);x>0?(snd.win(),FX.petals(40)):(snd.pack(),FX.shake($('#c-me')))};
async function round(me){
  const tb=mt;M.round++;M.dealer=(M.dealer+1)%4;const d=K.shuffle();M.h=[[],[],[],[]];
  for(let j=1;j<=52;j++)M.h[(M.dealer+j)%4].push(d.pop())
  for(const hand of M.h)hand.sort((a,b)=>a.s-b.s||b.r-a.r)
  M.bids=[0,0,0,0];M.won=[0,0,0,0];M.gone=[];M.T=[];M.turn=(M.dealer+1)%4;phase='busy';
  tb?.say({k:'deal'});dealt();await pause(1300);
  for(let k=0;k<4;k++){if(me!==run)return;const i=(M.dealer+1+k)%4;M.turn=i;render();if(i){if(B[i-1].id){const v=await want(i,'bid');if(me!==run)return;M.bids[i]=v}else{await pause(600);if(me!==run)return;M.bids[i]=bid(M.h[i])}K.say(seat(i),'Bid '+M.bids[i])}else{const v=await ask('bid');if(me!==run)return;M.bids[0]=v}tb?.say({k:'bid',i});bade(i)}
  await pause(500);let L=(M.dealer+1)%4;
  for(let t=0;t<13;t++){M.T=[];for(let k=0;k<4;k++){const i=(L+k)%4;M.turn=i;let c;if(i){phase='busy';render();if(B[i-1].id&&t<12)c=await want(i,'play');else{await pause(480+Math.random()*350);if(me!==run)return;c=t===12?M.h[i][0]:choose(M.h[i],M.T,M.gone,M.bids[i]-M.won[i],K.botLevel(mt?MP.opts:K.S.cb))}}else c=t===12?M.h[0][0]:await ask('play');if(me!==run)return;
      M.h[i].splice(M.h[i].indexOf(c),1);M.T.push({p:i,c});tb?.say({k:'card',i});snd.card();lay(i,c);render()}
    phase='busy';const w=top(M.T).p;M.gone.push(...M.T.map(x=>x.c));M.turn=-1;await pause(750);if(me!==run)return;M.won[w]++;if(tb){M.T=[];tb.say({k:'trick',i:w})}note(`${name(w)} ${w?'takes':'take'} the trick.`);
    await taken(w);if(me!==run)return;swept(w);L=w;render()}
  const r=M.bids.map((b,i)=>pts(b,M.won[i]));M.rows.push(r.map((p,i)=>[M.bids[i],M.won[i],p]));r.forEach((p,i)=>M.tot[i]+=p);tb?.say({k:'end'});scored(r[0]);
  if(M.round<5||tb){phase='round';render();return true}
  const rank=[0,1,2,3].sort((a,b)=>M.tot[b]-M.tot[a]),place=M.tot.filter(x=>x>M.tot[0]).length,same=M.tot.filter(x=>x===M.tot[0]).length,prize=[2.5,1.5,0,0],got=Math.floor(prize.slice(place,place+same).reduce((a,b)=>a+b,0)*M.fee/same);K.daily?.beforeScore();K.S.chips+=got;M.over=1;const s=K.S.cb;s.n=(s.n||0)+1;if(!place)s.w=(s.w||0)+1;s.best=Math.max(s.best??-999,M.tot[0]);s.net=(s.net||0)+got-M.fee;K.save();phase='end';
  note(`${rank[0]?name(rank[0])+' wins':'You win'} the game with ${one(M.tot[rank[0]])}. You finish ${['first','second','third','fourth'][place]}.`);render();if(got>M.fee)FX.win(got-M.fee,M.fee/(place?1:6),$('#c-me'));else snd.lose();K.over(N,got>M.fee);await pause(1500);if(me===run&&K.view===N&&!$('#gd').open)sheet();
}
/* shared table */
const low=(h,T)=>legal(h,T).slice().sort((a,b)=>(a.s===0)-(b.s===0)||a.r-b.r)[0],wire=c=>({r:c.r,s:c.s});
function view(v,rot,turn){return{rd:M.round,dl:rot(M.dealer),tn:rot(M.turn),b:turn(M.bids),w:turn(M.won),tt:turn(M.tot),rw:M.rows.map(turn),T:M.T.map(x=>({p:rot(x.p),c:wire(x.c)})),h:M.h[v].map(wire),ph:M.over?'end':phase==='round'?'round':'play'}}
const fits=(p,i)=>v=>p==='bid'?Number.isInteger(v)&&v>0&&v<9?v:null:legal(M.h[i],M.T).find(c=>c.r===v?.r&&c.s===v?.s)||null;
function want(i,p){const t=mt,x=t.want(i,p,45e3,fits(p,i),()=>p==='bid'?bid(M.h[i]):low(M.h[i],M.T));if(!i){phase=p;give=v=>t.ask?.i===0&&t.ask.r(v);snd.turn()}else phase='busy';render();return x.then(v=>{if(!i&&t.on){give=null;phase='busy'}return v})}
const sit=()=>{$('#c-seats').innerHTML=B.map((p,i)=>K.seat(p,i+1)).join('');if(mt)K.snug('#c-seats')},relay=()=>{const b=$('#c-trick');b.innerHTML='';const T=M?.T||[];if(M)for(let n=1;n<=T.length;n++){M.T=T.slice(0,n);lay(T[n-1].p,T[n-1].c,1)}if(M)M.T=T};
function put(d){const t=mt,sig=JSON.stringify(d.who.map(w=>[w.name,w.face]));if(t.sig!==sig){t.sig=sig;B=t.cast(d.who);sit()}B.forEach((b,i)=>b.off=d.who[i+1].off);
  M={fee:0,round:d.rd,dealer:d.dl,turn:d.tn,bids:d.b,won:d.w,tot:d.tt,rows:d.rw,T:d.T,h:[d.h],over:d.ph==='end'};const my=d.a?.i===0;phase=d.ph!=='play'?d.ph:my?d.a.p:'busy';if(my&&t.asked!==d.a.q){t.asked=d.a.q;snd.turn()}
  give=my?v=>{give=null;phase='busy';t.move(typeof v==='number'?v:wire(v));render()}:null}
async function show(d,e){const t=mt,ok=()=>t===mt;if(t.rd!==d.rd){K.shut();t.rd=d.rd}
  if(e?.k==='trick'&&$('#c-trick').children.length===4){note(`${name(e.i)} ${e.i?'takes':'take'} the trick.`);await taken(e.i);if(!ok())return;put(d);swept(e.i);render();return}
  put(d);if(e?.k==='deal')return dealt();if(e?.k==='card'&&$('#c-trick').children.length===d.T.length-1){snd.card();lay(e.i,d.T[d.T.length-1].c);render();return}
  const box=$('#c-trick');if([...box.children].map(x=>x.dataset.k).join()!==d.T.map(x=>x.c.r*4+x.c.s).join())relay();
  if(e?.k==='bid'){if(e.i)K.say(seat(e.i),'Bid '+M.bids[e.i]);bade(e.i);return}if(e?.k==='end')scored(d.rw[d.rw.length-1][0][2]);render();if(M.over)final()}
async function host(t){while(t.on){if(!await round(run))return;if(M.round>4){await t.pace(3500);break}const g=t.gap(9e3);render();await g;K.shut();if(t.stop)break}if(!t.on)return;M.over=1;phase='end';t.send();render();final()}
const places=()=>K.places(mt.who,M.tot,one);
function final(){const t=mt;if(t.shown||K.view!==N)return;t.shown=1;const p=places(),me=p.find(x=>x[2]);note(`${p[0][0]} ${p[0][2]?'win':'wins'} the game with ${p[0][1]}.`);K.board('Final standings',p,tally());K.over(N,me?.[3]===1);if(me?.[3]===1){snd.win();FX.petals(70);FX.fireworks(5)}K.after()}
const closed=()=>{if(!mt)return;mt.close();mt=null;run=++uid;if(old){({B,M,phase,run,give}=old);note(old.msg);old=null}sit();$('#c-hand').dataset.k='-';$('#c-bids').innerHTML='';relay();render();table.wake()};
window.MP?.register?.(N,{min:2,max:4,options:[],
  start(people,opts){if($('#gd').open)$('#gd').close();if(mt)mt.close();else old={B,M,phase,run,give,msg:$('#c-msg').textContent};run=++uid;M=null;B=[];give=null;phase='busy';$('#c-seats').innerHTML=$('#c-trick').innerHTML=$('#c-bids').innerHTML='';note('');
    const t=mt=K.share({name:N,people,opts:{...opts,bots:'fill'},max:4,view,show,clock:i=>i?seat(i)?.querySelector('.plate'):$('#c-me .plate'),tick(){if(mt===t&&(phase==='round'||phase==='end'))$('#c-status').textContent=ended();if(t.host)B.forEach((b,i)=>{const o=!t.here(i+1);if(b.off!==o){b.off=o;render()}})}});render();
    if(t.host){B=t.cast(t.who);sit();M={fee:0,round:0,dealer:rnd(4),tot:[0,0,0,0],rows:[]};host(t)}},
  view(d){mt?.take(d)},act(id,d){mt?.act(id,d)},left(){mt?.beat()},back(){mt?.beat();mt?.send()},stop:closed});
const tally=()=>`<table class="sheet"><tr><th></th>${[0,1,2,3].map(i=>`<th>${K.esc(name(i))}</th>`).join('')}</tr>${M.rows.map((r,k)=>`<tr><td>${k+1}</td>${r.map(([b,w,p])=>`<td>${one(p)}<br><small>${w} of ${b}</small></td>`).join('')}</tr>`).join('')}<tr><td>Total</td>${M.tot.map(t=>`<td>${one(t)}</td>`).join('')}</tr></table>`;
function sheet(){if(!M)return;K.dlg(M.over?'Final score':'Score sheet',tally())}
K.stake(()=>{const m=mt?old?.M:M;return m&&!m.over&&m.fee||0});
function begin(fee){const me=run=++uid;give=null;K.S.chips-=fee;B=K.cast(3);sit();M={fee,round:0,dealer:rnd(4),tot:[0,0,0,0],rows:[]};K.save();round(me)}
function setup(){if(mt)return sheet();const s=K.S.cb,ch=K.S.chips;let f=FEE.includes(s.fee)?s.fee:500;if(ch<f)f=100;const mid=M&&!M.over,b=K.dlg('Call break',`${K.wallet()}<form><fieldset><legend>Entry for the game</legend>${K.opts('fee',FEE.map(x=>[x,fmt(x),`first place pays ${fmt(x*2.5)}`,ch<x]),f)}</fieldset>${K.botSettings(K.S.cb)}
${K.speeds()}<button class="cta" ${ch<100?'disabled style="opacity:.5"':''}>Sit down and play</button>${mid?'<p style="margin:12px 0 0">A new game gives up the one you are in, with its entry.</p>':''}</form>`);K.wire(b,setup);
  b.querySelector('form').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);s.fee=+d.get('fee');K.S.cb.level=d.get('level');K.S.speed=d.get('speed');$('#gd').close();if(mid)s.net=(s.net||0)-M.fee;begin(s.fee)}}
$('#c-next').onclick=()=>{if(mt)M.over?MP.over():mt.skip();else if(phase==='round')round(run);else setup()};$('#c-stop').onclick=()=>{if(mt?.host&&phase==='round'){mt.stop=1;mt.skip()}};$('#c-score').onclick=sheet;
K.games.callbreak={title:'Call break',setup,show(){render();if(mt&&M?.over)final();if(!mt&&!window.MP?.on&&!M)setup()},reset(){if(mt){old=null;return}run=++uid;give=null;M=null;B=[];phase='idle';$('#c-seats').innerHTML='';$('#c-trick').innerHTML='';note('');render()},keys:{n:'#c-next'},
  stats(){const s=K.S.cb;K.dlg('Call break stats',K.grid([['Games finished',fmt(s.n||0)],['Games won',fmt(s.w||0)],['Win rate',(s.n?Math.round((s.w||0)/s.n*100):0)+'%'],['Best total',s.best!=null?one(s.best):'None yet'],['Net chips',(s.net<0?'-':'')+fmt(Math.abs(s.net||0))]]))},
  rules(){K.dlg('Call break',`<ul><li>Four players get thirteen cards each. Everyone bids how many of the thirteen tricks they will win, from 1 to 8.</li><li>The player after the dealer leads. The highest card of the suit led wins the trick, unless a spade is played. The highest spade always wins.</li><li>You must follow the suit led, and beat the best card so far if you can.</li><li>If you have none of that suit, you must play a spade that wins, if you have one. Otherwise play anything.</li><li>Make your bid and you score it, plus 0.1 for every extra trick. Miss it and you lose the whole bid.</li><li>The highest total after five rounds wins. First place pays 2.5 times the entry, second pays 1.5 times.</li></ul>`)}};
}
