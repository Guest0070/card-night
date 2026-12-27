// Teen Patti rules, odds and computer players. No page code, so the tests can run it alone

/*ENGINE*/
const CAP=32,POTCAP=400,BLINDMAX=4;
const NAMES=['High card','Pair','Colour','Sequence','Pure sequence','Trail'];
const R=r=>({11:'J',12:'Q',13:'K',14:'A'}[r]||''+r);
const DECK=[];for(let s=0;s<4;s++)for(let r=2;r<15;r++)DECK.push({r,s});
const rnd=n=>{const c=globalThis.crypto;if(!c)return Math.floor(Math.random()*n);const a=new Uint32Array(1),m=Math.floor(2**32/n)*n;do c.getRandomValues(a);while(a[0]>=m);return a[0]%n};
const shuffle=()=>{const d=DECK.slice();for(let i=51;i>0;i--){const j=rnd(i+1);[d[i],d[j]]=[d[j],d[i]]}return d};
function base(c){
  const v=c.map(x=>x.r).sort((a,b)=>b-a),[a,b,d]=v,fl=c[0].s===c[1].s&&c[1].s===c[2].s;
  const pk=(k,x,y,z)=>k*4096+x*256+y*16+z;
  if(a===b&&b===d)return pk(5,a,0,0);
  let q=0;if(a===14&&b===3&&d===2)q=14;else if(a-b===1&&b-d===1)q=a===14?15:a;
  if(q)return pk(fl?4:3,q,0,0);
  if(fl)return pk(2,a,b,d);
  if(a===b)return pk(1,a,d,0);
  if(b===d)return pk(1,b,a,0);
  return pk(0,a,b,d);
}
const VAR={
 classic:['Classic','highest hand wins','The standard game.'],
 muflis:['Muflis','lowest hand wins','The ranking is turned upside down. The best you can hold is 2-3-5 in mixed suits.'],
 ak47:['AK47','A, K, 4, 7 are jokers','Every ace, king, 4 and 7 is a joker and becomes whatever helps you most.'],
 joker:['Table joker','one rank is wild','A card is turned up before the deal. Every card of that rank is a joker for this hand.'],
 lowjoker:['Lowest joker','your lowest card is wild','Your own lowest card is a joker. If you hold two of that rank, both are.'],
 highjoker:['Highest joker','your highest card is wild','Your own highest card is a joker. Aces count high.'],
 y1942:['1942','A, 9, 4, 2 are jokers','Named after the film. Every ace, 9, 4 and 2 is a joker.'],
 n999:['999','closest to 999 wins','Your cards make a three digit number, best order first. Ace is 1, tens and face cards are 0. Nearest to 999 wins.'],
 best4:['Best of four','four cards, best three','You get four cards and your best three count.'],
 best5:['Best of five','five cards, best three','You get five cards and your best three count.'],
 community:['Community','two cards plus one shared','You get two private cards. One card face up on the table belongs to everyone.'],
 fourx:['4x boot','four times the ante','Everyone puts in four times the boot, so pots start big. Bets begin at one boot.'],
 blind:['All blind','nobody may look','No one sees their cards until the show. After five bets each, everyone shows.'],
 c235:['2-3-5 special','2-3-5 beats everything','A 2-3-5 in mixed suits, normally the worst hand, beats even three aces.']};
const kind=v=>v.split(':')[0],HANDN={best4:4,best5:5,community:2};
const WR={ak47:[14,13,4,7],y1942:[14,9,4,2]};
function wilds(c,v){const[k,a]=v.split(':');if(WR[k])return x=>WR[k].includes(x.r);if(k==='joker')return x=>x.r===+a;
  if(k==='lowjoker'){const m=Math.min(...c.map(x=>x.r));return x=>x.r===m}if(k==='highjoker'){const m=Math.max(...c.map(x=>x.r));return x=>x.r===m}return null}
function raw(c,v){
  const[k,a]=v.split(':');
  if(k==='community'&&c.length===2){const[r,s]=a.split('-');c=[...c,{r:+r,s:+s}]}
  if(c.length>3){let m=0;for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++)for(let l=j+1;l<c.length;l++)m=Math.max(m,base([c[i],c[j],c[l]]));return m}
  if(k==='n999'){const d=c.map(x=>x.r===14?1:x.r>9?0:x.r).sort((x,y)=>y-x);return d[0]*100+d[1]*10+d[2]}
  if(k==='c235'&&[2,3,5].every(r=>c.some(x=>x.r===r))&&!(c[0].s===c[1].s&&c[1].s===c[2].s))return 6*4096;
  const w=wilds(c,v);if(!w)return base(c);
  const n=c.filter(x=>!w(x)),q=3-n.length;
  if(q===0)return base(c);
  if(q===3)return 5*4096+14*256;
  if(q===2)return 5*4096+n[0].r*256;
  if(n[0].r===n[1].r)return 5*4096+n[0].r*256;
  const[hi,lo]=n[0].r>n[1].r?n:[n[1],n[0]],d=hi.r-lo.r,s=hi.s,o=(hi.s===lo.s?hi.s:hi.s+1)%4,at=r=>base([hi,lo,{r,s:r===hi.r?(s+1+((s+1)%4===lo.s))%4:o}]); // one joker, two different ranks: only a few cards can be the best completion
  const run=d===1?[hi.r<14?hi.r+1:0,lo.r>2?lo.r-1:14]:d===2?[hi.r-1]:hi.r===14&&lo.r<4?[5-lo.r]:[];if(hi.r===3&&lo.r===2)run.push(14);if(hi.r===14&&lo.r===13)run[0]=12;
  if(run.some(Boolean))return Math.max(...run.filter(Boolean).map(at));
  if(hi.s===lo.s){let r=14;while(r===hi.r||r===lo.r)r--;return at(r)}
  return at(hi.r);
}
NAMES.push('2-3-5 special');
const score=(c,v)=>v==='muflis'?-raw(c,v):raw(c,v);
const handName=(c,v)=>v==='n999'?String(raw(c,v)).padStart(3,'0'):NAMES[raw(c,v)>>12];
const TAB={};
function table(v){
  if(!TAB[v]){const a=[],n=HANDN[kind(v)]||3;
    if(v==='lowjoker'||v==='highjoker'){
      // Equal ranks have 4 or 24 suit combinations. With three distinct ranks
      // only the two non-joker suits matter: 16 matching and 48 different.
      const add=(x,y,z,count)=>{
        const value=score([x,y,z],v)
        for(let t=0;t<count;t++)a.push(value)
      }
      for(let x=2;x<=14;x++)for(let y=x;y<=14;y++)for(let z=y;z<=14;z++){
        const l={r:x,s:0},m={r:y,s:1},h={r:z,s:2}
        if(x===y||y===z)add(l,m,h,x===z?4:24)
        else{
          add(l,m,h,48)
          add(l,{r:y,s:v==='lowjoker'?2:0},h,16)
        }
      }
    }
    else if(n===3)for(let i=0;i<52;i++)for(let j=i+1;j<52;j++)for(let k=j+1;k<52;k++)a.push(score([DECK[i],DECK[j],DECK[k]],v));
    else if(n===2){const[r,s]=v.split(':')[1].split('-').map(Number),d=DECK.filter(c=>c.r!==r||c.s!==s);for(let i=0;i<51;i++)for(let j=i+1;j<51;j++)a.push(score([d[i],d[j]],v))}
    else{const d=DECK.slice();for(let t=0;t<12000;t++){for(let i=0;i<n;i++){const j=i+Math.floor(Math.random()*(52-i));[d[i],d[j]]=[d[j],d[i]]}a.push(score(d.slice(0,n),v))}}
    TAB[v]=Float64Array.from(a).sort()}
  return TAB[v];
}
function pct(c,v){ // share of hands beaten, ties count half
  const t=table(v),s=score(c,v),lo=x=>{let a=0,b=t.length;while(a<b){const m=a+b>>1;t[m]<x?a=m+1:b=m}return a};
  return (lo(s)+lo(s+.5))/2/t.length;
}
function newHand(P,dealer,boot,v){
  const d=shuffle(),n=P.length;if(v==='mix'){const k=Object.keys(VAR).filter(k=>k!=='fourx'||P.every(p=>p.out||p.chips>=boot*4));v=k[rnd(k.length)]}
  const ante=boot*(v==='fourx'?4:1),hn=HANDN[v]||3;let open=null;
  if(v==='joker'||v==='community'){open=d.pop();v+=':'+open.r+(v==='community'?'-'+open.s:'')}
  for(const p of P){Object.assign(p,{cards:p.out?null:[],seen:false,packed:!!p.out,blinds:0,bets:0,rs:0,bluff:null,shown:false,put:p.out?0:ante});p.chips-=p.put}
  for(let round=0;round<hn;round++)for(let j=1;j<=n;j++){
    const p=P[(dealer+j)%n]
    if(!p.out)p.cards.push(d.pop())
  }
  for(const p of P)if(p.cards)p.cards.sort((a,b)=>b.r-a.r||a.s-b.s)
  let turn=dealer;do turn=(turn+1)%n;while(P[turn].out); // p.out: sits this hand out (shared tables only)
  return{P,dealer,boot,v,open,ante,S:boot,pot:P.reduce((a,p)=>a+p.put,0),turn,over:null,side:null};
}
const live=G=>G.P.map((p,i)=>i).filter(i=>!G.P[i].packed);
const step=(G,i,d)=>{const n=G.P.length;do i=(i+d+n)%n;while(G.P[i].packed);return i};
function legal(G,i){
  const p=G.P[i],n=live(G).length,min=G.S*(p.seen?2:1),prev=step(G,i,-1),q=G.P[prev],ok=p.chips>=min;
  return{min,ok,raise:G.S*2<=CAP*G.boot&&p.chips>=min*2?min*2:0,prev,
    show:ok&&n===2&&(!p.seen||q.seen),blocked:n===2&&p.seen&&!q.seen,side:ok&&n>2&&p.seen&&q.seen,n};
}
function pay(G,i,x){const p=G.P[i];p.chips-=x;p.put+=x;G.pot+=x;return x}
function settle(G,w,why,reveal){
  const s=Math.floor(G.pot/w.length);w.forEach((i,k)=>G.P[i].chips+=s+(k<G.pot-s*w.length?1:0));
  reveal.forEach(i=>G.P[i].shown=true);G.over={w,why,reveal,amt:s};
}
function showdown(G,why,asker){
  const L=live(G),sc=L.map(i=>score(G.P[i].cards,G.v)),m=Math.max(...sc);
  let w=L.filter((_,k)=>sc[k]===m);if(w.length>1&&asker!=null)w=w.filter(i=>i!==asker);
  settle(G,w,why,L);
}
function next(G,i){
  const L=live(G);
  if(L.length===1)return settle(G,L,'packed',[]);
  if(G.pot>=POTCAP*G.boot||G.v==='blind'&&L.every(k=>G.P[k].blinds>=5))return showdown(G,'limit');
  G.turn=step(G,i,1);
}
function act(G,i,m){
  const p=G.P[i],l=legal(G,i);
  if(m==='see'){if(G.v!=='blind')p.seen=true;return}
  if(G.over||G.side||G.turn!==i)throw Error('not your turn');
  if(m==='pack'){p.packed=true;next(G,i);return}
  if(m==='allin'){if(l.ok)throw Error('can cover');const x=pay(G,i,p.chips);showdown(G,'allin');return x}
  if(m==='side'){if(!l.side)throw Error('no side');p.bets++;const x=pay(G,i,l.min);G.side={from:i,to:l.prev};return x}
  if(m==='show'){if(!l.show)throw Error('no show');const x=pay(G,i,l.min);showdown(G,'show',i);return x}
  const x=m==='raise'?l.raise:l.min;if(!x||!l.ok)throw Error('bad bet');
  pay(G,i,x);G.S=p.seen?x/2:x;p.bets++;if(m==='raise')p.rs=(p.rs||0)+1;if(!p.seen)p.blinds++;next(G,i);return x;
}
function answer(G,yes){
  const{from,to}=G.side;G.side=null;let loser=null;
  if(yes){loser=score(G.P[from].cards,G.v)>score(G.P[to].cards,G.v)?to:from;G.P[loser].packed=true}
  next(G,from);return loser;
}
// How people at a home table really play: they stay blind for a round or two, hang on with an ace or king while it is cheap,
// almost never give up a pair early, get stubborn once they have paid, and back off when the stake climbs.
// Uses only the player's own cards and what everyone at the table can see.
const sig=x=>1/(1+Math.exp(-x));
function ai(G,i){
  const p=G.P[i],a=G.level==='easy'?{...p.ai,look:.03,stay:.06,agg:p.ai.agg*.55,bluff:.03}:
    G.level==='hard'?{...p.ai,look:.55,stay:.22,agg:Math.min(.9,p.ai.agg+.18),bluff:.13}:p.ai,l=legal(G,i),r=Math.random,heat=G.S/G.boot,h=Math.log2(heat),mood=p.mood||0;p.hard=r()*.35;
  if(G.v==='blind'){
    if(!l.ok)return'allin';if(l.show&&r()<.12+.1*p.blinds)return'show';
    if(l.n>2&&r()<.012*heat*a.tight)return'pack';return l.raise&&heat<8&&r()<a.agg*.45?'raise':'bet';
  }
  const opp=live(G).filter(k=>k!==i).map(k=>G.P[k]),seen=opp.filter(o=>o.seen),push=opp.reduce((n,o)=>n+(o.rs||0),0);
  if(!p.seen){
    if(!l.ok||r()<a.look+.11*p.blinds+.035*seen.length+(heat>=4?.14:0)+(heat>=8?.22:0)-mood*.05)return'see';
    if(l.show&&p.blinds>1&&r()<.16)return'show';
    return l.raise&&heat<8&&r()<a.agg*.32?'raise':'bet';
  }
  const s=pct(p.cards,G.v);if(p.bluff==null)p.bluff=r()<a.bluff*(1+mood*.5);
  const trust=1-.6*(G.read||0); // a table that caught you bluffing believes your raises less
  let T=a.stay+.07*h+.035*Math.min(3,push)*trust+.03*Math.max(0,p.bets-1)+.02*Math.max(0,seen.length-1)-.055*Math.min(2,p.put/(l.min*2))-.07*mood;
  if(l.n===2)T-=.05;T=Math.min(T,heat<8?.7:heat<16?.8:.88);if(p.bluff&&heat<=6)T*=.25;
  const cost=l.ok?l.min:p.chips,odds=cost/(G.pot+cost),gone=sig((T-s)/.04);p.hard=Math.min(1,4*gone*(1-gone)+r()*.3);
  if(!l.ok)return s>Math.max(.42,odds*1.3)?'allin':'pack';
  if(r()<gone){if(l.show&&odds<.22&&r()<.75)return'show';return'pack'}
  // From here on: a chance to win that also counts what the others have shown. Someone who looked and still pays, or raises, holds
  // something. It steers raises, shows and side shows, never a pack.
  const held=o=>o.seen?Math.min(.6,(.12+.03*Math.min(5,o.bets)+.1*Math.min(3,o.rs||0)*trust)*(G.level==='easy'?.3:1)):0,over=o=>Math.max(0,(s-held(o))/(1-held(o))),win=opp.reduce((w,o)=>w*over(o),1);
  if(l.show&&r()<(win<.5?.55:win<.7?.22+.08*p.bets:win<.88?.07*p.bets:.03*p.bets))return'show';
  if(l.side){const x=over(G.P[l.prev]);if(s>.3&&s<.95&&r()<(x>.75?.24:x>.45?.34:.2))return'side'}
  const edge=win*l.n,up=s>.93?(p.bets?.3+a.agg*.6:.15+a.agg*.3):edge>1.9||win>.8?.12+a.agg*.55:edge>1.35?a.agg*.3:p.bluff?(l.n<4?.16:.04)+a.agg*(l.n<4?.5:.3):a.agg*.03;
  return l.raise&&r()<up*(heat>=8?.6:1)?'raise':'bet';
}
const aiAccept=(G,i)=>{const s=pct(G.P[i].cards,G.v);return Math.random()<(s>.75?.85:s>.45?.65:.4)};
/*END*/
