(()=>{
 if(new URLSearchParams(location.search).has('room'))return;
 const root=document.getElementById('featured');
 if(!root)return;
 const title=root.querySelector('strong'),when=root.querySelector('time'),info=root.querySelector('small'),book=root.querySelector('a'),prev=root.querySelector('[data-step="-1"]'),next=root.querySelector('[data-step="1"]');
 let catalog=[],list=[],index=0,loading=false;
 function matchVenue(){
  const current=list[index]?.id;
  list=catalog.filter(item=>item.stadium===root.dataset.venue);
  index=Math.max(0,list.findIndex(item=>item.id===current));
  show()
 }
 root.addEventListener('venuechange',matchVenue);
 function show(){
  const e=list[index];
  root.hidden=!e;document.getElementById('hint').hidden=!!e;
  if(!e)return;
  title.textContent=e.title;title.title=e.title+' · '+e.venue;
  when.textContent=new Date(e.date+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  info.textContent=e.city+' · '+e.time+' IST · '+(e.available?'From ₹'+e.price.toLocaleString('en-IN'):'Sold out');
  book.href='/events?id='+e.id;
  root.querySelector('b').textContent=e.available?'Book →':'View →';
  prev.hidden=next.hidden=list.length<2;
  for(const b of [prev,next])b.title=(index+1)+' of '+list.length;
 }
 function step(n){if(list.length){index=(index+n+list.length)%list.length;show();
  if(list.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   if(window.SeatzoMotion)return window.SeatzoMotion.fixture(n);
   book.getAnimations().forEach(a=>a.cancel());
   book.animate([{opacity:.35,transform:'translateX('+(n*18)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:310,easing:'cubic-bezier(.2,.8,.2,1)'})
  }}}
 prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 let x;root.addEventListener('touchstart',evt=>x=evt.touches[0].clientX,{passive:true});
 root.addEventListener('touchend',evt=>{const d=evt.changedTouches[0].clientX-x;if(Math.abs(d)>45){if(evt.cancelable)evt.preventDefault();step(d>0?-1:1)}},{passive:false});
 async function refresh(){
  if(loading||document.hidden||document.body.classList.contains('inside'))return;
  loading=true;
  try{
   const response=await fetch('/api/events');if(!response.ok)return;
   catalog=await response.json();matchVenue()
  }catch{}finally{loading=false}
 }
 refresh();setInterval(refresh,12000);document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',refresh)
})();
