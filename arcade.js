(()=>{
const{$,fmt,sleep,snd,tone}=K,T2=Math.PI*2,css=document.createElement('style');css.textContent=`
.ar{position:relative;display:grid;place-items:center;padding:8px;min-height:0;overflow:hidden}.ar canvas{display:block;touch-action:none;border-radius:20px;box-shadow:0 0 0 4px var(--gold),0 0 0 11px #5b2413,0 14px 0 9px #32110a;cursor:pointer;margin-bottom:8px}
.aover{position:absolute;inset:0;display:grid;place-items:center;z-index:5;background:#0007;animation:fade .25s}.aover>div{background:var(--pale);color:var(--ink);border-radius:20px;padding:20px 24px 22px;text-align:center;width:min(300px,86%);box-shadow:0 20px 50px #000a;animation:dlg .4s cubic-bezier(.2,1.3,.4,1);line-height:1.35}.aover b{display:block;font:400 28px/1.1 var(--show);color:var(--rani)}.aover big{display:block;font:400 60px/1 var(--show);margin:10px 0 4px}.aover p{margin:0;font-weight:600}.aover p.nb{color:var(--rani);font-weight:800;font-size:18px}.aover button{background:var(--gold);color:var(--ink);border-radius:13px;min-height:56px;margin-top:16px;font-size:19px;width:100%;box-shadow:0 4px 0 #c57f00}.ended .acts button:not([data-a=new]){opacity:.45;pointer-events:none}.aover button.quiet{background:none;box-shadow:none;min-height:44px;margin:6px 0 -10px;font-size:16px;color:var(--rani2)}
.hud{display:flex;justify-content:center;gap:clamp(14px,5vw,44px);margin:0 0 8px;text-align:center;font-size:14px;line-height:1.1}.hud b{display:block;font:400 25px/1 var(--show);color:#ffd98e}
#app .arf .hud{font-size:13px;gap:8px;justify-content:space-around;max-width:560px;margin:0 auto 9px;color:#c5dde0}#app .arf .hud b{font:800 22px/1.05 Mukta,sans-serif;font-variant-numeric:tabular-nums}#app .arf .hud span:first-child b{color:#fff}
@media(min-width:1000px) and (min-height:541px){#app .arf .hud{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 10px;margin:0 0 6px;font-size:15px;max-width:none}#app .arf .hud b{font-size:27px}#app .arf .hud span:first-child{grid-column:1/-1}#app .arf .hud span:first-child b{font:400 52px/1 var(--show);color:#ffd98e}#app .arf .powers{flex-direction:column;margin:0;max-width:none}#app .arf .powers button{font-size:16px;padding:11px 14px;flex:none}#app .arf .powers small{font-size:14px}#app .rail .arf .acts button:only-of-type,#app .rail .arf .acts button:first-child:nth-last-child(2){grid-column:1/-1}}
@media(max-height:500px) and (min-width:560px){#app .arf{justify-content:safe center;gap:7px;padding-block:6px}#app .arf .hud{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:0;font-size:12px}#app .arf .hud b{font-size:18px}#app .arf .hud .hb{display:none}#app .arf .powers{margin:0}#app .arf .powers button{min-height:44px;padding:4px 8px}#app .arf .acts{gap:6px}#app .arf .acts button{min-height:44px;font-size:14px}.aover>div{display:grid;grid-template-columns:auto 1fr;gap:0 18px;width:min(440px,94%);padding:12px 18px;text-align:left}.aover b{grid-column:1/-1}.aover big{font-size:44px;grid-row:2/4}.aover button{min-height:46px;margin-top:8px;grid-column:1/-1}}
@media(max-width:560px){.arf .acts{min-height:0}.arf .acts button{flex-basis:0}}`;document.head.append(css);
/* jewels, drawn once per size */
const JC=[['#ff4d5e','#a30c27'],['#ffb52e','#b86400'],['#4fd36b','#0c7a33'],['#42b4ff','#0b4fa8'],['#b676ff','#5a1fa0'],['#ff8fd0','#b8286f'],['#f4f7ff','#8a9cc4'],['#ff8a3c','#b03a05'],['#3ee0d0','#077a78'],['#ffe45c','#c08f00']],JN=[6,4,8,5,3,10,6,4,7,12],SP={};
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return`rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join()})`};
function jewel(k,r){const id=k+'_'+r;if(SP[id])return SP[id];const S=3,c=document.createElement('canvas');c.width=c.height=Math.ceil(r*2.4*S);const x=c.getContext('2d');x.scale(S,S);x.translate(r*1.2,r*1.2);const n=JN[k],[lt,dk]=JC[k],a0=n===4?(k===1?Math.PI/4:0):-Math.PI/2,q=n===3?1.12:1,P=(f)=>Array.from({length:n},(_,i)=>[Math.cos(a0+i/n*T2)*r*f*q,Math.sin(a0+i/n*T2)*r*f*q+(n===3?r*.14:0)]),A=P(1),B=P(.56);
  x.lineJoin='round';x.beginPath();A.forEach(p=>x.lineTo(p[0],p[1]+r*.09));x.closePath();x.fillStyle=x.strokeStyle='#0006';x.lineWidth=r*.14;x.fill();x.stroke();
  for(let i=0;i<n;i++){const j=(i+1)%n,m=a0+(i+.5)/n*T2,l=(Math.cos(m+2.3)+1)/2;x.beginPath();x.moveTo(...A[i]);x.lineTo(...A[j]);x.lineTo(...B[j]);x.lineTo(...B[i]);x.closePath();x.fillStyle=x.strokeStyle=l>.6?mix(lt,'#ffffff',(l-.6)*1.3):mix(dk,lt,l/.6);x.lineWidth=.8;x.fill();x.stroke()}
  const g=x.createLinearGradient(-r*.5,-r*.6,r*.5,r*.6);g.addColorStop(0,mix(lt,'#ffffff',.55));g.addColorStop(.5,lt);g.addColorStop(1,mix(lt,dk,.45));x.beginPath();B.forEach(p=>x.lineTo(...p));x.closePath();x.fillStyle=g;x.fill();x.beginPath();A.forEach(p=>x.lineTo(...p));x.closePath();x.strokeStyle=mix(dk,'#000000',.25);x.lineWidth=1.2;x.stroke();
  x.fillStyle='#ffffffd0';x.beginPath();x.ellipse(-r*.22,-r*.28,r*.17,r*.09,-.7,0,T2);x.fill();return SP[id]=c}
const gem=(x,k,r,cx,cy,s=1,a=0)=>{const c=jewel(k,r),w=r*2.4*s;x.save();x.translate(cx,cy);if(a)x.rotate(a);x.drawImage(c,-w/2,-w/2,w,w);x.restore()};
const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};

const challenges={
  bubble:['misses per row',7,5,3],
  jewels:['starting moves',32,25,18],
  'gem-drop':['shakes',5,3,1],
  blocks:['starting rows',2,4,6],
  mahjong:['shuffles',5,3,1]
}
const boosts={
 jewels:[['Prism','Clear a cross','Tap a jewel to clear its row and column. Tap Prism again to cancel.'],['+5 moves','Keep playing','Adds five moves to the current level.']],
 bubble:[['Frost','3 safe misses','Your next three misses do not advance the row.'],['Wild shot','Pop on contact','Your next shot pops its group, even a single bubble.']],
 'gem-drop':[['Lift','Remove top gem','Removes the highest gem in the jar.'],['+2 shakes','Refill','Adds two shakes.']],
 blocks:[['Row blast','Clear top row','Removes the highest row of blocks.'],['Freeze','2 safe moves','No new rows for your next two moves.']],
 mahjong:[['Magnet','Match a pair','Removes a free matching pair.'],['+2 shuffles','Refill','Adds two more shuffles.']]
}
function arcade(o){
  const id=o.id,V=K.mount(id,`<main class="ar"><canvas aria-label="${o.title}" role="img"></canvas><div class="aover" hidden></div></main><footer class="arf"><div class="hud" role="status"></div><div class="powers" aria-label="Power-ups"></div><div class="acts">${o.btns.map(([k,t,c])=>`<button data-a="${k}" class="${c||''}">${t}</button>`).join('')}<button data-a="new" class="gold">New game</button></div></footer>`);
  V.style.background=`linear-gradient(${o.bg[0]}cc,${o.bg[1]}ee)`;const C=V.querySelector('canvas'),x=C.getContext('2d'),M=V.querySelector('.ar'),O=V.querySelector('.aover');let z=1,now=0,timers=[],rest=0,seen=0,bgd=null,started=false,g=null,score=0,hudT='',run=0;
  const sv=()=>K.S.ar[id]??={}
  const choices=['Easy','Normal','Hard'].map((t,i)=>[i+1,t,challenges[id][i+1]+' '+challenges[id][0]])
  const level=()=>[1,2,3].includes(sv().difficulty)?sv().difficulty:2
  const a={get limit(){return challenges[id][level()]},get level(){return level()},W:o.w,H:o.h,V,get score(){return score},get run(){return run},
    add(n,X,Y){n=Math.round(n);score+=n;if(X!=null)a.text('+'+fmt(n),X,Y)},at:(X,Y)=>{const r=C.getBoundingClientRect(),b=$('#app').getBoundingClientRect();return[r.left-b.left+X*z,r.top-b.top+Y*z]},
    burst:(X,Y,n,c,p)=>FX.burst(a.at(X,Y),n,c,p),ring:(X,Y,s,c)=>FX.ring(a.at(X,Y),s,c),stars:(X,Y,n,s)=>FX.stars(a.at(X,Y),n,s),text:(t,X,Y)=>FX.floaty(a.at(X,Y),t),
    wait:ms=>new Promise(ok=>timers.push([now+ms,ok])), // on the game's own clock, so it rests when the game does. false: the round is over
    card(t,big,sub,label,f){O.innerHTML=`<div role="dialog" aria-label="${t}"><b>${t}</b><big>${big}</big>${sub}<button>${label}</button></div>`;O.hidden=false;O.querySelector('button').onclick=()=>{O.hidden=true;f()};O.querySelector('button').focus({preventScroll:true})},
    // a power-up that saves the game is used by itself: nobody should lose with it still in hand
    rescue(i,t){if(!charges[i])return false;spend(i);if(t)FX.banner(t);return true},
    over(t){if(g.dead)return;const{best,pay,s}=bank();g.dead=true;paintPowers();V.classList.add('ended');if(best){snd.win();FX.win(pay,pay/5||1,M)}else snd.pack();const r=run;setTimeout(()=>r===run&&a.card(t,fmt(score),`<p class="${best?'nb':''}">${best?'Your best yet!':`Best ${fmt(s.best)}`}</p><p>${pay?`${fmt(pay)} play chips earned`:'20 points make one play chip'}</p>`,'Play again',reset),best?1900:600)}};
  // write the score down and pay for it: when a game ends, and when a new one replaces it
  function bank(){K.daily?.beforeScore();const s=sv(),pay=Math.floor(score/20),best=score>0&&score>(s.best||0);s.n=(s.n||0)+1;s.tot=(s.tot||0)+score;s.best=Math.max(s.best||0,score);K.S.chips+=pay;K.save();K.over(id,best?true:null);return{best,pay,s}}
  function fit(){const w=M.clientWidth-34,h=M.clientHeight-40;if(w<50||h<50)return;z=Math.min(w/o.w,h/o.h,2.3);const d=Math.min(2,devicePixelRatio||1);C.style.width=o.w*z+'px';C.style.height=o.h*z+'px';C.width=o.w*z*d;C.height=o.h*z*d;z2=z*d;draw()}let z2=1;
  function draw(ahead=0){if(!g)return;x.setTransform(z2,0,0,z2,0,0);x.clearRect(0,0,o.w,o.h);if(!bgd){bgd=x.createLinearGradient(0,0,0,o.h);bgd.addColorStop(0,o.bg[2]);bgd.addColorStop(1,o.bg[3])}x.fillStyle=bgd;x.fillRect(0,0,o.w,o.h);g.frame(x,ahead);const h=[['Score',fmt(score)],...g.hud(),['Best',fmt(Math.max(score,sv().best||0))]],t=h.join();if(t!==hudT){hudT=t;V.querySelector('.hud').innerHTML=h.map(([k,v])=>`<span${k==='Best'?' class="hb"':''}><b>${v}</b>${k}</span>`).join('')}}
  // motion runs in fixed steps, so a game plays at one speed on every screen. A board at rest keeps its last picture
  const DT=1/(o.hz||120),clock=K.ticker(id,{hz:o.hz||120,step(dt){now+=dt*1000;if(timers.length){const due=timers.filter(t=>t[0]<=now);if(due.length){timers=timers.filter(t=>t[0]>now);due.forEach(t=>t[1](true))}}g?.step(dt)},
    draw(f,t){const d=Math.min(.1,(t-seen)/1000);seen=t;rest=g?.still?.()?rest+d:0;if(rest<.8)draw(f*DT)}});
  new MutationObserver(()=>{if(V.hidden)clock.stop()}).observe(V,{attributes:true,attributeFilter:['hidden']});
  const wake=()=>{rest=0};V.addEventListener('pointerdown',wake);V.addEventListener('pointermove',wake);V.addEventListener('click',wake);addEventListener('keydown',e=>{if(K.view!==id)return;wake();if(!g||g.dead||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest?.('button,input')&&(e.key==='Enter'||e.key===' '))return;if(g.key?.(e.key))e.preventDefault()});
  const tray=V.querySelector('.powers')
  let charges=[]
  function paintPowers(){
    tray.querySelectorAll('button').forEach((btn,i)=>{
      btn.disabled=!charges[i]||!!g?.dead
      btn.setAttribute('aria-pressed',String(!!g?.armed?.(i)))
      btn.querySelector('em').textContent=charges[i]
      btn.querySelector('small').textContent=g?.caption?.(i)||boosts[id][i][1]
    })
  }
  function makePowers(){
    charges=[1,1]
    tray.innerHTML=boosts[id].map(([name,short,details],i)=>`<button type="button" data-power="${i}" title="${details}"><i aria-hidden="true">${i?'✦':'◆'}</i><span>${name}<small>${short}</small></span><em>1</em></button>`).join('')
    tray.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
      if(!charges[i]||g.dead)return
      const result=g.boost(i)
      if(result===false){FX.shake(btn,4);return}
      if(result!==null)spend(i)
      else paintPowers()
      wake()
    })
    paintPowers()
  }
  function spend(i){charges[i]--;paintPowers();snd.chip();FX.pop(tray.children[i])}
  a.spend=spend;a.refresh=paintPowers
  function reset(){run++;rest=0;score=0;O.hidden=true;V.classList.remove('ended');timers.splice(0).forEach(t=>t[1](false));g=o.make(a);makePowers();K.info(choices[level()-1][1]+" · "+o.info);hudT='';draw()}
  const pt=e=>{const r=C.getBoundingClientRect();return[(e.clientX-r.left)/z,(e.clientY-r.top)/z]};
  C.addEventListener('pointerdown',e=>{if(e.button)return;try{C.setPointerCapture(e.pointerId)}catch{}if(g&&!g.dead)g.down?.(...pt(e))});C.addEventListener('pointermove',e=>{if(g&&!g.dead)g.move?.(...pt(e),e.buttons>0)});C.addEventListener('pointerup',e=>{if(g&&!g.dead)g.up?.(...pt(e))});C.addEventListener('pointercancel',()=>g?.cancel?.());
  V.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(b.dataset.a==='new')return K.games[id].setup();if(g&&!g.dead)g[b.dataset.a]?.()});const ro=new ResizeObserver(fit);ro.observe(M);
  const keys={n:`#v-${id} [data-a=new]`};o.btns.forEach(b=>b[3]&&(keys[b[3]]=`#v-${id} [data-a=${b[0]}]`));
  K.games[id]={title:o.title,keys,get g(){return g},a,show(){if(!started){started=true;reset()}K.info(choices[level()-1][1]+" · "+o.info);requestAnimationFrame(()=>{if(V.hidden)return;fit();clock.start()})},reset(){started=false},
    setup(){const b=K.dlg(o.title,`<fieldset><legend>Difficulty</legend>${K.opts("difficulty",choices,level())}</fieldset><p>Best score: ${fmt(sv().best||0)}. A new game ends the one on the board and pays for its score.</p><button class="cta">Start a new game</button>`);b.querySelector('.cta').onclick=()=>{sv().difficulty=+b.querySelector('[name=difficulty]:checked').value;K.save();$('#gd').close();if(started&&g&&!g.dead&&score>0)bank();reset()}},
    stats(){const s=sv();K.dlg(o.title+' stats',K.grid([['Games finished',fmt(s.n||0)],['Best score',fmt(s.best||0)],['Average score',fmt(s.n?Math.round(s.tot/s.n):0)]]))},
    rules(){K.dlg(o.title,`<ul>${o.rules.map(r=>`<li>${r}</li>`).join('')}</ul><h3>Power-ups · once per game</h3><ul>${boosts[id].map(([t,,d])=>`<li><b>${t}</b> · ${d}</li>`).join('')}<li>Every 20 points earn one play chip when the game ends.</li></ul>`)}};
}
K.arcade=arcade;K.gem=gem;K.rr=rr;

/* ---------- bubble shooter ---------- */
const BC=[['#ff5d73','#b10f35'],['#ffc53f','#c07600'],['#45c8ff','#0a63b5'],['#5fdc78','#128a3c'],['#c183ff','#6224ad'],['#ff9a4a','#b84a08']],BS={};
function ball(k,R){if(BS[k])return BS[k];const c=document.createElement('canvas');c.width=c.height=R*4+8;const x=c.getContext('2d');x.scale(2,2);x.translate(R+2,R+2);const g=x.createRadialGradient(-R*.35,-R*.4,R*.1,0,0,R);g.addColorStop(0,'#fff');g.addColorStop(.28,BC[k][0]);g.addColorStop(1,BC[k][1]);x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,T2);x.fill();x.strokeStyle='#fff9';x.fillStyle='#fffa';x.lineWidth=1.700;x.beginPath();const q=R*.4;
  if(k===0)x.arc(0,1,q,0,T2);if(k===1)x.rect(-q,-q+1,q*2,q*2);if(k===2){x.moveTo(0,-q+1);x.lineTo(q,q+1);x.lineTo(-q,q+1);x.closePath()}if(k===3){x.moveTo(0,-q);x.lineTo(q,1);x.lineTo(0,q+2);x.lineTo(-q,1);x.closePath()}if(k===4){x.moveTo(-q,1);x.lineTo(q,1);x.moveTo(0,1-q);x.lineTo(0,1+q)}if(k===5){x.moveTo(-q,-q+1);x.lineTo(q,q+1);x.moveTo(q,-q+1);x.lineTo(-q,q+1)}x.stroke();x.fillStyle='#ffffffcc';x.beginPath();x.ellipse(-R*.36,-R*.48,R*.26,R*.15,-.6,0,T2);x.fill();return BS[k]=c}
/*ENGINE-U*/
/* the rows are offset by half a bubble. par says which of them are the short ones, and flips when a row is added on top */
const colsU=(r,par)=>(r+par)%2?10:11,atU=(g,r,c)=>g[r]?.[c]??null;
const nearU=(r,c,par)=>{const o=(r+par)%2;return[[r,c-1],[r,c+1],[r-1,c-1+o],[r-1,c+o],[r+1,c-1+o],[r+1,c+o]].filter(([i,j])=>i>=0&&j>=0&&j<colsU(i,par))};
function groupU(g,r,c,par){const k=atU(g,r,c),seen=new Set([r+','+c]),q=[[r,c]],out=[];while(q.length){const p=q.pop();out.push(p);for(const[u,v]of nearU(p[0],p[1],par))if(atU(g,u,v)===k&&!seen.has(u+','+v)){seen.add(u+','+v);q.push([u,v])}}return out}
function looseU(g,par){const ok=new Set,q=[];(g[0]||[]).forEach((v,j)=>{if(v!=null){ok.add('0,'+j);q.push([0,j])}});while(q.length){const p=q.pop();for(const[u,v]of nearU(p[0],p[1],par))if(atU(g,u,v)!=null&&!ok.has(u+','+v)){ok.add(u+','+v);q.push([u,v])}}const out=[];g.forEach((w,r)=>w.forEach((k,c)=>{if(k!=null&&!ok.has(r+','+c))out.push([r,c,k])}));return out}
const kindsU=g=>[...new Set(g.flat().filter(k=>k!=null))];
// a new row leans towards its neighbours' colours, less so at higher levels. When only a few colours are left it brings back no others, so a board can always be finished
function rowU(g,r,par,level,R=Math.random,left=kindsU(g)){const n=Math.min(6,3+level),pal=left.length>2?left:[...Array(n).keys()],lean=Math.max(.25,.55-level*.04),row=[],w=colsU(r,par);for(let c=0;c<w;c++){const nb=nearU(r,c,par).map(([i,j])=>i===r?row[j]:atU(g,i,j)).filter(k=>k!=null);row.push(nb.length&&R()<lean?nb[R()*nb.length|0]:pal[R()*pal.length|0])}return row}
function levelU(level,R=Math.random){const g=[],n=Math.min(9,4+level);for(let r=0;r<n;r++)g.push(rowU(g,r,0,level,R,[]));return g}
const scoreU=n=>n*10+Math.max(0,n-3)*10;
/*END-U*/
arcade({id:'bubble',title:'Bubble pop',w:360,h:520,bg:['#5a2a9a','#1d0f4a','#3a1c7a','#150a38'],info:'Match three or more',btns:[['swap','Swap bubble','','s']],
  rules:['Aim and let go to shoot. Bubbles bounce off the side walls. Drag back below the launcher to cancel a shot.','Three or more touching bubbles of one colour pop. Anything left hanging falls for double points.','A miss fills the row meter. A pop removes one miss. Easy adds a row at 7 misses, Normal at 5 and Hard at 3.','Tap the launcher to swap the two waiting bubbles. You only ever get colours that are still on the board.','Clear the board to reach the next level. The game ends when bubbles cross the dashed line.','Keyboard: the left and right arrows aim, the up arrow shoots and S swaps.'],
  make(a){const R=16,DY=27.700,SX=180,SY=486,MAX=15,HIT=(R*1.72)**2;let P=[],grid=[],par=0,lvl=0,miss=0,cur=0,nx=0,shot=null,fall=[],aim=-Math.PI/2,aiming=false,off=0,pops=[],frost=0,wild=false,path=null;
    const pos=(r,c)=>[R+4+c*2*R+((r+par)%2?R:0),R+4+r*DY],rand=n=>Math.random()*n|0,pick=()=>{const k=kindsU(grid);return k.length?k[rand(k.length)]:rand(Math.min(6,3+lvl))};
    const moved=()=>{P=[];grid.forEach((w,r)=>w.forEach((k,c)=>{if(k!=null)P.push([...pos(r,c),k])}));path=null};
    function level(){lvl++;par=0;miss=0;grid=levelU(lvl);cur=pick();nx=pick();off=-120;moved()}level();
    const cell=(X,Y)=>{let b=null,bd=1e9;for(let r=0;r<MAX+1;r++)for(let c=0;c<colsU(r,par);c++){if(atU(grid,r,c)!=null)continue;const[x,y]=pos(r,c),d=(x-X)**2+(y-Y)**2;if(d<bd&&(!r||nearU(r,c,par).some(([i,j])=>atU(grid,i,j)!=null))){bd=d;b=[r,c]}}return b};
    const touch=(x,y)=>{if(y<R+4)return true;for(const[u,v]of P)if((u-x)**2+(v+off-y)**2<HIT)return true;return false};
    function land(){const[r,c]=cell(shot.x,shot.y-off),k=shot.k;while(grid.length<=r)grid.push(Array(colsU(grid.length,par)).fill(null));grid[r][c]=k;shot=null;tone(240,.07);const set=groupU(grid,r,c,par);
      if(set.length>2||wild){wild=false;a.refresh();set.forEach(([i,j],n)=>{const[x,y]=pos(i,j);grid[i][j]=null;pops.push({x,y,k,t:-n*.035})});a.add(scoreU(set.length),...pos(r,c));
        const f=looseU(grid,par);for(const[i,j,kk]of f){const[x,y]=pos(i,j);grid[i][j]=null;fall.push({x,y,k:kk,vx:(Math.random()-.5)*90,vy:-60-Math.random()*60})}
        if(f.length){a.add(f.length*20);a.text(`${f.length} dropped!`,180,230);if(f.length>4){snd.win();FX.stars(a.at(180,220),14,110)}}miss=Math.max(0,miss-1)}
      else if(frost){frost--;a.refresh()}else if(++miss>=a.limit){miss=0;par^=1;grid.unshift(rowU([[],...grid],0,par,lvl));off=-DY;tone(130,.25,0,'sawtooth',.05)}
      while(grid.length&&grid[grid.length-1].every(v=>v==null))grid.pop();const left=kindsU(grid);
      if(!left.length){a.add(lvl*500,180,200);snd.win();FX.fireworks(5);FX.banner('Level '+(lvl+1));level()}
      else if(grid.length>MAX-1){grid.forEach((w,i)=>w.forEach((k,j)=>{if(k!=null){const[x,y]=pos(i,j);fall.push({x,y,k,vx:0,vy:-Math.random()*200})}}));grid=[];a.over('Out of room')}
      else{if(!left.includes(cur))cur=pick();if(!left.includes(nx))nx=pick()} // a colour that has just left the board is no use to anyone
      moved()}
    const setAim=(X,Y)=>{const v=Math.max(-Math.PI+.16,Math.min(-.16,Math.atan2(Math.min(Y,SY-12)-SY,X-SX)));if(v!==aim){aim=v;path=null}};
    const fire=()=>{if(shot||off<-1)return;shot={x:SX,y:SY,vx:Math.cos(aim)*860,vy:Math.sin(aim)*860,k:cur};cur=nx;nx=pick();snd.card()};
    function trace(){path=[];let x=SX,y=SY,dx=Math.cos(aim)*4,dy=Math.sin(aim)*4,n=0;for(;n<400;n++){x+=dx;y+=dy;if(x<R+2){x=R+2;dx=-dx}else if(x>358-R){x=358-R;dx=-dx}if(touch(x,y))break;path.push([x,y])}path.end=off>-1?cell(x,y):null}
    return{boost(i){if(shot||aiming)return false;if(i)wild=true;else frost=3},grid:()=>grid,
      caption:i=>i?(wild?'Next shot ready':''):(frost?frost+' protected':''),still:()=>!shot&&!aiming&&!pops.length&&!fall.length&&off>-.3&&path,
      hud:()=>[['Level',lvl],['Shots to new row',a.limit-miss]],swap(){if(shot)return;[cur,nx]=[nx,cur];snd.card()},move(X,Y){if(Y<SY||aiming)setAim(X,Y)},
      down(X,Y){if(Y>SY-30&&X>SX-90&&X<SX+34)return this.swap();setAim(X,Y);aiming=true},cancel(){aiming=false},up(X,Y){if(!aiming)return;aiming=false;if(Y>SY+4)return;setAim(X,Y);fire()},
      key(k){if(k==='ArrowLeft'||k==='ArrowRight'){aim=Math.max(-Math.PI+.16,Math.min(-.16,aim+(k==='ArrowLeft'?-.035:.035)));path=null}else if(k==='ArrowUp'||k===' '||k==='Enter')fire();else return false;return true},
      step(dt){if(off<0){off+=-off*Math.min(1,dt*9);if(off>-.2)off=0;path=null}
        if(shot)for(let s=0;s<2&&shot;s++){shot.x+=shot.vx*dt/2;shot.y+=shot.vy*dt/2;if(shot.x<R+2){shot.x=R+2;shot.vx=Math.abs(shot.vx);tone(420,.04)}else if(shot.x>358-R){shot.x=358-R;shot.vx=-Math.abs(shot.vx);tone(420,.04)}if(touch(shot.x,shot.y))land()}
        if(pops.length)pops=pops.filter(p=>{p.t+=dt;if(p.t>=0&&!p.b){p.b=1;a.burst(p.x,p.y,9,[BC[p.k][0],'#fff'],.6);tone(500+Math.random()*500,.06)}return p.t<.17});
        if(fall.length)fall=fall.filter(f=>{f.vy+=900*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;return f.y<560})},
      frame(x,ahead){const line=R+4+(MAX-1)*DY+4,near=grid.length>MAX-4;x.strokeStyle=near?'#ff8b98':'#ffffff66';x.setLineDash([7,7]);x.lineWidth=2;x.beginPath();x.moveTo(0,line);x.lineTo(360,line);x.stroke();x.setLineDash([]);
        const D=(k,X,Y,s=1)=>{const w=(R*2+4)*s;x.drawImage(ball(k,R),X-w/2,Y-w/2,w,w)};for(const[X,Y,k]of P)D(k,X,Y+off);
        if(!shot&&!this.dead){if(!path)trace();x.fillStyle=BC[cur][0];for(let i=6;i<path.length;i+=4){x.globalAlpha=Math.max(.2,1-i/170);x.beginPath();x.arc(path[i][0],path[i][1],3.200,0,T2);x.fill()}if(path.end){const[X,Y]=pos(...path.end);x.globalAlpha=.75;x.strokeStyle=BC[cur][0];x.lineWidth=2.500;x.beginPath();x.arc(X,Y,R-2,0,T2);x.stroke()}x.globalAlpha=1}
        x.fillStyle='#0004';x.beginPath();x.arc(SX,SY,27,0,T2);x.fill();x.save();x.translate(SX,SY);x.rotate(aim+Math.PI/2);x.fillStyle='#ffb52e';x.beginPath();x.moveTo(-9,-22);x.lineTo(0,-40);x.lineTo(9,-22);x.fill();x.restore();if(!this.dead){D(cur,SX,SY);D(nx,SX-62,SY+8,.8)}x.fillStyle='#fff';x.font='600 15px Mukta';x.textAlign='center';x.fillText('Next',SX-104,SY+13);for(let i=0;i<a.limit;i++){x.globalAlpha=i<a.limit-miss?1:.25;x.fillStyle='#ffd98e';x.beginPath();x.arc(SX+58+i*15,SY+8,5,0,T2);x.fill()}x.globalAlpha=1;
        if(shot)D(shot.k,shot.x+shot.vx*ahead,shot.y+shot.vy*ahead);
        for(const p of pops){if(p.t<0)D(p.k,p.x,p.y);else{x.globalAlpha=Math.max(0,1-p.t*6);D(p.k,p.x,p.y,1+p.t*5);x.globalAlpha=1}}for(const f of fall)D(f.k,f.x,f.y)}}}});

/* ---------- match three ---------- */
/*ENGINE-J*/
const N8=8;
// each level asks for a little more than the last. Points over the target count towards the next one
const goalJ=l=>1500+450*(l-1)+30*(l-1)**2,extraJ=l=>Math.max(12,19-(l>>1));
function matchJ(b,p){ // what the lines on the board clear, and the special jewels they leave. p: the two squares just swapped
  const rs=runs(b),kill=new Map(),make=[],cnt={};rs.forEach(r=>r.c.forEach(([i,j])=>{cnt[i+','+j]=(cnt[i+','+j]||0)+1;kill.set(i+','+j,1)}));const used=new Set;
  for(const r of rs){const at=r.c.find(([i,j])=>p?.some(([u,v])=>u===i&&v===j))||r.c[r.c.length>>1],x=r.c.find(([i,j])=>cnt[i+','+j]>1),put=(q,g)=>{if(!used.has(q.join()))used.add(q.join()),make.push([...q,g])};if(r.c.length>4)put(at,{t:7});else if(x)put(x,{t:r.t,sp:'area'});else if(r.c.length===4)put(at,{t:r.t,sp:r.d?'col':'row'})}
  return rs.length?{kill,make}:null}
function spreadJ(b,kill){ // special jewels that are hit take others with them. Returns the ones that went off
  const q=[...kill.keys()],gone=new Set,off=[];while(q.length){const s=q.pop(),[i,j]=s.split(',').map(Number),g=b[i][j];if(!g||gone.has(s))continue;gone.add(s);if(g.sp)off.push([i,j,g]);const add=(u,v)=>{if(u>=0&&v>=0&&u<8&&v<8&&b[u][v]&&!kill.has(u+','+v)){kill.set(u+','+v,1);q.push(u+','+v)}};
    if(g.sp==='row')for(let k=0;k<8;k++)add(i,k);if(g.sp==='col')for(let k=0;k<8;k++)add(k,j);if(g.sp==='area')for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)add(i+u,j+v)}return off}
function runs(b){const o=[];for(let d=0;d<2;d++)for(let i=0;i<N8;i++)for(let j=0;j<N8;){const g=(k)=>d?b[k][i]:b[i][k],t=g(j)?.t;let k=j+1;while(k<N8&&t!=null&&t<7&&g(k)?.t===t)k++;if(t!=null&&t<7&&k-j>2)o.push({d,t,c:Array.from({length:k-j},(_,q)=>d?[j+q,i]:[i,j+q])});j=k}return o}
function anyMove(b){const sw=(r,c,u,v)=>{[b[r][c],b[u][v]]=[b[u][v],b[r][c]]};for(let r=0;r<N8;r++)for(let c=0;c<N8;c++)for(const[u,v]of[[r,c+1],[r+1,c]]){if(u>=N8||v>=N8)continue;if(b[r][c].t===7||b[u][v].t===7)return[[r,c],[u,v]];sw(r,c,u,v);const ok=runs(b).length;sw(r,c,u,v);if(ok)return[[r,c],[u,v]]}return null}
/*END-J*/
arcade({id:'jewels',title:'Jewels',w:360,h:360,bg:['#4a1a78','#160a36','#35195f','#1a0c38'],info:'Swap to match three',btns:[['hint','Hint','','h'],['mix','Shuffle','','m']],
  rules:['Swap two neighbours to line up three or more of the same jewel. Drag a jewel, or tap one and then the other.','Four in a row makes a striped jewel that clears a whole line. An L or T shape makes a glowing one that blasts everything around it.','Five in a row makes a star. Swap it with any jewel to clear that colour.','Reach the target before you run out of moves to go up a level. Shuffling costs one move.'],
  make(a){const Z=44,O=4+Z/2;let b=[],lvl=1,moves=a.limit,goal=goalJ(1),base=0,cur=null,busy=false,sel=null,dn=null,idle=0,tip=null,fx=[],bd=null;const R=n=>Math.random()*n|0,px=c=>O+c*Z,mk=(r,c,y)=>({t:R(7),x:px(c),y,s:1});
    const fill=()=>{do{b=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>mk(r,c,px(r)-380-(7-r)*20-c*10)))}while(runs(b).length||!anyMove(b))};fill();
    async function resolve(p){let chain=0;for(let m;m=matchJ(b,p);p=null){await blow(m.kill,++chain,m.make);if(!await drop())return}
      if(a.score-base>=goal){while(a.score-base>=goal){base+=goal;lvl++;goal=goalJ(lvl);moves=Math.max(moves,0)+extraJ(lvl)}snd.win();FX.fireworks(6);FX.banner('Level '+lvl,`next target ${fmt(goal)}`);if(!await a.wait(700))return}
      if(moves<1&&a.rescue(1,'+5 moves!'))moves+=5;
      if(moves<1)return a.over('Out of moves');if(!anyMove(b)){FX.banner('Shuffle!');shuffle()}busy=false}
    async function blow(kill,chain,make=[]){for(const[i,j,g]of spreadJ(b,kill)){if(g.sp==='area'){a.ring(px(j),px(i),110);tone(120,.35,0,'sawtooth',.06)}else{fx.push({k:g.sp,x:px(j),y:px(i),t:0});tone(180,.3,0,'sawtooth',.05)}}
      const pts=kill.size*20*chain;let sx=0,sy=0;for(const k of kill.keys()){const[i,j]=k.split(',').map(Number),g=b[i][j];if(!g)continue;sx+=px(j);sy+=px(i);g.die=1;a.burst(px(j),px(i),6,[JC[Math.min(g.t,9)][0],'#fff'],.6)}a.add(pts,sx/kill.size,sy/kill.size);[0,1,2].forEach(i=>tone(440*2**((chain*2+i*4)/12),.14,i*.05));
      if(chain===3)FX.banner('Lovely!');if(chain===5)FX.banner('Dazzling!');if(!await a.wait(210))return;for(const k of kill.keys()){const[i,j]=k.split(',').map(Number);b[i][j]=null}
      for(const[i,j,g]of make){b[i][j]={...g,x:px(j),y:px(i),s:.2};a.stars(px(j),px(i),8,40)}}
    async function drop(){for(let c=0;c<8;c++){let w=7;for(let r=7;r>=0;r--)if(b[r][c]){const g=b[r][c];b[r][c]=null;b[w--][c]=g}for(let k=0;w>=0;w--,k++)b[w][c]=mk(w,c,-Z*(k+1))}return a.wait(330)}
    const shuffle=()=>{const f=b.flat();let n=0;do{for(let i=63;i>0;i--){const j=R(i+1);[f[i],f[j]]=[f[j],f[i]]}b=Array.from({length:8},(_,r)=>f.slice(r*8,r*8+8))}while((runs(b).length||!anyMove(b))&&++n<300);if(n>=300)fill();snd.card()};
    async function swap(p,q){if(busy)return;busy=true;sel=null;tip=null;idle=0;const[r,c]=p,[u,v]=q,A=b[r][c],B=b[u][v];b[r][c]=B;b[u][v]=A;snd.card();if(!await a.wait(180))return;
      if(A.t===7||B.t===7){moves--;const kill=new Map(),o=A.t===7?B:A,star=A.t===7?[u,v]:[r,c];kill.set(star.join(),1);b.forEach((w,i)=>w.forEach((g,j)=>{if(o.t===7||g.t===o.t)kill.set(i+','+j,1)}));FX.fireworks(2);await blow(kill,2);if(await drop())resolve();return}
      if(!runs(b).length){b[r][c]=A;b[u][v]=B;tone(170,.12);await a.wait(180);busy=false;return}moves--;resolve([p,q])}
    const cell=(X,Y)=>{const c=(X-4)/Z|0,r=(Y-4)/Z|0;return r>=0&&c>=0&&r<8&&c<8?[r,c]:null};
    let armed=false
    async function prism([r,c]){
      const id=a.run
      armed=false;busy=true;tip=dn=sel=null;idle=0;a.spend(0)
      const kill=new Map()
      for(let i=0;i<8;i++){kill.set(r+','+i,1);kill.set(i+','+c,1)}
      await blow(kill,1)
      if(id===a.run&&await drop()&&id===a.run)resolve()
    }
    return{boost(i){if(busy||dn)return false;if(i){moves+=5;a.text('+5 moves',180,160);return}
        armed=!armed;sel=tip=null;return null},
      armed:i=>i===0&&armed,caption:i=>!i&&armed?'Tap a jewel':'',
      board:()=>b,swap,still(){return!(busy||sel||dn||tip||cur||fx.length||b.some((w,r)=>w.some((g,c)=>!g||g.sp||g.t===7||Math.abs(g.y-px(r))>.25||Math.abs(g.x-px(c))>.25||g.sq>.005||g.s<.995)))},hud:()=>[['Level',lvl],['Moves',moves],['To go',fmt(Math.max(0,goal-(a.score-base)))]],hint(){if(!busy){tip=anyMove(b);idle=0;tip?.forEach(([r,c])=>a.stars(px(c),px(r),5,20))}},mix(){if(busy||moves<2)return;moves--;shuffle()},
      down(X,Y){idle=0;cur=null;const p=cell(X,Y);if(busy||!p)return;if(armed)return prism(p);if(sel&&Math.abs(sel[0]-p[0])+Math.abs(sel[1]-p[1])===1){const s=sel;dn=null;return swap(s,p)}sel=dn=p;snd.chip()},move(X,Y,h){if(!h||!dn||busy)return;const dx=X-px(dn[1]),dy=Y-px(dn[0]);if(Math.max(Math.abs(dx),Math.abs(dy))<Z*.6)return;const q=Math.abs(dx)>Math.abs(dy)?[dn[0],dn[1]+Math.sign(dx)]:[dn[0]+Math.sign(dy),dn[1]],p=dn;dn=null;if(b[q[0]]?.[q[1]])swap(p,q)},up(){dn=null},cancel(){dn=null},
      key(k){const d={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[k];if(!d&&k!=='Enter'&&k!==' ')return false;if(busy)return true;cur??=[3,3];if(!d){if(armed)prism(cur);else{sel=sel?null:cur;snd.chip()}return true}
        const q=[cur[0]+d[0],cur[1]+d[1]];if(b[q[0]]?.[q[1]]){if(sel){const p=sel;swap(p,q)}cur=q}return true},
      step(dt){idle+=dt;if(idle>9&&!busy&&!tip)tip=anyMove(b);const k=1-Math.exp(-dt*15);
        for(let r=0;r<8;r++)for(let c=0;c<8;c++){const g=b[r][c];if(!g)continue;g.x+=(px(c)-g.x)*k;const dy=px(r)-g.y;if(dy>2){g.v=(g.v||0)+2600*dt;g.y=Math.min(px(r),g.y+g.v*dt);if(g.y>=px(r)){g.sq=.22;g.v=0}}else{g.v=0;g.y+=dy*k}g.sq=(g.sq||0)*Math.exp(-dt*9);g.s+=((g.die?0:1)-g.s)*Math.min(1,dt*(g.die?16:12))}
        if(fx.length)fx=fx.filter(f=>(f.t+=dt)<.35)},
      frame(x){if(!bd){bd=document.createElement('canvas');bd.width=bd.height=1080;const q=bd.getContext('2d');q.scale(3,3);for(let r=0;r<8;r++)for(let c=0;c<8;c++){q.fillStyle=(r+c)%2?'#ffffff12':'#ffffff08';rr(q,4+c*Z+1,4+r*Z+1,Z-2,Z-2,9);q.fill()}}x.drawImage(bd,0,0,360,360);if(cur){x.strokeStyle='#fff';x.lineWidth=3;rr(x,6+cur[1]*Z,6+cur[0]*Z,Z-4,Z-4,9);x.stroke()}const t=performance.now()/1000;
        b.forEach((w,r)=>w.forEach((g,c)=>{if(!g)return;
          const on=sel&&sel[0]===r&&sel[1]===c,tp=tip?.some(([u,v])=>u===r&&v===c);if(on){x.fillStyle='#ffffff55';rr(x,4+c*Z,4+r*Z,Z,Z,10);x.fill()}const a1=tp||on?Math.sin(t*9)*.16:0;
          if(g.t===7){for(let i=0;i<7;i++)gem(x,i,7,g.x+Math.cos(t*2+i/7*T2)*11*g.s,g.y+Math.sin(t*2+i/7*T2)*11*g.s,g.s);x.fillStyle='#fff';x.beginPath();x.arc(g.x,g.y,6*g.s,0,T2);x.fill();return}
          if(g.sp){x.globalAlpha=.4+.25*Math.sin(t*6);x.fillStyle='#fff';x.beginPath();x.arc(g.x,g.y,21*g.s,0,T2);x.fill();x.globalAlpha=1}x.save();x.translate(g.x,g.y+g.sq*12);x.scale(1+g.sq,1-g.sq);gem(x,g.t,17,0,0,g.s,a1);x.restore();
          if(g.sp==='row'||g.sp==='col'){x.save();x.translate(g.x,g.y);if(g.sp==='col')x.rotate(Math.PI/2);x.fillStyle='#fffd';for(const q of[-6,0,6])x.fillRect(-13*g.s,q-1.200,26*g.s,2.400);x.restore()}if(g.sp==='area'){x.strokeStyle='#fff';x.lineWidth=2.500;x.beginPath();x.arc(g.x,g.y,9+2*Math.sin(t*6),0,T2);x.stroke()}}));
        fx.forEach(f=>{const k=Math.max(0,1-f.t/.35);x.globalAlpha=k;x.fillStyle='#fff';f.k==='row'?x.fillRect(0,f.y-13*k,360,26*k):x.fillRect(f.x-13*k,0,26*k,360);x.globalAlpha=1})}}}});

/* ---------- gem drop: drop and merge ---------- */
arcade({id:'gem-drop',title:'Gem drop',w:320,h:460,hz:180,bg:['#8a3560','#2a1038','#5d2a5e','#241034'],info:'Two alike make one bigger',btns:[['shake','Shake','','s']],
  rules:['Move to aim, then let go to drop the gem.','When two of the same gem touch, they join into the next bigger one. There are ten sizes.','Two of the biggest vanish together for a large bonus.','Easy gives 5 shakes, Normal gives 3 and Hard gives 1.','The game ends when gems stay above the dashed line.'],
  make(a){const RD=[12,17,22.500,29,36,43.500,52,61,71,82],L=8,RT=312,FL=452,LINE=84;let bs=[],cur=0,nx=0,ax=160,cool=0,hold=false,queued=false,hot=0,shakes=a.limit,big=0;const R=n=>Math.random()*n|0,next=()=>R(R(3)?4:5);cur=next();nx=next();
    const clampX=X=>Math.max(L+RD[cur]+1,Math.min(RT-RD[cur]-1,X));
    function phys(dt){for(const b of bs){b.age+=dt;b.vy+=1250*dt;b.vx*=.999;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.vx/b.r*dt}
      for(let it=0;it<5;it++){for(let i=0;i<bs.length;i++){const p=bs[i];if(p.x<L+p.r){p.x=L+p.r;p.vx*=-.2}if(p.x>RT-p.r){p.x=RT-p.r;p.vx*=-.2}if(p.y>FL-p.r){p.y=FL-p.r;if(p.vy>0)p.vy*=-.12;p.vx*=.97}
          for(let j=i+1;j<bs.length;j++){const q=bs[j],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||.01,m=p.r+q.r;if(d>=m)continue;if(p.t===q.t&&!p.gone&&!q.gone){p.gone=q.gone=1;merge(p,q);continue}if(p.gone||q.gone)continue;
            const nx=dx/d,ny=dy/d,o=m-d,w1=1/(p.r*p.r),w2=1/(q.r*q.r),s=w1+w2,k=o*.62/s;p.x-=nx*k*w1;p.y-=ny*k*w1;q.x+=nx*k*w2;q.y+=ny*k*w2;const v=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;if(v<0){const J=-v*1.080/s;p.vx-=J*w1*nx;p.vy-=J*w1*ny;q.vx+=J*w2*nx;q.vy+=J*w2*ny;const tx=-ny,ty=nx,vt=(q.vx-p.vx)*tx+(q.vy-p.vy)*ty,f=-vt*.06/s;p.vx-=f*w1*tx;p.vy-=f*w1*ty;q.vx+=f*w2*tx;q.vy+=f*w2*ty}}}}
      bs=bs.filter(b=>!b.gone)}
    function merge(p,q){const t=p.t+1,X=(p.x+q.x)/2,Y=(p.y+q.y)/2;a.add((t+1)*t*5,X,Y-10);a.burst(X,Y,10+t*4,[JC[p.t][0],'#fff'],.6+t*.07);tone(260*2**(t*2/12),.22);tone(390*2**(t*2/12),.2,.05);if(t>9){a.add(5000);FX.fireworks(8);FX.banner('Brilliant!');return}big=Math.max(big,t);bs.push({t,r:RD[t],x:X,y:Y,vx:(p.vx+q.vx)/2,vy:(p.vy+q.vy)/2-40,a:0,age:.5,s:.5});if(t>5){a.ring(X,Y,RD[t]*2.4);FX.stars(a.at(X,Y),t*2,RD[t])}}
    const drop=()=>{bs.push({t:cur,r:RD[cur],x:clampX(ax)+(Math.random()-.5)*.4,y:40,vx:0,vy:60,a:0,age:0,s:1});cur=nx;nx=next();cool=.5;queued=false;snd.card()};
    return{boost(i){
       if(i){shakes+=2;return}
       if(!bs.length||hold)return false
       const top=bs.reduce((u,v)=>u.y-u.r<v.y-v.r?u:v)
       bs.splice(bs.indexOf(top),1);hot=0;a.burst(top.x,top.y,22);a.ring(top.x,top.y,70)
    },bodies:()=>bs,hud:()=>[['Biggest',big+1+' of 10'],['Shakes',shakes]],shake(){if(!shakes)return;shakes--;FX.shake(a.V.querySelector('canvas'),12);tone(90,.4,0,'sawtooth',.07);bs.forEach(b=>{b.vx+=(Math.random()-.5)*620;b.vy-=180+Math.random()*320})},
      move(X){ax=X},down(X){ax=X;hold=true},cancel(){hold=false},up(X){if(!hold)return;hold=false;ax=X;if(cool>0)queued=true;else drop()},
      key(k){if(k==='ArrowLeft'||k==='ArrowRight')ax=Math.max(L,Math.min(RT,ax+(k==='ArrowLeft'?-14:14)));else if(k==='ArrowDown'||k===' '||k==='Enter'){if(cool>0)queued=true;else drop()}else return false;return true},
      still:()=>cool<-1&&!hold&&!hot&&bs.every(b=>b.s>.99&&Math.abs(b.vx)+Math.abs(b.vy)<14),
      step(dt){cool-=dt;if(this.dead)return;if(queued&&cool<=0&&!hold)drop();phys(dt);for(const b of bs)b.s+=(1-(b.s??1))*Math.min(1,dt*14);
        const up=bs.some(b=>b.age>1.3&&b.y-b.r<LINE&&Math.abs(b.vy)<60);hot=up?hot+dt:0;if(hot>1.7){bs.forEach(b=>a.burst(b.x,b.y,8,[JC[b.t][0],'#fff'],.7));a.over('The jar is full')}},
      frame(x,ahead){x.fillStyle='#ffffff14';rr(x,L-4,LINE-30,RT-L+8,FL-LINE+38,16);x.fill();x.strokeStyle=hot>.2?'#ff6f7f':'#ffffff77';x.lineWidth=2;x.setLineDash([7,7]);x.beginPath();x.moveTo(L,LINE);x.lineTo(RT,LINE);x.stroke();x.setLineDash([]);
        const X=clampX(ax);if(!this.dead){let y=FL-RD[cur];for(const b of bs){const d=Math.abs(b.x-X),m=b.r+RD[cur];if(b.age>.3&&d<m)y=Math.min(y,b.y-Math.sqrt(m*m-d*d))}const s=cool>0?1-Math.min(1,cool*2):1;x.globalAlpha=s;x.strokeStyle='#ffffff55';x.lineWidth=2;x.setLineDash([3,8]);x.beginPath();x.moveTo(X,44+RD[cur]);x.lineTo(X,Math.max(44+RD[cur],y));x.stroke();x.setLineDash([]);if(y>90){x.strokeStyle='#ffffff40';x.beginPath();x.arc(X,y,RD[cur]-1,0,T2);x.stroke()}gem(x,cur,RD[cur],X,40,.6+.4*s);x.globalAlpha=1}gem(x,nx,12,296,18);x.fillStyle='#fffc';x.font='600 13px Mukta';x.textAlign='right';x.fillText('Next',276,23);
        for(const b of bs){const v=Math.abs(b.vy)>20?ahead:0;gem(x,b.t,b.r,b.x+b.vx*v,b.y+b.vy*v,b.s*1.04,b.a)}}}}});

/* ---------- gravity blocks ---------- */
/*ENGINE-B*/
const BW=8,BH=10;
const hits=(L,b,x,y)=>L.some(q=>q!==b&&q.y===y&&q.x<x+b.w&&x<q.x+q.w);
function settle(L){let any=false,m;do{m=false;for(const b of L.slice().sort((p,q)=>p.y-q.y))while(b.y>0&&!hits(L,b,b.x,b.y-1)){b.y--;m=any=true}}while(m);return any}
const full=L=>{const r=[];for(let y=0;y<BH+2;y++)if(L.filter(b=>b.y===y).reduce((a,b)=>a+b.w,0)===BW)r.push(y);return r};
function reach(L,b){let a=b.x,c=b.x;while(a>0&&!hits(L,b,a-1,b.y))a--;while(c+b.w<BW&&!hits(L,b,c+1,b.y))c++;return[a,c]}
// how full the rows are, by level and by rows cleared so far: fewer gaps and wider blocks as the game goes on
const PACE=[[.5,.12,.002,2.4],[.42,.16,.003,1.9],[.32,.12,.004,1.5]],paceB=(level,lines)=>{const[g,most,by,pow]=PACE[level-1];return{gap:g-Math.min(most,lines*by),pow}};
function newRow(d=paceB(2,0),R=Math.random){for(;;){const o=[];let x=0,n=0;while(x<BW){if(R()<d.gap){x++;continue}const w=Math.min(BW-x,1+(R()**d.pow*4|0));o.push({x,w,y:0});n+=w;x+=w}if(n>2&&n<BW&&o.length>1)return o}}
/*END-B*/
arcade({id:'blocks',title:'Gravity blocks',w:360,h:496,bg:['#1e7a46','#093320','#14573a','#08291c'],info:'Slide, drop, fill rows',btns:[['hint','Hint','','h']],
  rules:['Slide a block left or right. If there is nothing under it, it falls.','Fill a whole row to clear it. Everything above then drops, which can set off a chain.','After every move a new row pushes up from below. The faint row at the bottom shows what comes next. On Easy every fourth move is free.','Rows get fuller as you clear more. Normal and Hard start fuller and speed up sooner.','A row holding a jewel block is worth an extra 100 points.','The game ends when the pile reaches the top.'],
  make(a){const Z=44,X0=4,Y0=446;let L=[],nxt=[],busy=false,drag=null,lines=0,tip=null,turns=0;const BK={},C=[0,3,2,1,4],pal=w=>[[],['#ff7b8d','#b3173c'],['#54c4ff','#0d62b3'],['#8fe06a','#2c8a2f'],['#ffc95a','#c27a00']][w];const row=()=>newRow(paceB(a.level,lines)).map(b=>({...b,vx:b.x,vy:-1.500,s:1,g:Math.random()<.07}));
    const push=()=>{L.forEach(b=>b.y++);nxt.forEach(b=>{b.y=0;L.push(b)});nxt=row()};nxt=row();for(let i=0;i<a.limit;i++){push();settle(L);let f;while((f=full(L)).length){L=L.filter(b=>!f.includes(b.y));settle(L)}}
    async function clearRows(ch){for(;;){if(settle(L)){if(!await a.wait(190))return -1;tone(150,.07)}const f=full(L);if(!f.length)return ch;ch++;let gm=0;for(const b of L)if(f.includes(b.y)){b.die=1;gm+=b.g?1:0;for(let i=0;i<b.w;i++)a.burst(X0+(b.x+i+.5)*Z,Y0-(b.y+.5)*Z,9,[pal(b.w)[0],'#fff'],.75)}lines+=f.length;a.add(f.length*100*ch+gm*100,180,Y0-(f[0]+.5)*Z);[0,1,2].forEach(i=>tone(330*2**((ch*3+i*4)/12),.18,i*.06));if(ch>1)FX.banner(`Chain x${ch}`);if(ch>3)FX.fireworks(5);if(!await a.wait(240))return -1;L=L.filter(b=>!b.die)}}
    let ice=0
    async function turn(){busy=true;tip=null;const c=await clearRows(0);if(c<0)return;const free=a.level===1&&++turns%4===0;if(free)a.text('Free move',180,Y0-30);else if(ice){ice--;a.refresh()}else push();snd.card();if(!await a.wait(150))return;if(await clearRows(c)<0)return;if(!L.length){a.add(1000,180,200);FX.fireworks(6);FX.banner('All clear!');push();settle(L)}if(L.some(b=>b.y>=BH))return a.over('Reached the top');busy=false}
    const hit=(X,Y)=>{const x=(X-X0)/Z,y=(Y0-Y)/Z;return L.find(b=>y>=b.y&&y<b.y+1&&x>=b.x&&x<b.x+b.w)};
    return{boost(i){
       if(busy||drag)return false
       if(i){ice=2;return}
       if(!L.length)return false
       const top=Math.max(...L.map(b=>b.y))
       for(const b of L)if(b.y===top)a.burst(X0+(b.x+b.w/2)*Z,Y0-(top+.5)*Z,12)
       L=L.filter(b=>b.y!==top);tip=null;if(!L.length){push();settle(L)}
    },caption:i=>i&&ice?ice+' protected':'',list:()=>L,still:()=>!busy&&!drag&&!tip&&L.every(b=>Math.abs(b.vy-b.y)<.004&&Math.abs(b.vx-b.x)<.004),hud:()=>[['Rows',lines],['Room left',Math.max(0,BH-1-L.reduce((m,b)=>Math.max(m,b.y),-1))]],hint(){if(busy)return;let best=null;for(const b of L){const[p,q]=reach(L,b);for(let x=p;x<=q;x++){if(x===b.x)continue;const M=L.map(z=>({...z})),i=L.indexOf(b);M[i].x=x;settle(M);const f=full(M).length,h=f*100-Math.max(...M.map(z=>z.y))-M.reduce((s,z)=>s+z.y*z.w,0)*.1;if(!best||h>best[0])best=[h,b,x]}}if(best){tip=[best[1],best[2]]}},
      down(X,Y){if(busy)return;const b=hit(X,Y);if(b){drag={b,X,x:b.x,r:reach(L,b)};tip=null;snd.chip()}},move(X,Y,h){if(drag&&h)drag.b.vx=Math.max(drag.r[0],Math.min(drag.r[1],drag.x+(X-drag.X)/Z))},cancel(){drag=null},up(){if(!drag)return;const{b,x}=drag;b.x=Math.round(b.vx);drag=null;if(b.x!==x){tone(300,.05);turn()}},
      step(dt){for(const b of L){if(drag?.b!==b)b.vx+=(b.x-b.vx)*Math.min(1,dt*18);b.vy+=(b.y-b.vy)*Math.min(1,dt*15);b.s+=((b.die?0:drag?.b===b?1.05:1)-b.s)*Math.min(1,dt*14)}},
      frame(x){for(let c=0;c<BW;c++){x.fillStyle=c%2?'#ffffff0f':'#ffffff07';x.fillRect(X0+c*Z,0,Z,Y0)}x.fillStyle='#ff7b8d55';x.fillRect(0,Y0-BH*Z-2,360,3);const t=performance.now()/1000;
        const art=k=>{if(BK[k])return BK[k];const[lt,dk]=pal(k),w=k*Z-4,h=Z-4,c=document.createElement('canvas');c.width=(w+2)*3;c.height=(h+5)*3;const x=c.getContext('2d');x.scale(3,3);x.translate(1,1);x.fillStyle=dk;rr(x,0,3,w,h,9);x.fill();const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,lt);g.addColorStop(1,dk);x.fillStyle=g;rr(x,0,0,w,h,9);x.fill();x.fillStyle='#ffffff55';rr(x,4,3,w-8,7,4);x.fill();x.strokeStyle='#ffffff66';x.lineWidth=2;for(let i=0;i<k;i++){const cx=i*Z+Z/2-2,cy=h/2+2;x.beginPath();x.moveTo(cx,cy-9);x.lineTo(cx+9,cy);x.lineTo(cx,cy+9);x.lineTo(cx-9,cy);x.closePath();x.stroke()}return BK[k]=c},D=(b,al)=>{const w=b.w*Z-4,h=Z-4,X=X0+b.vx*Z+2,Y=Y0-(b.vy+1)*Z+2;x.save();x.globalAlpha=al;x.translate(X+w/2,Y+h/2);x.scale(b.s,b.s);x.translate(-w/2,-h/2);x.drawImage(art(b.w),-1,-1,w+2,h+5);if(b.g)gem(x,6,13,w/2,h/2+1,1);x.restore()};
        for(const b of L)D(b,1);for(const b of nxt){b.vy=-1.050;b.vx=b.x;D(b,.4)}
        if(tip&&L.includes(tip[0])){const b=tip[0];x.strokeStyle='#ffd98e';x.lineWidth=4;x.globalAlpha=.6+.4*Math.sin(t*7);rr(x,X0+b.x*Z+1,Y0-(b.y+1)*Z+1,b.w*Z-2,Z-2,10);x.stroke();x.setLineDash([6,6]);rr(x,X0+tip[1]*Z+1,Y0-(b.y+1)*Z+1,b.w*Z-2,Z-2,10);x.stroke();x.setLineDash([]);x.globalAlpha=1}}}}});
})();
