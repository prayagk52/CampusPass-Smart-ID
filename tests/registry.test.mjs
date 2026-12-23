import test from 'node:test'
import {strict as assert} from 'node:assert'
import { DatabaseSync } from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {registry,digest} from '../lib/registry.mjs'
const start=Date.parse('2026-12-23T10:00:00+05:30'),end=start+3600000
const owner=await digest('admin@example.test')
const ref=Array.from({length:128},(_,i)=>i%2?-.11:.11), other=ref.map(n=>-n)
const scan={first:ref.map(n=>n+.01),last:ref.map(n=>n-.01),blink:true}
const base={dept:'CSE',section:'A',batch:'2022-26'}
const portrait={consent:true,jpeg:'data:image/jpeg;base64,/9j/AA==',vector:ref,serial:'AA:BB:CC:DD'}
const sample={...base,...portrait,email:'student@example.test',name:'Test Student',reg:'DEPT001',course:'B.Tech',fees:54000,paid:1000}
async function setup(){
  const sql=new DatabaseSync(':memory:')
  sql.exec(readFileSync('drizzle/0000_messy_beast.sql','utf8'))
  const db={
    prepare(q){
      const st=sql.prepare(q)
      let args=[]
      return {bind(...a){args=a;return this},all(){return {results:st.all(...args)}},first(){return st.get(...args)},run(){return {meta:st.run(...args)}}}
    },
    batch(arr){sql.exec('BEGIN');try{const a=arr.map(s=>s.all());sql.exec('COMMIT');return a}catch(e){sql.exec('ROLLBACK');throw e}}
  }
  const call=(op,data={},who='admin',t=start)=>registry(db,{email:who+'@example.test',userId:who},{op,data},owner,t)
  const {id}=await call('save',sample)
  await call('schedule',{...base,room:'B-12',subject:'Algorithms',start,end})
  const session=(await call('sessions')).sessions[0].id
  const tap={session,serial:sample.serial}
  return {sql,call,id,tap,session}
}
test('Graduation retains profile, fees, picture and loans, dropping biometric template and disabling the card',async()=>{
 const {call,id,tap,sql}=await setup()
 await call('issue',{id,book:'ABC',title:'Test loan',due:'2027-01-10'})
 const original=await call('profile',{id})
 assert.equal(original.enrolled,true)
 assert.equal(original.linked,true)
 await call('save',{...original,state:'Alumni',graduated:'2026'})
 for(const q of ['student','dept001','2022-26','2026']){
   const results=await call('list',{q,state:'Alumni'})
   assert.equal(results.count,1);assert.equal(results.list[0].id,id)
 }
 const s=await call('profile',{id})
 assert.equal(s.enrolled,false);assert.equal(s.linked,false)
 assert.equal(s.photo,portrait.jpeg);assert.equal(s.fees-s.paid,53000)
 assert.equal(s.loans.length,1)
 assert.equal(sql.prepare('SELECT vector FROM portraits').get().vector,null)
 await assert.rejects(call('tap',tap))
 await assert.rejects(call('save',original),/changed/)
})
test('Private records scoped to own account or authorised department, staff roles owner-only',async()=>{
 const {call,id,tap}=await setup()
 const grant=(role,scope)=>call('setRole',{role,scope,email:'staff@example.test'})
 await assert.rejects(call('list',{},'student'))
 await assert.rejects(call('list',{},'stranger'))
 await assert.rejects(call('profile',{id:'someone-else'},'student'))
 const own=await call('profile',{id},'student')
 assert.equal(own.name,sample.name);assert.ok(!('vector' in own)&&!('card' in own))
 await assert.rejects(call('tap',tap,'student'))
 await grant('Teacher','EEE')
 assert.equal((await call('list',{},'staff')).count,0)
 await assert.rejects(call('profile',{id},'staff'))
 await grant('Teacher','CSE')
 const teacher=await call('profile',{id},'staff')
 assert.ok(!('fees' in teacher)&&!('guardian' in teacher))
 await assert.rejects(call('save',sample,'staff'))
 await grant('Reader','B-19')
 await assert.rejects(call('tap',tap,'staff'),/room/)
 await grant('Reader','B-12')
 await call('tap',tap,'staff')
 await assert.rejects(call('profile',{id},'staff'))
 await grant('Principal','')
 await assert.rejects(call('roles',{},'staff'))
 assert.equal((await call('profile',{id},'staff')).fees,54000)
})
test('Verified entry and verified exit required, repeat attempts rejected and no duplicate credit',async()=>{
 const {call,id,tap}=await setup()
 const verify=async(t)=>{const {token}=await call('tap',tap,'admin',t);return call('verify',{...scan,token},'admin',t+1000)}
 await assert.rejects(verify(end),/No verified entry/)
 assert.equal((await verify(start)).present,false)
 await assert.rejects(verify(start),/already/)
 assert.equal((await call('profile',{id})).attendance[0].exit,null)
 const {token}=await call('tap',tap,'admin',end)
 await assert.rejects(call('verify',{token,...scan,last:other},'admin',end+1000))
 assert.equal((await call('profile',{id})).attendance[0].exit,null)
 assert.equal((await verify(end)).present,true)
 await assert.rejects(verify(end),/already/)
 const s=await call('profile',{id})
 assert.equal(s.attendance.length,1);assert.equal(s.attendance[0].exit,end+1000)
})
test('Wrong time, wrong class, unknown card, mismatches, malformed input, missing blink, expired and replayed checks fail closed',async()=>{
 const {call,tap,id}=await setup()
 await assert.rejects(call('tap',tap,'admin',start+1000000),/Outside/)
 await assert.rejects(call('tap',{...tap,serial:'aaaaaaa0'}))
 await call('save',{...sample,reg:'NEW',serial:'11001100',email:'other@example.test',dept:'EC'})
 await assert.rejects(call('tap',{...tap,serial:'11001100'}),/enrolled in this class/)
 for(const bad of [{first:other},{last:other},{first:[]},{blink:false},{last:scan.first},{first:[NaN]}]){
   const {token}=await call('tap',tap)
   await assert.rejects(call('verify',{...scan,...bad,token}),/Face check/)
   await assert.rejects(call('verify',{...scan,token}),/expired/)
 }
 const {token}=await call('tap',tap)
 await assert.rejects(call('verify',{...scan,token},'admin',start+61000),/expired/)
 assert.equal((await call('profile',{id})).attendance.length,0)
})
test('Duplicate card, invalid amounts, missing permission and invalid schedule rejected',async()=>{
 const {call}=await setup()
 await assert.rejects(call('save',{...sample,reg:'DEPT002',email:''}),/UNIQUE/)
 await assert.rejects(call('save',{...sample,fees:1}),/exceed/)
 await assert.rejects(call('save',{...sample,consent:false}),/consent/)
 await assert.rejects(call('schedule',{...base,room:'B-12',subject:'Test',start,end}),/already/)
})
