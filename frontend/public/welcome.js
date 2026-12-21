(()=>{
 const g=window.gsap;
 if(!g)return;
 if(SeatzoDeck.motion()){
  const layer=document.createElement('div'),r={layer,p:0}
  layer.className='szCamera'
  layer.innerHTML='<div><strong>Earth  /  Ahmedabad</strong><button type="button">Skip</button></div>'
  const stop=()=>{r.tl?.kill();layer.remove();window.removeEventListener('keydown',key)}
  const key=e=>{if(e.key==='Escape'||e.key==='Tab')stop()}
  layer.style.pointerEvents='auto'
  layer.querySelector('button').onclick=stop
  document.body.append(layer)
  window.addEventListener('keydown',key)
  window.addEventListener('pagehide',stop,{once:true})
  SeatzoGlobe(r,'Ahmedabad',stop,true)
 }
 const media=g.matchMedia();
 if(navigator.maxTouchPoints){
  const moveX=g.quickTo('.stadiumArt','x',{duration:.6}),moveY=g.quickTo('.stadiumArt','y',{duration:.6})
  let base
  SeatzoCinema.orientation(e=>{
   base??=[e.gamma,e.beta]
   moveX(g.utils.clamp(-10,10,(e.gamma-base[0])*.55))
   moveY(g.utils.clamp(-7,7,(e.beta-base[1])*.45))
  })
  window.addEventListener('orientationchange',()=>{base=null})
 }
 media.add('(prefers-reduced-motion: no-preference)',()=>{
  const tl=g.timeline({defaults:{ease:'power3.out',duration:.8}});
  tl.from('.stadiumArt',{scale:1.32,opacity:.2,duration:1.9},0)
    .from('header,.label',{opacity:0,y:-12,stagger:.1},0)
    .from('h1 span,h1 em',{clipPath:'inset(0 0 100% 0)',y:48,stagger:.18,clearProps:'clipPath,transform'},.14)
    .from('p,.enter',{opacity:0,y:16,stagger:.08,clearProps:'opacity,transform'},.4)
    .from('h2,.venues a',{opacity:0,y:16,stagger:.07},.52)
    .fromTo('h1 path',{strokeDashoffset:1},{strokeDashoffset:0,duration:.95,ease:'power2.inOut'},.77);
  // The overlay and photo share a coordinate system so the lights follow the rim at every crop.
  const circuit=document.querySelector('#circuit');
  const lap=circuit.getTotalLength()/2;
  g.set('.stadiumArt svg',{visibility:'visible'});
  for(const [name,size] of [['trail',.22],['trace',.16],['spark',.018]]){
   const dash=lap*size;
   g.fromTo('.'+name,{strokeDasharray:dash+' '+(lap-dash),strokeDashoffset:dash},
    {strokeDashoffset:dash-lap,duration:2.9,ease:'none',repeat:-1})
  }
  g.utils.toArray('.beam').forEach((light,i)=>{
   const side=i%2?1:-1;
   g.fromTo(light,{attr:{transform:'rotate('+(side*39)+')'}},
    {attr:{transform:'rotate('+(-side*32)+')'},duration:2.6+i*.25,ease:'sine.inOut',repeat:-1,yoyo:true})
  });
  tl.to('.stadiumArt',{scale:1.095,duration:5.8,ease:'sine.inOut',repeat:-1,yoyo:true},1.9);
 });
 media.add('(prefers-reduced-motion: no-preference) and (hover:hover) and (min-width:961px)',()=>{
  const x=g.quickTo('.stadiumArt','x',{duration:1}),y=g.quickTo('.stadiumArt','y',{duration:1});
  function glide(e){x((e.clientX/innerWidth-.5)*22);y((e.clientY/innerHeight-.5)*14)}
  window.addEventListener('pointermove',glide);
  return ()=>window.removeEventListener('pointermove',glide)
 })
})();
