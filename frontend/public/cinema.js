window.SeatzoCinema=(()=>{
 const {motion}=SeatzoDeck
 function ripple(id,form){
  if(!motion())return
  const [y,x]=id.split('-').slice(-2).map(Number)
  for(const b of (form||document).querySelectorAll(form?'.seatTiles input':'#seatScroll [data-id]')){
   const [r,c]=(b.dataset.id||b.value).split('-').slice(-2).map(Number),d=Math.hypot(x-c,y-r)
   if(d>3||b.disabled)continue
   gsap.fromTo(form?b.nextElementSibling:b,{filter:'brightness(1.65)',boxShadow:'0 0 16px #ffd176,inset 0 0 7px #ffd176'},{filter:'brightness(1)',boxShadow:'0 0 0 transparent',delay:d*.075,duration:.42,overwrite:true,clearProps:'filter,boxShadow'})
  }
 }
 function unfold(el){
  if(motion())gsap.from(el,{transformPerspective:650,rotationX:-48,transformOrigin:'50% 0',opacity:.3,duration:.46,delay:.06,clearProps:'transform,opacity,transformOrigin'})
 }
 function stream(card,log){
  const node=card.firstChild
  if(!motion()||node?.nodeType!==3)return
  const words=node.data.match(/\S+\s*/g)
  if(!words?.length)return
  const state={n:1}
  node.data=words[0]
  gsap.to(state,{n:words.length,duration:Math.min(2,words.length*.043),ease:'none',onUpdate(){
   const follow=log.scrollHeight-log.clientHeight-log.scrollTop<45
   node.data=words.slice(0,Math.ceil(state.n)).join('')
   if(follow)log.scrollTop=log.scrollHeight
  }})
 }
 function voice(panel){
  const orb=panel.querySelector('.guideHead i')
  if(orb&&motion())gsap.fromTo(orb,{scale:1.22,boxShadow:'0 0 22px #edbf76'},{scale:1,boxShadow:'0 0 0 transparent',duration:.58,overwrite:true,clearProps:'transform,boxShadow'})
 }
 function print(card){
  if(motion())gsap.fromTo(card,{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)',duration:.83,ease:'steps(22)',clearProps:'clipPath'})
 }
 function tilt(el,x,y){
  if(!motion())return
  el.style.setProperty('--foilX',50+45*x+'%')
  gsap.to(el,{transformPerspective:800,rotationY:5*x,rotationX:-4*y,duration:.36,overwrite:'auto',...(!x&&!y?{clearProps:'transform'}:{})})
 }
 let sensor
 function stopTilt(){
  if(!sensor)return
  removeEventListener('deviceorientation',sensor);sensor=null
  document.querySelectorAll('.szTilt[aria-pressed=true]').forEach(b=>{b.setAttribute('aria-pressed','false');tilt(b.previousElementSibling,0,0)})
 }
 addEventListener('pagehide',stopTilt)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTilt()})
 document.addEventListener('close',stopTilt,true)
 document.addEventListener('click',async e=>{
  const b=e.target.closest('.szTilt')
  if(!b)return
  const active=b.getAttribute('aria-pressed')==='true'
  stopTilt()
  if(active||!motion())return
  try{
   if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error()
   if(!b.isConnected)return
   stopTilt()
   b.setAttribute('aria-pressed','true')
   const clamp=n=>Math.max(-1,Math.min(1,n/24))
   let start
   sensor=ev=>{
    if(!b.isConnected||!b.getClientRects().length||!motion())return stopTilt()
    if(ev.gamma==null||ev.beta==null)return
    start??=ev.beta
    tilt(b.previousElementSibling,clamp(ev.gamma),clamp(ev.beta-start))
   }
   addEventListener('deviceorientation',sensor)
  }catch{b.textContent='Tilt unavailable';b.disabled=true}
 })
 document.addEventListener('pointermove',ev=>{
  if(ev.pointerType!=='mouse'||!motion())return
  const el=ev.target.closest('.passBanner,nav button,header button,.opLinks button')
  if(!el)return
  const r=el.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width
  if(el.matches('.passBanner'))tilt(el,2*x-1,(ev.clientY-r.top)*2/r.height-1)
  else el.style.setProperty('--szX',100*x+'%')
 })
 document.addEventListener('pointerout',ev=>{
  const el=ev.target.closest('.passBanner')
  if(el&&!el.contains(ev.relatedTarget)&&!sensor)tilt(el,0,0)
 })
 document.addEventListener('load',ev=>{
  if(!ev.target.matches?.('.inlineCode img,.qrPass img')||!motion())return
  const beam=document.createElement('i')
  beam.className='szBeam';beam.setAttribute('aria-hidden','true')
  ev.target.after(beam)
  gsap.fromTo(beam,{top:'3%'},{top:'96%',duration:.64,onComplete:()=>beam.remove()})
 },true)
 function bounds(el){
  const {left,top,width,height}=el.getBoundingClientRect()
  return {left,top,width,height}
 }
 document.addEventListener('click',e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||!motion())return
  try{
   if(e.target.closest('.enter,.venues a'))sessionStorage.setItem('seatzo.arrive','1')
   const img=e.target.closest('.listing')?.querySelector('.venueShot')
   if(img)sessionStorage.setItem('seatzo.card',JSON.stringify({rect:bounds(img),src:img.pathname||new URL(img.src).pathname,at:Date.now()}))
  }catch{}
 },true)
 function arrive(slug){
  try{
   const info=JSON.parse(sessionStorage.getItem('seatzo.card'))
   sessionStorage.removeItem('seatzo.card')
   if(!info||Date.now()-info.at>12000||!motion()||!/^[a-z0-9-]+$/.test(slug)||info.src!=='/venues/'+slug+'.webp')return
   requestAnimationFrame(()=>{
    const target=document.querySelector('#stage')
    if(!target)return
    const img=new Image()
    img.src=info.src;img.alt='';img.className='szFlight';document.body.append(img)
    gsap.fromTo(img,info.rect,{...bounds(target),ease:'power3.inOut',duration:.6})
    gsap.to(img,{opacity:0,delay:.38,duration:.3,onComplete:()=>img.remove()})
   })
  }catch{}
 }
 async function move(from,to){
  if(!motion()||!from||!to||document.hidden)return
  const ghost=document.createElement('div')
  ghost.textContent=from.textContent;ghost.className='szFlight';document.body.append(ghost)
  await gsap.fromTo(ghost,bounds(from),{...bounds(to),duration:.46,ease:'power2.inOut'})
  ghost.remove()
 }
 const history=new WeakMap()
 function dashboard(box,e){
  const old=history.get(box),sold=new Set(e.sold),values=[]
  history.set(box,{sold,values})
  box.querySelectorAll('.metrics strong').forEach((el,i)=>{
   const end=el.textContent,num=Number(end.replace(/[₹,%\s]/g,'')),state={n:old?.values[i]||0}
   values.push(num)
   if(!motion()||state.n===num||!Number.isFinite(num))return
   gsap.to(state,{n:num,duration:.68,onUpdate:()=>{el.textContent=end.includes('%')?state.n.toFixed(2)+'%':(end.includes('₹')?'₹':'')+Math.round(state.n).toLocaleString('en-IN')},onComplete:()=>el.textContent=end})
  })
  if(!motion())return
  if(!old)gsap.from(box.querySelectorAll('.metrics article'),{opacity:.28,y:16,stagger:.05,duration:.52,clearProps:'transform,opacity'})
  if(!old||old.sold.size!==sold.size)for(const el of box.querySelectorAll('.bar,.trend svg'))gsap.from(el,{scaleX:0,transformOrigin:'left center',duration:.76,clearProps:'transform,transformOrigin'})
  if(old)for(const i of new Set([...sold].filter(k=>!old.sold.has(k)).map(k=>Number(k.split('-')[0])))){
   const el=box.querySelector('[data-a=breakdown][data-v="'+i+'"]')
   if(el)gsap.from(el,{boxShadow:'0 0 22px 8px #fbc55c',duration:1.2,clearProps:'boxShadow'})
  }
 }
 addEventListener('DOMContentLoaded',()=>{
  const logo=document.querySelector('img[src*="seatzo.svg"],.brand')
  if(!motion()||!logo||logo.clientWidth<30)return
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const r=bounds(logo)
  canvas.width=r.width+80;canvas.height=r.height+80
  canvas.style.cssText='position:fixed;pointer-events:none;z-index:9999;left:'+(r.left-40)+'px;top:'+(r.top-40)+'px'
  document.body.append(canvas)
  const state={p:0},dust=Array.from({length:68},()=>[Math.random()*r.width,Math.random()*r.height,Math.random()*70-35,Math.random()*70-35])
  gsap.to(state,{p:1,duration:1.12,onUpdate(){
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#ffda8b';ctx.globalAlpha=1-state.p
   for(const [x,y,a,b] of dust)ctx.fillRect(40+x+a*(1-state.p),40+y+b*(1-state.p),2,2)
  },onComplete:()=>canvas.remove()})
 })
 return {ripple,unfold,voice,stream,print,arrive,move,dashboard}
})()

