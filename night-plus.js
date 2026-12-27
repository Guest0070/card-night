// Card night • Night Plus. Run with Node once, then serve the project as usual.
;(function(){
'use strict'
function createRound(mode, seed) {
  const size = {quick:6, classic:8, daily:8, expert:12, duel:8}[mode]
  if (!size) throw Error('Unknown mode')
  const cards = Array.from({length:size*2}, (_,i)=>i%size)
  let state = seed >>> 0
  for (let i=cards.length-1;i>0;i--) {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    const j = Math.floor(state / 4294967296 * (i+1))
    ;[cards[i],cards[j]] = [cards[j],cards[i]]
  }
  return {mode,seed,cards,found:[],open:[],turn:0,score:[0,0],moves:0}
}
function flip(r,i) {
  if (!Number.isInteger(i) || i<0 || i>=r.cards.length ||
      r.open.length===2 || r.open.includes(i) || r.found.includes(i)) return
  r.open.push(i)
  if (r.open.length===1) return 'first'
  r.moves++
  if (r.cards[r.open[0]]!==r.cards[i]) return 'miss'
  r.found.push(...r.open)
  r.open=[]
  r.score[r.turn]++
  return r.found.length===r.cards.length ? 'win' : 'pair'
}
function hideMiss(r) {
  if (r.open.length!==2) return
  r.open=[]
  if (r.mode==='duel') r.turn=1-r.turn
}
function searchKey(s) {
  return s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'')
}
function recent(list,id) {
  return [id,...list.filter(x=>x!==id)].slice(0,5)
}
function install(html) {
  const anchor = '<script>window.MP?.register'
  if (html.includes('src="night-plus.js"')) return html
  if (!html.includes(anchor)) throw Error('Unexpected index.html. No changes made.')
  return html.replace(anchor,'<script src="night-plus.js"></script>\n'+anchor)
}

const utcDay=()=>Number(new Date().toISOString().slice(0,10).replaceAll('-',''))
function validRound(r,labels){
  if(!r || typeof r.mode!=='string'|| !Object.prototype.hasOwnProperty.call(labels,r.mode) ||
     !Number.isInteger(r.seed)||r.seed<0||r.seed>4294967295)return false
  const {cards,found,open,score,moves,turn,mode}=r
  const deck=createRound(mode,r.seed).cards, n=deck.length
  if(!Array.isArray(cards)||cards.length!==n||!Array.isArray(found)||found.length>n||found.length%2||
     !Array.isArray(open)||open.length>2||!Array.isArray(score)||score.length!==2)return false
  if(mode==='daily'){
    const day=String(r.seed),date=new Date(day.slice(0,4)+'-'+day.slice(4,6)+'-'+day.slice(6)+'T00:00:00Z')
    if(day.length!==8||!Number.isFinite(+date)||date.toISOString().slice(0,10).replaceAll('-','')!==day||
       cards.some((v,i)=>v!==deck[i]))return false
  }
  const counts=Array(n/2).fill(0)
  for(const v of cards)if(!Number.isInteger(v)||v<0||v>=n/2||++counts[v]>2)return false
  const used=found.concat(open)
  if(new Set(used).size!==used.length||used.some(i=>!Number.isInteger(i)||i<0||i>=n))return false
  for(let i=0;i<found.length;i+=2)if(cards[found[i]]!==cards[found[i+1]])return false
  const pending=Number(open.length===2)
  if(pending&&cards[open[0]]===cards[open[1]])return false
  if(!Number.isSafeInteger(moves))return false
  const misses=moves-found.length/2-pending
  return moves<Number.MAX_SAFE_INTEGER&&misses>=0&&
    score.every(x=>Number.isSafeInteger(x)&&x>=0)&&score[0]+score[1]===found.length/2&&
    (mode==='duel'?turn===misses%2:turn===0&&score[1]===0)
}
function mount(K) {
  const $ = s=>document.querySelector(s)
  const read = key=>{
    try { return JSON.parse(localStorage.getItem('night.plus.'+key)) } catch { return null }
  }
  const write = (key,value)=>{
    if(K.displaced)return
    try { localStorage.setItem('night.plus.'+key,JSON.stringify(value)) } catch {}
  }
  const style = document.createElement('style')
  style.textContent = `
  #np-bar,.np-row,#np-links{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;margin-block:10px}
  #np-bar input,#np-bar button,#np-links button{
    border-radius:14px;background:#103746;color:#fff;padding:8px 14px;border:1px solid #ffffff38}
  #np-bar input{font:inherit;min-height:44px;min-width:0;width:min(280px,100%);background:#fff;color:#122632}
  #np-bar button[aria-pressed=true],#np-links .np-star{
    background:#ffd987;color:#25213c}
  #np-links:empty{display:none}
  #app #v-pairs{padding:0;background:linear-gradient(#0a6f5fb0,#05332ff0)!important}
  #v-pairs .pm{position:relative;container-type:size;display:grid;place-items:center;padding:12px;min-height:0}
  #app #v-pairs #np-grid{--c:4;--r:4;--g:clamp(6px,1.8cqmin,14px);--s:min(calc((100cqw - var(--g)*(var(--c) - 1))/var(--c)),calc((100cqh - 4px - var(--g)*(var(--r) - 1))/var(--r)/1.12),168px);display:grid;grid-template-columns:repeat(var(--c),var(--s));gap:var(--g);width:auto;margin:0}
  #app #v-pairs #np-grid.n12{--c:3;--r:4}#app #v-pairs #np-grid.n24{--c:4;--r:6}
  @container (min-aspect-ratio:1/1){#app #v-pairs #np-grid.n12{--c:4;--r:3}#app #v-pairs #np-grid.n24{--c:6;--r:4}}
  #v-pairs #np-grid button{padding:0;width:var(--s);height:calc(var(--s)*1.12);min-width:0;min-height:0;background:none;border:0;border-radius:14px;perspective:600px}
  #app #v-pairs .hud{width:100%;max-width:560px;justify-content:space-around;margin-inline:auto;padding:0;background:none}
  #v-pairs .hud{font-size:13px;color:#c5dde0;margin-bottom:8px}#v-pairs .hud b{font:800 22px/1.05 Mukta,sans-serif;font-variant-numeric:tabular-nums}#v-pairs .hud .on b{color:var(--gold)}#v-pairs .hud .on{box-shadow:0 3px 0 var(--gold)}#v-pairs .acts{margin-block:0}
  @media(min-width:1000px) and (min-height:541px){#v-pairs .hud{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 10px;font-size:15px}#v-pairs .hud b{font-size:27px;white-space:nowrap}}
  @media(max-width:560px){#v-pairs .acts{min-height:0;flex-wrap:nowrap}#v-pairs .acts button{flex-basis:0;padding:4px 2px;font-size:15px}}
  #np-grid .fl{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .38s cubic-bezier(.3,1.35,.5,1)}
  #np-grid .np-up .fl{transform:rotateY(180deg)}
  #np-grid .fl>i{position:absolute;inset:0;border-radius:14px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;overflow:hidden;box-shadow:0 4px 0 #0005}
  #np-grid .bk{background:#b8155a;border:3px solid var(--gold)}#np-grid .bk svg{width:100%;height:100%}
  #np-grid .fc{transform:rotateY(180deg);background:#fff8e6;border:3px solid #fff}#np-grid .fc svg{width:80%;height:80%}
  #np-grid button:not(.np-up):hover .fl{transform:rotateY(14deg) translateY(-3px)}
  #np-grid .np-found .fc{border-color:var(--gold);background:#fff0b8}#np-grid .np-found{animation:npj .5s}@keyframes npj{40%{transform:scale(1.12) rotate(3deg)}}
  #np-grid button:disabled{opacity:1}
  #np-grid button:focus-visible{outline:3px solid white;outline-offset:2px}
  `
  document.head.append(style)
  const pv=K.mount('pairs',`<main class="pm"><div id="np-grid"></div><div class="aover" hidden></div></main>
    <footer><div class="hud" id="np-status" role="status"></div><p class="status" id="np-result" role="status"></p>
    <div class="acts"><button id="np-replay">Replay deal</button><button id="np-share" hidden>Copy result</button><button id="np-new" class="gold">Change mode</button></div></footer>`)
  pv.classList.add('rail','mgv')
  const popup=K.dlg,over=pv.querySelector('.aover')
  const labels={quick:'Easy · Quick',classic:'Normal · Classic',expert:'Hard · Expert',daily:'Daily deal',duel:'Two players'}
  const faces=['peacock','elephant','goat','auto','kite','chai','laddoo','diya','rocket','rose','cow','violin'],names=['peacock','elephant','goat','auto','kite','chai','laddoo','diya','rocket','rose','cow','violin']
  const back='<svg viewBox="0 0 100 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#ff8fb6" stroke-width="2.500">'+[0,30,60,90,120,150].map(a=>`<ellipse cx="50" cy="56" rx="34" ry="11" transform="rotate(${a} 50 56)"/>`).join('')+'</g><circle cx="50" cy="56" r="9" fill="#ffb52e"/><circle cx="50" cy="56" r="4" fill="#b8155a"/>'+[[10,11],[90,11],[10,101],[90,101]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#ffb52e"/>`).join('')+'</svg>'
  const grid=$('#np-grid')
  const records=read('records')
  const best={}
  for(const mode of ['classic','quick','daily','expert']){
    const n=records?.[mode]
    if(Number.isSafeInteger(n)&&n>=createRound(mode,0).cards.length/2)best[mode]=n
  }
  let round,timer,chain=0
  function draw(save=true) {
    const r=round, duel=r.mode==='duel', done=r.found.length===r.cards.length
    if(K.view==='pairs')K.info(labels[r.mode]+(r.mode==='daily'?' '+r.seed:''))
    const n=r.cards.length/2,hud=duel?[['Player 1',r.score[0],r.turn===0],['Player 2',r.score[1],r.turn===1],['Pairs left',n-r.score[0]-r.score[1]]]:[['Pairs',r.score[0]+' of '+n],['Moves',r.moves],['Best',best[r.mode]||'None']]
    $('#np-status').innerHTML=hud.map(([k,v,on])=>`<span class="${on&&!done?'on':''}"><b>${v}</b>${k}</span>`).join('')
    grid.className='n'+r.cards.length
    if(!done)over.hidden=true
    if(grid.children.length!==r.cards.length)
      grid.innerHTML=`<button><span class="fl"><i class="bk">${back}</i><i class="fc"></i></span></button>`.repeat(r.cards.length)
    Array.from(grid.children).forEach((b,i)=>{
      const found=r.found.includes(i), up=found||r.open.includes(i)
      const face=b.querySelector('.fc')
      b.className=up?'np-up'+(found?' np-found':''):''
      if(up){clearTimeout(face.t);face.t=0;if(face.dataset.f!=r.cards[i]){face.dataset.f=r.cards[i];face.innerHTML=ART[faces[r.cards[i]]]}}
      else if(face.dataset.f!=null&&!face.t)face.t=setTimeout(()=>{delete face.dataset.f;face.innerHTML='';face.t=0},K.still?0:400)
      b.setAttribute('aria-label','Card '+(i+1)+', '+(up?names[r.cards[i]]:'face down')+(found?', matched':''))
      b.disabled=found
      b.onclick=()=>pick(i)
    })
    $('#np-result').textContent=done ? duel ?
      (r.score[0]===r.score[1]?'Draw!':'Player '+(r.score[0]>r.score[1]?1:2)+' wins!') :
      (r.moves===r.score[0]?'Perfect memory!':'All pairs found!')+(r.paid?' '+K.fmt(r.paid)+' chips.':'') :
      r.open.length===2?'No match.':duel?'Player '+(r.turn+1)+' to pick. A match keeps the turn.':'Find two pictures that match.'
    $('#np-share').hidden=!done
    $('#np-share').textContent='Copy result'
    if(save)write('round',r)
  }
  function settle() {
    clearTimeout(timer)
    if(round.open.length===2) timer=setTimeout(()=>{
      if(!round||K.displaced)return
      hideMiss(round);draw()
    },850)
  }
  function pick(i) {
    if(K.displaced||rollover())return
    const event=flip(round,i)
    if(!event)return
    K.snd.card()
    const el=grid.children[i],two=round.found.slice(-2).map(k=>grid.children[k])
    if(event==='pair'||event==='win'){chain++;const n=chain;setTimeout(()=>{if(K.view!=='pairs')return;two.forEach(e=>{FX.burst(e,14);FX.ring(e,90)});K.tone(440*2**(Math.min(n*2,14)/12),.16);K.tone(660*2**(Math.min(n*2,14)/12),.2,.08);if(n>1&&event==='pair')FX.banner(n+' in a row!')},K.still?0:260)}
    else if(event==='miss'){chain=0;setTimeout(()=>{if(K.view==='pairs'){K.tone(196,.14,0,'sine',.08);FX.shake(el,4)}},K.still?0:420)}
    if(event==='win'){
      const pay=round.mode==='duel'||round.again?0:Math.round({quick:100,classic:250,daily:500,expert:800}[round.mode]*Math.max(.3,Math.min(1,round.cards.length/2*1.6/round.moves)))
      round.paid=pay;if(round.mode==='daily'&&!round.again)write('paid',round.seed);if(pay){K.daily?.beforeScore();K.S.chips+=pay;K.save()}
      setTimeout(()=>{if(K.view==='pairs'){if(pay)FX.win(pay,pay/8,grid);else FX.fireworks(5)}},K.still?0:700)
      const nb=round.mode!=='duel'&&!(best[round.mode]<=round.moves)
      if(round.mode!=='duel'){
        best[round.mode]=Math.min(best[round.mode]||Infinity,round.moves)
        write('records',best)
      }
      K.snd.win()
      K.over('pairs',round.mode==='duel'?null:true)
      const r=round,duel=r.mode==='duel',[x,y]=r.score
      setTimeout(()=>{if(round!==r||K.view!=='pairs'||document.querySelector('dialog[open]'))return
        over.innerHTML=`<div role="dialog" aria-label="Result"><b>${duel?x===y?'A draw':`Player ${x>y?1:2} wins!`:r.moves===x?'Perfect memory!':'All pairs found!'}</b><big>${duel?x+' : '+y:r.moves}</big>${duel?'':`<p class="${nb?'nb':''}">${nb?'Fewest moves yet!':`moves, best ${best[r.mode]}`}</p>`}<p>${r.paid?K.fmt(r.paid)+' play chips':r.again?'A replayed board pays nothing':''}</p><button>${r.mode==='daily'?'Play a new board':'Play again'}</button></div>`
        over.hidden=false;const b=over.querySelector('button');b.onclick=()=>start(r.mode==='daily'?'classic':r.mode);b.focus({preventScroll:true})},K.still?350:2300)
    }
    draw()
    settle()
  }
  function start(mode,seed,again) {
    clearTimeout(timer)
    chain=0
    round=createRound(mode,seed??(mode==='daily'?utcDay():Math.floor(Math.random()*4294967296)))
    if(again||mode==='daily'&&read('paid')===round.seed)round.again=1 // a board you have seen before pays nothing
    draw()
    if(!K.still&&K.view==='pairs')FX.rise([...grid.children],22)
  }
  function rollover(){
    if(round?.mode!=='daily'||K.displaced)return false
    const today=utcDay()
    if(round.seed===today)return false
    // If the clock jumps back, keep the board through the corrected day.
    if(round.seed>today){
      if(!Number.isInteger(round.rollback)||round.rollback>today){
        round.rollback=today
        write('round',round)
      }
      if(round.rollback===today)return false
    }
    start('daily')
    return true
  }
  function setup(){
    popup('Deal a new board','<p>Choosing a mode replaces this board. Everyone gets the same daily deal until midnight UTC.</p><div class="opts" style="grid-template-columns:repeat(2,minmax(0,1fr))">'+
      Object.entries(labels).map(([id,name])=>'<button class="sub" style="margin:0;font-weight:600'+(id==='duel'?';grid-column:1/-1':'')+'" data-mode="'+id+'"><b style="font-size:18px">'+name.split(' · ')[0]+'</b>, '+createRound(id,1).cards.length/2+' pairs</button>').join('')+'</div>')
    $('#gdb').querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{$('#gd').close();start(b.dataset.mode)})
  }
  $('#np-new').onclick=setup
  $('#np-replay').onclick=()=>{
    if(round.moves && round.found.length<round.cards.length){
      popup('Restart this deal?','<p>Your moves and matches will reset.</p><button id="np-yes" class="cta">Restart</button>')
      $('#np-yes').onclick=()=>{$('#gd').close();start(round.mode,round.seed,1)}
    }else start(round.mode,round.seed,round.moves||round.again)
  }
  $('#np-share').onclick=async()=>{
    const s='Card night · Memory pairs · '+labels[round.mode]+' · '+(round.mode==='duel'?round.score.join(' : '):round.moves+' moves for '+round.score[0]+' pairs')
    try{await navigator.clipboard.writeText(s);$('#np-share').textContent='Copied!'}
    catch{window.prompt('Copy your score',s)}
  }
  K.games.pairs={title:'Memory pairs',setup,rollover,
    suspend(){clearTimeout(timer)},
    reset(){
      clearTimeout(timer)
      over.hidden=true
      round=null
      for(const key of Object.keys(best))delete best[key]
      stars=[];history=[];filter=false;input.value=''
      if(!K.displaced)for(const key of ['history','stars','records','round','paid']){
        try{localStorage.removeItem('night.plus.'+key)}catch{write(key,null)}
      }
      refresh()
    },
    rules:()=>popup('Memory pairs','<p>Flip two cards at a time. Match every pair in as few moves as possible. In two-player mode, share one device and pass it after a miss. Most pairs wins.</p><p>Finding every pair pays up to 100 chips on Easy, 250 on Normal, 500 on the daily deal and 800 on Hard. Fewer moves pay more. A replayed board pays nothing.</p>'),
    stats:()=>popup('Best moves',Object.entries(labels).filter(([id])=>id!=='duel').map(([id,name])=>'<p>'+name+' · '+(Number(best[id])||'—')+'</p>').join('')),
    show(){
      if(!round){
        const saved=read('round')
        if(validRound(saved,labels))round=saved
      }
      if(!round)start('classic')
      else if(!rollover()){draw(false);settle()}
    }
  }
  const pairArt='<svg viewBox="0 0 150 110" aria-hidden="true">'+[[8,'-8','#ffb52e'],[78,'8','#fff']].map(([x,r,c],i)=>`<g transform="rotate(${r} ${x+32} 55)"><rect x="${x}" y="10" width="64" height="90" rx="9" fill="${c}" stroke="#fff" stroke-width="4"/><text x="${x+32}" y="74" text-anchor="middle" font-size="54" fill="${i?'#c4122f':'#8a2d0a'}">${i?'♥':'✦'}</text></g>`).join('')+'</svg>'
  $('#sec5').nextElementSibling.insertAdjacentHTML('beforeend',
    '<button class="tile" data-g="pairs" style="background:#0a6f5f"><span class="art">'+pairArt+'</span><b>Memory pairs</b>Solo, daily or two players</button>')
  $('[data-g="pairs"]').onclick=()=>K.show('pairs')
  const games=Array.from(document.querySelectorAll('#tiles .tile[data-g]'),b=>({
    id:b.dataset.g,name:b.querySelector(':scope > b, :scope > span:not(.art) b').textContent,category:b.parentElement.previousElementSibling?.textContent||''
  }))
  const byId=new Map(games.map(g=>[g.id,g]))
  for(const g of games)g.search=searchKey(g.name+' '+g.category+' '+g.id)
  const known=id=>byId.has(id)
  function ids(key){
    const data=read(key),unique=new Set()
    if(Array.isArray(data))for(const id of data){
      if(known(id))unique.add(id)
      if(unique.size===(key==='history'?5:games.length))break
    }
    return [...unique]
  }
  let stars=ids('stars'), history=ids('history'),filter=false
  $('#jump').insertAdjacentHTML('beforebegin',`
    <div id="np-bar"><input type="search" placeholder="Find a game…" aria-label="Find a game">
    <button id="np-fav" aria-pressed="false">★ Favourites</button>
    <button id="np-random">Surprise me</button></div>
    <div id="np-links"></div>`)
  const input=$('#np-bar input'),links=$('#np-links')
  function results(){
    const q=searchKey(input.value)
    if(input.value.trim()&&!q)return []
    return games.filter(g=>(!filter||stars.includes(g.id))&&g.search.includes(q))
  }
  function refresh(){
    const active=filter||!!input.value.trim()
    $('#tiles').hidden=$('#jump').hidden=active
    $('#np-fav').setAttribute('aria-pressed',String(filter))
    links.replaceChildren()
    const list=active?results():history.map(id=>byId.get(id))
    if(!active && !list.length)return
    links.append(active?list.length?'':'No matches. Search all games to star one.':'Recent')
    for(const g of list){
      const span=document.createElement('span');span.className=active?'res':''
      const go=document.createElement('button'),star=document.createElement('button')
      go.textContent=g.name
      go.onclick=()=>K.show(g.id)
      const on=stars.includes(g.id)
      star.textContent=on?'★':'☆'
      star.className=on?'np-star':''
      star.setAttribute('aria-label','Favourite '+g.name)
      star.setAttribute('aria-pressed',String(on))
      star.onclick=()=>{
        stars=on?stars.filter(id=>id!==g.id):[g.id,...stars]
        write('stars',stars)
        const index=list.indexOf(g)
        refresh()
        const buttons=links.querySelectorAll('[aria-pressed]')
        ;(buttons[Math.min(index,buttons.length-1)]||$('#np-fav')).focus({preventScroll:true})
      }
      span.append(go,star)
      links.append(span)
    }
  }
  input.oninput=refresh
  input.onkeydown=e=>{
    if(e.key==='Enter'&&input.value.trim()&&!e.isComposing){const match=results()[0];if(match)K.show(match.id)}
    if(e.key==='Escape'){input.value='';filter=false;refresh()}
  }
  $('#np-fav').onclick=()=>{filter=!filter;input.value='';refresh()}
  $('#np-random').onclick=()=>{
    const pool=results().filter(g=>!['friends','fun','daily','wheel'].includes(g.id))
    if(pool.length)K.show(pool[Math.floor(Math.random()*pool.length)].id)
    else {filter=false;input.value='';refresh();input.focus()}
  }
  K.fav=(id,flip)=>{if(!known(id))return;const on=stars.includes(id);if(!flip)return on;stars=on?stars.filter(x=>x!==id):[id,...stars];write('stars',stars);refresh();return !on}
  const show=K.show
  K.show=n=>{
    show(n)
    if(known(K.view)&&history[0]!==K.view){
      history=recent(history,K.view)
      write('history',history)
    }
    if(K.view==='home')refresh()
  }
  refresh()
}

function check(){
  function assert(ok){if(!ok)throw Error('Night Plus check failed')}
  for(const mode of ['quick','classic','expert','duel','daily']){
    for(let seed=1;seed<=100;seed++){
      const r=createRound(mode,seed)
      assert(String(r.cards)===String(createRound(mode,seed).cards))
      assert(flip(r,-1)===undefined && flip(r,0)==='first' && !flip(r,0))
      assert(flip(r,r.cards.findIndex(x=>x!==r.cards[0]))==='miss')
      assert(!flip(r,1))
      hideMiss(r)
      assert(r.turn===(mode==='duel'?1:0))
      let last
      for(const face of new Set(r.cards)){
        const a=r.cards.indexOf(face), b=r.cards.lastIndexOf(face)
        assert(a!==b && flip(r,a)==='first')
        last=flip(r,b)
        assert(!flip(r,a))
      }
      assert(last==='win' && r.score[r.turn]===r.cards.length/2 && r.moves===r.cards.length/2+1)
    }
  }
  assert(searchKey('Hi-Lo')==='hilo')
  assert(recent(['a','b','c','d','e'],'c').join('')==='cabde')
  assert(recent(['a','b','c','d','e'],'z').join('')==='zabcd')
}

if(typeof document==='undefined'){
  check()
  const fs=require('node:fs')
  const file=require('node:path').join(__dirname,'index.html')
  const source=fs.readFileSync(file,'utf8')
  const updated=install(source)
  if(install(updated)!==updated)throw Error('Duplicate installation')
  if(updated!==source)fs.writeFileSync(file,updated)
  console.log('500 boards checked. Night Plus ready.')
}else mount(window.K)
})()
