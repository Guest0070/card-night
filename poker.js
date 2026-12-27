(()=>{
/*ENGINE*/
const cnt=new Uint8Array(16),sm=[0,0,0,0];
const run5=m=>{if(m&1<<14)m|=2;for(let h=14;h>4;h--)if((m>>(h-4)&31)===31)return h;return 0};
const top=(m,n,skip=0)=>{const o=[];for(let r=14;r>1&&o.length<n;r--)if(m&1<<r&&!(skip&1<<r))o.push(r);return o};
const pk=(c,a)=>{let x=c;for(let i=0;i<5;i++)x=x*16+(a[i]||0);return x};
const bits=m=>{let n=0;while(m){m&=m-1;n++}return n};
function ev(cs){ // best five of five to seven cards, higher is better
  cnt.fill(0);sm[0]=sm[1]=sm[2]=sm[3]=0;let m=0;
  for(const c of cs){cnt[c.r]++;sm[c.s]|=1<<c.r;m|=1<<c.r}
  let fl=0;for(let s=0;s<4;s++)if(bits(sm[s])>4)fl=sm[s];
  if(fl){const h=run5(fl);if(h)return pk(8,[h])}
  let q=0,t=0,p=0,p2=0;
  for(let r=14;r>1;r--){const n=cnt[r];if(n===4)q=q||r;else if(n===3){if(!t)t=r;else if(!p)p=r;else if(!p2)p2=r}else if(n===2){if(!p)p=r;else if(!p2)p2=r}}
  if(q)return pk(7,[q,...top(m,1,1<<q)]);
  if(t){let f=0;for(let r=14;r>1;r--)if(r!==t&&cnt[r]>1){f=r;break}if(f)return pk(6,[t,f])}
  if(fl)return pk(5,top(fl,5));
  const h=run5(m);if(h)return pk(4,[h]);
  if(t)return pk(3,[t,...top(m,2,1<<t)]);
  if(p2)return pk(2,[p,p2,...top(m,1,1<<p|1<<p2)]);
  if(p)return pk(1,[p,...top(m,3,1<<p)]);
  return pk(0,top(m,5));
}
const W=r=>({14:'aces',13:'kings',12:'queens',11:'jacks',10:'tens',9:'nines',8:'eights',7:'sevens',6:'sixes',5:'fives',4:'fours',3:'threes',2:'twos'}[r]);
const W1=r=>W(r)==='sixes'?'six':W(r).slice(0,-1);
function tell(x){const a=[];for(let i=0;i<5;i++){a.unshift(x%16);x=Math.floor(x/16)}
  return[`${W1(a[0])} high`,`pair of ${W(a[0])}`,`two pair, ${W(a[0])} and ${W(a[1])}`,`three ${W(a[0])}`,`straight to the ${W1(a[0])}`,`flush, ${W1(a[0])} high`,`full house, ${W(a[0])} over ${W(a[1])}`,`four ${W(a[0])}`,a[0]===14?'royal flush':`straight flush to the ${W1(a[0])}`][x]}
const alive=G=>G.P.filter(p=>!p.folded);
const potOf=G=>G.P.reduce((a,p)=>a+p.put,0);
function put(p,x){x=Math.min(x,p.chips);p.chips-=x;p.bet+=x;p.put+=x;if(!p.chips)p.allin=true;return x}
function needs(G,p){
  if(p.folded||p.allin)return false;
  if(p.bet<G.cur)return G.P.some(q=>q!==p&&!q.folded&&(!q.allin||q.bet>p.bet)); // a blind posted short can leave nothing to match
  return !p.acted&&G.P.some(q=>q!==p&&!q.folded&&!q.allin);
}
function seek(G,i){const n=G.P.length;G.turn=-1;for(let k=1;k<=n;k++){const j=(i+k)%n;if(needs(G,G.P[j])){G.turn=j;return}}}
function open(P,dealer,sb,bb,deck){
  const n=P.length,d=deck.slice();
  for(const p of P)Object.assign(p,{cards:p.out?null:[],bet:0,put:0,folded:!!p.out,allin:false,acted:false,show:false,won:0,rng:1,read:0});
  for(let round=0;round<2;round++)for(let j=1;j<=n;j++){
    const p=P[(dealer+j)%n]
    if(!p.out)p.cards.push(d.pop())
  }
  for(const p of P)if(p.cards)p.cards.sort((a,b)=>b.r-a.r||a.s-b.s)
  const nx=i=>{do i=(i+1)%n;while(P[i].out);return i},s=P.filter(p=>!p.out).length===2?dealer:nx(dealer),b=nx(s),G= // p.out: sits this hand out (shared tables only)
   {P,dealer,sb,bb,s,b,d,board:[],street:0,cur:bb,minR:bb,raises:1,over:null,turn:-1};
  put(P[s],sb);put(P[b],bb);seek(G,b);return G;
}
function can(G,i){
  const p=G.P[i],call=Math.min(G.cur-p.bet,p.chips),max=p.bet+p.chips;
  return{call,max,min:Math.min(G.cur+G.minR,max),raise:!p.acted&&max>G.cur&&G.P.some(q=>q!==p&&!q.folded&&!q.allin)};
}
function go(G,i,m,to){
  if(G.over||G.turn!==i)throw Error('turn');const p=G.P[i],c=can(G,i);let x=0;
  if(m==='fold'){p.folded=true;if(alive(G).length===1)return finish(G)}
  else if(m==='call')x=put(p,c.call);
  else{if(!c.raise||to<c.min||to>c.max)throw Error('raise '+to);const inc=to-G.cur;if(inc>=G.minR){G.minR=inc;G.P.forEach(q=>q.acted=false)}x=put(p,to-p.bet);G.cur=to;G.raises++;G.lastR=i;if(!G.street)G.aggr=i}
  if(!G.street&&m!=='fold'&&(x||m==='raise')){const sh=G.P.length<4?1.5:1;p.rng=Math.min(p.rng??1,m==='raise'?(G.raises>2?.12:.3)*sh:(G.raises>2?.2:G.raises>1?.6:.92)*sh)}
  if(G.street)p.read=Math.max(-.6,Math.min(.8,(p.read||0)+(m==='raise'?.4:m==='call'?x?.15:-.2:0))); // what the table can tell from betting, calling and checking
  p.acted=true;seek(G,i);return x;
}
function deal(G){ // close the betting round
  G.P.forEach(p=>{p.bet=0;p.acted=false});G.cur=0;G.minR=G.bb;G.raises=0;
  if(G.street===3)return finish(G);
  G.d.pop() // Burn before each community street.
  for(let k=G.street?1:3;k--;)G.board.push(G.d.pop());
  G.street++;seek(G,G.dealer);
}
function finish(G){
  const P=G.P,L=alive(G),tot=potOf(G),s=P.map(p=>p.put).sort((a,b)=>b-a),big=P.find(p=>p.put===s[0]);let back=0;
  if(s[0]>s[1]&&!big.folded){back=s[0]-s[1];big.put-=back;big.chips+=back}
  const win=new Map(),sc=new Map();
  if(L.length>1)L.forEach(p=>{sc.set(p,ev([...p.cards,...G.board]));p.show=true});
  let prev=0;const lv=[...new Set(L.map(p=>p.put))].sort((a,b)=>a-b);
  lv.forEach((l,k)=>{const hi=k===lv.length-1?Infinity:l;let a=0;for(const p of P)a+=Math.min(p.put,hi)-Math.min(p.put,prev);prev=l;if(!a)return;
    const e=L.filter(p=>p.put>=l),m=Math.max(...e.map(p=>sc.get(p)||0));
    const w=e.filter(p=>(sc.get(p)||0)===m).sort((x,y)=>{const f=p=>(P.indexOf(p)-G.dealer-1+P.length)%P.length;return f(x)-f(y)});
    const q=Math.floor(a/w.length);w.forEach((p,j)=>win.set(p,(win.get(p)||0)+q+(j<a-q*w.length?1:0)))});
  win.forEach((x,p)=>{p.chips+=x;p.won=x});
  G.over={w:P.map((p,i)=>i).filter(i=>P[i].won),pot:tot-back,back,show:L.length>1};G.turn=-1;
}
// the pot in layers: a player who is all in can only win the part everyone matched. [[chips, how many play for it], ...]
function pots(G){
  const L=alive(G),out=[];let prev=0;
  for(const l of[...new Set(L.map(p=>p.put))].sort((a,b)=>a-b)){const a=G.P.reduce((n,p)=>n+Math.min(p.put,l)-Math.min(p.put,prev),0),n=L.filter(p=>p.put>=l).length;prev=l;if(a)out.push([a,n])}
  const over=G.P.reduce((n,p)=>n+Math.max(0,p.put-prev),0);if(over&&out.length)out[out.length-1][0]+=over
  return out
}
const ids=c=>c.r*4+c.s;
// starting hands ranked by the Chen formula; TOP[hi][lo][suited] is the share of hands that are better
const TOP={};{const L=[];for(let h=14;h>1;h--)for(let l=h;l>1;l--)for(const u of h===l?[0]:[0,1]){let x=h===14?10:h===13?8:h===12?7:h===11?6:h/2;if(h===l)x=Math.max(5,x*2);else{const g=h-l-1;x+=(u?2:0)-(g===0?0:g===1?1:g===2?2:g===3?4:5)+(g<2&&h<12?1:0)}L.push([x+h*.02+l*.004,h,l,u,h===l?6:u?4:12])}
  L.sort((a,b)=>b[0]-a[0]);let n=0;for(const[,h,l,u,c]of L){((TOP[h]??={})[l]??={})[u]=(n+c/2)/1326;n+=c}}
const topOf=(a,b)=>TOP[Math.max(a.r,b.r)][Math.min(a.r,b.r)][a.r!==b.r&&a.s===b.s?1:0];
// chance to win against the hands these players would plausibly hold. A range is the share of starting hands, or [share, read]:
// read above 0 is how often a player who has been betting is taken to have hit the board, below 0 how often one who only checked has not
function equity(cards,board,ranges,DECK,N=320){
  const used=new Set([...cards,...board].map(ids)),d=DECK.filter(c=>!used.has(ids(c))),nb=5-board.length;let w=0;
  const draw=i=>{const j=i+Math.floor(Math.random()*(d.length-i));[d[i],d[j]]=[d[j],d[i]]};
  const has=board.length?board.reduce((m,c)=>m|1<<c.r,0):0,high=board.reduce((m,c)=>Math.max(m,c.r),0),st=[0,0,0,0];for(const c of board)st[c.s]++;
  const hit=(a,b)=>a.r===b.r?a.r>=high?2:1:(has&1<<a.r?a.r===high?2:1:0)+(has&1<<b.r?b.r===high?2:1:0)||(a.s===b.s&&st[a.s]>1&&board.length<5||st[a.s]>3||st[b.s]>3?1:0);
  for(let t=0;t<N;t++){let k=0;const at=[];
    for(const x of ranges){const rg=x[0]??x,rd=x[1]||0;for(let z=0;z<9;z++){draw(k);draw(k+1);if(topOf(d[k],d[k+1])>rg)continue;if(rd&&Math.random()<Math.abs(rd)){const h=hit(d[k],d[k+1]);if(rd>0?!h:h>1)continue}break}at.push(k);k+=2}
    for(let i=0;i<nb;i++)draw(k+i);const b=nb?board.concat(d.slice(k,k+nb)):board,me=ev(b.concat(cards));let ties=1,ok=true;
    for(const o of at){const x=ev(b.concat(d[o],d[o+1]));if(x>me){ok=false;break}if(x===me)ties++}
    if(ok)w+=1/ties}
  return w/N;
}
// Four styles: loose caller, loose raiser, careful raiser, steady regular. They play like friends at home: most stay in
// to see a cheap flop, a normal raise loses about one of them, a big one two, and only an all-in clears the table.
// The classic style folds like a careful player. Measured by tests/engines.test.js, both for a call and for a raise.
function bot(G,i,DECK){ // own cards and public information only
  const easy=G.level==='easy',hard=G.level==='hard'
  const sticky=G.style==='sticky',social=G.style!=='classic'
  const p=G.P[i],a=easy?{...p.ai,pfr:p.ai.pfr*.6,bluff:.025,agg:.18,call:.76}:
    hard?{...p.ai,agg:Math.min(.9,p.ai.agg+.18),call:.96}:p.ai,c=can(G,i),r=Math.random,n=G.P.filter(p=>!p.out).length,L=alive(G),m=L.length-1,pot=potOf(G),mood=p.mood||0,to=x=>{x=Math.round(x/G.sb)*G.sb;return Math.max(c.min,Math.min(c.max,x>c.max*.7?c.max:x))};p.hard=r()*.35;
  const deep=c.call/(p.chips+p.bet||1),trust=1-.6*(G.lastR===0?G.read||0:0);
  // The style bonus applies only to affordable calls. Never subsidise a shove.
  const bonus=deep<.15&&c.call<p.chips?(sticky?.25:social?.13:0)+(easy?.08:0):0,warm=sticky?1.35:social?1.15:0; // how much they want to play rather than be right
  if(!G.street){
    const t=topOf(...p.cards)*(1+(r()-.5)*(hard?.08:easy?.48:.24)),d=(i-G.dealer+n)%n,sh={2:2,3:1.45,4:1.15}[n]||1,pos=n===2?1:d===0?1.3:d===1?.9:d===2?1.05:d===n-1?1.1:.85,V=Math.min(.92,a.vpip*pos*sh*(1+mood*.25)),J=Math.min(.97,(.5+a.vpip*.9)*pos**.3*sh**.3*(1+mood*.1)),R=Math.min(.6,a.pfr*pos*sh*(1+mood*.15)),lv=G.raises-1;
    const limp=G.P.filter((q,k)=>k!==i&&!q.folded&&q.bet===G.bb&&k!==G.b).length,fold=c.call?['fold']:['call'];
    if(lv<1){if(c.raise&&t<R)return['raise',to(G.bb*(2.3+r()*.9+limp))];if(t<J+bonus+(c.call<G.bb?.08:0))return['call'];return fold} // a cheap look at the flop: nearly everyone at a home table takes it
    let go=(lv===1?Math.max(V*.74,J*.8):V*.3/(lv-1))/(trust*.5+.5),price=c.call/G.bb;if(lv===1)go*=price>14?.3:price>8?.45:price>4.5?.72:1;if(i===G.b&&lv===1)go*=1.3;if(p.bet>G.bb&&lv>1)go=Math.max(go,R*.5);
    if(price<=4.5)go+=bonus*(lv===1?1:.45)
    if(warm){const w=J*warm*(price<=4.5?.98:price<=8?.84:price<=14?.64:.44);go=Math.max(go,lv===1?w:p.bet>G.bb?w*.92:w*.6)} // they came to play: a raise thins the table, it doesn't empty it
    if(deep>.35)go=Math.min(go,(warm?.24*warm:p.chips+p.bet<14*G.bb?.26:.1)*(a.call<.9?1.4:1)/trust);p.hard=Math.max(p.hard,1-Math.min(1,Math.abs(t-go)/.12));
    if(c.raise&&lv<4&&(t<R*(lv===1?.26:.1)||lv===1&&r()<a.bluff*.12&&t<V))return['raise',to(G.cur*(2.6+r()*.7)+pot*.1)];
    return t<go?['call']:fold;
  }
  const rg=L.filter(q=>q!==p).map(q=>q.rng??1),e0=equity(p.cards,G.board,rg,DECK,hard?520:easy?120:320),fair=1/(m+1),bet=f=>to(G.cur+(pot+c.call)*f);
  // the same chance once more, now with what the others have shown by betting or checking. It steers bets and raises, never a fold
  const e1=easy||!L.some(q=>q!==p&&q.read)?e0:equity(p.cards,G.board,L.filter(q=>q!==p).map(q=>[q.rng??1,q.read||0]),DECK,hard?360:220);
  if(!c.call){
    if(!c.raise)return['call'];const last=!L.some(q=>q!==p&&!q.acted&&!q.allin),live=G.street<3&&e1>.24&&e1<.5; // last: everyone else has checked. live: a draw or a middling hand that can still grow
    const good=e1>fair+(m===1?.1:.14)-(last?.03:0),big=e1>.82;
    if(good&&r()<(big&&G.street===1&&!last?.5:.68)+a.agg*.32)return['raise',bet(big?.6+r()*.4:e1>.66?.5+r()*.3:.36+r()*.24)];
    if(i===G.aggr&&G.street===1&&r()<[0,.6,.3,.12,.05][m]+a.agg*.2)return['raise',bet(.33+r()*.25)];
    if(live&&r()<a.bluff*(m===1?1.2:.45)*(last?1.3:1))return['raise',bet(.45+r()*.25)];
    if(e1<.35&&r()<a.bluff*(m===1?.5:m===2?.1:.02)*(last?1.5:.8)*(1+mood*.4))return['raise',bet(.5+r()*.3)];return['call'];
  }
  const size=c.call/Math.max(1,pot-c.call),need=c.call/(pot+c.call),e=e0+(deep<.5?warm*(G.street===3?.03:size<=.8?.15:size<=1.3?.08:.03):0)-(.055+.1*Math.min(1.2,size)+.08*(G.raises-1)+.02*(G.street-1))*trust+(r()-.5)*.05+Math.max(0,e1-e0)*.5,k=a.call*(G.street<3?.9:1)*(1-mood*.06);
  p.hard=Math.max(p.hard,1-Math.min(1,Math.abs(e-need*k)/.13));
  if(c.raise&&G.raises<4){const v=e1-.05*(G.raises-1);if(v>(m===1?.72:.6)&&r()<(v>.85?.45:.2)+a.agg*.45)return['raise',bet(.6+r()*.5)];if(G.street<3&&G.raises<2&&e1>.26&&e1<.48&&m===1&&r()<a.bluff*.3)return['raise',bet(.7+r()*.3)]}
  return e>need*k||deep<.25&&r()<.04?['call']:['fold'];
}
/*END*/

const{$,fmt,sleep,face,setCards,fly,snd,CAST,rnd}=K,N='poker',V=K.mount('poker','');K.ev=ev;K.tell=tell;
const STAKES=[[5,10],[25,50],[100,200]];
const css=document.createElement('style');css.textContent=`
#v-poker .cloth{background:radial-gradient(ellipse at 50% 35%,#d84a2b,#b5301a 55%,#821d0e)}#v-poker .cloth::after{border-color:#ffb79a}#v-poker .rgl{opacity:.3}
#v-poker .tbl{inset:13% 7% 5%}
#k-board{display:flex;gap:4px;justify-content:center;--w:clamp(33px,9.500cqmin,66px);height:calc(var(--w)*1.4);margin-bottom:7px}
#k-board .slot{width:var(--w);border:2px dashed #ffb79a88;border-radius:6px}
#v-poker .pot{top:44%;width:min(58cqw,420px)}#v-poker .potn{font-size:clamp(24px,6cqmin,40px)}
#v-poker .s1,#v-poker .s4{margin-top:3cqh}
.p1 .s1{left:50%;top:15%}.p1 .pot{top:50%!important}
.p3 .s2{z-index:4}#v-poker .p3 .pot{top:52%}
.bt{display:inline-block;background:#fff;color:#3b0a20;border-radius:9px;font-weight:800;font-size:13px;line-height:1.3;padding:1px 8px;margin-top:3px}
#v-poker .mine{--w:clamp(58px,15cqmin,106px)}#v-poker .mine .card:nth-child(1){transform:rotate(-5deg)}#v-poker .mine .card:nth-child(2){transform:rotate(5deg)}
#k-size{display:flex;gap:8px;align-items:center;justify-content:center;max-width:860px;margin:0 auto 8px;min-height:44px}
#k-size input{flex:1 1 120px;height:44px;accent-color:#ffb52e;margin:0}
#k-size button{background:var(--wall2);border-radius:10px;padding:0 12px;font-size:15px;white-space:nowrap}#k-size button:disabled{opacity:.45}
@media(max-width:560px){#v-poker .tbl{inset:13% 3% 5%}#k-size{gap:5px}#k-size button{padding:0 9px;font-size:14px}#v-poker .acts{min-height:0}#v-poker .acts button{flex-basis:0}#v-poker .p4 .pot{top:49%}#v-poker .p4 .s1,#v-poker .p4 .s4{top:68%}#v-poker .p4 .s2,#v-poker .p4 .s3{top:18%}#v-poker .p2 .pot{top:52%}}
#k-side{font-weight:700;font-size:14px;line-height:1.25;color:#ffe08a}
@container (max-height:430px){#v-poker .hint{margin-bottom:2px}#v-poker .p4 .s2{left:19%}#v-poker .p4 .s3{left:81%}#v-poker .p4 .s1,#v-poker .p4 .s4{top:62%}#v-poker .p4 .s1{left:10%}#v-poker .p4 .s1 .bt,#v-poker .p4 .s1.reveal .minis{transform:translateX(46px)}#v-poker .p4 .s4{left:90%}#v-poker .seat.reveal .minis{--w:27px}#v-poker .p4 .pot{top:43%}#v-poker .p4 .seat.reveal .bt{font-size:12px}}
@media(min-width:1000px) and (min-height:541px){#k-board{--w:clamp(60px,11.500cqmin,92px);gap:7px}#v-poker .p4 .s2{left:25%}#v-poker .p4 .s3{left:75%}#v-poker .p4 .pot{top:47%}#v-poker .pot{width:min(62cqw,560px)}#v-poker .plate{font-size:17px}#v-poker .msg{font-size:18px}#v-poker .bt{font-size:15px}#v-poker .seat{width:clamp(110px,19cqmin,150px)}#v-poker .minis{--w:clamp(28px,5.600cqmin,42px)}#v-poker .rail>footer,#v-poker>footer #k-size{flex-wrap:wrap;margin:0}#v-poker>footer #k-size button{flex:1 1 28%;min-height:46px}#v-poker>footer #k-size input{flex:1 0 100%;order:-1}}`;document.head.append(css);
V.innerHTML=`<main class="stage p4" id="k-stage"><div class="tbl"><div class="cloth">${K.rgl()}</div></div>
<div class="pot"><div id="k-board"></div><span class="potn" id="k-pot">0</span><div id="k-side" hidden></div><div class="msg" id="k-msg" role="status" aria-live="polite" style="margin-top:2px"></div></div><div id="k-seats"></div>
<div class="me" id="k-me"><span class="say"></span><span class="hint" id="k-hint" hidden></span><div class="mine" id="k-mine" role="img"></div><div class="plate"><span class="dl" title="Dealer">D</span><span>You</span><b id="k-chips"></b><span class="tag"></span></div></div></main>
<footer><p class="status" id="k-status"></p><div id="k-size"><button data-f="min">Min</button><button data-f=".5">Half pot</button><button data-f="1">Pot</button><input type="range" id="k-range" aria-label="Raise to"><button data-f="max">All in</button></div>
<div class="acts"><button id="k-fold">Fold</button><button id="k-call" class="gold">Check<span></span></button><button id="k-raise" class="pink">Raise<span></span></button><button id="k-skip" class="white" hidden>Skip to the result</button><button id="k-next" class="gold" hidden>Deal next hand</button></div></footer>`;
V.classList.add('rail'); // on a laptop the buttons stand beside the table
let T=null,G=null,P=[],dealer=0,run=0,give=null,phase='idle',log=[],to=0,bl=STAKES[0];
const seat=i=>i?$('#k-seats .s'+i):$('#k-me'),spot=i=>i?seat(i).querySelector('.av'):$('#k-mine'),pot$=()=>$('#k-pot');
const move=(c,a,b,ms,d)=>fly(c,a,b,ms,d,$('#k-stage'));
const spd=()=>T?T.sp:K.SP[K.S.speed]; // T: the shared table while people play together, see K.room in index.html
const pause=async ms=>{await sleep(ms*spd()*(!T&&P[0]?.folded&&!G?.over?G?.fast?.03:.45:1));if(!T)await K.active(N)};
const note=t=>{log.push(t);$('#k-msg').textContent=t};
function say(i,t){const b=seat(i).querySelector('.say');b.textContent=t;b.classList.add('on');clearTimeout(b.t);b.t=setTimeout(()=>b.classList.remove('on'),1400*Math.max(.7,spd()))}
const bank=()=>{if(!T)K.save()};K.stake(()=>{if(T)return 0;K.S.pk.stack=P[0]?.chips||0;return G&&!G.over&&P[0]?.put||0});
function leave(){if(P[0]){K.S.chips+=P[0].chips;P[0].chips=0}run++;give=null;G=null;P=[];phase='idle';K.save();$('#k-seats').innerHTML='';render()}
function sit(o,blinds){
  leave();bl=blinds;const buy=Math.min(bl[1]*100,K.S.chips);K.S.chips-=buy;const c=CAST.slice();while(c.length>o)c.splice(rnd(c.length),1);
  P=[{name:'You',chips:buy},...c.map(x=>({...x,chips:bl[1]*(70+rnd(61))}))];dealer=rnd(P.length);bank();seats();
}
function seats(){
  $('#k-stage').className='stage p'+(P.length-1)+(T?' mp':'');
  $('#k-seats').innerHTML=P.slice(1).map((p,k)=>`<div class="seat s${k+1}"><span class="say"></span><div class="av">${face(p.f)}<span class="tag"></span><span class="dl" title="Dealer">D</span></div><div class="plate"><span class="nm">${K.esc(p.name)}</span><b></b></div><div class="minis"></div><span class="bt" hidden></span></div>`).join('');
}
function render(){
  if(K.view===N)K.info(P.length?`Blinds ${fmt(bl[0])} and ${fmt(bl[1])}`:'');
  const b=G?G.board:[],box=$('#k-board'),key=b.map(c=>c.r+'-'+c.s).join();
  if(box.dataset.b!==key||!box.children.length){const old=(box.dataset.b||'').split(',').filter(Boolean).length;box.dataset.b=key;
    if(b.length<=old||!old){box.innerHTML=''}else while(box.children.length>old)box.lastChild.remove();
    for(let k=box.children.length;k<5;k++){const d=document.createElement('div');if(b[k]){d.style.display='contents';box.append(d);K.dealt?.($('#k-stage'),d.firstChild||box);setCards(d,[b[k]],true);if(!K.still){const c=d.firstChild,w=(k-old)*130,q=K.deck?.($('#k-stage'));c.firstChild.style.transitionDelay=w+300+'ms';if(q){const a=q.getBoundingClientRect(),z=c.getBoundingClientRect(),x=a.left+a.width/2-z.left-z.width/2,y=a.top+a.height/2-z.top-z.height/2;c.animate([{transform:`translate(${x}px,${y}px) rotate(-120deg) scale(.5)`},{transform:'none'}],{duration:400,delay:w,easing:'cubic-bezier(.15,.75,.3,1)',fill:'backwards'})}}}else{d.className='slot';box.append(d)}}}
  {const x=G&&P.some(p=>p.allin&&!p.folded)?pots(G).filter((a,k)=>!k||a[1]>1):[],e=$('#k-side');e.hidden=x.length<2;e.textContent=x.length<2?'':'Main pot '+fmt(x[0][0])+', side '+x.slice(1).map(a=>fmt(a[0])).join(' and ')}
  FX.num($('#k-pot'),G?G.over?G.over.pot:potOf(G):0,fmt);FX.num($('#k-chips'),P[0]?P[0].chips:K.S.chips,fmt);
  if(!P.length){setCards($('#k-mine'),null);$('#k-hint').hidden=true}
  P.forEach((p,i)=>{const e=seat(i),on=!!G&&!!p.cards,t=e.querySelector('.tag');
    e.classList.toggle('turn',on&&!G.over&&G.turn===i&&phase==='play');if(i&&on&&p.folded&&!e.classList.contains('packed'))K.toss($('#k-stage'),e.querySelector('.minis'),$('#k-pot'));e.classList.toggle('packed',on&&p.folded);e.classList.toggle('win',on&&!!G.over?.w.includes(i));
    const tx=!on?'':p.folded?'Folded':p.allin&&!G.over?'All in':'';t.hidden=!tx;t.textContent=tx;t.className='tag'+(p.folded?' out':' seen');
    e.querySelector('.dl').hidden=!G||G.dealer!==i;const score=on&&!p.folded&&(!i||p.show)&&G.board.length?tell(ev([...p.cards,...G.board])):'';
    if(i){FX.num(e.querySelector('.plate b'),p.chips,fmt);const up=on&&p.show;e.classList.toggle('reveal',!!up);setCards(e.querySelector('.minis'),on&&p.dealt?p.cards:null,up);
      const bt=e.querySelector('.bt');const s=up?score&&score[0].toUpperCase()+score.slice(1):on&&p.bet?fmt(p.bet):'';bt.hidden=!s;bt.textContent=s}
    else{setCards($('#k-mine'),on&&p.dealt?p.cards:null,true);$('#k-mine').setAttribute('aria-label',on?'Your cards: '+p.cards.map(c=>K.R(c.r)+' of '+K.SN[c.s]).join(', '):'No cards');
      const h=[score&&score[0].toUpperCase()+score.slice(1),on&&p.bet?'bet '+fmt(p.bet):''].filter(Boolean).join(', ');$('#k-hint').hidden=!h;$('#k-hint').textContent=h}
  });
  shine();
  const my=!!give,none=!P.length,end=phase==='end'||none,c=my?can(G,0):null,r=my&&c.raise;
  const skip=!T&&!!G&&!end&&phase!=='deal'&&!!P[0]?.folded;for(const x of['#k-fold','#k-call','#k-raise'])$(x).hidden=end||skip;$('#k-skip').hidden=!skip;$('#k-skip').disabled=!!(G?.fast||G?.over);$('#k-next').hidden=!end||!!T&&!T.host;$('#k-next').textContent=none?'Choose a table':'Deal next hand';$('#k-size').style.visibility=end?'hidden':'';
  $('#k-fold').disabled=$('#k-call').disabled=!my;$('#k-raise').disabled=!r;
  const L=(id,a,b)=>{$(id).firstChild.nodeValue=a;$(id).querySelector('span').textContent=b};
  L('#k-call',my&&c.call?(c.call===P[0].chips?'Call all in':'Call'):'Check',my&&c.call?fmt(c.call):'');
  const g=$('#k-range');if(r){g.min=c.min;g.max=c.max;g.step=1;g.value=to}g.disabled=!r;V.querySelectorAll('[data-f]').forEach(b=>b.disabled=!r);
  L('#k-raise',r&&to===c.max?'All in':my&&!G.cur?'Bet':'Raise to',r?fmt(to):'');
  let s='';if(none)s='Pick your blinds and sit down.';else if(end){const d=G.P[0].won-G.P[0].put;s=d>0?`You are up ${fmt(d)} on this hand.`:d<0?`You lost ${fmt(-d)} this hand.`:'You broke even on this hand.'}
  else if(my)s=c.call?`Your turn. ${fmt(c.call)} to call into a pot of ${fmt(potOf(G))}.`:'Your turn. Nothing to call.';
  else if(G&&!G.over)s=P[0].folded?'You folded. Watching the rest of the hand.':G.turn>0?`Waiting for ${P[G.turn].name}.`:'';
  $('#k-status').textContent=T?T.status(s,my):s;T?.after();
}
const snap=x=>{const c=can(G,0);if(x>=c.max)return c.max;return Math.max(c.min,Math.min(c.max,Math.round(x/bl[0])*bl[0]))};
$('#k-range').oninput=e=>{to=snap(+e.target.value);const v=to;render();e.target.value=v};
V.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{if(!give)return;const c=can(G,0),f=b.dataset.f;to=f==='min'?c.min:f==='max'?c.max:snap(G.cur+(potOf(G)+c.call)*+f);render()});
const ans=(...a)=>{if(give){const g=give;give=null;g(a)}};
$('#k-fold').onclick=()=>ans('fold');$('#k-skip').onclick=()=>{if(G&&P[0].folded){G.fast=true;render()}};$('#k-call').onclick=()=>ans('call');$('#k-raise').onclick=()=>ans('raise',to);$('#k-next').onclick=()=>P.length?phase==='end'&&hand():T||setup();
function tells(o){ // what one event sounds and reads like from seat 0, also on a guest's device
  T?.emit(o);const{k,i,m,x,paid,all,first}=o,you=i===0,v=(a,b)=>you?a:b,n=you?'You':P[i]?.name;
  if(k==='open'){log=[];note(`${G.s?P[G.s].name+' posts':'You post'} ${fmt(bl[0])}, ${G.b?P[G.b].name+' posts':'you post'} ${fmt(bl[1])}.`);$('#k-board').dataset.b='x'}
  else if(k==='street'){snd.card();FX.stars($('#k-board'),8,110);note(['','The flop.','The turn.','The river.'][G.street])}
  else if(k==='end'){const o=G.over,nm=o.w.map(i=>i?P[i].name:'You');note(o.w.length>1?new Set(o.w.map(i=>P[i].won)).size>1&&pots(G).length>1?`${o.w.map((i,k)=>`${nm[k]} ${i?'wins':'win'} ${fmt(P[i].won)}`).join(', ')}.`:`${nm.join(' and ')} share the pot.`:`${nm[0]} ${o.w[0]?'wins':'win'} ${fmt(P[o.w[0]].won)}${o.show?' with '+tell(ev([...P[o.w[0]].cards,...G.board])).replace(/^(pair|straight|flush|full|royal|\w+ high)/,(z,a)=>/high/.test(a)&&/^(ace|eight)/.test(a)?'an '+a:'a '+a):'. Everyone else folded'}.`);if(o.show)snd.card()}
  else if(k==='m'){
    if(m==='fold'){snd.pack();say(i,'Fold');note(`${n} ${v('fold','folds')}.`)}
    else if(m==='call'&&!paid){K.tone(300,.06);say(i,'Check');note(`${n} ${v('check','checks')}.`)}
    else{snd.chip();const w=m==='call'?'call':first?'bet':'raise';say(i,all?'All in!':w==='call'?'Call':`${w==='bet'?'Bet':'Raise'} ${fmt(x)}`);note(all?`${n} ${v('are','is')} all in.`:w==='call'?`${n} ${v('call','calls')} ${fmt(paid)}.`:w==='bet'?`${n} ${v('bet','bets')} ${fmt(x)}.`:`${n} ${v('raise','raises')} to ${fmt(x)}.`)}}
}
const sweep=who=>{if(G?.fast)return;snd.chip();return Promise.all(who.map(i=>move('fly',spot(i),pot$(),330)))};
async function dealt(me){await K.dealRound($('#k-stage'),P,G.dealer,2,i=>i?seat(i).querySelector('.minis'):$('#k-mine'),spot,spd(),()=>me===run)}
function shine(){ // at the showdown the five cards that won stand out, the rest of the table goes a little dim
  const o=G?.over,b=G?.board||[],w=o?.show&&b.length===5?o.w.filter(i=>P[i]?.cards?.[0]?.r):[],hand=i=>[...(i?seat(i).querySelector('.minis'):$('#k-mine')).children],mark=(e,k)=>{e?.classList.toggle('best',k===1);e?.classList.toggle('pale',k===2)};
  const board=[...$('#k-board').querySelectorAll('.card')],use=new Set;P.forEach((p,i)=>hand(i).forEach(e=>mark(e,0)));
  for(const i of w){const all=[...b,...P[i].cards],top=ev(all);let five=[0,1,2,3,4];for(let x=0;x<6;x++)for(let y=x+1;y<7;y++){const k=[0,1,2,3,4,5,6].filter(z=>z!==x&&z!==y);if(ev(k.map(z=>all[z]))===top){five=k;x=y=9}}
    five.forEach(z=>{if(z<5)use.add(z)});hand(i).forEach((e,z)=>mark(e,five.includes(5+z)?1:2))}
  board.forEach((e,z)=>mark(e,w.length?use.has(z)?1:2:0));
}
function cheer(){
  const o=G.over,win=P[0].won>0;if(!P[0].out){win?snd.win():snd.lose();K.over(N,P[0].won===P[0].put?null:win&&P[0].won>P[0].put)}if(T&&K.view!==N)return;
  if(win&&P[0].won>P[0].put)FX.win(P[0].won-P[0].put,bl[1]*2,pot$());else{o.w.forEach(i=>{FX.burst(spot(i),18);FX.ring(spot(i),110)});if(!P[0].folded)FX.shake($('#k-mine'))}
  return Promise.all(o.w.flatMap(i=>[0,1,2].map(k=>move('fly',pot$(),spot(i),460,k*70))))}
const first$=()=>snap(G.cur+(potOf(G)+can(G,0).call)*.5); // where the raise slider starts
async function hand(){
  const me=++run;give=null;
  if(T){if(!T.ready())return;do dealer=(dealer+1)%P.length;while(P[dealer].out)}
  else{if(P[0].chips<bl[1]){setup();return}
    P.slice(1).forEach(p=>{if(p.chips<bl[1]*20)p.chips=bl[1]*100});dealer=(dealer+1)%P.length}
  phase='deal';P.forEach(p=>p.dealt=false);G=open(P,dealer,...bl,K.shuffle());if(!T){K.S.pk.h=(K.S.pk.h||0)+1;bank()}
  tells({k:'open'});render();snd.chip();await dealt(me);if(me!==run)return;
  P.forEach(p=>p.dealt=true);phase='play';render();await pause(300);
  while(me===run&&!G.over){
    if(G.turn<0){
      const who=P.map((p,i)=>i).filter(i=>P[i].bet);if(who.length){if(T){T.emit({k:'sweep',who});T.push()}await sweep(who);if(me!==run)return}
      if(!P.some(p=>!p.folded&&!p.allin)||alive(G).filter(p=>!p.allin).length<2){alive(G).forEach(p=>p.show=true);render();await pause(800)}
      if(me!==run)return;deal(G);if(!G.over)tells({k:'street'});render();await pause(650);continue;
    }
    const i=G.turn,p=P[i],c=can(G,i);let m,x;
    if(T&&(!i||p.id))[m,x]=await T.wait(i,'move',[c.call?'fold':'call']);
    else if(i){G.level=K.botLevel(T?MP.opts:K.S.pk);G.style=(T?MP.opts:K.S.pk).style;G.read=T?0:K.S.rd.p||0;[m,x]=bot(G,i,K.DECK);render();await pause(450+Math.random()*350+p.hard*1400)}else{to=first$();const pr=new Promise(r=>give=r);snd.turn();render();[m,x]=await pr}
    if(me!==run)return;
    const first=!G.cur,paid=go(G,i,m,x);
    tells({k:'m',i,m,x,paid,all:p.allin,first});
    if(!i)bank();render();await pause(350);
  }
  if(me!==run)return;const o=G.over,win=P[0].won>0,S=K.S.pk;phase='wait';
  if(!T){
    P.forEach((p,i)=>{if(i)p.mood=Math.max(-1,Math.min(1,(p.mood||0)*.65+(p.won>p.put?.2:p.put>30*bl[1]?.7:0)))});
    if(o.show&&P[0].show&&G.lastR===0&&G.board.length===5)K.S.rd.p=(K.S.rd.p||0)*.75+(ev([...P[0].cards,...G.board])<2*16**5?.25:0);
    K.daily?.beforeScore();if(win){S.w=(S.w||0)+1;S.big=Math.max(S.big||0,P[0].won)}S.net=(S.net||0)+P[0].won-P[0].put;bank()}
  tells({k:'end'});render();await pause(o.show?900:300);if(me!==run)return;
  if(T){T.emit({k:'win'});T.push()}await cheer();if(me!==run)return;
  phase='end';T?.over();render();
}
/* shared table: the game's side of K.room */
const C={id:N,get acts(){return V.querySelector('.acts')},get next(){return $('#k-next')},get P(){return P},seat,seats,hand,render,need:1,
  get stack(){return bl[1]*T.o.stack},get live(){return!!G&&!G.over},
  idle(){run++;G=null;phase='idle';P.forEach(p=>{p.cards=null;p.dealt=false});$('#k-msg').textContent='';render()},
  mine(a){give=a?v=>a.done(v):null;if(a?.fresh){to=first$();snd.turn()}},
  card:(p,k,s)=>({bet:p.bet,put:p.put,folded:p.folded,allin:p.allin,acted:p.acted,show:p.show,won:p.won,dealt:p.dealt,cards:p.cards&&(k===s||p.show)?p.cards.map(({r,s})=>({r,s})):p.cards?2:0}),
  view:t=>({phase,bl,...G&&{dealer:t(G.dealer),s:t(G.s),b:t(G.b),sb:G.sb,bb:G.bb,board:G.board.map(({r,s})=>({r,s})),street:G.street,cur:G.cur,minR:G.minR,turn:t(G.turn),over:G.over&&{...G.over,w:G.over.w.map(t)}}}),
  load(g,p){P=p;phase=g.phase;bl=[+g.bl[0],+g.bl[1]];if(g.board){G={...g,P};G.board=G.board.map(c=>({r:+c.r,s:+c.s}))}else{G=null;$('#k-msg').textContent=''}},
  tell:tells,
  anim(o){if(o.k==='open'&&phase==='deal'){snd.chip();dealt(++run)}else if(o.k==='sweep')sweep(o.who);else if(o.k==='win'&&G?.over)cheer()},
  ok(i,kind,v){if(!Array.isArray(v))return;const[m,x]=v,c=can(G,i);if(m==='fold'||m==='call')return[m];if(m==='raise'&&c.raise&&Number.isSafeInteger(x)&&x>=c.min&&x<=c.max)return[m,x]}};
const MPG={min:2,max:5,options:[{key:'blinds',label:'Blinds',list:STAKES.map(([a,b],k)=>[k,`${a} / ${b}`,'']),def:0},{key:'stack',label:'Starting stack',list:[[50,'50 blinds','short game'],[100,'100 blinds','normal'],[200,'200 blinds','deep stacks']],def:100}],
  start(people,o){if(T)T.close();else{if(G&&!G.over&&P[0])P[0].chips+=P[0].put;if(P.length)leave()} // a single player hand left open is void, and the stack goes back to the wallet
    run++;G=null;P=[];give=null;phase='idle';log=[];o={...o,stack:+o.stack||100};bl=STAKES[+o.blinds]||STAKES[0];T=K.room(C,people,o);P=T.seat(5);dealer=rnd(P.length);seats();$('#k-msg').textContent='';if(K.view!==N)K.show(N);render();if(T.host)hand()},
  view(d){T?.take(d)},act(id,d){T?.host&&T.reply(id,d)},left(id){T?.host&&T.left(id)},back(id){T?.host&&T.back(id)},
  stop(){if(!T)return;T.close();T=null;run++;G=null;P=[];give=null;phase='idle';log=[];bl=STAKES[K.S.pk.stake??0];$('#k-msg').textContent='';$('#k-stage').className='stage p4';$('#k-seats').innerHTML='';render()}};
window.MP?.register?.(N,MPG);
function setup(){
  const tot=K.S.chips,o=STAKES.map(([a,b],k)=>[k,`${a} / ${b}`,`buy in ${fmt(b*100)}`,tot+(P[0]?.chips||0)<b*20]);let pick=K.S.pk.stake??0;if(o[pick][3])pick=0;
  const mid=G&&!G.over,b=K.dlg('Poker',`<form><div class="wal"><span>Play chips in your wallet</span><b>${fmt(tot)}</b></div>${P.length?`<p>${fmt(P[0].chips)} more on this table. They come back to your wallet when you leave or change table.</p><button type="button" class="sub" id="k-leave">Leave table</button>`:''}
  ${tot+(P[0]?.chips||0)<2000?'<button type="button" class="sub" id="k-fill">Refill to 20,000 chips, free</button>':''}<fieldset><legend>Blinds</legend>${K.opts('stake',o,pick)}</fieldset><fieldset><legend>Opponents</legend>${K.opts('opp',[[1,'One'],[2,'Two'],[3,'Three'],[4,'Four']],K.S.pk.opp||4).replace('"opts"','"opts" style="grid-template-columns:repeat(4,minmax(0,1fr))"')}</fieldset>${K.botSettings(K.S.pk,true)}
${K.speeds()}
  <button class="cta" ${o[0][3]?'disabled style="opacity:.5"':''}>Sit down and play</button>${mid?'<p style="margin:12px 0 0">A new table folds the hand you are in.</p>':''}</form>`);
  b.querySelector('form').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);K.S.pk.stake=+d.get('stake');K.S.pk.opp=+d.get('opp');K.S.pk.level=d.get('level');K.S.pk.style=d.get('style');K.S.speed=d.get('speed');$('#gd').close();sit(K.S.pk.opp,STAKES[K.S.pk.stake]);hand()};
  const l=$('#k-leave');if(l)l.onclick=()=>{leave();setup()};const f=$('#k-fill');if(f)f.onclick=()=>{leave();K.refill();setup()};
}
K.games.poker={title:'Poker',setup:()=>T||setup(),reset(){P=[];G=null;leave()},show(){render();if(!P.length&&!window.MP?.on)setup()},keys:{f:'#k-fold',c:'#k-call',r:'#k-raise',n:'#k-next',k:'#k-skip'},
  stats(){if(T)return T.log(log);const s=K.S.pk;K.dlg('Poker stats',K.grid([['Hands played',fmt(s.h||0)],['Hands won',fmt(s.w||0)],['Win rate',(s.h?Math.round((s.w||0)/s.h*100):0)+'%'],['Biggest pot won',fmt(s.big||0)],['Net chips',(s.net<0?'-':'')+fmt(Math.abs(s.net||0))]])+`<h3>This hand</h3><ul id="log">${log.map(t=>`<li>${K.esc(t)}</li>`).join('')||'<li>No hand dealt yet.</li>'}</ul>`)},
  rules(){const x=[['Royal and straight flush','five in a row, one suit',[[14,0],[13,0],[12,0],[11,0],[10,0]]],['Four of a kind','four of one rank',[[9,0],[9,1],[9,2],[9,3],[13,1]]],['Full house','three and a pair',[[12,0],[12,1],[12,2],[5,3],[5,0]]],['Flush','five of one suit',[[14,1],[11,1],[8,1],[6,1],[2,1]]],['Straight','five in a row, mixed suits',[[8,0],[7,1],[6,3],[5,2],[4,0]]],['Three of a kind','three of one rank',[[7,0],[7,1],[7,3],[13,0],[2,2]]],['Two pair','two different pairs',[[11,0],[11,1],[4,2],[4,3],[14,0]]],['Pair','two of one rank',[[10,0],[10,3],[13,2],[6,1],[3,0]]],['High card','none of these',[[14,2],[12,3],[9,0],[6,1],[3,2]]]];
    K.dlg('Texas Hold\'em',`<h3>How a hand runs</h3><ul><li>You get two private cards. Five shared cards come in three steps: three on the flop, then the turn, then the river.</li><li>There is a betting round before the flop and after each step. Fold, check or call, or raise any amount up to all your table chips.</li><li>A raise must be at least as big as the last one, unless you are all in.</li><li>The best five cards out of your seven win. Equal hands split the pot.</li><li>If someone is all in for less, they can only win the part of the pot they matched.</li><li>An ace can be high or low in a straight.</li></ul><h3>Hands, strongest first</h3>${x.map(([a,b,c])=>`<div class="rank"><span>${c.map(([r,s])=>K.cardHTML({r,s})).join('').replaceAll('class="card','style="--w:30px" class="card')}</span><div><b>${a}</b><br>${b}</div></div>`).join('')}<h3>Keyboard</h3><p>F fold, C check or call, R raise, N next hand.</p>`)}};
})();
