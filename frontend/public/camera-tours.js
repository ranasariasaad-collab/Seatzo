// Coastline samples in coast.json derived from Natural Earth 1:110m land via world-atlas.
// City centres are illustrative. No device location or third-party tiles are needed.
const CameraTours=(()=>{
 const {motion}=SeatzoDeck
 const cities={Ahmedabad:[23,72.6],Kolkata:[22.6,88.4],Mumbai:[19,72.9],Chennai:[13.1,80.3],Bengaluru:[13,77.6],'New Delhi':[28.6,77.2],Hyderabad:[17.4,78.5],Jaipur:[26.9,75.8],Mohali:[30.7,76.7],Lucknow:[26.8,80.9],Dharamshala:[32.2,76.3],Indore:[22.7,75.9],Thiruvananthapuram:[8.5,76.9],Pune:[18.5,73.9],Kochi:[10,76.3],'Navi Mumbai':[19,73],Margao:[15.3,74],Guwahati:[26.1,91.7],Bhubaneswar:[20.3,85.8],Melbourne:[-37.8,145],Sydney:[-33.9,151.2],Brisbane:[-27.5,153],London:[51.5,-.1],Johannesburg:[-26.2,28],Dubai:[25.2,55.3],Lahore:[31.5,74.3],Colombo:[6.9,79.9],Barcelona:[41.4,2.2],Madrid:[40.4,-3.7],Manchester:[53.5,-2.2],Liverpool:[53.4,-3],Munich:[48.1,11.6],Dortmund:[51.5,7.5],Milan:[45.5,9.2],Rome:[41.9,12.5],Paris:[48.9,2.4],'Mexico City':[19.4,-99.1],'Rio de Janeiro':[-22.9,-43.2],'East Rutherford':[40.8,-74],Lusail:[25.4,51.5],'Buenos Aires':[-34.6,-58.4]}
 let run=null,points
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
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  r.layer.prepend(canvas)
  try{
   points??=await fetch('/coast.json',{signal:AbortSignal.timeout(3000)}).then(x=>x.json())
   if(run!==r)return
   const rad=Math.PI/180,[lat,lon]=cities[S.st.city]||[20,75]
   const w=canvas.width=Math.min(1600,innerWidth*1.4),h=canvas.height=w*innerHeight/innerWidth
   const radius=Math.min(w,h)*.36
   const paint=()=>{
    const t=r.p,k=1-(1-t)**3,lambda=(lon-100*(1-k))*rad,phi=lat*rad*k
    const cp=Math.cos(phi),sp=Math.sin(phi)
    ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2)
    const glow=ctx.createRadialGradient(-radius*.3,-radius*.4,1,0,0,radius)
    glow.addColorStop(0,'#23486a');glow.addColorStop(.94,'#091932');glow.addColorStop(1,'#39648a')
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fillStyle=glow;ctx.fill()
    for(let i=0;i<points.length;i+=2){
     const a=points[i]*rad/10-lambda,b=points[i+1]*rad/10,c=Math.cos(b),s=Math.sin(b)
     const z=c*Math.cos(a)*cp+s*sp
     if(z<0)continue
     const x=c*Math.sin(a),y=s*cp-c*Math.cos(a)*sp
     ctx.globalAlpha=.3+.7*z;ctx.fillStyle='#eed6a2';ctx.fillRect(x*radius,-y*radius,radius*.009,radius*.009)
    }
    ctx.globalAlpha=t;ctx.strokeStyle='#fff0bc';ctx.lineWidth=2
    ctx.beginPath();ctx.arc(0,0,5+15*(1-t),0,Math.PI*2);ctx.stroke();ctx.restore()
   }
   r.tl=gsap.timeline({onComplete:stop}).to(r,{p:1,duration:1.35,ease:'none',onUpdate:paint})
    .to(canvas,{scale:9,duration:1.05,ease:'power3.in'})
    .to(canvas,{opacity:0,duration:.54},1.94)
    .to(r,{p:2,duration:1.7,ease:'power2.inOut'},1.9)
  }catch{if(run===r)stop()}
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
  let arrive=false
  try{arrive=sessionStorage.getItem('seatzo.arrive')==='1'}catch{}
  if(arrive){
   sessionStorage.removeItem('seatzo.arrive')
   if(motion()&&!room&&!inPicker&&!location.search.includes('poll'))globe()
  }
 }
 return {field,sunlight,frame,controls,init,stop}
})()
