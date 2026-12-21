// Coastline samples in coast.json derived from Natural Earth 1:110m land via world-atlas.
// City centres are illustrative. No device location or third-party tiles are needed.
window.SeatzoGlobe=(()=>{
 let points
 const cities={Ahmedabad:[23,72.6],Kolkata:[22.6,88.4],Mumbai:[19,72.9],Chennai:[13.1,80.3],Bengaluru:[13,77.6],'New Delhi':[28.6,77.2],Hyderabad:[17.4,78.5],Jaipur:[26.9,75.8],Mohali:[30.7,76.7],Lucknow:[26.8,80.9],Dharamshala:[32.2,76.3],Indore:[22.7,75.9],Thiruvananthapuram:[8.5,76.9],Pune:[18.5,73.9],Kochi:[10,76.3],'Navi Mumbai':[19,73],Margao:[15.3,74],Guwahati:[26.1,91.7],Bhubaneswar:[20.3,85.8],Melbourne:[-37.8,145],Sydney:[-33.9,151.2],Brisbane:[-27.5,153],London:[51.5,-.1],Johannesburg:[-26.2,28],Dubai:[25.2,55.3],Lahore:[31.5,74.3],Colombo:[6.9,79.9],Barcelona:[41.4,2.2],Madrid:[40.4,-3.7],Manchester:[53.5,-2.2],Liverpool:[53.4,-3],Munich:[48.1,11.6],Dortmund:[51.5,7.5],Milan:[45.5,9.2],Rome:[41.9,12.5],Paris:[48.9,2.4],'Mexico City':[19.4,-99.1],'Rio de Janeiro':[-22.9,-43.2],'East Rutherford':[40.8,-74],Lusail:[25.4,51.5],'Buenos Aires':[-34.6,-58.4]}
 return async function(r,city,stop,home=false){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  r.layer.prepend(canvas)
  try{
   points??=await fetch('/coast.json',{signal:AbortSignal.timeout(3000)}).then(x=>x.json())
   if(!r.layer.isConnected)return
   const rad=Math.PI/180,[lat,lon]=cities[city]||[20,75]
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
    .to(r,{p:2,duration:home?.55:1.7,ease:'power2.inOut'},1.9)
  }catch{if(r.layer.isConnected)stop()}
 }
})()
