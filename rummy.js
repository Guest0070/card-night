(()=>{
/*ENGINE*/
const pt=(c,w)=>c.j||c.r===w?0:c.r>10?10:c.r,wildc=(c,w)=>!!c.j||c.r===w;
function sortedMeld(cards,type,w){
  const suitOrder=(a,b)=>a.s-b.s||a.id-b.id
  if(type==='set')return cards.slice().sort((a,b)=>Number(wildc(a,w))-Number(wildc(b,w))||suitOrder(a,b))
  const jokers=type==='pure'?[]:cards.filter(c=>wildc(c,w))
  const natural=cards.filter(c=>!jokers.includes(c)).sort((a,b)=>a.r-b.r||suitOrder(a,b))
  if(!natural.length)return jokers
  const low=natural.at(-1).r===14&&natural.at(-1).r-natural[0].r>=cards.length
  if(low)natural.unshift(natural.pop())
  const rank=c=>low&&c.r===14?1:c.r,out=[]
  for(const c of natural){
    if(out.length)for(let gap=rank(c)-rank(out.at(-1))-1;gap>0&&jokers.length;gap--)out.push(jokers.shift())
    out.push(c)
  }
  while(jokers.length){if(rank(natural.at(-1))+jokers.length>14)out.unshift(jokers.shift());else out.push(jokers.shift())}
  return out
}
function melds(h,w){ // every legal group in the hand, as bit masks
  const seen=new Map(),add=(m,t)=>{const o=seen.get(m);if(!o||t==='pure'||t==='seq'&&o==='set')seen.set(m,t)},J=[];h.forEach((c,i)=>wildc(c,w)&&J.push(i));
  const pick=(k,f,from=0,m=0)=>{if(!k)return f(m);for(let i=from;i<=J.length-k;i++)pick(k-1,f,i+1,m|1<<J[i])};
  for(let s=0;s<4;s++){const all=Array.from({length:15},()=>[]),nat=Array.from({length:15},()=>[]);h.forEach((c,i)=>{if(c.j||c.s!==s)return;for(const p of c.r===14?[1,14]:[c.r]){all[p].push(i);if(c.r!==w)nat[p].push(i)}});
    for(let a=1;a<13;a++)for(let L=3;L<6&&a+L<16;L++){
      (function go(p,m){if(p===a+L)return add(m,'pure');for(const i of all[p])go(p+1,m|1<<i)})(a,0);
      let miss=0;for(let p=a;p<a+L;p++)if(!nat[p].length)miss++;
      if(miss&&miss<=J.length&&miss<L-0&&L-miss>0)(function go(p,m){if(p===a+L)return pick(miss,x=>add(m|x,'seq'));if(!nat[p].length)return go(p+1,m);for(const i of nat[p])go(p+1,m|1<<i)})(a,0);
    }}
  for(let r=2;r<15;r++){const by=[[],[],[],[]];h.forEach((c,i)=>{if(!c.j&&c.r===r)by[c.s].push(i)});if(r===w)continue;
    (function go(s,m,n){if(s===4){if(n>2)add(m,'set');else if(n&&J.length>=3-n)pick(3-n,x=>add(m|x,'set'));return}go(s+1,m,n);for(const i of by[s])go(s+1,m|1<<i,n+1)})(0,0,0)}
  return seen;
}
function solve(h,w,free=0){ // cheapest way to lay the hand out; free=1 also throws one card
  const by=h.map(()=>[]);melds(h,w).forEach((t,m)=>by[31-Math.clz32(m&-m)].push([m,t]));const memo=new Map(),N=h.length;
  const go=(mask,pu,sq,fr)=>{ // mask: cards still to place
    if(!mask)return{c:(pu?0:14)+(sq>1?0:sq?7:14)+(fr?1000:0)};const key=mask*16+pu*8+sq*2+fr,o=memo.get(key);if(o)return o;
    const low=31-Math.clz32(mask&-mask),rest=mask&~(1<<low);let b=null;
    const tr=(x,cost,act)=>{if(!b||x.c+cost<b.c)b={c:x.c+cost,act,nx:x}};
    for(const[m,t]of by[low])if((m&mask)===m)tr(go(mask&~m,pu||t==='pure'?1:0,Math.min(2,sq+(t==='set'?0:1)),fr),0,[t,m]);
    tr(go(rest,pu,sq,fr),pt(h[low],w),['dead',1<<low]);
    if(fr)tr(go(rest,pu,sq,0),wildc(h[low],w)?15:0,['out',1<<low]);
    memo.set(key,b);return b};
  let x=go(2**N-1,0,0,free);const g=[],dead=[];let out=null;const cs=m=>h.filter((_,i)=>m&1<<i),cost=x.c;
  while(x.act){const[t,m]=x.act;if(t==='dead')dead.push(...cs(m));else if(t==='out')out=cs(m)[0];else g.push({t,c:cs(m)});x=x.nx}
  const spare=dead.filter(c=>wildc(c,w)),real=dead.filter(c=>!wildc(c,w)),pure=g.filter(z=>z.t==='pure').length,seq=g.filter(z=>z.t!=='set').length;
  const total=a=>a.reduce((s,c)=>s+pt(c,w),0),valid=!real.length&&pure>0&&seq>1&&!!(free?out:true)&&(!spare.length||g.length>1);
  const points=valid?0:Math.min(80,!pure?total(h)-(free&&out?pt(out,w):0):seq<2?total(g.filter(z=>z.t!=='pure').flatMap(z=>z.c))+total(dead):total(real));
  return{cost,g,dead:real,spare,out,valid,points};
}
function least(h,w){ // the same hand laid out so that it costs the fewest points by the rules. This is what a loser pays
  const by=h.map(()=>[]),M=[...melds(h,w)],N=h.length,all=h.reduce((s,c)=>s+pt(c,w),0);M.forEach(([m,t])=>by[31-Math.clz32(m)].push([m,t]));let best=solve(h,w);if(best.valid)return best;
  for(const sets of[1,0]){const memo=new Map(),go=(mask,pu,sq)=>{ // sets: two sequences make everything grouped safe; without them only pure ones are
      if(!mask)return{c:pu&&(!sets||sq>1)?0:1e6};const key=mask*8+pu*4+sq,o=memo.get(key);if(o)return o;const low=31-Math.clz32(mask),rest=mask&~(1<<low);let x=go(rest,pu,sq),b={c:x.c+pt(h[low],w),act:['dead',1<<low],nx:x};
      for(const[m,t]of by[low])if((m&mask)===m&&(sets||t==='pure')){x=go(mask&~m,pu||t==='pure'?1:0,Math.min(2,sq+(t==='set'?0:1)));if(x.c<b.c)b={c:x.c,act:[t,m],nx:x}}memo.set(key,b);return b};
    let x=go(2**N-1,0,0);if(x.c>=best.points)continue;const g=[],dead=[],points=Math.min(80,x.c);while(x.act){const cs=h.filter((_,i)=>x.act[1]&1<<i);x.act[0]==='dead'?dead.push(...cs):g.push({t:x.act[0],c:cs});x=x.nx}
    best={...best,g,points,spare:dead.filter(c=>wildc(c,w)),dead:dead.filter(c=>!wildc(c,w))}}
  return best;
}
// how many copies of every card a player can still hope for: two packs less what lies open and what the player holds.
// All cards that act as jokers share one entry, because they are worth the same
function unseen(h,w,gone=[]){
  const left=new Map(),key=c=>wildc(c,w)?0:c.r*4+c.s;let wild=10
  for(let r=2;r<15;r++)if(r!==w)for(let s=0;s<4;s++)left.set(r*4+s,2)
  for(const c of[...h,...gone]){const k=key(c);if(!k)wild--;else left.set(k,left.get(k)-1)}
  const out=[];if(wild>0)out.push([{j:1,r:0,s:0},wild])
  for(const[k,n]of left)if(n>0)out.push([{r:k>>2,s:k&3},n])
  return out
}
// what a hand costs on average after one more card: the lower, the better the thirteen cards work together
function promise(h,w,live){let sum=0,all=0;for(const[c,n]of live){sum+=n*solve([...h,c],w,1).cost;all+=n}return all?sum/all:solve(h,w).cost}
// how useful a card looks to the next player, judged by what that player took and threw away in the open
function wanted(c,w,took=[],threw=[]){
  const near=d=>!d||wildc(d,w)?0:d.r===c.r&&d.s!==c.s?1:d.s===c.s&&Math.abs(d.r-c.r)<3?1:0
  return took.reduce((n,d)=>n+near(d),0)*1.5-Math.min(1,threw.reduce((n,d)=>n+near(d),0)*.5)
}
function throwAway(h,w,level='normal',seen={}){ // which card to discard from fourteen. seen: {gone,took,threw}, all of it public
  const s=solve(h,w,1);if(s.valid)return s;const pool=[...s.dead,s.out].filter((c,i,a)=>c&&!wildc(c,w)&&a.indexOf(c)===i);if(!pool.length)return s;
  const live=unseen(h,w,seen.gone),n=(r,s)=>r<1||r>14||r===w?0:live.find(([c])=>!c.j&&c.r===(r===1?14:r)&&c.s===s)?.[1]||0;
  const link=c=>h.reduce((sum,d)=>{ // cards still in the packs that would join this one with a neighbour
    if(d===c||wildc(d,w))return sum
    if(d.r===c.r&&d.s!==c.s)return sum+[0,1,2,3].reduce((a,s)=>a+(s===c.s||s===d.s?0:n(c.r,s)),0)
    if(d.s!==c.s||d.r===c.r)return sum
    const lo=Math.min(c.r,d.r),hi=Math.max(c.r,d.r)
    if(hi===14&&lo<4)return sum+n(5-lo,c.s)
    return sum+(hi-lo===1?n(lo-1,c.s)+n(hi+1,c.s):hi-lo===2?n(lo+1,c.s):0)},0)
  const val=new Map(pool.map(c=>[c,pt(c,w)-link(c)*(level==='easy'?1:2)]));pool.sort((a,b)=>val.get(b)-val.get(a))
  if(level==='easy'){s.out=pool[pool.length>2&&Math.random()<.6?1:0];return s}
  if(level==='hard'&&pool.length>1){ // try the few likely cards, and look one draw ahead with each
    const few=live.filter(([c])=>c.j||pool.some(d=>d.r===c.r||d.s===c.s&&(Math.abs(d.r-c.r)<3||d.r+c.r>13&&Math.min(d.r,c.r)<4))),rest=live.reduce((a,[,k])=>a+k,0)-few.reduce((a,[,k])=>a+k,0)
    let best=1/0;const t0=Date.now();for(const c of pool.slice(0,5)){if(Date.now()-t0>6)break;const hand=h.filter(d=>d!==c),now=solve(hand,w).cost,some=few.reduce((a,[,k])=>a+k,0),x=(promise(hand,w,few)*some+now*rest)/(some+rest)+now*.2+wanted(c,w,seen.took,seen.threw)*1.2;if(x<best){best=x;s.out=c}}
    return s}
  s.out=pool[pool.length>2&&Math.random()<.12?1:0];return s}
function mixCards(d,random=globalThis.K?.rnd){
  for(let i=d.length-1;i>0;i--){
    const j=random?random(i+1):Math.floor(Math.random()*(i+1))
    ;[d[i],d[j]]=[d[j],d[i]]
  }
  return d
}
function pack(sh){let d=[];for(let k=0;k<2;k++)d=d.concat(sh().map(c=>({...c})));d.push({j:1,r:0,s:1},{j:1,r:0,s:0});mixCards(d);d.forEach((c,i)=>c.id=i);return d}
function start(n,sh){const d=pack(sh),P=Array.from({length:n},()=>({h:[],out:false,turns:0,pts:0}));for(let r=0;r<13;r++)for(const p of P)p.h.push(d.pop());let k=d.length-1;while(d[k].j)k--;const jk=d.splice(k,1)[0],open=[d.pop()];return{P,d,open,jk,w:jk.r,turn:0,over:null}}
function draw(G){if(!G.d.length){const t=G.open.pop();G.d=mixCards(G.open);G.open=[t]}return G.d.pop()}
const takeable=G=>{const t=G.open[G.open.length-1];return !!t&&(!wildc(t,G.w)||G.open.length===1&&G.first!==false)};
function botDraw(G,p,level='normal',seen={gone:[...G.open,G.jk]}){ // true: take the open card
  if(!takeable(G))return false;const t=G.open[G.open.length-1],a=solve(p.h,G.w).cost,b=solve([...p.h,t],G.w,1).cost
  if(b===0||wildc(t,G.w))return true
  if(level==='easy')return Math.random()<.32&&b<=a-Math.max(4,pt(t,G.w)*.5)
  if(b>a-2)return false
  return level==='hard'?b<=a-5&&b<promise(p.h,G.w,unseen(p.h,G.w,seen.gone))-1:b<=a-10&&Math.random()<.9
}
/*END*/
const{$,fmt,sleep,snd,rnd}=K,N='rummy',VAL=[1,10,50];
/* One table on several devices, shared with call break. Seat 0 is always whoever holds this device; the host keeps the real seats in t.ids and turns them round for each guest. */
K.share=({name:N,people,opts,max,clock,view,show,tick})=>{
  const CAST=K.CAST,clean=s=>String(s??'').replace(/[<>&"'`]/g,'').trim().slice(0,14)||'Guest',now=()=>performance.now(),man=id=>MP.people.find(p=>p.id===id&&!p.gone);
  const bar=document.createElement('span');bar.className='tclk';bar.innerHTML='<i></i>';bar.setAttribute('aria-hidden','true');
  const t={on:1,host:MP.host,speed:K.SP[opts?.speed]?opts.speed:'normal',ids:[],who:[],seq:0,ev:null,ask:null,q:0,clk:null,next:0,qd:[],chips:0,
    pace:ms=>sleep(ms*K.SP[t.speed]),
    cast(list){t.who=list;return list.slice(1).map(x=>({...x,f:MP.looks[x.face]||MP.looks[0]}))},
    draw(){const c=t.clk,el=c&&clock(c.i);if(!el){bar.remove();return}if(bar.parentNode!==el)el.append(bar);const left=c.end-now();bar.firstChild.style.transform=`scaleX(${Math.max(0,Math.min(1,left/c.tot))})`;bar.classList.toggle('low',left<1e4)},
    // host: a question for one seat. It ends with a good answer, or with the safe move when the clock or the 25 seconds for a lost player run out
    want(i,p,tot,fits,safe){return new Promise(r=>{const n=now(),a=t.ask={i,p,q:++t.q,tot,end:n+tot,hard:n+tot+25e3,off:0,fits,r(v){if(t.ask!==a)return;t.ask=t.clk=null;r(v)},safe};t.beat();t.send()})},
    beat(){const a=t.ask,n=now();if(t.host&&a){const id=t.ids[a.i],m=a.i&&id?man(id):1,was=a.off;
        if(!m)a.off=a.off||n+900;else if(a.i&&!m.here)a.off=a.off||n+25e3;else if(a.off){a.off=0;a.end=Math.min(a.hard,Math.max(a.end,n+15e3))}
        const end=a.off||a.end;t.clk={i:a.i,end,tot:a.tot};if(was!==a.off)t.send();if(n>=end)a.r(a.safe(!m))}
      t.draw();tick?.()},
    out(id){const v=t.ids.indexOf(id);if(v<1||!t.on)return;const n=t.ids.length,rot=i=>i<0?i:(i-v+n)%n,turn=a=>a.map((_,k)=>a[(k+v)%n]),a=t.ask,c=t.clk,e=t.ev;let ev=null;
      if(e){ev={...e,i:rot(e.i??0)};if(e.hide&&e.i!==v)delete ev.c;delete ev.hide}
      return{s:t.seq,e:ev,who:turn(t.who.map((w,i)=>({name:w.name,face:w.face,off:!t.here(i)}))),a:a&&{i:rot(a.i),p:a.p,q:a.q,l:Math.round(c?c.end-now():a.tot),t:a.tot},nx:t.next?Math.round(Math.max(0,t.next-now())):0,...view(v,rot,turn)}},
    here(i){const id=t.ids[i];return!i||!id||!!man(id)?.here},
    send(){if(t.on)MP.state(t.out)},
    say(e){t.seq++;t.ev=e;t.send()},
    act(id,d){const a=t.ask,i=t.ids.indexOf(id);if(!a||i<1||a.i!==i||d?.q!==a.q)return;let v=null;try{v=a.fits(d.v)}catch{}if(v!=null)a.r(v);else if(now()-(t.re||0)>500){t.re=now();t.send()}},
    // host: the gap between rounds, cut short by skip()
    gap(ms){t.next=now()+ms;t.send();return new Promise(r=>{const h=setInterval(()=>{if(!t.on||!t.next||now()>=t.next){clearInterval(h);t.next=0;r()}},100)})},skip(){t.next=0},
    // guest: views are played one after another, with their animation only when nothing was missed
    take(d){if(!d||!t.on)return;d.at=now();t.qd.push(d);if(!t.busy)t.run()},
    async run(){t.busy=1;while(t.on&&t.qd.length){const d=t.qd.shift(),live=d.s===t.seq+1&&t.qd.length<4&&K.view===N&&!document.hidden;t.seq=d.s;t.q=d.a?.q;t.next=d.nx?d.at+d.nx:0;try{await show(d,live?d.e:null)}catch(e){console.error(e)}
        if(t.on){t.clk=d.a&&{i:d.a.i,end:d.at+d.a.l,tot:d.a.t};t.beat()}}t.busy=0},
    move(v){MP.send(null,{q:t.q,v})},
    secs:()=>Math.max(1,Math.ceil((t.next-now())/1000)),
    close(){t.on=0;clearInterval(t.h);bar.remove()}};
  if(t.host){const me=MP.me,k=Math.max(0,people.findIndex(p=>p.id===me)),list=people.map((_,i)=>people[(i+k)%people.length]).slice(0,max),b=opts?.bots,want=Math.min(max,b==='fill'||b===true||b==='true'||b==='yes'?max:list.length+(+b||0)),used=new Set(list.map(p=>p.face)),free=CAST.map((_,i)=>i).sort((a,b)=>used.has(a)-used.has(b));
    t.ids=list.map(p=>p.id);t.who=list.map(p=>({id:p.id,name:clean(p.name),face:p.face||0}));while(t.who.length<want&&free.length){const f=free.shift();t.ids.push(null);t.who.push({name:CAST[f].name,face:f,ai:CAST[f].ai})}}
  t.h=setInterval(t.beat,250);return t};
// a single player hand waits behind a shared table and goes on when that closes
K.hold=()=>{const q=[];return{async wait(busy,n){do{while(busy())await new Promise(r=>q.push(r));await K.active(n)}while(busy())},wake(){q.splice(0).forEach(r=>r())}}};
K.board=(title,rows,more='')=>K.dlg(title,`<ol class="brd">${rows.map(([n,v,me,k])=>`<li class="${me?'brdme':''}"><i>${k}</i><span>${n}</span><b>${v}</b></li>`).join('')}</ol>${more}`);
// the standings dialog: the host goes on from there to another game
K.after=()=>{const b=document.createElement(MP.host?'button':'p');if(MP.host){b.className='cta';b.style.position='static';b.textContent='What next?';b.onclick=()=>MP.over()}else b.textContent='The host can start another game.';$('#gdb').append(b)};
K.shut=()=>{if($('#gd').open&&$('#gdb').querySelector('.brd,.alh,.sheet'))$('#gd').close()};
K.snug=q=>$(q).querySelectorAll('.plate').forEach(e=>{if(e.firstChild.textContent.trim().length>10)e.style.fontSize='11.500px'}); // long names
K.places=(who,val,f)=>who.map((w,i)=>({n:i?w.name:'You',v:val[i],me:!i})).sort((a,b)=>b.v-a.v).map((x,_,a)=>[x.n,f(x.v),x.me,a.filter(y=>y.v>x.v).length+1]);
{const e=document.createElement('style');e.textContent=`.tclk{position:absolute;left:5px;right:5px;bottom:-8px;height:6px;border-radius:4px;background:#0008;overflow:hidden;z-index:2;display:block}.tclk i{display:block;height:100%;border-radius:4px;background:var(--gold);transform-origin:left;transition:transform .25s linear}.tclk.low i{background:#ff6b7f}
.brd{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:7px}.brd li{display:flex;gap:12px;align-items:center;border:2px solid #f0bccf;border-radius:12px;padding:7px 12px;font-size:17px}.brd li.brdme{border-color:var(--rani);background:#ffe3ee}.brd i{font:400 24px/1 var(--show);color:var(--rani);min-width:20px}.brd span{flex:1;overflow:hidden;text-overflow:ellipsis}`;document.head.append(e)}
const V=K.mount(N,`<main class="stage" id="r-stage"><div class="tbl"><div class="cloth">${K.rgl()}</div></div><div id="r-seats"></div>
<div id="r-mid"><button id="r-stock" aria-label="Draw from the stock"></button><button id="r-open" aria-label="Take the open card"></button><div id="r-jk"><div></div><span>Joker</span></div></div><div id="r-msg" role="status" aria-live="polite"></div><div id="r-win"></div><div id="r-hand"></div></main>
<footer><div id="r-clk" hidden></div><p class="status" id="r-status"></p><div class="acts"><button id="r-drop">Drop<span></span></button><button id="r-sort">Sort by suit</button><button id="r-disc" class="white">Discard</button><button id="r-dec" class="gold">Declare<span>you can win</span></button><button id="r-all" hidden>All hands</button><button id="r-stop" hidden>Finish the game</button><button id="r-next" class="gold" hidden>Deal next round</button></div></footer>`,`
#v-rummy .cloth{background:radial-gradient(ellipse at 50% 35%,#8438a6,#6b2a86 55%,#43165a)}#v-rummy .cloth::after{border-color:#e0a9f5}#v-rummy .rgl{opacity:.25}#v-rummy .tbl{inset:11% 4% 20%}
#v-rummy .seat{top:15%}#v-rummy .n1 .s1{left:50%}#v-rummy .n2 .s1{left:26%}#v-rummy .n2 .s2{left:74%}#v-rummy .n3 .s1{left:16%}#v-rummy .n3 .s2{left:50%}#v-rummy .n3 .s3{left:84%}
#v-rummy .minis{--w:22px;display:none}#r-clk{position:relative;height:6px;max-width:420px;margin:0 auto 5px}#r-clk .tclk{bottom:0}
#r-mid{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);display:flex;gap:16px;align-items:center;--w:clamp(48px,11.500cqmin,84px);z-index:4}
#r-mid button{background:none;padding:0;min-height:0;border-radius:9px;width:var(--w);height:calc(var(--w)*1.4);transition:transform .2s}#r-mid button.go{animation:bob 1s infinite;box-shadow:0 0 0 4px var(--gold)}#r-mid button:not(:disabled):hover{transform:translateY(-6px)}
#r-jk{text-align:center;font-weight:800;font-size:14px;--w:clamp(36px,8cqmin,60px)}
#r-msg{position:absolute;left:50%;top:57%;transform:translate(-50%,-50%);width:88%;text-align:center;font-weight:600;z-index:3}
#r-hand{position:absolute;left:0;right:0;bottom:2px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;z-index:5;--w:clamp(46px,11.500cqmin,86px);padding:0 4px}
.grp{display:flex;flex-direction:column;align-items:center}.grp>div{display:flex}.grp .card+.card{margin-left:calc(var(--w)*-.42)}.grp>span{font-weight:800;font-size:13px;line-height:18px;border-radius:7px;padding:0 8px;background:#0004;margin-bottom:3px;white-space:nowrap;animation:pop .4s}.grp.pure>span{background:var(--gold);color:var(--ink)}.grp.seq>span{background:#7fd6cf;color:var(--ink)}.grp.set>span{background:#ff9fc1;color:var(--ink)}
#r-hand .card{cursor:pointer;transition:translate .18s cubic-bezier(.2,1.7,.4,1)}#r-hand .card:hover{translate:0 -6px}#r-hand .card.sel{translate:0 -13px}#r-hand .card.sel .fc{outline:4px solid var(--gold)}#r-hand .card.new .fc{box-shadow:0 0 0 3px #7fd6cf}
#r-win{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;width:92%;--w:clamp(34px,7.500cqmin,56px);z-index:5}
#v-rummy .seat.off .av{filter:grayscale(1);opacity:.6}.alh{display:flex;flex-wrap:wrap;gap:6px 10px;--w:36px}
.jf{display:grid;place-items:center;height:100%;font:400 calc(var(--w)*.28)/1 var(--show);color:var(--rani);text-align:center}
#r-hand .jk,#r-win .jk,.alh .jk{right:auto;left:9%;top:auto;bottom:7%}
@media(min-width:1000px) and (min-height:541px){#v-rummy .acts #r-disc:not([hidden]){grid-column:1/-1}#r-hand{--w:clamp(80px,14.500cqmin,122px);gap:8px 20px;bottom:10px}#r-mid{--w:clamp(76px,14cqmin,112px);gap:24px;top:37%}#r-jk{--w:clamp(58px,10.500cqmin,84px);font-size:16px}#r-msg{font-size:19px;top:55%}#r-win{--w:clamp(56px,10cqmin,78px)}#v-rummy .plate{font-size:17px}#v-rummy .seat{width:clamp(110px,19cqmin,150px)}.grp>span{font-size:15px;line-height:22px}#v-rummy .tbl{inset:9% 4% 25%}}
@media(max-width:620px){#r-hand{--w:min(13.500cqw,58px);gap:4px 9px}#v-rummy .tbl{inset:11% 2% 30%}#r-mid{top:34%}#r-msg{top:49%;font-size:15px}#r-win{top:33%}#r-stage:has(#r-win:not(:empty)) #r-msg{top:54%}#v-rummy .acts{min-height:0}#v-rummy .acts button{flex-basis:0!important;padding:4px;font-size:15px}}`);
const table=K.hold();let mt=null,old=null,uid=0; // mt: the shared table, if one is on; old: the single player table behind it
const purse={get v(){return mt?mt.chips:K.S.chips},set v(x){if(mt)mt.chips=x;else K.S.chips=x}};
V.classList.add('rail'); // on a laptop the buttons stand beside the table
let G=null,B=[],val=10,sel=null,fresh=null,phase='idle',run=0,give=null,byMeld=true,log=[];
const seat=i=>$(`#r-seats .s${i}`),note=t=>{log.push(t);$('#r-msg').textContent=t},pause=async ms=>{if(mt)return mt.pace(ms);await sleep(ms*K.SP[K.S.speed]*(G?.P[0].out?.5:1));await table.wait(()=>mt,N)};
const nm=c=>c.j?'joker':K.R(c.r)+' of '+K.SN[c.s];
function mk(c,o={}){const d=document.createElement('div');d.innerHTML=c?c.j?'<div class="card up"><div><div class="bk"></div><div class="fc"><div class="jf">Joker</div><i class="jk"></i></div></div></div>':K.cardHTML(c,G&&c.r===G.w):K.cardHTML();const e=d.firstChild;if(c&&o.btn){e.tabIndex=0;e.setAttribute('role','button');e.setAttribute('aria-label',nm(c));e.dataset.id=c.id}return e}
const T={pure:'Pure sequence',seq:'Sequence',set:'Set'};
function groups(box,s,o){box.innerHTML='';const add=(t,cs,cls)=>{const g=document.createElement('div');g.className='grp '+cls;g.innerHTML=`<span>${t}</span><div></div>`;cs.forEach(c=>{const e=mk(c,o);if(o?.btn){if(c===sel)e.classList.add('sel');if(c===fresh)e.classList.add('new')}g.lastChild.append(e)});box.append(g)};
  const g=s.g.map(x=>({...x,c:sortedMeld(x.c,x.t,G?.w)}));if(s.spare.length&&g.length){const t=g.filter(x=>x.t!=='pure')[0]||g[g.length-1];t.c.push(...s.spare)}else if(s.spare.length)s.dead=[...s.dead,...s.spare];
  g.sort((a,b)=>['pure','seq','set'].indexOf(a.t)-['pure','seq','set'].indexOf(b.t)).forEach(x=>add(T[x.t],x.c,x.t));
  const d=s.dead.slice().sort((a,b)=>a.s-b.s||a.r-b.r);if(d.length)add(o?.btn?`Unmatched, ${s.points} points`:'Unmatched',d,'')}
let now=null;const ended=()=>mt.over?'The game is over.':mt.next?`Next round in ${mt.secs()}.`:'';
function render(){
  if(K.view===N)K.info(`${fmt(val)} ${val===1?'chip':'chips'} a point${mt?.round?', round '+mt.round:''}, you have ${fmt(purse.v)}`);const my=phase==='draw'||phase==='disc',me=G?.P[0];
  B.forEach((b,i)=>{const e=seat(i+1),p=G?.P[i+1],t=e.querySelector('.tag');FX.num(e.querySelector('.plate b'),b.chips,fmt);e.classList.toggle('turn',!!G&&!G.over&&G.turn===i+1&&phase==='bot');e.classList.toggle('packed',!!p?.out);e.classList.toggle('win',G?.over?.w===i+1);
    t.hidden=!p||!p.out&&!G.over;if(p){t.textContent=p.out?'Dropped':G.over?G.over.w===i+1?'Winner':p.pts+' points':'13 cards';t.className='tag'+(p.out?' out':' seen')}if(mt){e.classList.toggle('off',!!b.off);if(b.off&&!G?.over){t.hidden=false;t.textContent='Away';t.className='tag out'}}e.querySelector('.dl').hidden=true});
  const stk=$('#r-stock'),op=$('#r-open');if(G){if(!stk.firstChild)stk.append(mk());const t=G.open[G.open.length-1],k=t?t.id+':'+t.r+':'+t.s:'';if(op.dataset.k!==k){op.dataset.k=k;op.innerHTML='';if(t){op.append(mk(t));FX.pop(op)}}op.setAttribute('aria-label',t?'Take the open card, '+nm(t):'Open pile');
    const j=$('#r-jk div');const jk=G.jk.id+':'+G.jk.r+':'+G.jk.s;if(j.dataset.k!==jk){j.dataset.k=jk;j.innerHTML='';j.append(mk(G.jk))}}
  $('#r-mid').style.visibility=G&&!G.over?'':'hidden';stk.disabled=phase!=='draw';op.disabled=phase!=='draw'||!takeable(G);stk.classList.toggle('go',phase==='draw');op.classList.toggle('go',phase==='draw'&&takeable(G));
  if(me){now=me.h.length===14?solve(me.h,G.w,1):least(me.h,G.w);const s={...now};if(me.h.length===14&&s.out){s.dead=[...s.dead,s.out]}
    if(byMeld)groups($('#r-hand'),s,{btn:1});else{const by=[0,1,2,3].map(x=>me.h.filter(c=>!c.j&&c.s===x).sort((a,b)=>a.r-b.r));by.push(me.h.filter(c=>c.j));const box=$('#r-hand');box.innerHTML='';by.forEach((cs,i)=>{if(!cs.length)return;const g=document.createElement('div');g.className='grp';g.innerHTML=`<span>${i<4?K.SN[i][0].toUpperCase()+K.SN[i].slice(1):'Jokers'}</span><div></div>`;cs.forEach(c=>{const e=mk(c,{btn:1});if(c===sel)e.classList.add('sel');if(c===fresh)e.classList.add('new');g.lastChild.append(e)});box.append(g)})}
    $('#r-hand').style.opacity=me.out?.45:1}
  else $('#r-hand').innerHTML='';
  const end=phase==='end'||phase==='idle';$('#r-next').hidden=!end;$('#r-next').textContent=B.length?'Deal next round':'Choose a table';for(const i of['#r-drop','#r-sort','#r-disc','#r-dec'])$(i).hidden=end;
  $('#r-all').hidden=!(mt&&phase==='end'&&G?.over&&!G.over.walk);const gap=mt?.host&&phase==='end'&&mt.next;$('#r-stop').hidden=!gap;$('#r-clk').hidden=!mt;if(mt){$('#r-next').hidden=!gap&&!(mt.host&&mt.over);if(mt.over)$('#r-next').textContent='What next?'}
  const can=phase==='disc'&&now?.valid;$('#r-dec').hidden=end||!can;$('#r-disc').disabled=phase!=='disc'||!sel;$('#r-drop').disabled=phase!=='draw';$('#r-drop span').textContent=me?`costs ${(me.turns?40:20)} points`:'';$('#r-sort').textContent=byMeld?'Sort by suit':'Sort by groups';$('#r-sort').disabled=!me;
  $('#r-status').textContent=(mt&&end?ended():phase==='draw'?'Your turn. Draw from the stock or take the open card.':phase==='disc'?can?'Your hand is complete. Declare to win!':sel?`Discard the ${nm(sel)}?`:'Tap a card to throw away.':phase==='bot'&&me?.out?'You dropped. Watching the rest.':phase==='bot'?G.turn?`Waiting for ${B[G.turn-1].name}.`:'':phase==='idle'?'Pick a table to start.':'');
}
const ask=p=>mt?want(0,p):new Promise(r=>{phase=p;give=v=>{give=null;phase='wait';r(v)};if(p==='draw')snd.turn();render()});
$('#r-stock').onclick=()=>phase==='draw'&&give('stock');$('#r-open').onclick=()=>phase==='draw'&&takeable(G)&&give('open');$('#r-drop').onclick=()=>phase==='draw'&&give('drop');
$('#r-sort').onclick=()=>{byMeld=!byMeld;snd.card();render();FX.rise($('#r-hand').children,40,14)};
const pickCard=e=>{const el=e.target.closest('.card');if(!el||phase!=='disc')return;const c=G.P[0].h.find(x=>x.id===+el.dataset.id);sel=sel===c?null:c;snd.chip();render()};
$('#r-hand').addEventListener('click',pickCard);$('#r-hand').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickCard(e)}});
$('#r-disc').onclick=()=>phase==='disc'&&sel&&give(['throw',sel]);$('#r-dec').onclick=()=>phase==='disc'&&now.valid&&give(['declare',now.out]);$('#r-next').onclick=()=>mt?mt.over?MP.over():mt.skip():B.length?phase==='end'&&round():setup();
const go=async(a,b)=>{const t=mt;await K.fly('dealt',a,b,320,0,$('#r-stage'));if(!t&&mt)await table.wait(()=>mt,N)};
const dealt=()=>{note('Dealing thirteen cards each.');render();K.round?.($('#r-stage'),[...B.map((_,i)=>seat(i+1).querySelector('.av')),$('#r-hand')]);FX.rise($('#r-hand').querySelectorAll('.card'),38,60);if(!K.still)for(let k=0;k<6;k++)setTimeout(snd.card,k*90)};
async function round(){
  const me=run=++uid,t=mt;if(!t){if(K.S.chips<80*val){setup();return}B.forEach(b=>{if(b.chips<80*val)b.chips=val*(400+rnd(400))})}$('#r-win').innerHTML='';log=[];sel=fresh=null;
  const keep=G?.next??rnd(B.length+1);G=start(B.length+1,K.shuffle);G.turn=keep;phase='deal';if(t){t.round++;relabel(G)}else{K.S.rm.n=(K.S.rm.n||0)+1;K.save()}t?.say({k:'deal'});dealt();await pause(900);
  while(!G.over){if(me!==run)return;const i=G.turn,p=G.P[i];
    if(p.out){G.turn=(i+1)%G.P.length;continue}
    if(!i){const d=await ask('draw');if(me!==run)return;
      if(d==='drop'){p.out=true;p.pts=p.turns?40:20;t?.say({k:'drop',i});note(`You drop for ${p.pts} points.`);snd.pack()}
      else{fresh=d==='open'?G.open.pop():draw(G);G.first=false;if(d==='open')(p.took??=[]).push(fresh);snd.card();p.h.push(fresh);t?.say({k:'draw',i,o:+(d==='open'),c:pub(fresh),hide:d!=='open'});await go($(d==='open'?'#r-open':'#r-stock'),$('#r-hand'));note(d==='open'?`You take the ${nm(fresh)}.`:`You draw the ${nm(fresh)}.`);const[k,c]=await ask('disc');if(me!==run)return;p.h.splice(p.h.indexOf(c),1);(p.threw??=[]).push(c);G.open.push(c);sel=fresh=null;snd.card();if(k==='declare')G.over={w:0};else{t?.say({k:'throw',i,c:pub(c)});note(`You throw the ${nm(c)}.`)}}}
    else{phase='bot';render();const a=B[i-1],first=!p.turns;let d;if(a.id)d=await want(i,'draw');else await pause(700+Math.random()*500);if(me!==run)return;
      const nx=G.P.map((_,k)=>(i+k)%G.P.length).find((k,z)=>z&&!G.P[k].out),lv=K.botLevel(mt?MP.opts:K.S.rm),seen=()=>({gone:[...G.open.filter(Boolean),G.jk],took:G.P[nx]?.took,threw:G.P[nx]?.threw});if(!a.id){const c0=first?solve(p.h,G.w).cost:0;if(first&&c0>104+a.ai.tight*8&&Math.random()<.5||p.turns>6&&solve(p.h,G.w).cost>80&&Math.random()<.06)d='drop'}
      if(d==='drop'){p.out=true;p.pts=first?20:40;t?.say({k:'drop',i});K.say(seat(i),'Drop');note(`${a.name} drops for ${p.pts} points.`);snd.pack()}
      else{const o=d?d==='open':botDraw(G,p,lv,seen()),c=o?G.open.pop():draw(G);G.first=false;if(o)(p.took??=[]).push(c);p.h.push(c);t?.say({k:'draw',i,o:+o,c:pub(c),hide:!o});snd.card();K.say(seat(i),o?'Takes it':'Draws');if(o)note(`${a.name} takes the ${nm(c)}.`);render();await go($(o?'#r-open':'#r-stock'),seat(i).querySelector('.av'));if(!a.id)await pause(450);if(me!==run)return;
        let s;if(a.id){const[k,x]=await want(i,'disc');if(me!==run)return;s={out:x,valid:k==='declare'}}else s=throwAway(p.h,G.w,lv,seen());
        p.h.splice(p.h.indexOf(s.out),1);(p.threw??=[]).push(s.out);if(t){G.open.push(s.out);if(!s.valid)t.say({k:'throw',i,c:pub(s.out)})}await go(seat(i).querySelector('.av'),$('#r-open'));if(me!==run)return;if(!t)G.open.push(s.out);snd.card();if(s.valid)G.over={w:i};else note(`${a.name} throws the ${nm(s.out)}.`)}}
    p.turns++;const L=G.P.map((q,k)=>k).filter(k=>!G.P[k].out);if(!G.over&&L.length===1)G.over={w:L[0],walk:1};
    if(!G.over){do G.turn=(G.turn+1)%G.P.length;while(G.P[G.turn].out);render();await pause(220)}}
  if(me!==run)return;const w=G.over.w;G.next=w;phase='wait';let pot=0;
  G.P.forEach((p,i)=>{if(i===w)return;if(!p.out)p.pts=Math.max(2,least(p.h,G.w).points);let x=p.pts*val;if(!i&&!t){x=Math.min(x,Math.max(0,K.S.chips));G.paid=x}pot+=x;if(i)B[i-1].chips-=x;else purse.v-=x});if(w)B[w-1].chips+=pot;else purse.v+=pot;G.over.pot=pot;
  if(t)t.say({k:'end',i:w});else{K.daily?.beforeScore();const s=K.S.rm,net=w?-G.paid:pot;if(!w){s.w=(s.w||0)+1;s.big=Math.max(s.big||0,pot)}s.net=(s.net||0)+net;K.save()}
  if(!await result(()=>me===run))return;phase='end';render();return true;
}
const laid=()=>{$('#r-win').innerHTML='';if(G?.over&&!G.over.walk)groups($('#r-win'),solve(G.P[G.over.w].h,G.w),{})};
async function result(ok){const{w,pot}=G.over,net=w?-(G.paid??G.P[0].pts*val):pot;
  render();laid();FX.rise($('#r-win').children,130,50);snd.card();
  note(G.over.walk?`Everyone else dropped. ${w?B[w-1].name+' wins':'You win'} ${fmt(pot)}.`:`${w?B[w-1].name+' declares and wins':'You declare and win'} ${fmt(pot)}.`);await pause(800);if(!ok())return;
  K.over(N,!w);if(K.view!==N)return true;
  if(!w){snd.win();FX.win(pot,val*25,$('#r-win').children.length?$('#r-win'):$('#r-hand'))}else{snd.lose();FX.burst(seat(w).querySelector('.av'),24);FX.shake($('#r-hand'),5);FX.floaty($('#r-hand'),`${G.P[0].pts} points, -${fmt(-net)}`,false)}return true}
const sit=()=>{$('#r-stage').className='stage n'+B.length;$('#r-seats').innerHTML=B.map((p,i)=>K.seat(p,i+1)).join('');if(mt)K.snug('#r-seats')};
/* shared table */
const pub=c=>c&&{r:c.r,s:c.s,...c.j&&{j:1}},mine=c=>({id:c.id,...pub(c)});
function relabel(G){const all=[...G.P.flatMap(p=>p.h),...G.d,...G.open,G.jk],n=mixCards(all.map((_,i)=>i));all.forEach((c,i)=>c.id=n[i])} // the dealt order must not show in the ids a guest gets
function view(v,rot,turn){const o=G.over,n=G.open.length;return{val,rd:mt.round,ph:phase==='deal'?'deal':mt.over?'over':o?'end':'play',jk:pub(G.jk),op:{n,c:pub(G.open[n-1])},fst:G.first!==false,tn:rot(G.turn),h:G.P[v].h.map(mine),
  P:turn(G.P.map((p,i)=>({o:p.out,p:p.out||o?p.pts:0,t:p.turns,c:i?B[i-1].chips:mt.chips}))),over:o&&o.pot!=null&&{w:rot(o.w),walk:o.walk,pot:o.pot},sh:o&&!o.walk&&o.pot!=null?turn(G.P.map(p=>p.out?null:p.h.map(pub))):null}}
const fits=(p,i)=>v=>{const P=G.P[i];if(p==='draw')return v==='stock'||v==='drop'||v==='open'&&takeable(G)?v:null;if(v?.k==='throw'){const c=P.h.find(c=>c.id===v.c);return c?['throw',c]:null}if(v?.k==='declare'){const s=solve(P.h,G.w,1);return s.valid?['declare',s.out]:null}return null};
function want(i,p){const t=mt,P=G.P[i],left=t.due?t.due-performance.now():0,ms=p==='draw'?6e4:Math.max(2e4,left),x=t.want(i,p,ms,fits(p,i),gone=>p==='draw'?gone?'drop':'stock':['throw',P.h[P.h.length-1]]);if(p==='draw')t.due=performance.now()+6e4;
  if(!i){phase=p;give=v=>t.ask?.i===0&&t.ask.r(v);if(p==='draw')snd.turn()}render();return x.then(v=>{if(!i&&t.on){give=null;phase='wait'}return v})}
function put(d){const t=mt,sig=JSON.stringify(d.who.map(w=>[w.name,w.face]));val=d.val;t.round=d.rd;t.chips=d.P[0].c;const ch=B.map(b=>b.chips);if(t.sig!==sig){t.sig=sig;B=t.cast(d.who);sit()}B.forEach((b,i)=>{b.chips=d.P[i+1].c;b.off=d.who[i+1].off});
  G={P:d.P.map((p,i)=>({h:i?d.sh?.[i]||[]:d.h,out:p.o,pts:p.p,turns:p.t})),open:d.op.n?[...Array(d.op.n-1).fill(null),{...d.op.c,id:'o'+d.op.n}]:[],jk:{...d.jk,id:'j'+d.rd},w:d.jk.r,first:d.fst,turn:d.tn,over:d.over};
  const h=d.h,my=d.a?.i===0;sel=sel&&h.find(c=>c.id===sel.id)||null;fresh=h.length===14?h[13]:null;t.over=d.ph==='over';const p=d.over?'end':my?d.a.p:d.ph==='deal'?'deal':'bot';
  if(my&&t.asked!==d.a.q){t.asked=d.a.q;if(p==='draw')snd.turn()}phase=p;give=my?v=>{give=null;phase='wait';t.move(typeof v==='string'?v:{k:v[0],c:v[1]?.id});render()}:null}
async function show(d,e){const t=mt,ok=()=>t===mt,i=e?.i,a=()=>B[i-1];
  if(d.rd!==t.round){$('#r-win').innerHTML='';log=[];sel=null;K.shut()}
  if(e?.k==='draw'&&!i){snd.card();$('#r-stock').disabled=true;await go($(e.o?'#r-open':'#r-stock'),$('#r-hand'));if(!ok())return}
  if(e?.k==='throw'&&i){await go(seat(i).querySelector('.av'),$('#r-open'));if(!ok())return}
  put(d);if(!e){render();if(d.over&&!$('#r-win').children.length)laid();if(d.ph==='over')final();return}
  if(e.k==='deal')dealt();else if(e.k==='end'){phase='wait';await result(ok);if(ok()){phase='end';render()}}
  else{if(e.k==='drop'){if(i)K.say(seat(i),'Drop');note(`${i?a().name+' drops':'You drop'} for ${G.P[i].pts} points.`);snd.pack()}
    if(e.k==='draw'){if(i){snd.card();K.say(seat(i),e.o?'Takes it':'Draws')}if(!i)note(`You ${e.o?'take':'draw'} the ${nm(e.c)}.`);else if(e.o)note(`${a().name} takes the ${nm(e.c)}.`)}
    if(e.k==='throw'){snd.card();note(`${i?a().name+' throws':'You throw'} the ${nm(e.c)}.`)}render();if(e.k==='draw'&&i)await go($(e.o?'#r-open':'#r-stock'),seat(i).querySelector('.av'))}}
async function host(t){while(t.on){if(!await round())return;if([t.chips,...B.map(b=>b.chips)].some(c=>c<80*val)){t.next=0;await t.pace(3500);break}const g=t.gap(11e3);render();await g;K.shut();if(t.stop)break}if(!t.on)return;t.over=1;t.send();render();final()}
const places=()=>K.places(mt.who,[mt.chips,...B.map(b=>b.chips)],fmt);
function final(){const t=mt;if(t.shown||K.view!==N)return;t.shown=1;const p=places();K.board('Final standings',p,`<p>${t.round} ${t.round===1?'round':'rounds'} at ${fmt(val)} a point. Table chips only, your own wallet is unchanged.</p>`);if(p.find(x=>x[2])?.[3]===1){snd.win();FX.petals(70);FX.fireworks(5)}K.after()}
function hands(){const b=K.dlg('All hands',G.P.map((p,i)=>`<h3>${i?B[i-1].name:'You'}: ${p.out?'dropped, '+p.pts+' points':i===G.over.w?'won '+fmt(G.over.pot):p.pts+' points'}</h3><div class="alh"></div>`).join(''));[...b.querySelectorAll('.alh')].forEach((e,i)=>{if(!G.P[i].out)groups(e,least(G.P[i].h,G.w),{})})}
$('#r-all').onclick=()=>mt&&G?.over&&hands();$('#r-stop').onclick=()=>{if(mt?.host&&phase==='end'){mt.stop=1;mt.skip()}};
const closed=()=>{if(!mt)return;mt.close();mt=null;run=++uid;if(old){({G,B,val,sel,fresh,phase,run,give,byMeld,log}=old);old=null}sit();laid();$('#r-msg').textContent=log[log.length-1]||'';$('#r-open').dataset.k='';render();table.wake()};
window.MP?.register?.(N,{min:2,max:4,options:[{key:'val',label:'Value of a point',list:VAL.map(v=>[v,fmt(v)+(v===1?' chip':' chips'),`up to ${fmt(80*v)} a round`]),def:10},{key:'stack',label:'Starting chips',list:[[160,'160 points','a short game'],[300,'300 points','the usual'],[800,'800 points','a long evening']],def:300}],
  start(people,opts){if($('#gd').open)$('#gd').close();if(mt)mt.close();else old={G,B,val,sel,fresh,phase,run,give,byMeld,log};run=++uid;G=null;B=[];sel=fresh=give=null;log=[];byMeld=true;phase='deal';$('#r-seats').innerHTML=$('#r-win').innerHTML=$('#r-msg').textContent='';
    const t=mt=K.share({name:N,people,opts,max:4,view,show,clock:i=>i?seat(i)?.querySelector('.plate'):$('#r-clk'),tick(){if(phase==='end'&&mt===t)$('#r-status').textContent=`${fmt(t.chips)} chips. `+ended();if(t.host)B.forEach((b,i)=>{const o=!t.here(i+1);if(b.off!==o){b.off=o;render()}})}});t.round=0;render();
    if(t.host){val=+opts.val||10;t.chips=val*(+opts.stack||300);B=t.cast(t.who);B.forEach(b=>b.chips=t.chips);sit();host(t)}},
  view(d){mt?.take(d)},act(id,d){mt?.act(id,d)},left(){mt?.beat()},back(){mt?.beat();mt?.send()},stop:closed});
const shared=()=>{if(!mt)return;if(!G)return true;K.board(mt.over?'Final standings':'Standings',places(),`<p>Round ${mt.round}, ${fmt(val)} a point. Table chips only, your own wallet is unchanged.</p>`);return true};
function setup(){if(shared())return;const c=K.S.rm,ch=K.S.chips,o=VAL.map(v=>[v,fmt(v)+(v===1?' chip':' chips'),`up to ${fmt(80*v)} a round`,ch<80*v]);let pick=VAL.includes(c.val)?c.val:10;if(ch<80*pick)pick=1;const mid=G&&!G.over;
  const b=K.dlg('Rummy',`${K.wallet()}<form><fieldset><legend>Value of a point</legend>${K.opts('val',o,pick)}</fieldset><fieldset><legend>Opponents</legend>${K.opts('opp',[[1,'One'],[2,'Two'],[3,'Three']],c.opp||2)}</fieldset>${K.botSettings(K.S.rm)}
${K.speeds()}<button class="cta" ${ch<80?'disabled style="opacity:.5"':''}>Sit down and play</button>${mid?`<p style="margin:12px 0 0">A new table drops this round and costs you ${G.P[0].out?G.P[0].pts:G.P[0].turns?40:20} points.</p>`:''}</form>`);K.wire(b,setup);
  b.querySelector('form').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);if(G&&!G.over){const x=Math.min(K.S.chips,(G.P[0].out?G.P[0].pts:G.P[0].turns?40:20)*val);K.S.chips-=x;c.net=(c.net||0)-x}if(K.S.chips<80*+d.get('val')){K.save();return setup()}c.val=val=+d.get('val');c.opp=+d.get('opp');K.S.rm.level=d.get('level');K.S.speed=d.get('speed');K.save();$('#gd').close();run=++uid;give=null;G=null;
    B=K.cast(c.opp).map(x=>({...x,chips:val*(400+rnd(400))}));sit();round()}}
K.games.rummy={title:'Rummy',setup,show(){render();if(mt?.over)final();if(!mt&&!window.MP?.on&&!B.length)setup()},reset(){if(mt){old=null;return}run=++uid;give=null;G=null;B=[];$('#r-seats').innerHTML='';$('#r-win').innerHTML='';phase='idle';render()},keys:{d:'#r-stock',o:'#r-open',t:'#r-disc',w:'#r-dec',n:'#r-next'},
  stats(){if(shared())return;const s=K.S.rm;K.dlg('Rummy stats',K.grid([['Rounds played',fmt(s.n||0)],['Rounds won',fmt(s.w||0)],['Win rate',(s.n?Math.round((s.w||0)/s.n*100):0)+'%'],['Best round',fmt(s.big||0)],['Net chips',(s.net<0?'-':'')+fmt(Math.abs(s.net||0))]])+`<h3>This round</h3><ul id="log">${log.map(t=>`<li>${t}</li>`).join('')||'<li>No round dealt yet.</li>'}</ul>`)},
  rules(){const ex=[['Pure sequence','three or more in a row, one suit, no joker',[[5,1],[6,1],[7,1]]],['Sequence','same, but jokers may fill gaps',[[9,0],[10,0],[11,0]]],['Set','three or four of a rank, all different suits',[[12,0],[12,1],[12,3]]]];
    K.dlg('Indian rummy',`<p>Get your thirteen cards into groups before anyone else. You need at least two sequences, and one of them must be pure.</p>${ex.map(([a,b,c])=>`<div class="rank"><span>${c.map(([r,s])=>K.cardHTML({r,s})).join('')}</span><div><b>${a}</b><br>${b}</div></div>`).join('')}<ul><li>On your turn, draw from the stock or take the open card, then throw one card away.</li><li>Your hand is grouped for you as you play. When it is complete, Declare appears.</li><li>Each round one rank is turned up as the joker. Those cards and the two printed jokers can stand in for any card.</li><li>Once play has started you can't take a joker from the open pile.</li><li>The others pay the winner for unmatched cards: face cards, aces and tens count 10, the rest their number, jokers nothing. The most you can lose is 80.</li><li>Without a pure sequence every card counts. Without a second sequence only the pure ones are safe. Otherwise the least you lose is 2.</li><li>Drop before your first turn for 20 points, or later for 40.</li></ul><h3>Keyboard</h3><p>D draw, O take the open card, T discard, W declare, N next round.</p>`)}};
})();
