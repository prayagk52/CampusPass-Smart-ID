// All credentials, people, enrolments, account balances and loan records are synthetic.
export const students = [
  ['Arjun Menon','A',42000], ['Meera Das','A',28500], ['Rohan Roy','A',42000],
  ['Diya Nair','A',0], ['Kabir Shah','A',30000], ['Tara Kumar','A',42000],
  ['Neha Rao','B',24000], ['Dev Paul','B',42000]
].map(([name,section,paid],i)=>({
  i,name,section,paid,id:'CSE24'+String(i+1).padStart(3,'0'),tag:'DEMO-'+(4100+i),
  balance:42000-paid,fee:paid===42000?'Paid':paid?'Partial':'Pending'
}))
export const classes = [
  ['Data Structures','Room 301',540,'A','CS201'],
  ['Computer Networks','Room 204',630,'A','CS203'],
  ['Database Systems','Lab 102',810,'A','CS205'],
  ['Operating Systems','Room 204',540,'B','CS207']
].map(([name,room,start,section,code],i)=>({i,name,room,start,end:start+60,section,code}))
export const books=[
  ['The Pragmatic Programmer','Andrew Hunt & David Thomas'],
  ['Computer Networks','Andrew S. Tanenbaum'],
  ['Introduction to Algorithms','Thomas H. Cormen et al.'],
  ['Clean Code','Robert C. Martin'],
  ['Database System Concepts','Abraham Silberschatz et al.'],
  ['Operating System Concepts','Abraham Silberschatz et al.'],
  ['Designing Data-Intensive Applications','Martin Kleppmann'],
  ['Python Crash Course','Eric Matthes']
].map(([name,by],i)=>({name,by,i,id:'BK-'+(101+i)}))
export const date = (day=0,long=false)=>new Date(Date.UTC(2027,0,11+day)).toLocaleDateString('en-GB',{day:'numeric',month:long?'long':'short',year:'numeric',timeZone:'UTC',...(long?{weekday:'long'}:{})})
export const time = m=>m==null?'—':String(Math.floor(m/60)%12||12).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM')
export const key = (s,c)=>s+'-'+c
export const identityLabels={match:'Face match',mismatch:'Face mismatch',none:'NFC only'}
export const status = r=>r?.exit!=null?'Present':r?.missed?'Missed exit':r?.entry!=null?'Awaiting exit':r?.flag?'Flagged':r?.closed?'Absent':'No entry'
export const windowText = m=>time(m-10)+' – '+time(m+10)
export const selected = db=>db.records[key(db.sid,db.cid)]||{}
export function configure(db,s,c){
  db.sid=s; db.cid=c
  const course=classes[c], record=selected(db)
  db.clock=record.closed?course.end+11:record.entry==null?course.start:course.end
  db.room=course.room; db.identity='match'; db.result=null
}
export function restart(db){
  delete db.records[key(db.sid,db.cid)]
  configure(db,db.sid,db.cid)
}
function log(db,event){
  const row={id:++db.serial,s:db.sid,c:db.cid,room:db.room,time:db.clock,identity:db.identity,...event}
  db.events.unshift(row)
  if(db.events.length>150) db.events.length=150
  db.result=row
  return row
}
// Every student/class pair has its own demo clock. Moving past the window closes that run.
export function setClock(db,minute){
  if(!Number.isInteger(minute)||minute<0||minute>1439)throw new Error('Invalid time')
  const c=classes[db.cid], r=selected(db)
  db.clock=minute; db.result=null
  if(minute>c.end+10 && r.entry!=null && r.exit==null && !r.closed){
    r.missed=true; r.closed=true
    return log(db,{kind:'Session closed',code:'missed',title:'Missed exit',tone:'amber',room:c.room,identity:null,
      detail:'Entry at '+time(r.entry)+'. No exit by '+time(c.end+10)+', so attendance was not granted.',
      checks:[['ok','Entry was recorded'],['no','Exit window closed without an accepted tap'],['no','Attendance incomplete']]})
  }
}
export function tap(db,kind,tag=students[db.sid].tag){
  if(!['Entry','Exit'].includes(kind))throw new Error('Unknown action')
  const c=classes[db.cid], student=students.find(p=>p.tag===tag)
  const expired=setClock(db,db.clock)
  if(expired)return expired
  const r=selected(db), enter=kind==='Entry', t=db.clock, checks=[]
  const save=()=>db.records[key(db.sid,db.cid)]=r
  const finish=(code,title,detail,tone='red',label=title)=>{
    checks.push([tone==='green'?'ok':tone==='blue'?'skip':'no',label])
    return log(db,{kind,code,title,detail,tone,checks})
  }
  if(!student||student.i!==db.sid)return finish('unknown','Card rejected','This card does not match a registered demo ID.')
  checks.push(['ok','Card linked to '+student.name])
  if(student.section!==c.section)return finish('roster','Wrong class','This class is for CSE '+c.section+'. Choose a class for CSE '+student.section+'.')
  if(db.room!==c.room)return finish('room','Wrong room','This reader is in '+db.room+'. The scheduled class is in '+c.room+'.')
  checks.push(['ok',c.name+' · CSE '+c.section+' · '+c.room])
  if(r.closed)return finish('closed','Session closed','The exit deadline has passed. Start a new run to try again.','amber')
  if(db.identity==='none')return finish('unverified','Identity unverified','The card was read, but the holder is unknown. A face match is required.','amber')
  if(db.identity!=='match'){
    r.flag=true; save()
    return finish('proxy','Suspected proxy','Face mismatch. This tap was blocked automatically. A failed match is not proof of cheating.', 'red','Face did not match the cardholder')
  }
  checks.push(['ok','Simulated face matched'])
  if((enter?r.entry:r.exit)!=null)return finish('duplicate','Duplicate tap',kind+' already recorded at '+time(enter?r.entry:r.exit)+'. The repeat was ignored.','blue','Repeat ignored · original time kept')
  if(!enter&&r.entry==null)return finish('orphan','No entry found','An exit needs an accepted entry for this student and class.','amber')
  const target=enter?c.start:c.end
  if(Math.abs(t-target)>10)return finish('time','Outside '+kind.toLowerCase()+' window','The '+kind.toLowerCase()+' window is '+windowText(target)+'. Set the reader time and retry.','amber')
  checks.push(['ok',kind+' within '+windowText(target)])
  if(enter){
    r.entry=t; save()
    const result=finish('entry','Entry recorded','Attendance is pending. The clock is now set to '+time(c.end)+' for your exit tap.','green','Waiting for a verified exit')
    db.clock=c.end
    return result
  }
  r.exit=t; save()
  return finish('present','Attendance valid','Both taps verified. '+student.name+' is marked present for '+c.name+'.','green','Entry and exit paired · marked present')
}
export function run(db,scenario){
  // A replay replaces just this pair's attendance, preserving the event trail.
  if(students[db.sid].section!==classes[db.cid].section)configure(db,db.sid,classes.find(c=>c.section===students[db.sid].section).i)
  restart(db)
  const c=classes[db.cid]
  if(scenario==='proxy'){db.identity='mismatch';return tap(db,'Entry')}
  tap(db,'Entry')
  if(scenario==='valid')return tap(db,'Exit')
  if(scenario==='missed')return setClock(db,c.end+11)
  if(scenario==='duplicate'){db.clock=c.start+1;const e=tap(db,'Entry');db.clock=c.end;return e}
  throw new Error('Unknown scenario')
}
export const loanStatus=(l,day)=>l.returned!=null?'Returned':day>l.due?'Overdue':'On loan'
export const outstanding=(db,b)=>db.loans.find(l=>l.book===b&&l.returned==null)
export function issue(db,b,s){
  if(!books[b]||!students[s]||outstanding(db,b))throw new Error('Select an available book and a registered student.')
  const l={id:++db.loanId,book:b,s,issued:db.day,due:db.day+14,returned:null}
  db.loans.unshift(l); return l
}
export function giveBack(db,id){
  const l=db.loans.find(l=>l.id===id)
  if(!l||l.returned!=null)throw new Error('This loan is no longer active.')
  l.returned=db.day
  return l
}
export function initial(){
  const db={records:{},events:[],serial:0,loans:[],loanId:0,day:-18}
  issue(db,2,1);db.day=-12;issue(db,0,3);db.day=-6;issue(db,1,0);db.day=-2;giveBack(db,2);db.day=0
  configure(db,2,0);db.clock=535;tap(db,'Entry')
  configure(db,3,0);db.clock=537;db.room='Room 204';tap(db,'Entry')
  configure(db,1,0);db.clock=538;tap(db,'Entry')
  configure(db,0,0);return db
}
