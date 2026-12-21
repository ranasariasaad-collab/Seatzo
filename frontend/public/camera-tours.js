const CameraTours=(()=>{
 const {motion}=SeatzoDeck
 let run=null
 const sun={value:new THREE.Vector3(0,0,0)}
 function field(material){
  material.onBeforeCompile=shader=>{
   shader.uniforms.sunOffset=sun
   shader.fragmentShader='uniform vec3 sunOffset;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 pitch=(vUv-.5)*2.;
    vec2 roof=pitch-sunOffset.xy;
    float edge=length(roof)+.013*cos(atan(roof.y,roof.x)*32.);
    float shade=smoothstep(1.02,1.09,edge);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.57,.72),shade*sunOffset.z);
   `)
  }
 }
 function sunlight(hour){
  const t=hour??(typeof show!=='undefined'&&show?.time?show.time.split(':').reduce((n,x,i)=>n+Number(x)/60**i,0):14)
  const angle=(t-6)*Math.PI/12,lit=!night&&t>=6&&t<18.6
  const target={x:Math.cos(angle)*.8,y:-.15,z:lit?.85:0}
  if(motion())gsap.to(sun.value,{...target,duration:.7,overwrite:true,onUpdate:()=>previousView=''})
  else Object.assign(sun.value,target)

  previousView=''
 }
 function stop(land=false){
  if(!run)return
  const r=run;run=null;r.tl?.kill();r.layer.remove()
  r.objects?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  r.objects?.removeFromParent?.()
  if(r.objects)sc.remove(r.objects)
  if(land!==true&&r.venue===G&&S.mode==='orbit')resetOrbit(true)
  previousView=''
 }
 function begin(label){
  if(S.mode!=='orbit'||tw||!G)return toast('Return to the stadium overview first.')
  if(!motion())return toast('Camera tours are paused in reduced motion or Easy read.')
  stop();setTour(false);resetOrbit(true)
  const layer=document.createElement('div')
  layer.className='szCamera'
  layer.innerHTML='<div><strong></strong><button type="button">Skip</button></div>'
  layer.querySelector('strong').textContent=label
  layer.querySelector('button').onclick=stop
  document.body.append(layer)
  run={venue:G,layer,p:0}
  return run
 }
 async function globe(){
  const r=begin('Earth  /  '+S.st.city)
  if(!r)return
  return SeatzoGlobe(r,S.st.city,stop)
 }
 function spider(){
  const r=begin('Spidercam  /  '+S.st.name)
  if(!r)return
  const a=A.a*.58,b=A.b*.58
  r.path=new THREE.CatmullRomCurve3([cam.position.clone(),V(a,30,b),V(0,14,b*.45),V(-a,9,0),V(0,20,-b),V(a,15,0),V(0,26,b),cam.position.clone()])
  r.tl=gsap.to(r,{p:1,duration:13,ease:'sine.inOut',onComplete:stop})
 }
 function tunnel(){
  const r=begin('Player tunnel  /  '+S.st.name)
  if(!r)return
  const group=r.objects=new THREE.Group()
  sc.add(group)
  const wall=(x,y,z,w,h,d,color)=>{
   const obj=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color}))
   obj.position.set(x,y,z);group.add(obj)
  }
  // Temporary broadcast set just inside the pitch boundary, facing the centre.
  const start=A.b*.78
  for(const sign of [-1,1]){
   wall(sign*2,1.95,start-6,.12,3.9,16,0x11243a)
   wall(sign*1.92,1.1,start-6,.05,.095,16,0xd3a968)
  }
  wall(0,3.9,start-6,4,.1,16,0x071221);wall(0,.16,start-6,4,.1,16,0x202e40)
  for(let i=0;i<8;i++){
   wall(0,3.79,start-2*i,2.7,.06,.17,0xffeaba)
   for(const sign of [-1,1])wall(sign*1.87,1.98,start-2*i,.08,3.6,.16,0x334660)
  }
  r.path=new THREE.CatmullRomCurve3([V(0,1.8,start+1),V(0,1.75,start-8),V(0,1.85,start-15),V(0,2.1,start-19),V(2,5,7)])
  r.tunnel=true
  r.tl=gsap.timeline({onComplete:()=>{if(run!==r)return;stop(true);selectSec(4,{r:4,c:6})}})
   .to(r,{p:1,duration:4.2,ease:'sine.inOut'})
 }
 function frame(){
  const r=run
  if(!r)return false
  if(G!==r.venue||S.mode!=='orbit'||tw||!motion()){stop();return false}
  if(r.path){
   r.path.getPoint(Math.min(1,r.p),cam.position)
   look.set(0,r.tunnel?1.6:1,0)
   if(!r.tunnel)look.x=cam.position.z*.18
   if(r.tunnel){
    cam.fov=74;cam.updateProjectionMatrix()
    cam.position.y+=Math.sin(r.p*30)*.025
    if(r.p>.77)r.objects.visible=false
   }else updateAppearanceForFlight(r.p)
  }else{
   const k=Math.min(1,Math.max(0,2-r.p))
   cam.position.copy(orbitPos(O.th-k*.68,O.ph*(1-k)+.06*k).multiplyScalar(1+k*1.7))
   look.set(0,O.y,0)
  }
  cam.lookAt(look);R.render(sc,cam);return true
 }
 function updateAppearanceForFlight(t){
  G.userData.sky.visible=t>.12&&t<.91
  for(const m of roof)m.material.opacity=G.userData.sky.visible?.97:.105
 }
 function controls(){
  const host=document.createElement('div');host.className='szTools'
  for(const [name,fn] of choices)host.append(MatchTools.button(name,()=>{dismiss();fn()}))
  $('#applyScene').before(host)
 }
 const choices=[['Globe zoom',globe],['Spidercam',spider],['Tunnel to seat',tunnel]]
 function init(){
  SeatzoDeck.actions.unshift(...choices)
  document.addEventListener('keydown',ev=>{if(run&&ev.key==='Escape'){ev.stopImmediatePropagation();stop()}},true)
  document.addEventListener('pointerdown',ev=>{if(run&&!run.layer.contains(ev.target))stop()},true)
  window.addEventListener('pagehide',stop)
  const params=new URLSearchParams(location.search)
  const arrive=()=>{
   if(!motion()||inPicker||S.mode!=='orbit'||tw||!$('#modal').hidden)return
   if(['poll','seat','booking','authenticator'].some(k=>params.has(k)))return
   try{if(document.referrer.split('?')[0]===location.origin+'/'&&performance.getEntriesByType('navigation')[0]?.type==='navigate'&&sessionStorage.getItem('seatzo.fromWelcome')===location.href){
    sessionStorage.removeItem('seatzo.fromWelcome');return
   }}catch{}
   globe()
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrive,{once:true})
  else arrive()
 }
 return {field,sunlight,frame,controls,init,stop}
})()
