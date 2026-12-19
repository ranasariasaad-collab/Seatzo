window.SeatzoOps=(()=>{
 const {one,rs,safe,cls,popup,actions,motion}=SeatzoDeck
 function report(data,api,filter){
  const {events,counts,overlaps}=data,library=one('#eventLibrary')
  const sums=k=>events.reduce((total,x)=>total+x[k],0)
  const extras=events.filter(x=>x.state!=='Public')
  const section=document.createElement('details');section.className='szPanel'
  section.innerHTML=`<summary>Reconciliation · ${counts.Public||0} public / ${events.length} total</summary>
   <p>${extras.length} outside public listings · ${overlaps} venue time conflicts</p>
   ${extras.map(x=>`<a href="?id=${encodeURIComponent(x.id)}">${safe(x.title)} · ${safe(x.date)} · ${safe(x.state)} · #${safe(x.id.slice(-6))}</a>`).join('<br>')}
   <p>Event orders ${sums('orders')} · Active event seats ${sums('seats')} · Duplicate seat assignments ${sums('duplicates')}</p>
   <small>Standalone stadium orders are counted separately in Bookings. Started events stay in this library until archive.</small>
   <div class="szResults" id="szLedger"></div>`
  library.querySelector('h2').after(section)
  section.ontoggle=()=>{if(section.open)one('#szLedger').innerHTML=events.map(x=>`<a href="?id=${encodeURIComponent(x.id)}">${safe(x.title)} · ${x.orders} orders · ${x.seats} seats · ${x.duplicates} conflicts</a>`).join('')}
  const list=library.querySelector('.libraryRows');section.open=extras.length>0
  const schedule=document.createElement('details');schedule.className='szPanel'
  schedule.innerHTML='<summary>Schedule · move a match</summary><p>Drag a fixture onto a date or select a fixture and tap the date. Times stay in IST. Ticketed and held events are locked.</p><label>Week starting<input type="date"></label><div class="szResults"></div><div class="szWeek"></div><output role="status"></output>'
  section.after(schedule)
  const date=schedule.querySelector('input'),picker=schedule.querySelector('.szResults'),week=schedule.querySelector('.szWeek'),message=schedule.querySelector('output')
  let selected
  date.value=events.filter(x=>x.state==='Public').map(x=>x.date).sort()[0]||new Date().toISOString().slice(0,10)
  const conflict=(x,day)=>events.find(v=>v.id!==x.id&&v.stadium===x.stadium&&v.time===x.time&&day===v.date)
  async function move(day){
   const x=selected
   if(!x)return message.textContent='Select a fixture first.'
   if(x.date===day)return message.textContent='Already scheduled for this date.'
   const hit=conflict(x,day)
   if(hit)return message.textContent='This slot belongs to '+hit.title
   if(!confirm('Move '+x.title+' from '+x.date+' to '+day+' at '+x.time+' IST?'))return
   try{await api('move',{id:x.id,previous:x.date+'T'+x.time,date:day});location.reload()}catch(err){message.textContent=err.message}
  }
  function draw(){
   if(!date.value)return
   week.replaceChildren()
   for(let i=0;i<7;i++){
    const day=new Date(Date.parse(date.value+'T00:00Z')+i*86400000).toISOString().slice(0,10)
    const b=document.createElement('button');b.textContent=day.slice(5)+' · '+events.filter(x=>x.date===day).length+' fixtures'
    b.onclick=()=>move(day);b.ondragover=e=>e.preventDefault()
    b.ondrop=e=>{e.preventDefault();if(selected&&e.dataTransfer.getData('text/plain')===selected.id)move(day)}
    week.append(b)
   }
  }
  for(const x of events.slice().sort((a,b)=>a.date.localeCompare(b.date))){
   const b=document.createElement('button')
   b.textContent=x.date+' · '+x.time+' · '+x.title+(x.locked?' · Locked':'')
   b.disabled=x.locked;b.draggable=!x.locked
   b.onclick=()=>{selected=x;message.textContent='Selected '+x.title;for(const el of picker.children)el.setAttribute('aria-pressed',el===b)}
   b.ondragstart=e=>{b.click();e.dataTransfer.setData('text/plain',x.id)}
   picker.append(b)
   actions.push(['Manage · '+x.title,()=>location.assign('/admin?id='+encodeURIComponent(x.id))])
  }
  date.onchange=draw;draw()
  for(const node of list.querySelectorAll('a')){
   const x=events.find(t=>t.id===new URL(node.href).searchParams.get('id'))
   if(x&&x.state!=='Public'){const small=document.createElement('small');small.textContent=x.state;node.querySelector('span').append(small)}
  }
  filter.oninput()
  const f=one('[data-form=create]'),warn=document.createElement('output')
  warn.setAttribute('role','status');warn.className='szWarn';f.querySelector('.primary').parentNode.before(warn)
  const validate=()=>{
   const d=Object.fromEntries(new FormData(f)),hit=conflict(d,d.date)
   const same=events.find(x=>x.date===d.date&&x.title.trim().toLowerCase()===d.title.trim().toLowerCase())
   warn.textContent=hit?'Venue already booked by '+hit.title+' at '+hit.time: same?'Check existing event with the same title and date at '+same.venue:''
   return !hit
  }
  f.addEventListener('input',validate);f.addEventListener('change',validate)
  f.addEventListener('submit',e=>{if(!validate()){e.preventDefault();e.stopImmediatePropagation()}})
  actions.unshift(['Reconciliation',()=>{one('[data-section=eventLibrary]').click();section.open=true;section.scrollIntoView()}],['Move a match',()=>{one('[data-section=eventLibrary]').click();schedule.open=true;schedule.scrollIntoView()}])
 }
 function dashboard(box,e){
  const records=e.records.filter(t=>!t.cancelled),end=Date.parse(e.date+'T'+e.time+'+05:30')
  const recent=records.filter(t=>t.at>e.now-7*86400000),days=Math.max(0,Math.min(7,(end-e.now)/86400000))
  const cap=6080-new Set([...e.blocked,...(e.legacy||[])]).size
  const added=Math.max(0,Math.min(cap-records.length,Math.round(recent.length*days/7)))
  const revenue=rows=>rows.reduce((a,b)=>a+b.price,0)
  const value=revenue(records)+added*revenue(recent)/Math.max(1,recent.length)
  const logs=e.log.slice().sort((a,b)=>a.at-b.at)
  const el=document.createElement('article');el.className='szPanel'
  el.innerHTML=`<small>PROJECTION · NEXT ${Math.ceil(days)} DAYS OR UNTIL KICKOFF</small><h2>${rs(value)} · ${((records.length+added)*100/Math.max(1,cap)).toFixed(1)}% occupied</h2>
   <p>${added} estimated additional seats based on ${recent.length} active seat bookings over the past 7 days and their average ticket value. Practice figures only.</p>
   <h3>Activity replay</h3><output aria-live="polite"></output>${logs.length?'<input type="range" aria-label="Activity position" min="0" max="'+(logs.length-1)+'" value="0"><button type="button">Play</button>':'No logged actions yet.'}`
  box.querySelector('.metrics')?.after(el)
  if(!logs.length)return
  const slider=el.querySelector('input'),out=el.querySelector('output'),btn=el.querySelector('button')
  let timer
  function stop(){clearInterval(timer);timer=null;btn.textContent='Play';delete box.dataset.playing}
  function paint(){
   const item=logs[+slider.value]
   out.textContent=new Date(item.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST · '+item.msg
   if(motion())gsap.fromTo(out,{opacity:.3},{opacity:1,duration:.25,overwrite:true})
  }
  slider.oninput=()=>{stop();paint()}
  btn.onclick=()=>{
   if(timer)return stop()
   if(+slider.value===logs.length-1)slider.value=0
   paint();btn.textContent='Pause';box.dataset.playing='1'
   timer=setInterval(()=>{if(!box.isConnected||+slider.value>=logs.length-1)return stop();slider.stepUp();paint()},1450)
  };paint()
 }
 return {report,dashboard}
})()
