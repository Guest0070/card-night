(()=>{
/*ENGINE*/
const val=c=>c.r===14?11:Math.min(10,c.r);
function sum(cs){let t=0,a=0;for(const c of cs){t+=val(c);if(c.r===14)a++}while(t>21&&a){t-=10;a--}return{t,soft:a>0}}
const isBJ=cs=>cs.length===2&&sum(cs).t===21;
const newShoe=sh=>{let d=[];for(let k=0;k<6;k++)d=d.concat(sh());for(let i=d.length-1;i>0;i--){const j=globalThis.K?.rnd?.(i+1)??Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d};
function moves(g,chips){const h=g.H[g.i];if(!h)return{};const two=h.c.length===2;
  return{hit:true,stand:true,dbl:two&&chips>=h.bet,split:two&&val(h.c[0])===val(h.c[1])&&chips>=h.bet&&g.H.length<4&&!h.ace}}
function book(h,up,m){ // basic strategy: six decks, dealer stands on 17
  const u=val(up),{t,soft}=sum(h.c),b=(a,z)=>u>=a&&u<=z,D=(ok,e)=>ok&&m.dbl?'dbl':e;
  if(m.split){const v=val(h.c[0]);if(v===11||v===8||v===9&&b(2,9)&&u!==7||v===7&&b(2,7)||v===6&&b(2,6)||v===4&&b(5,6)||v<4&&b(2,7))return'split'}
  if(soft){if(t>18)return'stand';if(t===18)return b(3,6)?D(true,'stand'):b(2,8)?'stand':'hit';return D(t===17?b(3,6):t>14?b(4,6):b(5,6),'hit')}
  if(t>16)return'stand';if(t>12)return b(2,6)?'stand':'hit';if(t===12)return b(4,6)?'stand':'hit';
  return D(t===11?b(2,10):t===10?b(2,9):t===9&&b(3,6),'hit');
}
function pays(h,D,natural){ // chips returned for a settled hand
  const a=sum(h.c).t,d=sum(D).t;
  if(natural&&isBJ(h.c))return isBJ(D)?h.bet:h.bet*2.5;
  if(a>21)return 0;if(isBJ(D))return 0;
  return d>21||a>d?h.bet*2:a===d?h.bet:0;
}
/*END*/
const{$,fmt,sleep,snd,setCards,fly}=K,N='blackjack',V=K.mount('blackjack','');
const CH=[[10,'#0f6b75'],[100,'#b8155a'],[500,'#7a2e8e'],[1000,'#c4122f'],[5000,'#1d1a1a']];
/* one chip with an amount on it, coloured by its biggest part. Shared with house.js */
const brief=v=>v>=1e7?+(v/1e7).toFixed(1)+'Cr':v>=1e5?+(v/1e5).toFixed(1)+'L':v>=1000?+(v/1000).toFixed(v<1e4?2:1)+'k':v;
K.CHIPS=CH;K.chip=v=>`<i class="cch${CH.some(c=>c[0]===v)?'':' two'}" data-v="${v}" style="--cc:${(CH.findLast?.(c=>c[0]<=v)||CH.slice().reverse().find(c=>c[0]<=v)||CH[0])[1]}">${brief(v)}</i>`;
const css=document.createElement('style');css.textContent=`
.cch{width:var(--cs,34px);aspect-ratio:1;flex:none;border-radius:50%;display:grid;place-items:center;font:800 calc(var(--cs,34px)*.34)/1 Mukta,sans-serif;letter-spacing:-.02em;color:#fff;background:radial-gradient(circle,var(--cc) 0 57%,#fff 58% 61%,#0000 62%),repeating-conic-gradient(#fff 0 20deg,var(--cc) 20deg 60deg);box-shadow:0 2px 0 #0007}.cch.two{box-shadow:0 2px 0 #fff,0 4px 0 var(--cc),0 6px 0 #0007;translate:0 -2px}
/* the same squared table as the other casino games, so nothing falls off the rim */
#v-blackjack .tbl{border-radius:34px;padding:9px}#v-blackjack .cloth{border-radius:26px;background:radial-gradient(ellipse at 50% 35%,#2f5cc4,#2348a8 55%,#142c70)}#v-blackjack .cloth::after,#v-blackjack .bul{display:none}#v-blackjack .rgl{opacity:.16}
#v-blackjack .tbl{inset:36px 12px 16px}
#j-d{position:absolute;left:50%;top:1%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;z-index:3}
#j-d .av{width:clamp(50px,10.5cqmin,76px);aspect-ratio:1;border-radius:50%;border:4px solid #fff;overflow:hidden}#j-d .av svg{display:block}
#j-d .row{margin-top:7px}
/* two marked places for the cards. More cards overlap and slide along */
.row{position:relative;display:flex;gap:6px;justify-content:center;--w:min(20cqw,15cqh,104px);min-width:calc(var(--w)*2 + 6px);min-height:calc(var(--w)*1.4)}.row::before,.row::after{content:"";position:absolute;top:0;left:calc(50% - var(--w) - 3px);width:var(--w);aspect-ratio:5/7;border-radius:calc(var(--w)*.1);border:2px dashed #ffffff70;background:#0002}.row::after{left:calc(50% + 3px)}.row:has(.card)::before,.row:has(.card)::after{opacity:0}
.row>div{display:contents}.row .card{z-index:1}.row.n3{gap:0}.row.n3 div+div>.card{margin-left:calc(var(--w)*var(--lap,-.5))}
.tot{position:relative;z-index:2;background:#fff;color:#3b0a20;font-weight:800;font-size:16px;line-height:24px;border-radius:9px;padding:0 12px;margin-top:-9px;min-height:24px;white-space:nowrap;box-shadow:0 2px 0 #0004}
#j-mid{position:absolute;left:50%;top:51%;transform:translate(-50%,-50%);width:80%;text-align:center;z-index:2;font-weight:600;font-size:15px;line-height:1.25}
#j-mid b{display:block;font:400 clamp(24px,6cqmin,42px)/1.1 var(--show)}#j-mid.up b{color:#ffd566}
#j-h{position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:center;gap:clamp(4px,2.500cqw,34px);z-index:4}
.hand{display:flex;flex-direction:column;align-items:center;border-radius:18px;padding:7px 8px 6px;border:3px solid transparent;transition:background .25s,opacity .25s}#j-h .row{--w:min(21cqw,16.500cqh,112px)}
.hand.on{border-color:var(--gold);background:#0004}.hand.win{background:var(--gold)}.hand.lost{opacity:.55}
.hand .b{display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px;height:40px;margin-top:5px;padding-right:4px;--cs:38px;white-space:nowrap}.hand.win .b{color:var(--ink)}.hand .b:empty::before{content:"";width:38px;height:38px;border-radius:50%;border:2px dashed #ffffff70}
#j-h.many .row{--w:min(15cqw,13cqh,72px);gap:0}#j-h.many .row div+div>.card{margin-left:calc(var(--w)*-.6)}#j-h.many .row{min-width:calc(var(--w)*1.4)}#j-h.many .b{--cs:32px;height:34px;font-size:14px;gap:4px}#j-h.many .hand{padding-inline:3px}#j-h.many .tot{font-size:13px;padding:0 7px}
#j-chips{display:flex;gap:8px;justify-content:center;margin:0 auto 9px}#j-chips.off{opacity:.3}
#j-chips button{flex:none;width:52px;height:52px;border-radius:50%;border:5px dashed #fff;font-size:15px;padding:0;box-shadow:0 3px 0 #042a31}#j-chips button:disabled{opacity:.35}#j-chips.off button{opacity:1}
#v-blackjack .acts{min-height:0;flex-wrap:nowrap}#v-blackjack .acts button{min-height:54px;flex-basis:0}
@media(max-width:560px) and (max-height:700px){#j-chips button{width:46px;height:46px}#v-blackjack .acts button{min-height:48px}#v-blackjack .status{margin-bottom:4px}}
@media(max-height:500px) and (min-width:560px){#v-blackjack footer #j-split{grid-column:auto}#j-chips{gap:6px;margin-bottom:7px}#j-chips button{width:46px;height:46px}#v-blackjack .status{font-size:14px;margin-bottom:5px}}
@media(min-width:1000px) and (min-height:541px){#v-blackjack footer{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1.150fr);align-items:center;gap:26px;padding:13px 26px 16px}#v-blackjack .status{text-align:left;font-size:17px;margin:0}#j-chips{margin:0;gap:11px}#j-chips button{width:58px;height:58px}#v-blackjack .acts{width:100%;max-width:none;margin:0}#v-blackjack .acts button{min-height:58px}}
#v-blackjack .cloth .pt.on{opacity:.2}#v-blackjack .cloth .rc{opacity:.5}
@container (min-width:760px) and (min-height:471px){#j-d .row{--w:min(17cqh,124px)}#j-h .row{--w:min(19cqh,138px)}#j-mid{top:49%;font-size:18px}#j-h.many .row{--w:min(12cqw,16cqh,110px)}}
@container (max-height:470px){#j-mid{top:45%}#j-h .row{--w:min(21cqw,14.500cqh)}.hand .b{height:36px;--cs:34px;margin-top:3px}}
@container (max-height:400px){#v-blackjack .tbl{inset:8px 8px 12px}#j-d{top:12px}#j-h{bottom:20px}#j-d .av,#j-d .av+b{display:none!important}#j-mid{top:47%}.hand{padding:3px 6px}.hand .b{height:32px;--cs:30px;margin-top:3px}#j-mid{font-size:14px}}`;document.head.append(css);
V.innerHTML=`<main class="stage" id="j-stage"><div class="tbl"><div class="cloth">${K.rgl()}</div></div>
<div id="j-d"><div class="av">${K.face({bg:'#ffd166',skin:'#cf9364',shade:'#b4774a',hair:'#1f1512',top:'#1d1a1a',trim:'#fff',h:'short',mo:1})}</div><div class="row"><div id="j-dc"></div></div><span class="tot" id="j-dt" hidden></span></div>
<div id="j-mid" role="status" aria-live="polite"><b id="j-msg"></b><span id="j-sub"></span></div><div id="j-h"></div></main>
<footer><p class="status" id="j-status"></p><div id="j-chips">${CH.map(([v,c])=>`<button data-c="${v}" style="background:${c}" aria-label="Add ${v}">${v>=1000?v/1000+'k':v}</button>`).join('')}</div>
<div class="acts"><button id="j-clear">Clear</button><button id="j-max">Double</button><button id="j-deal" class="gold"><b>Deal</b><span></span></button>
<button id="j-hit" class="gold">Hit</button><button id="j-stand" class="white">Stand</button><button id="j-dbl" class="pink">Double</button><button id="j-split">Split</button>
<button id="j-no">No insurance</button><button id="j-ins" class="gold">Insure<span></span></button></div></footer>`;
let phase='bet',bet=100,g=null,shoe=[],tip=false,busy=false,rid=0;
const S=()=>K.S,draw=()=>shoe.pop(),GONE={},pause=async ms=>{const r=rid;await sleep(ms*K.SP[S().speed]);await K.active(N);if(r!==rid)throw GONE}; // a profile reset ends the round: rid moves on and whatever was waiting stops here
const msg=(a,b='',up=false)=>{$('#j-msg').textContent=a;$('#j-sub').textContent=b;$('#j-mid').classList.toggle('up',up)},hello=()=>msg('Place your bet','Blackjack pays 3 to 2. Dealer stands on 17.');
const label=h=>{const s=sum(h.c);return h.nat&&isBJ(h.c)?'Blackjack':s.t>21?`${s.t}, bust`:s.soft&&s.t<21?`${s.t-10} or ${s.t}`:s.t};
function grow(box,cs,hide){ // add only new cards so old ones stay put
  const key=(c,k)=>hide&&k===1?'x':c.r+'-'+c.s;const old=(box.dataset.j||'').split(',').filter(Boolean),now=cs.map(key);
  let k=0;while(k<old.length&&k<now.length&&old[k]===now[k])k++;while(box.children.length>k)box.lastChild.remove();
  for(;k<cs.length;k++){const d=document.createElement('div');d.style.display='contents';box.append(d);setCards(d,[cs[k]],now[k]!=='x');if(!K.still){const a=V.querySelector('#j-d').getBoundingClientRect(),b=d.firstChild.getBoundingClientRect();d.firstChild.animate([{translate:`${a.left+a.width/2-b.left}px ${a.top-b.top}px`,rotate:'60deg',opacity:0},{opacity:1,offset:.3},{translate:'0 0',rotate:'0deg'}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)'})}d.firstChild.setAttribute('role','img');d.firstChild.setAttribute('aria-label',now[k]==='x'?'Face down card':K.R(cs[k].r)+' of '+K.SN[cs[k].s])}
  box.dataset.j=now.join();
}
// setCards keeps each wrapper transparent to layout, so margins apply between cards. The more cards, the closer they lie
const lap=(row,n)=>{row.classList.toggle('n3',n>2);row.style.setProperty('--lap',n>5?-.72:n>3?-.6:-.5)};
function chips(e,v,res){ // the bet as a chip. A lost one slides over to the dealer, a won one shows what came back
  const key=v+(res||'');if(e.dataset.v===key)return;const i=e.querySelector('.cch');e.dataset.v=key;
  if(res&&!v&&i&&!K.still){const a=i.getBoundingClientRect(),d=$('#j-d').getBoundingClientRect(),f=i;i.animate([{transform:'none',opacity:1},{transform:`translate(${d.left+d.width/2-a.left}px,${d.top-a.top}px) scale(.7)`,opacity:0}],{duration:430,easing:'cubic-bezier(.5,0,.8,.6)',fill:'forwards'}).finished.catch(()=>{}).then(()=>{if(e.dataset.v===key)e.innerHTML=''});return}
  e.innerHTML=v?K.chip(v)+(res?'Paid ':'Bet ')+fmt(v):'';if(v)FX.pop(e.firstChild)}
function render(){
  const hideHole=g&&!g.open;if(K.view===N)K.info('Pays 3 to 2, dealer stands on 17');
  lap($('#j-dc').parentNode,g?g.D.length:0);grow($('#j-dc'),g?g.D:[],hideHole);const dt=$('#j-dt');dt.hidden=!g||!g.D.length;if(g&&g.D.length)dt.textContent=hideHole?val(g.D[0]):label({c:g.D,nat:1});
  const H=$('#j-h'),n=g?g.H.length:1;H.className=n>2||n>1&&$('#j-stage').clientWidth<560?'many':'';
  while(H.children.length>n)H.lastChild.remove();while(H.children.length<n)H.insertAdjacentHTML('beforeend','<div class="hand"><div class="row"><div></div></div><span class="tot"></span><span class="b"></span></div>');
  [...H.children].forEach((e,k)=>{const h=g?.H[k];lap(e.querySelector('.row'),h?h.c.length:0);grow(e.querySelector('.row>div'),h?h.c:[]);const t=e.querySelector('.tot');t.hidden=!h||!h.c.length;if(h)t.textContent=(h.res?h.res+', ':'')+label(h);chips(e.querySelector('.b'),h?h.res?h.got:h.bet:bet,h?.res);
    e.className='hand'+(phase==='play'&&k===g?.i&&g.H.length>1?' on':'')+(h?.got>h?.bet?' win':h?.res&&!h.got?' lost':'')});
  const m=phase==='play'&&!busy?moves(g,S().chips):{},vis=(ids,on)=>ids.forEach(i=>$(i).hidden=!on);
  $('#j-chips').classList.toggle('off',phase!=='bet');$('#j-deal b').textContent=g&&phase==='bet'?'Deal again':'Deal';vis(['#j-clear','#j-max','#j-deal'],phase==='bet');if(phase!=='bet')V.querySelectorAll('[data-c]').forEach(b=>b.disabled=true);vis(['#j-hit','#j-stand','#j-dbl','#j-split'],phase==='play'||phase==='wait');vis(['#j-no','#j-ins'],phase==='ins');
  for(const[k,i]of[['hit','#j-hit'],['stand','#j-stand'],['dbl','#j-dbl'],['split','#j-split']])$(i).disabled=!m[k];
  if(phase==='bet'){V.querySelectorAll('[data-c]').forEach(b=>b.disabled=bet+ +b.dataset.c>S().chips);$('#j-max').disabled=!bet||bet*2>S().chips;$('#j-clear').disabled=!bet;$('#j-deal').disabled=bet<10||bet>S().chips;$('#j-deal span').textContent=fmt(bet)}
  if(phase==='ins'){$('#j-ins span').textContent=fmt(g.H[0].bet/2);$('#j-ins').disabled=S().chips<g.H[0].bet/2}
  const w=fmt(S().chips)+' chips.';
  $('#j-status').textContent=phase==='bet'?`${w} ${S().chips<10?'Open Setup for a free refill.':bet<10?'Tap a chip to bet.':''}`:phase==='ins'?`${w} The dealer shows an ace.`:phase==='play'&&!busy?`${w} ${S().bj.tip!==false?'Best play: '+{hit:'hit',stand:'stand',dbl:'double',split:'split'}[book(g.H[g.i],g.D[0],m)]+'.':'Your move.'}`:w;
}
async function give(to){const c=draw();to.push(c);snd.card();K.dealt?.($('#j-stage'),$(to===g?.D?'#j-d':'#j-h'));render();await pause(330)}
async function deal(){
  if(phase!=='bet'||bet<10||bet>S().chips)return;phase='wait';if(shoe.length<80)shoe=newShoe(K.shuffle);
  S().chips-=bet;snd.chip();g={H:[{c:[],bet,nat:1}],D:[],i:0,open:false,ins:0};K.save();msg('');render();
  fly('fly',$('#j-status'),$('#j-h'),350,0,$('#j-stage'));
  await give(g.H[0].c);await give(g.D);await give(g.H[0].c);await give(g.D);
  if(g.D[0].r===14&&S().chips>=bet/2){phase='ins';msg('Insurance?','Costs half your bet. Pays 2 to 1 if the dealer has blackjack.');snd.turn();render();return}
  return peek();
}
async function peek(){
  msg('');const d=isBJ(g.D),me=isBJ(g.H[0].c);phase='wait';
  if(val(g.D[0])>9){render();await pause(400)}
  if(d||me)return settle();
  phase='play';snd.turn();render();
}
async function act(m){
  if(phase!=='play'||busy||!moves(g,S().chips)[m])return;busy=true;const h=g.H[g.i];
  if(m==='hit')await give(h.c);
  if(m==='dbl'){S().chips-=h.bet;h.bet*=2;K.save();snd.chip();await give(h.c);h.done=1}
  if(m==='stand')h.done=1;
  if(m==='split'){S().chips-=h.bet;snd.chip();const ace=h.c[0].r===14,b={c:[h.c.pop()],bet:h.bet,ace};h.nat=0;h.ace=ace;g.H.splice(g.i+1,0,b);K.save();render();await pause(300);await give(h.c);await give(b.c);if(ace)h.done=b.done=1}
  while(g.i<g.H.length&&(g.H[g.i].done||sum(g.H[g.i].c).t>20)){if(sum(g.H[g.i].c).t>21)snd.pack();g.i++}
  busy=false;if(g.i>=g.H.length){phase='wait';render();return dealer()}
  render();
}
async function dealer(){
  if(g.H.some(h=>sum(h.c).t<=21)){g.open=true;snd.card();render();await pause(700);while(sum(g.D).t<17){await give(g.D);await pause(250)}}
  return settle();
}
async function settle(){
  g.open=true;render();await pause(500);K.daily?.beforeScore();const s=S().bj;let got=0,staked=g.ins;
  for(const h of g.H){const r=pays(h,g.D,h.nat);h.got=r;got+=r;staked+=h.bet;const t=sum(h.c).t;h.res=r>h.bet?'Win':r===h.bet?'Push':'Lose';s.h=(s.h||0)+1;if(r>h.bet)s.w=(s.w||0)+1;if(r===h.bet)s.p=(s.p||0)+1;if(h.nat&&isBJ(h.c))s.b=(s.b||0)+1}
  if(g.ins&&isBJ(g.D))got+=g.ins*3;
  S().chips+=got;g.paid=true;s.net=(s.net||0)+got-staked;s.big=Math.max(s.big||0,got-staked);K.save();
  const net=got-staked,d=sum(g.D).t;msg(net>0?`+${fmt(net)}`:net<0?`-${fmt(-net)}`:'Push',g.H.length===1&&g.H[0].nat&&isBJ(g.H[0].c)&&net>0?'Blackjack pays 3 to 2.':isBJ(g.D)?'Dealer has blackjack.':d>21?'Dealer is bust.':g.H.every(h=>sum(h.c).t>21)?'You went bust.':`Dealer has ${d}.`,net>0);
  if(net>0){snd.win();if(net>g.H[0].bet)FX.win(net,g.H[0].bet/2,$('#j-h'));else{FX.burst($('#j-h'),18);FX.stars($('#j-h'),6,60)}}else if(net<0)snd.lose();K.over(N,net?net>0:null);
  phase='bet';if(bet>S().chips)bet=Math.floor(S().chips/10)*10;render();
}
V.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{bet+=+b.dataset.c;snd.chip();clear()});
const clear=()=>{if(g){g=null;hello()}render()};
$('#j-clear').onclick=()=>{bet=0;clear()};$('#j-max').onclick=()=>{bet*=2;snd.chip();clear()};$('#j-deal').onclick=()=>go(deal);
for(const m of['hit','stand','dbl','split'])$('#j-'+m).onclick=()=>go(()=>act(m));
const go=f=>f().catch(e=>{if(e!==GONE)throw e});$('#j-ins').onclick=()=>{if(phase!=='ins')return;const x=g.H[0].bet/2;if(S().chips<x)return render();g.ins=x;S().chips-=x;K.save();snd.chip();go(peek)};$('#j-no').onclick=()=>phase==='ins'&&go(peek);
K.stake(()=>g&&phase!=='bet'&&!g.paid?g.H.reduce((a,h)=>a+h.bet,g.ins):0);
K.games.blackjack={title:'Blackjack',show(){if(phase==='bet'&&bet>S().chips)bet=Math.floor(S().chips/10)*10;if(!g)hello();render()},reset(){rid++;g=null;shoe=[];bet=100;busy=false;phase='bet';hello();render()},
  keys:{h:'#j-hit',s:'#j-stand',d:'#j-dbl',p:'#j-split',n:'#j-deal',i:'#j-ins',x:'#j-no'},
  setup(){const b=K.dlg('Blackjack',`<div class="wal"><span>Your play chips</span><b>${fmt(S().chips)}</b></div>${S().chips<2000?'<button class="sub" id="j-fill">Refill to 20,000 chips, free</button>':''}<form>${K.speeds()}<label class="chk"><input type="checkbox" id="j-tip" ${S().bj.tip!==false?'checked':''}> Tell me the best play each turn</label></form>`);
    b.querySelector('form').onchange=e=>{if(e.target.id==='j-tip')S().bj.tip=e.target.checked;else S().speed=e.target.value;K.save();render()};const f=$('#j-fill');if(f)f.onclick=()=>{K.refill();$('#gd').close();if(phase==='bet'&&!bet)bet=100;render()}},
  stats(){const s=S().bj;K.dlg('Blackjack stats',K.grid([['Hands played',fmt(s.h||0)],['Hands won',fmt(s.w||0)],['Pushes',fmt(s.p||0)],['Win rate',(s.h?Math.round((s.w||0)/s.h*100):0)+'%'],['Blackjacks',fmt(s.b||0)],['Best round',fmt(s.big||0)],['Net chips',(s.net<0?'-':'')+fmt(Math.abs(s.net||0))]]))},
  rules(){K.dlg('Blackjack',`<ul><li>Get closer to 21 than the dealer without going over. Face cards count 10, an ace counts 1 or 11.</li><li>An ace with a ten-value card on the deal is blackjack. It pays 3 to 2 and beats any other 21.</li><li><b>Hit</b> takes a card. <b>Stand</b> ends your turn.</li><li><b>Double</b> doubles your bet for exactly one more card. You can do it on any first two cards, also after a split.</li><li><b>Split</b> turns two cards of equal value into two hands, each with its own bet. You can hold up to four hands. Split aces get one card each, and 21 after a split is not blackjack.</li><li><b>Insurance</b> is offered when the dealer shows an ace. It costs half your bet and pays 2 to 1 if the dealer has blackjack. Over time it loses chips.</li><li>The dealer draws to 16 and stands on every 17. An equal total is a push, so your bet comes back.</li><li>Six decks, shuffled again when fewer than 80 cards are left.</li></ul><h3>The odds</h3><p>Follow the best play shown each turn and the house keeps about 0.5% of your bets over time. Insurance costs about 7.4% of what you put on it.</p><h3>Keyboard</h3><p>H hit, S stand, D double, P split, N deal, I insure, X no insurance.</p>`)}};
})();
