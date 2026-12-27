// The Teen Patti table
document.querySelector('#v-teen-patti')?.classList.add('rail'); // on a laptop the buttons stand beside the table
{const e=document.createElement('style');e.textContent=`
@media(max-height:500px) and (min-width:560px){.view>footer #acts #b-see,.view>footer #acts #b-no{grid-column:1/-1}.view>footer #acts #b-raise{grid-column:auto!important}}
@container (max-height:430px){#stage .potl{display:none}#stage .pot{top:40%}#stage .p4 .pot{top:40%}}
@media(min-width:1000px) and (min-height:541px){#acts #b-raise:not([hidden]),#acts #b-no:not([hidden]){grid-column:1/-1}#stage .plate{font-size:17px}#stage .tag{font-size:14px}#stage .msg{font-size:18px}#stage .seat{width:clamp(110px,19cqmin,150px)}#stage .minis{--w:clamp(28px,5.600cqmin,42px)}}`;document.head.append(e)}
let G=null,P=[],dealer=0,run=0,want=null,log=[],phase='idle';
const SP={relaxed:1.5,normal:1,quick:.5};
let T=null; // the shared table while people play together, see K.room
const spd=()=>T?T.sp:SP[S.speed];
const pause=async ms=>{await sleep(ms*spd()*(!T&&P[0]?.packed&&!G?.over?.w?.length?G?.fast?.03:.45:1));if(!T)await K.active('teen-patti')};
const say=t=>{$('#msg').textContent=t};
const note=t=>{log.push(t);say(t)};
const seatEl=i=>i?$('.s'+i):$('#me');
function bubble(i,t){const b=seatEl(i).querySelector('.say');b.textContent=t;b.classList.add('on');clearTimeout(b.t);b.t=setTimeout(()=>b.classList.remove('on'),1300*Math.max(.7,spd()))}
function centre(el,host){const a=el.getBoundingClientRect(),b=host.getBoundingClientRect();return[a.left-b.left+a.width/2,a.top-b.top+a.height/2]}
// a smooth throw from one place to another: x and y slow down as they arrive, with a little height in the middle
function arc([a,b],[c,d],{h,turn=0,tilt=0,s0=1,s1=1,pow=2.2}){const f=[];for(let k=0;k<=14;k++){const t=k/14,q=1-(1-t)**pow;f.push({transform:`translate(${(a+(c-a)*q).toFixed(1)}px,${(b+(d-b)*q-h*4*t*(1-t)).toFixed(1)}px) translate(-50%,-50%) rotate(${(turn*(1-q)+tilt*q).toFixed(1)}deg) scale(${(s0+(s1-s0)*q+.1*Math.sin(Math.PI*t)).toFixed(3)})`})}return f}
const landing=(an,ms)=>Promise.race([an.finished,sleep(ms+300)]).catch(()=>{});
function fly(cls,from,to,ms=380,delay=0,host=$('#stage')){
  if(still||!from||!to||host.offsetParent===null)return Promise.resolve();
  const chip=cls==='fly',a=centre(from,host),z=centre(to,host),far=Math.hypot(z[0]-a[0],z[1]-a[1]),n=chip?3:1;ms=Math.max(ms,chip?420:300);
  return Promise.all(Array.from({length:n},(_,k)=>{const e=document.createElement('i');e.className=cls;if(chip)e.style.setProperty('--cc',['#d4145a','#0f8a77','#ffb52e','#5a2a9a'][(k+(delay/70|0))%4]);else e.innerHTML=BACK;host.append(e);
    const j=chip?[(k-1)*9,(k%2)*-5]:[0,0],w=delay+k*45,an=e.animate(arc(a,[z[0]+j[0],z[1]+j[1]],{h:Math.min(70,far*.22)+k*5,turn:chip?-200:-150,pow:chip?1.7:2.2,s0:.8}),{duration:ms,delay:w,fill:'both'});
    return landing(an,ms+w).then(()=>e.remove())})).then(()=>{if(chip&&to.isConnected)to.animate([{scale:1.14},{scale:1}],{duration:260,easing:'ease-out'})});
}
const lean=e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return Math.atan2(m.b,m.a)*57.3};
// one card from the dealer's deck to its own place in a hand, where it stays. setCards then finds the hand already lying there
function dealTo(host,from,box,k,n,delay=0){
  if(still||!from||!box||host.offsetParent===null)return Promise.resolve();
  if(box.dataset.k!=='down'||box.children.length!==n){box.dataset.k='down';box.dataset.n=n;box.innerHTML=cardHTML().repeat(n);for(const e of box.children){e.classList.add('flat');e.style.visibility='hidden'}}
  const slot=box.children[k],r=slot.offsetWidth,a=centre(from,host),z=centre(slot,host),e=document.createElement('i');e.className='dealt';e.style.cssText=`width:${r}px;height:${r*1.4}px`;e.innerHTML=BACK;host.append(e);
  const an=e.animate(arc(a,z,{h:Math.hypot(z[0]-a[0],z[1]-a[1])*.1,turn:-220,tilt:lean(slot),s0:Math.min(1,26/r)}),{duration:340,delay,fill:'both'});
  return landing(an,340+delay).then(()=>{e.remove();slot.style.visibility=''});
}
// folded cards slide away to the middle
function toss(host,box,to){
  if(still||host.offsetParent===null||!box.children.length)return;const z=centre(to,host);
  [...box.children].forEach((c,k)=>{const r=c.offsetWidth,e=document.createElement('i');if(!r)return;e.className='dealt';e.style.cssText=`width:${r}px;height:${r*1.4}px`;e.innerHTML=BACK;host.append(e);const f=arc(centre(c,host),[z[0]+(k-1)*14,z[1]+10],{h:8,tilt:120+k*50,s1:.8});f.forEach((q,i)=>q.opacity=i<9?1:1-(i-8)/6);const an=e.animate(f,{duration:460,delay:k*45,fill:'both'});landing(an,460+k*45).then(()=>e.remove())});
}
const spot=i=>i?seatEl(i).querySelector('.av'):$('#mine');

function buildSeats(){
  $('#stage').className='stage p'+(P.length-1)+(T?' mp':'');
  $('#seats').innerHTML=P.slice(1).map((p,k)=>`<div class="seat s${k+1}"><span class="say"></span><div class="av">${face(p.f)}<span class="tag"></span><span class="dl" title="Dealer">D</span></div><div class="plate"><span class="nm">${esc(p.name)}</span><b></b></div><div class="minis"></div></div>`).join('');
}
function piles(){
  if(!G)return'';const u=Math.min(24,Math.ceil(G.pot/G.boot/2)),c=['#ffb52e','#0f6b75','#7a2e8e','#ff7a2f'];
  return c.map((x,k)=>{const n=Math.min(6,Math.ceil((u-k)/4));return n>0?`<span class="pile">${`<i style="background:${x}"></i>`.repeat(n)}</span>`:''}).join('');
}
function showHandRule(){
  const bar=$('#hand-rule'),key=G&&kind(G.v),rule=VAR[key]
  $('header').classList.toggle('with-rule',!!rule)
  bar.hidden=!rule
  if(!rule)return
  const brief=key==='joker'&&G.open?'Every '+R(G.open.r)+' is wild':rule[1]
  const id=G.v+'|'+brief+'|'+G.boot
  if(bar.dataset.hand===id)return
  bar.dataset.hand=id
  bar.firstChild.textContent=rule[0]
  bar.lastChild.textContent=brief
  bar.setAttribute('aria-label',rule[0]+'. '+brief+'. Show full rule')
  bar.onclick=()=>K.dlg(rule[0],'<p><b>'+brief+'</b></p><p>'+rule[2]+'</p><p>Boot · '+fmt(G.boot)+' chips</p>')
}
function render(){
  if(K.view==='teen-patti')showHandRule()
  {const v=VAR[G?kind(G.v):''],m=$('#mode');m.hidden=!v;if(v){m.firstChild.textContent=v[0];m.lastChild.textContent=v[1]}}
  if(K.view==='teen-patti')$('#tableinfo').textContent=`${G||(T?T.o:S).variant!=='mix'?VAR[kind(G?G.v:(T?T.o:S).variant)].slice(0,2).join(': '):'Surprise me'}, boot ${fmt(G?G.boot:(T?T.o:S).boot)}`;
  FX.num($('#mychips'),P[0]?P[0].chips-(P[0].due||0):S.chips,fmt);
  if(G){FX.num($('#potn'),G.over?G.over.paid??G.pot:G.pot,fmt);
    const k=$('#stack'),sk=(G.open?'o'+G.v+G.open.r+'-'+G.open.s:'')+(G.over?.done?'':Math.ceil(G.pot/G.boot/2));k.classList.toggle('has',!!G.open);
    if(k.dataset.k!==sk){k.dataset.k=sk;if(G.open){const id=G.v+G.open.r+'-'+G.open.s;if(k.querySelector('.tcard')?.dataset.id!==id){k.innerHTML=`<div class="tcard" data-id="${id}"><div></div>${G.v[0]==='j'?'Joker':'Shared card'}</div>`;setCards(k.querySelector('.tcard div'),[G.open],true)}}else k.innerHTML=G.over?.done?'':piles()}}
  else{const k=$('#stack');if(k.dataset.k){k.dataset.k=k.innerHTML='';k.classList.remove('has')}FX.num($('#potn'),0,fmt)}
  P.forEach((p,i)=>{
    const e=seatEl(i),t=e.querySelector('.tag'),on=G&&p.cards;
    e.classList.toggle('turn',!!on&&!G.over&&phase==='play'&&(G.side?G.side.to===i:G.turn===i));
    if(i&&on&&p.packed&&!e.classList.contains('packed'))toss($('#stage'),e.querySelector('.minis'),$('#potn'));e.classList.toggle('packed',!!on&&p.packed);e.classList.toggle('win',!!G?.over?.w.includes(i));
    t.hidden=!on;t.className='tag'+(p.packed?' out':p.seen?' seen':'');t.textContent=p.packed?'Packed':p.seen?'Seen':'Blind';
    e.querySelector('.dl').hidden=!G||G.dealer!==i;
    if(i){FX.num(e.querySelector('.plate b'),p.chips-(p.due||0),fmt);const up=on&&(p.shown||p.peek);e.classList.toggle('reveal',!!up);
      setCards(e.querySelector('.minis'),on&&p.dealt?p.cards:null,up,G?.v);
      let h=e.querySelector('.hn');if(up&&!h){h=document.createElement('span');h.className='hn';e.append(h)}if(h){h.hidden=!up;if(up)h.textContent=handName(p.cards,G.v)}}
    else{setCards($('#mine'),on&&p.dealt?p.cards:null,p.seen||p.shown,G?.v);const up=on&&p.dealt&&(p.seen||p.shown);$('#hint').hidden=!up;
      if(up)$('#hint').textContent=handName(p.cards,G.v)+(S.hint?`, beats ${Math.min(99.9,+(pct(p.cards,G.v)*100).toFixed(pct(p.cards,G.v)>.99?1:0))}% of hands`:'');
      $('#mine').setAttribute('aria-label',up?'Your cards: '+p.cards.map(c=>R(c.r)+' of '+SN[c.s]).join(', '):'Your cards, face down. Press to look.')}
  });
  buttons();T?.after();
}
function btn(id,on,label,sub){const b=$(id);b.disabled=!on;if(label){b.firstChild.nodeValue=label;b.querySelector('span').textContent=sub??''}}
function buttons(){
  const p=P[0],ask=want==='side',end=phase==='end',my=want==='move',inn=G&&!G.over&&p&&!p.packed&&p.dealt;
  for(const b of['#b-pack','#b-side','#b-bet','#b-raise'])$(b).hidden=ask||end;
  $('#b-see').hidden=ask||end||!(inn&&!p.seen)||G?.v==='blind';$('#b-yes').hidden=$('#b-no').hidden=!ask;$('#b-next').hidden=!end||!!T&&!T.host;
  const skip=!T&&!!G&&!!p?.packed&&!end&&phase!=='deal';$('#b-skip').hidden=!skip;$('#b-skip').disabled=!!(G?.fast||G?.over);if(skip)for(const b of['#b-pack','#b-side','#b-bet','#b-raise'])$(b).hidden=true;
  btn('#b-see',inn&&!p.seen);btn('#b-pack',my);
  let st='';
  if(G&&p&&!end){
    const l=p.packed||G.over?null:legal(G,0),w=p.seen?'Chaal':'Blind';
    if(!l){btn('#b-bet',0,'Chaal','');btn('#b-raise',0,'Raise','');btn('#b-side',0,'Side show','');st=p.packed?'You packed. Watching the rest of the hand.':''}
    else{
      btn('#b-bet',my,l.ok?w:'All in',fmt(l.ok?l.min:p.chips));btn('#b-raise',my&&l.raise,'Raise',l.raise?fmt(l.raise):'not now');
      btn('#b-side',my&&(l.show||l.side),l.n===2?'Show':'Side show',l.show||l.side?fmt(l.min):'not now');
      if(ask)st=`${P[G.side.from].name} asks you for a side show.`;
      else if(my)st=!l.ok?'You can\'t cover this bet. Go all in for a showdown, or pack.':l.blocked?`Your turn. ${P[l.prev].name} is blind, so you can't ask for a show yet.`:p.seen?'Your turn.':G.v==='blind'?'Your turn. Nobody may look at their cards.':p.blinds===BLINDMAX-1?'Your turn. This is your last blind bet.':'Your turn. Play blind at half price, or look first.';
      else if(phase==='play')st=`Waiting for ${P[G.side?G.side.to:G.turn].name}.`;
    }
  }
  if(end)st=G.over.w.includes(0)?`You won ${fmt(G.over.amt)}, up ${fmt(G.over.amt-P[0].put)} on the hand.`:`You lost ${fmt(P[0].put)} this hand.`;
  $('#status').textContent=T?T.status(st,my||ask):st;
}
let give=null;
const ask=k=>new Promise(r=>{want=k;give=v=>{want=null;give=null;r(v)};snd.turn();render()});
const sync=()=>{if(T)return;S.chips=P[0].chips;save()};

const chip=i=>G?.fast?Promise.resolve():fly('fly',spot(i),$('#potn'));
function tells(o){ // what one event sounds and reads like from seat 0. At a shared table every guest gets the same event with the seats turned
  T?.emit(o);K.fun?.move(o,P);const{k,i,m,x,blind,to,yes}=o,you=i===0,n=you?'You':P[i]?.name,vb=(a,b)=>you?a:b;
  if(k==='open'){const V=VAR[kind(G.v)];log=[];note(`${G.v==='classic'?'':V[0]+': '+V[1]+'. '}Everyone puts in ${fmt(G.ante)}.`);if(G.v!=='classic'&&(!T||K.view==='teen-patti'))FX.banner(V[0],V[1])}
  else if(k==='go')say(`${G.v==='classic'?'':VAR[kind(G.v)][2]+' '}${G.turn?P[G.turn].name+' starts.':'You start.'}`);
  else if(k==='ans'){if(!yes){bubble(i,'No');note(`${n} refused the side show.`)}else{bubble(i,'OK');if(you||to===0)snd.card()}}
  else if(k==='lost'){note(`Side show: ${you?'you pack':n+' packs'}.`);bubble(i,'Pack');snd.pack()}
  else if(k==='end'){
    const o=G.over,win=o.w.includes(0);if(o.reveal.length)snd.card();
    const nm=o.w.map(i=>i?P[i].name:'You').join(' and ').replace(/(.+) and You$/,'You and $1'),pl=win||o.w.length>1;
    const reason={packed:'Everyone else packed.',show:'',limit:'Pot limit reached, everyone shows. ',allin:'All in, everyone shows. '}[o.why];
    note(o.reveal.length?`${reason}${nm} ${pl?'win':'wins'} with ${handName(P[o.w[0]].cards,G.v).toLowerCase().replace(/^(?!high|\d)/,'a ')}.`:`${nm} ${pl?'win':'wins'}. ${reason}`)}
  else if(k==='m'){
    if(m==='see'){snd.card();if(!you){bubble(i,'Looks');note(`${n} looked at the cards.`)}else{log.push('You looked at your cards.');if(P[0].cards?.[0]?.r)setTimeout(()=>K.fun?.peek(pct(P[0].cards,G.v)),420)}return}
    if(m==='pack'){snd.pack();bubble(i,'Pack');note(`${n} packed.`);return}
    bubble(i,m==='bet'?(blind?'Blind ':'Chaal ')+fmt(x):m==='raise'?'Raise '+fmt(x):m==='side'?'Side show?':m==='show'?'Show!':'All in!');
    note(m==='bet'?`${n} ${blind?vb('play','plays')+' blind':vb('play','plays')+' chaal'}, ${fmt(x)}.`:m==='raise'?`${n} ${vb('raise','raises')} to ${fmt(x)}${blind?' blind':''}.`:m==='side'?`${n} ${vb('ask','asks')} ${to===0?'you':P[to].name} for a side show.`:m==='show'?`${n} ${vb('pay','pays')} ${fmt(x)} for a show.`:`${n} ${vb('go','goes')} all in with ${fmt(x)}.`);
    snd.chip()}
}
async function doMove(i,m){
  const you=i===0,me=run;
  if(m==='see'){act(G,i,'see');tells({k:'m',i,m});render();return pause(you?250:650)}
  if(m==='pack'){act(G,i,m);tells({k:'m',i,m});render();return pause(500)}
  const blind=!P[i].seen,to=m==='side'?legal(G,i).prev:null,x=act(G,i,m);
  if(G.over)G.over.paid=G.pot;
  tells({k:'m',i,m,x,blind,to});if(you)sync();
  if(G.over){const o=G.over;G.over=null;const sh=o.reveal.map(k=>P[k]);sh.forEach(q=>q.shown=false);o.w.forEach((k,j)=>P[k].due=o.amt+(j<o.paid-o.amt*o.w.length?1:0));G.paid=true;phase='wait';render();await chip(i);await pause(450);if(me!==run)return;P.forEach(q=>delete q.due);G.over=o;return} // the winnings are in the stacks already, due only keeps them off the screen until the cards are shown
  render();await chip(i);
  if(m==='side'){
    if(me!==run)return;await pause(500);if(me!==run)return;const yes=T&&(!to||P[to].id)?await T.wait(to,'side',false):to===0?await ask('side'):aiAccept(G,to);if(me!==run)return;
    tells({k:'ans',i:to,to:i,yes});
    if(!yes){answer(G,false);render();return pause(800)}
    const mine=you?to:to===0?i:null;if(T)G.peek=[i,to];
    if(mine!=null)P[mine].peek=true;if(mine!=null||T&&(P[i].id||P[to].id)){render();await pause(1900)}
    if(me!==run)return;
    tells({k:'lost',i:answer(G,true)});render();await pause(1300);if(me!==run)return;
    G.peek=null;if(mine!=null){P[mine].peek=false;render()}
  }
}
async function dealRound(host,P,dealer,n,box,spot,sp,ok){if(still)return;const m=P.length,o=P.map((_,j)=>(dealer+1+j)%m).filter(i=>!P[i].out),all=[];for(let k=0;k<n;k++)o.forEach((i,j)=>all.push(sleep((k*o.length+j)*75*sp).then(()=>{if(!ok())return;snd.card();K.dealt?.(host,spot(i));return dealTo(host,K.deck?.(host)||host,box(i),k,n)})));await Promise.all(all);for(const i of o)for(const e of box(i)?.children||[])e.style.visibility=''}
async function dealt(me){ // the boot goes in and the cards go round
  await Promise.all(P.map((p,i)=>p.out?0:fly('fly',spot(i),$('#potn'),380,i*50)));if(me!==run)return;
  await dealRound($('#stage'),P,G.dealer,HANDN[kind(G.v)]||3,i=>i?seatEl(i).querySelector('.minis'):$('#mine'),spot,spd(),()=>me===run)
}
async function playHand(){
  const me=++run;give=null;want=null;
  if(T){if(!T.ready())return;do dealer=(dealer+1)%P.length;while(P[dealer].out)}
  else{
    P.slice(1).forEach(p=>{if(p.chips<40*S.boot)p.chips=(150+rnd(150))*S.boot});
    if(P[0].chips<S.boot*(S.variant==='fourx'||S.variant==='mix'?4:1)){openLobby();return}
    dealer=(dealer+1)%P.length}
  phase='deal';P.forEach(p=>{p.dealt=false;p.peek=false});G=newHand(P,dealer,(T?T.o:S).boot,(T?T.o:S).variant);if(!T){sync();S.hands++;save()}
  tells({k:'open'});render();snd.chip();await dealt(me);if(me!==run)return;
  P.forEach(p=>p.dealt=true);phase='play';tells({k:'go'});render();
  while(!G.over){
    const i=G.turn,p=P[i];
    if(!p.seen&&p.blinds>=BLINDMAX&&G.v!=='blind'){await doMove(i,'see');if(me!==run)return}
    let m;
    if(T&&(!i||p.id))m=await T.wait(i,'move','pack');else if(i===0){m=await ask('move')}else{G.level=botLevel(T?MP.opts:S);G.read=T?0:S.rd.t||0;m=ai(G,i);render();await pause(480+Math.random()*350+p.hard*1300);if(me!==run)return}
    if(me!==run)return;
    await doMove(i,m);if(me!==run)return;
  }
  await finish(me);
}
function cheer(){ // the winner's chips, sounds and sparks
  const o=G.over,win=o.w.includes(0);
  if(!P[0].out){win?snd.win():snd.lose();K.over('teen-patti',win)}if(T&&K.view!=='teen-patti')return;if(win)FX.win(o.amt-P[0].put,G.boot*2,$('#potn'));else{o.w.forEach(i=>{FX.burst(spot(i),18);FX.ring(spot(i),110)});if(!P[0].packed&&!P[0].out)FX.shake($('#mine'))}
  return Promise.all(o.w.flatMap(i=>[0,1,2,3].map(k=>fly('fly',$('#potn'),spot(i),480,k*70))));
}
async function finish(me){
  const o=G.over,win=o.w.includes(0);phase='wait';o.reveal.forEach(i=>P[i].shown=true);
  if(!T)P.forEach((p,i)=>{if(i)p.mood=Math.max(-1,Math.min(1,(p.mood||0)*.6+(o.w.includes(i)?.35:p.put>12*G.boot?.55:0)))}); // losing big or winning makes people play looser for a while
  if(!T&&o.reveal.includes(0)&&P[0].rs)S.rd.t=(S.rd.t||0)*.75+(pct(P[0].cards,G.v)<.6?.25:0);
  tells({k:'end'});render();
  if(!T){K.daily?.beforeScore();S.chips=P[0].chips;if(win){S.won++;S.big=Math.max(S.big,o.amt)}
    const q=P[0];if((q.seen||q.shown)&&G.v==='classic'){const sc=base(q.cards);if(sc>(S.bestP||0)){S.bestP=sc;S.best=q.cards.map(c=>({...c}))}}
    save()}
  await pause(o.reveal.length?900:350);if(me!==run)return;
  if(T){T.emit({k:'win'});T.push()}await cheer();if(me!==run)return;
  o.done=true;phase='end';T?.over();render();if(!document.querySelector('dialog[open]'))$('#b-next').focus({preventScroll:true});
}

const C={id:'teen-patti',get acts(){return $('#acts')},get next(){return $('#b-next')},get P(){return P},seat:seatEl,seats:buildSeats,hand:playHand,render,
  get stack(){return T.o.boot*T.o.stack},get need(){return T.o.boot*(T.o.variant==='fourx'?4:1)},get live(){return!!G&&!G.over&&!G.paid},
  idle(){run++;G=null;phase='idle';P.forEach(p=>{delete p.due;p.cards=null;p.dealt=false});say('');render()},
  mine(a){want=a?a.kind:null;give=a?v=>{want=null;give=null;a.done(v)}:null;if(a?.fresh)snd.turn()},
  card:(p,k,s)=>({seen:p.seen,packed:p.packed,blinds:p.blinds,put:p.put,shown:p.shown,dealt:p.dealt,peek:G?.peek?.includes(s)&&G.peek.includes(k)&&k!==s,
    cards:p.cards&&(p.shown||k===s&&p.seen||G?.peek?.includes(s)&&G.peek.includes(k))?p.cards.map(({r,s})=>({r,s})):p.cards?p.cards.length:0}),
  view:t=>({phase,...G&&{dealer:t(G.dealer),boot:G.boot,v:G.v,open:G.open&&{r:G.open.r,s:G.open.s},ante:G.ante,S:G.S,pot:G.pot,turn:t(G.turn),side:G.side&&{from:t(G.side.from),to:t(G.side.to)},
    over:G.over&&{w:G.over.w.map(t),why:G.over.why,reveal:G.over.reveal.map(t),amt:G.over.amt,paid:G.over.paid,done:G.over.done}}}),
  load(g,p){P=p;phase=g.phase;if(g.v&&VAR[kind(g.v)]){G={...g,P};if(G.open)G.open={r:+G.open.r,s:+G.open.s}}else{G=null;say('')}},
  tell(o){tells(o)},
  anim(o){if(o.k==='open'&&phase==='deal'){snd.chip();dealt(++run)}else if(o.k==='m'&&o.x!=null)chip(o.i);else if(o.k==='win'&&G?.over)cheer()},
  free(i,d){if(d.a!=='see')return false;const p=P[i];if(G&&!G.over&&p.dealt&&!p.seen&&!p.packed&&phase==='play'&&G.v!=='blind')doMove(i,'see');return true},
  ok(i,kind,v){if(kind==='side')return typeof v==='boolean'?v:undefined;const l=legal(G,i);return(v==='pack'||v==='bet'&&l.ok||v==='allin'&&!l.ok||v==='raise'&&l.raise||v==='side'&&l.side||v==='show'&&l.show)?v:undefined}};

/* table setup */
$('#varlist').innerHTML=Object.values(VAR).slice(1).map(v=>`<li><b>${v[0]}:</b> ${v[2]}</li>`).join('');
const levels=[['easy','Easy',''],['normal','Normal',''],['hard','Hard','']]
const styles=[['social','Friendly','most stay in'],['sticky','Stubborn','they hardly fold'],['classic','Careful','they fold a lot']]
const botLevel=(state)=>['easy','hard'].includes(state?.level)?state.level:'normal'
const OPT={level:levels,variant:[...Object.entries(VAR).map(([k,v])=>[k,v[0],v[1]]),['mix','Surprise me','a new one every hand']],boot:[[10,'10','easy stakes'],[100,'100','house stakes'],[1000,'1,000','high stakes']],opp:[[2,'Two',''],[3,'Three',''],[4,'Four','']],speed:[['relaxed','Relaxed',''],['normal','Normal',''],['quick','Quick','']]};
const usable=b=>S.chips>=b*10;
function openLobby(){
  const sel={...S,level:botLevel(S),boot:usable(S.boot)?S.boot:[1000,100,10].find(usable)??10};
  $('#o-hint').checked=S.hint;for(const k in OPT)$('#o-'+k).innerHTML=OPT[k].map(([v,t,d])=>`<label><input type="radio" name="${k}" id="o-${k}-${v}" value="${v}" ${sel[k]===v?'checked':''} ${k==='boot'&&!usable(v)?'disabled':''}><b>${t}</b>${d}</label>`).join('');
  $('#o-hint').checked=S.hint;$('#l-chips').textContent=fmt(S.chips);$('#l-refill').hidden=S.chips>=2000;$('#l-go').disabled=!usable(10);$('#l-go').style.opacity=usable(10)?1:.5;
  const mid=!!G&&!G.over;$('#l-close').hidden=!G||(!mid&&P[0].chips<G.boot);$('#l-close').textContent=mid?'Back to hand':'Back';$('#l-warn').hidden=!mid;
  if(!$('#lobby').open){$('#lobby').showModal();$($('#l-go').disabled?'#l-refill':'#l-go').focus({preventScroll:true});$('#lobby').scrollTop=0}
}
$('#lobby').addEventListener('cancel',()=>{if($('#l-close').hidden)setTimeout(()=>K.show('home'))});
$('#l-close').onclick=()=>$('#lobby').close();
$('#l-home').onclick=()=>{$('#lobby').close();K.show('home')};
$('#l-refill').onclick=()=>{const add=20000-S.chips;S.bought+=add;S.chips=20000;save();render();openLobby()};
$('#o-hint').onchange=e=>{S.hint=e.target.checked;save();render()};
$('#lform').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);S.variant=d.get('variant');S.boot=+d.get('boot');S.opp=+d.get('opp');S.level=d.get('level');S.speed=d.get('speed');save();$('#lobby').close();sit();playHand()};
function sit(){
  run++;G=null;want=null;phase='idle';const c=CAST.slice();while(c.length>S.opp)c.splice(rnd(c.length),1);
  P=[{name:'You',get chips(){return S.chips},set chips(v){S.chips=v}},...c.map(x=>({...x,chips:(150+rnd(150))*S.boot}))];dealer=rnd(P.length);buildSeats();render();
}
function openStats(){
  if(T)return T.log(log);
  const net=S.chips-S.bought,c=[['Hands played',fmt(S.hands)],['Hands won',fmt(S.won)],['Win rate',S.hands?Math.round(S.won/S.hands*100)+'%':'0%'],['Biggest pot won',fmt(S.big)],['Net chips',(net<0?'-':net>0?'+':'')+fmt(Math.abs(net))],['Best classic hand',S.best?handName(S.best,'classic'):'None yet']];
  $('#sgrid').innerHTML=c.map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('');$('#log').innerHTML=log.map(t=>`<li>${esc(t)}</li>`).join('')||'<li>No hand dealt yet.</li>';$('#s-reset').textContent='Reset all chips and stats';$('#stats').showModal();
}
let armed=0;
$('#s-reset').onclick=e=>{if(Date.now()-armed>4000){armed=Date.now();e.target.textContent='Press again to erase everything, including saved games';return}armed=0;const k=S;S={...FRESH(),motion:k.motion,sound:k.sound,hint:k.hint,speed:k.speed,...k.fun?.on&&{fun:{on:k.fun.on}}};$('#stats').close();log=[];sit();for(const g in K.games)K.games[g].reset?.();save();K.fun?.dress?.();render();openLobby()};
$('#ranks').innerHTML=[['Trail','three of a kind, 0.24% of deals',[[14,0],[14,1],[14,3]]],['Pure sequence','a run in one suit, 0.22%',[[12,1],[11,1],[10,1]]],['Sequence','a run in mixed suits, 3.26%',[[9,0],[8,3],[7,2]]],['Colour','one suit, no run, 4.96%',[[13,3],[9,3],[5,3]]],['Pair','two of a rank, 16.94%',[[10,2],[10,1],[4,0]]],['High card','nothing else, 74.39%',[[14,2],[11,3],[6,0]]]].map(([a,b,c])=>`<div class="rank"><span>${c.map(([r,s])=>cardHTML({r,s})).join('')}</span><div><b>${a}</b><br>${b}</div></div>`).join('');
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

$('#m-sound').onclick=()=>{S.sound=!S.sound;save();soundBtn()};
const soundBtn=()=>{const t=S.sound?'Sound on':'Sound off';$('#m-sound span').textContent=t;$('#m-sound').setAttribute('aria-label',t);$('#m-sound').setAttribute('aria-pressed',S.sound)};
const look=()=>{const p=P[0];if(G&&!G.over&&p.dealt&&!p.seen&&!p.packed&&phase==='play'&&G.v!=='blind')T&&!T.host?MP.send(null,{a:'see'}):doMove(0,'see')};
const mv=m=>{if(want==='move')give(m)};
$('#b-see').onclick=$('#mine').onclick=look;
$('#b-pack').onclick=()=>mv('pack');$('#b-raise').onclick=()=>mv('raise');
$('#b-bet').onclick=()=>mv(want==='move'&&!legal(G,0).ok?'allin':'bet');
$('#b-side').onclick=()=>{if(want==='move')mv(legal(G,0).show?'show':'side')};
$('#b-yes').onclick=()=>want==='side'&&give(true);$('#b-no').onclick=()=>want==='side'&&give(false);
$('#b-next').onclick=()=>{if(phase==='end')playHand()};$('#b-skip').onclick=()=>{if(G&&P[0].packed){G.fast=true;buttons()}};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||document.querySelector('dialog[open],#tray'))return;const q=K.games[K.view]?.keys?.[e.key.toLowerCase()],b=q&&$(q);if(b&&!b.hidden&&!b.disabled)b.click()});
