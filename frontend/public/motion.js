/* Shared motion for the stadium, event catalog and organizer. */
(()=>{
 const g=window.gsap;
 if(!g)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const active=new Map();
 const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
 function sequence(key,build){
  active.get(key)?.progress(1);
  if(reduced.matches||document.hidden||document.documentElement.classList.contains("easyRead"))return;
  const tl=g.timeline({paused:true,defaults:{duration:.46,ease:'power3.out'}});
  build(tl);
  if(!tl.duration())return;
  active.set(key,tl);
  tl.eventCallback('onComplete',()=>active.delete(key)).play()
 }
 function enter(tl,nodes,from,start=0,stagger=.045){
  const targets=nodes.filter(node=>node&&node.getClientRects().length);
  if(!targets.length)return;
  // Revert only styles owned by this entrance, preserving existing CSS transforms.
  tl.from(targets,{opacity:0,...from,stagger,immediateRender:true,
   clearProps:from.clipPath?'opacity,clipPath':'opacity,transform'},start)
 }
 // Reveal newly visible rows once. Rebuilt filters discard the previous observers.
 let catalog;
 function watchListings(){
  catalog?.disconnect();
  if(reduced.matches||!window.IntersectionObserver)return;
  catalog=new IntersectionObserver(entries=>{
   const visible=entries.filter(e=>e.isIntersecting).map(e=>e.target);
   visible.forEach((card,i)=>{
    catalog.unobserve(card);
    if(!card.isConnected||card.matches(':focus-within')||card.getBoundingClientRect().top<0)return;
    sequence(card,tl=>enter(tl,[card],{y:18,duration:.42},Math.min(i,3)*.055))
   })
  },{rootMargin:'0px 0px 24px'});
  all('#upcoming .listing').forEach(card=>catalog.observe(card))
 }
 const motion={
  watchListings,
  account(menu){
   sequence('account',tl=>{
    enter(tl,[menu],{y:-7,duration:.24});
    enter(tl,all('.member,button,.exploreLabel',menu),{x:-6,duration:.23},.025,.021)
   })
  },
  fixture(direction){
   sequence('fixture',tl=>{
    enter(tl,all('#featured time'),{y:12*direction,duration:.32});
    enter(tl,all('#featured strong,#featured small'),{x:22*direction,duration:.4},.025,.055);
    enter(tl,all('#featured b'),{scale:.9,duration:.36,ease:'back.out(1.6)'},.09)
   })
  },
  flyIn:g.parseEase('power2.inOut'),
  venue(){
   sequence('venue',tl=>{
    enter(tl,all('#info .sport,#info .sub'),{x:-12},.04,.13);
    enter(tl,all('#info h1'),{clipPath:'inset(0% 100% 0% 0%)',duration:.72,ease:'power3.inOut'});
    enter(tl,all('#dock button'),{x:-16},.18,.055);
    enter(tl,all('#rail>button,#rail>.zoom'),{x:10,scale:.9,duration:.38},.2,.04);
    enter(tl,all('#lightMode button,#tourView svg'),{y:-7,duration:.38},.1,.06)
   })
  },
  panel(panel){
   if(panel.id==='upcoming'&&panel.querySelector('.listing'))return watchListings();
   sequence('panel',tl=>{
    if(panel.id==='eventLibrary'){
     enter(tl,all('h2,input,#libraryCount',panel),{y:7,duration:.3});
     enter(tl,all('.libraryRows .row:not([hidden])',panel).slice(0,7),{x:-10,duration:.32},.05,.035);
     return
    }
    if(panel.closest('.operations')){
     enter(tl,all('.trend i',panel),{scaleY:0,duration:.52},.08,.045);
     enter(tl,all('.scanBox .row,.reportPair>article,.capacity .heat',panel).slice(0,6),{y:10,duration:.37},.09,.045)
    }
    const cards=panel.querySelector('.metrics');
    const list=cards?cards.children:panel.children;
    enter(tl,Array.from(list).filter(n=>!n.hidden).slice(0,6),{y:12,duration:.34},0,.035)
   })
  },
  activeTab(button){
   if(!button)return;
   sequence('tab',tl=>enter(tl,all('.workspaceIcon',button),{rotation:-18,scale:.7,duration:.34,ease:'back.out(1.7)'}))
  },
  dashboard(){
   sequence('dashboard',tl=>{
    enter(tl,all('.overview>div'),{y:16,rotationX:-12,transformPerspective:800},0,.065);
    enter(tl,all('.operations #stage>small,.operations #stage>h1'),{x:-14},0,.06);
    enter(tl,all('.operations .opLinks button,.operations nav button'),{y:7,duration:.32},.03,.035)
   })
  },
  featured(){
   sequence('feature',tl=>{
    enter(tl,all('.spotImage'),{scale:1.065,duration:.95});
    enter(tl,all('.spotCopy>*'),{x:-18},.04,.055)
   })
  },
  seat(delta){
   sequence('seat',tl=>{
    enter(tl,all('#rowNumber'),{x:delta*10,duration:.24});
    enter(tl,all('#previewPrice'),{y:5,duration:.22},.04)
   })
  },
  dialog(root){
   sequence('dialog',tl=>{
    enter(tl,all('h2,.arenaHeader,.tabs,.passBanner',root).slice(0,4),{y:8,duration:.3});
    enter(tl,all('.pinSummary',root),{x:-10,duration:.3},.04);
    enter(tl,all('.viewGrid>div',root),{y:14,scale:.975,duration:.42},.06,.065);
    enter(tl,all('.seatPhoto img',root),{scale:1.1,duration:.68},.08,.065);
    enter(tl,all('.seatFacts,.seatActions',root),{y:6,duration:.32},.13,.035)
   })
  }
 };
 window.SeatzoMotion=motion;
 // Animate feedback independently of form rendering, so typing keeps its focus.
 document.addEventListener('click',ev=>{
  const control=ev.target.closest?.('button,.opLinks a,.venues a,.listing a')
  if(!control||!control.isConnected||control.disabled||control.closest('#seatScroll,.heat,.bowlPlan')||reduced.matches||document.documentElement.classList.contains('easyRead'))return
  const bounds=control.getBoundingClientRect()
  if(!bounds.width)return
  const ring=document.createElement('span')
  Object.assign(ring.style,{position:'fixed',pointerEvents:'none',zIndex:2147483000,left:bounds.left+'px',top:bounds.top+'px',width:bounds.width+'px',height:bounds.height+'px',borderRadius:getComputedStyle(control).borderRadius,boxShadow:'0 0 0 1.5px #ffda92',opacity:.78})
  control.closest('dialog')?.open?control.closest('dialog').append(ring):document.body.append(ring)
  g.to(ring,{scaleX:1+10/bounds.width,scaleY:1+10/bounds.height,opacity:0,duration:.38,ease:'power2.out',onComplete:()=>ring.remove()})
 })
 document.addEventListener('click',ev=>{
  const btn=ev.target.closest?.('button[aria-controls],.fixtureFilters button,.viewSwitch button,.szTiers button')
  if(!btn)return
  const panel=document.getElementById(btn.getAttribute('aria-controls'))
  if(panel&&!panel.hidden)sequence('tool',tl=>enter(tl,[panel],{y:-10,duration:.33}))
  else if(btn.matches('[aria-pressed=true]'))sequence('switch',tl=>enter(tl,[btn],{scale:.93,duration:.28}))
 })
 document.addEventListener('toggle',ev=>{
  if(ev.target.matches('details[open]'))sequence('details',tl=>enter(tl,all(':scope > :not(summary)',ev.target).slice(0,6),{y:7,duration:.28}))
 },true)
 if(window.IntersectionObserver){
  const seen=new WeakSet(),reveal=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries)if(isIntersecting){
    reveal.unobserve(target)
    if(!target.isConnected||target.matches(':focus-within'))continue
    sequence(target,tl=>enter(tl,[target],{y:10,duration:.38}))
   }
  })
  const selector='.venues a,.stadiumPass,.libException,.libRecord,.szResults>a,.szResults>button,.passPlaces>div,.ownerLogin form,.szStamp,.libTools button,.szDays button:enabled,.szPanel output,.reportPair h3'
  function watch(root){
   if(root.nodeType!==1)return
   for(const el of [root,...root.querySelectorAll(selector)])if(!seen.has(el)&&el.matches(selector)){seen.add(el);reveal.observe(el)}
  }
  watch(document.body)
  new MutationObserver(changes=>{for(const c of changes)for(const n of c.addedNodes)if(n.nodeType===1&&(n.childElementCount||n.matches(selector)))watch(n)}).observe(document.body,{childList:true,subtree:true})
 }
 function finish(){for(const t of [...active.values()])t.progress(1)}
 reduced.addEventListener('change',()=>{finish();catalog?.disconnect()});
 if(document.querySelector('#upcoming .listing'))watchListings();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
 document.documentElement.classList.add('gsapReady');
 sequence('header',tl=>{
  enter(tl,all('.top .homeNav,.top .chooser,.top #acct,body.fans header>a,.operations header>.logo'),{y:-9,duration:.48},0,.065);
  enter(tl,all('.ownerLogin .entryArt>*'),{x:-16,duration:.65},.05,.09);
  enter(tl,all('.ownerLogin article>.logo,.ownerLogin h1,.ownerLogin #intro'),{y:12},0,.055)
 });
 if(document.querySelector('#info h1'))motion.venue();
 if(document.querySelector('.spotImage'))motion.featured();
 if(document.querySelector('.overview'))motion.dashboard()
})();
