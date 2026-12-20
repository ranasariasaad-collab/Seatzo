window.MatchTools=(()=>{
 const {popup,motion,rs,safe}=SeatzoDeck
 const load=k=>{try{return JSON.parse(localStorage.getItem('seatzo.'+k)||'{}')||{}}catch{return {}}}
 const save=(k,v)=>{try{localStorage.setItem('seatzo.'+k,JSON.stringify(v));return true}catch{return false}}
 function button(label,fn){
  const b=document.createElement('button');b.type='button';b.className='szTool';b.textContent=label;b.onclick=fn;return b
 }
 function favorite(s){
  const fav=load('venues')
  const act=button('',()=>{
   const all=load('venues')
   if(all[s.id])delete all[s.id]
   else all[s.id]={id:s.id,name:s.name,city:s.city}
   if(save('venues',all))update(all)
  })
  function update(all){
   act.textContent=all[s.id]?'★ Saved':'☆ Save stadium'
   act.setAttribute('aria-pressed',!!all[s.id])
  }
  update(fav);return act
 }
 function home(){
  const list=document.querySelector('.venues')
  if(!list)return
  const all=Object.values(load('venues')).filter(x=>x&&/^[a-z0-9-]+$/.test(x.id))
  if(!all.length)return
  const nav=list.closest('nav')
  nav.querySelector('h2').textContent='Your stadiums'
  const display=all.reverse()
  const defaults=[...list.children].filter(x=>!display.some(v=>x.search==='?s='+v.id))
  const links=display.map(x=>{
   const a=document.createElement('a')
   a.href='/?s='+x.id
   a.innerHTML='<img alt="" src="/venues/'+x.id+'.webp"><span>'+safe(x.name)+'<small>'+safe(x.city)+'</small></span>'
   return a
  })
  list.replaceChildren(...links,...defaults.slice(0,Math.max(0,3-links.length)))
  if(links.length>3)list.classList.add('szSavedVenues')
  document.querySelector('.enter').href=links[0].href
 }
 function calendar(x){
  const stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  const clean=s=>String(s).replace(/[\r\n]/g,' ').replace(/[\\,;]/g,'\\$&')
  const when=new Date(x.date+'T'+x.time.slice(0,5)+':00+05:30')
  const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Seatzo//Schedule//EN','BEGIN:VEVENT','UID:'+clean(x.event||x.id)+'@seatzo','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(when),'SUMMARY:'+clean(x.title),'LOCATION:'+clean(x.venue),'DESCRIPTION:Simulated booking only. No admission.','BEGIN:VALARM','TRIGGER:-PT1H','ACTION:DISPLAY','DESCRIPTION:Seatzo match reminder','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
  const a=document.createElement('a');a.download='Seatzo.ics';a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 function listings(list){
  const watched=load('alerts')
  document.querySelectorAll('#upcoming .listing').forEach((card,i)=>{
   const x=list[i];if(!x)return
   const tools=document.createElement('div');tools.className='szTools'
   const watch=button(watched[x.id]?'Watching ✓':'Set alert',()=>{
    const d=popup('Match alert','<p>'+safe(x.title)+'</p><label>Maximum price per seat (₹)<input type="number" min="0" max="100000" step="1" placeholder="Any price"></label><p>Watch for seats at or below this price. Alerts appear while Events is open on this device.</p><div class="szTools"></div>')
    const value=d.querySelector('input'),bar=d.querySelector('.szTools')
    value.value=load('alerts')[x.id]?.max??''
    function update(remove){
     if(!value.reportValidity()&&!remove)return
     const next=load('alerts')
     if(remove)delete next[x.id]
     else next[x.id]={max:value.value===''?null:Number(value.value)}
     if(!save('alerts',next))return
     watch.textContent=remove?'Set alert':'Watching ✓';d.close();alerts(last)
    }
    bar.append(button('Save alert',()=>update(false)))
    if(load('alerts')[x.id])bar.append(button('Remove',()=>update(true)))
   })
   tools.append(watch,button('Calendar ↓',()=>calendar(x)));card.append(tools)
  })
 }
 let last=[]
 function alerts(list){
  last=list
  const watches=load('alerts'),hits=list.filter(x=>watches[x.id]&&x.available&&(watches[x.id].max==null||x.price<=watches[x.id].max))
  let box=document.querySelector('#szHits')
  if(!box){box=document.createElement('div');box.id='szHits';box.className='szTools';box.setAttribute('role','status');document.querySelector('#upcoming').before(box)}
  box.replaceChildren();box.hidden=!hits.length
  for(const x of hits){
   const a=document.createElement('a');a.className='szTool';a.href='/events?id='+encodeURIComponent(x.id)
   a.textContent='Available · '+x.title+' · '+rs(x.price)+' ↗';box.append(a)
  }
 }
 function split(root,total,count){
  let el=root.querySelector('.szSplit')
  if(!el){
   el=document.createElement('details');el.className='szSplit'
   el.innerHTML='<summary>Split estimate</summary><label>People <select aria-label="Split between"></select></label><output></output>'
   const picker=el.querySelector('select')
   for(let i=1;i<=8;i++)picker.add(new Option(i,i))
   picker.value=String(Math.min(8,Math.max(2,count)))
   picker.onchange=ev=>{ev.stopPropagation();split(root,Number(el.dataset.total),count)}
   root.querySelector(".valueLine")?.after(el);if(!el.parentElement)root.append(el)
  }
  const n=Number(el.querySelector('select').value),each=Math.floor(total/n),extra=total%n
  el.querySelector('output').textContent=extra?extra+' × '+rs(each+1)+' + '+(n-extra)+' × '+rs(each):n+' × '+rs(each)+' each'
  if(el.dataset.total!==String(total)&&motion())gsap.fromTo(el,{y:4,opacity:.55},{y:0,opacity:1,duration:.3,overwrite:true})
  el.dataset.total=total
 }
 function route(t){
  const steps=['Gate '+t.entryGate,'Stand '+t.no,'Row '+(t.r+1),'Seat '+(t.c+1)]
  const d=popup('Gate to seat','<p>Illustrative route · Follow signs at the venue.</p><div class="szSteps"></div><p role="status"></p><div class="szTools"></div>')
  const path=d.querySelector('.szSteps'),note=d.querySelector('[role=status]'),nav=d.querySelector('.szTools')
  let current=0
  const back=button('Back',()=>paint(current-1)),next=button('Next →',()=>paint(current+1))
  nav.append(back,next)
  function paint(i){
   current=i;back.disabled=!i;next.disabled=i===3
   ;[...path.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   note.textContent=['Enter through the gate printed on your ticket.','Look for the '+(t.no>=300?'VIP suites':t.no>=200?'upper tier':'lower tier')+' signs.','Use the row numbers at the aisle.','Your seat is '+(t.c+1)+'. Nearest exit on your pass · Gate '+t.exitGate+'.'][i]
   if(motion())gsap.fromTo(note,{x:9,opacity:.3},{x:0,opacity:1,duration:.3,overwrite:true})
  }
  steps.forEach((label,i)=>path.append(button(label,()=>paint(i))))
  paint(0)
 }
 function pass(card,t){
  if(!card||t.cancelled||t.archived)return
  const controls=document.createElement('div');controls.className='szTools'
  const stub=card.querySelector('.passStub')
  const fold=button('Fold ticket',()=>{
   if(fold.disabled)return
   const open=stub.hidden
   fold.disabled=true;stub.hidden=false
   function done(){stub.hidden=!open;fold.textContent=open?'Fold ticket':'Unfold ticket';fold.disabled=false;fold.setAttribute('aria-expanded',open)}
   if(!motion())return done()
   gsap.fromTo(stub,{rotationX:open?-90:0,transformOrigin:'50% 0%',transformPerspective:700},{rotationX:open?0:-90,duration:.42,ease:'power2.inOut',clearProps:'transform,transformOrigin',onComplete:done})
  })
  fold.setAttribute('aria-expanded','true')
  controls.append(fold,button('Gate route',()=>route(t)))
  if(t.time)controls.append(button('Calendar ↓',()=>calendar(t)))
  card.append(controls)
 }
 function swipe(list,selector){
  const cards=[...list.querySelectorAll(selector)]
  if(cards.length<2)return
  const track=document.createElement('div');track.className='szWallet'
  const bar=document.createElement('div');bar.className='szTools szPager'
  cards[0].before(bar,track);track.append(...cards)
  const counter=document.createElement('span')
  function move(delta){track.scrollBy({left:delta*track.clientWidth,behavior:motion()?'smooth':'instant'})}
  const prev=button('←',()=>move(-1)),next=button('→',()=>move(1))
  prev.setAttribute('aria-label','Previous ticket');next.setAttribute('aria-label','Next ticket')
  bar.append(prev,counter,next)
  track.onscroll=()=>{const i=Math.round(track.scrollLeft/(track.clientWidth||1));counter.textContent=(i+1)+' / '+cards.length;prev.disabled=!i;next.disabled=i>=cards.length-1}
  track.onscroll()
 }
 if(document.querySelector('.venues'))home()
 if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  document.addEventListener('pointerover',ev=>{
   const b=ev.target.closest('.szTool,.enter,.guideMatch,.opLinks button,.flowActions button,.listing .primary')
   if(!b||!motion()||b.onpointermove)return
   b.onpointermove=e=>{
    if(!motion())return
    const r=b.getBoundingClientRect()
    gsap.to(b,{x:(e.clientX-r.left-r.width/2)*.045,y:(e.clientY-r.top-r.height/2)*.08,duration:.25,overwrite:'auto'})
   }
   b.onpointerleave=()=>gsap.to(b,{x:0,y:0,duration:.45,ease:'power3.out',overwrite:'auto'})
  })
 }
 return {favorite,listings,alerts,split,pass,swipe,button,route}
})()
