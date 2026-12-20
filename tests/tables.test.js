const test=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const read=file=>fs.readFileSync(path.join(process.env.SITE||path.join(__dirname,'..'),file),'utf8')
function engine(file,names){
  return Function(read(file).split('/*ENGINE*/')[1].split('/*END*/')[0]+';return {'+names+'}')()
}
const deck=Array.from({length:52},(_,i)=>({r:i%13+2,s:i/13|0}))
const ais=[...read('index.html').matchAll(/name:'(\w+)',note:'[^']*',ai:(\{[^}]*\})/g)].map(m=>Function('return '+m[2])())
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
  const T=engine('index.html','newHand')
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
  const {table,score}=engine('index.html','table,score')
  for(const mode of ['lowjoker','highjoker']){
    const all=[]
    for(let i=0;i<52;i++)for(let j=i+1;j<52;j++)for(let k=j+1;k<52;k++)
      all.push(score([deck[i],deck[j],deck[k]],mode))
    assert.equal(all.length,22100)
    assert.deepEqual([...table(mode)],all.sort((a,b)=>a-b))
  }
})
