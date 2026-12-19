(()=>{
 const g=window.gsap;
 if(!g)return;
 const media=g.matchMedia();
 media.add('(prefers-reduced-motion: no-preference)',()=>{
  const tl=g.timeline({defaults:{ease:'power3.out',duration:.8}});
  tl.from('.scene img',{scale:1.12,opacity:.15,duration:1.65},0)
    .from('header,.label',{opacity:0,y:-12,stagger:.1},0)
    .from('h1 span,h1 em',{clipPath:'inset(0 0 100% 0)',y:24,stagger:.12},.14)
    .from('p,.enter',{opacity:0,y:16,stagger:.08,clearProps:'opacity,transform'},.4)
    .from('h2,.venues a',{opacity:0,y:16,stagger:.07},.52);
 });
 media.add('(prefers-reduced-motion: no-preference) and (hover:hover) and (min-width:961px)',()=>{
  const x=g.quickTo('.scene img','x',{duration:1}),y=g.quickTo('.scene img','y',{duration:1});
  function glide(e){x((e.clientX/innerWidth-.5)*22);y((e.clientY/innerHeight-.5)*14)}
  window.addEventListener('pointermove',glide);
  return ()=>window.removeEventListener('pointermove',glide)
 })
})();
