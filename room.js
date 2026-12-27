// A table shared by people on other devices. Used by Teen Patti, poker, rummy and call break
/* people on other devices at one table: what Teen Patti and poker share. Seat 0 is always the person holding this device.
   The host runs the game and sends everyone a view with the seats turned; a guest draws the view with the same code. */
const ROOM={turn:45e3,gone:25e3,next:6e3,away:20e3};
const faceOf=p=>p.bot?CAST[p.face%4].f:window.MP?.looks?.[p.face]||CAST[(p.face||0)%4].f;
function room(c,people,o){ // c: the game's side, {id,acts,next,P,seat,seats,stack,need,live,render,hand,idle,mine,tell,anim,card,view,load,ok,free}
  const me=Math.max(0,people.findIndex(p=>p.id===MP.me)),host=!o.guest,ring=[...people.slice(me),...people.slice(0,me)];let tm=0,last='',again=0,names='';
  const T={host,o,sp:SP[o.speed]||1,n:0,ev:[],q:0,ask:null,fin:null,nx:0,hold:false,
    gone:p=>!!p.id&&!!MP.people.find(q=>q.id===p.id)?.gone, // left for good, not just a lost connection
    seat(max){ // everyone starts equal, bots take empty chairs
      const P=ring.map((p,i)=>({id:p.id,nick:String(p.name).slice(0,18),name:i?String(p.name).slice(0,18):'You',face:+p.face||0,f:faceOf(p),chips:c.stack,buys:0,away:p.here===false&&i?Date.now():0}));
      if(host){const f=[0,1,2,3],mine=people.map(p=>p.face);f.sort((a,b)=>mine.includes(a)-mine.includes(b));let g=f.filter(x=>!mine.includes(x)).length;for(let k=o.bots===true||o.bots==='fill'?max:+o.bots||0;k>0&&P.length<max&&f.length;k--){const q=f.splice(g>0?rnd(g--):0,1)[0];P.push({...CAST[q],nick:CAST[q].name,face:q,bot:1,chips:c.stack,buys:0,away:0})}}
      names='';return P},
    emit(o){if(host)T.ev=[...T.ev,[++T.n,o]].slice(-8)},
    view(s,abs){const P=c.P,n=P.length,t=j=>j==null||j<0?j:(j-s+n)%n,now=abs?0:Date.now(),a=T.ask;
      return{g:c.id,n:T.n,ev:T.ev.map(([k,o])=>{const e={...o};if(o.i!=null)e.i=t(o.i);if(o.to!=null)e.to=t(o.to);if(o.who)e.who=o.who.map(t);return[k,e]}),
        ask:a&&{i:t(a.i),kind:a.kind,q:a.q,left:a.end-now,len:a.len},nx:T.nx&&T.nx-now,hold:T.hold,fin:T.fin&&T.fin.map(([a,b,d,i])=>[a,b,d,i===s?1:0]),
        P:P.map((_,j)=>{const k=(j+s)%n,p=P[k];return{name:p.nick,face:p.face,bot:p.bot?1:0,gone:T.gone(p),chips:p.chips-(p.due||0),buys:p.buys,out:!!p.out,away:!!p.away,...c.card(p,k,s)}}),G:c.view(t,s)}},
    push(force){if(!host||!c.P.length)return;const id=c.P.map((p,i)=>p.id&&i?i:0).filter(Boolean),k=JSON.stringify(id.map(i=>T.view(i,1)));if(k===last&&!force)return;last=k;
      MP.state(id=>{const i=c.P.findIndex(p=>p.id===id);return i>0?T.view(i):undefined})},
    take(d){if(host||!d||d.g!==c.id)return;const now=Date.now(),all=d.n<T.n||d.n-T.n>d.ev.length?[]:d.ev.filter(e=>e[0]>T.n).map(e=>e[1]),
        ev=d.G.turn==null?[]:all.slice(Math.max(0,all.findLastIndex(e=>e.k==='open'))).filter(e=>d.G.over||e.k!=='end'&&e.k!=='win'),old=T.ask,a=d.ask;T.n=d.n;
      const P=d.P.map((p,i)=>({...p,name:i?String(p.name).slice(0,18):'You',f:faceOf(p),cards:Array.isArray(p.cards)?p.cards.map(x=>({r:+x.r,s:+x.s})):p.cards?Array(+p.cards).fill(0):null}));
      c.load(d.G,P);const k=JSON.stringify(P.map(p=>[p.name,p.face]));if(k!==names){names=k;c.seats()}
      T.ask=a&&{...a,end:now+a.left};T.nx=d.nx?now+d.nx:0;T.hold=d.hold;T.fin=d.fin;
      c.mine(a&&a.i===0?{kind:a.kind,fresh:a.q!==old?.q,done(v){MP.send(null,{a:a.kind,q:a.q,v});c.render()}}:null);
      ev.forEach(c.tell);c.render();ev.forEach(c.anim);T.show()},
    wait(i,kind,safe){return new Promise(r=>{const a=T.ask={i,kind,q:++T.q,at:Date.now(),late:0,len:ROOM.turn,done(v){if(T.ask!==a)return;clearTimeout(a.t);T.ask=null;if(!i)c.mine(null);r(v)},safe};T.arm();if(!i)c.mine({kind,fresh:true,done:a.done});c.render()})},
    arm(){const a=T.ask,p=a&&c.P[a.i];if(!p)return;a.end=Math.max(a.at+ROOM.turn,a.late);if(p.away)a.end=T.gone(p)?Date.now()+1200:Math.min(a.end,Math.max(a.at,p.away)+ROOM.gone);clearTimeout(a.t);a.t=setTimeout(()=>a.done(a.safe),a.end-Date.now())},
    reply(id,d){const i=c.P.findIndex(p=>p.id===id),a=T.ask;if(i<1||!d||typeof d!=='object'||c.free?.(i,d))return;
      if(a&&a.i===i&&d.a===a.kind&&d.q===a.q){const v=c.ok(i,a.kind,d.v);if(v!==undefined)return a.done(v)}
      if(Date.now()-again>400){again=Date.now();T.push(1)}},
    left(id){const p=c.P.find(p=>p.id===id);if(!p||p.away)return;p.away=Date.now();T.arm();c.render()},
    back(id){const p=c.P.find(p=>p.id===id);if(!p)return;p.away=0;if(T.ask&&c.P[T.ask.i]===p)T.ask.late=Date.now()+15e3;T.arm();T.hold?c.hand():c.render()},
    ready(){clearTimeout(tm);T.nx=0;T.hold=false;const P=c.P,need=c.need,rich=P.filter(p=>p.chips>=need&&!T.gone(p));P.forEach(p=>p.out=p.chips<need||T.gone(p)||!!p.away&&Date.now()-p.away>ROOM.away);
      if(rich.length<2||!rich.some(p=>!p.bot)){T.end();return false}
      if(P.filter(p=>!p.out).length<2){T.hold=true;c.idle();return false}
      return true},
    broke:()=>c.P.filter(p=>p.chips<c.need&&!T.gone(p)),
    over(){if(!host)return;const ms=ROOM.next*(T.broke().length?2:1);T.nx=Date.now()+ms;clearTimeout(tm);tm=setTimeout(c.hand,ms)},
    restack(){T.broke().forEach(p=>{p.chips+=c.stack;p.buys++});if(T.fin){T.fin=null;T.shut();c.hand()}else c.render()},
    rematch(){if(MP.waiting?.length||c.P.some(T.gone))return MP.over();c.P.forEach(p=>{p.chips=c.stack;p.buys=0});T.fin=null;T.shut();c.hand()},
    end(){clearTimeout(tm);T.nx=0;T.hold=false;if(T.ask){clearTimeout(T.ask.t);T.ask=null;c.mine(null)}if(c.live)c.P.forEach(p=>{p.chips+=p.put||0;p.put=0}); // a hand cut short is void
      T.fin=T.rows();c.idle();T.show()},
    rows:()=>c.P.map((p,i)=>[p.nick||p.name,p.chips,p.chips-c.stack*(1+(p.buys||0)),i]).sort((a,b)=>b[2]-a[2]),
    list:f=>`<ol class="mpr">${f.map(([n,x,d,me])=>`<li${me?' class="y"':''}><b>${esc(n)}</b><span>${fmt(x)}</span><i>${d>0?'+':d<0?'-':''}${fmt(Math.abs(d))}</i></li>`).join('')}</ol>`,
    status(t,my){const p=c.P[0];if(T.fin)return'The game is over.';if(!c.P.length||!T.n&&!host)return'Waiting for the host to deal.';
      if(T.hold)return`Waiting for ${c.P.filter(p=>p.away&&!p.gone).map(p=>p.name).join(' and ')} to come back.`;const nx=T.nx?' Next hand in a moment.':'';
      if(p.out)return p.chips<c.need?`You are out of chips. ${host?'You can hand out a new stack':'The host can give you a new stack'} between hands.`:'You sit this hand out.';
      return T.ask?.i===0&&!my?'One moment.':t+nx},
    after(){c.P.forEach((p,i)=>{const e=c.seat(i),t=e.querySelector('.tag'),w=p.out||p.away&&i;e.classList.toggle('out',!!w);if(w&&T.n){t.hidden=false;t.className='tag out';t.textContent=p.away?'Away':p.chips<c.need?'No chips':'Out'}
        K.clock(e,T.ask?.i===i?T.ask:null)});
      if(host){const f=c.acts,n=T.broke(),x=T.nx&&!T.fin&&n.length;let b=f.querySelector('.stk');if(!b){b=document.createElement('button');b.className='stk white';b.onclick=T.restack;f.append(b)}b.hidden=!x;if(x)b.textContent='New stack for '+(n.length>1?n.length+' players':n[0].name==='You'?'you':n[0].nick);c.next.textContent='Deal now'}
      T.push()},
    show(){const f=T.fin,k=f&&JSON.stringify(f);if(!f)return T.dl&&T.shut();if(T.dl===k)return;T.dl=k;
      const b=K.dlg('Final standings',`${T.list(host?f.map(([n,x,d,i])=>[n,x,d,!i]):f)}${host?`<button class="cta" data-r="rematch">Play again, new stacks for all</button>${T.broke().length&&c.P.some(p=>p.chips>=c.need)?'<button class="sub" data-r="restack" style="margin-top:14px">Carry on, new stack for whoever is out</button>':''}<button class="sub" data-r="room" style="margin-top:14px">Back to the room</button>`:'<p>The host can start another game.</p><button class="sub" data-r="bye">Leave the table</button>'}`);
      T.wire(b)},
    wire(b){b.querySelectorAll('[data-r]').forEach(e=>e.onclick=()=>({rematch:T.rematch,restack:T.restack,room(){T.shut();MP.leave(true)},bye(){T.shut();MP.leave()}})[e.dataset.r]())},
    shut(){T.dl=null;if($('#gd').open)$('#gd').close()},
    log(l){K.dlg('This hand',`<ul id="log">${l.map(t=>`<li>${esc(t)}</li>`).join('')||'<li>No hand dealt yet.</li>'}</ul>`)},
    close(){const f=T.n>3&&!T.fin&&(c.live&&c.P.forEach(p=>{p.chips+=p.put||0;p.put=0}),T.rows());clearTimeout(tm);if(T.ask)clearTimeout(T.ask.t);T.ask=null;T.shut();c.P.forEach((p,i)=>{const e=c.seat(i);e?.classList.remove('out');if(e)K.clock(e,null)});c.acts.querySelector('.stk')?.remove();if(host)c.next.textContent='Deal next hand';if(K.tbl===T)K.tbl=null;
      if(f)setTimeout(()=>{if(!K.tbl&&!document.querySelector('dialog[open]'))K.dlg('Final standings',T.list(f.map(([n,x,d,i])=>[n,x,d,!i])))},500)}};
  return K.tbl=T;
}
