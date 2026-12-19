// Shared match controls and keyboard navigation.
window.SeatzoDeck=(()=>{
 const one=s=>document.querySelector(s),root=document.documentElement
 const safe=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const rs=x=>'₹'+Math.round(x).toLocaleString('en-IN')
 const motion=()=>window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!root.classList.contains('easyRead')
 const get=k=>{try{return localStorage.getItem('sz.'+k)==='1'}catch{return false}}
 const put=(k,v)=>{try{localStorage.setItem('sz.'+k,v?'1':'0')}catch{}}
 let effects=get('effects'),match='',data=[],themes=['#e8c98d','#34d399']
 const actions=[]
 root.classList.toggle('easyRead',get('access'))
 const cls='tw:flex tw:flex-wrap tw:items-center tw:gap-2'
 const dateFmt=d=>new Date(d+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})
 function theme(title){
  const colors={IND:'#318aff',AUS:'#facc15',MI:'#369fff',CSK:'#ffd544',RCB:'#ef414e',KKR:'#aa88ff',SRH:'#ff7738',DC:'#3476ef',GT:'#56c9db',RR:'#fa73b9',PBKS:'#ed5260',LSG:'#65e4ec'}
  match=title||''
  const teams=match.toUpperCase().split(/\s+V(?:S\.?)?\s+/)
  themes=['#e8c98d','#34d399'].map((fallback,i)=>colors[teams[i]?.match(/^[A-Z]+/)?.[0]]||fallback)
  root.style.setProperty('--club-a',themes[0]);root.style.setProperty('--club-b',themes[1])
  root.classList.toggle('matchSkin',!!match)
 }
 let particles
 function celebrate(){
  particles?.kill();one('#szShow')?.remove()
  if(!motion()||!effects||!match)return
  const layer=document.createElement('div');layer.id='szShow';layer.setAttribute('aria-hidden','true');document.body.append(layer)
  const tl=particles=gsap.timeline({onComplete:()=>layer.remove()})
  for(let i=0;i<76;i++){
   const spark=i<48,p=document.createElement('i'),a=i*Math.PI/12,r=48+Math.random()*65
   p.style.cssText='position:absolute;left:'+(spark?(i<24?23:77):Math.random()*100)+'%;top:'+(spark?28:0)+'%;background:'+themes[i%2]+';width:5px;height:'+(spark?5:12)+'px;border-radius:'+(spark?'50%':'1px')
   layer.append(p)
   tl.to(p,spark?{x:r*Math.cos(a),y:r*Math.sin(a),scale:.2,opacity:0,duration:1.05,ease:'power2.out'}:{y:innerHeight*.85,x:Math.random()*180-90,rotation:560,opacity:0,duration:1.9,ease:'power1.in'},spark?(i<24?.1:.38):Math.random()*.45)
  }
 }
 function ticketFlight(){
  const card=one('.stadiumPass,.pass')
  if(!motion()||!card)return
  const icon=document.createElement('div')
  icon.id='szChair';icon.setAttribute('aria-hidden','true')
  icon.innerHTML='<svg viewBox="0 0 64 64"><path fill="currentColor" d="M13 8Q32 0 51 8L48 37H16Z M9 39H55L60 49H4Z M12 51H18V61H12Z M46 51H52V61H46Z"/></svg>'
  document.body.append(icon)
  const rect=card.getBoundingClientRect()
  gsap.timeline({onComplete:()=>icon.remove()}).fromTo(icon,{x:innerWidth/2-32,y:innerHeight-100,rotationY:85},{x:rect.left+rect.width/2-32,y:rect.top+38,rotationY:360,duration:.48,ease:'power2.out'}).to(icon,{opacity:0,scale:.4,duration:.16}).from(card,{rotationX:-60,transformPerspective:850,y:18,duration:.5,clearProps:'transform'},.43)
 }
 function popup(title,markup){
  one('#szDialog')?.remove()
  const d=document.createElement('dialog');d.id='szDialog';d.setAttribute('aria-label',title)
  d.innerHTML=`<div class="${cls} tw:justify-between"><h2>${safe(title)}</h2><button type="button" aria-label="Close panel">✕</button></div>${markup}`
  d.querySelector('button').onclick=()=>d.close()
  d.onclose=()=>d.remove();d.onkeydown=e=>e.stopPropagation()
  document.body.append(d);d.showModal()
  if(motion())gsap.from(d,{y:16,opacity:.45,duration:.23,clearProps:'opacity,transform'})
  return d
 }
 function calendar(rows){
  const days=new Map()
  for(const x of rows)if(x.available>0&&Number.isFinite(x.price)){
   if(!days.has(x.date))days.set(x.date,[])
   days.get(x.date).push(x)
  }
  const months=[...new Set([...days.keys()].map(d=>d.slice(0,7)))].sort()
  const d=popup('Budget calendar','<p>Lowest available price per seat · IST</p><select aria-label="Month"></select><div class="szDays"></div><div class="szResults"></div>')
  const sel=d.querySelector('select'),grid=d.querySelector('.szDays'),results=d.querySelector('.szResults')
  if(!months.length){d.querySelector('p').textContent='No available dates in this selection.';sel.hidden=true;return}
  for(const m of months)sel.add(new Option(new Date(m+'-01T12:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'}),m))
  sel.onchange=()=>{
   const m=sel.value,first=new Date(m+'-01T12:00'),end=new Date(first.getFullYear(),first.getMonth()+1,0).getDate()
   const floor=Math.min(...rows.filter(x=>x.date.startsWith(m)&&x.available>0).map(x=>x.price))
   grid.innerHTML='S M T W T F S'.split(' ').map(v=>'<small>'+v+'</small>').join('')+'<i></i>'.repeat(first.getDay())
   results.textContent='Gold marks the lowest fare this month.'
   for(let i=1;i<=end;i++){
    const key=m+'-'+String(i).padStart(2,'0'),items=days.get(key)||[],b=document.createElement('button')
    items.sort((a,b)=>a.price-b.price)
    b.disabled=!items.length;b.classList.toggle('low',items[0]?.price===floor)
    b.innerHTML=i+'<small>'+(items.length?rs(items[0].price):'—')+'</small>'
    b.onclick=()=>{results.innerHTML=items.map(x=>`<a href="/events?id=${encodeURIComponent(x.id)}">${safe(x.title)} · ${safe(x.time)} · ${rs(x.price)}</a>`).join('')}
    grid.append(b)
   }
  };sel.onchange()
 }
 function palette(){
  if(one('dialog[open]')||one('#modal:not([hidden])'))return
  const d=popup('Quick actions',`<input type="search" aria-label="Search actions and matches" placeholder="Search matches, cities or actions"><div class="${cls}"><button id="szAccess">Easy read</button><button id="szEffects">Fireworks & confetti</button></div><small>Easy read increases contrast and tap sizes and reduces motion.</small><div class="szResults"></div>`)
  const box=d.querySelector('input'),list=d.querySelector('.szResults')
  for(const [id,key] of [['#szEffects','effects'],['#szAccess','access']]){
   const b=d.querySelector(id),label=b.textContent
   const paint=()=>{
    const v=key==='effects'?effects:root.classList.contains('easyRead')
    b.setAttribute('aria-pressed',v);b.textContent=label+' · '+(v?'On':'Off')
   }
   paint()
   b.onclick=()=>{
    if(key==='effects'){effects=!effects;put(key,effects)}
    else put(key,root.classList.toggle('easyRead'))
    paint();if(key==='effects'||!motion()){if(match&&effects&&motion())d.close();celebrate()}
   }
  }
  const draw=()=>{
   const matches=[...actions,['Events',()=>location.assign('/events')],['Budget calendar',()=>calendar(data)],...data.map(x=>[x.title+' · '+x.city+' · '+dateFmt(x.date),()=>location.assign('/events?id='+encodeURIComponent(x.id))])]
   const filtering=box.value.trim().toLowerCase()
   list.replaceChildren()
   for(const [name,run] of matches.filter(([n])=>n.toLowerCase().includes(filtering)).slice(0,40)){
    const b=document.createElement('button');b.textContent=name;b.onclick=()=>{d.close();run()};list.append(b)
   }
   if(!list.children.length)list.textContent='No matches'
  }
  box.oninput=draw;box.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()}
  draw();box.focus()
  if(!data.length)fetch('/api/events').then(r=>r.json()).then(x=>{if(Array.isArray(x)){data=x;draw()}}).catch(()=>{})
 }
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();palette()}
 })
 document.addEventListener('DOMContentLoaded',()=>{
  if(window.parent!==window)return
  const b=document.createElement('button');b.id='szTools';b.type='button';b.title='Quick actions · Ctrl K';b.setAttribute('aria-label','Quick actions and accessibility')
  b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg>'
  b.onclick=palette
  if(one('#rail'))one('#rail').prepend(b)
  else if(one('main #stage')){b.textContent=matchMedia('(pointer: coarse)').matches?'Quick actions':'Quick actions  ·  Ctrl K';one('#stage').before(b)}
  else one('header')?.append(b)
 })
 return {one,rs,safe,cls,popup,motion,theme,ticketFlight,celebrate,calendar,actions,palette,events:x=>{data=x}}
})()
