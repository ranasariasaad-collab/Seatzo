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
 // Fold a solid seat into the pass. The booking and QR remain ordinary DOM.
 let stopFlight
 function ticketFlight(){
  const card=one('.stadiumPass,.pass')
  if(!motion()||!card||document.hidden)return
  window.SeatzoCinema?.print(card)
  stopFlight?.()
  const fallback=()=>gsap.from(card,{opacity:.65,y:9,duration:.3,clearProps:'opacity,transform'})
  if(!window.THREE)return fallback()
  const canvas=document.createElement('canvas'),resources=new Set()
  let renderer,tl,done=false
  function clean(){
   if(done)return
   done=true;tl?.kill();canvas.remove()
   document.removeEventListener('visibilitychange',clean)
   window.removeEventListener('pagehide',clean)
   for(const item of resources)item.dispose()
   renderer?.dispose();renderer?.forceContextLoss?.()
   stopFlight=null
  }
  try{
   const T=window.THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,30)
   const store=item=>{resources.add(item);return item}
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
   const size=Math.min(370,innerWidth*.85,innerHeight*.56)
   renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(size,size)
   camera.position.z=7
   canvas.id='szChair';canvas.setAttribute('aria-hidden','true')
   canvas.style.left=(innerWidth-size)/2+'px';canvas.style.top=(innerHeight-size)/2+'px'
   const chair=new T.Group(),box=store(new T.BoxGeometry()),parts=[]
   scene.add(chair,new T.HemisphereLight(0xfff6dc,0x859abe,1.45))
   const light=new T.DirectionalLight(0xffedcc,1.8)
   light.position.set(3,5,4);scene.add(light)
   const gold=0xe6b965,blue=0x234363,steel=0x708296
   function part(color,from,to){
    const mesh=new T.Mesh(box,store(new T.MeshPhongMaterial({color,shininess:38})))
    parts.push({mesh,from,to});chair.add(mesh)
   }
   // x, y, z, width, height, depth, pitch. Final panels meet edge to edge.
   part(blue,[0,.57,-.48,1.58,1.52,.23,-.17],[0,.34,0,2.98,.92,.07,0])
   part(blue,[0,-.28,.12,1.59,.29,1.42,.04],[0,-.46,0,2.98,.68,.07,0])
   part(gold,[0,1.19,-.23,1.25,.07,.04,-.17],[0,-.12,.04,2.98,.024,.01,0])
   for(const side of [-1,1]){
    part(gold,[side*.88,.08,.08,.15,.14,1.17,0],[side*1.51,0,0,.04,1.6,.08,0])
    part(steel,[side*.86,-.35,.4,.1,.8,.12,0],[0,side*.82,0,3.06,.04,.08,0])
    part(steel,[side*.57,-.85,0,.15,1,.2,0],[side*1.4,0,-.02,.07,1.5,.012,0])
    part(steel,[side*.57,-1.31,0,.32,.09,1.16,0],[side*.69,0,-.03,1.35,1.5,.012,0])
   }
   const label=document.createElement('canvas');label.width=900;label.height=480
   const ctx=label.getContext('2d')
   const place=Array.from(card.querySelectorAll('.passPlaces b'),n=>n.textContent)
   const seat=place.length?'Stand '+place[0]+'    Row '+place[1]+'    Seat '+place[2]:card.querySelector('p')?.firstChild?.textContent
   ctx.fillStyle='#ffda8c';ctx.font='italic 900 70px Arial';ctx.fillText('SEATZO',48,98)
   ctx.fillStyle='#ffffff';ctx.font='bold 49px Arial';ctx.fillText(card.querySelector('h3')?.textContent||'Reservation',48,188,802)
   ctx.font='bold 51px Arial';ctx.fillText(seat||'Reserved',48,376,802)
   const ink=store(new T.CanvasTexture(label))
   const face=new T.Mesh(store(new T.PlaneGeometry(2.98,1.6)),store(new T.MeshBasicMaterial({map:ink,transparent:true})))
   face.position.z=.06;chair.add(face)
   const v={fold:0,turn:-.8,tilt:.42,scale:.3,land:0}
   function render(){
    if(!card.isConnected||!card.getClientRects().length||!motion())return clean()
    for(const {mesh,from,to} of parts){
     const mix=i=>from[i]+(to[i]-from[i])*v.fold
     mesh.position.set(mix(0),mix(1),mix(2));mesh.scale.set(mix(3),mix(4),mix(5));mesh.rotation.x=mix(6)
    }
    chair.rotation.set(v.tilt,v.turn,0);chair.scale.setScalar(v.scale)
    face.material.opacity=Math.max(0,(v.fold-.86)/.14)
    const r=card.getBoundingClientRect()
    canvas.style.transform='translate3d('+((r.left+r.width/2-innerWidth/2)*v.land)+'px,'+((r.top+Math.min(90,r.height/2)-innerHeight/2)*v.land)+'px,0)'
    canvas.style.opacity=1-v.land
    renderer.render(scene,camera)
   }
   stopFlight=clean;document.body.append(canvas)
   document.addEventListener('visibilitychange',clean);window.addEventListener('pagehide',clean)
   tl=gsap.timeline({onUpdate:render,onComplete:clean})
   tl.to(v,{scale:1,turn:.52,duration:.47,ease:'back.out(1.35)'})
     .to(v,{fold:1,turn:Math.PI*2,tilt:0,duration:.78,ease:'power2.inOut'})
     .to(v,{land:1,scale:.74,duration:.39,ease:'power2.in'},'+=.23')
     .fromTo(card,{boxShadow:'0 0 36px #f4cd7977'},{boxShadow:'0 0 0px #f4cd7900',clearProps:'boxShadow',duration:.32},1.8)
  }catch{clean();fallback()}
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
  box.oninput=draw;box.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();if(!e.repeat)list.querySelector('button')?.click()}}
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
