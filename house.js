{
/*ENGINE*/
const bv=c=>c.r===14?1:c.r>9?0:c.r,bt=a=>a.reduce((t,c)=>t+bv(c),0)%10,lo=c=>c.r===14?1:c.r;
function shoe(n,sh){let d=[];for(let k=0;k<n;k++)d=d.concat(sh());for(let i=d.length-1;i>0;i--){const j=globalThis.K?.rnd?.(i+1)??Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d}
function baccarat(d){const p=[d.pop()],b=[d.pop()];p.push(d.pop());b.push(d.pop());
  if(bt(p)<8&&bt(b)<8){let x=null;if(bt(p)<6){x=d.pop();p.push(x)}const t=bt(b);
    if(x===null?t<6:(v=>t<3||t===3&&v!==8||t===4&&v>1&&v<8||t===5&&v>3&&v<8||t===6&&v>5&&v<8)(bv(x)))b.push(d.pop())}
  const a=bt(p),c=bt(b);return{p,b,w:a>c?'player':c>a?'banker':'tie',a,c,pp:p[0].r===p[1].r,bp:b[0].r===b[1].r}}
function payBac(B,g){const r={};if(B.player)r.player=g.w==='player'?B.player*2:g.w==='tie'?B.player:0;if(B.banker)r.banker=g.w==='banker'?(g.c===6?B.banker*1.5:B.banker*2):g.w==='tie'?B.banker:0;
  if(B.tie)r.tie=g.w==='tie'?B.tie*9:0;if(B.pp)r.pp=g.pp?B.pp*12:0;if(B.bp)r.bp=g.bp?B.bp*12:0;return r}
function payDT(B,a,b){const d=lo(a)-lo(b),r={};if(B.dragon)r.dragon=d>0?B.dragon*2:d===0?B.dragon/2:0;if(B.tiger)r.tiger=d<0?B.tiger*2:d===0?B.tiger/2:0;if(B.tie)r.tie=d===0?B.tie*12:0;if(B.suited)r.suited=d===0&&a.s===b.s?B.suited*51:0;return r}
const WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
function payRou(k,n){if(k[0]==='n')return+k.slice(1)===n?36:0;if(!n)return 0;return{red:RED.has(n)?2:0,black:RED.has(n)?0:2,even:n%2?0:2,odd:n%2?2:0,low:n<19?2:0,high:n>18?2:0,d1:n<13?3:0,d2:n>12&&n<25?3:0,d3:n>24?3:0}[k]}
function vp(c,ev){const x=ev(c),k=Math.floor(x/16**5),a=Math.floor(x/16**4)%16;return k===8?a===14?['Royal flush',800]:['Straight flush',50]:k===7?['Four of a kind',25]:k===6?['Full house',9]:k===5?['Flush',6]:k===4?['Straight',4]:k===3?['Three of a kind',3]:k===2?['Two pair',2]:k===1&&a>10?['Jacks or better',1]:['Nothing',0]}
const N3=['High card','Pair','Flush','Straight','Three of a kind','Straight flush'];
function ev3(c){const v=c.map(x=>x.r).sort((a,b)=>b-a),[a,b,d]=v,f=c[0].s===c[1].s&&c[1].s===c[2].s,q=(k,...z)=>k*4096+z[0]*256+(z[1]||0)*16+(z[2]||0);
  const s=a===14&&b===3&&d===2?3:a-b===1&&b-d===1?a:0;if(s)return q(f?5:3,s);if(a===b&&b===d)return q(4,a);if(f)return q(2,a,b,d);if(a===b)return q(1,a,d);if(b===d)return q(1,b,a);return q(0,a,b,d)}
const PP=[0,1,4,6,30,40],AB=[0,0,0,1,4,5];
function pay3(B,me,dl,play){const r={},x=ev3(me),y=ev3(dl),k=x>>12;if(B.pair)r.pair=PP[k]?B.pair*(PP[k]+1):0;
  if(!play){r.ante=0;return r}const bonus=AB[k]*B.ante,q=y>=12*256;r.ante=bonus+(!q?B.ante*3:x>y?B.ante*4:x===y?B.ante*2:0);return r} // ante and play together
const hl=r=>r===2?[['hi','Higher',12],['eq','Same',1]]:r===14?[['lo','Lower',12],['eq','Same',1]]:[['hi','Higher or same',15-r],['lo','Lower or same',r-1]];
const hlx=(k,total=13)=>Math.max(1,Math.floor(97*total/k)/100),hlok=(g,a,b,r)=>g==='eq'?b===r:r===2||r===14?(g==='hi'?b>r:b<r):g==='hi'?b>=r:b<=r;
function odds(r,deck){return hl(r).map(([k,t])=>[k,t,deck.filter(c=>hlok(k,0,c.r,r)).length]).filter(x=>x[2])}
/*END*/
const{$,fmt,sleep,snd,rnd}=K,css=document.createElement('style');css.textContent=`
.hs{overflow-y:auto;overflow-x:clip;padding:clamp(10px,2vh,22px) 12px;display:grid}
.felt{position:relative;width:100%;max-width:1000px;margin:auto;min-height:100%;border-radius:28px;border:10px solid #5b2413;box-shadow:inset 0 0 0 3px var(--gold),0 12px 0 -2px #32110a;overflow:hidden;display:flex;flex-direction:column;gap:10px;padding:16px 14px;background:var(--felt)}
.felt>*{position:relative}.felt>.rgl{position:absolute;left:50%;top:42%;width:min(560px,96%);opacity:.22}
.play{flex:1;display:flex;align-items:center;justify-content:center;gap:clamp(10px,4vw,54px);--w:clamp(40px,10.500vmin,88px);min-height:150px}
.side{text-align:center;font-weight:800;border-radius:16px;padding:6px 10px;transition:background .3s,transform .3s}.side .cs{display:flex;justify-content:center;gap:4px;min-height:calc(var(--w)*1.4);margin:5px 0;flex-wrap:wrap}
.side.on{background:#ffb52e;color:var(--ink);transform:scale(1.04)}.side small{display:block;font:400 25px/1 var(--show)}
.hmsg{text-align:center;min-height:56px;font-weight:600}.hmsg b{display:block;font:400 clamp(24px,4.500vmin,36px)/1.1 var(--show)}
.spots{display:grid;gap:8px}.spot{position:relative;border-radius:13px;background:#0003;box-shadow:inset 0 0 0 2px #ffffff66;padding:6px 4px;min-height:54px;font-size:16px;transition:background .2s,transform .12s}.spot:not(:disabled):hover{background:#fff3;transform:translateY(-2px)}.spot small{display:block;font-weight:600;font-size:13px;margin-top:2px}
.spot.won{background:var(--gold);color:var(--ink);animation:glow .5s 4 alternate}.spot.lost{opacity:.5}
.spot i{position:absolute;right:-4px;top:-8px;z-index:2;font:800 13px/1 Mukta,sans-serif;background:#fff;color:var(--ink);border-radius:20px;padding:6px 8px;border:3px dashed var(--rani);animation:pop .35s cubic-bezier(.2,1.8,.4,1)}
.trail{display:flex;gap:5px;justify-content:center;min-height:26px;overflow:hidden}.trail span{min-width:26px;height:26px;padding:0 6px;border-radius:13px;background:#0004;font:800 13px/26px Mukta,sans-serif;text-align:center;animation:pop .4s}
.tray{display:flex;gap:8px;justify-content:center;margin:0 auto 9px}.tray button{width:52px;height:52px;border-radius:50%;border:5px dashed #fff;font-size:15px;padding:0;box-shadow:0 3px 0 #042a31;transition:transform .18s cubic-bezier(.2,1.8,.4,1)}.tray [aria-pressed=true]{transform:translateY(-7px) scale(1.1);outline:3px solid var(--gold);outline-offset:2px}
.hsf .acts button{min-height:52px}@media(max-width:560px){.hsf .acts{min-height:0}.hsf .acts button{flex-basis:0!important}.felt{border-width:7px;padding:12px 8px;border-radius:22px}.play{min-height:120px}.hmsg{min-height:50px;font-size:15px}}
.rnums{grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;grid-column:1/-1;display:grid}.rnums .spot{min-height:38px;padding:0;border-radius:8px;font-size:15px}.rnums .z{grid-column:1/-1;background:#14863f}.rnums .rd{background:#c4122f}.rnums .bl{background:#1d1a1a}.rnums .spot.won{background:var(--gold)}
@media(max-width:620px){.rnums{grid-template-columns:repeat(6,minmax(0,1fr))}}
.wh{position:relative;width:clamp(150px,34vmin,290px);aspect-ratio:1;flex:none}.wh svg{display:block;width:100%;height:100%}.wh .ball{position:absolute;inset:0}.wh .ball i{position:absolute;left:50%;top:0;width:6.500%;aspect-ratio:1;margin-left:-3.250%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#cfd3da);box-shadow:0 2px 3px #0009}
.dice{display:flex;gap:34px;perspective:700px;padding:16px}.die{width:74px;height:74px;position:relative;transform-style:preserve-3d}.die div{position:absolute;inset:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 12px #c9b6a6;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:10px;backface-visibility:hidden}.die u{width:13px;height:13px;border-radius:50%;background:var(--red);place-self:center}
.vpc{display:flex;gap:6px;--w:min(16.500vw,112px);justify-content:center}.vpc button{background:none;padding:0;min-height:0;border-radius:10px;transition:transform .2s cubic-bezier(.2,1.6,.4,1)}.vpc button[aria-pressed=true]{transform:translateY(-10px)}.vpc em{display:block;font:800 14px/24px Mukta,sans-serif;height:24px}
.ptab{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 8px;font-size:14px;font-weight:600}.ptab span{display:flex;justify-content:space-between;background:#0003;border-radius:7px;padding:2px 9px;transition:.2s}.ptab .on{background:var(--gold);color:var(--ink);animation:glow .5s 5 alternate}@media(max-width:620px){.ptab{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ladder{font:400 clamp(34px,7vmin,60px)/1 var(--show);color:var(--gold)}`;document.head.append(css);
const CH=[[10,'#0f6b75'],[100,'#b8155a'],[500,'#7a2e8e'],[1000,'#c4122f'],[5000,'#1d1a1a']];
const dieHTML=`<div class="die">${[[[2,2]],[[1,1],[3,3]],[[1,1],[2,2],[3,3]],[[1,1],[1,3],[3,1],[3,3]],[[1,1],[1,3],[2,2],[3,1],[3,3]],[[1,1],[1,3],[2,1],[2,3],[3,1],[3,3]]].map((p,i)=>`<div style="transform:${['','rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)'][i]} translateZ(37px)">${p.map(([r,c])=>`<u style="grid-area:${r}/${c}"></u>`).join('')}</div>`).join('')}</div>`;
const FACE=[[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]];

function house(o){
  const id=o.id,V=K.mount(id,`<main class="hs"><div class="felt" style="--felt:radial-gradient(ellipse at 50% 30%,${o.bg[0]},${o.bg[1]})">${K.rgl()}<div class="play">${o.html}</div><div class="hmsg" role="status" aria-live="polite"><b></b><span></span></div><div class="spots" style="grid-template-columns:repeat(${o.cols||o.spots.length},minmax(0,1fr))">${o.spotHTML||o.spots.map(([k,t,d,sp])=>`<button class="spot" data-s="${k}" ${sp?`style="grid-column:span ${sp}"`:''}>${t}<small>${d}</small></button>`).join('')}</div><div class="trail" aria-label="Recent results"></div></div></main>
  <footer class="hsf"><p class="status"></p><div class="tray">${CH.map(([v,c])=>`<button data-c="${v}" style="background:${c}" aria-label="Chip ${v}">${v>=1000?v/1000+'k':v}</button>`).join('')}</div><div class="acts base"><button data-a="clear">Clear</button><button data-a="dbl">Double</button><button data-a="go" class="gold">${o.go||'Deal'}<span></span></button></div><div class="acts pick" hidden></div></footer>`);
  const q=s=>V.querySelector(s),spots=[...V.querySelectorAll('.spot')],name=k=>q(`[data-s="${k}"]`);let B={},chip=100,phase='bet',st='',used=false,trail=[],rid=0,live=0;const GONE={};K.stake(()=>live);
  const sum=()=>Object.values(B).reduce((a,b)=>a+b,0),S=()=>K.S,msg=(a,b='')=>{const e=q('.hmsg b');if(e.textContent!==a)FX.pop(e);e.textContent=a;q('.hmsg span').textContent=b};
  const ctx={q,msg,get bets(){return B},left:()=>S().chips,wait:async ms=>{const r=rid;await sleep(K.still?ms*.5:ms*K.SP[S().speed]);await K.active(id);if(r!==rid)throw GONE},
    async card(box,c,up=true){snd.card();const e=K.newCard(typeof box==='string'?q(box):box,c,up,q('.hmsg'));await ctx.wait(330);return e},flip(e){snd.card();e.classList.add('up');FX.stars(e,5,30)},
    extra(x){if(S().chips<x)return false;S().chips-=x;ctx.put+=x;live=ctx.put;K.save();snd.chip();return true},
    choose(list,text=''){st=text;return new Promise(r=>{const p=q('.pick');p.innerHTML=list.map(([k,t,d,c,off],i)=>`<button data-k="${k}" class="${c||''}" ${off?'disabled':''}>${t}<span>${d||''}</span></button>`).join('');p.querySelectorAll('button').forEach(b=>b.onclick=()=>{p.innerHTML='';p.hidden=true;st='';ctx.redo=null;render();r(b.dataset.k)});p.hidden=false;snd.turn();render()})},
    update(){const p=q('.pick');},put:0};
  function render(){
    const t=sum(),bet=phase==='bet';if(K.view===id)K.info(o.info||'');
    spots.forEach(e=>{const v=B[e.dataset.s]||0,i=e.querySelector('i');e.disabled=!bet;e.setAttribute('aria-label',e.textContent.replace(/\s+/g,' ')+(v?', bet '+v:''));if(!v)i?.remove();else if(!i||i.dataset.v!==String(v)){i?.remove();e.insertAdjacentHTML('beforeend',`<i data-v="${v}">${v>=1000?+(v/1000).toFixed(1)+'k':v}</i>`)}});
    q('.tray').hidden=q('.base').hidden=!bet&&!q('.pick').hidden;V.querySelectorAll('[data-c]').forEach(b=>{b.disabled=!bet;b.setAttribute('aria-pressed',+b.dataset.c===chip)});
    q('[data-a=clear]').disabled=!bet||!t;q('[data-a=dbl]').disabled=!bet||!t||t*2>S().chips;q('[data-a=go]').disabled=!bet||!t||t>S().chips||o.need&&!B[o.need];q('[data-a=go] span').textContent=t?fmt(t):'';
    q('.status').textContent=`${fmt(S().chips)} chips. ${bet?S().chips<10?'Open Setup for a free refill.':t>S().chips?'Your bets are more than you have. Clear some.':t?'':'Pick a chip, then tap where to bet.':st}`;
  }
  const tidy=()=>{if(used){used=false;spots.forEach(e=>e.classList.remove('won','lost'));o.clear(ctx);msg(o.start)}};
  spots.forEach(e=>e.onclick=()=>{if(phase!=='bet')return;tidy();const k=e.dataset.s;if(sum()+chip>S().chips){q('.status').textContent='Not enough chips for that.';FX.shake(q('.tray'));return}B[k]=(B[k]||0)+chip;snd.chip();render()});
  V.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{chip=+b.dataset.c;snd.chip();render()});
  q('[data-a=clear]').onclick=()=>{B={};tidy();snd.pack();render()};q('[data-a=dbl]').onclick=()=>{tidy();for(const k in B)B[k]*=2;snd.chip();render()};
  q('[data-a=go]').onclick=async()=>{
    const t=sum();if(phase!=='bet'||!t||t>S().chips||o.need&&!B[o.need])return;tidy();used=true;phase='play';const my=rid;S().chips-=t;ctx.put=live=t;K.save();msg('');render();
    Object.keys(B).slice(0,8).forEach((k,i)=>K.fly('fly',q('.status'),name(k),330,i*40,V.querySelector('.hs')));
    let g;try{g=await o.play(ctx)}catch(e){if(e===GONE)return;throw e}if(my!==rid)return;let got=0;for(const k in g.ret)got+=Math.floor(g.ret[k]);
    K.daily?.beforeScore();S().chips+=got;live=0;const net=got-ctx.put,s=S().hg[id]??={};s.n=(s.n||0)+1;if(net>0)s.w=(s.w||0)+1;s.net=(s.net||0)+net;s.big=Math.max(s.big||0,net);K.save();
    spots.forEach(e=>{const k=e.dataset.s;if(g.hit?.includes(k)||g.ret[k]>B[k])e.classList.add('won');else if(B[k]&&!g.ret[k])e.classList.add('lost')});
    msg(g.msg,`${g.sub?g.sub+' ':''}${net>0?`You win ${fmt(net)}.`:net<0?`You lose ${fmt(-net)}.`:'Your bet comes back.'}`);
    if(net>0){snd.win();FX.win(net,ctx.put/2,q('.play'));Object.keys(g.ret).filter(k=>g.ret[k]>0).slice(0,6).forEach((k,i)=>K.fly('fly',name(k)||q('.play'),q('.status'),520,i*70,V.querySelector('.hs')))}else if(net<0){snd.lose();FX.shake(q('.play'),6);FX.floaty(q('.hmsg'),'-'+fmt(-net),false)}
    if(net)K.over(id,net>0);
    if(g.tag){trail.push(g.tag);if(trail.length>12)trail.shift();q('.trail').innerHTML=trail.map(([t,c])=>`<span style="background:${c}">${t}</span>`).join('')}
    phase='bet';if(sum()>S().chips)B={};render();
  };
  o.clear(ctx);msg(o.start);
  K.games[id]={title:o.title,show(){if(phase==='bet'&&sum()>S().chips)B={};if(phase==='bet'&&!sum()&&!used){const d=o.def||o.spots[0][0];if(S().chips>=100)B[d]=100}render()},reset(){rid++;live=0;phase='bet';st='';B={};trail=[];q('.trail').innerHTML='';const p=q('.pick');p.innerHTML='';p.hidden=true;used=true;tidy();render()},keys:{n:`#v-${id} [data-a=go]`,c:`#v-${id} [data-a=clear]`},
    setup(){const b=K.dlg(o.title,`${K.wallet()}<form>${K.speeds()}</form>`);K.wire(b,K.games[id].setup);b.querySelector('form').onchange=e=>{S().speed=e.target.value;K.save()}},
    stats(){const s=S().hg[id]||{};K.dlg(o.title+' stats',K.grid([['Rounds played',fmt(s.n||0)],['Rounds won',fmt(s.w||0)],['Win rate',(s.n?Math.round((s.w||0)/s.n*100):0)+'%'],['Best round',fmt(s.big||0)],['Net chips',(s.net<0?'-':'')+fmt(Math.abs(s.net||0))]]))},
    rules(){K.dlg(o.title,`<ul>${o.rules.map(x=>`<li>${x}</li>`).join('')}</ul><p>Pick a chip, then tap a spot to bet. Your bets stay down for the next round until you clear them.</p><h3>Keyboard</h3><p>N ${(o.go||'Deal').toLowerCase()}, C clear bets.</p>`)}};
}
const side=(k,t)=>`<div class="side" data-x="${k}">${t}<div class="cs"></div><small></small></div>`,box=k=>`[data-x=${k}] .cs`,wipe=c=>{c.q('.play').querySelectorAll('.side').forEach(e=>{e.classList.remove('on');e.querySelector('.cs').innerHTML='';e.querySelector('small').textContent=''})},sm=(c,k,t)=>c.q(`[data-x=${k}] small`).textContent=t,lit=(c,k)=>{const e=c.q(`[data-x=${k}]`);e.classList.add('on');FX.ring(e,160)};

house({id:'andar-bahar',title:'Andar Bahar',bg:['#e2611f','#9c330a'],start:'Andar or Bahar?',info:'Andar pays 0.9 to 1',html:side('joker','Joker')+`<div>${side('andar','Andar')}${side('bahar','Bahar')}</div>`,
  spots:[['andar','Andar','pays 0.9 to 1'],['bahar','Bahar','pays 1 to 1']],clear:wipe,
  rules:['One card, the joker, is turned up.','Cards are then dealt one at a time to Andar (inside) and Bahar (outside), starting with Andar.','The side that gets the first card of the same rank as the joker wins.','Andar gets the first card, so it wins slightly more often, about 51.5% of the time. That is why it pays 0.9 to 1 and Bahar pays 1 to 1.'],
  async play(c){const d=K.shuffle(),j=d.pop();await c.card(box('joker'),j);await c.wait(400);let n=0,x,k;
    do{k=n%2?'bahar':'andar';x=d.pop();const b=c.q(box(k));b.style.setProperty('--w','clamp(34px,7.500vmin,60px)');if(b.children.length>3)b.firstChild.remove();snd.card();K.newCard(b,x,true,c.q('.hmsg'));n++;sm(c,k,Math.ceil(n/2)+(Math.ceil(n/2)===1?' card':' cards'));await c.wait(n>14?130:260)}while(x.r!==j.r);
    lit(c,k);const A=c.bets;return{ret:{andar:k==='andar'&&A.andar?A.andar*1.9:0,bahar:k==='bahar'&&A.bahar?A.bahar*2:0},hit:[k],msg:`${k==='andar'?'Andar':'Bahar'} wins`,sub:`Matched on card ${n}.`,tag:k==='andar'?['A','#c4122f']:['B','#2348a8']}}});

house({id:'dragon-tiger',title:'Dragon Tiger',bg:['#b91c3a','#6d0a1f'],start:'Dragon or Tiger?',info:'One card each, aces low',html:side('dragon','Dragon')+side('tiger','Tiger'),cols:2,
  spots:[['dragon','Dragon','pays 1 to 1'],['tiger','Tiger','pays 1 to 1'],['tie','Tie','pays 11 to 1'],['suited','Suited tie','pays 50 to 1']],clear:wipe,
  rules:['One card goes to Dragon and one to Tiger. The higher card wins. Aces are low, kings are high and suits don\'t matter.','If both cards have the same rank, Dragon and Tiger bets lose half.','A tie pays 11 to 1. A tie in the same suit pays 50 to 1.','Cards come from eight decks, shuffled every round.'],
  async play(c){const d=shoe(8,K.shuffle),a=d.pop(),b=d.pop(),x=await c.card(box('dragon'),a,false),y=await c.card(box('tiger'),b,false);await c.wait(450);c.flip(x);await c.wait(700);c.flip(y);await c.wait(750);
    const w=lo(a)>lo(b)?'dragon':lo(b)>lo(a)?'tiger':'tie';if(w!=='tie')lit(c,w);return{ret:payDT(c.bets,a,b),hit:w==='tie'&&a.s===b.s?['tie','suited']:[w],msg:w==='tie'?'It\'s a tie':(w==='dragon'?'Dragon':'Tiger')+' wins',tag:w==='tie'?['T','#14863f']:w==='dragon'?['D','#c2410c']:['T','#c98a00']}}});

house({id:'baccarat',title:'Baccarat',bg:['#9c1650','#560726'],start:'Player, banker or tie?',info:'Banker winning on 6 pays half',html:side('player','Player')+side('banker','Banker'),cols:6,
  spots:[['player','Player','pays 1 to 1',2],['tie','Tie','pays 8 to 1',2],['banker','Banker','pays 1 to 1',2],['pp','Player pair','pays 11 to 1',3],['bp','Banker pair','pays 11 to 1',3]],clear:wipe,
  rules:['Closest to 9 wins. Tens and face cards are worth 0, aces 1, and only the last digit of the total counts.','Both sides get two cards. An 8 or 9 ends the round at once.','Otherwise the player side draws a third card on 0 to 5, and the banker side draws by the fixed casino table.','Player and banker pay 1 to 1, but a banker win with a total of 6 pays half. On a tie those bets come back.','A pair bet wins if the first two cards on that side have the same rank. Cards come from eight decks, shuffled every round.'],
  async play(c){const g=baccarat(shoe(8,K.shuffle)),e=[];for(const[k,x]of[['player',g.p[0]],['banker',g.b[0]],['player',g.p[1]],['banker',g.b[1]]])e.push(await c.card(box(k),x,false));await c.wait(300);
    c.flip(e[0]);await c.wait(260);c.flip(e[2]);sm(c,'player',bt(g.p.slice(0,2)));await c.wait(650);c.flip(e[1]);await c.wait(260);c.flip(e[3]);sm(c,'banker',bt(g.b.slice(0,2)));await c.wait(700);
    if(g.p[2]){await c.card(box('player'),g.p[2]);sm(c,'player',g.a);await c.wait(500)}if(g.b[2]){await c.card(box('banker'),g.b[2]);sm(c,'banker',g.c);await c.wait(500)}
    if(g.w!=='tie')lit(c,g.w);const hit=[g.w];if(g.pp)hit.push('pp');if(g.bp)hit.push('bp');return{ret:payBac(c.bets,g),hit,msg:g.w==='tie'?`Tie at ${g.a}`:`${g.w==='player'?'Player':'Banker'} wins, ${Math.max(g.a,g.c)} to ${Math.min(g.a,g.c)}`,tag:g.w==='tie'?['T','#14863f']:g.w==='player'?['P','#2348a8']:['B','#c4122f']}}});

house({id:'seven',title:'7 up 7 down',bg:['#0f8a77','#075548'],start:'Over, under or exactly 7?',info:'Two dice',go:'Roll',html:`<div class="dice">${dieHTML}${dieHTML}</div>`,
  spots:[['down','7 down','2 to 6 pays 1 to 1'],['seven','Lucky 7','pays 4 to 1'],['up','7 up','8 to 12 pays 1 to 1'],['dbl','Any double','pays 4 to 1']],cols:2,clear(){},
  rules:['Two dice are rolled and their total decides the round.','7 down wins on 2 to 6 and 7 up wins on 8 to 12. Both pay 1 to 1.','Lucky 7 wins on exactly 7 and pays 4 to 1.','Any double wins when both dice match and pays 4 to 1.'],
  async play(c){const v=[rnd(6)+1,rnd(6)+1];[...c.q('.dice').children].forEach((e,i)=>{const[x,y]=FACE[v[i]-1],z=`rotateX(${x-14}deg) rotateY(${y+(i?-16:16)}deg)`;e.style.transform=z;if(!K.still)e.animate([{transform:`translate3d(${i?220:-220}px,-190px,0) rotateX(${x-900-i*180}deg) rotateY(${y+760}deg) rotateZ(300deg)`},{transform:`translate3d(0,0,0) rotateX(${x-300}deg) rotateY(${y+200}deg) rotateZ(60deg)`,offset:.5},{transform:`translate3d(0,-46px,0) rotateX(${x-110}deg) rotateY(${y+80}deg) rotateZ(18deg)`,offset:.7},{transform:z}],{duration:1150+i*160,easing:'cubic-bezier(.2,.7,.4,1)'})});
    [0,180,330,520,760].forEach(t=>setTimeout(()=>K.tone(180+Math.random()*120,.05,0,'square',.05),t));await c.wait(1450);FX.ring(c.q('.dice'),130);const t=v[0]+v[1],w=t<7?'down':t>7?'up':'seven',A=c.bets,d=v[0]===v[1],ret={};
    for(const k in A)ret[k]=k===w?A[k]*(k==='seven'?5:2):k==='dbl'&&d?A[k]*5:0;return{ret,hit:d?[w,'dbl']:[w],msg:`${v[0]} and ${v[1]} make ${t}`,tag:[t,t<7?'#2348a8':t>7?'#c4122f':'#c98a00']}}});

const seg=360/37,wheel=`<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="99" fill="#5b2413"/><circle r="93" fill="#ffb52e"/><circle r="90" fill="#3a1509"/><g class="spin">${WHEEL.map((n,i)=>{const a=(seg/2)*Math.PI/180,x=Math.sin(a)*78,y=-Math.cos(a)*78;return`<g transform="rotate(${i*seg})"><path d="M0 0L${-x} ${y}A78 78 0 0 1 ${x} ${y}z" fill="${!n?'#14863f':RED.has(n)?'#c4122f':'#1d1a1a'}" stroke="#ffd98e" stroke-width=".7"/><text y="-66" text-anchor="middle" font-size="8.500" font-weight="800" fill="#fff" font-family="Mukta,sans-serif">${n}</text></g>`}).join('')}<circle r="44" fill="#6e2f18" stroke="#ffb52e" stroke-width="2"/><circle r="20" fill="#ffb52e"/><path d="M0-38V38M-38 0H38" stroke="#ffb52e" stroke-width="6" stroke-linecap="round"/><circle r="9" fill="#5b2413"/></g></svg><div class="ball"><i></i></div>`;
let wa=0,ba=0;
house({id:'roulette',title:'Roulette',bg:['#1b7d49','#0a4526'],start:'Place your bets',info:'Single zero wheel',go:'Spin',html:`<div class="wh">${wheel}</div>`,cols:6,def:'red',
  spots:[['red','Red','']],spotHTML:`<div class="rnums"><button class="spot z" data-s="n0">0</button>${Array.from({length:36},(_,i)=>`<button class="spot ${RED.has(i+1)?'rd':'bl'}" data-s="n${i+1}">${i+1}</button>`).join('')}</div>`+[['d1','1 to 12','2 to 1',2],['d2','13 to 24','2 to 1',2],['d3','25 to 36','2 to 1',2],['low','1 to 18','1 to 1',2],['red','Red','1 to 1',2],['even','Even','1 to 1',2],['high','19 to 36','1 to 1',2],['black','Black','1 to 1',2],['odd','Odd','1 to 1',2]].map(([k,t,d,n])=>`<button class="spot" data-s="${k}" style="grid-column:span ${n};${k==='red'?'background:#c4122f':k==='black'?'background:#1d1a1a':''}">${t}<small>${d}</small></button>`).join(''),
  clear(){},rules:['Bet on a single number, or on a group of numbers, then spin.','A single number pays 35 to 1. Each dozen pays 2 to 1. Red, black, odd, even, 1 to 18 and 19 to 36 pay 1 to 1.','The wheel has one zero. When the ball lands there, every group bet loses.','You can cover as many spots as you like in one spin.'],
  async play(c){const n=rnd(37),i=WHEEL.indexOf(n),g=c.q('.spin'),b=c.q('.ball'),dot=c.q('.ball i'),w0=wa,b0=ba;wa=w0+360*3+rnd(360);const want=((wa+i*seg)%360+360)%360;ba=b0-360*7;ba+=want-((ba%360)+360)%360;
    c.q('.hs')?.scrollTo?.({top:0,behavior:'smooth'});const T=K.still?0:4600*Math.max(.6,K.SP[K.S.speed]),e='cubic-bezier(.12,.55,.25,1)';g.style.transform=`rotate(${wa}deg)`;b.style.transform=`rotate(${ba}deg)`;dot.style.top='19%';
    if(T){c.msg('Round it goes');g.animate([{transform:`rotate(${w0}deg)`},{transform:`rotate(${wa}deg)`}],{duration:T,easing:e});b.animate([{transform:`rotate(${b0}deg)`},{transform:`rotate(${ba}deg)`}],{duration:T,easing:e});dot.animate([{top:'4%'},{top:'4%',offset:.55},{top:'17%',offset:.7},{top:'10%',offset:.76},{top:'20%',offset:.85},{top:'15%',offset:.9},{top:'19%'}],{duration:T});
      let t=0,k=0;while(t<T*.93){const s=t;setTimeout(()=>K.view==='roulette'&&K.tone(900+Math.random()*300,.025,0,'square',.025),s);t+=45+k*k*.9;k++}}
    await sleep(T+350);await K.active('roulette');FX.ring(dot,90);const ret={};for(const k in c.bets)ret[k]=c.bets[k]*payRou(k,n);const hit=['n'+n,...['red','black','even','odd','low','high','d1','d2','d3'].filter(k=>payRou(k,n))];return{ret,hit,msg:`${n}${n?RED.has(n)?' red':' black':''}`,tag:[n,!n?'#14863f':RED.has(n)?'#c4122f':'#1d1a1a']}}});

house({id:'three-card',title:'Three card poker',bg:['#6f48c2','#3c1f7a'],start:'Ante up',info:'Dealer needs queen high',html:side('you','You')+side('dealer','Dealer'),need:'ante',
  spots:[['ante','Ante','needed to play'],['pair','Pair plus','pays up to 40 to 1']],clear:wipe,
  rules:['Bet the ante and get three cards. Then play, which costs one more ante, or fold and lose it.','The dealer needs queen high or better. If not, the ante pays 1 to 1 and your play bet comes back.','If the dealer qualifies, the better hand wins 1 to 1 on both bets. Equal hands get both back.','With three cards a straight beats a flush. Order: straight flush, three of a kind, straight, flush, pair, high card.','Ante bonus when you play: straight 1 to 1, three of a kind 4 to 1, straight flush 5 to 1.','Pair plus looks only at your cards: pair 1, flush 4, straight 6, three of a kind 30, straight flush 40 to 1.'],
  async play(c){const d=K.shuffle(),me=[],dl=[];for(let i=0;i<3;i++){me.push(d.pop());dl.push(d.pop())}const e=[];for(let i=0;i<3;i++){await c.card(box('you'),me[i]);e.push(await c.card(box('dealer'),dl[i],false))}sm(c,'you',N3[ev3(me)>>12]);const A=c.bets.ante,x=ev3(me);
    let k;do k=await c.choose([['fold','Fold','lose the ante'],['play','Play',fmt(A),'gold',c.left()<A]],c.left()<A?'You don’t have the chips to play on. Folding is all that is left.':x>=12*256+6*16+4?'Good enough to play: queen, six, four or better.':'Below queen, six, four. Folding is the safer move.');while(k==='play'&&!c.extra(A)); // the chips may have gone elsewhere since the buttons were drawn
    await c.wait(200);for(const y of e){c.flip(y);await c.wait(280)}sm(c,'dealer',N3[ev3(dl)>>12]);await c.wait(500);const y=ev3(dl),q=y>=12*256;
    if(k==='play')lit(c,!q||x>y?'you':x<y?'dealer':'you');return{ret:pay3(c.bets,me,dl,k==='play'),msg:k==='fold'?'You folded':!q?'Dealer doesn\'t qualify':x>y?'You win':x===y?'Equal hands':'Dealer wins',tag:k==='fold'?['F','#555']:!q||x>y?['W','#14863f']:x===y?['=','#c98a00']:['L','#c4122f']}}});

const VT=[['Royal flush',800],['Straight flush',50],['Four of a kind',25],['Full house',9],['Flush',6],['Straight',4],['Three of a kind',3],['Two pair',2],['Jacks or better',1]];
house({id:'video-poker',title:'Video poker',bg:['#2c6ed6','#12377f'],start:'Jacks or better',info:'One draw, jacks or better',html:`<div style="width:100%"><div class="ptab">${VT.map(([n,p])=>`<span data-p="${n}">${n}<b>${p}</b></span>`).join('')}</div><div class="vpc" style="margin-top:14px">${'<button aria-pressed="false" disabled><em></em></button>'.repeat(5)}</div></div>`,
  spots:[['bet','Your bet','times the number shown above']],clear(c){c.q('.vpc').querySelectorAll('button').forEach(b=>{b.querySelector('.card')?.remove();b.querySelector('em').textContent='';b.setAttribute('aria-pressed',false)});c.q('.ptab').querySelectorAll('.on').forEach(e=>e.classList.remove('on'))},
  rules:['You get five cards. Tap the ones you want to keep, then draw to replace the rest once.','A pair of jacks or better gets your bet back. Better hands pay more, up to 800 times the bet for a royal flush.','The number beside each hand is what you get back for each chip you bet.'],
  async play(c){const d=K.shuffle(),h=d.splice(-5),bs=[...c.q('.vpc').children];for(let i=0;i<5;i++)await c.card(bs[i],h[i]);const mark=()=>{const[n]=vp(h,K.ev);c.q('.ptab').querySelectorAll('span').forEach(e=>e.classList.toggle('on',e.dataset.p===n))};mark();
    bs.forEach((b,i)=>{b.disabled=false;b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);b.querySelector('em').textContent=on?'Hold':'';snd.chip()}});
    await c.choose([['draw','Draw','tap cards to hold them first','gold']],'Tap the cards you want to keep.');bs.forEach(b=>b.disabled=true);
    for(let i=0;i<5;i++)if(bs[i].getAttribute('aria-pressed')!=='true'){h[i]=d.pop();bs[i].querySelector('.card').remove();await c.card(bs[i],h[i])}mark();await c.wait(350);const[n,p]=vp(h,K.ev);return{ret:{bet:c.bets.bet*p},msg:n,tag:[p,p>1?'#14863f':p?'#c98a00':'#c4122f']}}});

house({id:'hi-lo',title:'Hi-lo',bg:['#d4226b','#7d0c3c'],start:'How high can you climb?',info:'Aces high, cash out any time',go:'Start',html:side('was','Last card')+side('now','Now')+`<div style="text-align:center"><div class="ladder">x1</div><span>your multiplier</span></div>`,
  spots:[['bet','Your bet','grows with every right guess']],clear(c){wipe(c);c.q('.ladder').textContent='x1'},
  rules:['A card is turned up. Guess if the next one will be higher or lower.','Each right guess multiplies your bet. Riskier guesses multiply it more. A wrong guess loses everything.','An equal card counts as right, except on a 2 or an ace, where "same" is its own bet.','Aces are high. One shuffled deck per climb. The odds count the remaining cards. The multiplier includes a 3% margin before rounding, with a minimum of 1×.','Cash out any time after your first right guess. The climb stops at 1,000 times your bet.'],
  async play(c){const deck=K.shuffle();let x=1,n=0,cur=deck.pop();await c.card(box('now'),cur);for(;;){
      const total=deck.length,choices=odds(cur.r,deck)
      const o=choices.map(([k,t,f],i)=>[k,t,`x${hlx(f,total)} (${(f/total*100).toFixed(1)}%)`,i?'pink':'white']);if(n)o.push(['cash','Cash out',fmt(Math.floor(c.bets.bet*x)),'gold']);
      const k=await c.choose(o,n?`${n} right so far.`:'Higher or lower?');if(k==='cash')return{ret:{bet:c.bets.bet*x},msg:`Cashed out at x${+x.toFixed(2)}`,tag:['x'+(+x.toFixed(1)),'#14863f']};
      const f=choices.find(y=>y[0]===k)[2],nx=deck.pop();c.q(box('was')).innerHTML='';c.q(box('was')).append(...c.q(box('now')).childNodes);const e=await c.card(box('now'),nx,false);await c.wait(250);c.flip(e);await c.wait(550);
      if(!hlok(k,0,nx.r,cur.r)){FX.shake(c.q('[data-x=now]'),10);return{ret:{bet:0},msg:`Wrong after ${n} right`,tag:[n,'#c4122f']}}
      n++;x=Math.min(1000,x*hlx(f,total));const l=c.q('.ladder');l.textContent='x'+(+x.toFixed(2));FX.pop(l);FX.burst(l,12+n*5);FX.stars(l,n+3);K.tone(440*2**(Math.min(n,20)/12),.18);cur=nx;if(!deck.length)return{ret:{bet:c.bets.bet*x},msg:'Deck cleared!',tag:['52','#14863f']};if(x>=1000)return{ret:{bet:c.bets.bet*1000},msg:'Top of the ladder!',tag:['1000','#c98a00']}}}});
}
