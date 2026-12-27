/* effects: one canvas in front for particles, one behind the tables for lanterns and distant fireworks */
window.FX=(()=>{
  let mo;try{mo=JSON.parse(localStorage.getItem('teenpatti-v1')).motion}catch{} // the player's own choice wins over the device setting
  const still=mo?mo==='off':matchMedia('(prefers-reduced-motion:reduce)').matches;document.documentElement.classList.toggle('still',still);const app=document.querySelector('#app'),mk=(id,z)=>{const c=document.createElement('canvas');c.id=id;c.setAttribute('aria-hidden','true');c.style.cssText=`position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;app.append(c);return c};
  const back=mk('sky',-1),front=mk('fx',60),B=back.getContext('2d'),F=front.getContext('2d'),R=Math.random,T=Math.PI*2;
  const GOLD=['#ffb52e','#ffe08a','#fff'],FEST=['#ffb52e','#ff6fa3','#ffffff','#7fd6cf','#ff8a1f'],PET=['#ff8a1f','#ffc93c','#ff6fa3','#ffdf7a'];
  let W=1,H=1,D=1,Q=1,lv=0,ep=0;const ps=[];let on=false,last=0;front.style.display='none'; // lv: how far the canvases have stepped down on a slow phone
  const size=()=>{W=app.clientWidth;H=app.clientHeight;const r=devicePixelRatio||1;D=Math.min([1.5,1.25,1][lv],r);Q=Math.min([1,.8,.65][lv],r);for(const[c,k]of[[back,Q],[front,D]]){const w=W*k|0,h=H*k|0;if(c.width!==w||c.height!==h){c.width=w;c.height=h}}};
  const ro=new ResizeObserver(size);ro.observe(app);size();
  const at=e=>{if(Array.isArray(e))return e;const a=e.getBoundingClientRect(),b=app.getBoundingClientRect();return[a.left-b.left+a.width/2,a.top-b.top+a.height/2]};
  const CAP=[700,420,240],few=n=>Math.max(1,Math.ceil(n*[1,.7,.45][lv])); // a slow phone gets a smaller party, not a slower one
  const add=p=>{if(document.hidden)return;if(ps.length<CAP[lv])ps.push(p);if(!on){on=true;front.style.display='';last=performance.now();requestAnimationFrame(tick)}};
  function paint(x,p){const k=1-p.t/p.life;x.globalAlpha=Math.min(1,k*2.2);x.fillStyle=x.strokeStyle=p.c;
    if(p.k==='spark'){x.lineWidth=p.s*k+.4;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*.045,p.y-p.vy*.045);x.stroke()}
    else if(p.k==='ring'){const q=1-Math.pow(1-p.t/p.life,3);x.lineWidth=p.w*k;x.beginPath();x.arc(p.x,p.y,p.s*q,0,T);x.stroke()}
    else if(p.k==='star'){const r=p.s*Math.sin(Math.PI*p.t/p.life);x.save();x.translate(p.x,p.y);x.rotate(p.a);x.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.28:r;x.lineTo(Math.cos(i*T/8)*q,Math.sin(i*T/8)*q)}x.fill();x.restore()}
    else if(p.k==='coin'){const w=p.s*2.1*(Math.abs(Math.cos(p.a))*.9+.1);x.drawImage(coin(),p.x-w/2,p.y-p.s*1.05,w,p.s*2.1)}
    else if(p.k==='slip'){x.save();x.translate(p.x,p.y);x.rotate(p.a*.6);x.scale(1,Math.cos(p.a*1.6));x.fillRect(-p.s,-p.s*.55,p.s*2,p.s*1.1);x.restore()}
    else{x.save();x.translate(p.x,p.y);x.rotate(p.a);x.scale(1,.45+.5*Math.abs(Math.sin(p.a*1.7)));x.beginPath();x.ellipse(0,0,p.s,p.s*.58,0,0,T);x.fill();x.restore()}}
  function move(p,d){p.t+=d;if(p.t<0)return;p.vy+=(p.g||0)*d;const f=Math.pow(p.f??1,d*60);p.vx*=f;p.vy*=f;p.x+=p.vx*d+(p.sw?Math.sin(p.t*3+p.a)*p.sw*d:0);p.y+=p.vy*d;p.a+=(p.va||0)*d;if(p.b&&p.y>H-8&&p.vy>0){p.vy*=-.5;p.vx*=.8}}
  let heavy=0;
  function tick(n){const gap=n-last,d=Math.min(.04,gap/1000);last=n;
    if(gap>40&&gap<400)heavy++;else if(heavy)heavy-=.25;if(heavy>14&&lv<2){lv++;heavy=0;size();if(ps.length>CAP[lv])ps.length=CAP[lv]}
    F.setTransform(D,0,0,D,0,0);F.clearRect(0,0,W,H);let k=0;for(const p of ps){move(p,d);if(p.t>=p.life)continue;ps[k++]=p;if(p.t>=0&&p.y<H+40&&p.y>-60)paint(F,p)}ps.length=k;F.globalAlpha=1;
    if(k)requestAnimationFrame(tick);else{on=false;front.style.display='none'}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ps.length=0}); // nobody saw the end of it, so don't play it on return
  // pictures that are drawn many times a second: painted once, then only copied
  const pics=new Map(),pic=(key,w,h,f)=>{let c=pics.get(key);if(!c){c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.translate(w/2,h/2);f(x);pics.set(key,c)}return c};
  const dot=c=>pic('d'+c,16,16,x=>{x.fillStyle=c;x.beginPath();x.arc(0,0,7,0,T);x.fill()});
  const lamp=c=>pic('l'+c,96,96,x=>{const s=24;x.globalAlpha=.18;x.fillStyle='#ffd98e';x.beginPath();x.arc(0,0,s*2,0,T);x.fill();x.globalAlpha=.94;x.fillStyle=c;x.beginPath();x.moveTo(-s*.55,s);x.quadraticCurveTo(-s*1.15,-s*.5,0,-s);x.quadraticCurveTo(s*1.15,-s*.5,s*.55,s);x.fill();x.fillStyle='#fff3c9';x.globalAlpha=.85;x.beginPath();x.ellipse(0,s*.6,s*.32,s*.45,0,0,T);x.fill()});
  const coin=()=>pic('coin',52,52,x=>{const s=24;x.beginPath();x.arc(0,1,s,0,T);x.fillStyle='#c57f00';x.fill();x.beginPath();x.arc(0,-1,s*.88,0,T);x.fillStyle='#ffc53f';x.fill();x.beginPath();x.arc(0,-1,s*.55,0,T);x.strokeStyle='#fff3c9';x.lineWidth=3.5;x.stroke()});
  const suitPic=(t,c)=>pic(t+c,72,72,x=>{x.fillStyle=c;x.font='52px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,2)});
  const P=(k,x,y,o)=>({k,x,y,vx:0,vy:0,a:R()*T,t:0,life:1,s:3,c:'#fff',...o});
  const api={still,at,cover:false,sky:{k:'lantern'},lamps:[],clear(){ps.length=0;ep++;document.querySelectorAll('.banner,.floaty').forEach(e=>e.remove())},
    burst(e,n=24,cols=FEST,pow=1){if(still||!e)return;n=few(n);const[x,y]=at(e);for(let i=0;i<n;i++){const a=i/n*T+R()*.3,v=(150+R()*260)*pow;add(P('spark',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:260,f:.955,life:.7+R()*.6,s:3+R()*2,c:cols[i%cols.length]}))}},
    stars(e,n=9,spread=50){if(still||!e)return;const[x,y]=at(e);for(let i=0;i<n;i++)add(P('star',x+(R()-.5)*spread*2,y+(R()-.5)*spread*1.4,{t:-R()*.5,life:.55+R()*.4,s:6+R()*9,c:GOLD[i%3],va:2}))},
    ring(e,s=120,c='#ffb52e',w=7){if(still||!e)return;const[x,y]=at(e);add(P('ring',x,y,{s,c,w,life:.65}))},
    tap(x,y){if(still)return;add(P('ring',x,y,{s:34,c:'#ffffff',w:4,life:.35}));api.burst([x,y],7,GOLD,.45)},
    petals(n=60){if(still)return;n=few(n);for(let i=0;i<n;i++)add(P('petal',R()*W,-20-R()*80,{t:-R()*1.4,vy:110+R()*130,vx:(R()-.5)*50,va:2+R()*4,sw:70,life:6,s:7+R()*6,c:PET[i%4]}))},
    paper(x,y,dir,n=70){if(still)return;n=few(n);const c=['#ffb52e','#ff6fa3','#7fd6cf','#fff','#8f5cff','#4fd36b','#ff5d2e'];for(let i=0;i<n;i++){const a=-Math.PI/2+dir*(.15+R()*.75),v=(700+R()*900)*Math.min(1.25,H/760);add(P('slip',x,y,{t:-R()*.22,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:420,f:.965,va:4+R()*9,sw:60,life:3.2+R()*1.2,s:5+R()*5,c:c[i%7]}))}},
    coins(e,n=36){if(still||!e)return;n=few(n);const[x,y]=at(e);for(let i=0;i<n;i++){const a=-Math.PI/2+(R()-.5)*1.5,v=380+R()*420;add(P('coin',x,y,{t:-R()*.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:980,va:8+R()*9,life:2.3+R()*.6,s:8+R()*5,b:1}))}},
    fireworks(n=6){if(still)return;const e=ep;for(let i=0;i<n;i++)setTimeout(()=>{if(e!==ep)return;const x=W*(.12+R()*.76),y=H*(.12+R()*.36);api.ring([x,y],90,'#ffffff',3);api.burst([x,y],34+R()*16|0,[FEST[i%5],'#fff',FEST[(i+2)%5]],1.15)},i*230)},
    banner(t,sub=''){if(still)return;document.querySelectorAll('.banner').forEach(e=>e.remove());const d=document.createElement('div');d.className='banner';d.setAttribute('aria-hidden','true');d.innerHTML=`<b>${[...t].map((c,i)=>`<i style="animation-delay:${i*38}ms">${c===' '?'&nbsp;':c}</i>`).join('')}</b>${sub?`<span>${sub}</span>`:''}`;app.append(d);setTimeout(()=>d.remove(),2100)},
    floaty(e,t,good=true){if(still||!e||!Array.isArray(e)&&!e.offsetParent)return;const[x,y]=at(e),d=document.createElement('div');d.className='floaty'+(good?'':' bad');d.textContent=t;d.style.left=x+'px';d.style.top=y+'px';app.append(d);d.animate([{transform:'translate(-50%,0) scale(.5)',opacity:0},{transform:'translate(-50%,-34px) scale(1.15)',opacity:1,offset:.25},{transform:'translate(-50%,-92px) scale(1)',opacity:0}],{duration:1700,easing:'ease-out'}).finished.then(()=>d.remove(),()=>d.remove())},
    shake(e,p=8){if(still||!e)return;e.animate([0,-p,p,-p*.6,p*.6,0].map(x=>({translate:x+'px 0'})),{duration:420})},
    pop(e){if(still||!e)return;e.animate([{scale:1.35},{scale:1}],{duration:480,easing:'cubic-bezier(.2,1.7,.4,1)'})},
    rise(list,step=45,from=34){if(still)return;[...list].forEach((e,i)=>e.animate([{opacity:0,translate:`0 ${from}px`,scale:.86},{opacity:1,translate:'0 0',scale:1}],{duration:520,delay:i*step,easing:'cubic-bezier(.2,1.35,.4,1)',fill:'backwards'}))},
    // size the party to the win: how many times the base stake came back
    win(net,base,from,host){const x=net/Math.max(1,base);api.petals(x>15?90:45);api.ring(from,260);api.burst(from,36);api.stars(from,12,90);
      if(x>3)api.fireworks(x>15?10:5);if(x>6)api.coins(from,x>25?70:36);api.banner(api.words?.(x)||(x>25?'Jackpot!':x>10?'Huge win!':x>4?'Big win!':'You win!'),'+'+Math.round(net).toLocaleString('en-IN'))},
    num(e,v,f){const a=e.v??v;e.v=v;clearInterval(e.nt);if(still||a===v||document.hidden){e.textContent=f(v);return}api.pop(e);const t=performance.now();e.nt=setInterval(()=>{const k=Math.min(1,(performance.now()-t)/480);e.textContent=f(Math.round(a+(v-a)*(1-(1-k)**3)));if(k===1)clearInterval(e.nt)},32)}
  };
  if(!still){ // sky: paper lanterns drift up, rockets burst far away, embers float
    const L=Array.from({length:11},(_,i)=>({x:R(),y:R()*1.2,s:9+R()*15,v:.010+R()*.016,a:R()*T,c:['#ff8a1f','#ffc93c','#ff6fa3'][i%3]})),E=Array.from({length:26},()=>({x:R(),y:R(),v:.02+R()*.04,a:R()*T}));let sp=[],nextR=1.5,bl=0,ask=0,lag=0,slow=0;
    const M=Array.from({length:40},(_,i)=>({x:R(),y:R(),s:.5+R(),a:R()*T,i})),HOW={snow:[40,.05,.03,1],star:[40,0,0,0],petal:[20,.06,.05,1],leaf:[18,.07,.06,1],rain:[40,1.1,.0,1],bubble:[24,-.07,.02,1],heart:[16,-.05,.03,1],dot:[34,-.03,.04,1],bat:[9,0,.0,1],suit:[18,.04,.02,1]};
    const weather=d=>{const k=api.sky.k,[n,fall,sway]=HOW[k]||HOW.dot,C=api.sky.c||PET;for(let j=0;j<n;j++){const m=M[j];m.a+=d*(k==='star'?1.5:1);m.y+=fall*d*(.6+m.s*.6);if(m.y>1.06){m.y=-.06;m.x=R()}if(m.y<-.06){m.y=1.06;m.x=R()}
      if(k==='bat'){m.x+=d*(.04+m.s*.04);if(m.x>1.08){m.x=-.08;m.y=R()*.5}}const x=(m.x+Math.sin(m.a*.8)*sway)*W,y=(k==='bat'?m.y*.5+.06+Math.sin(m.a*2)*.02:m.y)*H,s=m.s;B.fillStyle=B.strokeStyle=C[j%C.length];B.globalAlpha=k==='star'?.25+.7*Math.abs(Math.sin(m.a)):k==='rain'?.4:.8;B.beginPath();
      if(k==='snow'||k==='dot'){const r=((k==='dot'?3.500:2.200)*s+.8)*1.14;B.drawImage(dot(C[j%C.length]),x-r,y-r,r*2,r*2)}
      else if(k==='star'){const r=(j%6?1.500:5)*s+.6;if(j%6){B.drawImage(dot(C[j%C.length]),x-r*1.14,y*.8-r*1.14,r*2.28,r*2.28);continue}{for(let q=0;q<8;q++){const z=q%2?r*.25:r*1.3,g=q*Math.PI/4;B.lineTo(x+Math.cos(g)*z,y*.8+Math.sin(g)*z)}}B.fill()}
      else if(k==='rain'){B.lineWidth=1.600;B.moveTo(x,y);B.lineTo(x-3,y+15+s*10);B.stroke()}
      else if(k==='bubble'){B.lineWidth=1.800;B.globalAlpha=.5;const r=5+s*9;B.arc(x,y,r,0,T);B.stroke();B.beginPath();B.arc(x-r*.35,y-r*.35,r*.2,0,T);B.fill()}
      else{B.save();B.translate(x,y);if(k==='petal'||k==='leaf'){const r=k==='leaf'?10:8;B.rotate(m.a);B.scale(1,.35+.65*Math.abs(Math.cos(m.a*1.3)));B.moveTo(-r*s,0);B.quadraticCurveTo(0,-r*s*.9,r*s,0);B.quadraticCurveTo(0,r*s*.9,-r*s,0);B.fill()}
        else if(k==='heart'){const r=7*s+3;B.rotate(Math.sin(m.a)*.3);B.moveTo(0,r);B.bezierCurveTo(-r*1.7,-r*.2,-r*.7,-r*1.4,0,-r*.4);B.bezierCurveTo(r*.7,-r*1.4,r*1.7,-r*.2,0,r);B.fill()}
        else if(k==='bat'){const r=9+s*9,f=Math.sin(m.a*11)*r*.5;B.moveTo(0,r*.3);B.quadraticCurveTo(-r*.5,-r*.1,-r*1.500,-f);B.quadraticCurveTo(-r*.8,-r*.5-f*.4,-r*.2,-r*.3);B.lineTo(0,-r*.1);B.lineTo(r*.2,-r*.3);B.quadraticCurveTo(r*.8,-r*.5-f*.4,r*1.500,-f);B.quadraticCurveTo(r*.5,-r*.1,0,r*.3);B.fill()}
        else{B.rotate(Math.sin(m.a*.7)*.5);B.globalAlpha=.4;const r=(18+s*16)*1.38;B.drawImage(suitPic('\u2660\u2665\u2663\u2666'[j%4]+'\ufe0e',C[j%C.length]),-r/2,-r/2,r,r)}B.restore()}}B.globalAlpha=1};
    // 30 frames a second, about 12 when a board or dialog covers the sky. The timer lets the main thread sleep in between.
    const next=()=>{ask=performance.now();requestAnimationFrame(sky)},sky=n=>{lag+=(Math.min(120,performance.now()-ask)-lag)*.05;slow=lag>30?slow+1:0;if(slow>60&&lv<2){lv++;slow=lag=0;size()}
      setTimeout(next,on||api.cover||document.querySelector('dialog[open]')?70:[22,30,42][lv]);const d=Math.min(.12,(n-bl)/1000);bl=n;B.setTransform(Q,0,0,Q,0,0);B.clearRect(0,0,W,H);
      const u=Math.max(W,H*1.5)/1200;const lp=dot('#ffe7b0'),z=5.7*u;for(const[x,y,t]of api.lamps){const X=W/2+(x-600)*u;if(X<-3||X>W+3)continue;B.globalAlpha=.6-.4*Math.cos((n/1000+t)*Math.PI/2.2);B.drawImage(lp,X-z/2,y*u-z/2,z,z)}
      nextR-=d;if(nextR<0&&api.sky.calm)nextR=3;if(nextR<0){nextR=2.2+R()*3.5;const x=R()*W,y=H*(.14+R()*.3),c=FEST[R()*5|0];for(let i=0;i<30;i++){const a=i/30*T,v=70+R()*70;sp.push(P('spark',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:60,f:.97,life:1.2+R()*.7,s:2,c}))}}
      if(sp.length)sp=sp.filter(p=>p.t<p.life);for(const p of sp){move(p,d);if(p.t<p.life)paint(B,p)}B.globalAlpha=1;
      const em=dot(api.sky.e||'#ffd98e');for(const e of E){e.y-=e.v*d;e.a+=d*2;if(e.y<0)e.y=1;B.globalAlpha=.25+.5*Math.abs(Math.sin(e.a));B.drawImage(em,(e.x+Math.sin(e.a*.4)*.012)*W-2,e.y*H-2,4,4)}
      if(api.sky.k!=='lantern')weather(d);else for(const l of L){l.y-=l.v*d*2;l.a+=d;if(l.y<-.1){l.y=1.15;l.x=R()}const x=(l.x+Math.sin(l.a*.5)*.018)*W,y=l.y*H,s=l.s;B.globalAlpha=.88+.12*Math.sin(l.a*5);B.drawImage(lamp(l.c),x-s*2,y-s*2,s*4,s*4)}
      B.globalAlpha=1};next();
    addEventListener('pointerdown',e=>{if(e.target.closest?.('button,label')&&!document.querySelector('dialog[open]')){const b=app.getBoundingClientRect();api.tap(e.clientX-b.left,e.clientY-b.top)}},{passive:true});
    addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest?.('.tile');if(!t)return;const r=t.getBoundingClientRect();t.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*22+'deg');t.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*18+'deg')},{passive:true});
  }
  return api;
})();
