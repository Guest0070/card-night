/* Play with friends: rooms, joining, and passing moves between devices. window.MP is what the tables use.
   How this file reads the contract where it left room:
   - min and max in MP.register count seats, people plus bots. A room needs two people to start. callbreak always fills four seats (or pass seats:n).
   - opts handed to start() always holds bots (a number) and speed ('relaxed', 'normal', 'quick'), unless the game lists its own option with that key.
   - Start: MP.game and MP.opts are set, K.show(game) runs, any dialog it opened is closed, then start(people,opts) runs. Same order on a guest, opts.guest=true there.
     So a table's show() must not open its own setup while MP.game is that table.
   - MP.people is the seated list while a game runs; someone who joins late sits in MP.waiting until the next game and gets no view.
     A person who left for good stays in the list with here:false, gone:true so seat numbers hold. left(id) comes once, at the moment they drop.
   - Each person also has f, the look for K.face and K.seat. MP.looks[face] is the same thing. Names have <>&"' taken out, so they are safe inside markup too.
   - MP.state(fn) keeps fn and calls it again for someone who comes back. After back(id) the last fn runs for them, so call MP.state again or let fn read live state.
   - MP.send from the host arrives at a guest's view(d), the same as MP.state. act() only ever sees people who are seated.
   - stop() runs on guests as well, so they can put the single player table back.
   - MP.over() is extra: a table may call it on the host when a match is finished, and people are offered play again or another game.
   - MP.leave() asks first, MP.leave(true) does not. From a table the host's leave brings everyone back to the room; a guest leaves the room. */
(()=>{
const{$,$$,snd}=K,KEY='cardnight-friends-v1',SS='cardnight-room',SITE='https://guest0070.github.io/card-night/',HOLD=180000,MAXG=8,BIG=65536;
const CFG=Object.assign({peer:null,hold:HOLD,relay:'wss://card-night-relay.guest0070.workers.dev'},window.MP_CFG); // MP_CFG={peer:{host,port,path}} points at another introducer, for tests or if the public one goes away
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>[...String(s??'').replace(/'/g,'\u2019').replace(/[<>&"`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2066-\u2069\ufeff]/g,'').replace(/\s+/g,' ').trim()].slice(0,14).join('').trim();
const LOOKS=[...K.CAST.map(c=>c.f),
 {bg:'#c9b6ff',skin:'#b9794b',shade:'#9c6038',hair:'#17100e',top:'#f2b705',trim:'#7a0c3a',h:'short',gl:1},
 {bg:'#ff9f7a',skin:'#e6b08a',shade:'#cb9069',hair:'#6b2f16',top:'#17408b',trim:'#ffe08a',h:'long'},
 {bg:'#9be08f',skin:'#8f5a38',shade:'#754527',hair:'#120c0a',top:'#c4122f',trim:'#fff',h:'short',be:1},
 {bg:'#ffe08a',skin:'#a86b42',shade:'#8b5331',hair:'#1c1210',top:'#0f8a77',trim:'#ff6fa3',h:'bun',ear:'#fff',bi:'#b8155a'},
 {bg:'#ff8fb6',skin:'#d99a6c',shade:'#bd7e52',hair:'#2a1a14',top:'#2a1a6e',trim:'#ffb52e',h:'crown'},
 {bg:'#8ec5ff',skin:'#e0a577',shade:'#c48558',hair:'#8d8a88',top:'#5b2413',trim:'#ffc93c',h:'short',mo:1,gl:1},
 {bg:'#f4efe6',skin:'#c98a5c',shade:'#ad6f43',hair:'#1f1512',top:'#0b5560',trim:'#d4226b',h:'turban',be:1},
 {bg:'#4b2a86',skin:'#cf9364',shade:'#b4774a',hair:'#e2307a',top:'#ffb52e',trim:'#4b2a86',h:'spike',ear:'#fff'}];
const look=n=>Number.isInteger(n)&&n>=0&&n<LOOKS.length?n:0;

/* who and where */
const T=window.__TAURI_INTERNALS__,inApp=!!T?.invoke,local=/^(localhost|127\..*|\[::1\]|.*\.localhost)$/.test(location.hostname);
const hosted=!inApp&&location.protocol==='http:'&&(!local||/^478\d\d$/.test(location.port)); // this page came from someone's phone
const blocked=!inApp&&!hosted&&(!!window.claude||/claude/.test(location.hostname)||!/^https?:$/.test(location.protocol)); // previews can't reach other devices
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',rand=n=>Array.from({length:n},()=>ABC[K.rnd(ABC.length)]).join('');
let me={name:'',face:K.rnd(LOOKS.length),addr:'',game:'',opts:{}};try{me={...me,...JSON.parse(localStorage.getItem(KEY))}}catch{}
me.name=clean(me.name);me.face=look(me.face);if(!me.opts||typeof me.opts!=='object')me.opts={};
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(me))}catch{}};
const DEF=Object.create(null),title=g=>Object.hasOwn(K.games,g)&&K.games[g].title||'Game';
const OLD='You and the host have different versions of Card night. Refresh this page. If that changes nothing, ask the host to refresh too.',verOf=g=>DEF[g]?.v||1; // a game raises mp.v when what it sends to guests changes shape. Older versions send no number, which means 1
let oops=0;
let link=null,room=null,screen='start',note='',form={code:'',addr:me.addr},viewFn=null,round=0,timers={},status='ok',since=0,busyText='',hostName='',shot=null,joinTry=0;

const MP=window.MP={scrub:x=>scrub(x),on:false,host:false,me:null,people:[],waiting:[],game:null,opts:{},looks:LOOKS,
  def:id=>DEF[id],
  register(id,d){DEF[id]=d;if(MP.on&&screen==='room')draw()},
  send(to,d){if(!MP.on)return;MP.host?put(to,{k:'msg',d}):put(null,{k:'act',d})},
  state(fn){if(!MP.host)return;viewFn=fn;for(const p of MP.people)if(p.id!=='p1'&&p.here&&!p.gone)show1(p.id)},
  fun(d){if(!MP.on||!okFun(d))return;MP.host?put(null,{k:'fun',from:'p1',d}):put(null,{k:'fun',d})}, // something thrown or said. Numbers and seat names only, never free text
  over(){if(MP.host&&MP.game)panel(true)},
  leave(now){if(!MP.on)return;if(now===true)return MP.host&&MP.game?toRoom():quit();askLeave()}};
/* everything a host sends is shown by the games, so no text in it may carry markup */
const scrub=(v,n=0)=>typeof v==='string'?v.slice(0,400).replace(/[<>&"`]/g,''):!v||typeof v!=='object'?v:n>12?null:Array.isArray(v)?v.map(x=>scrub(x,n+1)):Object.fromEntries(Object.entries(v).filter(([k])=>k!=='__proto__').map(([k,x])=>[k.replace(/[<>&"'`]/g,''),scrub(x,n+1)]));
const okFun=d=>!d||typeof d!=='object'?null:d.t==='say'&&Number.isInteger(d.n)&&d.n>=0&&d.n<40?{t:'say',n:d.n}:d.t==='throw'&&typeof d.to==='string'&&Number.isInteger(d.w)&&d.w>=0&&d.w<20&&/^(p\d{1,4}|b:[A-Za-z]{1,12})$/.test(d.to)?{t:'throw',w:d.w,to:d.to}:null;
const safe=(f,...a)=>{try{return f?.(...a)}catch(e){console.error(e)}};
const def=()=>DEF[MP.game],put=(to,o)=>link?.send(to,o);
const show1=id=>{const d=safe(viewFn,id);if(d!==undefined)put(id,{k:'view',n:round,d})};
const person=(id,name,face,here=true)=>({id,name:clean(name)||'Guest',face:look(face),here,get f(){return LOOKS[this.face]}});
const bare=p=>({id:p.id,name:p.name,face:p.face,here:p.here,gone:p.gone||undefined});
const thaw=l=>(Array.isArray(l)?l:[]).filter(p=>p&&/^p\d{1,4}$/.test(p.id)).slice(0,MAXG+1).map(p=>Object.assign(person(p.id,p.name,p.face,!!p.here),p.gone?{gone:true}:{}));
const who=id=>MP.waiting.find(p=>p.id===id)||MP.people.find(p=>p.id===id&&!p.gone);

/* host: people come and go */
function tell(to=null){const o={k:'room',people:MP.people.map(bare),waiting:MP.waiting.map(bare),pick:pick(),opts:chosen(pick()),playing:MP.game?round:0};put(to,o)}
function uname(n,id){n=clean(n)||'Guest';const all=[...MP.people,...MP.waiting].filter(p=>p.id!==id).map(p=>p.name.toLowerCase()).concat('you',K.CAST.map(c=>c.name.toLowerCase())); // seats are found by name, so nobody may share one with a bot
  if(!all.includes(n.toLowerCase()))return n;for(let i=2;;i++){const m=[...n].slice(0,12).join('').trim()+' '+i;if(!all.includes(m.toLowerCase()))return m}}
function joined(id,name,again){
  if(!MP.host||!/^p\d{1,4}$/.test(id)||id==='p1')return;clearTimeout(timers[id]);const p=who(id);
  if(again&&p){const was=p.here,sits=MP.game&&MP.people.includes(p);p.here=true;p.old=false;p.heard=Date.now();p.ask=0;tell();if(sits){put(id,startMsg());if(!was)safe(def()?.back,id);if(viewFn)show1(id)}if(!was)pip(p.name+' is back');paint();return}
  if(p)drop(id);
  const q=person(id,uname(name,id),0);(MP.game?MP.waiting:MP.people).push(q);snd.chip();pip(q.name+' joined');tell();paint()}
function dropped(id){const p=who(id);if(!MP.host||!p||!p.here)return;p.here=false;clearTimeout(timers[id]);timers[id]=setTimeout(()=>drop(id),CFG.hold);if(MP.game&&MP.people.includes(p))safe(def()?.left,id);pip(p.name+' lost the connection');tell();paint()}
function drop(id,text){const p=who(id);if(!p)return;clearTimeout(timers[id]);link?.forget?.(id);
  if(MP.game&&MP.people.includes(p)){const was=p.here;p.here=false;p.gone=true;if(was)safe(def()?.left,id)}else{MP.people=MP.people.filter(x=>x!==p);MP.waiting=MP.waiting.filter(x=>x!==p)}
  if(text)pip(p.name+' '+text);tell();paint()}
let beat0=0;setInterval(()=>{const n=Date.now(),slept=n-beat0>5000;beat0=n;if(!MP.host)return;for(const p of[...MP.people,...MP.waiting])if(p.id!=='p1'&&p.here){if(slept&&p.ask)p.ask=n; // this phone was the one asleep: give the answers time to arrive
     // a phone that went to sleep often leaves its line open
  if(p.ask&&n-p.ask>7000){p.ask=0;link.cut?.(p.id);dropped(p.id)}else if(!p.ask&&n-(p.heard||0)>6000){p.ask=n;put(p.id,{k:'hb',q:1})}}},2000);
function kick(id){const p=who(id);if(!p||id==='p1')return;put(id,{k:'out'});const l=link;setTimeout(()=>l?.kick(id),200);drop(id,'was removed')}
function heard(id,o){ // anything a guest sends
  if(!o||typeof o!=='object')return;const p=who(id);if(!p)return;p.heard=Date.now();p.ask=0;if(!p.here)joined(id,p.name,true); // quiet for a while, then back on the same line
  if(o.k==='hb'){if(o.q)put(id,{k:'hb'});return}
  if(o.k==='hi'){const f=look(o.face);if(p.face!==f){p.face=f;tell();paint()}else tell(id);return}
  if(o.k==='old'){if(!p.old){p.old=true;if(MP.game&&MP.people.includes(p))safe(def()?.left,id);pip(p.name+' needs to refresh the page');paint()}return} // their copy can't show this game, so their seat plays itself
  if(o.k==='bye'){const l=link;drop(id,'left');setTimeout(()=>l?.kick(id),50);return}
  if(o.k==='fun'){const d=okFun(o.d),n=Date.now();if(!d||n-(p.fn||0)<500)return;p.fn=n;for(const q of MP.people)if(q.id!=='p1'&&q.id!==id&&q.here&&!q.gone)put(q.id,{k:'fun',from:id,d});safe(MP.onfun,id,d);return}
  if(o.k==='act'&&MP.game&&MP.people.includes(p))safe(def()?.act,id,o.d)}
const startMsg=()=>({k:'start',v:verOf(MP.game),n:round,game:MP.game,opts:MP.opts,people:MP.people.map(bare)});
function begin(g=pick(),stay){
  const d=DEF[g];if(!d||!MP.host)return;const{bad}=plan(g);if(bad){if(MP.game)stay?pip(bad):toRoom();return} // the room says who or what is missing
  if(MP.game)halt();for(const p of MP.people)p.old=false;
  const o=chosen(g);MP.opts=o;MP.game=g;round++;viewFn=null;put(null,startMsg());tell();run(d,o)}
function run(d,o){screen='room';K.show(MP.game);$$('dialog[open]').forEach(x=>x.close());safe(d.start,MP.people.map(p=>({...bare(p),f:LOOKS[p.face]})),o);paint();wake()}
function halt(){const d=def();MP.game=null;MP.opts={};viewFn=null;safe(d?.stop);if(MP.host){MP.people=MP.people.filter(p=>!p.gone).concat(MP.waiting);MP.waiting=[]}}
function toRoom(){halt();tell();screen='room';K.show('friends');draw(1)}

/* what is picked in the room */
const FIRST=['teen-patti','poker','rummy','callbreak'],rank=g=>(FIRST.indexOf(g)+9)%9,games=()=>Object.keys(DEF).sort((a,b)=>rank(a)-rank(b)),pick=()=>DEF[me.game]?me.game:games()[0]||'';
const SPEED={key:'speed',label:'Speed',list:[['relaxed','Relaxed',''],['normal','Normal',''],['quick','Quick','']],def:'normal'};
const fixed=g=>DEF[g]?.seats||(g==='callbreak'?4:0);
const optsOf=g=>{const l=(DEF[g]?.options||[]).slice();l.unshift({key:'level',label:'Bot difficulty',list:K.levels,def:'normal'});
  if(g==='poker')l.splice(1,0,{key:'style',label:'Poker bot style',list:K.styles,def:'social'});
  if(!l.some(o=>o.key==='speed'))l.push(SPEED);return l};
function chosen(g){const r={},s=me.opts[g]||{};if(!DEF[g])return r;for(const o of optsOf(g)){const h=o.list.find(x=>String(x[0])===String(s[o.key]))||o.list.find(x=>x[0]===o.def)||o.list[0];r[o.key]=h?.[0]}if(!DEF[g].options?.some(o=>o.key==='bots'))r.bots=plan(g).bots;return r}
const crowd=()=>MP.game?MP.people.filter(p=>!p.gone).concat(MP.waiting):MP.people; // who would sit down if a game began now
function plan(g){ // seats, bots, and why Start is off
  const d=DEF[g];if(!d)return{bots:0,lo:0,hi:0,bad:'Choose a game'};const all=crowd(),n=all.length,f=fixed(g),min=f||d.min||2,max=f||d.max||5,lo=Math.max(0,min-n),hi=Math.max(0,max-n);
  const requested=Number(me.opts[g]?.bots),bots=Math.min(hi,Math.max(lo,Number.isInteger(requested)?requested:0)),here=all.filter(p=>p.here).length;
  return{bots,lo,hi,bad:n>max?`${title(g)} has ${max} seats and there are ${n} of you`:n<2?'Waiting for one more person':here<n?'Waiting for '+all.find(p=>!p.here).name:''}}

/* guest: what the host says */
function told(o){
  if(!o||typeof o!=='object')return;
  if(o.k==='hb'){if(o.q)put(null,{k:'hb'});return}
  if(o.k==='fun'){const d=okFun(o.d);if(d)safe(MP.onfun,String(o.from),d);return}
  if(o.k==='out')return gone('The host removed you from the table.');
  if(o.k==='end')return gone('The host closed the table.');
  if(o.k==='room'){const first=!room;room={pick:String(o.pick||''),opts:o.opts||{},playing:o.playing|0};MP.people=thaw(o.people);MP.waiting=thaw(o.waiting);hostName=MP.people[0]?.name||'the host';if(status!=='ok'||first){status='ok';since=0;stash()}
    if(MP.game&&(!room.playing||!MP.people.some(p=>p.id===MP.me))){const at=K.view===MP.game;halt();if(at)K.show('friends')}
    if(o.playing===0||!room.playing)note=note===OLD?'':note;if(first){screen='room';snd.win();if(K.view==='friends')draw(1)}paint();return}
  if(o.k==='start'){if(MP.game&&round===o.n)return;if(MP.game)halt();MP.people=thaw(o.people);const d=DEF[o.game];if(!d||(o.v||1)!==verOf(o.game)){round=o.n;put(null,{k:'old'});note=OLD;K.show('friends');return draw(1)}note='';oops=0;
    round=o.n;MP.game=o.game;MP.opts={...o.opts,guest:true};return run(d,MP.opts)}
  if((o.k==='view'&&o.n===round||o.k==='msg')&&MP.game)try{def()?.view?.(o.d);oops=0}catch(e){console.error(e);if(++oops===3){put(null,{k:'old'});note=OLD;halt();K.show('friends');draw(1)}}} // one bad message is skipped, three in a row mean we don't understand this host
const stash=()=>{try{MP.on&&!MP.host&&link?.token?sessionStorage.setItem(SS,JSON.stringify({kind:link.kind,code:link.code,addr:link.addr,token:link.token,id:MP.me,at:Date.now()})):sessionStorage.removeItem(SS)}catch{}};
function gone(text){const at=MP.game&&K.view===MP.game||K.view==='friends';end();note=text;screen='start';if(at){K.show('friends');draw(1)}else pip(text)}
function end(){const l=link;link=null;if(MP.game)halt();for(const i in timers)clearTimeout(timers[i]);timers={};MP.on=MP.host=false;MP.me=null;MP.people=[];MP.waiting=[];MP.game=null;room=null;status='ok';since=0;busyText='';stash();l?.stop();wake();paint()}
function quit(){if(MP.host){put(null,{k:'end'});const l=link;link={send(){},stop(){setTimeout(()=>l.stop(),250)}}}else{put(null,{k:'bye'});const l=link;link={send(){},stop(){setTimeout(()=>l.stop(),150)}}}
  end();note='';screen='start';K.show('friends');draw(1)}

/* way one: the app on the same Wi-Fi */
async function appHost(){
  let q=Promise.resolve();const r=await T.invoke('lan_start',{name:me.name});
  window.__lan=s=>{let e;try{e=typeof s==='string'?JSON.parse(s):s}catch{return}if(link!==L)return;if(e.e==='join')joined(e.id,e.name,e.again);else if(e.e==='leave')dropped(e.id);else if(e.e==='msg'){let d=e.d;if(typeof d==='string')try{d=JSON.parse(d)}catch{return}heard(e.id,d)}};
  const L={kind:'app',code:String(r.code),urls:r.urls||[],send(to,o){const data=JSON.stringify(o);q=q.then(()=>T.invoke('lan_send',{to,data})).catch(()=>{})},kick(id){T.invoke('lan_kick',{id}).catch(()=>{})},stop(){q=q.then(()=>T.invoke('lan_stop')).catch(()=>{})}};
  if(!L.urls.length){L.stop();throw{say:'This phone is not on a Wi-Fi or hotspot yet. Turn one on, then try again.'}}return L}
/* way two: over the internet. Messages pass through our relay (card-night-relay/), which works on mobile data too.
   The host also listens the older way, browser to browser through PeerJS, for when the relay is down or a guest has an old version. */
function relay(code,q){ // one socket with a pulse. on.* are set by the caller
  const on={},R={on,ok:false,poke(){if(!R.ok||done)return;const at=Date.now();try{ws.send('ping')}catch{}setTimeout(()=>{if(last<at)end(0)},4000)}, // the phone just woke up: is this line still alive?
    send(s){if(R.ok&&ws.readyState===1)ws.send(s)},close(){if(!done){done=true;clearInterval(t);try{ws.close()}catch{}}}};let ws,done=false,last=Date.now(),t;
  const end=c=>{if(done)return;done=true;clearInterval(t);const was=R.ok;R.ok=false;try{ws?.close()}catch{}on.end?.(c,was)};
  try{ws=new WebSocket(`${CFG.relay}/v1/${code}?${q}`)}catch{setTimeout(end,0,0);return R}
  ws.onmessage=e=>{if(done)return;last=Date.now();if(e.data==='pong')return;if(/^!4\d{3}$/.test(e.data)||e.data==='!1000')return end(+e.data.slice(1));if(!R.ok){if(e.data==='ok'){R.ok=true;on.ok?.()}return}on.data?.(e.data)};
  ws.onclose=e=>end(e.code);ws.onerror=()=>setTimeout(end,50,0);
  let sent=Date.now();t=setInterval(()=>{const n=Date.now(),gap=n-sent;if(!R.ok){if(gap>7000)end(0);return}
    if(gap<10000)return;if(last<sent&&gap<20000)return end(0);sent=n;try{ws.send('ping')}catch{}},1000); // a longer gap means the screen was off, so ask again first
  return R}
function pipe(send,shut){const f={};return{open:true,send(s){if(this.open)send(s)},close(){if(this.open){this.open=false;shut();f.close?.forEach(x=>x())}},gone(){if(this.open){this.open=false;f.close?.forEach(x=>x())}},on(e,x){(f[e]??=[]).push(x)},got(s){f.data?.forEach(x=>x(s))}}}
const PRE='cardnight-';
const lib=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='peerjs.min.js';s.onload=()=>window.Peer?ok():no({say:'This browser can’t do that. Try Chrome, Safari or Firefox.'});s.onerror=()=>{s.remove();no({say:NONET})};document.head.append(s)});
const NONET='No internet just now. This way of playing needs it for a moment to find your friends.',WALL='We found the table, but this network stops devices from talking to each other. Put everyone on one phone’s hotspot, or on the same Wi-Fi, and try again.';
const newPeer=id=>new Peer(id,{debug:0,...CFG.peer});
async function webHost(){
  try{await lib()}catch{}const p2p=!!window.Peer;if(!p2p&&!CFG.relay)throw{say:NONET};
  return new Promise((ok,no)=>{let tries=0,open=false,dead=false,peer,wait=0,R=null,rw=0,again=null,redial=null;const key=rand(24);const G={},seen={};let next=2; // G: id -> live line, seen: token -> id
    const L={kind:'web',code:'',send(to,o){const s=JSON.stringify({t:'m',d:o});for(const id in G)if(to===null||to===id)say(G[id].c,s)},kick(id){G[id]?.c.close()},cut(id){G[id]?.c.close()},nudge(){if(dead)return;if(R?.ok)R.poke();else if(redial){clearTimeout(again);rw=0;redial()}},forget(id){for(const t in seen)if(seen[t]===id)delete seen[t]},stop(){dead=true;say1('bye');setTimeout(()=>{peer?.destroy();R?.send('x');const r=R;setTimeout(()=>r?.close(),200)},60)}};
    const say=(c,s)=>{try{c.open&&c.send(s)}catch{}},say1=t=>{for(const id in G)say(G[id].c,JSON.stringify({t}))};
    const line=c=>{let id=null,n=0,at=0;const hush=setTimeout(()=>c.close(),8000);
      c.on('data',s=>{const now=Date.now();if(now-at>1000){at=now;n=0}if(++n>40||typeof s!=='string'||s.length>BIG){if(n>200)c.close();return}let o;try{o=JSON.parse(s)}catch{return}if(!o)return;
        if(!id){if(o.t!=='join')return;clearTimeout(hush);const bad=w=>{say(c,JSON.stringify({t:'refused',why:w}));setTimeout(()=>c.close(),400)};let tk=typeof o.token==='string'?o.token:'';const back=tk&&Object.hasOwn(seen,tk);
          if(!back&&MP.people.filter(p=>!p.gone).length+MP.waiting.length>MAXG)return bad('full');
          if(back){id=seen[tk];const old=G[id];delete G[id];if(old){say(old.c,JSON.stringify({t:'bye',why:'replaced'}));setTimeout(()=>old.c.close(),300)}}else{id='p'+next++;tk=rand(24);seen[tk]=id}
          G[id]={c};say(c,JSON.stringify({t:'hello',id,token:tk}));joined(id,o.name,back);return}
        if(G[id]?.c!==c)return;if(o.t==='m')heard(id,o.d)});
      const off=()=>{clearTimeout(hush);if(id&&G[id]?.c===c){delete G[id];dropped(id)}};c.on('close',off);c.on('error',off);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')off()})};
    const ready=()=>{if(!open&&!dead){open=true;ok(L)}};
    const go=()=>{let down=0;const all=(p2p?1:0)+(CFG.relay?1:0);L.code=rand(6);let stale=false;
      const bad=(again,say)=>{if(open||dead||stale)return;if(again){stale=true;peer?.destroy();R?.close();R=null;if(tries++<4)return go();dead=true;return no({say:NONET})}if(++down>=all){dead=true;peer?.destroy();no({say:say||NONET})}};
      if(CFG.relay){let counted=false;const dial=()=>{redial=null;if(dead||stale)return;const P={},r=R=relay(L.code,'as=host&key='+key);
          r.on.ok=()=>{rw=0;ready()};
          r.on.data=s=>{const id=s.slice(0,8),k=s[8];if(k==='+'){const c=P[id]=pipe(x=>r.send(id+'|'+x),()=>{r.send(id+'!');delete P[id]});line(c)}else if(k==='-'){const c=P[id];delete P[id];c?.gone()}else if(k==='|')P[id]?.got(s.slice(9))};
          r.on.end=(code,was)=>{for(const id in P){const c=P[id];delete P[id];c.gone()}if(dead||stale)return;if(code===4403)return open?0:bad(true);if(!was&&!open&&!counted){counted=true;bad(false)}redial=dial;again=setTimeout(dial,rw=Math.min(15000,rw*2||500))}};dial()}
      if(p2p){const pr=peer=newPeer(PRE+L.code);let up=false,failed=false;
        const fail=e=>{if(up||failed||stale)return;failed=true;clearTimeout(to);pr.destroy();if(e.type==='unavailable-id')return open?0:bad(true);bad(false,e.type==='browser-incompatible'&&!CFG.relay?'This browser can’t host. Try Chrome, Safari or Firefox.':NONET)},to=setTimeout(()=>fail({type:'network'}),15000);
        pr.on('open',()=>{wait=0;if(up)return;up=true;clearTimeout(to);ready()});pr.on('error',fail);pr.on('connection',line);
        pr.on('disconnected',()=>{if(up&&!dead)setTimeout(()=>{if(!dead&&pr.disconnected&&!pr.destroyed)try{pr.reconnect()}catch{}},wait=Math.min(15000,wait*2||800))})}};
    go()})}

/* guest line, for both ways. It keeps trying for three minutes */
function guestLine(kind,code,addr,token){
  const L={kind,code,addr,token:token||'',heard:0,ask:0,tries:0};let raw=null,dead=false,at=0,wait=0,retry=null,guard=null,ready=false;
  const lost=why=>{if(dead)return;clearTimeout(guard);const r=raw;raw=null;ready=false;r?.close();
    if(!L.token){dead=true;L.fail?.(why);return}
    if(!at){at=Date.now();status='lost';since=at;paint()}
    if(Date.now()-at>CFG.hold){dead=true;status='gone';paint();return}
    clearTimeout(retry);wait=Math.min(6000,wait?wait*1.7:400);retry=setTimeout(open,wait)};
  const frame=s=>{let o;if(dead||typeof s!=='string')return;try{o=JSON.parse(s)}catch{return}if(!o)return;L.heard=Date.now();L.ask=0;
    if(o.t==='hello'){L.token=String(o.token||'');MP.me=String(o.id);ready=true;clearTimeout(guard);guard=setTimeout(()=>lost('quiet'),9000);L.hello?.();L.send(null,{k:'hi',face:me.face})}
    else if(o.t==='refused'){const back=!!L.token;dead=true;clearTimeout(guard);raw?.close();back?gone('That table has closed.'):L.fail?.(o.why)}
    else if(o.t==='bye'){dead=true;clearTimeout(guard);gone(o.why==='kicked'?'The host removed you from the table.':o.why==='replaced'?'You opened this table in another tab.':'The host closed the table.')}
    else if(o.t==='m'){if(o.d?.k==='room'){clearTimeout(guard);at=0;wait=0;L.tries=0}told(scrub(o.d))}};
  const open=()=>{if(dead)return;clearTimeout(retry);L.tries++;raw=(kind==='app'?wsLine:CFG.relay?netLine:webLine)(L,frame,lost);guard=setTimeout(()=>lost('slow'),kind==='app'?7000:23000)};
  L.send=(to,o)=>{if(ready)raw?.send(JSON.stringify({t:'m',d:o}))};
  L.stop=()=>{dead=true;clearInterval(beat);clearTimeout(retry);clearTimeout(guard);raw?.close();raw=null};
  L.nudge=()=>{if(dead)return;if(at){wait=0;if(!raw)open()}else if(ready&&!L.ask){L.ask=Date.now();L.send(null,{k:'hb',q:1})}};
  L.again=()=>{if(status!=='gone')return;dead=false;at=Date.now();since=at;status='lost';wait=0;paint();open()};
  let tick=Date.now(),kept=tick;const beat=setInterval(()=>{const n=Date.now(),slept=n-tick>5000;tick=n;if(!ready||at)return;if(slept&&L.ask)L.ask=n;if(n-kept>3e4){kept=n;stash()}
    if(L.ask&&n-L.ask>5500)lost('quiet');else if(!L.ask&&n-L.heard>6000)L.nudge()},1500);
  L.open=open;return L}
function wsLine(L,frame,lost){let ws,done=false;const off=w=>{if(!done){done=true;lost(w)}};
  try{ws=new WebSocket(`ws://${L.addr}/ws?code=${encodeURIComponent(L.code)}&name=${encodeURIComponent(me.name)}${L.token?'&token='+encodeURIComponent(L.token):''}`)}catch{setTimeout(off,0,'net');return{send(){},close(){done=true}}}
  ws.onmessage=e=>!done&&frame(e.data);ws.onclose=ws.onerror=()=>off('net');return{send(s){if(ws.readyState===1)ws.send(s)},close(){done=true;try{ws.close()}catch{}}}}
function netLine(L,frame,lost){let old=null,done=false,met=false;const r=relay(L.code,'as=guest');
  r.on.ok=()=>{met=true;r.send(JSON.stringify({t:'join',name:me.name,token:L.token||undefined}))};r.on.data=s=>!done&&frame(s);
  r.on.end=c=>{if(done)return;if(met||c===4429||c===4409&&(!L.token||L.tries%3)){done=true;return lost(c===4429?'full':c===4409?'away':'net')} // 4409: the host has a table here but dropped out for a moment. Every third try also looks for them the older way
    old=webLine(L,frame,w=>{done=true;lost(w)})}; // not on the relay: try the older way
  return{send(s){old?old.send(s):r.send(s)},close(){done=true;r.close();old?.close()}}}
function webLine(L,frame,lost){let peer,c,done=false,met=false;const off=w=>{if(!done){done=true;setTimeout(()=>peer?.destroy(),0);lost(w)}};
  lib().then(()=>{if(done)return;if(!window.Peer)return off('none');peer=newPeer(PRE+'g-'+rand(12));const to=setTimeout(()=>off(peer.open?'wall':'none'),14000);
    peer.on('error',e=>{if(c?.open)return;clearTimeout(to);off(e.type==='peer-unavailable'?'code':e.type==='browser-incompatible'?'old':e.type==='webrtc'||met?'wall':'none')});
    peer.on('open',()=>{if(c||done)return;met=true;c=peer.connect(PRE+L.code,{reliable:true,serialization:'raw'});c.on('open',()=>{clearTimeout(to);c.send(JSON.stringify({t:'join',name:me.name,token:L.token||undefined}))});c.on('data',s=>!done&&frame(s));c.on('close',()=>off('net'));c.on('error',()=>{if(!c.open)off('wall')});c.on('iceStateChanged',s=>{if(s==='failed')off(c.open?'net':'wall')})});
    peer.on('disconnected',()=>{if(!done&&c?.open)setTimeout(()=>{if(!done&&!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch{}},4000)})},()=>off('none'));
  return{send(s){try{c?.open&&c.send(s)}catch{}},close(){done=true;const p=peer;setTimeout(()=>p?.destroy(),120)}}}
const WHY={code:'That code doesn’t match a table. Check it with the host.',full:'That table is full.',away:'The host has lost the connection for a moment. Try again shortly.',busy:'The host’s phone is busy. Wait a moment and try again.',wall:WALL,none:NONET,old:'This browser can’t join. Try Chrome, Safari or Firefox.',slow:'No answer from the table. Ask the host to keep the game open, then try again.'};
const FAR='Can’t reach that phone. Check that you are on the same Wi-Fi or hotspot as the host, and that the address is right.';

async function host(kind){
  if(!named())return;const t=++joinTry;busyText='Setting up your table';screen='busy';draw(1);
  let l;try{l=await(kind==='app'?appHost():webHost())}catch(e){if(t!==joinTry)return;note=e?.say||(kind==='app'?'Couldn’t open a table on this phone. Check the Wi-Fi or hotspot and try again.':NONET);screen='start';return draw(1)}
  if(t!==joinTry)return l.stop();link=l;note='';Object.assign(MP,{on:true,host:true,me:'p1',people:[person('p1',uname(me.name,'p1'),me.face)],waiting:[],game:null});screen='room';snd.win();draw(1);paint();wake()}
function join(kind,code,addr,token){
  if(!token&&!named())return;const t=++joinTry;link?.stop();busyText=token?'Getting you back to your table':'Finding the table';screen='busy';MP.on=MP.host=false;
  const L=link=guestLine(kind,code,addr,token);status='ok';
  L.hello=()=>{if(link!==L)return;MP.on=true;note='';stash();wake()};
  L.fail=w=>{if(link!==L||t!==joinTry)return;end();note=kind==='app'&&(w==='net'||w==='slow')?FAR+(inApp?` If it still fails, open http://${addr} in your phone’s browser.`:''):WHY[w]||WHY.slow;screen=hosted?'start':'join';draw(1)};
  if(token)MP.on=true;if(K.view==='friends')draw(1);L.open()}
const named=()=>{me.name=clean(me.name);if(me.name){keep();return true}note='Type your name first.';draw();$('#mp-name')?.focus();FX.shake($('#mp-name'));return false};

/* QR code: byte mode, level M, versions 1 to 6 */
function qr(text){
  const d=[...new TextEncoder().encode(text)],V=[[26,10,1],[44,16,1],[70,26,1],[100,18,2],[134,24,2],[172,16,4]],v=V.findIndex(([t,e,b])=>t-e*b>=d.length+2)+1;if(!v)return null;
  const[tot,ec,bl]=V[v-1],cap=tot-ec*bl,bits=[],add=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>i&1)};add(4,4);add(d.length,8);d.forEach(x=>add(x,8));add(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));for(let i=0;cw.length<cap;i++)cw.push(i%2?17:236);
  const E=[],Lg=[];for(let i=0,x=1;i<255;i++){E[i]=x;Lg[x]=i;x=x<<1^(x>127?285:0)}const mul=(a,b)=>a&&b?E[(Lg[a]+Lg[b])%255]:0;
  let g=[1];for(let i=0;i<ec;i++){const n=[...g,0];g.forEach((c,j)=>n[j+1]^=mul(c,E[i]));g=n}
  const k=cap/bl,B=Array.from({length:bl},(_,i)=>cw.slice(i*k,i*k+k)),C=B.map(b=>{const r=[...b,...Array(ec).fill(0)];for(let i=0;i<k;i++){const f=r[i];if(f)g.forEach((c,j)=>r[i+j]^=mul(c,f))}return r.slice(k)}),out=[];
  for(let i=0;i<k;i++)B.forEach(b=>out.push(b[i]));for(let i=0;i<ec;i++)C.forEach(b=>out.push(b[i]));
  const n=17+4*v,M=Array.from({length:n},()=>Array(n).fill(null)),set=(r,c,x)=>{if(r>=0&&c>=0&&r<n&&c<n)M[r][c]=x};
  for(const[r,c]of[[3,3],[3,n-4],[n-4,3]])for(let i=-4;i<5;i++)for(let j=-4;j<5;j++){const m=Math.max(Math.abs(i),Math.abs(j));set(r+i,c+j,m!==2&&m!==4?1:0)}
  if(v>1)for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)set(n-7+i,n-7+j,Math.max(Math.abs(i),Math.abs(j))!==1?1:0);
  for(let i=8;i<n-8;i++)M[6][i]=M[i][6]=i%2?0:1;
  const F=(A,m)=>{let x=m<<10;for(let i=4;i>=0;i--)if(x>>i+10&1)x^=1335<<i;x=(m<<10|x)^21522;for(let i=0;i<15;i++){const b=x>>i&1;A[i<6?i:i<8?i+1:n-15+i][8]=b;A[8][i<8?n-1-i:i<9?7:14-i]=b}A[n-8][8]=1};F(M,0);
  const free=[];let up=true;for(let c=n-1;c>0;c-=2){if(c===6)c--;for(let i=0;i<n;i++){const r=up?n-1-i:i;for(const x of[c,c-1])if(M[r][x]===null)free.push([r,x])}up=!up}
  const MK=[(r,c)=>(r+c)%2,r=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>((r>>1)+(c/3|0))%2,(r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2];
  let best=null,low=1e9;MK.forEach((f,m)=>{const A=M.map(r=>r.slice());free.forEach(([r,c],i)=>A[r][c]=(out[i>>3]>>7-i%8&1)^(f(r,c)?0:1));F(A,m);
    let p=0,dark=0;const ln=a=>{let q=1;for(let i=1;i<=n;i++)if(a[i]===a[i-1])q++;else{if(q>4)p+=q-2;q=1}const s=a.join('');for(const z of['10111010000','00001011101'])for(let i=s.indexOf(z);i>=0;i=s.indexOf(z,i+1))p+=40};
    for(let i=0;i<n;i++){ln(A[i]);ln(A.map(r=>r[i]));for(let j=0;j<n;j++){dark+=A[i][j];if(i&&j&&A[i][j]===A[i-1][j]&&A[i][j]===A[i][j-1]&&A[i][j]===A[i-1][j-1])p+=3}}p+=Math.floor(Math.abs(dark*20/n/n-10))*10;if(p<low){low=p;best=A}});
  return best}
MP.qr=qr;
const qrSVG=t=>{const m=qr(t);if(!m)return'';const n=m.length+8;return`<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="Picture code to scan" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#2b0617" d="${m.map((r,y)=>r.map((x,i)=>x?`M${i+4} ${y+4}h1v1h-1z`:'').join('')).join('')}"/></svg>`};
const linkOf=u=>link.kind==='app'?`${u||link.urls[0]}/#join-${link.code}`:`${/^https/.test(location.protocol)&&!inApp||local&&!inApp?location.origin+location.pathname:SITE}#join-${link.code}`;

/* screens */
const V=K.mount('friends','<div id="mp-root"></div>',`
#v-friends{display:block;overflow-y:auto;overflow-x:clip;height:100%;padding:clamp(50px,10vh,92px) clamp(12px,4vw,40px) 28px}
#mp-root{max-width:520px;margin:auto}#mp-root.wide{max-width:1000px}.mp-two>div+div{margin-top:18px}.mp-two .mp-b:first-child{margin-top:0}@media(min-width:700px){#mp-root.mid{max-width:860px}.mid .mp-two{display:grid;grid-template-columns:1fr 1fr;gap:26px;padding:24px;align-items:center}.mid .mp-two>div+div{margin:0}}@media(max-height:500px) and (min-width:560px){#v-friends{padding-top:12px}#mp-root .lead{margin-bottom:10px}#mp-root .mp-two{padding:14px 16px}.mp-two .fld{margin-bottom:8px}.mp-two .mp-faces{gap:6px}}
#mp-root h2{font:400 clamp(32px,6vw,52px)/1.05 var(--show);text-align:center;margin:0 0 6px}#mp-root .lead{text-align:center;margin:0 auto 16px;color:#ffd98e;font-weight:600;max-width:46ch;text-wrap:balance}
.mp-c{background:var(--pale);color:var(--ink);border-radius:20px;padding:18px;box-shadow:0 8px 0 #0005;margin-bottom:16px}.mp-c h3{font:400 24px/1.1 var(--show);margin:0 0 12px}
.mp-c input[type=text]{width:100%;min-height:54px;border:0;border-radius:12px;box-shadow:inset 0 0 0 2px #f0bccf;background:#fff;color:var(--ink);font:800 20px/1.2 Mukta,sans-serif;padding:8px 14px}.mp-c input[type=text]:focus{outline:3px solid var(--rani);outline-offset:0}
.mp-c input.code{font-size:30px;letter-spacing:.22em;text-align:center;text-transform:uppercase}.mp-c .lbl{display:block;font-weight:800;margin:0 0 6px}.mp-c .fld{margin-bottom:14px}.mp-c .tip{font-size:15px;margin:6px 0 0;color:#6b3350}
.mp-faces{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.mp-faces label{position:relative;cursor:pointer;border-radius:50%;aspect-ratio:1;border:3px solid #fff;box-shadow:0 2px 0 #0003;transition:transform .18s cubic-bezier(.2,1.7,.4,1)}.mp-faces svg{display:block;width:100%;height:100%;border-radius:50%}.mp-faces input{position:absolute;inset:0;opacity:0;margin:0;width:100%;height:100%;cursor:pointer}
.mp-faces label:has(:checked){border-color:var(--rani);box-shadow:0 0 0 4px var(--gold);transform:scale(1.06)}.mp-faces label:has(:focus-visible){outline:3px solid var(--ink);outline-offset:5px}
.mp-b{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border-radius:16px;padding:13px 16px;min-height:72px;margin-top:12px;background:var(--rani);color:#fff;box-shadow:0 5px 0 #5c062b;transition:transform .15s}.mp-b:hover{transform:translateY(-2px)}.mp-b:active{transform:translateY(3px);box-shadow:0 2px 0 #5c062b}.mp-b svg{width:38px;height:38px;flex:none}.mp-b b{display:block;font:400 25px/1.1 var(--show)}.mp-b span{font-weight:600;font-size:15px;line-height:1.25}.mp-b.gold{background:var(--gold);color:var(--ink);box-shadow:0 5px 0 #c57f00}
.mp-n{background:#fff;color:var(--ink);border-left:8px solid var(--gold);border-radius:12px;padding:11px 14px;font-weight:600;margin:0 0 14px}
.mp-l{background:none;color:inherit;font-weight:800;text-decoration:underline;text-underline-offset:4px;padding:0 14px}.mp-mid{display:block;margin:4px auto 0}
.mp-g{display:grid;gap:16px;align-items:start}.mp-g .mp-c{margin:0}@media(min-width:860px){.mp-g{grid-template-columns:340px minmax(0,1fr)}}
.mp-inv{text-align:center}.mp-inv svg{display:block;width:min(100%,232px);margin:0 auto 12px;border-radius:14px;box-shadow:0 0 0 4px var(--gold)}.mp-code{font:800 46px/1 Mukta,sans-serif;letter-spacing:.14em;margin:2px -.14em 8px 0;color:var(--rani)}.mp-url{font-weight:800;font-size:17px;overflow-wrap:anywhere;user-select:all;margin:0 0 12px}.mp-inv ul{list-style:none;margin:0;padding:0;font-weight:600;overflow-wrap:anywhere}.mp-inv summary{min-height:44px;display:grid;place-items:center;cursor:pointer;font-weight:600}
.mp-p,.in .mp-p{list-style:none;margin:0;padding:0;max-width:none}.mp-p li{display:flex;align-items:center;gap:12px;min-height:60px;border-bottom:1px solid #f0bccf}.mp-p li:last-child{border:0}.mp-p .pf{width:48px;height:48px;flex:none;position:relative}.mp-p svg{width:100%;height:100%;border-radius:50%;display:block}.mp-p .pf::after{content:"";position:absolute;right:-2px;bottom:0;width:15px;height:15px;border-radius:50%;background:#1f9d4d;border:3px solid var(--pale)}.mp-p .off .pf::after{background:#b0a0a8}.mp-p .off svg{filter:grayscale(1);opacity:.55}
.mp-p div{flex:1;line-height:1.2}.mp-p b{display:block;font-size:18px;overflow-wrap:anywhere}.mp-p small{font-size:14px;color:#6b3350}.mp-p button{background:#fff;box-shadow:inset 0 0 0 2px #f0bccf;border-radius:10px;padding:0 13px;font-size:15px}
.mp-s{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;font-weight:800}.mp-s>span{flex:1}.mp-s small{display:block;font-weight:600;font-size:14px}.mp-st{display:flex;align-items:center;gap:4px}.mp-st button{width:46px;height:46px;border-radius:12px;background:#fff;box-shadow:inset 0 0 0 2px #f0bccf;font-size:24px;padding:0}.mp-st button:disabled{opacity:.35}.mp-st b{min-width:34px;text-align:center;font:400 28px/1 var(--show)}
#mp-gf .cta{box-shadow:0 4px 0 #c57f00,0 0 0 9px var(--pale)}#mp-gf .cta:disabled{box-shadow:0 0 0 9px var(--pale)}
.mp-more{margin-bottom:16px;background:#fff;border-radius:12px;box-shadow:inset 0 0 0 2px #f0bccf}.mp-more summary{display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;cursor:pointer;font-weight:800;list-style:none}.mp-more summary::-webkit-details-marker{display:none}.mp-more summary b{flex:1;text-align:right;font-weight:600}.mp-more summary::after{content:"";width:9px;height:9px;border:solid var(--rani);border-width:0 3px 3px 0;transform:rotate(45deg) translate(-2px,-2px);transition:transform .2s}.mp-more[open] summary::after{transform:rotate(225deg) translate(-2px,-2px)}.mp-more .opts{padding:2px 8px 8px}
@media(min-width:860px){.mp-inv{position:sticky;top:0}}
@media(max-width:859px){#mp-room.met .mp-inv{display:grid;grid-template-columns:112px minmax(0,1fr);gap:2px 16px;align-items:center;text-align:left;padding:14px}#mp-room.met .mp-inv svg{grid-row:1/4;width:112px;margin:0}#mp-room.met .mp-inv .lbl,#mp-room.met .mp-inv details{display:none}#mp-room.met .mp-code{font-size:32px;margin:0}#mp-room.met .mp-url{font-size:14px;margin:0 0 6px}}
#mp-f .cta{position:static}.mp-c .cta:disabled{background:#e5cfd8;color:#6b3350;box-shadow:none;font-size:17px!important}
.mp-w{display:grid;place-items:center;gap:14px;text-align:center;padding:34px 16px;font-weight:800;font-size:18px}.mp-w .whl3{display:flex;gap:8px}.mp-w i{width:18px;height:18px;border-radius:50%;background:var(--rani);animation:hop .9s ease-in-out infinite}.mp-w i:nth-child(2){background:var(--gold);animation-delay:.15s}.mp-w i:nth-child(3){background:#0f8a77;animation-delay:.3s}
#app.mpb{grid-template-rows:auto auto minmax(0,1fr)}#mp-bar{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;background:linear-gradient(#0004,#0004),var(--deep);font-weight:600;font-size:15px;width:100%;text-align:left;border-radius:0;color:#fff}#mp-bar .fs{display:flex;flex:none}#mp-bar .fs span{width:30px;height:30px;border-radius:50%;border:2px solid #1f9d4d;margin-right:-7px;overflow:hidden;background:#fff}#mp-bar .fs span.off{border-color:#e2607f;filter:grayscale(1);opacity:.7}#mp-bar .fs svg{width:100%;height:100%;display:block}#mp-bar .tx{flex:1;margin-left:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mp-bar .go{background:var(--wall2);border-radius:14px;padding:5px 13px;font-weight:800;font-size:14px}#mp-bar.warn{background:var(--gold);color:var(--ink)}#mp-bar.warn .go{background:#fff}
#mp-pill{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:62;background:var(--gold);color:var(--ink);border-radius:28px;min-height:54px;padding:0 24px;font-size:18px;box-shadow:0 5px 0 #c57f00,0 12px 26px #0008;white-space:nowrap;max-width:94%}
#mp-pip{position:absolute;left:50%;top:118px;transform:translateX(-50%);z-index:64;background:#fff;color:var(--ink);border-radius:22px;padding:9px 18px;font-weight:800;pointer-events:none;box-shadow:0 5px 16px #0007;max-width:92%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tile[data-g=friends]{grid-column:1/-1}.tile[data-g=friends] .art>svg{height:clamp(92px,12vw,126px)}`);
V.id='v-friends';
const root=$('#mp-root'),app=$('#app');
const IC={wifi:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M5 16a21 21 0 0 1 30 0M11 23a13 13 0 0 1 18 0"/><circle cx="20" cy="31" r="2.500" fill="currentColor"/></svg>',net:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3.500" aria-hidden="true"><circle cx="20" cy="20" r="15"/><path d="M5 20h30M20 5c-10 9-10 21 0 30 10-9 10-21 0-30z"/></svg>',host:'<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="22" rx="17" ry="10" fill="#5b2413"/><ellipse cx="20" cy="20" rx="17" ry="10" fill="#0f8a77" stroke="#fff" stroke-width="2"/><path d="M20 15v10M15 20h10" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/></svg>',join:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 6h9q3 0 3 3v22q0 3-3 3h-9M5 20h18M16 12l8 8-8 8"/></svg>'};
const noteHTML=()=>note?`<p class="mp-n" role="alert">${esc(note)}</p>`:'';
const meHTML=()=>`<div class="fld"><label class="lbl" for="mp-name">Your name</label><input type="text" id="mp-name" maxlength="14" autocomplete="nickname" autocapitalize="words" spellcheck="false" placeholder="What friends call you" value="${esc(me.name)}"></div><fieldset style="margin:0"><legend>Your look</legend><div class="mp-faces">${LOOKS.map((f,i)=>`<label><input type="radio" name="mpface" value="${i}" aria-label="Look ${i+1}" ${i===me.face?'checked':''}>${K.face(f)}</label>`).join('')}</div></fieldset>`;
const list=(l,kicks)=>`<ul class="mp-p">${l.filter(p=>!p.gone).map(p=>`<li class="${p.here?'':'off'}"><span class="pf">${K.face(p.f)}</span><div><b>${esc(p.name)}</b><small>${[p.id===MP.me?'You':'',p.id==='p1'?'Host':'',p.here?p.old?'Needs to refresh the page':'':'Away, seat kept for now'].filter(Boolean).join(', ')||'Here'}</small></div>${kicks&&p.id!=='p1'?`<button data-kick="${p.id}" aria-label="Remove ${esc(p.name)}">Remove</button>`:''}</li>`).join('')}</ul>`;
const codeField=()=>`<div class="fld"><label class="lbl" for="mp-code">Code from the host</label><input type="text" class="code" id="mp-code" autocomplete="off" autocapitalize="characters" spellcheck="false" ${hosted?'inputmode="numeric" maxlength="4"':''} value="${esc(form.code)}"></div>`;
const kindOf=c=>/^\d{4}$/.test(c)?'app':/^[A-HJ-NP-Z2-9]{6}$/.test(c)?'web':'';

function draw(fresh){
  if(K.view!=='friends')return;const y=V.scrollTop;root.className=screen==='room'?'wide':'';
  if(blocked)root.innerHTML=`<h2>Play with friends</h2><p class="lead">This preview can’t reach other phones.</p><div class="mp-c"><p style="margin:0 0 14px">Open Card night on its own page to host a table or join one.</p><a class="mp-b gold" href="${SITE}" target="_blank" rel="noopener" style="text-decoration:none">${IC.net}<span><b>Open Card night</b>guest0070.github.io/card-night</span></a></div>`;
  else SCREEN[screen]();
  if(fresh){V.scrollTop=0;FX.rise($$('#mp-root>*,#mp-root .mp-g>*'),60)}else V.scrollTop=y}
const SCREEN={
  start(){
    root.className='mid';root.innerHTML=`${hosted?'<h2>Join the table</h2>':''}<p class="lead">${hosted?'Type your name and the code on the host’s screen.':'Everyone plays on their own phone or computer. Only you see your cards.'}</p>${noteHTML()}<form class="mp-c mp-two" id="mp-f"><div>${meHTML()}</div><div>${hosted?`${codeField()}<button class="cta">Join</button>`:`<button type="button" class="mp-b gold" id="mp-host">${IC.host}<span><b>Host a table</b>Friends join with a code</span></button><button type="button" class="mp-b" id="mp-join">${IC.join}<span><b>Join a table</b>You have a code or a link</span></button>`}</div></form>`;
    wireMe();if(hosted)wireCode();else{$('#mp-host').onclick=()=>{if(!named())return;note='';if(inApp){screen='ways';draw(1)}else host('web')};$('#mp-join').onclick=()=>{if(!named())return;note='';screen='join';draw(1);$('#mp-code')?.focus({preventScroll:true})}}
    $('#mp-f').onsubmit=e=>{e.preventDefault();hosted?tryJoin():$('#mp-join').click()}},
  ways(){
    root.innerHTML=`<h2>Host a table</h2><p class="lead">Where are your friends?</p>${noteHTML()}<div class="mp-c"><button class="mp-b gold" id="mp-wifi" style="margin-top:0">${IC.wifi}<span><b>Same Wi-Fi, no internet</b>They are next to you, on the same Wi-Fi or on this phone’s hotspot</span></button><button class="mp-b" id="mp-net">${IC.net}<span><b>Over the internet</b>They are somewhere else. Everyone needs internet</span></button></div><button class="mp-l mp-mid" id="mp-back">Back</button>`;
    $('#mp-wifi').onclick=()=>host('app');$('#mp-net').onclick=()=>host('web');back()},
  join(){
    const k=kindOf(form.code),far=k==='app';
    root.innerHTML=`<h2>Join a table</h2><p class="lead">Scanning the host’s picture code with your camera works too.</p>${noteHTML()}<form class="mp-c" id="mp-f">${me.name?'':meHTML()+'<div style="height:14px"></div>'}${codeField()}<div class="fld" id="mp-far" ${far?'':'hidden'}><label class="lbl" for="mp-addr">Address on the host’s screen</label><input type="text" id="mp-addr" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="192.168.1.5:47800" value="${esc(form.addr)}">${inApp?'':'<p class="tip">A four digit code is for a table on someone’s phone. It opens as its own page, so you go there to join. You need to be on the same Wi-Fi or hotspot.</p>'}</div><button class="cta" id="mp-go">${far&&!inApp?'Open the table':'Join'}</button></form><button class="mp-l mp-mid" id="mp-back">Back</button>`;
    if(!me.name)wireMe();wireCode();back();$('#mp-f').onsubmit=e=>{e.preventDefault();tryJoin()}},
  busy(){root.innerHTML=`<h2>Play with friends</h2><div class="mp-c mp-w" role="status"><span class="whl3"><i></i><i></i><i></i></span>${esc(busyText)}</div><button class="mp-l mp-mid" id="mp-stop">Stop</button>`;$('#mp-stop').onclick=()=>{joinTry++;end();note='';screen='start';draw(1)}},
  room(){MP.host?hostRoom():guestRoom()}};
const back=()=>$('#mp-back').onclick=()=>{note='';screen='start';draw(1)};
function wireMe(){const i=$('#mp-name');i.oninput=()=>{me.name=i.value};i.onchange=()=>{i.value=me.name=clean(i.value);keep()};$$('[name=mpface]').forEach(r=>r.onchange=()=>{me.face=+r.value;keep();snd.chip();FX.burst(r.parentNode,10,undefined,.5)})}
function parse(s){s=s.trim();const m=/(?:^|#|\/)join-([a-z0-9]{4,6})\b/i.exec(s);if(m)s=s.replace(/\/?#.*$/,'');const a=/^(?:http:\/\/)?((?:\d{1,3}\.){3}\d{1,3}:\d{2,5})/.exec(s);return{code:(m?m[1]:a?'':s).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6),addr:a?.[1]}}
function wireCode(){const i=$('#mp-code');i.oninput=()=>{const p=parse(i.value);form.code=p.code;if(p.addr)form.addr=p.addr;if(i.value!==p.code)i.value=p.code;const f=$('#mp-far');if(f){const far=kindOf(p.code)==='app';f.hidden=!far;$('#mp-go').textContent=far&&!inApp?'Open the table':'Join';if(p.addr)$('#mp-addr').value=p.addr}};const a=$('#mp-addr');if(a)a.oninput=()=>{const p=parse(a.value);form.addr=p.addr||a.value.trim();if(p.addr&&p.code){form.code=p.code;i.value=p.code;a.value=p.addr}}}
function tryJoin(){
  if(!named())return;const k=hosted?(/^\d{4}$/.test(form.code)?'app':''):kindOf(form.code),bad=t=>{note=t;draw();FX.shake($('#mp-code'))};
  if(!k)return bad(hosted?'The code is four digits.':form.code.length===6&&/[01IO]/.test(form.code)?'Codes never use 0, 1, I or O. Check those letters again.':'A code has four digits, or six letters and numbers.');
  if(k==='web')return join('web',form.code);if(hosted)return join('app',form.code,location.host);
  const a=/^(?:http:\/\/)?((?:\d{1,3}\.){3}\d{1,3}:\d{2,5})\/?$/.exec(form.addr)?.[1];if(!a)return bad('Type the address from the host’s screen too. It looks like 192.168.1.5:47800.');
  me.addr=a;keep();if(inApp)return join('app',form.code,a);location.href=`http://${a}/#join-${form.code}`}

const n2=n=>['no','one','two','three','four','five','six','seven','eight'][n]||n;
function hostRoom(){
  const g=pick(),url=linkOf();
  if(!$('#mp-room')||root.dataset.code!==link.code){root.dataset.code=link.code;
    root.innerHTML=`<h2>Your table</h2><p class="lead">${link.kind==='app'?'Friends on the same Wi-Fi, or on this phone’s hotspot, scan this with their camera. No internet needed.':'Friends scan this with their camera, or open Card night and type the code.'}</p><div class="mp-g" id="mp-room"><section class="mp-c mp-inv" aria-label="Invite">${qrSVG(url)}<div class="lbl" style="margin:0">Code</div><div class="mp-code">${esc(link.code)}</div><p class="mp-url">${esc(url.replace(/^https?:\/\//,'').replace(/\/?#join-.*/,''))}</p><button class="sub" id="mp-copy" style="margin:0">Copy the link</button>${link.kind==='app'&&link.urls.length>1?`<details><summary>That address doesn’t open?</summary><ul>${link.urls.slice(1).map(u=>`<li>${esc(u.replace('http://',''))}</li>`).join('')}</ul></details>`:''}</section><div><section class="mp-c" style="margin-bottom:16px"><h3 id="mp-ph"></h3><div id="mp-pl"></div></section><form class="mp-c" id="mp-gf"><h3>Game</h3><div id="mp-gm"></div><div id="mp-op"></div><button class="cta" id="mp-go"></button></form></div></div><button class="mp-l mp-mid" id="mp-end" style="margin-top:14px">Close the table</button>`;
    $('#mp-copy').onclick=async e=>{const b=e.currentTarget;let ok=false;try{await navigator.clipboard.writeText(linkOf());ok=true}catch{const t=document.createElement('textarea');t.value=linkOf();t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove()}b.textContent=ok?'Copied':'Press and hold the address to copy it';if(ok)FX.burst(b,14);setTimeout(()=>b.textContent='Copy the link',2200)};
    $('#mp-end').onclick=askLeave;$('#mp-gf').onsubmit=e=>{e.preventDefault();begin()};
    $('#mp-gf').onchange=e=>{const t=e.target;if(t.name==='mpg'){me.game=t.value;FX.burst(t.parentNode,12,undefined,.5)}else{const G=pick();(me.opts[G]??={})[t.name.slice(4)]=t.value}keep();snd.chip();opt();people();tell()}}
  people();opt()}
function people(){if(!$('#mp-pl'))return;$('#mp-room').classList.toggle('met',MP.people.length>1);const n=MP.people.length,k=MP.people.map(p=>p.id).join();$('#mp-ph').textContent=n<2?'Waiting for friends':`${n} people here`;const old=$('#mp-pl').dataset.k;$('#mp-pl').innerHTML=list(MP.people,1);if(old!==undefined&&old!==k&&k.length>old.length)FX.pop($('#mp-pl li:last-child'));$('#mp-pl').dataset.k=k;
  $$('#mp-pl [data-kick]').forEach(b=>b.onclick=()=>{if(b.dataset.sure)return kick(b.dataset.kick);b.dataset.sure=1;b.textContent='Sure?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Remove'},3000)})}
function opt(){
  const g=pick(),p=plan(g),d=DEF[g],go=$('#mp-go');if(!go)return;const c=chosen(g),key=games().join()+g;
  if($('#mp-op').dataset.k!==key){$('#mp-op').dataset.k=key;const own=d?.options?.some(o=>o.key==='bots');
    $('#mp-gm').innerHTML=K.opts('mpg',games().map(x=>{const f=fixed(x),a=DEF[x];return[x,title(x),f?`${f} seats`:`${a.min||2} to ${a.max||5} players`]}),g)+'<div style="height:16px"></div>';
    $('#mp-op').innerHTML=d?(own?'':'<div class="mp-s"><span id="mp-bt"></span><div class="mp-st"><button type="button" id="mp-b0" aria-label="Fewer bots">−</button><b id="mp-bn" aria-live="polite"></b><button type="button" id="mp-b1" aria-label="More bots">+</button></div></div><div id="mp-fillers" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><button type="button" class="sub" style="flex:1;margin:0" id="mp-fill">Fill seats</button><button type="button" class="sub" style="flex:1;margin:0" id="mp-clear">Clear bots</button></div>')+optsOf(g).map(o=>o.list.length>6?`<details class="mp-more"><summary>${esc(o.label)}<b data-sum="${o.key}"></b></summary>${K.opts('mpo-'+o.key,o.list,c[o.key])}</details>`:`<fieldset><legend>${esc(o.label)}</legend>${K.opts('mpo-'+o.key,o.list,c[o.key])}</fieldset>`).join(''):'';
    if(!own&&d)for(const[i,s]of[['#mp-b0',-1],['#mp-b1',1],['#mp-fill',9],['#mp-clear',-9]])$(i).onclick=()=>{const G=pick(),q=plan(G);(me.opts[G]??={}).bots=Math.max(q.lo,Math.min(q.hi,q.bots+s));keep();snd.chip();opt();FX.pop($('#mp-bn'));tell()}}
  for(const e of $$('#mp-op [data-sum]'))e.textContent=$(`#mp-op [name="mpo-${e.dataset.sum}"]:checked`)?.parentNode.querySelector('b').textContent||'';
  if($('#mp-bn')){$('#mp-bn').textContent=p.bots;$('#mp-b0').disabled=p.bots<=p.lo;$('#mp-b1').disabled=p.bots>=p.hi;$('#mp-bt').innerHTML=`Bots · ${MP.people.length+p.bots} seated<small>${p.hi===0?'Every seat is taken':p.lo===p.hi?'They fill the empty seats':`Up to ${p.hi}`}</small>`}
  if($('#mp-fillers')){
    $('#mp-fillers').hidden=p.lo===p.hi
    $('#mp-fill').disabled=p.bots===p.hi
    $('#mp-clear').disabled=p.bots===p.lo
    for(const input of $$('#mp-op input[name="mpo-level"],#mp-op input[name="mpo-style"]'))input.closest('fieldset').hidden=!p.bots
  }
  go.disabled=!!p.bad;go.textContent=p.bad||'Start '+title(g)}
function guestRoom(){
  root.className='';const g=room?.pick,d=DEF[g],late=room?.playing&&!MP.game,o=room?.opts||{};
  const sum=d?[o.bots>0?`${o.bots} computer player${o.bots>1?'s':''}`:'',...optsOf(g).filter(x=>x.key!=='bots'&&(o.bots>0||!['level','style'].includes(x.key))).map(x=>{const h=x.list.find(l=>String(l[0])===String(o[x.key]));return h&&x.label+': '+h[1]}).filter(Boolean)].filter(Boolean):[];
  const said=status==='lost'?'Connection lost. Trying again':status==='gone'?'Couldn’t get back to the table':note===OLD?'A game is on, but this page can’t show it':late?'A game is on. You are in for the next one':`Waiting for ${hostName} to start`;
  root.innerHTML=`<h2>${esc(hostName)}’s table</h2><p class="lead" role="status">${esc(said)}</p>${noteHTML()}${status==='gone'?'<div class="mp-c"><button class="cta" id="mp-re">Try again</button></div>':note===OLD?'<div class="mp-c"><button class="cta" id="mp-fresh">Refresh and come back</button></div>':''}<div class="mp-c"><h3>${MP.people.length+MP.waiting.length} people here</h3>${list([...MP.people,...MP.waiting])}</div>${d?`<div class="mp-c"><h3>${esc(title(g))}</h3>${sum.map(t=>`<p style="margin:0;font-weight:600">${esc(t)}</p>`).join('')}</div>`:''}<button class="mp-l mp-mid" id="mp-end">Leave the table</button>`;
  $('#mp-end').onclick=askLeave;const r=$('#mp-re'),f=$('#mp-fresh');if(r)r.onclick=()=>link?.again();if(f)f.onclick=()=>{stash();location.reload()}}

/* bar over the table, pill everywhere else, small notices */
const mk=(t,id)=>{const e=document.createElement(t);e.id=id;e.hidden=true;return e};
const bar=mk('button','mp-bar'),pill=mk('button','mp-pill');$('header').after(bar);app.append(pill);
bar.onclick=()=>status==='gone'?link?.again():panel();pill.onclick=()=>{K.show(MP.game||'friends')};
function pip(t){if(K.view==='friends'&&MP.host&&screen==='room'&&innerWidth>=860)return;$('#mp-pip')?.remove();const d=mk('div','mp-pip');d.hidden=false;d.setAttribute('role','status');d.textContent=t;app.append(d);if(!K.still)d.animate([{translate:'0 -30px',opacity:0},{translate:'0 0',opacity:1}],{duration:320,easing:'cubic-bezier(.2,1.6,.4,1)'});setTimeout(()=>d.remove(),2600)}
function paint(){
  const at=MP.on&&MP.game&&K.view===MP.game;app.classList.toggle('mpb',!!at);bar.hidden=!at;const pl=!MP.on||at||K.view==='friends';if(pill.hidden&&!pl)FX.pop(pill);pill.hidden=pl;pill.textContent=MP.game?'Back to your table':'Back to your room';
  if(at){const l=MP.people.filter(p=>!p.gone),off=l.filter(p=>!p.here);const warn=status!=='ok'||off.length>0;bar.className=warn?'warn':'';
    const t=status==='lost'?`Connection lost. Trying again`:status==='gone'?'Couldn’t reconnect':off.length?off.length>1?`${off.length} people left, waiting`:`${off[0].name} left, waiting`:l.length===1?'Everyone else has left':`${l.length} people here${MP.waiting.length?`, ${MP.waiting.length} waiting`:''}`;
    bar.innerHTML=`<span class="fs">${l.map(p=>`<span class="${p.here&&status==='ok'?'':'off'}">${K.face(p.f)}</span>`).join('')}</span><span class="tx" role="status">${esc(t)}</span><span class="go">${status==='gone'?'Try again':'Table'}</span>`}
  if(K.view==='friends'&&MP.on&&screen==='room')MP.host?($('#mp-room')?(people(),opt()):draw()):draw();
  if($('#gd').open&&$('#mp-pnl'))$('#mp-pnl').innerHTML=list([...MP.people,...MP.waiting],MP.host),kicks()}
const kicks=()=>$$('#mp-pnl [data-kick]').forEach(b=>b.onclick=()=>{if(b.dataset.sure)return kick(b.dataset.kick);b.dataset.sure=1;b.textContent='Sure?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Remove'},3000)});
const act=(id,t,c='sub')=>`<button type="button" class="${c}" id="${id}" style="${c==='cta'?'position:static;margin-bottom:12px':''}">${t}</button>`;
function panel(over){
  if(!MP.on)return;const b=K.dlg(over?'Good game':'Your table',`<div id="mp-pnl" style="margin-bottom:16px"></div>${MP.host?act('mp-re2',over?'Play again':'Back to the game','cta')+(over?'':act('mp-new','Start this game again'))+act('mp-chg','Change the game')+act('mp-x','Close the table'):act('mp-re2','Back to the game','cta')+act('mp-x','Leave the table')}`);
  paint();b.querySelector('#mp-re2').onclick=()=>{$('#gd').close();if(over)begin(MP.game)};const f=(i,g)=>{const e=b.querySelector(i);if(e)e.onclick=g};
  f('#mp-new',()=>sure('Start again?','Everyone gets fresh chips and a new deal.','Start again',()=>begin(MP.game,true)));f('#mp-chg',()=>over?toRoom():sure('Change the game?','This game ends and everyone goes back to the room.','Change the game',toRoom));f('#mp-x',()=>askLeave(true))}
function sure(t,s,y,f){const b=K.dlg(t,`<p style="font-size:18px;margin-bottom:18px">${esc(s)}</p>${act('mp-y',y,'cta')}${act('mp-no','Stay')}`);b.querySelector('#mp-y').onclick=()=>{$('#gd').close();f()};b.querySelector('#mp-no').onclick=()=>$('#gd').close()}
function askLeave(all){const alone=MP.people.filter(p=>p.here).length<2;
  if(MP.host&&MP.game&&all!==true)return sure('Leave the game?','The game ends and everyone goes back to the room.','End the game',toRoom);
  if(MP.host)return alone&&!MP.game?quit():sure('Close the table?','Everyone will be disconnected.','Close the table',quit);
  sure('Leave the table?',MP.game?'Your seat stays empty for the rest of this game.':'You can come back with the code.','Leave',quit)}
const help=()=>K.dlg('Play with friends',`<h3>Host</h3><p>One person hosts and the others join with the code. Keep the game open on the host’s screen: if it closes, the table closes.</p><h3>No internet</h3><p>In the app, choose “Same Wi-Fi, no internet”. If there is no Wi-Fi, turn on the hotspot of the host’s phone and have everyone connect to it.</p><h3>If someone drops out</h3><p>Their seat is kept for three minutes. They come back by opening the same page again.</p><h3>Chips</h3><p>Everyone starts with the same stack. Your own chips and stats don’t change.</p>`);

/* fit into the shell */
K.games.friends={title:'Play with friends',show(){$('#m-stats').hidden=$('#m-lobby').hidden=true;draw(1)},rules:help,stats:help,setup:help};
const shown=K.show;K.show=n=>{shown(n);paint()};
$('header').addEventListener('click',e=>{if(!MP.on||!MP.game||K.view!==MP.game)return;if(e.target.closest('#m-home,#m-lobby')){e.stopImmediatePropagation();e.preventDefault();panel()}},true);
const art=`<svg viewBox="0 0 220 126" aria-hidden="true"><ellipse cx="110" cy="92" rx="92" ry="30" fill="#5b2413"/><ellipse cx="110" cy="86" rx="92" ry="30" fill="#ffb52e"/><ellipse cx="110" cy="85" rx="82" ry="25" fill="#0f8a77"/><g transform="translate(24 8) scale(.56)">${cut(K.face(LOOKS[5]))}</g><g transform="translate(140 8) scale(.56)">${cut(K.face(LOOKS[6]))}</g><g transform="translate(80 -2) scale(.6)">${cut(K.face(LOOKS[7]))}</g><g transform="translate(110 88)">${[-24,0,24].map((a,i)=>`<g transform="rotate(${a}) translate(-11 -18)"><rect width="22" height="31" rx="3.500" fill="#fff" stroke="#3b0a20" stroke-width="1.500"/><path d="M11 ${i===1?'9c-3 4-7 5-7 9 0 3 4 4 6 2l-1 4h4l-1-4c2 2 6 1 6-2 0-4-4-5-7-9':'24C4 19 4 15 4 13c0-4 5-5 7-1 2-4 7-3 7 1 0 2 0 6-7 11'}z" fill="${i===1?'#211519':'#c4122f'}"/></g>`).join('')}</g></svg>`;
function cut(s){return`<g clip-path="circle(50px at 50px 50px)">${s.replace('<svg ','<svg width="100" height="100" ')}</g><circle cx="50" cy="50" r="50" fill="none" stroke="#fff" stroke-width="6"/>`}
{const t=document.createElement('button');t.className='tile';t.dataset.g='friends';t.style.background='#c2185b';t.innerHTML=`<span class="art">${art}</span><b>Play with friends</b>same Wi-Fi or far away, each on your own phone`;t.onclick=()=>{snd.card();K.show('friends')};$('#sec0').nextElementSibling.prepend(t)}

/* keep the screen on while playing, notice waking up */
let lock=null;async function wake(){try{if(MP.on&&!document.hidden){if(!lock){lock=await navigator.wakeLock?.request('screen')||null;lock?.addEventListener('release',()=>lock=null)}}else{await lock?.release();lock=null}}catch{lock=null}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){link?.nudge?.();wake()}});addEventListener('online',()=>link?.nudge?.());addEventListener('pageshow',()=>link?.nudge?.());
addEventListener('pagehide',()=>{if(MP.host)put(null,{k:'end'});else if(MP.on)stash()});
addEventListener('beforeunload',e=>{if(MP.host&&MP.people.length>1){e.preventDefault();e.returnValue=''}});

/* links and reloads */
function fromHash(h){const m=/#join-([a-z0-9]{4,6})$/i.exec(h||'');if(!m)return false;form.code=m[1].toUpperCase();if(MP.on){pip('Leave this table first');return true}screen=hosted?'start':'join';note='';return true}
addEventListener('hashchange',e=>{if(fromHash(new URL(e.newURL).hash)){K.show('friends');draw(1)}});
let old=null;try{old=JSON.parse(sessionStorage.getItem(SS))}catch{}
const go=()=>{try{history.replaceState(null,'','#friends')}catch{location.hash='friends'}};
if(!blocked){const linked=fromHash(location.hash);if(old?.token&&Date.now()-old.at<CFG.hold&&(!linked||form.code===old.code)){go();addEventListener('DOMContentLoaded',()=>join(old.kind,old.code,old.addr,old.token))}else if(linked||hosted&&!location.hash)go()}
})();
