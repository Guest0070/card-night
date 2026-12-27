const test=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const read=file=>fs.readFileSync(path.join(process.env.SITE||path.join(__dirname,'..'),file),'utf8')
function engine(file,names){
  return Function(read(file).split('/*ENGINE*/')[1].split('/*END*/')[0]+';return {'+names+'}')()
}
const deck=Array.from({length:52},(_,i)=>({r:i%13+2,s:i/13|0}))
const ais=[...read('core.js').matchAll(/name:'(\w+)',note:'[^']*',ai:(\{[^}]*\})/g)].map(m=>Function('return '+m[2])())
const E=engine('poker.js','open,go,deal,bot,can')
test('Poker rotates the deal, skips out seats and burns before each street',()=>{
  const players=[{chips:1000},{chips:0,out:true},{chips:1000},{chips:1000}]
  const g=E.open(players,0,5,10,deck)
  assert.equal(players[1].cards,null)
  for(const [i,idx] of [[2,51],[3,50],[0,49]])assert.deepEqual(players[i].cards,[deck[idx],deck[idx-3]])
  for(let s=0;s<3;s++){
    while(g.turn>=0)E.go(g,g.turn,'call')
    E.deal(g)
  }
  assert.deepEqual(g.board,[44,43,42,40,38].map(i=>deck[i]))
})
test('Teen Patti deals distinct sorted cards, including shared and larger variations',()=>{
  const T=engine('tp-engine.js','newHand')
  for(const [variation,n] of [['classic',3],['community',2],['joker',3],['best4',4],['best5',5]]){
    const seats=Array.from({length:5},(_,i)=>({chips:20000,out:i===2}))
    for(let i=0;i<100;i++){
      const g=T.newHand(seats,0,10,variation)
      const active=seats.filter(p=>!p.out),all=active.flatMap(p=>p.cards)
      if(g.open)all.push(g.open)
      assert.equal(new Set(all.map(c=>c.r*4+c.s)).size,4*n+Number(!!g.open))
      for(const p of active)assert.ok(p.cards.every((c,i,a)=>!i||a[i-1].r>=c.r))
    }
  }
})
test('Shoe counts are exact for six and eight decks',()=>{
  const {newShoe}=engine('blackjack.js','newShoe'),{shoe}=engine('house.js','shoe')
  for(const [d,n] of [[newShoe(()=>deck.slice()),6],[shoe(8,()=>deck.slice()),8]]){
    assert.equal(d.length,n*52)
    for(const card of deck)assert.equal(d.filter(x=>x.s===card.s&&x.r===card.r).length,n)
  }
})
test('Hi-Lo counts every remaining card, removes impossible choices and prices ties',()=>{
  const {odds,hlx}=engine('house.js','odds,hlx')
  for(const c of deck){
    const rest=deck.filter(x=>x!==c)
    for(const [k,,count] of odds(c.r,rest)){
      const expected=k==='eq'?3:k==='hi'?(14-c.r)*4+(c.r===2?0:3):(c.r-2)*4+(c.r===14?0:3)
      assert.equal(count,expected)
    }
  }
  assert.deepEqual(odds(14,[{r:10}]),[['lo','Lower',1]])
  assert.equal(hlx(3,51),16.49)
  assert.equal(hlx(1,1),1)
})
test('Rummy keeps top discard and all 106 card identities through recycling',()=>{
  const R=engine('rummy.js','start,draw,mixCards')
  const g=R.start(4,()=>deck.slice())
  assert.equal(new Set([...g.P.flatMap(p=>p.h),...g.open,...g.d,g.jk].map(c=>c.id)).size,106)
  const top=g.open[0],stock=g.d.slice()
  g.open=[...stock,top];g.d=[]
  const cards=stock.map(()=>R.draw(g))
  assert.deepEqual(new Set(cards),new Set(stock));assert.deepEqual(g.open,[top])
  const outputs=new Set()
  for(let a=0;a<3;a++)for(let b=0;b<2;b++)outputs.add(R.mixCards([1,2,3],n=>n===3?a:b).join())
  assert.equal(outputs.size,6)
})
test('Rummy sorts low and high aces and fills gaps with jokers without changing the hand',()=>{
  const R=engine('rummy.js','sortedMeld')
  for(const [input,expected] of [[[3,14,2],[14,2,3]],[[14,12,13],[12,13,14]],[[6,0,4],[4,0,6]],[[14,0,3],[14,0,3]]]){
    const cards=input.map(r=>({r,j:r===0,s:1}))
    assert.deepEqual(R.sortedMeld(cards,input.includes(0)?'seq':'pure',9).map(c=>c.r),expected)
    assert.deepEqual(cards.map(c=>c.r),input)
  }
})
test('Call Break difficulty always follows the legal card set',()=>{
  const C=engine('callbreak.js','choose,legal')
  for(const level of ['easy','normal','hard'])for(let i=0;i<39;i++){
    const h=deck.slice(i,i+13),t=[{c:deck[(i+18)%52]}]
    assert.ok(C.legal(h,t).includes(C.choose(h,t,[],2,level)))
  }
})
test('Paired preflop decisions, same seats, cards and price across styles',()=>{
  const real=Math.random
  try{
    for(const amount of [30,1000]){
      const results=[]
      for(const style of ['classic','social','sticky']){
        let seed=931,n=0
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
        for(let z=0;z<10000;z++){
          const d=deck.slice()
          for(let i=51;i>0;i--){let j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
          const players=[{chips:1000},...ais.map(ai=>({ai,chips:1000}))]
          const g=E.open(players,2,5,10,d)
          E.go(g,0,'raise',amount);g.style=style
          const [m,x]=E.bot(g,1,deck)
          E.go(g,1,m,x)
          if(m==='fold')n++
        }
        results.push(n)
      }
      console.log('Raise to',amount,'folds per 10000 classic/social/persistent',results)
      if(amount===30)assert.ok(results[0]>results[1]&&results[1]>results[2])
      else{assert.ok(results[0]>=results[1]&&results[1]>=results[2]);assert.ok(results[2]>4500,'most still fold to an all-in')}
    }
  }finally{Math.random=real}
})

test('Low and high joker strength distributions equal full enumeration',()=>{
  const {table,score}=engine('tp-engine.js','table,score')
  for(const mode of ['lowjoker','highjoker']){
    const all=[]
    for(let i=0;i<52;i++)for(let j=i+1;j<52;j++)for(let k=j+1;k<52;k++)
      all.push(score([deck[i],deck[j],deck[k]],mode))
    assert.equal(all.length,22100)
    assert.deepEqual([...table(mode)],all.sort((a,b)=>a-b))
  }
})

const shuffled=d=>{d=d.slice();for(let i=d.length-1;i;i--){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}return d}
test('Poker: a big blind that is short leaves nothing to call, and side pots add up',()=>{
  const X=engine('poker.js','open,go,can,deal,bot,pots,potOf,ev')
  const g=X.open([{chips:1000},{chips:10}],0,25,50,deck)
  assert.equal(g.turn,-1,'the small blind already covers the 10 chips it can win')
  for(let z=0;z<300;z++){
    const P=Array.from({length:2+z%4},(_,i)=>({chips:60+Math.floor(Math.random()*900),ai:ais[i%4]})),all=P.reduce((a,p)=>a+p.chips,0),h=X.open(P,z%P.length,5,10,shuffled(deck))
    let n=0;while(!h.over){assert.ok(n++<300);const i=h.turn;if(i<0)X.deal(h);else X.go(h,i,...(Math.random()<.25&&X.can(h,i).raise?['raise',X.can(h,i).max]:X.bot(h,i,deck)))
      if(!h.over)assert.equal(X.pots(h).reduce((a,x)=>a+x[0],0),X.potOf(h))}
    assert.equal(P.reduce((a,p)=>a+p.chips,0),all)
    // the best hand that is in for everything must win the whole pot
    if(h.over.show){const L=P.filter(p=>!p.folded),v=p=>X.ev([...p.cards,...h.board]),m=Math.max(...L.map(v)),top=Math.max(...L.map(p=>p.put)),w=L.filter(p=>v(p)===m);if(w.length===1&&w[0].put===top)assert.equal(w[0].won,h.over.pot)}
  }
})
test('Rummy bots: no card is counted twice, spare jokers fit two sequences, hard beats easy',()=>{
  const X=engine('rummy.js','start,draw,solve,least,throwAway,botDraw,unseen'),c=(r,s)=>({r,s})
  assert.equal(X.unseen([c(5,1),c(5,1),c(9,0)],9,[c(5,2)]).reduce((a,[,n])=>a+n,0),102)
  assert.equal(X.solve([c(2,1),c(3,1),c(4,1),c(5,1),c(6,1),c(8,2),c(9,2),c(10,2),c(11,2),c(12,2),c(13,0),c(13,1),c(13,2)],13).valid,true)
  let net=0
  for(let g=0;g<160;g++){const G=X.start(2,()=>deck.slice()),me=g%2;G.turn=(g>>1)%2
    for(let n=0;n<300;n++){const i=G.turn,p=G.P[i],lv=i===me?'hard':'easy';p.h.push(X.botDraw(G,p,lv)?G.open.pop():X.draw(G));G.first=false
      const s=X.throwAway(p.h,G.w,lv,{gone:[...G.open,G.jk]});assert.ok(p.h.includes(s.out));p.h.splice(p.h.indexOf(s.out),1);G.open.push(s.out);if(s.valid)break;G.turn=1-i}
    const w=G.turn,x=Math.max(2,X.least(G.P[1-w].h,G.w).points);net+=w===me?x:-x}
  assert.ok(net>0,String(net))
})
test('Call break: hard reads the table without cheating and scores more than easy',()=>{
  const X=engine('callbreak.js','choose,legal,call,top,pts,shown,weigh')
  // seat 1 fails to follow hearts and throws a club under a trump of 9: no hearts, no spade above 9
  const cap=X.shown([[{p:3,c:{r:4,s:1}},{p:0,c:{r:9,s:0}},{p:1,c:{r:3,s:2}},{p:2,c:{r:2,s:1}}]])
  assert.deepEqual(cap[1],[8,0,14,14])
  assert.ok(X.weigh([14,13,12,11,10,9,8].map(r=>({r,s:0})).concat([14,13,12].map(r=>({r,s:1})),[14,13,12].map(r=>({r,s:2}))),60)>=8)
  const sum=[0,0]
  for(let g=0;g<120;g++){const d=shuffled(deck),h=[0,1,2,3].map(i=>d.slice(i*13,i*13+13)),lv=i=>(i+g)%2?'hard':'easy',bids=h.map((x,i)=>X.call(x,(4-i)%4,lv(i))),won=[0,0,0,0],log=[];let l=0
    for(let t=0;t<13;t++){const T=[];for(let k=0;k<4;k++){const i=(l+k)%4,x=X.choose(h[i],T,log.flat().map(x=>x.c),bids[i]-won[i],lv(i),{me:i,log,bids,won});assert.ok(X.legal(h[i],T).includes(x));h[i].splice(h[i].indexOf(x),1);T.push({p:i,c:x})}l=X.top(T).p;won[l]++;log.push(T)}
    bids.forEach((b,i)=>sum[(i+g)%2]+=X.pts(b,won[i]))}
  assert.ok(sum[1]>sum[0]+500,String(sum))
})
test('Teen Patti bots pack no more than before, for chaal and for raises',()=>{
  const X=engine('tp-engine.js','newHand,legal,act,answer,ai,aiAccept')
  for(const [raise,most] of [[0,.115],[1,.17]]){let packs=0,moves=0
    for(let g=0;g<2500;g++){const P=[{chips:20000},...ais.map(ai=>({ai,chips:20000}))],G=X.newHand(P,g%5,100,'classic');G.level='normal'
      for(let n=0;!G.over;n++){assert.ok(n<600);const i=G.turn,p=P[i];if(!p.seen&&p.blinds>=(i?4:2))X.act(G,i,'see');const l=X.legal(G,i)
        const m=i?X.ai(G,i):!l.ok?'allin':raise&&l.raise&&p.rs<3&&G.S<800?'raise':l.show&&p.bets>4?'show':'bet';if(i&&m!=='see'){moves++;packs+=m==='pack'}
        X.act(G,i,m);if(G.side)X.answer(G,X.aiAccept(G,G.side.to))}}
    assert.ok(packs/moves<most,`${(packs/moves*100).toFixed(1)}% packs, raise ${raise}`)}
})
