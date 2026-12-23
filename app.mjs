import {students,classes,books,date,time,windowText,identityLabels,configure,selected,key,status,tap,setClock,run,restart,initial,loanStatus,outstanding,issue,giveBack} from './model.mjs'
import {icon as I,face,logo,pattern} from './art.mjs'
const q=s=>document.querySelector(s)
const dialog=q('#dialog'), app=q('#app'), storageKey='campus-pass.face-demo.2'
const pages={simulator:'Simulator',attendance:'Attendance',students:'Students',library:'Library',architecture:'Architecture'}
const tones={'Present':'green','Awaiting exit':'blue','Missed exit':'amber','Flagged':'red','Paid':'green','Partial':'amber','Pending':'red','Overdue':'red','On loan':'blue','Returned':'green'}
const scenarios=[['valid','Valid attendance','green'],['missed','Missed exit','amber'],['duplicate','Duplicate tap','blue'],['proxy','Suspected proxy','red']]
let db,local=true
try{ db=JSON.parse(localStorage.getItem(storageKey)) }catch{local=false}
if(!db?.records)db=initial()
let page, filterClass=db.cid, loanFilter='All', showAll=false, feeFilter='All', query='', loanQuery='',toastTimer
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(db))}catch{local=false}}
const money=n=>'₹'+n.toLocaleString('en-IN')
const badge=(label,tone=tones[label]||'grey')=>`<span class="badge ${tone}">${label}</span>`
const btn=(action,label,cls='btn',extra='')=>`<button type="button" class="${cls}" data-action="${action}" ${extra}>${label}</button>`
const down=I('down',16)
const bookIcon=(name,tone='blue')=>`<span class="tile ${tone}">${I(name,22)}</span>`
const who=(p,sub=false)=>`<span class="who">${face(p.i)}<span>${p.name}${sub?`<small>${p.id} · CSE ${p.section}</small>`:''}</span></span>`
function toast(text){
  clearTimeout(toastTimer); q('#toast').textContent=text; q('#toast').hidden=false
  toastTimer=setTimeout(()=>q('#toast').hidden=true,3700)
}
function modal(title,html,big=false){
  dialog.className=big?'wide':''
  dialog.innerHTML=`<div class="modal-head"><h2 id="modal-title">${title}</h2>${btn('close',I('x'),'square','aria-label="Close dialog"')}</div><div class="modal-body">${html}</div>`
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function head(title,extra='',subtitle=''){
  return `<section class="heading"><div><h1>${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div><div class="align">${extra}</div></section>`
}
function courseLabel(c,section=false){
  return `<span class="who">${bookIcon('library')}<span>${c.name}<small>${time(c.start)} – ${time(c.end)} <b>·</b> ${c.room}${section?' · CSE '+c.section:''}</small></span></span>`
}
function render(){
  page=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'simulator'
  document.title='CampusPass · '+(page==='simulator'?'Attendance simulator':pages[page])
  q('#nav').innerHTML=`<div class="wrap navbar"><a href="https://campuspass-nfc-lab-27.eagerdeck256.chatgpt.site/" title="Return to the student portal" class="logo">${logo}CampusPass</a>
    <nav aria-label="Main">${Object.entries(pages).map(([k,v])=>`<a href="#${k}" ${k===page?'aria-current="page"':''}>${I(k,19)}${v}</a>`).join('')}</nav>
    <div class="tools"><span class="mode">${I('flask',16)}<a href="https://campuspass-nfc-lab-27.eagerdeck256.chatgpt.site/">Student Portal</a></span>${btn('guide',I('help',22),'square','aria-label="Quick guide" title="Quick guide"')}</div></div>`
  app.innerHTML=({simulator,attendance,students:directory,library,architecture})[page]()
  q('#foot').innerHTML=`<span>${I('lock',16)} <a href="https://campuspass-nfc-lab-27.eagerdeck256.chatgpt.site/">Return to portal</a> · Fictional data only · ${local?'Saved in this browser':'Session only'}</span>${btn('guide','Quick guide','link')}`
  if(page==='students')q('#student-search').value=query
  if(page==='library')q('#loan-search').value=loanQuery
}
function go(p){
  if(dialog.open)dialog.close()
  if(page!==p)location.hash=p
  else{render(); window.scrollTo(0,0)}
}
function card(p){
  return `<div class="pass">
    ${pattern()}
    <div class="pass-top"><span>${I('university',23)}Northfield Institute</span>${I('nfc',29)}</div>
    <div class="pass-person">${face(p.i)}<div><strong>${p.name}</strong><span>B.Tech · Computer Science</span><span>Semester 6 · Section ${p.section}</span></div></div>
    <div class="pass-bottom"><span>${p.id}</span><div class="barcode"></div></div>
  </div>`
}
function reader(){
  const r=selected(db), e=db.result, pending=r.entry!=null&&r.exit==null&&!r.closed
  const label=e?(e.code==='entry'?'Awaiting exit':e.code==='present'?'Present':e.code==='proxy'?'Flagged':e.code==='duplicate'?'Ignored':e.code==='missed'?'Incomplete':'Tap blocked'):'Ready to scan'
  const previous=!e&&(r.entry!=null||r.flag)
  return `<section class="panel scanner" id="scanner">
    <div class="row"><h2>NFC reader</h2>${previous?'<div class="align">'+btn('restart','New run','link')+badge(status(r))+'</div>':badge('<i></i>'+label,e?e.tone:'green')}</div>
    <div class="stage ${e?'hasResult':''}">
    ${e?`<div class="outcome">
       <span class="tile ${e.tone}">${I(({proxy:'proxy',duplicate:'duplicate',missed:'missed',entry:'entry',present:'valid'})[e.code]||'info',25)}</span>
       <strong>${e.title}</strong><p>${e.detail}</p>
       <div class="minirow">${btn('detail:'+e.id,'View checks','link')}${btn('restart',I('reset',15)+' New run','link muted')}</div>
     </div>`:'<img src="reader.svg" alt="Simulated contactless card reader" draggable="false">'}
    </div>
    <div class="controls">
      ${btn('clock',I('clock',18)+time(db.clock)+down,'setting','title="Set simulated time"')}
      ${btn('room',I('pin',18)+db.room+down,'setting','title="Set reader location"')}
      ${btn('identity',I('face',19)+identityLabels[db.identity]+down,'setting '+(db.identity==='mismatch'?'danger':''),'title="Set simulated identity check"')}
    </div>
    <div class="taps">${btn('tap:Entry',I('entry')+'Tap entry','btn tap '+(pending?'':'primary'))}${btn('tap:Exit',I('exit')+'Tap exit','btn tap '+(pending?'primary':''))}</div>
    </section>`
}
function simulator(){
  const p=students[db.sid],c=classes[db.cid]
  return head('Attendance simulator',`<span class="stamp">${I('calendar',18)}Mon, 11 Jan 2027</span>${btn('reset',I('reset',17)+'Reset demo')}`)+
  `<div class="workbench">
    <section class="panel student-card">
      <div class="row"><h2>Student card</h2>${btn('student', 'Change student'+down,'link')}</div>
      ${card(p)}
      <div class="class-choose"><div class="subhead">Scheduled class</div>${btn('class',courseLabel(c)+down,'choose')}</div>
    </section>
    ${reader()}
  </div>
  <section class="quick"><div class="inline-heading"><h2>Quick scenarios</h2>${btn('scenarios',I('info',17),'hint','aria-label="How quick scenarios work" title="Each scenario runs a fresh simulation"')}</div>
    <div class="scenario-grid">${scenarios.map(([action,label,tone])=>btn('run:'+action,bookIcon(action,tone)+'<span>'+label+'</span>'+I('play',18),'scenario panel')).join('')}</div>
  </section>
  <section class="panel activity"><div class="row"><h2>${showAll?'All activity ('+db.events.length+')':'Activity log'}</h2>${btn('history',I('log',18)+(showAll?'Recent activity':'View all activity'),'link')}</div>
    ${showAll?'<div class="log-help">Newest action first · Includes replays and blocked attempts. Select an event to inspect the checks.</div>':''}
    ${activity(showAll?db.events:db.events.slice(0,4))}
  </section>`
}
function table(headers,rows,cl=''){
  if(cl!=='events')rows=rows.replace(/<tr[^>]*>.*?<\/tr>/gs,row=>{
    let col=0
    return row.replace(/<td(?=[ >])/g,()=>'<td data-label="'+(headers[col++]||'')+'"')
  })
  return `<div class="table-wrap"><table class="${cl}"><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows||'<tr><td colspan="'+headers.length+'" class="empty">No matching records.</td></tr>'}</tbody></table></div>`
}
function activity(events){
  return table(['Time','Student','Event','Class','Result',''],events.map(e=>`<tr data-action="detail:${e.id}">
    <td>${time(e.time)}</td><td>${who(students[e.s])}</td><td>${e.kind}${e.kind==='Session closed'?'':' tap'}</td>
    <td>${classes[e.c].name}</td><td>${badge(e.title,e.tone)}</td><td>${btn('detail:'+e.id,I('right',17),'hint','aria-label="View checks for '+students[e.s].name+' at '+time(e.time)+'"')}</td></tr>`).join(''),'events')
}
function detail(id){
  const e=db.events.find(e=>e.id===id)
  if(!e)return
  const c=classes[e.c]
  modal('Validation details',`<div class="row">${who(students[e.s],true)}${badge(e.title,e.tone)}</div>
    <p>${e.detail.replace('The clock is now set to','The demo clock advanced to')}</p>
    <dl class="facts"><dt>Event</dt><dd>${e.kind} · ${time(e.time)}</dd><dt>Class</dt><dd>${c.name}</dd>
    <dt>Reader</dt><dd>${e.room}</dd><dt>Identity</dt><dd>${identityLabels[e.identity]||'Automatic timeout'}</dd></dl>
    <h3>Checks performed</h3>
    <ul class="checks">${e.checks.map(([a,b])=>`<li><span class="${a==='ok'?'good':a==='no'?'danger':'accent'}">${I(a==='ok'?'valid':a==='no'?'x':'info',18)}</span>${b}</li>`).join('')}</ul>
    <div class="note">${I('info')}<span>NFC identifies the card. The camera would check the holder against their enrolled photo. All checks here are simulated.</span></div>`)
}
function chooseStudent(){
  modal('Choose a student',`<div class="choices">${students.map(p=>btn('setstudent:'+p.i,who(p,true)+(p.i===db.sid?I('check'):''),'option '+(p.i===db.sid?'chosen':''))).join('')}</div>`)
}
function chooseClass(forReport=false){
  const active=forReport?filterClass:db.cid
  modal('Class schedule',`<p class="intro">${date(0,true)} · Simulated day</p><div class="choices">${classes.map(c=>btn((forReport?'filterclass:':'setclass:')+c.i,courseLabel(c,true)+(active===c.i?I('check'):''),'option '+(active===c.i?'chosen':''))).join('')}</div>
    <div class="note">${I('clock')}<span>Each tap must be within 10 minutes of the scheduled start or end. The reader room and student section must also match.</span></div>`)
}
function setting(mode){
  const c=classes[db.cid]
  if(mode==='clock'){
    const hhmm=String(Math.floor(db.clock/60)).padStart(2,'0')+':'+String(db.clock%60).padStart(2,'0')
    modal('Reader time',`<p class="intro">${c.name} · ${date()}</p>
      <div class="choices">${[[c.start,'Class start'],[c.end,'Class end'],[c.end+11,'After exit deadline']].map(([t,name])=>btn('time:'+t,name+'<b>'+time(t)+'</b>','option '+(db.clock===t?'chosen':''))).join('')}</div>
      <form id="clockform"><label for="custom-time">Custom time</label><div class="formrow"><input id="custom-time" type="time" required value="${hhmm}"><button class="btn primary">Set time</button></div></form>
      <p>Entry window · ${windowText(c.start)}<br>Exit window · ${windowText(c.end)}</p>
      <div class="note">${I('info')}<span>Moving past the exit deadline closes a pending attendance record for this student. Start a new run to try again.</span></div>`)
  }else if(mode==='room'){
    modal('Reader location',`<p class="intro">The scheduled room for ${c.name} is <b>${c.room}</b>. Try a different reader to see the room check.</p>
      <div class="choices">${[...new Set(classes.map(x=>x.room))].map(r=>btn('setroom:'+r,I('pin')+'<span>'+r+'</span>'+(r===db.room?I('check'):''),'option '+(r===db.room?'chosen':''))).join('')}</div>`)
  }else{
    modal('Identity verification',`<p class="intro">Simulate the result from a camera. No photo is taken in this demo.</p>
      <div class="choices">${Object.entries(identityLabels).map(([k,v],i)=>btn('setidentity:'+k,bookIcon(i===2?'nfc':'face',['green','red','blue'][i])+'<span>'+v+'<small>'+['The holder matches the enrolled student.','A suspected proxy tap will be blocked.','The card is recognized. The holder is unknown.'][i]+'</small></span>'+(db.identity===k?I('check'):''),'option '+(db.identity===k?'chosen':''))).join('')}</div>
      <div class="note">${I('shield')}<span>Both entry and exit need a match. A mismatch flags a tap automatically, without a teacher. It can also happen if a genuine scan fails.</span></div>`)
  }
}
function guide(){
  modal('Quick guide',`<div class="guide">
    <h3>Try a class</h3><p>Choose a student and a scheduled class. Select <b>Tap entry</b>. The clock moves to the end of class. Select <b>Tap exit</b> to mark the student present.</p>
    <h3>Test the rules</h3><p>Change the clock, room or face result below the reader before tapping. Select <b>View checks</b> to see why the tap passed or failed.</p>
    <h3>Replay a scenario</h3><p>Each quick scenario replaces the current student’s result for that class. The latest 150 events stay in the activity log, newest action first. Each student and class has its own demo clock.</p>
    <h3>Explore the records</h3><p>Use Attendance for the class register, Students for sample fees, and Library to issue and return books. The library has a separate clock.</p>
    <div class="note">${I('lock')}<span>All people and credentials are fictional. No biometric data, hardware or teacher approval is used.</span></div>
    ${btn('architecture','Explore the architecture','btn primary full')}</div>`)
}
function scenarioHelp(){
  modal('Quick scenarios',`<p class="intro">Each button runs a new example for the selected student. It replaces their current class result and keeps the event history. If the section is wrong, a matching class is selected.</p>
    ${scenarios.map(([name,label,t],i)=>`<div class="why">${bookIcon(name,t)}<div><b>${label}</b><p>${['Both taps pass the schedule and identity checks.','The clock passes the exit deadline after entry.','A second entry is ignored. You can still tap exit.','The card is recognized, but a face mismatch blocks entry.'][i]}</p></div></div>`).join('')}`)
}
function stats(items){
  return '<div class="stats">'+items.map(([label,n,t])=>`<div class="panel"><span>${label}</span><strong class="${t||''}">${n}</strong></div>`).join('')+'</div>'
}
function attendance(){
  const c=classes[filterClass], list=students.filter(p=>p.section===c.section)
  const records=list.map(p=>db.records[key(p.i,c.i)]||{})
  const count=s=>records.filter(r=>status(r)===s).length
  return head('Attendance',btn('reportClass',I('calendar',18)+c.name+down),date(0,true)+' · CSE '+c.section+' · '+c.room)+
    stats([['Enrolled',list.length],['Present',count('Present'),'good'],['Awaiting exit',count('Awaiting exit'),'accent'],['Missed exit',count('Missed exit'),'warning']])+
    `<section class="panel list"><div class="row"><h2>Class register</h2>${btn('rules','Session rules '+I('info',16),'link')}</div>
      ${table(['Student','Entry','Exit','Attendance','Identity flag',''],list.map((p,i)=>{
        const r=records[i]
        return `<tr><td>${who(p,true)}</td><td>${time(r.entry)}</td><td>${time(r.exit)}</td><td>${badge(status(r))}</td><td>${r.flag?badge('Suspected proxy','red'):'—'}</td><td>${btn('simulate:'+p.i,'Simulate','link')}</td></tr>`
      }).join(''))}
      <div class="list-foot">Entry · ${windowText(c.start)} &nbsp; / &nbsp; Exit · ${windowText(c.end)}</div></section>
      <p class="support">The register shows the latest run for each student. A blocked tap never grants attendance or changes an accepted timestamp.</p>`
}
const search=(id,placeholder)=>`<label class="search">${I('search',18)}<input id="${id}-search" type="search" placeholder="${placeholder}" aria-label="${placeholder}"></label>`
const filter=(id,opts,current,label)=>`<label class="select"><select id="${id}" aria-label="${label}">${opts.map(([value,text])=>'<option value="'+value+'" '+(value===current?'selected':'')+'>'+text+'</option>').join('')}</select>${down}</label>`
function directory(){
  return head('Student records',btn('studentInfo',I('info',17)+'About these records'),'Fictional student profiles and semester fee balances')+
   `<section class="panel list"><div class="row filters">${search('student','Search by name or ID')}${filter('fees',[['All','All fee statuses'],['Paid','Paid'],['Partial','Partial'],['Pending','Pending']],feeFilter,'Fee status')}</div><div id="directory">${studentRows()}</div></section>`
}
function studentRows(){
  const list=students.filter(p=>(p.name+' '+p.id).toLowerCase().includes(query.trim().toLowerCase())&&(feeFilter==='All'||p.fee===feeFilter))
  return table(['Student','Card ID','Fees paid','Balance','Fee status',''],list.map(p=>`<tr data-action="profile:${p.i}"><td>${who(p,true)}</td><td>${p.tag}</td><td>${money(p.paid)}</td><td>${money(p.balance)}</td><td>${badge(p.fee)}</td><td>${btn('profile:'+p.i,'View record','link')}</td></tr>`).join(''))
}
function profile(s){
  const p=students[s], loans=db.loans.filter(l=>l.s===s&&l.returned==null)
  modal('Student record',`${card(p)}<h3>Semester fees</h3><dl class="facts"><dt>Total fees</dt><dd>${money(42000)}</dd><dt>Paid</dt><dd>${money(p.paid)}</dd><dt>Balance</dt><dd>${money(p.balance)} &nbsp; ${badge(p.fee)}</dd></dl>
    <h3>Attendance · 11 Jan</h3><dl class="facts">${classes.filter(c=>c.section===p.section).map(c=>`<dt>${c.name}</dt><dd>${badge(status(db.records[key(s,c.i)]))}</dd>`).join('')}</dl>
    <h3>Active loans</h3>${loans.length?loans.map(l=>`<div class="row loan-line">${books[l.book].name}${badge(loanStatus(l,db.day))}</div>`).join(''):'<p>No active loans.</p>'}
    ${btn('use:'+s,'Use in simulator','btn primary full')}`)
}
function library(){
  const active=db.loans.filter(l=>l.returned==null)
  return head('Library',btn('libraryClock',I('calendar',18)+date(db.day)+down)+btn('issue',I('plus',18)+'Issue book','btn primary'),'One copy per title · 14-day loans')+
    stats([['Available',books.length-active.length],['On loan',active.length,'accent'],['Overdue',active.filter(l=>l.due<db.day).length,'danger'],['Returned',db.loans.length-active.length,'good']])+
    `<section class="panel list"><div class="row filters">${search('loan','Search book or student')}${filter('loan-filter',[['All','All loans'],['Active','Active loans'],['Overdue','Overdue'],['Returned','Returned']],loanFilter,'Loan status')}</div><div id="loans">${loanRows()}</div></section>
    <p class="support">Choose the library date above to advance time and test overdue loans. This clock runs independently of class attendance.</p>`
}
function loanRows(){
  const loans=db.loans.filter(l=>(books[l.book].name+' '+students[l.s].name+' '+students[l.s].id).toLowerCase().includes(loanQuery.trim().toLowerCase())&&(loanFilter==='All'||(loanFilter==='Active'&&l.returned==null)||loanStatus(l,db.day)===loanFilter))
  return table(['Book','Borrower','Issued','Due date','Status',''],loans.map(l=>{
    const b=books[l.book], days=(l.returned??db.day)-l.due
    return `<tr><td class="title-cell"><b>${b.name}</b><small>${b.id}</small></td><td>${who(students[l.s])}</td><td>${date(l.issued)}</td><td>${date(l.due)}</td><td>${badge(loanStatus(l,db.day))}${days>0?'<small class="danger">'+days+' day'+(days>1?'s':'')+' late</small>':''}</td><td>${l.returned==null?btn('return:'+l.id,'Return','btn compact'):'<small>'+date(l.returned)+'</small>'}</td></tr>`
  }).join(''))
}
function issueDialog(){
  modal('Issue a book',`<p class="intro">Choose a fictional student and an available book. A simulated tap links the loan to the selected card.</p>
  <form id="issueform"><label for="borrower">Student card</label>${filter('borrower',students.map(p=>[p.i,p.name+' · '+p.id]),db.sid,'Student card')}
    <label for="book">Book</label><div class="select"><select id="book" required><option value="">Select a title</option>${books.map(b=>`<option value="${b.i}" ${outstanding(db,b.i)?'disabled':''}>${b.name}${outstanding(db,b.i)?' · On loan':''}</option>`).join('')}</select>${down}</div>
    <dl class="facts"><dt>Issue date</dt><dd>${date(db.day)}</dd><dt>Due date</dt><dd>${date(db.day+14)}</dd></dl>
    ${db.loans.filter(l=>l.returned==null).length===books.length?'<p>All copies are on loan. Return a book before issuing it again.</p>':'<button class="btn primary full">'+I('nfc')+'Tap card &amp; issue</button>'}
  </form>`)
}
function returnDialog(id){
  const l=db.loans.find(l=>l.id===id)
  modal('Return book',`${who(students[l.s],true)}<p><b>${books[l.book].name}</b></p>
    <dl class="facts"><dt>Due date</dt><dd>${date(l.due)}</dd><dt>Return date</dt><dd>${date(db.day)}</dd><dt>Status</dt><dd>${badge(loanStatus(l,db.day))}</dd></dl>
    ${btn('returned:'+id,'Confirm return','btn primary full')}`)
}
function architecture(){
  const nodes=[
    ['card','Student card','Contains a demo card ID. Fees and loans stay in the records.'],
    ['reader','Room reader','Reads the card ID and adds the room and tap time.'],
    ['face','Face verification','Compares the face to the photo linked to the tapped card.'],
    ['adjust','Attendance rules','Check the class, time, room and both taps.'],
    ['db','Student records','Store attendance, identity flags, fees and loans.']
  ]
  return head('System architecture',btn('gotoSim',I('simulator',18)+'Open simulator','btn primary'),'How a tap becomes an attendance record')+
    `<section class="panel architecture"><div class="row"><h2>Attendance flow</h2>${badge('Simulated','blue')}</div>
    <div class="flow">${nodes.map(([icon,name,detail])=>`<div class="node">${bookIcon(icon)}<h3>${name}</h3><p>${detail}</p></div>`).join('')}</div>
    <div class="note">${I('library')}<span><b>Library path</b> · The library reader looks up a student by card ID and pairs the student with a book. The loan record stores the due date and return date separately from attendance.</span></div></section>
    <div class="explainer"><section class="panel">${bookIcon('nfc','blue')}<h2>What NFC can check</h2>
      <p>Near-field communication (NFC) lets a reader exchange data with a nearby card. Here the reader gets a card ID and the app looks up its student record.</p>
      <p>A friend could carry the same card. A card ID alone cannot prove who tapped it or that the card is genuine.</p>
      ${btn('tryNFC','Try NFC only','link')}</section>
    <section class="panel">${bookIcon('face','green')}<h2>What needs extra hardware</h2>
      <p>A camera captures the face for comparison with the enrolled photo linked to that card. The system checks both taps without asking a teacher.</p>
      <p>A mismatch blocks the tap and flags a possible proxy. Sensors can make mistakes, so this flag alone cannot prove misconduct.</p>
      ${btn('tryProxy','Try a mismatch','link')}</section></div>
    <section class="panel explain-more"><h2>How the demo works</h2>
      <details open><summary>When is a student present?</summary><p>The room and class section must match. Entry is accepted within 10 minutes of class start and exit within 10 minutes of class end. Both need a face match. Repeat taps are ignored. Two valid taps cannot prove that someone stayed in the room between them.</p></details>
      <details><summary>What happens when an exit is missed?</summary><p>When the simulated time moves past the exit window, the pending entry becomes a missed exit. Each student and class has an independent clock, so you can replay one example without advancing the others.</p></details>
      <details><summary>What would a physical prototype need?</summary><p>Use a compatible NFC reader, test cards and a camera at the classroom reader. A backend would supply a trusted clock, room-to-reader mapping, timetable and a protected database. Plan for consent, secure handling of biometric references and an accessible alternative before using real identities.</p></details>
      <details><summary>Where is the demo data saved?</summary><p>The prototype runs in your browser using fictional records and simulated signals. It never requests a camera or NFC access. Changes stay in this browser when local storage is enabled. Reset demo restores the original examples.</p></details>
    </section>`
}

function useCard(s,c){
  configure(db,s,c??(classes[db.cid].section===students[s].section?db.cid:classes.find(x=>x.section===students[s].section).i))
  filterClass=db.cid
}
function update(announce=false){
  if(dialog.open)dialog.close()
  save(); render()
  if(announce&&db.result){
    q('#live').textContent=db.result.title+'. '+db.result.detail
    const el=q('#scanner'),box=el.getBoundingClientRect()
    if(box.top<0||box.bottom>window.innerHeight)el.scrollIntoView({block:'center'})
  }
}
function resetLoans(){
  loanFilter='All';loanQuery=''
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-action]')
  if(!el)return
  const [action,arg]=el.dataset.action.split(':'), n=Number(arg)
  let feedback=false
  switch(action){
    case 'close':dialog.close();return
    case 'guide':return guide()
    case 'student':return chooseStudent()
    case 'class':return chooseClass()
    case 'reportClass':return chooseClass(true)
    case 'filterclass':filterClass=n;break
    case 'setstudent':useCard(n);break
    case 'setclass':configure(db,db.sid,n);filterClass=n;break
    case 'identity':case 'room':case 'clock':return setting(action)
    case 'setidentity':db.identity=arg;db.result=null;break
    case 'setroom':db.room=arg;db.result=null;break
    case 'time':setClock(db,n);feedback=true;break
    case 'tap':tap(db,arg);feedback=true;break
    case 'restart':restart(db);break
    case 'scenarios':return scenarioHelp()
    case 'run':run(db,arg);filterClass=db.cid;feedback=true;break
    case 'history':showAll=!showAll;break
    case 'detail':return detail(n)
    case 'rules':{
      const c=classes[filterClass]
      return modal('Session rules',`<h3>${c.name} · CSE ${c.section}</h3><p>${c.room} · ${date()}</p><dl class="facts"><dt>Entry</dt><dd>${windowText(c.start)}</dd><dt>Exit</dt><dd>${windowText(c.end)}</dd></dl><p>Both taps must pass the card, section, room, time and face checks. Repeats are ignored. Missed exits do not count as present.</p>`)
    }
    case 'studentInfo':return modal('About these records','<p>All names, portraits, cards and fees are fictional. Each student has a sample semester fee of ₹42,000. The balance is the total minus the amount paid.</p><p>Fee status is for demonstration only and does not affect attendance or borrowing.</p>')
    case 'profile':return profile(n)
    case 'simulate':case 'use':useCard(n,action==='simulate'?filterClass:undefined);save();return go('simulator')
    case 'issue':return issueDialog()
    case 'return':return returnDialog(n)
    case 'returned':{
      const l=giveBack(db,n);resetLoans();toast(books[l.book].name+' returned. The copy is available.');break
    }
    case 'libraryClock':return modal('Library clock',`<p>Today in the library is <b>${date(db.day)}</b>. Advance the date to see when a book becomes overdue. Existing return dates stay fixed.</p><div class="choices">${[1,7,15].map(d=>btn('advance:'+d,'Advance '+d+' day'+(d===1?'':'s')+'<b>'+date(db.day+d)+'</b>','option')).join('')}</div><p>Reset demo on the simulator page restores the original loans and dates.</p>`)
    case 'advance':db.day+=n;resetLoans();toast('Library date updated to '+date(db.day));break
    case 'architecture':return go('architecture')
    case 'gotoSim':return go('simulator')
    case 'tryNFC':case 'tryProxy':
      useCard(db.sid);db.identity=action==='tryNFC'?'none':'mismatch';save()
      toast('Reader set to '+identityLabels[db.identity]+'. Try a tap.');return go('simulator')
    case 'reset':return modal('Reset demo?',`<p>This restores the sample attendance, activity, library dates and loans in this browser. It clears your simulated changes.</p><div class="end">${btn('close','Cancel')}${btn('resetAll','Reset demo','btn primary')}</div>`)
    case 'resetAll':db=initial();showAll=false;resetLoans();query='';feeFilter='All';filterClass=0;toast('Original demo data restored.');break
    default:return
  }
  update(feedback)
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  if(e.target.id==='clockform'){
    const [h,m]=q('#custom-time').value.split(':').map(Number)
    setClock(db,h*60+m);update(true)
  }
  if(e.target.id==='issueform'){
    const loan=issue(db,Number(q('#book').value),Number(q('#borrower').value))
    resetLoans();update();toast('Book issued to '+students[loan.s].name+' · Due '+date(loan.due))
  }
})
document.addEventListener('input',e=>{
  switch(e.target.id){
    case 'student-search':query=e.target.value;q('#directory').innerHTML=studentRows();break
    case 'fees':feeFilter=e.target.value;q('#directory').innerHTML=studentRows();break
    case 'loan-search':loanQuery=e.target.value;q('#loans').innerHTML=loanRows();break
    case 'loan-filter':loanFilter=e.target.value;q('#loans').innerHTML=loanRows();break
  }
})
dialog.addEventListener('click',ev=>{
  const r=dialog.getBoundingClientRect()
  if(ev.target===dialog&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom))dialog.close()
})
window.addEventListener('hashchange',()=>{dialog.close();render();window.scrollTo(0,0)})
window.addEventListener('storage',e=>{if(e.key===storageKey&&e.newValue){db=JSON.parse(e.newValue);dialog.close();render()}})
save()
render()
