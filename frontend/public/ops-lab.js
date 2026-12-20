window.OpsLab=(()=>{
 const {popup,motion,rs,safe}=SeatzoDeck,{button}=MatchTools
 const ist=at=>new Date(at+19800000).toISOString().slice(0,10)
 function flags(e){
  const seen=new Set(),messages=[]
  const byOrder=new Map()
  for(const t of e.records)if(!t.cancelled)byOrder.set(t.order,(byOrder.get(t.order)||0)+1)
  for(const [order,n] of byOrder)if(n>8)messages.push('Over eight active seats · '+order)
  const burst=e.records.map(t=>t.cancelled).filter(Boolean).sort((a,b)=>a-b)
  if(burst.some((time,i)=>i>=4&&time-burst[i-4]<=60000))messages.push('Five or more seat cancellations within one minute. Check group cancellations before acting.')
  for(const t of e.records){
   if(t.cancelled)continue
   if(seen.has(t.seat))messages.push('Duplicate active seat · '+t.no+' row '+(t.r+1)+' seat '+(t.c+1))
   seen.add(t.seat)
   if(e.blocked.includes(t.seat)||e.legacy.includes(t.seat))messages.push('Seat also blocked or reserved separately · '+t.no+' row '+(t.r+1)+' seat '+(t.c+1))
  }
  for(const log of e.log.filter(x=>x.msg.includes('Duplicate scan')))messages.push(log.msg+' · '+new Date(log.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST')
  return messages
 }
 function mount(box,get,id){
  const e=get(),el=document.createElement('article'),warnings=flags(e)
  el.className='szLab'
  el.innerHTML='<small>EVENT INSIGHTS · LAST 7 DAYS · IST</small><h2>Reservation value</h2><div class="szChart"></div><output></output><div class="szTools"></div><div class="szWarning"></div>'
  box.querySelector('.metrics').after(el)
  const days=Array.from({length:7},(_,i)=>ist(e.now-(6-i)*86400000))
  const series=days.map(day=>e.records.reduce((sum,t)=>!t.cancelled&&ist(+t.at)===day?sum+t.price:sum,0))
  const chart=el.querySelector('.szChart'),out=el.querySelector('output'),tools=el.querySelector('.szTools')
  series.forEach((value,i)=>{
   const desc=days[i]+' · '+rs(value)+' simulated'
   const b=document.createElement('button');b.type='button';b.title=desc;b.setAttribute('aria-label',desc)
   b.innerHTML='<i style="height:'+value*78/Math.max(1,...series)+'%"></i>'+days[i].slice(8)
   b.onclick=()=>out.textContent=desc;chart.append(b)
  })
  out.textContent=rs(series.reduce((a,b)=>a+b,0))+' total · Tap a day for details'
  if(motion())gsap.from(chart.querySelectorAll('i'),{scaleY:0,duration:.55,stagger:.05,ease:'power3.out'})
  tools.append(button('3D occupancy',()=>heat(get)),button('AI analysis',()=>analysis(id)),button('Create poster',()=>poster(get())),button('History',()=>history(get())))
  el.querySelector('.szWarning').textContent=warnings.length?warnings.length+' flags for review · Check history':'No overlapping assignments or duplicate scans detected in current records.'
 }
 function history(e){
  const d=popup('Event history','<p>Latest '+e.log.length+' actions · IST · Up to 100 per event</p><input type="search" placeholder="Filter actions" aria-label="Filter actions"><div class="szHistory"></div>')
  const search=d.querySelector('input'),box=d.querySelector('.szHistory')
  function draw(){
   const lines=flags(e).map(s=>'Review · '+s).concat(e.log.map(x=>new Date(x.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' · '+(x.role||'Event')+' · '+x.msg))
   box.replaceChildren()
   for(const line of lines.filter(s=>s.toLowerCase().includes(search.value.toLowerCase()))){
    const p=document.createElement('p');p.textContent=line;box.append(p)
   }
   if(!box.children.length)box.textContent='No matching actions.'
  }
  search.oninput=draw;draw()
 }
 function analysis(id){
  const d=popup('Booking analysis','<p>Gemini receives event totals only. Standalone stadium orders are excluded.</p><output class="szReadout"></output>')
  const run=button('Analyze with Gemini',async()=>{
   run.disabled=true
   const text=d.querySelector('output');text.textContent='Checking active event bookings…'
   try{
    const data=await ownerRequest('insight',{id}),t=data.totals
    text.textContent=t.activeOrders+' orders · '+t.activeEventSeats+' seats · '+rs(t.simulatedINR)+' simulated\n\n'+(data.text||'Local summary · Lower '+t.lower+' · Upper '+t.upper+' · VIP '+t.vip+'. AI unavailable or cooling down. Try again later.')
   }catch{ text.textContent='Could not load analytics. Check your admin session.' }
   finally{run.disabled=false}
  })
  d.append(run)
 }
 function poster(e){
  const d=popup('Match poster','<canvas class="szPoster" width="1080" height="1350"></canvas>')
  const c=d.querySelector('canvas'),ctx=c.getContext('2d'),image=new Image()
  function draw(){
   ctx.fillStyle='#061425';ctx.fillRect(0,0,1080,1350)
   if(image.naturalWidth)ctx.drawImage(image,0,0,1080,720)
   const g=ctx.createLinearGradient(0,0,0,720);g.addColorStop(0,'#04112177');g.addColorStop(.36,'#07142718');g.addColorStop(1,'#061425')
   ctx.fillStyle=g;ctx.fillRect(0,0,1080,720)
   const text=(s,size,y,color='#ffdf9d')=>{ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.fillText(s,74,y,932)}
   text('SEATZO    /    MATCHDAY',38,105);text(e.category.toUpperCase(),34,690)
   const parts=e.title.split(' · ')
   text(parts.shift(),100,825,'#ffffff');text(parts.join(' · '),56,905)
   text(e.venue,49,1035,'#ffffff');text(e.date+'    /    '+e.time+' IST',45,1112)
   text('Simulation only · No admission or payment',30,1260,'#bacbdf')
  }
  image.onload=draw;image.src='/venues/'+encodeURIComponent(e.stadium)+'.webp';draw()
  d.append(button('Download PNG',()=>c.toBlob(blob=>{if(blob)download(blob,'Seatzo-match.png')})))
 }
 function heat(get){
  const d=popup('Live stand occupancy','<p>Drag to rotate · Tap a stand. Blue means empty, gold to coral means increasing reservations.</p><canvas class="szHeat"></canvas><select aria-label="Inspect stand"></select><output class="szReadout"></output>')
  const canvas=d.querySelector('canvas'),menu=d.querySelector('select'),note=d.querySelector('output')
  const T=window.THREE
  let renderer,group,camera,scene,blocks=[],selected=0
  const event=get()
  for(const s of event.stands)menu.add(new Option('Stand '+s.no,s.i))
  const render=()=>{if(renderer)renderer.render(scene,camera)}
  try{
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
   renderer.setSize(960,600,false)
   scene=new T.Scene();group=new T.Group();scene.add(group)
   camera=new T.PerspectiveCamera(36,1.6,.1,100);camera.position.set(0,10,10);camera.lookAt(0,.4,0)
   scene.add(new T.HemisphereLight(0xffffff,0x67809b,1.35))
   const light=new T.DirectionalLight(0xffe1af,.8);light.position.set(1,5,3);scene.add(light)
   const pitch=new T.Mesh(new T.CylinderGeometry(1.98,2,.15,60),new T.MeshPhongMaterial({color:0x13594c}));group.add(pitch)
   const step=Math.PI/10
   for(const s of event.stands){
    const tier=[0,2,1][s.t],r=2.06+tier*.76
    const shape=new T.Shape()
    shape.absarc(0,0,r+.68,.02,step-.02,false);shape.absarc(0,0,r,step-.02,.02,true);shape.closePath()
    const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.26,bevelEnabled:false}),new T.MeshPhongMaterial())
    m.rotation.x=-Math.PI/2;m.rotation.z=s.p*step;m.userData.base=.1+tier*.42
    blocks.push(m);group.add(m)
   }
   group.scale.x=1.19
   let start,turn
   canvas.onpointerdown=x=>{start=x.clientX;turn=group.rotation.y;canvas.setPointerCapture(x.pointerId)}
   canvas.onpointermove=x=>{if(start==null)return;group.rotation.y=turn+(x.clientX-start)*.013;render()}
   canvas.onpointercancel=()=>start=null
   canvas.onpointerup=x=>{
    const moved=Math.abs(start-x.clientX)>4;start=null;if(moved)return
    const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
    ray.setFromCamera({x:(x.clientX-r.left)*2/r.width-1,y:1-2*(x.clientY-r.top)/r.height},camera)
    const hit=ray.intersectObjects(blocks)[0]
    if(hit){menu.value=blocks.indexOf(hit.object);update()}
   }
   if(motion())gsap.from(group.rotation,{y:-.7,duration:.85,onUpdate:render})
  }catch{renderer?.dispose();renderer=null;canvas.hidden=true}
  let previous
  function update(){
   const e=get()
   if(!e||!d.isConnected)return
   selected=Number(menu.value)
   const counts=()=>Array(60).fill(0),taken=counts(),held=counts(),blocked=counts()
   for(const [keys,arr] of [[e.sold,taken],[e.held,held],[e.blocked,blocked]])for(const k of keys)arr[Number(k.split('-')[0])]++
   e.stands.forEach((s,i)=>{
    const cap=(i>=40?24:140)-blocked[i],ratio=Math.min(1,taken[i]/Math.max(cap,1)),m=blocks[i]
    if(m){
     m.material.color.set(!cap?0x454a51:!taken[i]?0x20486a:0xf0c582)
     if(taken[i]&&cap)m.material.color.lerp(new T.Color(0xff4b34),ratio)
     m.position.y=m.userData.base+ratio*.45+(i===selected?.25:0)
     const glow=m.material.emissive
     glow.set(i===selected?0x367d82:0)
     if(previous&&taken[i]>previous[i]&&motion())gsap.from(glow,{r:1,g:.66,b:.16,duration:1.6,onUpdate:render,overwrite:true})
    }
    if(i===selected)note.textContent=s.name+' · '+taken[i]+' / '+cap+' reserved · '+held[i]+' held · '+blocked[i]+' blocked'
   })
   previous=taken
   render()
  }
  menu.onchange=update;update()
  const timer=setInterval(()=>{if(!d.isConnected)cleanup();else update()},4000)
  function cleanup(){
   clearInterval(timer)
   if(group){window.gsap?.killTweensOf(group.rotation);group.children.forEach(m=>{window.gsap?.killTweensOf(m.material.emissive);m.geometry.dispose();m.material.dispose()})}
   renderer?.dispose();renderer?.forceContextLoss();renderer=null
  }
  d.addEventListener('close',cleanup,{once:true})
 }
 return {mount}
})()
