// All effects are simulated locally in the existing Three.js scene.
const Weather=(()=>{
 let type='clear',rain,last=0,lightTime=0
 function drops(){
  const n=innerWidth<700?900:2100
  const geometry=new THREE.BufferGeometry(),array=new Float32Array(n*6)
  for(let i=0;i<array.length;i+=6){
   array[i]=Math.random()*270-135;array[i+1]=Math.random()*150-20;array[i+2]=Math.random()*270-135
   array[i+3]=array[i]+.13;array[i+4]=array[i+1]-.95;array[i+5]=array[i+2]
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(array,3))
  const mesh=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xc2dafa,transparent:true,opacity:.43,depthWrite:false}))
  mesh.frustumCulled=false;sc.add(mesh);return mesh
 }
 function tick(now){
  if(type!=='rain'||!rain||now-last<(innerWidth<700?46:32)||!SeatzoDeck.motion())return false
  const speed=Math.min(.09,(now-last)/1000)*32;last=now
  const attr=rain.geometry.attributes.position,a=attr.array
  for(let i=0;i<a.length;i+=6){
   a[i+1]-=speed
   if(a[i+1]<-20)a[i+1]+=150
   a[i+4]=a[i+1]-.95
  }
  attr.needsUpdate=true;return true
 }
 function set(value){
  type=value
  if(type==='rain'&&!rain)rain=drops()
  if(rain)rain.visible=type==='rain'
  const density=type==='fog'?.0068:type==='rain'?.003:.00018
  if(SeatzoDeck.motion())gsap.to(sc.fog,{density,duration:.85,onUpdate:()=>previousView='',overwrite:true})
  else sc.fog.density=density
  previousView=''
 }
 function lighting(sunset){
  if(!G)return
  set(type)
  const sky=G.userData.sky.material.uniforms.nightMix
  const tint=sunset?0xff9856:night?0xd9eaff:0xfff0d9
  const fog=sunset?0xd59377:night?0x211831:0x96b1c5
  const to=(obj,values)=>{
   if(SeatzoDeck.motion())gsap.to(obj,{...values,duration:1.15,overwrite:true,onUpdate:()=>previousView=''})
   else Object.assign(obj,values)
  }
  function tone(color,target){
   const {r,g,b}=new THREE.Color(target);to(color,{r,g,b})
  }
  tone(dl.color,tint);tone(sc.fog.color,fog)
  to(sky,{value:sunset?.44:night?1:0})
  to(dl.position,{x:sunset?-190:120,y:sunset?52:200})
  lightTime=night&&SeatzoDeck.motion()?performance.now():0
  if(lightTime){hemi.intensity=.26;to(hemi,{intensity:.88})}
 }
 function strength(time){
  if(!lightTime||!SeatzoDeck.motion())return 1
  const t=Math.min(1,(time-lightTime)/1350)
  if(t>=1)lightTime=0
  return Math.max(.02,t)
 }
 function controls(){
  const box=document.createElement('div');box.className='szTools'
  for(const label of ['Clear','Rain','Fog']){
   const value=label.toLowerCase()
   const b=MatchTools.button(label,()=>{set(value);for(const x of box.children)x.setAttribute('aria-pressed',x===b)})
   b.setAttribute('aria-pressed',type===value);box.append(b)
  }
  document.querySelector('#applyScene').before(box)
 }
 return {tick,lighting,controls,strength}
})()
