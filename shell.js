// K: what every game is built on, moving between games, the home page and starting up
/* shell shared by every game */
const away=[]; // hands that wait for their table to come back on screen
const RAIL=new Set(['solitaire','spider','freecell','pyramid','tripeaks','bubble','jewels','gem-drop','blocks','sudoku','mahjong','four','lines','slide','mines','lights','ultimate']); // on a wide screen these keep their buttons beside the board, so the board gets the full height
const K=window.K={games:{},view:'',$,$$,fmt,sleep,still,tone,snd,face,CAST,cardHTML,faceHTML,setCards,fly,DECK,rnd,shuffle,SN,R,save,SP,esc,room,ROOM,tbl:null,get S(){return S},get displaced(){return displaced()},
  snapshot(){
    stamp()
    const p=JSON.parse(JSON.stringify(S))
    p.chips+=(p.pk.stack||0)+p.play
    p.pk.stack=p.play=0
    return p
  },
  freeze(){moved=true;K.games.pairs?.suspend()},
  async active(n){while(K.view!==n)await new Promise(r=>away.push(r))},
  flip(es){es=es.filter(e=>e.classList.contains('flat'));if(still||!es.length)return;es.forEach(e=>{e.firstChild.style.transition='none';e.classList.remove('flat')});es[0].offsetWidth;es.forEach(e=>e.firstChild.style.transition='')}, // give cards back their two sides, just before they turn
  clock(e,a){ // the time left to move, as a ring around a face or a bar on your own plate
    let k=e.querySelector('.clk');if(!a)return k?.remove();if(k&&k.q===a.q&&Math.abs(k.end-a.end)<1500)return;k?.remove();const bar=!e.querySelector('.av');
    k=document.createElement('div');k.className='clk'+(bar?' bar':'');k.q=a.q;k.end=a.end;k.innerHTML=bar?'<i></i>':'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" pathLength="100"/></svg>';e.querySelector(bar?'.plate':'.av').append(k);
    const n=k.querySelector('i,circle'),t=Math.max(0,a.len-(a.end-Date.now()));n.animate(bar?[{transform:'scaleX(1)',background:'#7fe3a1'},{background:'#ffb52e',offset:.6},{transform:'scaleX(0)',background:'#ff4d5e'}]:[{strokeDashoffset:0,stroke:'#7fe3a1'},{stroke:'#ffb52e',offset:.6},{strokeDashoffset:100,stroke:'#ff4d5e'}],{duration:a.len,fill:'forwards'}).currentTime=t},
  refill(){const n=Math.max(0,20000-S.chips-(S.play||0)-(S.pk.stack||0));S.bought+=n;S.chips+=n;save();render()},
  dlg(t,html){$('#gdh').textContent=t;$('#gdb').innerHTML=html;$('#gd-x').hidden=false;if(!$('#gd').open)$('#gd').showModal();$('#gd').scrollTop=0;return $('#gdb')},
  opts:(name,list,cur)=>`<div class="opts">${list.map(([v,t,d,off])=>`<label><input type="radio" name="${name}" id="g-${name}-${v}" value="${v}" ${String(cur)===String(v)?'checked':''} ${off?'disabled':''}><b>${t}</b>${d||''}</label>`).join('')}</div>`,
  grid:c=>`<div class="st">${c.map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('')}</div>`,
  levels,styles,botLevel,
  botSettings:(state,poker=false)=>`<fieldset><legend>Bot difficulty</legend>${K.opts('level',levels,botLevel(state))}</fieldset>${poker?'<fieldset><legend>Poker bot style</legend>'+K.opts('style',styles,['classic','sticky'].includes(state.style)?state.style:'social')+'</fieldset>':''}`,
  speeds:()=>`<fieldset><legend>Speed</legend>${K.opts('speed',OPT.speed,S.speed)}</fieldset>`,
  info(t){$('#tableinfo').textContent=t},
  // one clock for every arcade game: step(seconds) always runs at the same rate, draw(fraction,time) once per screen refresh.
  // It rests while the page or a dialog hides it, stops when you leave the game (start it again in show()), and never tries to catch up more than a quarter second
  ticker(id,{step,draw,hz=60}){let raf=0,last=0,owed=0,on=false;const dt=1/hz,shown=()=>K.view===id&&!document.hidden&&!$('dialog[open]');
    const f=t=>{raf=0;if(!on)return;if(K.view!==id){on=false;return}if(shown()){const d=last?Math.min(.25,(t-last)/1000):0;last=t;owed+=d;while(owed>=dt&&on){owed-=dt;step?.(dt)}if(on)draw?.(owed/dt,t)}else last=0;if(on&&!raf)raf=requestAnimationFrame(f)};
    return{start(){if(on)return;on=true;last=owed=0;raf=requestAnimationFrame(f)},stop(){on=false;cancelAnimationFrame(raf);raf=0},get on(){return on}}},
  mount(id,html,css=''){const v=document.createElement('section');v.className='view'+(RAIL.has(id)?' rail':'');v.id='v-'+id;v.hidden=true;v.innerHTML=html;$('#app').append(v);if(css){const e=document.createElement('style');e.textContent=css;document.head.append(e)}return v},
  rgl:()=>$('#rangoli').outerHTML.replace('id="rangoli"',''),
  seat:(p,k)=>`<div class="seat s${k}"><span class="say"></span><div class="av">${face(p.f)}<span class="tag"></span><span class="dl" title="Dealer">D</span></div><div class="plate"><span class="nm">${esc(p.name)}</span><b></b></div><div class="minis"></div></div>`,
  say(el,t){const b=el.querySelector('.say');b.textContent=t;b.classList.add('on');clearTimeout(b.t);b.t=setTimeout(()=>b.classList.remove('on'),1400*Math.max(.7,K.tbl?.sp??SP[S.speed]))},
  cast:n=>{const c=CAST.slice();while(c.length>n)c.splice(rnd(c.length),1);return c},
  newCard(box,c,up=true,from){const d=document.createElement('div');d.innerHTML=cardHTML();const e=d.firstChild;box.append(e);if(c)e.firstChild.insertAdjacentHTML('beforeend',faceHTML(c));if(c){e.setAttribute('role','img');e.setAttribute('aria-label',up?R(c.r)+' of '+SN[c.s]:'Face down card')}
    if(!still&&from){const a=from.getBoundingClientRect(),b=e.getBoundingClientRect();e.animate([{transform:`translate(${a.left-b.left}px,${a.top-b.top}px) rotate(-150deg) scale(.5)`,opacity:.2},{opacity:1,offset:.2},{transform:'none'}],{duration:440,easing:'cubic-bezier(.15,.75,.3,1)'})}
    if(up){e.offsetWidth;e.firstChild.style.transitionDelay=from?'.2s':'';e.classList.add('up')}return e},
  wallet:()=>`<div class="wal"><span>Your play chips</span><b>${fmt(S.chips)}</b></div>${S.chips<2000?'<button type="button" class="sub" id="g-fill">Refill to 20,000 chips, free</button>':''}`,
  wire(b,again){const f=b.querySelector('#g-fill');if(f)f.onclick=()=>{K.refill();again()}},
  noop(){},dealRound,toss,arc,centre,hurry(){const n=[...naps];n.forEach(f=>f());return n.length},
  stake(f){stakes.push(f)},over(id,win){K.fun?.over?.(id,win)}, // stake: chips a game holds in a running solo round. over: a round ended, win is true, false or null for neither
  show(n){
    if(n!=='home'&&!own(K.games,n))n='home';const ch=K.view!==n;K.view=n;if(n!=='teen-patti'){$('header').classList.remove('with-rule');$('#hand-rule').hidden=true}if(ch){FX.clear();$$('dialog[open]:not(.away)').forEach(d=>d.close())}
    $$('.view').forEach(v=>v.hidden=v.id!=='v-'+n);$('header h1').textContent=n==='home'?'Card night':K.games[n].title;
    for(const i of['#m-rules','#m-stats','#m-lobby','#m-home'])$(i).hidden=n==='home';K.info('');soundBtn();
    if(location.hash.slice(1)!==(n==='home'?'':n))try{location.hash=n==='home'?'':n}catch{}
    const v=$('#v-'+n);FX.cover=getComputedStyle(v).backgroundImage!=='none'||!!v.querySelector('.felt');$('#scene').classList.toggle('rest',FX.cover);if(ch&&!still)v.animate([{opacity:0,scale:n==='home'?1.02:.97},{opacity:1,scale:1}],{duration:220,easing:'cubic-bezier(.2,.8,.3,1)'});
    if(n==='home'){K.daily?.day();$('#h-chips').textContent=fmt(S.chips+(S.pk.stack||0))+' play chips';$('#h-fill').hidden=S.chips+(S.pk.stack||0)>=2000;$$('.due').forEach(e=>e.remove());if(K.daily){const n=K.daily.left(),q=(g,t)=>$(`.tile[data-g=${g}]`).insertAdjacentHTML('beforeend',`<span class="due">${t}</span>`);if(n)q('daily',n+' to do');if(K.daily.can())q('wheel','Ready')}if(ch)FX.rise($$('.tile'),30)}else K.games[n].show();
    away.splice(0).forEach(r=>r());
  },
  route(){if(K.booted&&K.loaded)K.show(location.hash.slice(1)||'home')}};
K.stake(()=>!T&&G&&!G.over&&!G.paid&&P[0]?.put||0);
K.games['teen-patti']={title:'Teen Patti',show(){render();if(!G&&!T&&!window.MP?.on)openLobby()},rules:()=>$('#rules').showModal(),stats:openStats,setup:()=>T||openLobby(),keys:{p:'#b-pack',s:'#b-see',c:'#b-bet',r:'#b-raise',w:'#b-side',n:'#b-next',k:'#b-skip'},
  mp:{min:2,max:5,options:[{key:'variant',label:'Variation',list:OPT.variant,def:'classic'},{key:'boot',label:'Boot (ante per hand)',list:OPT.boot,def:100},{key:'stack',label:'Starting chips',list:[[50,'50 boots','short game'],[150,'150 boots','normal'],[400,'400 boots','long game']],def:150}],
    start(people,o){if(T)T.close();else if(G&&!G.over&&!G.paid&&P[0]){S.chips+=P[0].put;G=null;save()} // a single player hand left open is void and its bets come back
      o={...o,boot:[10,100,1000].includes(+o.boot)?+o.boot:100,stack:+o.stack||150,variant:own(VAR,o.variant)||o.variant==='mix'?o.variant:'classic'};
      run++;G=null;P=[];want=give=null;phase='idle';log=[];say('');if($('#lobby').open)$('#lobby').close();T=room(C,people,o);P=T.seat(5);dealer=rnd(P.length);buildSeats();if(K.view!=='teen-patti')K.show('teen-patti');render();if(T.host)playHand()},
    view(d){T?.take(d)},act(id,d){T?.host&&T.reply(id,d)},left(id){T?.host&&T.left(id)},back(id){T?.host&&T.back(id)},
    stop(){if(!T)return;T.close();T=null;log=[];say('');sit()}}};
$('#m-rules').onclick=()=>K.games[K.view].rules();$('#m-stats').onclick=()=>K.games[K.view].stats();$('#m-lobby').onclick=()=>K.games[K.view].setup();
$('#gd-x').onclick=()=>$('#gd').close();
const wheelArt=`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="#5b2413"/><g class="whl">${Array.from({length:18},(_,i)=>`<path d="M60 60L60 8A52 52 0 0 1 77.800 11.100z" fill="${i%2?'#c4122f':'#1d1a1a'}" transform="rotate(${i*20} 60 60)"/>`).join('')}<circle cx="60" cy="60" r="28" fill="#ffb52e"/><circle cx="60" cy="60" r="16" fill="#5b2413"/><path d="M60 36v48M36 60h48" stroke="#5b2413" stroke-width="5"/></g><circle cx="60" cy="14" r="5" fill="#fff"/></svg>`;
const diceArt=`<svg viewBox="0 0 150 110" aria-hidden="true">${[[8,30,-12,[[1,1],[3,1],[2,2],[1,3],[3,3]]],[76,14,10,[[1,1],[3,3]]]].map(([x,y,a,p])=>`<g transform="translate(${x} ${y}) rotate(${a} 32 32)"><rect y="5" width="64" height="64" rx="13" fill="#0006"/><rect width="64" height="64" rx="13" fill="#fff"/>${p.map(([i,j])=>`<circle cx="${i*16}" cy="${j*16}" r="6.500" fill="#c4122f"/>`).join('')}</g>`).join('')}</svg>`;
const fan=h=>`<span class="fan">${h.map(([r,s])=>cardHTML({r,s})).join('')}</span>`;
const svg=(v,p)=>`<svg viewBox="${v}" aria-hidden="true">${p}</svg>`,jw=(x,y,r,a,b,n=6,q=0)=>{const P=f=>Array.from({length:n},(_,i)=>{const t=q+i/n*6.283;return`${(x+Math.cos(t)*r*f).toFixed(1)},${(y+Math.sin(t)*r*f).toFixed(1)}`}).join(' ');return`<polygon points="${P(1)}" fill="${b}" stroke="#0005" stroke-width="2"/><polygon points="${P(.82)}" fill="${a}"/><polygon points="${P(.5)}" fill="#fff" opacity=".45"/>`};
const orb=(x,y,r,a,b)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${b}"/><circle cx="${x-r*.1}" cy="${y-r*.1}" r="${r*.84}" fill="${a}"/><ellipse cx="${x-r*.35}" cy="${y-r*.45}" rx="${r*.28}" ry="${r*.16}" fill="#fff" opacity=".85" transform="rotate(-30 ${x-r*.35} ${y-r*.45})"/>`;
const pyrA=svg('0 0 150 110','<circle cx="118" cy="26" r="15" fill="#ffe08a"/><path d="M72 10 140 102H8z" fill="#ffb52e"/><path d="M72 10 140 102H84z" fill="#c97700"/><path d="M57 31h30M42 52h60M27 73h90M14 92h118" stroke="#7a4300" stroke-width="2.500" opacity=".6"/>');
const triA=svg('0 0 150 110','<path d="M8 102 42 40l32 62zM80 102l30-58 34 58z" fill="#1c6b2c"/><path d="M28 102 75 10l48 92z" fill="#6fd06a"/><path d="M75 10l48 92H82z" fill="#2f9a46"/><path d="M75 10 60 40l9-5 7 8 8-7 7 5z" fill="#fff"/><path d="M42 40l-9 17 8-4 8 5zM110 44l-9 16 9-4 8 4z" fill="#fff"/>');
const bubA=svg('0 0 150 110',orb(76,42,34,'#ff5d73','#a30c37')+orb(28,78,23,'#45c8ff','#0a56a0')+orb(122,78,25,'#ffc53f','#b86a00')),gemA=svg('0 0 150 110',jw(40,34,25,'#ff4d5e','#a30c27')+jw(108,32,24,'#42b4ff','#0b4fa8',8)+jw(74,78,27,'#4fd36b','#0c7a33',4,.785)+jw(24,86,15,'#ffb52e','#b86400',5)+jw(126,84,17,'#b676ff','#5a1fa0',5));
const sudA=svg('0 0 110 110','<rect x="3" y="3" width="104" height="104" rx="13" fill="#ffb52e"/><rect x="9" y="9" width="92" height="92" rx="7" fill="#fff"/><path d="M39.700 9v92M70.300 9v92M9 39.700h92M9 70.300h92" stroke="#17408b" stroke-width="3"/><g font-family="Mukta,sans-serif" font-weight="800" font-size="25" fill="#17408b" text-anchor="middle"><text x="24" y="33">8</text><text x="86" y="33">3</text><text x="55" y="64" fill="#c4122f">4</text><text x="86" y="94">9</text><text x="24" y="94">5</text></g>');
const bl=(x,y,w,a,b)=>`<rect x="${x}" y="${y+3}" width="${w*30-3}" height="27" rx="7" fill="${b}"/><rect x="${x}" y="${y}" width="${w*30-3}" height="26" rx="7" fill="${a}"/><rect x="${x+4}" y="${y+3}" width="${w*30-11}" height="5" rx="2.500" fill="#fff" opacity=".5"/>`,blkA=svg('0 0 152 110',bl(1,78,2,'#54c4ff','#0d62b3')+bl(61,78,3,'#8fe06a','#2c8a2f')+bl(1,47,1,'#ff7b8d','#b3173c')+bl(31,47,3,'#8fe06a','#2c8a2f')+bl(46,10,2,'#ffc95a','#c27a00'));
const drpA=svg('0 0 150 110','<path d="M18 22v70q0 14 14 14h86q14 0 14-14V22" fill="#ffffff22" stroke="#fff" stroke-width="4"/>'+jw(52,76,26,'#ffb52e','#b86400',6)+jw(104,74,28,'#42b4ff','#0b4fa8',8)+jw(78,26,17,'#4fd36b','#0c7a33',5,-1.57));
const cub=(x,y,c)=>`<path d="M${x} ${y}l25-13 25 13-25 13z" fill="#fffaf0"/><path d="M${x} ${y}l25 13v29l-25-13z" fill="#e9dcc9"/><path d="M${x+50} ${y}l-25 13v29l25-13z" fill="#cdbba4"/><circle cx="${x+12.500}" cy="${y+21}" r="7" fill="${c}"/><circle cx="${x+37.500}" cy="${y+21}" r="7" fill="${c}"/><ellipse cx="${x+25}" cy="${y}" rx="11" ry="6" fill="${c}"/>`,mahA=svg('0 0 150 118',cub(50,42,'#7a2e8e')+cub(24,57,'#d4145a')+cub(76,57,'#0a7d6c')+cub(50,70,'#f08a00')+cub(50,16,'#2463c9'));
const now=new Date(),calA=svg('0 0 120 116',`<rect x="10" y="20" width="100" height="92" rx="14" fill="#c97700"/><rect x="10" y="14" width="100" height="92" rx="14" fill="#ffc53f"/><path d="M10 42V28q0-14 14-14h72q14 0 14 14v14z" fill="#d4145a"/><path d="M34 6v18M60 6v18M86 6v18" stroke="#fff" stroke-width="7" stroke-linecap="round"/><text x="60" y="90" text-anchor="middle" font-family="'Yatra One',serif" font-size="46" fill="#3b0a20">${now.getDate()}</text>`),whlA=svg('-60 -60 120 120',`<circle r="58" fill="#5b2413"/><circle r="54" fill="#ffb52e"/><g class="whl" style="transform-origin:0 0">${['#b8155a','#0f8a77','#7a2e8e','#c2410c','#2348a8','#a3142c','#ffc53f','#14663a'].map((c,i)=>`<path d="M0 0V-49A49 49 0 0 1 34.600-34.600z" fill="${c}" transform="rotate(${i*45})"/>`).join('')}<circle r="11" fill="#fff3c9"/></g><path d="M-8-60H8L0-42z" fill="#fff"/>`);
const TILES=[['Indian favourites',[['teen-patti','Teen Patti','14 variations, blind or seen','#b8155a',fan([[14,0],[14,1],[14,3]]),1],['rummy','Rummy','13 cards, make sequences and sets','#6b2a86',fan([[7,1],[8,1],[9,1]])],['callbreak','Call break','bid your tricks, spades rule','#0b5f8a',fan([[14,0],[13,0],[12,0]])],['andar-bahar','Andar Bahar','which side gets the match?','#c2410c',fan([[10,1],[10,2]])],['dragon-tiger','Dragon Tiger','one card each, high card wins','#a3142c',fan([[13,3],[9,0]])],['seven','7 up 7 down','two dice, three bets','#0a6f5f',diceArt]]],
 ['Casino',[['poker','Poker','Texas Hold\'em, no limit','#b5301a',fan([[13,1],[12,0],[11,1]])],['blackjack','Blackjack','beat the dealer to 21','#2348a8',fan([[14,0],[13,3]])],['roulette','Roulette','37 numbers, one ball','#14663a',wheelArt],['baccarat','Baccarat','player, banker or tie','#7a0c3a',fan([[9,2],[10,3]])],['three-card','Three card poker','ante, then play or fold','#5a3a9a',fan([[12,1],[11,1],[10,1]])],['video-poker','Video poker','jacks or better','#1a56b0',fan([[11,0],[11,1],[11,3]])],['hi-lo','Hi-lo','climb the ladder, cash out in time','#b8155a',fan([[2,1],[14,0]])]]],
 ['Solitaire',[['pyramid','Pyramid','pairs that make 13','#b84a08',pyrA],['tripeaks','TriPeaks','one up or one down','#2f8f3a',triA],['solitaire','Klondike','every deal checked winnable','#0a6f5f',fan([[7,1],[6,0],[5,3]])],['spider','Spider','one, two or four suits','#4b2a86',fan([[13,0],[12,0],[11,0]])],['freecell','FreeCell','all cards open, four free cells','#0b5f8a',fan([[14,1],[2,1],[3,1]])]]],
 ['Arcade and puzzles',[['bubble','Bubble pop','aim, shoot, match three','#5a2a9a',bubA],['jewels','Jewels','swap, match, set off chains','#35195f',gemA],['sudoku','Sudoku','four levels, one solution','#1d5fc4',sudA],['blocks','Gravity blocks','slide, drop, fill rows','#14663a',blkA],['gem-drop','Gem drop','two alike make one bigger','#8a3560',drpA],['mahjong','Mahjong 3D','turn the pile, match cubes','#235fc0',mahA]]]];
TILES.unshift(['Today',[['daily','Daily challenge','three goals, 11,000 chips','#2a1a6e',calA,1],['wheel','Daily wheel','one free spin a day','#0b5f8a',whlA,1]]]);
$('#tiles').innerHTML=TILES.map(([t,g],i)=>`<h3 id="sec${i}">${t}</h3><div class="tiles">${g.map(([id,n,d,c,art,big])=>`<button class="tile${big?' hero':''}" data-g="${id}" style="background:${c}"><span class="art">${art}</span><b>${n}</b>${d}</button>`).join('')}</div>`).join('');
$$('[data-g]').forEach(b=>b.onclick=()=>{snd.card();K.show(b.dataset.g)});$('#m-home').onclick=()=>K.show('home');$('#jump').innerHTML=TILES.map(([t],i)=>`<button data-j="${i}">${t}</button>`).join('');$$('[data-j]').forEach(b=>b.onclick=()=>$('#sec'+b.dataset.j).scrollIntoView({behavior:still?'auto':'smooth',block:'start'}));
$('#h-motion').textContent=still?'Animations are off. Turn them on':'Animations on';$('#h-motion').dataset.off=still?1:0;$('#h-motion').onclick=()=>{S.motion=still?'on':'off';save();location.reload()};
$('#h-fill').onclick=()=>{K.refill();K.show('home')};
addEventListener('hashchange',()=>{const n=location.hash.slice(1)||'home';if(n!==K.view)K.route()});

function start(d){
  let o=d?.profile;if(!o)try{o=JSON.parse(localStorage.getItem(KEY))}catch{}
  S=mend(o);const back=S.pk.stack+S.play;S.pk.stack=S.play=0;if(back){S.chips+=back;save()}
  const me=Math.random().toString(36).slice(2),tab=KEY+'-tab';try{localStorage.setItem(tab,me);tabOwner=me}catch{}
  addEventListener('storage',e=>{if(e.key!==tab||!e.newValue||e.newValue===me||moved)return;moved=true;K.games.pairs?.suspend(); // two tabs would overwrite each other's chips, so the newest one plays and this one waits
    const d=document.createElement('dialog');d.className='away';d.innerHTML='<div class="in"><h2>Open in another tab</h2><p>Card night is running in a newer tab. Your chips and progress are there.</p><button class="cta">Play here instead</button></div>';d.setAttribute('closedby','none');d.onkeydown=e=>{if(e.key==='Escape')e.preventDefault()};d.oncancel=e=>e.preventDefault();d.onclose=()=>d.showModal();d.querySelector('button').onclick=()=>location.reload();document.body.append(d);
    const ask=()=>window.MP?.on?setTimeout(ask,1000):d.showModal();ask()}); // a table with friends in this tab may finish first
  sit();K.booted=1;K.route();
}
window.claude?.hot?.snapshot?.(()=>(stamp(),{profile:S}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
