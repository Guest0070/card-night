const fs=require('fs')
const engine=(f,n)=>Function(fs.readFileSync(require('node:path').join(__dirname,'..',f+'.js'),'utf8').split('/*ENGINE*/')[1].split('/*END*/')[0]+';return {'+n+'}')()
const {KL,SP,FC}=engine('patience','KL,SP,FC'),{G}=engine('peaks','G')
const D=Function(fs.readFileSync(require('node:path').join(__dirname,'..','deals.js'),'utf8')+';return NightDeals')()
for(const [c,n]of [[KL,1],[KL,3],[SP,1],[SP,2],[SP,4],[FC,5],[FC,6],[FC,7],[FC,8],['pyr',G.pyr],['tri',G.tri]]){
 const k=typeof c==='string'?c:c===SP?'sp':c===KL?'kl'+n:'fc'+(n-4)
 const assert=require('node:assert/strict')
 require('node:test')(k+' '+(typeof n==='number'?n:'')+' verified deals',()=>{
   const rows=D.bank[k]
   assert.ok(rows.length>=(k==='fc4'?+process.env.FEW||60:64))
   assert.equal(new Set(rows.map(([d])=>d.join(','))).size,rows.length)
   for(const [d,m] of rows){
     const count=c===SP?104:52
     assert.deepEqual([...d].sort((a,b)=>a-b),Array.from({length:count},(_,i)=>i))
     assert.ok(D.prove(c,n,d,m)?.size)
   }
   assert.ok(!D.prove(c,n,rows[0][0],[]))
   const first=D.fresh(c,n,null,()=>0)
   for(let mask=0;mask<8;mask++){
     let bit=mask
     const next=D.fresh(c,n,first,max=>max===2?(bit&1 ? (bit>>=1,1) : (bit>>=1,0)):0)
     assert.notDeepEqual(first,next)
     assert.ok(D.load(c,n,next).size)
   }
 })
}

require('node:test')('FreeCell always has four open cells, and a full board has no spare room',()=>{
 const assert=require('node:assert/strict'),d=D.bank.fc4[0][0],s=FC.lay(d,8)
 const c=s.p[8].at(-1)
 for(let t=0;t<4;t++)assert.ok(FC.fits(s,[c],t))
 assert.equal(s.cells,undefined)
 s.p[0]=[s.p[8].pop()];assert.ok(!FC.fits(s,[s.p[9].at(-1)],0));assert.ok(FC.fits(s,[s.p[9].at(-1)],3))
})
