(()=>{
/*ENGINE*/
// TriPeaks and Pyramid share one engine: 28 cards in rows, a stock and a waste pile. Cards are 0-51
const vl=c=>c%13+1,last=a=>a[a.length-1];
const SPOT={tri:[],pyr:[]};
[[3,9,15],[2,4,8,10,14,16],[1,3,5,7,9,11,13,15,17],[0,2,4,6,8,10,12,14,16,18]].forEach((r,y)=>r.forEach(x=>SPOT.tri.push([x,y])));
for(let y=0;y<7;y++)for(let i=0;i<=y;i++)SPOT.pyr.push([6-y+2*i,y]);
const COVER={};for(const g in SPOT)COVER[g]=SPOT[g].map(([x,y])=>SPOT[g].map(([a,b],i)=>b===y+1&&Math.abs(a-x)===1?i:-1).filter(i=>i>=0));
const open=(s,g,i)=>s.b[i]!=null&&COVER[g][i].every(j=>s.b[j]==null);
const G={tri:{start:o=>{const d=o.slice();return{b:d.splice(0,28),w:[d.pop()],s:d,pass:1,run:0}},
    near:(a,b)=>{const d=Math.abs(vl(a)-vl(b));return d===1||d===12},
    moves(s){const t=last(s.w),m=[];for(let i=0;i<28;i++)if(open(s,'tri',i)&&G.tri.near(s.b[i],t))m.push([i]);return m},
    play(s,m){s.w.push(s.b[m[0]]);s.b[m[0]]=null;s.run++},can:s=>s.s.length>0,turn(s){s.w.push(s.s.pop());s.run=0}},
  pyr:{start:o=>{const d=o.slice();return{b:d.splice(0,28),w:[],s:d,pass:1,out:[]}},
    moves(s){const a=[];for(let i=0;i<28;i++)if(open(s,'pyr',i))a.push([i,s.b[i]]);if(s.w.length)a.push([-1,last(s.w)]);const m=[];for(let i=0;i<a.length;i++){if(vl(a[i][1])===13)m.push([a[i][0]]);for(let j=i+1;j<a.length;j++)if(vl(a[i][1])+vl(a[j][1])===13)m.push([a[i][0],a[j][0]])}return m},
    play(s,m){for(const i of m)if(i<0)s.out.push(s.w.pop());else{s.out.push(s.b[i]);s.b[i]=null}},
    can:s=>s.s.length>0||s.w.length>0&&s.pass<3,turn(s){if(s.s.length)s.w.push(s.s.pop());else{s.s=s.w.reverse();s.w=[];s.pass++}}}};
const clear=s=>s.b.every(x=>x==null),dup=s=>({...s,b:s.b.slice(),w:s.w.slice(),s:s.s.slice(),out:s.out?.slice()});
/*END*/
const{$,fmt,sleep,snd}=K,css=document.createElement('style');css.textContent=`
.pk{position:relative;width:100%;max-width:1240px;margin:auto;height:100%}.pk>.card{position:absolute;left:0;top:0;transition:transform .42s cubic-bezier(.2,1.05,.4,1),opacity .4s;cursor:pointer}.pk .card .bk,.pk .card .fc{box-shadow:0 0 0 1px #0003,0 2px 4px #0005}
.pk .card.can:hover>div{translate:0 -6px}.pk .card>div{transition:transform .35s,translate .15s}.pk .card.sel .fc,.pk .card.glow .fc,.pk .card.glow .bk{outline:4px solid var(--gold);animation:gl .7s infinite alternate}.pk .card.shade .fc{filter:brightness(.8)}
.pk .card:focus-visible{outline:none;box-shadow:none}.pk .card:focus-visible .fc,.pk .card:focus-visible .bk{outline:4px solid #fff}
.pkslot{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)*1.4);border:2px dashed #ffffff66;border-radius:8px;background:#0002;font:800 15px/1.2 Mukta;padding:0;display:grid;place-items:center;color:#fff}`;document.head.append(css);
function peaks(g,X){
  const N=X.id,E=G[g],sv=()=>K.S.so[N]??={},V=K.mount(N,`<div style="padding:14px 10px 6px"><div class="pk" aria-label="${X.title} board"></div></div><footer><p class="status" role="status"></p><div class="acts"><button data-a="undo">Undo</button><button data-a="hint">Hint</button><button data-a="again">Restart</button><button data-a="new" class="gold">New deal</button></div></footer>`);
  V.classList.add('pat');V.style.background=`linear-gradient(${X.bg[0]}dd,${X.bg[1]}f2)`;const B=V.querySelector('.pk'),b$=a=>V.querySelector(`[data-a=${a}]`);
  const slot=document.createElement('button');slot.className='pkslot';slot.dataset.stock=1;slot.setAttribute('aria-label','Stock');const hole=document.createElement('i');hole.className='pkslot';hole.setAttribute('aria-hidden','true');B.append(slot,hole);const els=[];
  for(let c=0;c<52;c++){const d=document.createElement('div');d.innerHTML=K.cardHTML({r:vl(c)===1?14:vl(c),s:c/13|0});const e=d.firstChild;e.classList.remove('up');e.dataset.c=c;B.append(e);els.push(e)}
  let s=null,hist=[],order=null,ok=false,mv=0,done=false,sel=null,txt='',cw=50,wpos=[0,0];const nm=c=>K.R(vl(c)===1?14:vl(c))+' of '+K.SN[c/13|0];
  const put=(e,x,y,z)=>{e.style.transform=`translate(${x}px,${y}px)`;e.style.zIndex=z};
  function render(){
    if(!s)return;const W=B.clientWidth,H=B.clientHeight;if(!W)return;const cols=g==='tri'?10:7,rows=g==='tri'?4:7,tight=g==='tri'?.72:.52;let rs=tight; // row step in card heights
    cw=Math.min(W/(cols*1.06),H/(1.4*(1+(rows-1)*tight+1.25)),132);const ch=cw*1.4;rs=Math.max(tight,Math.min(g==='tri'?.95:.74,(H/ch-2.35)/(rows-1)));const st=Math.min(cw*1.12,(W-cw)/(cols-1)),x0=(W-(cols-1)*st-cw)/2,top=Math.max(4,Math.min(ch*.8,(H-ch*(2.2+(rows-1)*rs))/3));B.style.setProperty('--w',cw+'px');const by=top+ch*(1+(rows-1)*rs)+ch*.18;
    const sx=W/2-cw*1.35,wx=W/2+cw*.35;wpos=[wx,by];put(slot,sx,by,0);put(hole,wx,by,0);slot.textContent=E.can(s)?s.s.length?'':'Again':'Empty';
    const on=new Set([...s.b.filter((c,i)=>c!=null&&(g==='pyr'||open(s,g,i))),...s.w,...s.out||[]]);K.flip(els.filter((e,c)=>e.classList.contains('up')!==on.has(c)));
    s.b.forEach((c,i)=>{if(c==null)return;const[x,y]=SPOT[g][i],e=els[c],o=open(s,g,i),up=g==='pyr'||o;put(e,x0+x*st/2,top+y*ch*rs,10+y*20+x);e.classList.toggle('up',up);e.classList.toggle('can',o);e.classList.toggle('shade',!o);e.style.opacity=1;acc(e,o,up?nm(c):'Face down card')});
    s.s.forEach((c,k)=>{const e=els[c];put(e,sx-(k/6|0)*2,by,200+k);e.classList.remove('up','can','shade');e.style.opacity=1;acc(e,k===s.s.length-1,'Stock, turn a card')});
    s.w.forEach((c,k)=>{const e=els[c];put(e,wx,by,300+k);e.classList.add('up');e.classList.remove('shade');e.classList.toggle('can',g==='pyr'&&k===s.w.length-1);e.style.opacity=1;acc(e,g==='pyr'&&k===s.w.length-1,nm(c))});
    s.out?.forEach((c,k)=>{const e=els[c];put(e,W/2-cw/2,-ch*1.6,500+k);e.classList.add('up');e.style.opacity=0;acc(e,false,'')});
    els.forEach((e,c)=>e.classList.toggle('sel',sel!=null&&c===(sel<0?last(s.w):s.b[sel])));
    if(K.view===N)K.info(g==='tri'?'One up or one down':`Pairs that make 13, pass ${s.pass} of 3`);b$('undo').disabled=!hist.length||done;b$('hint').disabled=done||sv().difficulty===3;status();
  }
  const acc=(e,on,l)=>{e.setAttribute('role',on?'button':'img');on?e.tabIndex=0:e.removeAttribute('tabindex');e.setAttribute('aria-label',l)};
  const status=()=>{const left=s.b.filter(x=>x!=null).length;V.querySelector('.status').textContent=`${txt?txt+' ':''}${left} ${left===1?'card':'cards'} left, ${s.s.length} in the stock.`};
  const keep=()=>{sv().now=done?null:{order,s,mv,ok,au:coach.played};K.save()},coach=NightDeals.coach(V,B,b$),unglow=coach.hide;let route=new Map();
  function commit(f){hist.push(dup(s));if(!mv)sv().p=(sv().p||0)+1;mv++;txt='';sel=null;unglow();f();render();keep();if(clear(s))win();else if(!E.moves(s).length&&!E.can(s)){txt='No moves left. Undo or deal again.';status();stuck=true;snd.pack();FX.shake(B,6)}}
  const stock=()=>{if(done||!E.can(s))return;commit(()=>E.turn(s));snd.card()};
  const play=m=>{const cs=m.map(i=>i<0?last(s.w):s.b[i]);cs.forEach(c=>{if(g==='pyr')FX.burst(els[c],16,['#ffb52e','#fff','#ff8a1f'],.8)});commit(()=>E.play(s,m));snd.card();
    if(g==='tri'){K.tone(392*2**(Math.min(s.run,14)/12),.16);FX.burst(wpos2(),8+s.run*3,undefined,.6);if(s.run>2){FX.floaty(els[last(s.w)],`Run of ${s.run}`);FX.stars(els[last(s.w)],s.run+2)}}else{K.tone(520,.1);K.tone(780,.14,.07)}};
  const wpos2=()=>{const a=FX.at(B),r=B.getBoundingClientRect();return[a[0]-r.width/2+wpos[0]+cw/2,a[1]-r.height/2+wpos[1]+cw*.7]};
  function tap(c){if(done)return;if(s.s.includes(c))return stock();const i=s.b.indexOf(c),w=i<0&&c===last(s.w);if(i<0&&!w)return;if(i>=0&&!open(s,g,i))return FX.shake(els[c].firstChild,5);
    if(g==='tri'){if(w)return;return E.near(c,last(s.w))?play([i]):FX.shake(els[c].firstChild,5)}
    const me=w?-1:i;if(vl(c)===13)return play([me]);if(sel===me){sel=null;return render()}if(sel!=null){const o=sel<0?last(s.w):s.b[sel];if(vl(o)+vl(c)===13)return play([sel,me])}sel=me;snd.chip();render()}
  B.addEventListener('click',e=>{const c=e.target.closest('.card');if(c)tap(+c.dataset.c);else if(e.target===slot)stock()});B.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('card')){e.preventDefault();tap(+e.target.dataset.c)}});
  function win(){K.daily?.beforeScore();done=true;const v=sv(),own=coach.own(mv),key=order.reduce((h,c)=>(h*31+c+1)%4294967291,7),twice=v.paid===key,pay=twice?0:Math.round((1000+s.s.length*50)*own),mine=own>=.5;v.paid=key;if(mine&&!twice){v.w=(v.w||0)+1;if(!v.few||mv<v.few)v.few=mv}K.S.chips+=pay;txt=twice?'Cleared again! A deal pays once, so try a new one.':own===1?`You cleared it! ${fmt(pay)} play chips added.`:`Cleared with help. ${fmt(pay)} play chips for the moves you made yourself.`;keep();render();snd.win();if(pay)FX.win(pay,pay/8,B);K.over(N,mine&&!twice||null)}
  let stuck=false; // a dead end only counts as a loss when the player gives up on the deal
  function begin(o,f){if(stuck){stuck=false;K.over(N,false)}order=o;route=NightDeals.load(g,E,o);ok=route.size>0;s=E.start(o);hist=[];mv=0;coach.played=0;done=false;sel=null;txt=ok?'This deal can be won.':'';unglow();if(!K.still&&B.clientWidth){els.forEach(e=>{e.style.transition='none';put(e,B.clientWidth/2-cw/2,B.clientHeight,1);e.classList.remove('up')});B.offsetWidth;els.forEach(e=>e.style.transition='');s.b.forEach((c,i)=>els[c].style.transitionDelay=i*24+'ms');setTimeout(()=>els.forEach(e=>e.style.transitionDelay=''),1100);[0,120,240,360].forEach(t=>setTimeout(snd.card,t))}render();keep()}
  const fresh=()=>begin(NightDeals.fresh(g,E,order,K.rnd,[1,3].includes(sv().difficulty)?sv().difficulty:2),true)
  b$('undo').onclick=()=>{if(!hist.length||done)return;stuck=false;s=hist.pop();sel=null;txt='';mv++;unglow();snd.card();render();keep()};
  b$('hint').onclick=()=>{
    if(done||sv().difficulty===3)return
    unglow()
    const state=NightDeals.key(s),step=route.get(state),title=step?'Winning route':'Suggested move'
    if(!step){
      const j=hist.findLastIndex(z=>route.has(NightDeals.key(z)))
      if(j>=0)return coach.show('Return to the winning route','Go back to the last verified position.',()=>{
        if(done||state!==NightDeals.key(s))return
        mv+=hist.length-j;s=hist[j];hist.length=j;stuck=false;sel=null;txt='';render();keep();b$('hint').click()
      },'Undo '+(hist.length-j))
    }
    const m=step||E.moves(s)[0]
    if(m?.length){
      const cards=m.map(i=>i<0?last(s.w):s.b[i])
      cards.forEach(c=>els[c].classList.add('glow'))
      const desc=g==='tri'?'Move '+nm(cards[0])+' onto '+nm(last(s.w))+'.':m.length===1?'Remove the king on its own.':'Pair '+cards.map(nm).join(' and ')+' to make 13.'
      coach.show(title,desc,()=>{if(!done&&NightDeals.key(s)===state)play(m)})
    }else if(E.can(s)){
      ;(s.s.length?els[last(s.s)]:slot).classList.add('glow')
      coach.show(title,s.s.length?'Draw the next stock card.':'Recycle the waste for another pass.',()=>{if(NightDeals.key(s)===state)stock()},'Turn stock')
    }else coach.show('No moves left','Undo or restart this deal.')
  }

  b$('new').onclick=()=>K.games[N].setup();b$('again').onclick=()=>begin(order,ok);const ro=new ResizeObserver(render);ro.observe(B);const id=a=>`#v-${N} [data-a=${a}]`;
  K.games[N]={title:X.title,show(){const o=sv().now;if(!s){const all=o&&Array.isArray(o.order)&&Array.isArray(o.s?.b)&&o.s.b.length===28&&Array.isArray(o.s.s)&&Array.isArray(o.s.w)?[...o.s.b.filter(x=>x!=null),...o.s.s,...o.s.w]:[];if(all.length&&o.order.length===52&&new Set(all).size===all.length&&all.every(c=>Number.isInteger(c)&&c>=0&&c<52)){({order,s,mv,ok}=o);coach.played=Math.max(0,+o.au||0);route=NightDeals.load(g,E,order);ok=route.size>0;unglow()}else fresh()}render()},reset(){s=null;done=false;stuck=false},keys:{z:id('undo'),u:id('undo'),h:id('hint'),d:`#v-${N} [data-stock]`,n:id('new')},
    setup(){
      const modes=[[1,'Easy','friendly deals'],[2,'Normal','needs some care'],[3,'Hard','tough deals, no hints']]
      const b=K.dlg(X.title,`<fieldset><legend>Difficulty</legend>${K.opts('difficulty',modes,[1,3].includes(sv().difficulty)?sv().difficulty:2)}</fieldset><p>Dealing again replaces the current board. Every new deal can be won.</p><button class="cta">Deal a new game</button>`)
      b.querySelector('.cta').onclick=()=>{sv().difficulty=+b.querySelector('[name=difficulty]:checked').value;$('#gd').close();fresh()}
    },
    stats(){const v=sv();K.dlg(X.title+' stats',K.grid([['Games played',fmt(v.p||0)],['Games won',fmt(v.w||0)],['Win rate',(v.p?Math.round((v.w||0)/v.p*100):0)+'%'],['Fewest moves',v.few?fmt(v.few):'None yet']]))},
    rules(){K.dlg(X.title,`<ul>${X.rules.map(x=>`<li>${x}</li>`).join('')}<li>Every new deal can be won. Harder levels pick deals that few people clear, and Hard has no hints.</li><li>Clearing the board pays 1,000 play chips, plus 50 for every card left in the stock.</li></ul><h3>Keyboard</h3><p>D turn the stock, Z undo, H hint, N new deal.</p>`)}};
}
peaks('pyr',{id:'pyramid',title:'Pyramid',bg:['#c65a12','#6b2408'],rules:['Remove pairs of cards that add up to 13. Ace is 1, jack 11, queen 12. A king is 13 and goes on its own.','Only cards with nothing on top of them can be used. The top card of the open pile can be used too.','Tap the stock to turn a card. You can go through it three times.','Clear the whole pyramid to win.']});
peaks('tri',{id:'tripeaks',title:'TriPeaks',bg:['#2f8f3a','#0d4a2c'],rules:['Clear the three peaks. Take any uncovered card that is one higher or one lower than the open card.','Kings and aces connect, so you can go round the corner.','If nothing fits, tap the stock for a new open card. You go through it once.','Long runs without using the stock sound better and better.']});
})();
