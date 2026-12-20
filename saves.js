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
const view=K.mount('saves',`
  <div class="vault">
    <div class="vintro"><div><small>ON THIS DEVICE</small><h2>Saved games</h2></div>
    <button id="vimport">Import file</button><input type="file" hidden id="vfile" accept=".json,application/json"></div>
    <div class="vlive"><div><small>CURRENT GAME</small><strong id="vbalance"></strong><span id="vsummary"></span></div>
    <div class="vactions"><button class="sun" id="vnew">＋ Save game</button><button id="vedit">Edit current</button></div></div>
    <p id="vnotice" role="status"></p>
    <div id="vlist"></div>
    <p class="vhelp">Saves include your profile, game statistics, favourites and supported unfinished boards. Table bets return as chips. Live hands and friends’ rooms cannot be resumed. Export a file before clearing browser data.</p>
  </div>`,`
  #v-saves{display:block;overflow:auto;color:#fff8e6}
  .vault{width:min(100%,900px);margin:auto;padding:clamp(14px,4vw,42px) 16px 60px}
  .vault h2{font:400 clamp(30px,5vw,46px)/1.14 var(--show);margin:4px 0}
  .vault small{font:700 12px/1.3 system-ui;letter-spacing:.13em;color:#f8cc81}
  .vintro,.vlive,.vactions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
  .vlive,.vslot{border-radius:18px;padding:20px;background:#113843;border:1px solid #ffffff30}
  .vlive{margin-top:18px;background:linear-gradient(115deg,#442765,#282054);border-color:#daa95f}
  .vault strong{display:block;font-size:24px;line-height:1.25;overflow-wrap:anywhere;margin:6px 0}
  .vault button,#vform button{background:#ffffff14;border:1px solid #ffffff45;padding:8px 15px;color:inherit;border-radius:12px}
  .vault button:hover{background:#ffffff28}
  .vault button.sun,#vform button.sun{background:#ffce75;color:#2a1830;border-color:#ffdc97}
  .vault .vactions{justify-content:flex-start;gap:7px}
  #vlist{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}
  .vslot .vactions{margin-top:16px}.vslot .vactions button{padding:7px 11px}
  .vslot p,.vhelp,#vsummary{color:#d4e7e5;font-size:16px;line-height:1.4}
  .vslot p{margin:2px 0}.vhelp{margin-top:22px}#vnotice{margin:14px 0;color:#ffdc97}
  #vform{display:grid;gap:12px;text-align:left}
  #vform label{display:grid;gap:4px;font-size:16px;font-weight:700}
  #vform input:not([type=checkbox]),#vform select{width:100%;padding:9px;border-radius:9px;border:1px solid #799595;background:white;color:#163b43;font:inherit;min-height:44px}
  #vform .vrow{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #vform .vcheck{display:flex;align-items:center;gap:8px}#vform input[type=checkbox]{height:20px;width:20px}
  #verror{color:#ae193c;font-weight:700}#vform p{margin:0;line-height:1.35}
  `)
const note=t=>$('#vnotice').textContent=t
function safe(f){return async()=>{try{await f()}catch(e){note(message(e))}}}
function message(e){return e.name==='QuotaExceededError'?'Storage full. Export and remove a save to free space.':e.message||'Unable to save on this device.'}
function guard(){
  check(!K.displaced,'Use the newest Card Night tab.')
  check(!window.MP?.on,'Leave the friends table first.')
}
function get(id){const raw=localStorage.getItem(prefix+id);return raw===null?null:validate(JSON.parse(raw))}
function free(){const id=slots.find(i=>localStorage.getItem(prefix+i)===null);check(id,'All six slots are full. Delete a slot or edit an existing save.');return id}
function put(id,data){
  guard()
  const raw=JSON.stringify(validate(data))
  check(new Blob([raw]).size<=1048576,'Save is larger than 1 MB.')
  localStorage.setItem(prefix+id,raw)
}
function current(name){
  guard()
  const profile=K.snapshot()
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
  const box=K.dlg(live?'Edit current game':id?'Edit save':'Save game',`
    <form id="vform"><label ${live?'style="display:none"':''}>Save name<input name="name" maxlength="48" required></label>
    ${field('chips','Play chips')}
    <div class="vrow">${field('hands','Teen Patti hands')}${field('won','Hands won')}</div>
    <div class="vrow">${select('boot','Starting bet',[10,100,1000])}${select('opp','Opponents',[2,3,4])}</div>
    ${select('speed','Game speed',['relaxed','normal','quick'])}
    <div class="vrow">${tick('sound','Sound')}${tick('hint','Hints')}</div>
    <p>${live?'Apply and reload. Your current game becomes the recovery save.':'This changes the slot only. Load it to play.'}</p>
    <p role="alert" id="verror"></p><button class="sun">${live?'Apply and reload':id?'Save changes':'Create save'}</button></form>`)
  const f=box.querySelector('form')
  f.elements.namedItem('name').value=data.name
  f.onsubmit=e=>{
    e.preventDefault()
    try{
      const result=edited(data,Object.fromEntries(new FormData(f)))
      if(live)return load(result)
      put(id||free(),result);$('#gd').close();render('Saved '+result.name+'.')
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
      put(free(),data);$('#gd').close();render('Imported '+data.name+'. Load it when ready.')
    }catch(e){box.lastChild.textContent=message(e)}
  }
}
function download(data){
  if(inApp)return copyText(data)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='card-night-'+data.time+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function render(msg=''){
  const p=K.snapshot()
  $('#vbalance').textContent=K.fmt(p.chips)+' play chips'
  $('#vsummary').textContent=p.won+' wins in '+p.hands+' Teen Patti hands'
  const list=$('#vlist');list.replaceChildren()
  let count=0
  for(const id of ['undo',...slots]){
    let data,broken=false
    try{data=get(id)}catch{broken=true}
    if(!data&&!broken)continue
    if(id!=='undo')count++
    const row=document.createElement('article');row.className='vslot'
    row.innerHTML='<small>'+(id==='undo'?'RECOVERY':'SLOT 0'+id)+'</small><strong></strong><p></p><p></p><div class="vactions"></div>'
    row.querySelector('strong').textContent=broken?'Unreadable save':data.name
    function action(label,handler){
      const b=document.createElement('button');b.textContent=label;b.onclick=safe(handler)
      if(label==='Load')b.className='sun'
      row.lastChild.append(b)
    }
    if(data){
      const info=row.querySelectorAll('p')
      info[0].textContent=K.fmt(data.profile.chips)+' chips · '+data.profile.won+' wins'
      info[1].textContent=new Date(data.time).toLocaleString()
      action('Load',()=>confirmAction('Load save?',data.name+' will replace the current game. A recovery copy replaces the previous backup.','Load and reload',()=>load(data)))
      if(id!=='undo')action('Edit',()=>editor(id,data))
      action('Export',()=>download(data))
    }
    action('Delete',()=>confirmAction('Delete save?',(data?.name||'This damaged save')+' will be removed from this device.','Delete permanently',()=>{guard();localStorage.removeItem(prefix+id);render('Save deleted.')}))
    list.append(row)
  }
  note(msg|| (count?count+' of 6 slots used':'No named saves yet. Save your game to create a checkpoint.'))
}
$('#vnew').onclick=safe(()=>editor(null,current('Game '+free())))
$('#vedit').onclick=safe(()=>editor(null,current('Current game'),true))
$('#vimport').onclick=()=>inApp?pasteText():$('#vfile').click()
if(inApp)$('#vimport').textContent='Import'
$('#vfile').onchange=safe(async()=>{
  const input=$('#vfile'),file=input.files[0];input.value=''
  if(!file)return
  check(file.size<=1048576,'Choose a Card Night save under 1 MB.')
  let data
  try{data=validate(JSON.parse(await file.text()))}catch{throw Error('This file is not a valid Card Night save. Nothing changed.')}
  put(free(),data);render('Imported '+data.name+'. Load it when ready.')
})
$('#np-bar').insertAdjacentHTML('beforeend','<button id="vopen">Saved games</button>')
$('#vopen').onclick=()=>K.show('saves')
K.games.saves={title:'Saved games',show(){try{render()}catch(e){note(message(e))}},
  setup:()=>$('#vnew').click(),stats:()=>K.dlg('Current game',K.grid([['Play chips',K.fmt(K.snapshot().chips)],['Teen Patti wins',K.S.won]])),
  rules:()=>K.dlg('Saved games','<p>Save up to six checkpoints on this device. Edit a slot and load it to use the changes. Loading keeps one recovery copy. Erase everything also clears all slots.</p>'),
  reset(){if(!K.displaced)for(const id of [...slots,'undo'])try{localStorage.removeItem(prefix+id)}catch{}}
}
})()
