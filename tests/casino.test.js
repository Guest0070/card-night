const test=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const read=file=>fs.readFileSync(path.join(process.env.SITE||path.join(__dirname,'..'),file),'utf8')
const engine=(file,names)=>Function(read(file).split('/*ENGINE*/')[1].split('/*END*/')[0]+';return {'+names+'}')()
const deck=Array.from({length:52},(_,i)=>({r:i%13+2,s:i/13|0}))
const H=engine('house.js','shoe,baccarat,payBac,payDT,payRou,vp,ev3,pay3,hlx,odds,hlok,bt,bv,whole')
const B=engine('blackjack.js','sum,isBJ,newShoe,moves,book,pays,val')
const near=(got,want,by,what)=>assert.ok(Math.abs(got-want)<by,`${what}: ${got} should be near ${want}`)
let seed=7 // a fixed seed, so a run can be repeated
const rnd=n=>{seed=(seed+0x6D2B79F5)|0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)%n}
const c=(r,s=0)=>({r,s})

test('Baccarat: the banker draws by the casino table, checked against the printed chart',()=>{
  // for each player third card value, the banker totals that draw
  const chart={0:'0123',1:'0123',2:'01234',3:'01234',4:'012345',5:'012345',6:'0123456',7:'0123456',8:'012',9:'0123'}
  const card=v=>c(v===0?13:v===1?14:v)
  for(let third=0;third<10;third++)for(let bank=0;bank<8;bank++){
    // player 5 (draws), banker total `bank`, dealt from the end: p b p b, third card, spare
    const g=H.baccarat([card(9),card(third),card(bank),card(0),card(0),card(5)].map(x=>({...x})))
    assert.equal(g.p.length,3);assert.equal(g.b.length===3,chart[third].includes(bank),`banker ${bank}, player third ${third}`)
  }
  for(let bank=0;bank<8;bank++)for(const stand of[6,7]){
    const g=H.baccarat([card(2),card(9),card(bank),card(0),card(0),card(stand)]);assert.equal(g.p.length,2);assert.equal(g.b.length===3,bank<6,`player stands, banker ${bank}`)
  }
  for(const nat of[8,9]){const g=H.baccarat([card(2),card(9),card(0),card(0),card(0),card(nat)]);assert.equal(g.p.length+g.b.length,4)}
})
test('Baccarat: exact odds from eight decks match the rules page',()=>{
  const left=[0,1,2,3,4,5,6,7,8,9].map(v=>v?32:128),bets={player:1,banker:1,tie:1},ret={player:0,banker:0,tie:0};let n=416
  const face=v=>c(v===0?13:v===1?14:v),pick=[]
  // walk every pattern of card values, weighted by how many cards are left
  const walk=(k,w)=>{
    if(k===4){const p=(pick[0]+pick[2])%10,b=(pick[1]+pick[3])%10;if(p>7||b>7||(p>5&&b>5))return done(w)}
    if(k===5&&H.baccarat(stack()).p.length+H.baccarat(stack()).b.length===5)return done(w)
    if(k===6)return done(w)
    for(let v=0;v<10;v++)if(left[v]){const q=w*left[v]/n;left[v]--;n--;pick.push(v);walk(k+1,q);pick.pop();n++;left[v]++}
  }
  const stack=()=>{const d=pick.slice(4).reverse().map(face);while(d.length<2)d.unshift(face(0));return[...d,face(pick[3]),face(pick[2]),face(pick[1]),face(pick[0])]}
  const done=w=>{const r=H.payBac(bets,H.baccarat(stack()));for(const k in ret)ret[k]+=w*r[k]}
  walk(0,1)
  near(1-ret.player,.01235,.0001,'player');near(1-ret.banker,.0146,.0002,'banker, half pay on 6');near(1-ret.tie,.1436,.0002,'tie')
})
test('Dragon Tiger: exact odds from eight decks',()=>{
  const bets={dragon:100,tiger:100,tie:100,suited:100},got={dragon:0,tiger:0,tie:0,suited:0};let n=0
  for(const a of deck)for(const b of deck){const w=a===b?7:8,r=H.payDT(bets,a,b);n+=w;for(const k in got)got[k]+=w*r[k]}
  near(1-got.dragon/n/100,.0373,.0002,'dragon');assert.equal(got.dragon,got.tiger);near(1-got.tie/n/100,.1036,.0002,'tie');near(1-got.suited/n/100,.1398,.0002,'suited tie')
})
test('Roulette: every bet, rows included, returns 36 of 37',()=>{
  for(const k of['n0','n1','n36','red','black','even','odd','low','high','d1','d2','d3','c1','c2','c3']){let t=0;for(let n=0;n<37;n++)t+=H.payRou(k,n);assert.equal(t,36,k)}
})
test('Three card poker: hand counts, pay table, dealer without a queen, push and bonus',()=>{
  const T=[];for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)for(let d=b+1;d<52;d++)T.push([deck[a],deck[b],deck[d]])
  const n=[0,0,0,0,0,0];let pp=0;for(const t of T){n[H.ev3(t)>>12]++;pp+=H.pay3({ante:0,pair:1},t,T[0],true).pair}
  assert.deepEqual(n,[16440,3744,1096,720,52,48]);near(1-pp/T.length,.0232,.0002,'pair plus')
  const jack=[c(11,0),c(9,1),c(2,2)],queen=[c(12,0),c(9,1),c(2,2)],twin=[c(12,1),c(9,2),c(2,3)],king=[c(13,0),c(9,1),c(2,2)],run=[c(5,0),c(4,1),c(3,2)],trips=[c(9,0),c(9,1),c(9,2)],pay=(me,dl,play=true)=>H.pay3({ante:100},me,dl,play)
  assert.deepEqual(pay(queen,jack),{ante:200,play:100});assert.deepEqual(pay(king,queen),{ante:200,play:200});assert.deepEqual(pay(queen,twin),{ante:100,play:100});assert.deepEqual(pay(queen,king),{ante:0,play:0})
  assert.deepEqual(pay(run,trips),{ante:100,play:0},'the straight bonus is paid on a loss');assert.deepEqual(pay(king,queen,false),{ante:0})
  // exact, with the queen, six, four advice the page gives. Hands that differ only in suit names are counted once
  const kinds=new Map(),val=T.map(H.ev3),bits=T.map(t=>t.map(x=>(x.r-2)+13*x.s))
  T.forEach((t,i)=>{const seen=[],key=t.slice().sort((x,y)=>y.r-x.r||x.s-y.s).map(x=>{let k=seen.indexOf(x.s);if(k<0)k=seen.push(x.s)-1;return x.r+'.'+k}).join();const o=kinds.get(key);o?o.n++:kinds.set(key,{i,n:1})})
  let net=0;for(const{i,n:many}of kinds.values()){
    if(val[i]<12*256+6*16+4){net-=many;continue}
    const[a,b,d]=bits[i],out={};let deals=0,sum=0
    for(let j=0;j<T.length;j++){const q=bits[j];if(q.includes(a)||q.includes(b)||q.includes(d))continue;deals++;const k=val[j]<12*256?0:val[i]>val[j]?1:val[i]===val[j]?2:3;out[k]??=(r=>r.ante+r.play-2)(H.pay3({ante:1},T[i],T[j],true));sum+=out[k]}
    net+=many*sum/deals}
  near(-net/T.length,.0337,.0003,'ante')
})
test('Video poker: all 2,598,960 deals land on the right line',()=>{
  const {ev}=engine('poker.js','ev'),n={}
  for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)for(let d=b+1;d<52;d++)for(let e=d+1;e<52;e++)for(let f=e+1;f<52;f++){const k=H.vp([deck[a],deck[b],deck[d],deck[e],deck[f]],ev)[0];n[k]=(n[k]||0)+1}
  assert.deepEqual(n,{'Royal flush':4,'Straight flush':36,'Four of a kind':624,'Full house':3744,Flush:5108,Straight:10200,'Three of a kind':54912,'Two pair':123552,'Jacks or better':337920,Nothing:2062860})
})
test('Hi-lo: a win is never a chip short, and no guess favours the player',()=>{
  assert.equal(H.whole(100*1.15),115);assert.equal(H.whole(100*16.49),1649);assert.equal(H.whole(10*1.99),19)
  for(let b=10;b<=5000;b+=10)for(let k=1;k<52;k++){const x=H.hlx(k,51);assert.equal(H.whole(b*x),Math.floor(b*Math.round(x*100)/100+1e-9),`${b} x ${x}`);assert.ok(x*k/51<=1+1e-9)}
})
test('Andar Bahar: Andar wins 51.5% and both bets keep a small edge',()=>{
  // chance that the first match is card k, from 51 cards with 3 matches
  let miss=1,andar=0;for(let k=0;k<49;k++){const left=51-k,p=miss*3/left;if(k%2===0)andar+=p;miss*=1-3/left}
  near(andar,.515,.0005,'andar');near(1-andar*1.9,.0215,.0005,'andar edge');near(1-(1-andar)*2,.03,.0005,'bahar edge')
})
test('Blackjack: payouts, soft hands, splits and doubles',()=>{
  const A=c(14),K=c(13),h=(cs,bet=100)=>({c:cs,bet})
  assert.equal(B.pays(h([A,K]),[K,c(9)],1),250);assert.equal(B.pays(h([A,K]),[K,A],1),100);assert.equal(B.pays(h([A,K]),[K,c(9)],0),200,'21 after a split is not blackjack');assert.equal(B.pays(h([A,K]),[c(7),c(7),c(7)],0),100)
  assert.equal(B.pays(h([K,K,c(2)]),[K,K,c(2)],0),0,'the player goes bust first');assert.equal(B.pays(h([K,c(8)]),[K,c(8)],1),100)
  assert.deepEqual(B.sum([A,c(6)]),{t:17,soft:true});assert.deepEqual(B.sum([A,c(6),K]),{t:17,soft:false});assert.deepEqual(B.sum([A,A,A,c(8)]),{t:21,soft:true})
  const g={H:[h([c(8),c(8,1)])],i:0};assert.ok(B.moves(g,100).split);assert.ok(!B.moves(g,99).split&&!B.moves(g,99).dbl)
  assert.ok(B.moves({H:[h([K,c(10)])],i:0},100).split,'any two cards worth ten');assert.ok(!B.moves({H:[0,1,2,3].map(()=>h([c(8),c(8)])),i:0},100).split,'four hands at most');assert.ok(!B.moves({H:[{...h([A,A]),ace:true}],i:0},100).split)
})
test('Blackjack: the advice costs about half a percent, as the rules say',()=>{
  let shoe=[],net=0;const N=1200000
  for(let r=0;r<N;r++){
    if(shoe.length<80){shoe=[];for(let k=0;k<6;k++)shoe.push(...deck);for(let i=shoe.length-1;i>0;i--){const j=rnd(i+1);[shoe[i],shoe[j]]=[shoe[j],shoe[i]]}}
    const draw=()=>shoe.pop(),D=[],g={H:[{c:[draw()],bet:1,nat:1}],i:0};D.push(draw());g.H[0].c.push(draw());D.push(draw())
    if(!B.isBJ(D)&&!B.isBJ(g.H[0].c)){
      while(g.i<g.H.length){const h=g.H[g.i];if(h.done||B.sum(h.c).t>20){g.i++;continue}const m=B.moves(g,1e9),a=B.book(h,D[0],m);assert.ok(m[a],a)
        if(a==='hit')h.c.push(draw());else if(a==='stand')h.done=1;else if(a==='dbl'){h.bet*=2;h.c.push(draw());h.done=1}
        else{const ace=h.c[0].r===14,b={c:[h.c.pop()],bet:h.bet,ace};h.nat=0;h.ace=ace;g.H.splice(g.i+1,0,b);h.c.push(draw());b.c.push(draw());if(ace)h.done=b.done=1}}
      if(g.H.some(h=>B.sum(h.c).t<=21))while(B.sum(D).t<17)D.push(draw())
    }
    for(const h of g.H)net+=B.pays(h,D,h.nat)-h.bet
  }
  near(-net/N,.0045,.0045,'house edge')
})
