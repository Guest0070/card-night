(()=>{
/*ENGINE*/
// piles: 0 stock, 1 waste, 2-5 foundations, 6-12 columns. Cards are 0-51: suit = id/13, value = id%13+1
const vl=c=>c%13+1,su=c=>c/13|0,red=c=>su(c)%2,last=a=>a[a.length-1];
function lay(order){const p=Array.from({length:13},()=>[]),up=Array(52).fill(false),d=order.slice();for(let c=0;c<7;c++)for(let k=0;k<=c;k++)p[6+c].push(d.pop());for(let c=6;c<13;c++)up[last(p[c])]=true;p[0]=d;return{p,up}}
const copy=s=>({p:s.p.map(a=>a.slice()),up:s.up.slice()});
function fits(s,cs,to){const c=cs[0],t=last(s.p[to]);
  if(to<2)return false;if(to<6)return cs.length===1&&(t===undefined?vl(c)===1:su(t)===su(c)&&vl(c)===vl(t)+1);
  return t===undefined?vl(c)===13:s.up[t]&&red(t)!==red(c)&&vl(c)===vl(t)-1}
function shift(s,from,k,to){s.p[to].push(...s.p[from].splice(k));const t=last(s.p[from]);if(from>5&&t!==undefined)s.up[t]=true}
function turn(s,n){if(s.p[0].length){for(let i=0;i<n&&s.p[0].length;i++){const c=s.p[0].pop();s.up[c]=true;s.p[1].push(c)}}else{s.p[0]=s.p[1].reverse();s.p[1]=[];s.p[0].forEach(c=>s.up[c]=false)}}
const won=s=>s.p[2].length+s.p[3].length+s.p[4].length+s.p[5].length===52;
const home=(s,c)=>{for(let f=2;f<6;f++)if(fits(s,[c],f))return f;return 0};
function useful(s,rand){ // sensible moves, best first
  const m=[];
  for(let a=6;a<13;a++){const t=last(s.p[a]);if(t!==undefined){const f=home(s,t);if(f)m.push([a,s.p[a].length-1,f])}}
  const w=last(s.p[1]);if(w!==undefined){const f=home(s,w);if(f)m.push([1,s.p[1].length-1,f])}
  const q=[];for(let a=6;a<13;a++){const k=s.p[a].findIndex(c=>s.up[c]);if(k<0)continue;for(let b=6;b<13;b++)if(b!==a&&fits(s,s.p[a].slice(k),b)&&(k>0||s.p[b].length))q.push([a,k,b])}
  if(rand)q.sort(()=>Math.random()-.5);else q.sort((x,y)=>(y[1]>0)-(x[1]>0)||y[1]-x[1]);m.push(...q);
  if(w!==undefined)for(let b=6;b<13;b++)if(fits(s,[w],b))m.push([1,s.p[1].length-1,b]);
  return m;
}
const fill=o=>o.slice();
const KL={id:'solitaire',title:'Klondike',cols:7,n:52,first:6,bg:['#0d7d6b','#0a5f52'],suit:su,kind:p=>p===0?'stock':p===1?'waste':p<6?'found':'col',top:[0,1,3,4,5,6],
  lay:o=>lay(o),fits,lift:(s,p,k)=>p>0&&s.up[s.p[p][k]]&&(p>5||k===s.p[p].length-1),shift,turn:(s,n)=>turn(s,n),canTurn:s=>s.p[0].length+s.p[1].length>0,home,useful:s=>useful(s),won,after:()=>0,
  ready:(s,n)=>s.p.slice(6).every(a=>a.every(c=>s.up[c]))&&(n===1||!s.p[0].length&&s.p[1].length<2),finds:[2,3,4,5]};
// spider: 0 stock, 1 finished runs, 2-11 columns. 104 cards
const spSuit=(c,s)=>(c/13|0)%s.n;
const SP={id:'spider',title:'Spider',cols:10,n:104,first:2,bg:['#5a3499','#3a1d6b'],suit:spSuit,kind:p=>p===0?'stock':p===1?'done':'col',top:[0,9],
  lay(o,n){const p=Array.from({length:12},()=>[]),up=Array(104).fill(false),d=o.slice();for(let i=0;i<54;i++)p[2+i%10].push(d.pop());for(let c=2;c<12;c++)up[last(p[c])]=true;p[0]=d;return{p,up,n}},
  lift(s,p,k){const a=s.p[p];if(p<2||!s.up[a[k]])return false;for(let i=k+1;i<a.length;i++)if(vl(a[i])!==vl(a[i-1])-1||spSuit(a[i],s)!==spSuit(a[k],s))return false;return true},
  fits(s,cs,to){if(to<2)return false;const t=last(s.p[to]);return t===undefined||vl(t)===vl(cs[0])+1},
  shift(s,f,k,t){s.p[t].push(...s.p[f].splice(k));const x=last(s.p[f]);if(x!==undefined)s.up[x]=true},
  canTurn:s=>s.p[0].length>0,blocked:s=>s.p.slice(2).some(a=>!a.length)&&s.p.slice(2).flat().length>=10?'Fill every empty column before dealing more cards.':'',
  turn(s){for(let c=2;c<12;c++){const x=s.p[0].pop();s.up[x]=true;s.p[c].push(x)}},
  after(s){let n=0;for(let c=2;c<12;c++){const a=s.p[c],k=a.length-13;if(k>=0&&vl(a[k])===13&&SP.lift(s,c,k)){s.p[1].push(...a.splice(k));const t=last(a);if(t!==undefined)s.up[t]=true;n++}}return n},
  home:()=>0,won:s=>s.p[1].length===104,ready:()=>false,finds:[],
  useful(s){const m=[];for(let a=2;a<12;a++){const A=s.p[a];if(!A.length)continue;let k=A.length-1;while(k>0&&SP.lift(s,a,k-1))k--;const under=A[k-1];
    for(let b=2;b<12;b++){const t=last(s.p[b]);if(b===a||t===undefined||vl(t)!==vl(A[k])+1)continue;const same=spSuit(t,s)===spSuit(A[k],s),down=k>0&&!s.up[under],seq=k>0&&s.up[under]&&vl(under)===vl(A[k])+1;
      if(seq&&!same)continue;m.push([a,k,b,(same?40:0)+(down?20:0)+(k===0?15:0)+vl(A[k])])}}
    m.sort((x,y)=>y[3]-x[3]);const e=s.p.findIndex((a,i)=>i>1&&!a.length);
    if(!m.length&&e>0){let best=null;for(let a=2;a<12;a++){const A=s.p[a];let k=A.length-1;if(k<1)continue;while(k>0&&SP.lift(s,a,k-1))k--;if(k>0&&(!best||vl(A[k])>best[3]))best=[a,k,e,vl(A[k])]}if(best)m.push(best)}
    return m.map(x=>x.slice(0,3))}};
// freecell: 0-3 free cells, 4-7 foundations, 8-15 columns
const FC={id:'freecell',title:'FreeCell',cols:8,n:52,first:8,bg:['#1f4d78','#14294f'],suit:su,kind:p=>p<4?'free':p<8?'found':'col',top:[0,1,2,3,4,5,6,7],
  lay(o){const p=Array.from({length:16},()=>[]);o.forEach((c,i)=>p[8+i%8].push(c));return{p,up:Array(52).fill(true)}},
  lift(s,p,k){const a=s.p[p];if(p<8)return k===a.length-1;for(let i=k+1;i<a.length;i++)if(vl(a[i])!==vl(a[i-1])-1||red(a[i])===red(a[i-1]))return false;return true},
  fits(s,cs,to){const t=last(s.p[to]);if(to<4)return cs.length===1&&t===undefined;if(to<8)return cs.length===1&&(t===undefined?vl(cs[0])===1:su(t)===su(cs[0])&&vl(cs[0])===vl(t)+1);
    const free=s.p.slice(0,4).filter(a=>!a.length).length,emp=s.p.filter((a,i)=>i>7&&i!==to&&!a.length).length;if(cs.length>(free+1)*2**emp)return false;return t===undefined||red(t)!==red(cs[0])&&vl(t)===vl(cs[0])+1},
  shift(s,f,k,t){s.p[t].push(...s.p[f].splice(k))},canTurn:()=>false,turn(){},after:()=>0,finds:[4,5,6,7],
  home(s,c){for(let f=4;f<8;f++)if(FC.fits(s,[c],f))return f;return 0},won:s=>s.p.slice(4,8).reduce((a,b)=>a+b.length,0)===52,
  ready:s=>s.p.slice(8).every(a=>a.every((c,i)=>!i||vl(c)<vl(a[i-1]))),
  useful(s){const m=[],src=[0,1,2,3,8,9,10,11,12,13,14,15];for(const a of src){const t=last(s.p[a]);if(t!==undefined){const f=FC.home(s,t);if(f)m.push([a,s.p[a].length-1,f])}}
    const q=[];for(const a of src){const A=s.p[a];if(!A.length)continue;let k=A.length-1;while(a>7&&k>0&&FC.lift(s,a,k-1))k--;for(let b=8;b<16;b++)if(b!==a&&s.p[b].length&&FC.fits(s,A.slice(k),b))q.push([a,k,b,a<4?30:k===0?20:10-k])}
    q.sort((x,y)=>y[3]-x[3]);m.push(...q.map(x=>x.slice(0,3)));
    if(!m.length){const f=s.p.findIndex((a,i)=>i<4&&!a.length);let best=null;if(f>=0)for(let a=8;a<16;a++){const A=s.p[a];if(A.length>1){const low=Math.min(...A.slice(0,-1).map((c,i)=>vl(c)*3+(A.length-i)));if(!best||low<best[3])best=[a,A.length-1,f,low]}}if(best)m.push(best.slice(0,3))}
    return m}};
/*END*/
const{$,fmt,sleep,snd}=K,css=document.createElement('style');css.textContent=`
.pat{user-select:none;-webkit-user-select:none}.pbd{position:relative;width:100%;max-width:1240px;margin:auto;height:100%;touch-action:none}
.pbd>.card,.pbd>.sl{position:absolute;left:0;top:0}
.pbd .sl{border:2px solid #ffffff55;border-radius:7px;width:var(--w);height:calc(var(--w)*1.4);display:grid;place-items:center;color:#ffffff66;background:#0002;padding:0;min-height:0}
.pbd .sl svg{width:45%}
.pbd .card{transition:transform .26s cubic-bezier(.2,1.1,.4,1);cursor:pointer;touch-action:none}.pbd .card.drag{transition:none;filter:drop-shadow(0 12px 9px #0008);cursor:grabbing}.pbd .card.drag>div{rotate:3deg;scale:1.05}
.pbd .card>div{transition:transform .3s,rotate .15s,scale .15s,translate .15s}.pbd .card .bk,.pbd .card .fc{box-shadow:0 0 0 1px #0003,0 1px 3px #0005}
.pbd .card.live:hover>div{translate:0 -4px}
.pbd .fc b{font-size:calc(var(--w)*.36)}.pbd .fc b+svg{left:auto;right:8%;top:5%;width:27%}
.pbd .card.glow .fc,.pbd .card.glow .bk,.pbd .sl.glow{outline:4px solid var(--gold);animation:gl .7s infinite alternate}@keyframes gl{to{outline-color:#fff}}
.pbd .card:focus-visible{outline:none;box-shadow:none}.pbd .card:focus-visible .fc{outline:4px solid #fff}
@media(max-width:560px){.pat .acts{min-height:0}.pat .acts button{flex-basis:0;padding:4px 2px;font-size:15px}}`;document.head.append(css);
const num=e=>e.style.transform.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
const OLD={4:6,3:7,2:8}; // FreeCell levels used to be the number of open cells
function patience(C,X){
  const N=C.id,sv=()=>N==='solitaire'?K.S.so:(K.S.so[N]??={});
  const V=K.mount(N,`<div style="padding:14px 12px 4px"><div class="pbd" aria-label="${C.title} board"></div></div><footer><p class="status" role="status"></p><div class="acts"><button data-a="undo">Undo</button><button data-a="hint">Hint</button><button data-a="fin" class="pink" hidden>Finish</button><button data-a="again">Restart</button><button data-a="new" class="gold">New deal</button></div></footer>`);
  V.classList.add('pat');V.style.background=`linear-gradient(${C.bg[0]},${C.bg[1]})`;
  const B=V.querySelector('.pbd'),b$=a=>V.querySelector(`[data-a=${a}]`),slots=[],els=[],NP=C.first+C.cols;
  let st=null,hist=[],order=null,ok=false,n=X.def,mv=0,secs=0,done=false,busy=false,pos=[],txt='',cw=60;
  for(let i=0;i<NP;i++){const k=C.kind(i),e=document.createElement(k==='stock'?'button':'div');e.className='sl';if(k==='stock'){e.dataset.stock=1;e.setAttribute('aria-label','Turn cards from the stock');e.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M20 12a8 8 0 1 1-3-6.200M20 2v5h-5"/></svg>'}if(k==='col')e.style.borderStyle='dashed';if(k==='found')e.innerHTML='<span class="slA">A</span>';if(k==='free')e.innerHTML='<svg class="slD" viewBox="-14 -18 28 30" aria-hidden="true"><path d="M-11-1H11Q9 9 0 9T-11-1zM0-16C5-10 4-5 0-2-4-5-5-10 0-16z" fill="none" stroke="currentColor" stroke-width="1.600"/></svg>';B.append(e);slots.push(e)}
  const suit=c=>C.suit(c,st),nm=c=>(vl(c)===1?'A':K.R(vl(c)))+' of '+K.SN[suit(c)],where=c=>{for(let p=0;p<NP;p++){const k=st.p[p].indexOf(c);if(k>=0)return[p,k]}};
  function build(){const key=C.n+'-'+(C===SP?n:'');if(els.key===key)return;els.key=key;els.splice(0).forEach(e=>e.remove());
    for(let c=0;c<C.n;c++){const v=vl(c),d=document.createElement('div');d.innerHTML=K.cardHTML({r:v===1?14:v,s:C===SP?(c/13|0)%n:su(c)});const e=d.firstChild;e.classList.remove('up');e.dataset.c=c;B.append(e);els.push(e)}els.key=key}
  const put=(e,x,y,z)=>{e.style.transform=`translate(${x}px,${y}px)`;e.style.zIndex=z};
  function render(){
    if(!st)return;const Wd=B.clientWidth,Ht=B.clientHeight;if(!Wd)return;
    cw=Math.min(Wd/(C.cols*1.075),Ht/5,136);const gap=Math.min((Wd-C.cols*cw)/(C.cols-1),26),ch=cw*1.4,x0=(Wd-C.cols*cw-(C.cols-1)*gap)/2,XX=k=>x0+k*(cw+gap);B.style.setProperty('--w',cw+'px');
    pos=Array.from({length:NP},(_,p)=>p<C.first?[XX(C.top[p]),0]:[XX(p-C.first),ch+Math.max(12,gap)]);
    slots.forEach((e,i)=>put(e,...pos[i],0));K.flip(st.p.flat().filter(c=>els[c].classList.contains('up')!==!!st.up[c]).map(c=>els[c]));
    st.p.forEach((a,p)=>{const[x,y]=pos[p],kd=C.kind(p),col=kd==='col';let yy=y,f=1;
      if(col){const need=a.slice(0,-1).reduce((t,c)=>t+(st.up[c]?.33:.14)*ch,0);f=Math.min(Ht>Wd?1.5:1,Math.max(.25,(Ht-y-ch-4)/Math.max(1,need)))}
      a.forEach((c,k)=>{const e=els[c],u=st.up[c],live=u&&C.lift(st,p,k)&&kd!=='done'||kd==='stock'&&k===a.length-1;let xx=x;
        if(kd==='waste'&&n===3)xx+=Math.max(0,k-Math.max(0,a.length-3))*cw*.28;
        if(kd==='done')xx-=(k/13|0)*cw*.42;if(kd==='stock'&&C===SP)xx+=(k/10|0)*cw*.1;
        put(e,xx,yy,k+1);if(col)yy+=(u?.33:.14)*ch*f;e.classList.toggle('up',u);e.classList.toggle('live',!!live&&u);
        if(live){e.tabIndex=0;e.setAttribute('role','button');e.setAttribute('aria-label',kd==='stock'?'Stock, turn cards':nm(c))}else{e.removeAttribute('tabindex');e.setAttribute('role','img');e.setAttribute('aria-label',u?nm(c):'Face down card')}
      })});
    if(K.view===N)K.info(C===KL?(n===3?'Hard · Draw 3':sv().assisted===1?'Easy · Draw 1':'Normal · Draw 1'):X.name(n));
    b$('undo').disabled=!hist.length||done||busy;b$('hint').disabled=done||busy||C===FC&&n===8;b$('again').disabled=busy;b$('new').disabled=busy;b$('fin').hidden=done||busy||!C.ready(st,n)||C.won(st);status();
  }
  const clock=()=>`${secs/60|0}:${String(secs%60).padStart(2,'0')}`,status=()=>{V.querySelector('.status').textContent=`${txt?txt+' ':''}${mv} ${mv===1?'move':'moves'}, ${clock()}`};
  const keep=()=>{sv().now=done?null:{order,st,n,mv,secs,ok,au:coach.played};K.save()};
  const coach=NightDeals.coach(V,B,b$),unglow=coach.hide
  let route=new Map(),cycle=0
  const linkRoute=()=>{route=NightDeals.load(C,n,order);ok=route.size>0;cycle=0;unglow()}

  const let_go=()=>{dr?.cs.forEach(c=>els[c].classList.remove('drag'));dr=null}; // the board changed under a card being dragged
  function commit(f){let_go();hist.push(copy2(st));if(hist.length>3000)hist.shift();if(!mv)sv().p=(sv().p||0)+1;f();mv++;txt='';unglow();render();const d=C.after(st);if(d){snd.win();const q=st.p[1].slice(-13);setTimeout(()=>{render();keep();FX.burst(els[q[12]],40);FX.ring(els[q[12]],180);FX.stars(els[q[12]],12,80);if(C.won(st))win()},320)}keep();if(!d&&C.won(st))win();else if(!d&&dead()){txt='No moves left. Undo or restart.';status();snd.pack();FX.shake(B,6)}}
  const dead=()=>C.first===8&&!st.p.some((a,p)=>(p<4||p>7)&&a.some((c,k)=>C.lift(st,p,k)&&st.p.some((_,t)=>t!==p&&C.fits(st,a.slice(k),t)))); // FreeCell only
  const copy2=s=>({...s,p:s.p.map(a=>a.slice()),up:s.up.slice()});
  const move=(p,k,to)=>{const c=st.p[p][k];commit(()=>C.shift(st,p,k,to));snd.card();if(C.kind(to)==='found'){K.tone(500+vl(c)*60,.12);setTimeout(()=>FX.burst(els[c],14,['#ffb52e','#fff','#ffe08a'],.7),180)}};
  const stock=()=>{if(busy||done||!C.canTurn(st))return;const w=C.blocked?.(st);if(w){txt=w;FX.shake(slots[0]);return status()}commit(()=>C.turn(st,n));snd.card()};
  function tap(c){
    const[p,k]=where(c),kd=C.kind(p);if(busy||done)return;if(kd==='stock')return stock();if(kd==='done'||!C.lift(st,p,k))return;const cs=st.p[p].slice(k);
    let t=cs.length===1&&kd!=='found'?C.home(st,c):0;
    if(!t){const o=[];for(let b=C.first;b<NP;b++)if(b!==p&&C.fits(st,cs,b)&&!(k===0&&kd==='col'&&!st.p[b].length))o.push(b);const sc=b=>{const a=st.p[b];return!a.length?2:C===SP&&suit(last(a))!==suit(c)?1:0};t=o.sort((a,b)=>sc(a)-sc(b))[0];
      if(t===undefined&&C===FC&&kd==='col'&&cs.length===1)t=[0,1,2,3].find(f=>!st.p[f].length)}
    if(t||t===0)move(p,k,t);else FX.shake(els[c].firstChild,5);
  }
  let dr=null;
  B.addEventListener('pointerdown',e=>{if(e.button||dr||!st)return;const el=e.target.closest('.card');if(!el)return;
    const c=+el.dataset.c,[p,k]=where(c);dr={c,p,k,cs:st.p[p].slice(k),x:e.clientX,y:e.clientY,id:e.pointerId,ok:!busy&&!done&&C.kind(p)!=='stock'&&C.kind(p)!=='done'&&C.lift(st,p,k)};try{B.setPointerCapture(e.pointerId)}catch{}});
  B.addEventListener('pointermove',e=>{if(!dr?.ok||e.pointerId!==dr.id)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(!dr.on&&Math.hypot(dx,dy)<6)return;
    if(!dr.on){dr.on=1;unglow();dr.from=dr.cs.map(c=>num(els[c]));dr.cs.forEach(c=>els[c].classList.add('drag'))}
    dr.dx=dx;dr.dy=dy;dr.cs.forEach((c,i)=>put(els[c],dr.from[i][0]+dx,dr.from[i][1]+dy,500+i))});
  const drop=e=>{const d=dr;dr=null;if(!d)return;d.cs.forEach(c=>els[c].classList.remove('drag'));if(e.type!=='pointerup')return render();if(!d.on)return tap(d.c);
    const x=d.from[0][0]+d.dx,y=d.from[0][1]+d.dy;let best=-1,bd=1e9;
    for(let t=0;t<NP;t++){if(t===d.p||!C.fits(st,d.cs,t))continue;const a=st.p[t],col=C.kind(t)==='col',ty=col&&a.length?num(els[last(a)])[1]:pos[t][1],ox=Math.abs(x-pos[t][0]),oy=y-ty;if(ox<cw*.8&&oy>-cw*1.6&&(col||oy<cw*1.5)&&ox+Math.abs(oy)*.1<bd){bd=ox+Math.abs(oy)*.1;best=t}}
    best>=0?move(d.p,d.k,best):render()};
  B.addEventListener('pointerup',drop);B.addEventListener('pointercancel',drop);B.addEventListener('lostpointercapture',drop);
  slots.forEach(e=>{if(e.dataset.stock)e.onclick=stock});
  B.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('card')){e.preventDefault();tap(+e.target.dataset.c)}});
  function undo(){if(!hist.length||busy||done)return;let_go();st=hist.pop();mv++;txt='';unglow();snd.card();render();keep()}
  function hint(){
    if(busy||done||C===FC&&n===8)return
    unglow()
    const now=NightDeals.key(st),verified=route.get(now)
    let m=verified
    // Look for a one-move rejoin before falling back to an ordinary hint.
    const choices=()=>C.useful(st).filter(([p,i,t])=>C.lift(st,p,i)&&C.fits(st,st.p[p].slice(i),t))
    let title='Winning route'
    if(!m){
      const options=choices()
      m=options.find(step=>{
        const next=copy2(st)
        C.shift(next,...step);C.after(next)
        return route.has(NightDeals.key(next))||C.won(next)
      })
      title='Back on track'
      if(!m){
        const back=hist.findLastIndex(x=>route.has(NightDeals.key(x)))
        if(back>=0){
          const count=hist.length-back
          return coach.show('Return to the winning route','Undo '+count+(count===1?' move':' moves')+' to reach a position with a known solution.',()=>{
            if(busy||done||now!==NightDeals.key(st))return
            st=hist[back];hist.length=back;mv+=count;txt='Back on the route.';render();keep();hint()
          },'Undo '+count)
        }
        m=options[cycle++%Math.max(1,options.length)]
        title='Suggested move'
        if(!m&&C.canTurn(st)&&!C.blocked?.(st)){
          if(C===KL){
            const test=copy2(st)
            for(let j=0;j<56;j++){
              turn(test,n)
              if(useful(test).length){m=[];break}
              if(NightDeals.key(test)===now)break
            }
          }else m=[]
        }
      }
    }
    if(!m)return coach.show('No clear continuation',ok?'Restart the same deal to follow the winning route.':'Try undo, or choose New deal for a verified layout.')
    if(!m.length){
      const pile=st.p[0]
      ;(pile.length?els[last(pile)]:slots[0]).classList.add('glow')
      const explanation=C===SP?'Deal one card to every column.':!pile.length?'Recycle the waste to refill the stock.':'Turn '+Math.min(n,pile.length)+(n===1?' card':' cards')+' from the stock.'
      return coach.show(title,explanation,()=>{if(!busy&&!done&&now===NightDeals.key(st))stock()},'Turn stock')
    }
    const [p,i,t]=m,c=st.p[p][i],target=last(st.p[t]),kind=C.kind(t),amount=st.p[p].length-i
    const dest=kind==='found'?'the '+K.SN[suit(c)]+' foundation':kind==='free'?'free cell '+(t+1):target===undefined?'empty column '+(t-C.first+1):'the '+nm(target)
    const why=kind==='found'?'Build up the suit.':i>0&&!st.up[st.p[p][i-1]]?'Reveal a hidden card.':p===1?'Open the waste pile.':kind==='free'?'Free the card underneath.':C===SP?'Build a descending run.':'Make room for the next play.'
    els[c].classList.add('glow')
    ;(target===undefined?slots[t]:els[target]).classList.add('guide-target')
    coach.show(title,'Move '+(amount>1?amount+' cards from ':'the ')+nm(c)+' to '+dest+'. '+why,()=>{
      if(!busy&&!done&&now===NightDeals.key(st)&&C.lift(st,p,i)&&C.fits(st,st.p[p].slice(i),t))move(p,i,t)
    })
  }

  async function finish(){if(busy||done||!C.ready(st,n))return;unglow();busy=true;hist.push(copy2(st));render();const me=st;let g=0;
    while(!C.won(st)&&g++<400){const m=C.useful(st).find(x=>C.kind(x[2])==='found');if(m){const c=st.p[m[0]][m[1]];C.shift(st,...m);K.tone(440+vl(c)*50,.07);FX.burst(slots[m[2]],7,['#ffb52e','#fff'],.6)}else if(C.canTurn(st))C.turn(st,n);else break;mv++;render();await sleep(K.still?0:75);await K.active(N);if(st!==me)return}
    busy=false;render();if(C.won(st))win()}
  function cascade(){if(K.still)return;const Ht=B.clientHeight,Wd=B.clientWidth;let i=0;C.finds.forEach((f,q)=>[...st.p[f]].reverse().slice(0,7).forEach((c,j)=>{const e=els[c],[x0,y0]=num(e);let x=x0,y=y0,vx=(Math.random()<.5?-1:1)*(2.5+Math.random()*5),vy=-Math.random()*4;const fr=[];for(let t=0;t<130;t++){if(t%3===0)fr.push({transform:`translate(${x}px,${y}px) rotate(${t*vx*.5}deg)`,zIndex:300+i});x+=vx;vy+=.55;y+=vy;if(y>Ht-cw*1.4){y=Ht-cw*1.4;vy*=-.78}if(x<-cw*1.5||x>Wd+cw*.5)break}e.animate(fr,{duration:fr.length*50,delay:(j*4+q)*110,easing:'linear'});i++}))}
  function win(){if(done)return;K.daily?.beforeScore();done=true;const s=sv(),own=coach.own(mv),key=order.reduce((h,c)=>(h*31+c+1)%4294967291,7),twice=s.paid===key,pay=twice?0:Math.round(X.pay(n)*own),mine=own>=.5;s.paid=key;if(mine&&!twice){s.w=(s.w||0)+1;(s.lv??={})[n]=(s.lv[n]||0)+1;if(!s.best||secs<s.best)s.best=secs;if(!s.few||mv<s.few)s.few=mv}K.S.chips+=pay;txt=twice?'Cleared again! A deal pays once, so try a new one.':own===1?`You cleared it! ${fmt(pay)} play chips added to your wallet.`:`Cleared with help. ${fmt(pay)} play chips for the moves you made yourself.`;keep();render();snd.win();cascade();if(pay)FX.win(pay,pay/8,B);K.over(N,mine&&!twice||null)}
  function begin(o,fine,fresh){if(dr)dr=null;order=o;ok=fine;build();st=C.lay(o,n);hist=[];mv=0;coach.played=0;secs=0;done=busy=false;linkRoute();txt=ok?C===FC&&n===8?'This can be won, with all four cells.':'This deal can be won.':'';
    if(!K.still&&B.clientWidth){const a=st;els.forEach(e=>{e.style.transition='none';put(e,B.clientWidth/2-cw/2,B.clientHeight+20,1);e.classList.remove('up')});B.offsetWidth;els.forEach(e=>e.style.transition='');let i=0;st.p.forEach((p,q)=>p.forEach((c,k)=>{els[c].style.transitionDelay=(C.kind(q)==='col'?(k*C.cols+q)*9:0)+'ms'}));setTimeout(()=>els.forEach(e=>e.style.transitionDelay=''),900);[0,90,180,270].forEach(t=>setTimeout(snd.card,t))}
    render();keep()}
  const fresh=()=>{
    if(C===FC&&OLD[sv().n])sv().n=OLD[sv().n]
    n=X.opts.some(o=>o[0]===sv().n)?sv().n:X.def
    if(C===KL&&n!==3)n=1
    begin(NightDeals.fresh(C,n,order,K.rnd,C===KL&&n===1?sv().assisted===1?1:2:0),true)
  }
  let arm=0;const sure=(a,t,f)=>{const b=b$(a);b.onclick=()=>{if(busy)return;if(mv<5||done||b.dataset.s&&Date.now()-arm<3000){delete b.dataset.s;b.textContent=t;f()}else{arm=Date.now();b.dataset.s=1;b.textContent='Sure?';setTimeout(()=>{delete b.dataset.s;b.textContent=t},3000)}}};
  b$('undo').onclick=undo;b$('hint').onclick=hint;b$('fin').onclick=finish;sure('new','New deal',()=>K.games[N].setup());sure('again','Restart',()=>begin(order,ok));
  setInterval(()=>{if(K.view===N&&!document.hidden&&st&&mv&&!done&&!document.querySelector('dialog[open]')){secs++;status();if(secs%5===0)keep()}},1000);
  const ro=new ResizeObserver(()=>{if(!dr)render()});ro.observe(B);
  const load=()=>{const o=sv().now;const set=a=>Array.isArray(a)&&a.length===C.n&&new Set(a).size===C.n&&a.every(c=>Number.isInteger(c)&&c>=0&&c<C.n);if(o&&Array.isArray(o.st?.p)&&o.st.p.length===NP&&o.st.p.every(Array.isArray)&&set(o.st.p.flat())&&set(o.order)&&Array.isArray(o.st.up)){({order,st,n,mv,secs,ok}=o);mv=+mv||0;secs=+secs||0;coach.played=Math.max(0,+o.au||0);if(C===FC&&OLD[n])n=6;if(!X.opts.some(o=>o[0]===n)||C===KL&&n===2)n=X.def;
    delete st.cells
    build();hist=[];done=false;linkRoute();txt='Welcome back.';if(C.won(st))setTimeout(win);return true}};
  const id=a=>`#v-${N} [data-a=${a}]`;
  K.games[N]={title:C.title,show(){if(!st&&!load())fresh();render()},reset(){st=null;done=busy=false;hist=[]},keys:{z:id('undo'),u:id('undo'),h:id('hint'),d:`#v-${N} [data-stock]`,n:id('new')},
    setup(){const b=K.dlg(C.title,`<form>${X.opts.length?`<fieldset><legend>${X.label}</legend>${K.opts('draw',X.opts,C===KL?(sv().n===3?3:sv().assisted===1?2:1):OLD[C===FC?sv().n:0]||sv().n||X.def)}</fieldset>`:''}<p>Every new deal can be won. Dealing replaces the board you have now.</p><button class="cta">Deal a new game</button></form>`);b.querySelector('form').onsubmit=e=>{e.preventDefault();if(X.opts.length){
      const mode=+new FormData(e.target).get('draw')
      if(C===KL){sv().assisted=Number(mode===2);sv().n=mode===3?3:1}
      else sv().n=mode
    }K.save();$('#gd').close();fresh()}},
    stats(){const s=sv(),t=s.best;K.dlg(C.title+' stats',K.grid([['Games played',fmt(s.p||0)],['Games won',fmt(s.w||0)],['Win rate',(s.p?Math.round((s.w||0)/s.p*100):0)+'%'],['Best time',t?`${t/60|0}:${String(t%60).padStart(2,'0')}`:'None yet'],['Fewest moves',s.few?fmt(s.few):'None yet'],...(C===FC?[['Hard deals won',fmt(s.lv?.[7]||0)],['Expert deals won',fmt(s.lv?.[8]||0)]]:[])]))},
    rules(){K.dlg(C.title,`<ul>${X.rules.map(x=>`<li>${x}</li>`).join('')}<li>Tap a card to send it to its best spot, or drag it where you want.</li></ul><h3>Keyboard</h3><p>${C===FC?'':'D turn the stock, '}Z undo, H hint, N new deal. Tab to a card and press Enter to move it.</p>`)}};
}
patience(KL,{def:1,label:'Difficulty',opts:[[2,'Easy','Draw 1 · shorter route'],[1,'Normal','Draw 1 · full route'],[3,'Hard','Draw 3 · challenge']],name:n=>`Draw ${n===3?'three':'one'}`,pay:()=>1000,rules:['Move all 52 cards to the four piles at the top right, each suit from ace up to king.','In the seven columns, build down in alternating colours: a red 6 goes on a black 7. You can move a whole run together.','Only a king, or a run starting with one, can go into an empty column.','Tap the stock to turn one or three cards. You can go through it as often as you like.','New deals have a verified winning route. Hint shows the next step. If you take a detour, undo to return to the route. Clearing a deal pays 1,000 play chips.']});
patience(SP,{def:1,label:'Difficulty',opts:[[1,'Easy','One suit'],[2,'Normal','Two suits'],[4,'Hard','Four suits']],name:n=>`${n===1?'One suit':n===2?'Two suits':'Four suits'}`,pay:n=>1000*n,rules:['Build eight complete runs from king down to ace, all in one suit. A finished run leaves the board by itself.','Any card can go on a card one higher, whatever the suit. Only a run in one suit moves together.','Any card or run can go into an empty column.','Tap the stock to deal one more card onto every column. Every column needs at least one card first, as long as there are ten cards to go round.','Two decks are used. Clearing the board pays 1,000 play chips for each suit in play. Some deals can\'t be won.']});
patience(FC,{def:6,label:'Difficulty',opts:[[5,'Easy','plenty of room'],[6,'Normal','needs a plan'],[7,'Hard','every cell counts'],[8,'Expert','the rarest deals, no hints']],name:n=>({5:'Easy',6:'Normal',7:'Hard',8:'Expert'})[n],pay:n=>({5:1000,6:2000,7:4000,8:8000})[n],rules:['Move all 52 cards to the four piles at the top right, each suit from ace up to king. Every card is open from the start.','In the columns, build down in alternating colours.','Each of the four free cells holds one card. All four are always open.','You can move a run as long as you have enough free cells and empty columns to carry it one card at a time.','Any card can go into an empty column.','The level picks the deal. An easy deal could be won with a single free cell, a normal one needs two and a hard one three. An expert deal is impossible unless you use all four.','A win pays 1,000, 2,000, 4,000 or 8,000 play chips, by level.']});
})();
