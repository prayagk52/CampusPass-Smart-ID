// All scoped reads and writes run on the server. Device time and client roles are never trusted.
export class RegistryError extends Error { constructor(message,status=400){super(message); this.status=status} }
const check=(ok,msg='Access denied.',status=403)=>{if(!ok)throw new RegistryError(msg,status)}
const valid=(ok,msg)=>check(ok,msg,422)
const clean=(v,n=90,required=true)=>{
  const x=typeof v==='string'?v.trim().replace(/\s+/g,' '):''
  valid((!required||x)&&x.length<=n,'Check the required fields and their length.'); return x
}
const key=(v,n=45)=>clean(v,n).toUpperCase()
const mail=v=>{const s=clean(v,180).toLowerCase();valid(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s),'Enter a valid account email.');return s}
const fee=v=>{const x=Number(v);valid(Number.isSafeInteger(x)&&x>=0&&x<=1e9,'Enter a valid amount in whole rupees.');return x}
export async function digest(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')}
const cardId=async v=>{
  const serial=key(v,80).replace(/[: -]/g,'')
  valid(/^[A-F0-9]{6,40}$/.test(serial),'The card must report a valid NFC serial number.')
  return digest('CampusPass card '+serial)
}
const today=t=>new Date(t+19800000).toISOString().slice(0,10)
const day=s=>{valid(/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s),'Check the date.');return s}
const cohort=p=>[key(p.dept,60),key(p.batch,25),key(p.section,16)]
const uuid=()=>crypto.randomUUID()
const windowMs=600000
export function vector(x){
  return Array.isArray(x)&&x.length===128&&x.every(n=>Number.isFinite(n)&&Math.abs(n)<3)&&Math.hypot(...x)>.5&&Math.hypot(...x)<2.5
}
export function match(a,b){
  return vector(a)&&vector(b)&&Math.hypot(...a.map((x,i)=>x-b[i]))<0.48
}
function phase(s,now){
  if(Math.abs(s.start-now)<=windowMs)return 'Entry'
  if(Math.abs(s.end-now)<=windowMs)return 'Exit'
  return null
}
export async function registry(db,identity,body,ownerDigest,now=Date.now()){
  check(identity?.email&&identity.userId,'Sign in to use CampusPass.',401)
  const email=mail(identity.email),actor=identity.userId
  const stmt=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
  const one=(...q)=>stmt(...q).first()
  const rows=async(...q)=>(await stmt(...q).all()).results
  const run=(...q)=>stmt(...q).run()
  const owner=await digest(email)===ownerDigest
  const staff=owner?{role:'Admin',scope:''}:await one('SELECT * FROM roles WHERE email=?',email)
  const self=staff?null:await one('SELECT id FROM students WHERE email=?',email)
  const role=staff?.role||(self?'Student':'Unlinked'), scope=staff?.scope||''
  const manager=owner||role==='Principal',teacher=role==='Teacher',station=role==='Reader'
  const op=body?.op,p=body?.data||{}
  if(op==='me')return {role,scope,email,id:self?.id,now}
  check(role!=='Unlinked','Ask the college administrator to link your sign-in email.')
  if(op==='roles'){check(owner);return rows('SELECT * FROM roles ORDER BY role,email')}
  if(op==='setRole'||op==='revoke'){
    check(owner); const address=mail(p.email)
    valid(address!==email,'The site owner is already the administrator.')
    if(op==='revoke'){await run('DELETE FROM roles WHERE email=?',address);return {}}
    valid(['Teacher','Principal','Reader'].includes(p.role),'Select a staff role.')
    valid(!await one('SELECT id FROM students WHERE email=?',address),'Use a separate staff account.')
    await run('INSERT INTO roles (email,role,scope) VALUES (?,?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role,scope=excluded.scope',address,p.role,p.role==='Principal'?'':key(p.scope,60))
    return {}
  }
  if(op==='list'){
    check(manager||teacher)
    const filter=teacher?'WHERE dept=?':'WHERE 1=1',args=teacher?[scope]:[]
    const totals=await one("SELECT count(*) AS total,count(CASE WHEN state='Active' THEN 1 END) AS active,count(CASE WHEN state='Alumni' THEN 1 END) AS alumni FROM students "+filter,...args)
    let sql=filter
    if(p.state==='Active'||p.state==='Alumni'){sql+=' AND state=?';args.push(p.state)}
    if(p.q){
      sql+=" AND instr(lower(name||' '||reg||' '||coalesce(admission,'')||' '||batch||' '||dept||' '||coalesce(graduated,'')),lower(?))>0"
      args.push(clean(p.q,120,false))
    }
    const offset=Math.min(1e7,Math.max(0,Math.floor(Number(p.offset)||0)))
    const count=(await one('SELECT count(*) AS n FROM students '+sql,...args)).n
    const list=await rows('SELECT id,name,reg,dept,batch,section,state,graduated,card IS NOT NULL AS linked,EXISTS(SELECT 1 FROM portraits WHERE student=students.id AND vector IS NOT NULL) AS enrolled FROM students '+sql+' ORDER BY name,reg LIMIT 25 OFFSET ?',...args,offset)
    return {totals,count,list}
  }
  if(op==='profile'){
    check(manager||teacher||self?.id===p.id)
    const s=await one('SELECT * FROM students WHERE id=?',clean(p.id))
    check(s&&(manager||s.dept===scope&&teacher||s.email===email))
    const picture=await one('SELECT jpeg,vector IS NOT NULL AS enrolled FROM portraits WHERE student=?',s.id)
    const a=await rows('SELECT subject,room,start,end,entry,exit FROM attendance a JOIN sessions s ON s.id=a.session WHERE student=? ORDER BY start DESC',s.id)
    const loans=teacher?[]:await rows('SELECT * FROM loans WHERE student=? ORDER BY issued DESC',s.id)
    const {card,details,...rest}=s
    const record={...rest,...JSON.parse(details),linked:!!card,enrolled:!!picture?.enrolled,photo:picture?.jpeg,attendance:a,loans,now}
    if(teacher)for(const f of ['fees','paid','address','dob','guardian','emergency'])delete record[f]
    return record
  }
  if(op==='save'){
    check(manager)
    const id=p.id?clean(p.id):uuid()
    const old=p.id?await one('SELECT * FROM students WHERE id=?',id):null
    if(p.id)check(old&&old.version===p.version,'This record changed. Open it again before editing.',409)
    const addr=p.email?mail(p.email):null
    if(addr)valid(await digest(addr)!==ownerDigest&&!await one('SELECT email FROM roles WHERE email=?',addr),'Use the student’s own sign-in email, separate from staff.')
    const alumni=p.state==='Alumni', graduated=alumni?key(p.graduated,4):null
    if(alumni)valid(/^\d{4}$/.test(graduated)&&+graduated<=Number(today(now).slice(0,4))&&+graduated>=1900,'Enter the actual graduation year.')
    const details={}
    for(const f of ['phone','dob','address','guardian','emergency','roll','semester','university'])details[f]=clean(p[f],f==='address'?350:100,false)
    if(details.dob)valid(day(details.dob)<today(now),'Check the date of birth.')
    const fees=fee(p.fees||0),paid=fee(p.paid||0)
    valid(fees>=paid,'Paid fees cannot exceed total fees.')
    const card=alumni||p.unlink?null:p.serial?await cardId(p.serial):old?.card||null
    const fields=[clean(p.name,100),key(p.reg),p.admission?key(p.admission):null,addr,key(p.dept,60),clean(p.course),key(p.batch,25),key(p.section,16),alumni?'Alumni':'Active',graduated,JSON.stringify(details),fees,paid,card,now]
    const commands=[old?
      stmt('UPDATE students SET name=?,reg=?,admission=?,email=?,dept=?,course=?,batch=?,section=?,state=?,graduated=?,details=?,fees=?,paid=?,card=?,updated=?,version=version+1 WHERE id=? AND version=? RETURNING id',...fields,id,old.version):
      stmt('INSERT INTO students(name,reg,admission,email,dept,course,batch,section,state,graduated,details,fees,paid,card,updated,id,version) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1) RETURNING id',...fields,id)]
    // changes() limits photo changes to a successful write of this record in the same transaction.
    if(p.removePhoto)commands.push(stmt('DELETE FROM portraits WHERE student=? AND changes()=1',id))
    else if(p.jpeg){
      valid(p.consent===true&&typeof p.jpeg==='string'&&p.jpeg.length<160000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(p.jpeg),'Select a photo and confirm consent.')
      valid(alumni||vector(p.vector),'Enrol a clear photo with one face.')
      commands.push(stmt('INSERT INTO portraits(student,jpeg,vector,consent) SELECT ?,?,?,? WHERE changes()=1 ON CONFLICT(student) DO UPDATE SET jpeg=excluded.jpeg, vector=excluded.vector,consent=excluded.consent',id,p.jpeg,alumni?null:JSON.stringify(p.vector),now))
    } else if(alumni)commands.push(stmt('UPDATE portraits SET vector=NULL WHERE student=? AND changes()=1',id))
    const result=await db.batch(commands)
    check(result[0].results.length===1,'Record changed. Reopen it before saving.',409)
    return {id}
  }
  if(op==='issue'||op==='return'){
    check(manager)
    const id=clean(p.id)
    if(op==='issue'){
      valid(day(p.due)>=today(now),'Select a due date today or later.')
      const book=key(p.book)
      const result=await run("INSERT INTO loans(id,student,title,book,issued,due) SELECT ?,id,?,?,?,? FROM students WHERE id=? AND state='Active' AND NOT EXISTS(SELECT 1 FROM loans WHERE book=? AND returned IS NULL)",uuid(),clean(p.title,150),book,today(now),p.due,id,book)
      valid(result.meta.changes,'Book already on loan or student inactive.')
    }else await run('UPDATE loans SET returned=? WHERE student=? AND id=? AND returned IS NULL',today(now),id,clean(p.loan))
    return {}
  }
  if(op==='schedule'){
    check(manager||teacher)
    const [dept,batch,section]=cohort(p), room=key(p.room,60)
    check(manager||dept===scope)
    const {start,end}=p
    valid(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&end>now&&end-start>2*windowMs&&end-start<=8*3600000,'Choose a class between 21 minutes and 8 hours with a future end time.')
    const result=await run('INSERT INTO sessions(id,subject,dept,batch,section,room,start,end) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM sessions WHERE (room=? OR (dept=? AND batch=? AND section=?)) AND start<? AND end>?)',uuid(),clean(p.subject),dept,batch,section,room,start,end,room,dept,batch,section,end,start)
    valid(result.meta.changes,'This room or class already has a session at that time.')
    return {}
  }
  if(op==='sessions'){
    check(manager||station||teacher)
    const data=await rows('SELECT * FROM sessions WHERE end>=?'+(manager?'':station?' AND room=?':' AND dept=?')+' ORDER BY start LIMIT 100',now-windowMs,...(manager?[]:[scope]))
    return {sessions:data.map(s=>({...s,phase:phase(s,now)})),now}
  }
  if(op==='roster'){
    check(manager||teacher)
    const s=await one('SELECT * FROM sessions WHERE id=?',clean(p.session))
    check(s&&(manager||s.dept===scope))
    return rows("SELECT name,reg,entry,exit FROM students s LEFT JOIN attendance a ON a.student=s.id AND a.session=? WHERE (dept=? AND batch=? AND section=? AND state='Active') OR entry IS NOT NULL ORDER BY name",s.id,s.dept,s.batch,s.section)
  }
  if(op==='tap'||op==='verify'){
    check(manager||station)
    let pending=null
    if(op==='verify'){
      pending=await one('DELETE FROM challenges WHERE actor=? AND token=? RETURNING *',actor,clean(p.token))
      check(pending&&pending.expires>=now,'Verification expired. Tap the card again.',409)
    }
    const s=await one('SELECT * FROM sessions WHERE id=?',pending?.session||clean(p.session))
    check(s&&(manager||s.room===scope),'This reader is not assigned to the room.')
    const action=phase(s,now)
    check(action&&(!pending||pending.action===action),'Outside the 10-minute entry or exit window.',409)
    const student=await one('SELECT id,version,dept,section,batch,state,vector FROM students JOIN portraits ON portraits.student=students.id WHERE '+(pending?'students.id=?':'card=?'),pending?.student||await cardId(p.serial))
    check(student?.state==='Active'&&student.vector&&(!pending||student.version===pending.version),'Card or face enrolment unavailable. Contact the office.')
    check(student.dept===s.dept&&student.batch===s.batch&&student.section===s.section,'This card is not enrolled in this class.')
    const r=await one('SELECT entry,exit FROM attendance WHERE student=? AND session=?',student.id,s.id)
    check(action==='Entry'?!r:r&&!r.exit,r?'Tap already recorded.':'No verified entry for this class.',409)
    if(!pending){
      const token=uuid()
      await run('INSERT OR REPLACE INTO challenges(actor,token,student,version,session,action,expires) VALUES(?,?,?,?,?,?,?)',actor,token,student.id,student.version,s.id,action,now+60000)
      return {token,action}
    }
    const reference=JSON.parse(student.vector)
    check(match(reference,p.first)&&match(reference,p.last)&&match(p.first,p.last)&&p.first.some((v,i)=>v!==p.last[i])&&p.blink===true,'Face check failed. No tap recorded. Retry in good light.')
    const res=action==='Entry'?
      await run("INSERT OR IGNORE INTO attendance(id,student,session,entry) SELECT ?,id,?,? FROM students WHERE id=? AND version=? AND state='Active'",uuid(),s.id,now,student.id,student.version):
      await run("UPDATE attendance SET exit=? WHERE session=? AND student=? AND exit IS NULL AND EXISTS (SELECT 1 FROM students WHERE id=? AND version=? AND state='Active')",now,s.id,student.id,student.id,student.version)
    check(res.meta.changes===1,'Record changed or duplicate tap. Please retry.',409)
    return {action,present:action==='Exit'}
  }
  throw new RegistryError('Unknown request.')
}
