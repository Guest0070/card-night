const test=require('node:test'),assert=require('node:assert/strict')
const {validate,edited,replace}=require('../saves')
const sample=()=>({format:'card-night/1',name:'First',time:1,profile:{chips:10,bought:10,hands:1,won:0,speed:'normal',boot:10,opp:2,sound:true,hint:false,play:0,pk:{stack:0},ar:{},hg:{},day:{},so:{},bj:{},rm:{},cb:{},rd:{}},extra:{}})
test('editing a checkpoint leaves its source untouched',()=>{
 const d=sample(),n=edited(d,{...d.profile,name:' New ',chips:'777',sound:false})
 assert.equal(d.profile.chips,10)
 assert.equal(n.profile.chips,777)
 assert.equal(n.name,'New')
 assert.equal(n.profile.sound,false)
})
test('reject invalid numbers, impossible wins, malformed files and live stakes',()=>{
 const d=sample()
 for(const v of ['-2','1.2','1e4','','9007199254740992'])assert.throws(()=>edited(d,{...d.profile,name:'Test',chips:v}))
 for(const fields of [{won:2},{play:100},{pk:{stack:1}},{speed:'<img>'},{ar:null},{fun:{th:'<script>'}}])
  assert.throws(()=>validate({...d,profile:{...d.profile,...fields}}))
 assert.throws(()=>validate({}))
})
test('restore rolls back all keys if the wallet write fails',()=>{
 const values=new Map([['current','old'],['undo','previous'],['round','open']])
 const store={getItem:k=>values.get(k)??null,removeItem:k=>values.delete(k),setItem(k,v){if(k==='current')throw Error('quota');values.set(k,v)}}
 assert.throws(()=>replace(store,[['undo','next'],['round',null],['stars','added'],['current','new']]),/quota/)
 assert.deepEqual(Object.fromEntries(values),{current:'old',undo:'previous',round:'open'})
})
