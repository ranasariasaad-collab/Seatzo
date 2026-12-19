(()=>{
 const g=window.gsap;
 if(!g)return;
 const media=g.matchMedia();
 media.add('(prefers-reduced-motion: no-preference)',()=>{
  const tl=g.timeline({defaults:{ease:'power3.out',duration:.8}});
  tl.from('.scene img',{scale:1.12,opacity:.15,duration:1.65},0)
    .from('header,.label',{opacity:0,y:-12,stagger:.1},0)
    .from('h1 span,h1 em',{clipPath:'inset(0 0 100% 0)',y:24,stagger:.12,clearProps:'clipPath,transform'},.14)
    .from('p,.enter',{opacity:0,y:16,stagger:.08,clearProps:'opacity,transform'},.4)
    .from('h2,.venues a',{opacity:0,y:16,stagger:.07},.52)
    .fromTo('h1 path',{strokeDashoffset:1},{strokeDashoffset:0,duration:.95,ease:'power2.inOut'},.77);
  const ambient=g.timeline();
  const pause=document.querySelector('.pauseMotion');
  function toggle(){
   ambient.paused(!ambient.paused());
   pause.setAttribute('aria-label',ambient.paused()?'Play animation':'Pause animation');
   document.body.classList.toggle('still',ambient.paused())
  }
  pause.hidden=false;
  pause.addEventListener('click',toggle);
  const beams=g.utils.toArray('.beams i');
  beams.forEach((beam,i)=>{
   const sign=i?-1:1;
   ambient.fromTo(beam,{rotation:sign*-35},{rotation:sign*35,duration:6+i,delay:i*.6,repeat:-1,yoyo:true,ease:'sine.inOut'},0);
   ambient.to(beam,{opacity:.85,duration:2.8,delay:i*.6,repeat:-1,yoyo:true,ease:'sine.inOut'},0)
  });
  ambient.fromTo('.scene img',{scale:1},{scale:1.05,duration:12,delay:1.65,repeat:-1,yoyo:true,immediateRender:false,ease:'sine.inOut'},0);
  return ()=>{
   pause.hidden=true;
   pause.removeEventListener('click',toggle);
   pause.setAttribute('aria-label','Pause animation');
   document.body.classList.remove('still')
  }
 });
 media.add('(prefers-reduced-motion: no-preference) and (hover:hover) and (min-width:961px)',()=>{
  const x=g.quickTo('.scene img','x',{duration:1}),y=g.quickTo('.scene img','y',{duration:1});
  function glide(e){if(document.body.classList.contains('still'))return;x((e.clientX/innerWidth-.5)*22);y((e.clientY/innerHeight-.5)*14)}
  window.addEventListener('pointermove',glide);
  return ()=>window.removeEventListener('pointermove',glide)
 })
})();
