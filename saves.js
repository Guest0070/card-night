// Card Night • local save slots. All storage writes are scoped to this game's keys.
;(function(){
'use strict'
const prefix='night.slots.v1.', slots=Array.from({length:6},(_,i)=>String(i+1))
const extras=['round','records','stars','history'], main='teenpatti-v1'
const check=(ok,msg='Invalid Card Night save file.')=>{if(!ok)throw Error(msg)}
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const number=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e15
function validate(data){
  check(plain(data)&&data.format==='card-night/1'&&typeof data.name==='string'&&data.name.trim()&&data.name.length<=48)
  check(number(data.time)&&plain(data.profile)&&plain(data.extra))
  const p=data.profile
  check(number(p.chips)&&number(p.hands)&&number(p.won)&&p.won<=p.hands&&number(p.bought))
  check(['normal','quick','relaxed'].includes(p.speed)&&[10,100,1000].includes(p.boot)&&[2,3,4].includes(p.opp))
  check(typeof p.sound==='boolean'&&typeof p.hint==='boolean'&&p.play===0&&plain(p.pk)&&p.pk.stack===0)
  for(const k of ['ar','hg','day','so','bj','rm','cb','rd'])check(plain(p[k]))
  // Reject unusual keys and markup before passing imported data to the existing profile reader.
  function visit(v,d){
    check(d<32)
    if(typeof v==='string')check(v.length<=100000&&!/[<>"'&`]/.test(v))
    else if(typeof v==='number')check(Number.isFinite(v)&&Math.abs(v)<=1e15)
    else if(v&&typeof v==='object'){
      check(!Array.isArray(v)||v.length<=5000)
      for(const key of Object.keys(v)){
        check(/^[a-zA-Z0-9_. -]{1,100}$/.test(key)&&!(key in Object.prototype)&&key!=='prototype')
        visit(v[key],d+1)
      }
    }
  }
  if(p.fun!==undefined)check(plain(p.fun)&&!Object.hasOwn(p.fun,'_'))
  visit(p,0);visit(data.extra,0)
  return data
}
function edited(data,values){
  const p={...data.profile}
  for(const k of ['chips','hands','won','opp','boot']){
    check(/^\d+$/.test(values[k])&&number(+values[k]),'Use whole numbers from 0 to 1,000,000,000,000,000.')
    p[k]=Number(values[k])
  }
  check(p.won<=p.hands,'Wins cannot exceed hands played.')
  p.speed=values.speed;p.sound=!!values.sound;p.hint=!!values.hint
  check(values.name.trim(),'Give your save a name.')
  return validate({...data,profile:p,name:values.name.trim(),time:Date.now()})
}
function replace(store,changes){
  const old=changes.map(([key])=>[key,store.getItem(key)])
  const set=([key,value])=>value===null?store.removeItem(key):store.setItem(key,value)
  let i=0
  try{for(;i<changes.length;i++)set(changes[i])}
  catch(e){while(i>0)set(old[--i]);throw e}
}
if(typeof document==='undefined'){module.exports={validate,edited,replace};return}
const $=s=>document.querySelector(s)
K.mount('saves',`
  <div class="vault">
    <section class="vlive"><div><strong id="vbalance"></strong><span id="vsummary"></span></div>
    <div class="vactions"><button class="sun" id="vnew">Save this game</button><button id="vedit">Change numbers</button></div></section>
    <div class="vhead"><p id="vnotice" role="status"></p><button id="vimport">Open a file</button><input type="file" hidden id="vfile" accept=".json,application/json"></div>
    <div id="vlist"></div>
  </div>`,`
  #v-saves:not([hidden]){display:block;overflow-y:auto;padding-top:clamp(46px,8vh,76px)}
  .vault{max-width:920px;margin:auto;padding:0 clamp(12px,4vw,24px) 32px}
  #app .vlive{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px 20px;background:var(--deep);border-radius:20px;padding:18px 20px}
  .vlive>div:first-child{flex:1 1 230px}
  .vlive strong{display:block;font:400 clamp(30px,5vw,40px)/1.1 var(--show)}
  #vsummary{color:var(--soft,#bfe4e6);font-size:16px}
  .vault button{background:var(--wall2);border-radius:12px;padding:0 15px;font-size:15px;transition:transform .12s,filter .2s}
  .vault button:hover{filter:brightness(1.12)}.vault button:active{transform:scale(.96)}
  .vault .sun,#vform .sun{background:var(--gold);color:var(--ink)}
  .vactions{display:flex;gap:8px}.vlive .vactions button{min-height:52px;font-size:17px;padding:0 20px}
  .vhead{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:16px 0 12px}
  .vault #vnotice{margin:0;flex:1;font-weight:600;background:var(--deep);border-radius:12px;padding:10px 14px;min-height:44px}
  .vhead button{flex:none;background:var(--deep)}
  #vlist{display:grid;gap:10px}
  #app .vslot{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px 18px;background:var(--deep);border-radius:16px;padding:13px 14px 13px 18px}
  .vslot strong{display:block;font:800 19px/1.25 Mukta,sans-serif;overflow-wrap:anywhere}
  .vslot p{margin:2px 0 0;color:var(--soft,#bfe4e6);font-size:15px;line-height:1.35}
  .vslot.undo{background:none;box-shadow:inset 0 0 0 2px var(--deep),inset 0 0 0 200px #0003}
  #vform{display:grid;gap:12px;text-align:left}#vform h3{margin:8px 0 0}
  #vform label{display:grid;gap:4px;font-size:15px;font-weight:700}
  #vform input:not([type=checkbox]),#vform select{width:100%;padding:9px 12px;border-radius:12px;border:0;box-shadow:inset 0 0 0 2px #f0bccf;background:#fff;color:var(--ink);font:600 17px/1.2 Mukta,sans-serif;min-height:48px}
  #vform input:focus-visible,#vform select:focus-visible{outline:3px solid var(--rani);outline-offset:0}
  #vform .vrow{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  #vform .vcheck{display:flex;align-items:center;gap:10px;min-height:44px}#vform input[type=checkbox]{height:22px;width:22px;accent-color:var(--rani)}
  #vform .sun{min-height:54px;border-radius:13px;font-size:18px}
  #verror{color:#ae193c;font-weight:700}#vform p{margin:0;line-height:1.35}#vform p:empty{display:none}
  @media(max-width:640px){#app .vslot{grid-template-columns:1fr;padding:13px 14px}.vslot .vactions{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.vslot .vactions button{padding:0 4px}#app .vlive{flex-direction:column;align-items:stretch}.vlive>div:first-child{flex:none}.vlive .vactions button{flex:1 1 0;padding:0 8px}}
  `)
const note=t=>$('#vnotice').textContent=t
function safe(f){return async()=>{try{await f()}catch(e){note(message(e))}}}
function message(e){return e.name==='QuotaExceededError'?'This device has no room left for saves. Export one, then delete it here.':e.message||'Unable to save on this device.'}
function guard(){
  check(!K.displaced,'Use the newest Card Night tab.')
  check(!window.MP?.on,'Leave the friends table first.')
}
function get(id){const raw=localStorage.getItem(prefix+id);return raw===null?null:validate(JSON.parse(raw))}
function free(){const id=slots.find(i=>localStorage.getItem(prefix+i)===null);check(id,'All six places are taken. Delete a save first.');return id}
function put(id,data){
  guard()
  const raw=JSON.stringify(validate(data))
  check(new Blob([raw]).size<=1048576,'Save is larger than 1 MB.')
  localStorage.setItem(prefix+id,raw)
}
function current(name){
  guard()
  const profile=K.snapshot()
  for(const k of ['chips','bought','hands','won'])profile[k]=Math.floor(profile[k]) // a profile mended from an odd state must still be savable
  profile.won=Math.min(profile.won,profile.hands)
  const extra={}
  for(const key of extras){
    try{extra[key]=JSON.parse(localStorage.getItem('night.plus.'+key))}catch{extra[key]=null}
  }
  return validate({format:'card-night/1',name,time:Date.now(),profile,extra})
}
function load(data){
  guard()
  validate(data)
  const backup=current('Before loading '+data.name.slice(0,30))
  const changes=extras.map(k=>['night.plus.'+k,data.extra[k]==null?null:JSON.stringify(data.extra[k])])
  changes.push([main,JSON.stringify(data.profile)])
  replace(localStorage,[[prefix+'undo',JSON.stringify(backup)],...changes])
  K.freeze()
  location.reload()
}
function confirmAction(title,text,label,fn){
  const box=K.dlg(title,'<p></p><button class="cta"></button><p role="alert"></p>')
  box.firstChild.textContent=text
  const b=box.querySelector('button')
  b.textContent=label
  b.onclick=()=>{try{fn();$('#gd').close()}catch(e){box.lastChild.textContent=message(e)}}
}
function editor(id,data,live=false){
  const p=data.profile
  const field=(k,t)=>'<label>'+t+'<input name="'+k+'" inputmode="numeric" pattern="[0-9]+" required value="'+p[k]+'"></label>'
  const select=(k,t,vals)=>'<label>'+t+'<select name="'+k+'">'+vals.map(x=>'<option '+(x===p[k]?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
  const tick=(k,t)=>'<label class="vcheck"><input type="checkbox" name="'+k+'" '+(p[k]?'checked':'')+'>'+t+'</label>'
  const box=K.dlg(live?'Edit this game':id?'Edit save':'Save this game',`
    <form id="vform"><label ${live?'hidden':''}>Name<input name="name" maxlength="48" required></label>
    <p role="alert" id="verror"></p>
    <button class="sun">${live?'Apply and reload':id?'Save changes':'Save'}</button>
    <h3>${live||id?'Numbers':'Change the numbers, if you like'}</h3>
    ${field('chips','Play chips')}
    <div class="vrow">${field('hands','Hands played')}${field('won','Hands won')}</div>
    <div class="vrow">${select('boot','Starting bet',[10,100,1000])}${select('opp','Opponents',[2,3,4])}</div>
    ${select('speed','Game speed',['relaxed','normal','quick'])}
    <div class="vrow">${tick('sound','Sound')}${tick('hint','Hints')}</div>
    <p>${live?'The game as it is now is kept as a backup.':'This only changes the saved copy, not the game you are playing.'}</p></form>`)
  const f=box.querySelector('form')
  f.elements.namedItem('name').value=data.name
  f.onsubmit=e=>{
    e.preventDefault()
    try{
      const result=edited(data,Object.fromEntries(new FormData(f)))
      if(live)return load(result)
      const at=id||free();put(at,result);$('#gd').close();render('Saved '+result.name+'.',at)
    }catch(e){$('#verror').textContent=message(e)}
  }
}
const inApp=!!window.__TAURI_INTERNALS__?.invoke // the Android app can't download files, so a save travels as text
function copyText(data){
  const box=K.dlg('Export save','<p>Copy this text and keep it somewhere safe, for example in a message to yourself. Import brings it back.</p><textarea readonly rows="5" style="width:100%;font:13px monospace"></textarea><button class="cta">Copy</button>'),t=box.querySelector('textarea'),b=box.querySelector('.cta')
  t.value=JSON.stringify(data)
  b.onclick=async()=>{try{await navigator.clipboard.writeText(t.value)}catch{t.select();document.execCommand('copy')}b.textContent='Copied'}
}
function pasteText(){
  const box=K.dlg('Import save','<p>Paste the text of an exported save.</p><textarea rows="5" style="width:100%;font:13px monospace" aria-label="Save text"></textarea><button class="cta">Import</button><p role="alert"></p>')
  box.querySelector('.cta').onclick=()=>{
    try{
      const raw=box.querySelector('textarea').value
      check(raw.length<=1048576,'Save is larger than 1 MB.')
      let data
      try{data=validate(JSON.parse(raw))}catch{throw Error('This text is not a Card Night save. Nothing changed.')}
      put(free(),data);$('#gd').close();render('Imported '+data.name+'. Press Load to play it.')
    }catch(e){box.lastChild.textContent=message(e)}
  }
}
function download(data){
  if(inApp)return copyText(data)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='card-night-'+data.time+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const when=t=>{ // "Today, 4:20 pm" reads faster than a full date
  const d=new Date(t),n=new Date(),days=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate(),12)-new Date(d.getFullYear(),d.getMonth(),d.getDate(),12))/864e5)
  const time=d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})
  return (days===0?'Today':days===1?'Yesterday':d.toLocaleDateString('en-IN',{day:'numeric',month:'short',...(d.getFullYear()===n.getFullYear()?{}:{year:'numeric'})}))+', '+time
}
const wins=p=>p.hands?p.won+' of '+p.hands+' Teen Patti hands won':'No Teen Patti hands yet'
function render(msg='',fresh){
  const p=K.snapshot()
  $('#vbalance').textContent=K.fmt(p.chips)+' chips'
  $('#vsummary').textContent=wins(p)
  const list=$('#vlist');list.replaceChildren()
  let count=0
  for(const id of ['undo',...slots]){
    let data,broken=false
    try{data=get(id)}catch{broken=true}
    if(!data&&!broken)continue
    const undo=id==='undo'
    if(!undo)count++
    const row=document.createElement('article');row.className='vslot'+(undo?' undo':'')
    row.innerHTML='<div><strong></strong><p></p></div><div class="vactions"></div>'
    row.querySelector('strong').textContent=broken?'This save is damaged':undo?'Backup from before your last load':data.name
    const action=(label,handler)=>{
      const b=document.createElement('button');b.textContent=label;b.onclick=safe(handler)
      b.setAttribute('aria-label',label+' '+(undo?'the backup':data?.name||'damaged save'))
      row.lastChild.append(b)
    }
    row.querySelector('p').textContent=broken?'It can’t be opened. Delete it to free the place.':K.fmt(data.profile.chips)+' chips. '+when(data.time)
    if(data){
      action('Load',()=>confirmAction('Load this save?','You go back to '+K.fmt(data.profile.chips)+' chips and everything as it was then. The game you are playing now is kept as a backup.','Load',()=>load(data)))
      if(!undo)action('Edit',()=>editor(id,data))
      action('Export',()=>download(data))
    }
    action('Delete',()=>confirmAction('Delete this save?',(undo?'The backup':data?.name||'The damaged save')+' will be gone for good.','Delete',()=>{guard();localStorage.removeItem(prefix+id);render('Deleted.')}))
    list.append(row)
    if(fresh===id)FX.rise([row],0,20)
  }
  note(msg||(count?count+' of 6 places used':'No saves yet. A save keeps your chips, stats and trophies as they are now.'))
}
$('#vnew').onclick=safe(()=>editor(null,current('Game '+free())))
$('#vedit').onclick=safe(()=>editor(null,current('This game'),true))
$('#vimport').onclick=()=>inApp?pasteText():$('#vfile').click()
if(inApp)$('#vimport').textContent='Paste a save'
$('#vfile').onchange=safe(async()=>{
  const input=$('#vfile'),file=input.files[0];input.value=''
  if(!file)return
  check(file.size<=1048576,'Choose a Card Night save under 1 MB.')
  let data
  try{data=validate(JSON.parse(await file.text()))}catch{throw Error('This file is not a valid Card Night save. Nothing changed.')}
  put(free(),data);render('Imported '+data.name+'. Press Load to play it.')
})
$('#np-bar').insertAdjacentHTML('beforeend','<button id="vopen">Saved games</button>')
$('#vopen').onclick=()=>K.show('saves')
K.games.saves={title:'Saved games',show(){try{render()}catch(e){note(message(e))}},
  setup:()=>$('#vnew').click(),stats:()=>K.dlg('Current game',K.grid([['Play chips',K.fmt(K.snapshot().chips)],['Teen Patti wins',K.S.won]])),
  rules:()=>K.dlg('Saved games','<ul><li>You can keep six saves on this device. Each one holds your chips, stats, trophies, looks and favourites.</li><li>Loading a save swaps it with the game you are playing. The old one is kept as a backup.</li><li>Chips lying on a table come back to you. A hand in play is not saved.</li><li>Export makes a file. Do that before you clear your browser or change phones, then open the file there.</li></ul>'),
  reset(){if(!K.displaced)for(const id of [...slots,'undo'])try{localStorage.removeItem(prefix+id)}catch{}}
}
})()
