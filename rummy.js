{
/*ENGINE*/
const pt=(c,w)=>c.j||c.r===w?0:c.r>10?10:c.r,wildc=(c,w)=>!!c.j||c.r===w;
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
  const total=a=>a.reduce((s,c)=>s+pt(c,w),0),valid=!real.length&&pure>0&&seq>1&&!!(free?out:true)&&(!spare.length||g.length>2);
  const points=valid?0:Math.min(80,!pure?total(h)-(free&&out?pt(out,w):0):seq<2?total(g.filter(z=>z.t!=='pure').flatMap(z=>z.c))+total(dead):total(real));
  return{cost,g,dead:real,spare,out,valid,points};
}
function throwAway(h,w){ // which card to discard from fourteen
  const s=solve(h,w,1);if(s.valid)return s;const pool=[...s.dead,s.out].filter(c=>c&&!wildc(c,w));if(!pool.length)return s;
  const link=c=>h.reduce((n,d)=>d===c||wildc(d,w)?n:n+(d.r===c.r&&d.s!==c.s?4:d.s===c.s&&d.r!==c.r&&Math.abs(d.r-c.r)<3?(Math.abs(d.r-c.r)===1?5:3):0),0);
  pool.sort((a,b)=>pt(b,w)-link(b)-(pt(a,w)-link(a)));s.out=pool[pool.length>2&&Math.random()<.25?1:0];return s}
function pack(sh){let d=[];for(let k=0;k<2;k++)d=d.concat(sh().map(c=>({...c})));d.push({j:1,r:0,s:1},{j:1,r:0,s:0});for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}d.forEach((c,i)=>c.id=i);return d}
function start(n,sh){const d=pack(sh),P=Array.from({length:n},()=>({h:d.splice(-13),out:false,turns:0,pts:0}));let k=d.length-1;while(d[k].j)k--;const jk=d.splice(k,1)[0],open=[d.pop()];return{P,d,open,jk,w:jk.r,turn:0,over:null}}
function draw(G){if(!G.d.length){const t=G.open.pop();G.d=G.open.sort(()=>Math.random()-.5);G.open=[t]}return G.d.pop()}
const takeable=G=>{const t=G.open[G.open.length-1];return !!t&&(!wildc(t,G.w)||G.open.length===1&&G.first!==false)};
function botDraw(G,p){if(!takeable(G))return false;const t=G.open[G.open.length-1],a=solve(p.h,G.w).cost,b=solve([...p.h,t],G.w,1).cost;return b===0||wildc(t,G.w)||Math.random()<.65&&b<=a-Math.max(4,pt(t,G.w)*.5)}
/*END*/
const{$,fmt,sleep,snd,rnd}=K,N='rummy',VAL=[1,10,50];
const V=K.mount(N,`<main class="stage" id="r-stage"><div class="tbl"><div class="cloth">${K.rgl()}</div></div><div id="r-seats"></div>
<div id="r-mid"><button id="r-stock" aria-label="Draw from the stock"></button><button id="r-open" aria-label="Take the open card"></button><div id="r-jk"><div></div><span>Joker</span></div></div><div id="r-msg" role="status" aria-live="polite"></div><div id="r-win"></div><div id="r-hand"></div></main>
<footer><p class="status" id="r-status"></p><div class="acts"><button id="r-drop">Drop<span></span></button><button id="r-sort">Sort by suit</button><button id="r-disc" class="white">Discard</button><button id="r-dec" class="gold">Declare<span>you can win</span></button><button id="r-next" class="gold" hidden>Deal next round</button></div></footer>`,`
#v-rummy .cloth{background:radial-gradient(ellipse at 50% 35%,#8438a6,#6b2a86 55%,#43165a)}#v-rummy .cloth::after{border-color:#e0a9f5}#v-rummy .rgl{opacity:.25}#v-rummy .tbl{inset:11% 4% 20%}
#v-rummy .seat{top:15%}#v-rummy .n1 .s1{left:50%}#v-rummy .n2 .s1{left:26%}#v-rummy .n2 .s2{left:74%}#v-rummy .n3 .s1{left:16%}#v-rummy .n3 .s2{left:50%}#v-rummy .n3 .s3{left:84%}
#v-rummy .minis{--w:22px;display:none}
#r-mid{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);display:flex;gap:16px;align-items:center;--w:clamp(48px,11.500cqmin,84px);z-index:4}
#r-mid button{background:none;padding:0;min-height:0;border-radius:9px;width:var(--w);height:calc(var(--w)*1.4);transition:transform .2s}#r-mid button.go{animation:bob 1s infinite;box-shadow:0 0 0 4px var(--gold)}#r-mid button:not(:disabled):hover{transform:translateY(-6px)}
#r-jk{text-align:center;font-weight:800;font-size:14px;--w:clamp(36px,8cqmin,60px)}
#r-msg{position:absolute;left:50%;top:57%;transform:translate(-50%,-50%);width:88%;text-align:center;font-weight:600;z-index:3}
#r-hand{position:absolute;left:0;right:0;bottom:2px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;z-index:5;--w:clamp(46px,11.500cqmin,86px);padding:0 4px}
.grp{display:flex;flex-direction:column;align-items:center}.grp>div{display:flex}.grp .card+.card{margin-left:calc(var(--w)*-.42)}.grp>span{font-weight:800;font-size:13px;line-height:18px;border-radius:7px;padding:0 8px;background:#0004;margin-bottom:3px;white-space:nowrap;animation:pop .4s}.grp.pure>span{background:var(--gold);color:var(--ink)}.grp.seq>span{background:#7fd6cf;color:var(--ink)}.grp.set>span{background:#ff9fc1;color:var(--ink)}
#r-hand .card{cursor:pointer;transition:translate .18s cubic-bezier(.2,1.7,.4,1)}#r-hand .card:hover{translate:0 -6px}#r-hand .card.sel{translate:0 -17px}#r-hand .card.sel .fc{outline:4px solid var(--gold)}#r-hand .card.new .fc{box-shadow:0 0 0 3px #7fd6cf}
#r-win{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;width:92%;--w:clamp(34px,7.500cqmin,56px);z-index:5}
.jf{display:grid;place-items:center;height:100%;font:400 calc(var(--w)*.28)/1 var(--show);color:var(--rani);text-align:center}
@media(max-width:620px){#r-hand{--w:min(13.500cqw,58px);gap:4px 9px}#v-rummy .tbl{inset:11% 2% 30%}#r-mid{top:34%}#r-msg{top:49%;font-size:15px}#r-win{top:36%}#v-rummy .acts{min-height:0}#v-rummy .acts button{flex-basis:0!important;padding:4px;font-size:15px}}`);
let G=null,B=[],val=10,sel=null,fresh=null,phase='idle',run=0,give=null,byMeld=true,log=[];
const seat=i=>$(`#r-seats .s${i}`),note=t=>{log.push(t);$('#r-msg').textContent=t},pause=async ms=>{await sleep(ms*K.SP[K.S.speed]*(G?.P[0].out?.5:1));await K.active(N)};
const nm=c=>c.j?'joker':K.R(c.r)+' of '+K.SN[c.s];
function mk(c,o={}){const d=document.createElement('div');d.innerHTML=c?c.j?'<div class="card up"><div><div class="bk"></div><div class="fc"><div class="jf">Joker</div><i class="jk"></i></div></div></div>':K.cardHTML(c,G&&c.r===G.w):K.cardHTML();const e=d.firstChild;if(c&&o.btn){e.tabIndex=0;e.setAttribute('role','button');e.setAttribute('aria-label',nm(c));e.dataset.id=c.id}return e}
const T={pure:'Pure sequence',seq:'Sequence',set:'Set'};
function groups(box,s,o){box.innerHTML='';const add=(t,cs,cls)=>{const g=document.createElement('div');g.className='grp '+cls;g.innerHTML=`<span>${t}</span><div></div>`;cs.forEach(c=>{const e=mk(c,o);if(o?.btn){if(c===sel)e.classList.add('sel');if(c===fresh)e.classList.add('new')}g.lastChild.append(e)});box.append(g)};
  const val=c=>c.r===14?14:c.r,g=s.g.map(x=>({...x,c:x.c.slice().sort((a,b)=>val(a)-val(b))}));if(s.spare.length&&g.length){const t=g.filter(x=>x.t!=='pure')[0]||g[g.length-1];t.c.push(...s.spare)}else if(s.spare.length)s.dead=[...s.dead,...s.spare];
  g.sort((a,b)=>'puseqset'.indexOf(a.t.slice(0,2))-'puseqset'.indexOf(b.t.slice(0,2))).forEach(x=>add(T[x.t],x.c,x.t));
  const d=s.dead.slice().sort((a,b)=>a.s-b.s||a.r-b.r);if(d.length)add(o?.btn?`Unmatched, ${s.points} points`:'Unmatched',d,'')}
let now=null;
function render(){
  if(K.view===N)K.info(`${fmt(val)} ${val===1?'chip':'chips'} a point`);const my=phase==='draw'||phase==='disc',me=G?.P[0];
  B.forEach((b,i)=>{const e=seat(i+1),p=G?.P[i+1],t=e.querySelector('.tag');FX.num(e.querySelector('.plate b'),b.chips,fmt);e.classList.toggle('turn',!!G&&!G.over&&G.turn===i+1&&phase==='bot');e.classList.toggle('packed',!!p?.out);e.classList.toggle('win',G?.over?.w===i+1);
    t.hidden=!p||!p.out&&!G.over;if(p){t.textContent=p.out?'Dropped':G.over?G.over.w===i+1?'Winner':p.pts+' points':'13 cards';t.className='tag'+(p.out?' out':' seen')}e.querySelector('.dl').hidden=true});
  const stk=$('#r-stock'),op=$('#r-open');if(G){if(!stk.firstChild)stk.append(mk());const t=G.open[G.open.length-1],k=t?String(t.id):'';if(op.dataset.k!==k){op.dataset.k=k;op.innerHTML='';if(t){op.append(mk(t));FX.pop(op)}}op.setAttribute('aria-label',t?'Take the open card, '+nm(t):'Open pile');
    const j=$('#r-jk div');if(j.dataset.k!==String(G.jk.id)){j.dataset.k=G.jk.id;j.innerHTML='';j.append(mk(G.jk))}}
  $('#r-mid').style.visibility=G&&!G.over?'':'hidden';stk.disabled=phase!=='draw';op.disabled=phase!=='draw'||!takeable(G);stk.classList.toggle('go',phase==='draw');op.classList.toggle('go',phase==='draw'&&takeable(G));
  if(me){now=solve(me.h,G.w,me.h.length===14?1:0);const s={...now};if(me.h.length===14&&s.out){s.dead=[...s.dead,s.out]}
    if(byMeld)groups($('#r-hand'),s,{btn:1});else{const by=[0,1,2,3].map(x=>me.h.filter(c=>!c.j&&c.s===x).sort((a,b)=>a.r-b.r));by.push(me.h.filter(c=>c.j));const box=$('#r-hand');box.innerHTML='';by.forEach((cs,i)=>{if(!cs.length)return;const g=document.createElement('div');g.className='grp';g.innerHTML=`<span>${i<4?K.SN[i][0].toUpperCase()+K.SN[i].slice(1):'Jokers'}</span><div></div>`;cs.forEach(c=>{const e=mk(c,{btn:1});if(c===sel)e.classList.add('sel');if(c===fresh)e.classList.add('new');g.lastChild.append(e)});box.append(g)})}
    $('#r-hand').style.opacity=me.out?.45:1}
  else $('#r-hand').innerHTML='';
  const end=phase==='end'||phase==='idle';$('#r-next').hidden=!end;$('#r-next').textContent=B.length?'Deal next round':'Choose a table';for(const i of['#r-drop','#r-sort','#r-disc','#r-dec'])$(i).hidden=end;
  const can=phase==='disc'&&now?.valid;$('#r-dec').hidden=end||!can;$('#r-disc').disabled=phase!=='disc'||!sel;$('#r-drop').disabled=phase!=='draw';$('#r-drop span').textContent=me?`costs ${(me.turns?40:20)} points`:'';$('#r-sort').textContent=byMeld?'Sort by suit':'Sort by groups';$('#r-sort').disabled=!me;
  $('#r-status').textContent=`${fmt(K.S.chips)} chips. `+(phase==='draw'?'Your turn. Draw from the stock or take the open card.':phase==='disc'?can?'Your hand is complete. Declare to win!':sel?`Discard the ${nm(sel)}?`:'Tap a card to throw away.':phase==='bot'&&me?.out?'You dropped. Watching the rest.':phase==='bot'?G.turn?`Waiting for ${B[G.turn-1].name}.`:'':phase==='idle'?'Pick a table to start.':'');
}
const ask=p=>new Promise(r=>{phase=p;give=v=>{give=null;phase='wait';r(v)};if(p==='draw')snd.turn();render()});
$('#r-stock').onclick=()=>phase==='draw'&&give('stock');$('#r-open').onclick=()=>phase==='draw'&&takeable(G)&&give('open');$('#r-drop').onclick=()=>phase==='draw'&&give('drop');
$('#r-sort').onclick=()=>{byMeld=!byMeld;snd.card();render();FX.rise($('#r-hand').children,40,14)};
const pickCard=e=>{const el=e.target.closest('.card');if(!el||phase!=='disc')return;const c=G.P[0].h.find(x=>x.id===+el.dataset.id);sel=sel===c?null:c;snd.chip();render()};
$('#r-hand').addEventListener('click',pickCard);$('#r-hand').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickCard(e)}});
$('#r-disc').onclick=()=>phase==='disc'&&sel&&give(['throw',sel]);$('#r-dec').onclick=()=>phase==='disc'&&now.valid&&give(['declare',now.out]);$('#r-next').onclick=()=>B.length?phase==='end'&&round():setup();
const go=(a,b)=>K.fly('dealt',a,b,320,0,$('#r-stage'));
async function round(){
  const me=++run;if(K.S.chips<80*val){setup();return}B.forEach(b=>{if(b.chips<80*val)b.chips=val*(400+rnd(400))});$('#r-win').innerHTML='';log=[];sel=fresh=null;
  const keep=G?.next??rnd(B.length+1);G=start(B.length+1,K.shuffle);G.turn=keep;phase='deal';K.S.rm.n=(K.S.rm.n||0)+1;K.save();note('Dealing thirteen cards each.');render();FX.rise($('#r-hand').querySelectorAll('.card'),38,60);if(!K.still)for(let k=0;k<6;k++)setTimeout(snd.card,k*90);await pause(900);
  while(!G.over){if(me!==run)return;const i=G.turn,p=G.P[i];
    if(p.out){G.turn=(i+1)%G.P.length;continue}
    let act;
    if(!i){const d=await ask('draw');if(me!==run)return;
      if(d==='drop'){p.out=true;p.pts=p.turns?40:20;note(`You drop for ${p.pts} points.`);snd.pack()}
      else{fresh=d==='open'?G.open.pop():draw(G);G.first=false;snd.card();p.h.push(fresh);await go($(d==='open'?'#r-open':'#r-stock'),$('#r-hand'));note(d==='open'?`You take the ${nm(fresh)}.`:`You draw the ${nm(fresh)}.`);const[k,c]=await ask('disc');if(me!==run)return;p.h.splice(p.h.indexOf(c),1);G.open.push(c);sel=fresh=null;snd.card();if(k==='declare')G.over={w:0};else note(`You throw the ${nm(c)}.`)}}
    else{phase='bot';render();await pause(700+Math.random()*500);if(me!==run)return;const a=B[i-1],first=!p.turns,c0=first?solve(p.h,G.w).cost:0;
      if(first&&c0>104+a.ai.tight*8&&Math.random()<.5||p.turns>6&&solve(p.h,G.w).cost>80&&Math.random()<.06){p.out=true;p.pts=first?20:40;K.say(seat(i),'Drop');note(`${a.name} drops for ${p.pts} points.`);snd.pack()}
      else{const o=botDraw(G,p),c=o?G.open.pop():draw(G);G.first=false;p.h.push(c);snd.card();K.say(seat(i),o?'Takes it':'Draws');if(o)note(`${a.name} takes the ${nm(c)}.`);render();await go($(o?'#r-open':'#r-stock'),seat(i).querySelector('.av'));await pause(450);if(me!==run)return;
        const s=throwAway(p.h,G.w);p.h.splice(p.h.indexOf(s.out),1);await go(seat(i).querySelector('.av'),$('#r-open'));if(me!==run)return;G.open.push(s.out);snd.card();if(s.valid)G.over={w:i};else note(`${a.name} throws the ${nm(s.out)}.`)}}
    p.turns++;const L=G.P.map((q,k)=>k).filter(k=>!G.P[k].out);if(!G.over&&L.length===1)G.over={w:L[0],walk:1};
    if(!G.over){do G.turn=(G.turn+1)%G.P.length;while(G.P[G.turn].out);render();await pause(220)}}
  if(me!==run)return;const w=G.over.w;G.next=w;phase='wait';let pot=0;
  G.P.forEach((p,i)=>{if(i===w)return;if(!p.out)p.pts=Math.max(2,solve(p.h,G.w).points);const x=p.pts*val;pot+=x;if(i)B[i-1].chips-=x;else K.S.chips-=x});if(w)B[w-1].chips+=pot;else K.S.chips+=pot;
  const s=K.S.rm,net=w?-G.P[0].pts*val:pot;if(!w){s.w=(s.w||0)+1;s.big=Math.max(s.big||0,pot)}s.net=(s.net||0)+net;K.save();
  render();if(!G.over.walk)groups($('#r-win'),solve(G.P[w].h,G.w),{});else $('#r-win').innerHTML='';FX.rise($('#r-win').children,130,50);snd.card();
  note(G.over.walk?`Everyone else dropped. ${w?B[w-1].name+' wins':'You win'} ${fmt(pot)}.`:`${w?B[w-1].name+' declares and wins':'You declare and win'} ${fmt(pot)}.`);await pause(800);if(me!==run)return;
  if(!w){snd.win();FX.win(pot,val*25,$('#r-win').children.length?$('#r-win'):$('#r-hand'))}else{snd.lose();FX.burst(seat(w).querySelector('.av'),24);FX.shake($('#r-hand'),5);FX.floaty($('#r-hand'),`${G.P[0].pts} points, -${fmt(-net)}`,false)}
  phase='end';render();
}
function setup(){const c=K.S.rm,ch=K.S.chips,o=VAL.map(v=>[v,fmt(v)+(v===1?' chip':' chips'),`up to ${fmt(80*v)} a round`,ch<80*v]);let pick=VAL.includes(c.val)?c.val:10;if(ch<80*pick)pick=1;const mid=G&&!G.over;
  const b=K.dlg('Rummy',`${K.wallet()}<form><fieldset><legend>Value of a point</legend>${K.opts('val',o,pick)}</fieldset><fieldset><legend>Opponents</legend>${K.opts('opp',[[1,'One'],[2,'Two'],[3,'Three']],c.opp||2)}</fieldset>${K.speeds()}<button class="cta" ${ch<80?'disabled style="opacity:.5"':''}>Sit down and play</button>${mid?`<p style="margin:12px 0 0">A new table drops this round and costs you ${G.P[0].turns?40:20} points.</p>`:''}</form>`);K.wire(b,setup);
  b.querySelector('form').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);if(G&&!G.over&&!G.P[0].out){const x=Math.min(K.S.chips,(G.P[0].turns?40:20)*val);K.S.chips-=x;c.net=(c.net||0)-x}if(K.S.chips<80*+d.get('val')){K.save();return setup()}c.val=val=+d.get('val');c.opp=+d.get('opp');K.S.speed=d.get('speed');K.save();$('#gd').close();run++;give=null;G=null;
    B=K.cast(c.opp).map(x=>({...x,chips:val*(400+rnd(400))}));$('#r-stage').className='stage n'+c.opp;$('#r-seats').innerHTML=B.map((p,i)=>K.seat(p,i+1)).join('');round()}}
K.games.rummy={title:'Rummy',setup,show(){render();if(!B.length)setup()},reset(){run++;give=null;G=null;B=[];$('#r-seats').innerHTML='';$('#r-win').innerHTML='';phase='idle';render()},keys:{d:'#r-stock',o:'#r-open',t:'#r-disc',w:'#r-dec',n:'#r-next'},
  stats(){const s=K.S.rm;K.dlg('Rummy stats',K.grid([['Rounds played',fmt(s.n||0)],['Rounds won',fmt(s.w||0)],['Win rate',(s.n?Math.round((s.w||0)/s.n*100):0)+'%'],['Best round',fmt(s.big||0)],['Net chips',(s.net<0?'-':'')+fmt(Math.abs(s.net||0))]])+`<h3>This round</h3><ul id="log">${log.map(t=>`<li>${t}</li>`).join('')||'<li>No round dealt yet.</li>'}</ul>`)},
  rules(){const ex=[['Pure sequence','three or more in a row, one suit, no joker',[[5,1],[6,1],[7,1]]],['Sequence','same, but jokers may fill gaps',[[9,0],[10,0],[11,0]]],['Set','three or four of a rank, all different suits',[[12,0],[12,1],[12,3]]]];
    K.dlg('Indian rummy',`<p>Get your thirteen cards into groups before anyone else. You need at least two sequences, and one of them must be pure.</p>${ex.map(([a,b,c])=>`<div class="rank"><span>${c.map(([r,s])=>K.cardHTML({r,s})).join('')}</span><div><b>${a}</b><br>${b}</div></div>`).join('')}<ul><li>On your turn, draw from the stock or take the open card, then throw one card away.</li><li>Your hand is grouped for you as you play. When it is complete, Declare appears.</li><li>Each round one rank is turned up as the joker. Those cards and the two printed jokers can stand in for any card.</li><li>Once play has started you can't take a joker from the open pile.</li><li>The others pay the winner for unmatched cards: face cards, aces and tens count 10, the rest their number, jokers nothing. The most you can lose is 80.</li><li>Without a pure sequence every card counts. Without a second sequence only the pure ones are safe. Otherwise the least you lose is 2.</li><li>Drop before your first turn for 20 points, or later for 40.</li></ul><h3>Keyboard</h3><p>D draw, O take the open card, T discard, W declare, N next round.</p>`)}};
}
