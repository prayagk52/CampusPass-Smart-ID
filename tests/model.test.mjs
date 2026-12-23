import test from 'node:test'
import {strict as a} from 'node:assert'
import {students, initial, run, selected, tap, configure, setClock, status, date, restart, issue, giveBack, outstanding, loanStatus, classes} from '../public/demo/model.mjs'

test('all card IDs and tags are unique synthetic identifiers',()=>{
 a.equal(new Set(students.map(s=>s.tag)).size, students.length)
 a.equal(new Set(students.map(s=>s.id)).size, students.length)
 a.ok(students.every(s=>s.tag.startsWith('DEMO-') && s.paid+s.balance===42000))
})
test('class day, display date and simulated midnight are deterministic',()=>{
 const d=initial()
 a.equal(date(0,true),'Monday, 11 January 2027')
 a.throws(()=>setClock(d,1440))
 setClock(d,0)
 a.equal(tap(d,'Entry').code,'time')
})
test('valid tap pair advances the suggested time, preserves both times and grants attendance',()=>{
 const d=initial()
 a.equal(tap(d,'Entry').code,'entry')
 a.equal(status(selected(d)),'Awaiting exit')
 a.equal(d.clock,600)
 a.equal(tap(d,'Exit').code,'present')
 a.deepEqual(selected(d),{entry:540,exit:600})
 a.equal(status(selected(d)),'Present')
})
test('the four scenario controls run independent replays and keep an event trail',()=>{
 const d=initial(), n=d.serial
 for(const [k,expected] of [['valid','Present'],['missed','Missed exit'],['duplicate','Awaiting exit'],['proxy','Flagged']]){
  run(d,k)
  a.equal(status(selected(d)),expected)
 }
 a.equal(d.serial,n+7)
 a.equal(d.events[0].code,'proxy')
 a.equal(d.events[1].code,'duplicate')
 a.equal(d.events[1].time,541)
 a.equal(d.events[3].code,'missed')
})
test('no exit credit without an entry',()=>{
 const d=initial();setClock(d,600)
 a.equal(tap(d,'Exit').code,'orphan')
 a.equal(selected(d).exit,undefined)
})
test('both entry and exit reject unknown card tags',()=>{
 const d=initial()
 a.equal(tap(d,'Entry','unregistered').code,'unknown')
 tap(d,'Entry')
 a.equal(tap(d,'Exit',students[1].tag).code,'unknown')
 a.deepEqual(selected(d),{entry:540})
})
test('wrong room and wrong student section are rejected',()=>{
 const d=initial()
 d.room=classes[1].room
 a.equal(tap(d,'Entry').code,'room')
 configure(d,0,3)
 a.equal(tap(d,'Entry').code,'roster')
 a.equal(status(selected(d)),'No entry')
})
test('boundaries are inclusive at both ends of both windows for all classes',()=>{
 for(const c of classes)for(const offset of [-10,10]){
  const d=initial();configure(d,students.find(s=>s.section===c.section).i,c.i)
  setClock(d,c.start+offset)
  a.equal(tap(d,'Entry').code,'entry')
  setClock(d,c.end+offset)
  a.equal(tap(d,'Exit').code,'present')
 }
})
test('early and late entry and early exit do not grant attendance',()=>{
 const d=initial()
 for(const t of [529,551]){
   setClock(d,t);a.equal(tap(d,'Entry').code,'time')
 }
 setClock(d,540);tap(d,'Entry')
 setClock(d,589);a.equal(tap(d,'Exit').code,'time')
 a.equal(status(selected(d)),'Awaiting exit')
})
test('missed exit is automatic and cannot be backdated',()=>{
 const d=initial();tap(d,'Entry')
 setClock(d,610);a.equal(status(selected(d)),'Awaiting exit')
 a.equal(setClock(d,611).code,'missed')
 setClock(d,600);a.equal(tap(d,'Exit').code,'closed')
 a.equal(status(selected(d)),'Missed exit')
 restart(d);a.equal(status(selected(d)),'No entry')
})
test('duplicate entry and exit cannot replace the first pair',()=>{
 const d=initial();run(d,'duplicate')
 a.equal(tap(d,'Exit').code,'present')
 setClock(d,604)
 a.equal(tap(d,'Exit').code,'duplicate')
 a.deepEqual(selected(d),{entry:540,exit:600})
})
test('NFC only cannot verify either tap',()=>{
 const d=initial();d.identity='none'
 a.equal(tap(d,'Entry').code,'unverified')
 d.identity='match';tap(d,'Entry');d.identity='none'
 a.equal(tap(d,'Exit').code,'unverified')
 a.equal(status(selected(d)),'Awaiting exit')
})
test('mismatch flags both entry and exit without deleting the original entry',()=>{
 const d=initial()
 a.equal(run(d,'proxy').code,'proxy')
 a.equal(selected(d).entry,undefined)
 d.identity='match';tap(d,'Entry')
 d.identity='mismatch';a.equal(tap(d,'Exit').code,'proxy')
 a.deepEqual(selected(d),{flag:true,entry:540})
})
test('attendance is independent by both card and class',()=>{
 const d=initial();run(d,'valid');configure(d,0,1)
 a.equal(status(selected(d)),'No entry')
 run(d,'missed');configure(d,5,0)
 a.equal(status(selected(d)),'No entry')
 configure(d,0,0);a.equal(status(selected(d)),'Present')
})
test('unavailable copies cannot be double issued',()=>{
 const d=initial()
 a.ok(outstanding(d,2))
 a.throws(()=>issue(d,2,3))
 a.throws(()=>issue(d,3,1234))
})
test('a 14-day loan is overdue only after its due date, with lateness frozen on return',()=>{
 const d=initial(),l=issue(d,3,0)
 a.equal(l.due,14)
 d.day+=14;a.equal(loanStatus(l,d.day),'On loan')
 d.day++;a.equal(loanStatus(l,d.day),'Overdue')
 giveBack(d,l.id);d.day+=15
 a.equal(loanStatus(l,d.day),'Returned')
 a.equal(l.returned-l.due,1)
 a.throws(()=>giveBack(d,l.id))
 a.equal(outstanding(d,3),undefined)
 a.equal(issue(d,3,1).due,44)
 a.equal(d.clock,540)
})
test('JSON roundtrip keeps attendance, loans and settings',()=>{
 const d=initial();run(d,'valid');issue(d,6,4)
 a.deepEqual(JSON.parse(JSON.stringify(d)),d)
})
