'use client'
import {useState,useEffect,useRef, useCallback, type ReactNode, type FormEvent} from 'react'
import { UsersRound, GraduationCap, UserRoundCheck, FlaskConical, Search, QrCode, UserRoundPlus, Plus, X, IdCard, ScanFace, LogOut, CalendarDays, Pencil, ChevronRight, ChevronLeft, CircleAlert, Nfc, BadgeCheck, LockKeyhole, UserRound, Download, RefreshCw, DoorOpen, CalendarPlus, ScanLine, ContactRound, LoaderCircle, FileSearch, CircleCheck, ShieldUser, ImagePlus, Contact } from 'lucide-react'
import {scan,portrait,verifyCamera,engine} from './reader'

type Row = Record<string,any>
const money=(v:number)=>'₹'+Number(v||0).toLocaleString('en-IN')
const tz='Asia/Kolkata'
const day=(d=Date.now())=>new Date(d+19800000).toISOString().slice(0,10)
const date=(d:number)=>new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:tz})
const clock=(d:number)=>new Date(d).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',timeZone:tz})
const error=(e:unknown)=>e instanceof Error?e.message:'Please try again.'
const initials=(n:string)=>n.trim().split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase()
async function api(op:string,data:Row={}){
  const r=await fetch('/api/registry',{method:'POST',headers:{'Content-Type':'application/json','X-Campus':'portal'},body:JSON.stringify({op,data}),cache:'no-store'})
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Please reopen CampusPass and sign in.')
  const result:any=await r.json()
  if(!r.ok)throw Error(result.error||'Could not connect to student records.')
  return result
}
async function session(action: string, data: Row = {}) {
  const response = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Campus': 'portal' },
    body: JSON.stringify({ action, ...data }),
  })
  if (!response.ok) {
    const result = await response.json() as { error?: string }
    throw Error(result.error || 'Could not update your session.')
  }
  window.location.reload()
}
function SignIn() {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    const values = formData(event)
    setFailure('')
    setBusy(true)
    try { await session('login', values) }
    catch (cause) { setFailure(error(cause)); setBusy(false) }
  }
  return <section className="surface pad" style={{maxWidth:420,margin:'3rem auto'}}>
    <h1>Sign in to CampusPass</h1>
    <form className="stack space" onSubmit={submit}>
      <Label name="email" label="Email" type="email" max={180} autoComplete="username" required/>
      <Label name="password" label="Password" type="password" max={256} autoComplete="current-password" required/>
      <Notice>{failure}</Notice>
      <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </section>
}
function Notice({children,good=false}:{children:ReactNode,good?:boolean}){
  return children?<div role="status" className={'notice '+(good?'good':'')}>{good?<CircleCheck/>:<CircleAlert/>}<span>{children}</span></div>:null
}
function Busy(){return <div className="loading"><LoaderCircle className="spin"/> Loading records…</div>}
function Modal({title,close,children,large=false}:{title:string,close:()=>void,children:ReactNode,large?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
  return <dialog className={large?'big':''} ref={ref} onCancel={e=>{e.preventDefault(); close()}} aria-label={title}>
    <div className="dialogtitle line"><h2>{title}</h2><button type="button" className="square" aria-label="Close" onClick={close}><X/></button></div>
    <div className="inside">{children}</div>
  </dialog>
}
function Label({name,label,required=false,type='text',value,placeholder,max=90,...rest}:any){
  return <label>{label}{required?' *':''}<input name={name} type={type} required={required} defaultValue={value??''} placeholder={placeholder} maxLength={max} {...rest}/></label>
}
const formData=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget)) as Row}
function Chip({children,tone='purple'}:{children:ReactNode,tone?:string}){return <span className={'chip '+tone}>{children}</span>}
function Status({state}:{state:string}){return <Chip tone={state==='Active'||state==='Present'||state==='Returned'?'green':state==='Alumni'?'purple':state==='Missed exit'||state==='Overdue'?'orange':'blue'}>{state}</Chip>}

export default function Portal(){
 const [user,setUser]=useState<Row|null>(null),[err,setErr]=useState(''),[tab,setTab]=useState('Students')
 const [panel,setPanel]=useState(''),[record,setRecord]=useState<Row|null>(null),[editing,setEditing]=useState(false),[revision,setRevision]=useState(0)
 const [toast,setToast]=useState(''),timer=useRef<any>(null)
 const notify=(s:string)=>{setToast(s);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),3800)}
 useEffect(()=>{api('me').then(me=>{setUser(me);if(me.role==='Reader')setTab('Attendance');if(me.role==='Student')setTab('My dashboard')}).catch(e=>setErr(error(e)))},[])
 const manager=['Admin','Principal'].includes(user?.role),staff=manager||user?.role==='Teacher'
 const tabs:[string,any][]=[]
 if(staff)tabs.push(['Students',UsersRound])
 if(user?.role==='Student')tabs.push(['My dashboard',IdCard])
 if(staff||user?.role==='Reader')tabs.push(['Attendance',ScanLine])
 if(user?.role==='Admin')tabs.push(['Access',ShieldUser])
 async function signOut(){try{await session('logout')}catch(cause){setErr(error(cause));setPanel('')}}
 function navigate(t:string){setTab(t);setEditing(false);setRecord(null);setErr('');window.scrollTo(0,0)}
 const load=useCallback(async(id:string)=>{try{setErr('');const data=await api('profile',{id});setRecord(data)}catch(e){setErr(error(e))}},[])
 useEffect(()=>{if(user?.role==='Student')void load(user.id)},[user,load,revision])
 const open=async(id:string)=>{await load(id);window.scrollTo(0,0)}
 const saved=async(id:string)=>{setEditing(false);setRevision(v=>v+1);await open(id);notify('Student record saved')}
 return <>
  <header><div className="container bar">
   <a className="brand" href="/"><img src="/favicon.svg" width="41" height="41" alt=""/>CampusPass</a>
   <nav>{tabs.map(([t,Icon])=><button key={t} onClick={()=>navigate(t)} aria-current={t===tab?'page':undefined}><Icon/>{t}</button>)}
   <a href="/demo/index.html"><FlaskConical/>Simulator</a></nav>
   <div className="tools"><button aria-label="Portal QR code" title="Portal QR code" onClick={()=>setPanel('QR')} className="square"><QrCode/></button>
   {user&&<button className="account" onClick={()=>setPanel('Account')}><span className="avatar">{user.email[0].toUpperCase()}</span><span>{user.role==='Unlinked'?'Account':user.role}</span></button>}</div>
  </div></header>
  <main className="container">
    {!user&&err==='Sign in to open CampusPass.'&&<SignIn/>}
    {err&&err!=='Sign in to open CampusPass.'&&<div className="recover"><Notice>{err}</Notice><button onClick={()=>location.reload()}>Retry</button></div>}
    {!user&&!err&&<Busy/>}
    {user?.role==='Unlinked'&&<div className="surface blank"><LockKeyhole size={38}/><h2>Your account is not linked</h2><p>Ask your college office to link {user.email} to your student record or assign your staff role.</p><button onClick={signOut}>Switch account</button></div>}
    {staff&&tab==='Students'&&<div hidden={!!record}><Directory key={revision} manager={manager} user={user!} open={open} add={()=>setEditing(true)}/></div>}
    {record&&<Profile s={record} manager={manager} student={user?.role==='Student'} back={()=>{setRecord(null);setErr('')}} edit={()=>setEditing(true)} refresh={()=>load(record.id)} notify={notify}/>}
    {tab==='My dashboard'&&!record&&!err&&<Busy/>}
    {tab==='Attendance'&&user&&<Attendance me={user} manager={manager}/>}
    {tab==='Access'&&user?.role==='Admin'&&<Access/>}
  </main>
  <footer className="container line"><span><LockKeyhole/> Private portal</span><a href="/demo/index.html">Try the simulator</a></footer>
  {editing&&manager&&<Editor record={record||{}} close={()=>setEditing(false)} saved={saved}/>}
  {panel==='QR'&&<Modal title="Student portal QR" close={()=>setPanel('')}><div className="qr"><img src="/portal.svg" alt="Scan to open CampusPass sign-in"/><h3>Scan to open CampusPass</h3><p>Sign in with the account linked to your record. The QR code contains only the portal address.</p><a className="btn primary" download="CampusPass-QR.svg" href="/portal.svg"><Download/>Save QR code</a></div></Modal>}
  {panel==='Account'&&<Modal title="Your account" close={()=>setPanel('')}><p>{user?.email}</p><h3 className="space">{user?.role} {user?.scope&&' · '+user.scope}</h3><button className="space" onClick={signOut}><LogOut/>Sign out</button></Modal>}
  {toast&&<div className="toast" role="status"><CircleCheck/>{toast}</div>}
 </>
}

function Directory({user,manager,open,add}:any){
 const [q,setQ]=useState(''),[state,setState]=useState('All'),[offset,setOffset]=useState(0)
 const [result,setResult]=useState<Row|null>(null),[err,setErr]=useState(''),[retry,setRetry]=useState(0)
 useEffect(()=>{let active=true;const t=setTimeout(()=>{api('list',{q,state,offset}).then(r=>{if(active){setResult(r);setErr('')}}).catch(e=>{if(active)setErr(error(e))})},q?210:0)
 return ()=>{clearTimeout(t);active=false}},[q,state,offset,retry])
 const counts=result?.totals
 return <>
 <div className="line title"><div><h1>Student records</h1><p>{user.scope?user.scope+' department · ':''}Find current students and alumni in one directory.</p></div>
 {manager&&<button className="primary" onClick={add}><UserRoundPlus/>Add student</button>}</div>
 <div className="stats">
 {([['All','Total students',counts?.total,UsersRound,'indigo'],['Active','Active students',counts?.active,UserRoundCheck,'mint'],['Alumni','Alumni',counts?.alumni,GraduationCap,'violet']] as any[]).map(([key,label,count,Icon,tone])=><button key={key} className={'stat '+tone} onClick={()=>{setState(key);setOffset(0)}} aria-pressed={state===key}><span className="tile"><Icon/></span><span>{label}<strong>{count??'–'}</strong></span>
 <svg aria-hidden className="ribbon" viewBox="0 0 150 108" fill="none">{Array.from({length:14},(_,i)=><path key={i} d={'M'+(-10+i*3)+' 122 Q 34 '+(28+i*6)+' 88 '+(39+i*5)+' T 171 '+(i*4-12)} stroke="currentColor" strokeWidth="1.2"/>)}</svg></button>)}
 </div>
 <section className="surface directory">
 <div className="line filters"><div className="seg">{['All','Active','Alumni'].map(t=><button key={t} aria-pressed={t===state} onClick={()=>{setState(t);setOffset(0)}}>{t==='All'?'All students':t}</button>)}</div>
 <label className="search"><Search/><input type="search" placeholder="Search name, register no. or batch" aria-label="Search students" maxLength={120} value={q} onChange={e=>{setQ(e.target.value);setOffset(0)}}/></label></div>
 {err?<div className="pad"><Notice>{err}</Notice><button onClick={()=>setRetry(retry+1)}>Retry</button></div>:!result?<Busy/>:result.list.length?<><div className="tablebox"><table><thead><tr>{['Student','Department','Batch','Status','NFC & face',''].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
 {result.list.map((p:Row)=><tr key={p.id} onClick={()=>open(p.id)}><td><button className="person"><span className="avatar">{initials(p.name)}</span><span>{p.name}<small>{p.reg}</small></span></button></td>
 <td data-label="Department">{p.dept} · {p.section}</td><td data-label="Batch">{p.batch}</td><td data-label="Status"><Status state={p.state}/> {p.graduated}</td><td data-label="NFC & face">{p.state==='Alumni'?'Inactive':p.enrolled&&p.linked?<span className="positive"><BadgeCheck/>Linked</span>:p.linked?'Photo needed':p.enrolled?'Card needed':'Not linked'}</td><td><ChevronRight/></td></tr>)}
 </tbody></table></div>
 <div className="pager line"><span>{offset+1}–{offset+result.list.length} of {result.count}</span><div className="flex"><button className="square" aria-label="Previous" disabled={!offset} onClick={()=>setOffset(offset-25)}><ChevronLeft/></button><button className="square" aria-label="Next" disabled={offset+25>=result.count} onClick={()=>setOffset(offset+25)}><ChevronRight/></button></div></div></>:
 <div className="blank"><div className="paper"><span/>{q||state!=='All'?<FileSearch/>:<ContactRound/>}</div>
 <h2>{q||state!=='All'?'No matching students':'No student records yet'}</h2>
 <p>{q||state!=='All'?'Try a different name, registration number or batch.':manager?'Add your first student to start tracking attendance, fees and library loans.':'Student records will appear here when the college office adds them.'}</p>
 {q||state!=='All'?<button onClick={()=>{setQ('');setState('All');setOffset(0)}}>Clear filters</button>:manager&&<button className="quiet" onClick={add}><Plus/>Add first student</button>}</div>}
 </section></>
}

function Editor({record:s,close,saved}:any){
 const [state,setState]=useState(s.state||'Active'),[serial,setSerial]=useState(''),[file,setFile]=useState<File|null>(null),[remove,setRemove]=useState(false)
 const [url,setUrl]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(''),[scanning,setScanning]=useState(false)
 const ctrl=useRef<AbortController|null>(null)
 useEffect(()=>()=>ctrl.current?.abort(),[])
 useEffect(()=>{if(file){const u=URL.createObjectURL(file);setUrl(u);return ()=>URL.revokeObjectURL(u)}setUrl('')},[file])
 const alumni=state==='Alumni'
 async function link(){
   if(scanning){ctrl.current?.abort();return}
   const c=new AbortController();ctrl.current=c;setErr('');setScanning(true)
   try{setSerial(await scan(c.signal))}catch(e){if(!c.signal.aborted)setErr(error(e))}finally{setScanning(false)}
 }
 async function submit(e:FormEvent<HTMLFormElement>){
   const p=formData(e)
   setErr('');setBusy(file?'Checking photo…':'Saving…')
   try{
     const data=file&&!remove?await portrait(file,alumni):{}
     setBusy('Saving…')
     const r=await api('save',{...p,id:s.id,version:s.version,state,serial,unlink:p.unlink==='on',consent:p.consent==='on',removePhoto:remove,...data})
     await saved(r.id)
   }catch(e){setErr(error(e))}finally{setBusy('')}
 }
 const input=(name:string,label:string,req=false,extra:Row={})=><Label name={name} label={label} value={s[name]} required={req} {...extra}/>
 return <Modal title={s.id?'Edit student':'Add student'} close={()=>{if(!busy)close()}} large>
 <form onSubmit={submit}><fieldset disabled={!!busy}>
 <h3>Student details</h3>
 <div className="grid2">
 {input('name','Full name',true,{max:100})}{input('reg','Register number',true,{max:45})}
 {input('admission','Admission number',false,{max:45})}{input('email','Student sign-in email',false,{type:'email',max:180})}
 {input('phone','Phone',false,{type:'tel'})}{input('dob','Date of birth',false,{type:'date'})}
 {input('guardian','Guardian')}{input('emergency','Emergency phone',false,{type:'tel'})}
 <label className="full">Address<textarea name="address" rows={2} maxLength={350} defaultValue={s.address}/></label>
 </div>
 <h3 className="divide">Academic record</h3><div className="grid2">
 {input('university','University')}{input('course','Programme',true,{placeholder:'B.Tech'})}
 {input('dept','Department',true,{placeholder:'CSE',max:60})}{input('batch','Batch',true,{placeholder:'2023-2027',max:25})}
 {input('section','Section',true,{placeholder:'A',max:16})}{input('semester','Semester')}{input('roll','Roll number')}
 <label>Status<select value={state} onChange={e=>setState(e.target.value)}><option>Active</option><option>Alumni</option></select></label>
 {alumni&&input('graduated','Graduation year',true,{placeholder:'2026',max:4})}
 </div>
 {alumni&&<p className="hint">Graduation keeps the student record and any profile photo. It unlinks the card and removes the face template. Re-enrol both if the student returns.</p>}
 <h3 className="divide">Fees</h3><div className="grid2">{input('fees','Total fees (₹)',false,{type:'number',min:0,placeholder:'0'})}{input('paid','Amount paid (₹)',false,{type:'number',min:0,placeholder:'0'})}</div>
 <h3 className="divide">{alumni?'Profile photo':'Photo & NFC card'}</h3>
 <div className="photoedit">{!remove&&(url||s.photo)?<img alt="Student preview" src={url||s.photo}/>:<span className="tile"><UserRound/></span>}
 <div><label className="btn upload"><ImagePlus/>{file?'Change photo':'Choose photo'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{setFile(e.target.files?.[0]||null);setRemove(false)}}/></label>
 {(file||s.photo)&&<button className="text" type="button" onClick={()=>{setFile(null);setRemove(!remove)}}>{remove?'Restore':'Remove'}</button>}
 <small>{alumni?'Use a JPG, PNG or WebP.':'Choose a well-lit portrait facing the camera. You can enrol later.'}</small></div></div>
 {file&&<label className="check"><input type="checkbox" required name="consent"/>I have permission to store this portrait{!alumni?' and use it for one-to-one face verification at attendance taps':''}.</label>}
 {!alumni&&<><div className="cardlink"><button type="button" onClick={link}><Nfc/>{scanning?'Cancel scan':s.linked||serial?'Replace card':'Scan NFC card'}</button><span>{scanning?'Hold the card near the phone.':serial?'New card scanned':s.linked?'Card linked':'Optional until attendance starts'}</span></div>
 {(s.linked||serial)&&<label className="check"><input type="checkbox" name="unlink"/>Unlink the card on save</label>}</>}
 </fieldset>
 <div className="actions"><Notice>{err}</Notice><div className="line"><small>* Required fields</small><div className="flex"><button type="button" disabled={!!busy} onClick={close}>Cancel</button><button className="primary" disabled={!!busy||scanning}>{busy||'Save student'}</button></div></div></div>
 </form></Modal>
}

function Profile({s,back,edit,student,manager,refresh,notify}:any){
 const [tab,setTab]=useState('Details'),[issue,setIssue]=useState(false),[err,setErr]=useState(''),[pending,setPending]=useState(false)
 const tabs=['Details','Attendance',...('fees' in s?['Fees','Library']:[])]
 const details=[['Register number',s.reg],['Admission number',s.admission],['University',s.university],['Programme',s.course],['Department',s.dept],['Batch',s.batch],['Section',s.section],['Semester',s.semester],['Roll number',s.roll],['Graduation year',s.graduated]]
 const contacts=[['Sign-in email',s.email],['Phone',s.phone],...('fees' in s?[['Date of birth',s.dob],['Address',s.address],['Guardian',s.guardian],['Emergency contact',s.emergency]]:[])]
 const fields=(title:string,fields:any[])=><section className="surface pad"><h3>{title}</h3><dl>{fields.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'—'}</dd></div>)}</dl></section>
 async function loan(op:string,p:Row){
   setErr('');setPending(true)
   try{await api(op,{...p,id:s.id});setIssue(false);await refresh();notify(op==='issue'?'Book issued':'Book returned')}catch(e){setErr(error(e))}finally{setPending(false)}
 }
 return <>
  <div className="line title"><div>{!student&&<button className="text" onClick={back}><ChevronLeft/>Student records</button>}<h1>{student?'My dashboard':'Student profile'}</h1></div>
  {manager&&<button onClick={edit} className="primary"><Pencil/>Edit student</button>}{student&&<button onClick={refresh}><RefreshCw/>Refresh</button>}</div>
  <section className="surface pad identity"><div className="portrait">{s.photo?<img src={s.photo} alt="Student"/>:initials(s.name)}</div><div><h2>{s.name}</h2><p>{s.reg} · {s.dept} · {s.batch}</p><Status state={s.state}/></div>
  <div className="checks"><span><Nfc/>{s.linked?'Card linked':'No active card'}</span><span><ScanFace/>{s.enrolled?'Face enrolled':'Face not enrolled'}</span></div></section>
  <div className="seg profiletabs">{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);setErr('')}}>{t}</button>)}</div>
  {tab==='Details'&&<div className="grid2 profilegrid">{fields('Academic details',details)}{fields('Contact & personal details',contacts)}</div>}
  {tab==='Fees'&&<section className="surface pad"><h2>Fees</h2><dl>{[['Total fees',s.fees],['Paid',s.paid],['Balance due',s.fees-s.paid]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{money(v)}</dd></div>)}</dl></section>}
  {tab==='Attendance'&&<section className="surface pad"><div className="line"><h2>Attendance history</h2><Chip tone="green">{s.attendance.filter((a:Row)=>a.exit).length} present</Chip></div>
  {!s.attendance.length&&<p className="space">No verified entries yet.</p>}{s.attendance.map((a:Row)=><div key={a.start+a.subject} className="listrow line"><div><b>{a.subject}</b><small>{date(a.start)} · {a.room}</small><small>Entry {clock(a.entry)} · Exit {a.exit?clock(a.exit):'—'}</small></div><Status state={a.exit?'Present':s.now>a.end+600000?'Missed exit':'Awaiting exit'}/></div>)}</section>}
  {tab==='Library'&&<section className="surface pad"><div className="line"><h2>Library loans</h2>{manager&&s.state==='Active'&&<button onClick={()=>{setIssue(true);setErr('')}}><Plus/>Issue book</button>}</div>
   {!issue&&<Notice>{err}</Notice>}{!s.loans.length&&<p className="space">No library loans yet.</p>}
   {s.loans.map((l:Row)=><div key={l.id} className="listrow line"><div><b>{l.title}</b><small>{l.book} · Issued {l.issued}</small><small>{l.returned?'Returned '+l.returned:'Due '+l.due}</small></div><div className="flex"><Status state={l.returned?'Returned':l.due<day(s.now)?'Overdue':'On loan'}/>{manager&&!l.returned&&<button disabled={pending} onClick={()=>loan('return',{loan:l.id})}>Return</button>}</div></div>)}
   {issue&&<Modal title="Issue a book" close={()=>setIssue(false)}><form className="stack" onSubmit={e=>loan('issue',formData(e))}><Label name="book" label="Book ID" required/><Label name="title" label="Title" required/><Label name="due" label="Due date" type="date" min={day(s.now)} required/><Notice>{err}</Notice><button className="primary" disabled={pending}>Issue book</button></form></Modal>}
  </section>}
 </>
}

function Access(){
 const [roles,setRoles]=useState<Row[]>([]),[err,setErr]=useState(''),[type,setType]=useState('Teacher'),[busy,setBusy]=useState(false),[ok,setOk]=useState('')
 async function refresh(){try{setRoles(await api('roles'))}catch(e){setErr(error(e))}}
 useEffect(()=>{void refresh()},[])
 async function change(op:string,p:Row){
   setBusy(true);setErr('');setOk('')
   try{await api(op,p);await refresh();setOk(op==='revoke'?'Staff access removed.':'Role saved for '+p.email+'.')}catch(e){setErr(error(e))}finally{setBusy(false)}
 }
 return <>
 <div className="title"><h1>Account access</h1><p>Manage staff and classroom reader permissions.</p></div>
 <div className="grid2 profilegrid"><section className="surface pad"><h2>Assign a role</h2>
 <form className="stack space" onSubmit={e=>change('setRole',{...formData(e),role:type})}>
 <Label type="email" name="email" label="Sign-in email" required max={180}/>
 <label>Role<select value={type} onChange={e=>setType(e.target.value)}><option>Teacher</option><option>Principal</option><option>Reader</option></select></label>
 {type!=='Principal'&&<Label key={type} name="scope" label={type==='Teacher'?'Department':'Assigned room'} required max={60}/>}
 <small>{type==='Teacher'?'Search this department’s records, schedule classes and review attendance. Fee and guardian data are hidden.':type==='Principal'?'View and manage all records, fees, loans and attendance. Only the owner can assign roles.':'Run the NFC and camera station in one room. No directory or student profiles.'}</small>
 <button className="primary" disabled={busy}>Save role</button><Notice>{err}</Notice><Notice good>{ok}</Notice></form></section>
 <div className="stack"><section className="surface pad"><h2>Staff & readers</h2>
 {!roles.length&&<p className="space">Only the site owner has administrative access.</p>}
 {roles.map(r=><div className="line listrow" key={r.email}><span>{r.email}<small>{r.role} · {r.scope||'All departments'}</small></span><button disabled={busy} onClick={()=>change('revoke',{email:r.email})}>Remove</button></div>)}</section>
 <section className="surface pad"><h3>Student sign-in</h3><p className="space">Enter each student’s sign-in email in their record. They can only open their own dashboard.</p><p className="hint">This site is private. Grant viewing access separately in site sharing before distributing the QR. An app role alone cannot open the site.</p></section></div></div></>
}

function Attendance({me,manager}:any){
 const [result,setResult]=useState<Row|null>(null),[err,setErr]=useState(''),[selected,setSelected]=useState<Row|null>(null),[roster,setRoster]=useState<Row[]|null>(null),[newClass,setNewClass]=useState(false),[formErr,setFormErr]=useState(''),[busy,setBusy]=useState(false)
 const station=me.role==='Reader'
 const refresh=useCallback(async()=>{try{setResult(await api('sessions'));setErr('')}catch(e){setErr(error(e))}},[])
 useEffect(()=>{void refresh();const i=setInterval(refresh,30000);return()=>clearInterval(i)},[refresh])
 async function schedule(e:FormEvent<HTMLFormElement>){
  const p=formData(e),time=(h:string)=>Date.parse(p.date+'T'+h+':00+05:30')
  setBusy(true);setFormErr('')
  try{await api('schedule',{...p,start:time(p.start),end:time(p.end)});setNewClass(false);await refresh()}catch(e){setFormErr(error(e))}finally{setBusy(false)}
 }
 async function showRoster(s:Row){try{setRoster(await api('roster',{session:s.id}));setSelected(s)}catch(e){setErr(error(e))}}
 return <>
 <div className="line title"><div><h1>Attendance</h1><p>{station?me.scope+' · ':''}Classroom sessions in Indian Standard Time</p></div>
 {!station&&<button className="primary" onClick={()=>{setFormErr('');setNewClass(true)}}><CalendarPlus/>Schedule class</button>}</div>
 <Notice>{err}</Notice>
 <div className="split"><section className="surface pad"><div className="line"><h2>Current & upcoming classes</h2><button className="square" aria-label="Refresh sessions" onClick={refresh}><RefreshCw/></button></div>
 {!result&&!err&&<Busy/>}{result?.sessions.length===0&&<div className="blank"><div className="paper"><span/><CalendarDays/></div><h2>No classes scheduled</h2><p>{station?'No upcoming sessions for this room.':'Set a class time, room and student group to start taking attendance.'}</p></div>}
 {result?.sessions.map((s:Row)=><div key={s.id} className="listrow"><div className="line"><h3>{s.subject}</h3><Chip tone={s.phase?'green':'blue'}>{s.phase?s.phase+' open':result.now<s.start?'Upcoming':'In class'}</Chip></div>
 <p>{s.dept} · {s.batch} · {s.section} · {s.room}</p><small>{date(s.start)} · {clock(s.start)} – {clock(s.end)}</small>
 <div className="flex space">{(manager||station)&&<button className="primary" disabled={!s.phase} onClick={()=>{setRoster(null);setSelected(s)}}><ScanLine/>Open reader</button>}
 {!station&&<button onClick={()=>showRoster(s)}>Class list</button>}</div></div>)}</section>
 <aside className="surface pad"><img className="reader" src="/demo/reader.svg" alt="NFC reader"/><h2>Card & face verification</h2>
 <div className="step"><Nfc/><p>Tap the enrolled NFC card in the assigned room within 10 minutes of class start.</p></div>
 <div className="step"><ScanFace/><p>Look into the camera and follow the blink prompt. Only the face linked to the card is compared.</p></div>
 <div className="step"><DoorOpen/><p>Repeat within 10 minutes of class end. Both checks must pass for attendance.</p></div>
 <p className="hint">Pilot only. Use a trusted station with Android Chrome, NFC, an NDEF card and a camera. A blink check cannot rule out every spoof. Keep an alternative attendance process available.</p></aside>
 </div>
 {newClass&&<Modal title="Schedule class" close={()=>setNewClass(false)}><form onSubmit={schedule} className="stack">
 <Label name="subject" label="Subject" required/><div className="grid2"><Label name="dept" label="Department" value={me.scope} readOnly={me.role==='Teacher'} required max={60}/><Label name="batch" label="Batch" required max={25}/>
 <Label name="section" label="Section" required max={16}/><Label name="room" label="Room" required max={60}/></div>
 <Label name="date" type="date" label="Class date" required value={day(result?.now)} min={day(result?.now)}/>
 <div className="grid2"><Label name="start" type="time" label="Start (IST)" required/><Label name="end" type="time" label="End (IST)" required/></div>
 <p className="hint">Use the same department, batch and section as the student record. The class must last at least 21 minutes.</p>
 <Notice>{formErr}</Notice><button disabled={busy} className="primary">Save class</button></form></Modal>}
 {selected&&(roster?<Modal title={selected.subject+' · Class list'} close={()=>setSelected(null)}>
 {!roster.length&&<p>No students in this group.</p>}{roster.map(p=><div className="listrow line" key={p.reg}><div><b>{p.name}</b><small>{p.reg}</small></div><Status state={p.exit?'Present':p.entry?'Awaiting exit':'No entry'}/></div>)}</Modal>:<Reader session={selected} close={()=>{setSelected(null);void refresh()}}/>)}
 </>
}

function Reader({session,close}:any){
 const [progress,setProgress]=useState(''),[ok,setOk]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false)
 const video=useRef<HTMLVideoElement>(null),stop=useRef<AbortController|null>(null)
 useEffect(()=>{const hide=()=>{if(document.hidden)stop.current?.abort()};document.addEventListener('visibilitychange',hide);return()=>{stop.current?.abort();document.removeEventListener('visibilitychange',hide)}},[])
 async function start(){
   const controller=new AbortController();stop.current=controller
   const signal=controller.signal
   setErr('');setOk('');setBusy(true);setProgress('Hold your NFC card near the phone.')
   try{
     const serial=await scan(signal)
     if(signal.aborted)return
     setProgress('Checking the card and preparing face verification…')
     const [tap]=await Promise.all([api('tap',{serial,session:session.id}),engine()])
     if(signal.aborted)return
     const frames=await verifyCamera(video.current!,signal,setProgress)
     if(signal.aborted)return
     setProgress('Checking the enrolled face…')
     const result=await api('verify',{token:tap.token,...frames})
     setOk(result.present?'Exit verified. Attendance marked present.':'Entry verified. Exit tap still required.')
   }catch(e){setErr(signal.aborted?'Scan cancelled.':error(e))}finally{setBusy(false);setProgress('')}
 }
 return <Modal title={session.phase+' verification'} close={close}>
 <div className="stack readerbox"><h3>{session.subject} · {session.room}</h3>
 <div className="video"><ScanFace size={72}/><video muted playsInline ref={video} hidden={!busy}/></div>
 <p aria-live="polite">{progress||'Tap a linked card and look into the camera. Live frames are discarded after comparison.'}</p>
 <Notice>{err}</Notice><Notice good>{ok}</Notice>
 {busy?<button onClick={()=>stop.current?.abort()}>Cancel scan</button>:<button className="primary" onClick={start}><Nfc/>{ok?'Scan next card':'Start NFC scan'}</button>}</div>
 </Modal>
}
