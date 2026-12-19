window.SeatzoUI=(()=>{
 const $=s=>document.querySelector(s),motion=()=>window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const colors={GT:'205778',RR:'b42f75',MI:'1769bb',RCB:'ad293c',DC:'374cc6',CSK:'936316',LSG:'137579',PBKS:'bf3942',KKR:'59369a',SRH:'b64312',IND:'206bb5',AUS:'946716'}
 const code=t=>t.trim().toUpperCase().match(/^[A-Z0-9]{1,4}/)?.[0]||'XI'
 const crest=t=>{
  const c=code(t)
  return `<svg class="clubMark" viewBox="0 0 50 54" role="img" aria-label="${c}"><path fill="#${colors[c]||'254567'}" stroke="#e8c98d" stroke-width="1.6" d="M3 7L25 2 47 7V28Q46 43 25 52Q4 43 3 28Z"/><path fill="#e8c98d" d="m25 6 1.6 4 4 .2-3.2 2.5 1 4-3.4-2-3.4 2 1-4-3.2-2.5 4-.2zM15 37h20l-10 6z"/><text x="25" y="32" text-anchor="middle" font-size="${c.length===4?12:15}" font-weight="900" fill="white">${c}</text></svg>`
 }
 let favorite=[],key
 async function loadTeams(user){
  try{
   const token=localStorage.t
   if(!token)return
   if(!user){
    const res=await fetch('/api/me',{headers:{Authorization:'Bearer '+token}})
    if(!res.ok)return
    user=(await res.json()).user
   }
   if(!(user.email||user.phone)||token!==localStorage.t)return
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.email||user.phone))
   key='seatzo.teams.'+Array.from(new Uint8Array(hash)).join('.')
   const list=JSON.parse(localStorage.getItem(key)||'[]')
   favorite=Object.keys(colors).filter(c=>list.includes(c))
  }catch{key=null}
 }
 function profile(user,mod,api,eventRequest,esc,tickets){
  mod('My profile',`<section class="memberHub"><div class="pass"><small>SEATZO MEMBER</small><h3>${esc(user.name)}</h3><p>${esc(user.email||'No email linked')}</p><p>${esc(user.phone||'No mobile number linked')}</p></div><h3>Favourite teams</h3><small>Saved on this device</small><div class="clubList tw:flex tw:flex-wrap tw:gap-2"></div><a href="/events?following=1">View team fixtures →</a><h3>Booking history</h3><div class="history">Loading…</div><button class="cta">My tickets →</button></section>`)
  const hub=$('.memberHub'),list=hub.querySelector('.clubList'),history=hub.querySelector('.history'),token=localStorage.t
  hub.querySelector('.cta').onclick=tickets
  loadTeams(user).then(()=>{
   if(!key){list.textContent='Device storage unavailable';return}
   list.innerHTML=Object.keys(colors).slice(0,10).map(c=>`<button type="button" aria-label="${c}" aria-pressed="${favorite.includes(c)}" data-club="${c}">${crest(c)}</button>`).join('')
   list.onclick=e=>{
    const b=e.target.closest('button');if(!b||token!==localStorage.t)return
    const c=b.dataset.club
    favorite=favorite.includes(c)?favorite.filter(v=>v!==c):[...favorite,c]
    try{localStorage.setItem(key,JSON.stringify(favorite));b.setAttribute('aria-pressed',favorite.includes(c))}catch{list.textContent='Unable to save preferences'}
   }
  })
  Promise.allSettled([api('/bookings'),eventRequest('wallet')]).then(([a,b])=>{
   if(token!==localStorage.t||!hub.isConnected)return
   const rows=[...(a.value||[]),...(b.value||[])].sort((a,b)=>String(b.date).localeCompare(String(a.date)))
   history.innerHTML=rows.slice(0,5).map(t=>`<p><b>${esc(t.title||t.stadiumName)}</b><br>${esc(t.date)} · ${esc(t.secName||'Stand '+t.no)}${t.archived?' · Archived':''}</p>`).join('')||'No reservations shown'
   if(a.status==='rejected'||b.status==='rejected')history.append(' · Some history unavailable')
  })
 }
 function checkout(form,verify,solo=false){
  if(!form||form.querySelector('.progressRail'))return
  const card=solo?form:form.querySelector('article'),summary=form.querySelector('.summaryCard')
  const steps=solo?['Seats','Verification','Confirm']:['Guests',verify?'Extras & ID':'Extras','Review']
  const nodes=[...card.children],boundary=solo?nodes.indexOf(card.querySelector('.pass'))+1:nodes.indexOf(card.querySelector('hr'))
  const groups=nodes.map((node,i)=>[node,solo?(node.id==='dialogTitle'||node.id==='er'?-1:i<boundary?0:node.id==='pay'?2:1):i===0?-1:i<boundary?0:1])
  const rail=document.createElement('div'),controls=document.createElement('div')
  rail.className='progressRail';rail.innerHTML=steps.map((v,i)=>'<span>0'+(i+1)+' · '+v+'</span>').join('')
  controls.className='flowActions tw:flex tw:items-center tw:gap-2'
  controls.innerHTML='<button type="button">Back</button><button type="button">Continue →</button>'
  const [back,next]=controls.children,release=summary?.querySelector('[data-a=release]')
  if(release)controls.append(release)
  if(solo)nodes[0].after(rail);else card.prepend(rail)
  card.append(controls)
  let stage=0
  function show(n){
   stage=n
   for(const [node,step] of groups)node.classList.toggle('flowHide',step>=0&&step!==n&&!(solo&&n===2&&step===0))
   if(summary)summary.classList.toggle('flowHide',n!==2)
   if(!solo)nodes[0].querySelector('h2').textContent=['Guest details','Preferences','Review reservation'][n]
   back.hidden=n===0;next.hidden=n===2
   ;[...rail.children].forEach((el,i)=>el.classList.toggle('reached',i<=n))
   if(motion())gsap.fromTo(rail.children[n],{scale:.92},{scale:1,duration:.32,overwrite:true})
   if(n||document.activeElement===back)rail.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  back.onclick=()=>show(stage-1)
  next.onclick=()=>{
   for(const el of card.querySelectorAll('input,select,textarea'))if(!el.closest('.flowHide')&&!el.reportValidity())return
   if(stage===1&&verify&&!verify())return
   show(stage+1)
  }
  if(!solo)form.addEventListener('submit',ev=>{
   if(stage<2){ev.preventDefault();ev.stopImmediatePropagation();next.click()}
  },true)
  show(0)
 }
 function crowd(T,sections,point,dim){
  const group=new T.Group(),obj=new T.Object3D(),color=new T.Color()
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),11200)
  let index=0,seed=327
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const s of sections){
   if(s.t>=2)continue
   const [rows,cols]=dim(s.i)
   for(let r=0;r<rows;r++)for(let c=1;c<cols-1;c++){
    if(random()>.72)continue
    const pos=point(s.i,r,c,.86+random()*.17)
    obj.position.copy(pos);obj.scale.set(.37,.51,.35);obj.updateMatrix()
    mesh.setMatrixAt(index,obj.matrix);mesh.setColorAt(index++,color.setHex([0xe6c786,0x3565b3,0xf4f6fd,0xbd4845,0x263451,0x619393][Math.floor(random()*6)]))
    obj.position.y+=.54;obj.scale.set(.21,.24,.21);obj.updateMatrix()
    mesh.setMatrixAt(index,obj.matrix);mesh.setColorAt(index++,color.setHex(random()<.55?0x31272a:0xab7353))
   }
  }
  mesh.count=index;mesh.frustumCulled=false;mesh.raycast=()=>{};group.add(mesh);return group
 }
 function seats(panel,initial){
  const grid=panel.querySelector('#seatScroll .grid')
  if(grid){
   const tip=document.createElement('output')
   tip.className='seatPeek';tip.hidden=true;grid.after(tip)
   const peek=e=>{
    const seat=e.target.closest('[data-id]')
    tip.hidden=!seat
    if(seat)tip.textContent=seat.getAttribute('aria-label')
   }
   grid.onpointerover=grid.onfocusin=peek
   grid.onpointerleave=grid.onfocusout=()=>tip.hidden=true
  }
  if(!motion())return
  const items=panel.querySelectorAll(initial?'#seatScroll button[data-id]':'.chosen[data-id]')
  if(items.length)gsap.from(items,{scale:.72,duration:.24,stagger:{amount:.16},clearProps:'transform'})
 }
 function clock(){
  const t=$('[data-kick]');if(!t)return
  const s=Math.floor((Date.parse(t.dataset.kick+'+05:30')-Date.now())/1000)
  t.textContent=s>0?Math.floor(s/86400)+'d  '+[s/3600,s/60,s].map((v,i)=>String(Math.floor(v)%(i?60:24)).padStart(2,'0')).join(':')+' to go':'Scheduled start passed'
 }
 function dashboard(e){
  const bar=e.target.closest('.trend [data-count]'),tab=e.target.closest('.capacity .tierTabs [data-tier]')
  if(bar){
   bar.parentNode.querySelectorAll('[data-count]').forEach(b=>b.classList.toggle('picked',b===bar))
   bar.closest('.trend').querySelector('output').textContent=bar.lastChild.textContent+' · '+bar.dataset.count+' tickets · ₹'+Number(bar.dataset.value).toLocaleString('en-IN')
  }
  if(tab){
   const box=tab.closest('.capacity'),tier=Number(tab.dataset.tier)
   box.querySelectorAll('[data-tier]').forEach(b=>b.setAttribute('aria-pressed',b===tab))
   box.querySelectorAll('.heat').forEach((row,i)=>{
    const hide=!!tier&&tier!==i+1
    row.classList.toggle('flowHide',hide);row.previousElementSibling.classList.toggle('flowHide',hide)
    if(!hide&&motion())gsap.from(row.children,{y:6,duration:.22,stagger:.008,overwrite:true})
   })
  }
 }
 document.addEventListener('click',dashboard)
 document.addEventListener('keydown',e=>{if(e.target.matches('.trend [data-count]')&&['Enter',' '].includes(e.key)){e.preventDefault();dashboard(e)}})
 document.addEventListener('DOMContentLoaded',()=>{
  const stage=$('#stage')
  document.addEventListener('click',e=>{
   const link=e.target.closest('a[href]')
   if(!motion()||!link||e.defaultPrevented||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||link.target||link.hasAttribute('download')||link.origin!==location.origin||link.hash||!link.matches('.enter,.venues a,.spotActions a,.listing a'))return
   e.preventDefault()
   const cover=document.createElement('div')
   cover.className='routeCurtain';cover.setAttribute('aria-hidden','true')
   document.body.append(cover)
   gsap.from(cover,{scaleY:0,transformOrigin:'bottom',ease:'power2.in',duration:.24,onComplete:()=>location.assign(link.href)})
   window.addEventListener('pageshow',()=>cover.remove(),{once:true})
  })
  if(stage){
   clock();setInterval(clock,1000)
   let touch
   stage.addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true})
   stage.addEventListener('touchend',e=>{
    const p=e.changedTouches[0];if(!touch||!p)return
    const dx=touch.clientX-p.clientX
    if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(touch.clientY-p.clientY))stage.querySelectorAll('.spotNav button')[Number(dx>0)]?.click()
   },{passive:true})
  }
  if(!motion())return
  const art=$('.stadiumArt'),headline=$('main h1 span')
  if(art&&headline){
   headline.innerHTML=headline.textContent.split(' ').map(word=>'<span class="tw:inline-block">'+word+'</span>').join(' ')
   gsap.from(headline.children,{duration:.95,y:28,rotation:3,stagger:.12,ease:'power3.out'})
  }
  const hero=$('.top')||$('header')||$('form')
  if(hero)gsap.from(hero,{y:-12,duration:.6,ease:'power3.out',clearProps:'transform'})
  let magnet
  document.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||!motion())return
   if(art)gsap.to(art,{xPercent:2*(e.clientX/innerWidth-.5),yPercent:2*(e.clientY/innerHeight-.5),duration:.9,overwrite:'auto'})
   const el=e.target.closest('header a,header button,.passBanner,.spotActions a')
   if(magnet&&magnet!==el)gsap.to(magnet,{x:0,y:0,rotationY:0,rotationX:0,overwrite:'auto',duration:.45,clearProps:'transform'})
   magnet=el;if(!el)return
   const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5
   gsap.to(el,el.matches('.passBanner')?{rotationY:x*8,rotationX:-y*8,transformPerspective:800,overwrite:'auto',duration:.3}:{x:x*7,y:y*5,duration:.24,overwrite:'auto'})
  })
  const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
   if(!isIntersecting)return
   observer.unobserve(target)
   if(motion()&&target.matches('.metrics,.overview')){
    const cards=target.querySelectorAll('strong')
    if(cards.length)gsap.from(cards,{y:7,stagger:.055,duration:.4,clearProps:'transform'})
   }
   if(motion())gsap.from(target,{y:14,opacity:.35,duration:.48,clearProps:'transform,opacity'})
  }))
  const watch=(node,remove=false)=>{
   const select='.trend,.capacity,.metrics,.stadiumPass,.overview,.qrPass img,.inlineCode img,#sheet img,.memberHub,.spotCopy'
   const track=v=>remove?observer.unobserve(v):observer.observe(v)
   if(node.matches(select))track(node)
   node.querySelectorAll(select).forEach(track)
  }
  watch(document.body)
  new MutationObserver(records=>records.forEach(r=>{r.removedNodes.forEach(n=>{if(n.nodeType===1)watch(n,true)});r.addedNodes.forEach(n=>{if(n.nodeType===1)watch(n)})})).observe(document.body,{childList:true,subtree:true})
 })
 return {profile,checkout,crowd,seats,crest,loadTeams,follows:title=>favorite.some(c=>title.toUpperCase().split(/\W+/).includes(c))}
})()
