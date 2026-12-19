// Presentation tools keep the original seat ids, pricing and reservation handlers.
window.SeatzoExplore=(()=>{
 const {one,rs,cls,popup,actions,motion}=SeatzoDeck
 const state={lift:0,assembly:1}
 let tween,expanded=false,seen=false,homeTilt=null
 function position(){
  if(!G||!meshes.length)return
  const top=G.userData.top||30
  if(homeTilt!==null)O.ph=homeTilt+(1.02-homeTilt)*state.lift
  for(const m of meshes){
   const tier=S.ev.sections[m.userData.i].t
   m.scale.y=Math.max(.001,Math.min(1,state.assembly*1.7-(tier===1?.42:tier===2?.22:0)))
   m.position.y=state.lift*top*[.08,1.7,.87][tier]
  }
  for(const m of roof){
   m.position.y=top*(state.lift*2.1+.8*(1-state.assembly))
   m.material.opacity=state.lift?.055:(exterior?.97:.105)*state.assembly
   m.material.depthWrite=!state.lift&&exterior
  }
  previousView='';orbitStamp=''
 }
 function reset(){
  tween?.kill();expanded=false
  state.lift=0;state.assembly=1;position();homeTilt=null
  one('#szXray')?.setAttribute('aria-pressed','false')
 }
 function xray(){
  if(!G||S.mode!=='orbit'||tw)return
  cancelEntrance();setTour(false);clearHover()
  if(!expanded)homeTilt=O.ph;expanded=!expanded;tween?.kill()
  one('#szXray')?.setAttribute('aria-pressed',expanded)
  state.assembly=1
  if(motion())tween=gsap.to(state,{lift:expanded?1:0,duration:.82,ease:'power3.inOut',onUpdate:position,onComplete:()=>{if(!expanded)homeTilt=null}})
  else{state.lift=expanded?1:0;position()}
 }
 function buildUp(){
  if(!G||S.mode!=='orbit'||!motion())return
  reset();state.assembly=0;position()
  tween=gsap.to(state,{assembly:1,duration:1.2,ease:'power2.out',onUpdate:position})
 }
 function enter(){
  if(inPicker)return
  const switching=seen;seen=true
  if(room&&show){SeatzoDeck.theme(show.title);if(!switching)SeatzoDeck.celebrate()}
  if(!switching){buildUp();return}
  if(!motion()||!G)return
  cancelEntrance()
  const target=orbitPos(),high=target.clone()
  high.y+=G.userData.top*3;high.x-=O.r*.75
  cam.position.copy(high)
  fly(target,V(0,O.y,0),45,1.35);tw.lift=G.userData.top*1.55
 }
 function depart(){
  if(!seen||!motion()||S.mode!=='orbit'||!G||tw||document.hidden)return Promise.resolve()
  setTour(false);cancelEntrance()
  return new Promise(resolve=>{
   gsap.to(O,{r:O.r*1.46,th:O.th+.32,ph:.42,duration:.44,ease:'power2.in',onComplete:resolve,onInterrupt:resolve})
  })
 }
 function map(){
  const btn=one('#szMap')
  if(!btn||!preview||S.sec==null)return
  const sec=S.ev.sections[S.sec],angle=(sec.p+.5)*Math.PI/10,radius=[18,30,24][sec.t]
  const x=42+Math.cos(angle)*radius,y=34+Math.sin(angle)*radius*.78
  btn.innerHTML=`<svg width="54" height="42" viewBox="0 0 84 68" aria-hidden="true"><g fill="none" stroke="#839dbc" stroke-width="4">${[18,24,30].map(r=>'<ellipse cx="42" cy="34" rx="'+r+'" ry="'+r*.78+'"/>').join('')}</g><rect x="38" y="26" width="8" height="16" fill="#34d399"/><circle cx="${x}" cy="${y}" r="5" fill="#ffe09d" stroke="#06101e" stroke-width="2"/></svg><span>Upgrade</span>`
  btn.setAttribute('aria-label','Stand '+sec.no+' · Compare seat upgrades')
  btn.onclick=upgrade
 }
 function upgrade(){
  if(!preview||S.sec==null)return
  const s=S.ev.sections[S.sec],p=priceOf(s,preview.r),cols=dimOf(S.sec)[1]
  const d=popup('Seat upgrades',`<p>Stand ${s.no} · Row ${preview.r+1} · ${rs(p)} per seat</p><label>Extra budget <input type="range" min="0" max="3000" step="100" value="500"></label><div class="szResults"></div>`)
  const slider=d.querySelector('input'),list=d.querySelector('.szResults')
  slider.oninput=()=>{
   list.innerHTML='<small>Up to '+rs(+slider.value)+' extra · preview only</small>'
   for(let r=0;r<preview.r;r++){
    const price=priceOf(s,r)
    if(price>p+Number(slider.value))continue
    const c=Array.from({length:cols},(_,i)=>i).sort((a,b)=>Math.abs(a-preview.c)-Math.abs(b-preview.c)).find(c=>!S.taken.has(r+'-'+c))
    if(c===undefined)continue
    const b=document.createElement('button')
    b.textContent='Row '+(r+1)+' · Seat '+(c+1)+' · '+rs(price)+' ('+(price>=p?'+':'−')+rs(Math.abs(price-p))+')'
    b.onclick=()=>{d.close();focusSeat(S.sec,r,c,.5);quickSeat();if(!document.body.classList.contains('panorama'))drawSeats()}
    list.append(b)
   }
   if(list.children.length===1)list.append('No closer row available in this stand at that price.')
  };slider.oninput()
 }
 function compare(container,views){
  if(views.length<2)return
  const el=document.createElement('section');el.className='szCompare'
  el.innerHTML=`<div class="szSplit"><img alt="First pinned seat"><img alt="Second pinned seat"></div><input aria-label="Slide between seat views" type="range" min="0" max="100" value="50"><div class="${cls}"><select aria-label="Left seat"></select><select aria-label="Right seat"></select></div><button type="button">Create friends’ poll</button><div role="status"></div>`
  const imgs=el.querySelectorAll('img'),range=el.querySelector('input')
  el.querySelectorAll('select').forEach((s,i)=>{
   for(const v of views)s.add(new Option(v.no+' · R'+(v.r+1)+' S'+(v.c+1)+' · '+rs(v.price)))
   s.selectedIndex=i;s.onchange=()=>{imgs[i].src=views[s.selectedIndex].image};s.onchange()
  })
  range.oninput=()=>imgs[1].style.clipPath='inset(0 0 0 '+range.value+'%)';range.oninput()
  el.querySelector('button').onclick=async ev=>{
   const b=ev.currentTarget,out=el.querySelector('[role=status]');b.disabled=true
   try{
    const result=await api('/seat-polls',{method:'POST',body:{stadium:S.st.id,room,seats:views.map(x=>[x.i,x.r,x.c].join('-'))}})
    const url=new URL(location.origin);url.searchParams.set(room?'room':'s',room||S.st.id);url.searchParams.set('poll',result.id)
    const field=document.createElement('input');field.readOnly=true;field.value=url.href
    const a=document.createElement('a');a.href=url.href;a.textContent='Open poll';a.target='_blank';a.rel='noopener'
    out.replaceChildren('Share this link · one vote per signed-in account. ',field,a);field.select()
    b.hidden=true
   }catch(err){out.textContent=err.message;b.disabled=false}
  }
  container.querySelector('.viewGrid').before(el)
 }
 async function poll(id,choice){
  if(!/^[a-f0-9]{32}$/.test(id))return
  if(!T){authForm('login',()=>poll(id));return}
  try{
   const x=await api('/seat-polls/'+id,{method:'POST',body:{choice}})
   if(x.stadium!==S.st.id||x.room!==room)return toast('Open the original poll link.')
   const d=popup('Vote for a view','<p>One vote per account · no seats held. Your choice can change.</p><div class="szResults"></div>')
   x.seats.forEach((seat,i)=>{
    const [j,r,c]=seat.split('-').map(Number),s=S.ev.sections[j],row=document.createElement('div')
    row.className=cls
    row.innerHTML=`<button aria-pressed="${x.selected===i}">${s.no} · R${r+1} S${c+1} · ${x.counts[i]} ${x.counts[i]===1?'vote':'votes'}</button><button>Preview</button>`
    row.firstElementChild.onclick=()=>poll(id,i)
    row.lastElementChild.onclick=()=>{if(S.sel.size)return toast('Clear selections before changing stands.');d.close();if(S.mode==='seat')backAll();selectSec(j,{r,c})}
    d.querySelector('.szResults').append(row)
   })
  }catch(err){toast(err.message)}
 }
 function init(){
  if(inPicker)return
  const btn=document.createElement('button');btn.id='szXray';btn.textContent='X-ray';btn.type='button';btn.setAttribute('aria-pressed','false');btn.onclick=xray
  one('#rail').prepend(btn)
  const mini=document.createElement('button');mini.id='szMap';mini.type='button';mini.title='Seat upgrades'
  one('#viewTools').prepend(mini)
  actions.push(['X-ray · separate tiers',xray],['Replay stadium build',buildUp],['Seat upgrades',()=>S.mode==='seat'?upgrade():toast('Choose a stand first')],['My tickets',()=>tickets()],['Choose a stand',()=>S.mode==='orbit'&&showSections(-1)],['Search stadiums',()=>one('#pick').click()])
  const id=new URLSearchParams(location.search).get('poll')
  if(id){actions.unshift(['Reopen seat poll',()=>poll(id)]);poll(id)}
 }
 return {init,reset,enter,depart,compare,map,active:()=>state.lift>0||state.assembly<1}
})()
