// Local by default. Gemini mode sends only opted-in planning questions.
(()=>{
 const launch=document.createElement('button'),panel=document.createElement('dialog');
 launch.id='askSeatzo';launch.title='Ask Seatzo';launch.setAttribute('aria-label',launch.title);
 launch.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 18V7q0-3 3-3h10q3 0 3 3v8q0 3-3 3h-7l-6 4z"/><path d="M8 10h8M8 14h5"/></svg><span>Ask Seatzo</span>';
 $('#rail').append(launch);
 panel.id='seatGuide';panel.setAttribute('aria-label','Ask Seatzo');
 panel.innerHTML='<div class="guideHead"><div><strong>Ask Seatzo</strong><small></small></div><button aria-label="Close seat guide">'+icon('close')+'</button></div><div role="log"></div><div class="ideas"></div><form><input maxlength="360" required aria-label="Ask about seats or tickets" placeholder="Try 2 seats under ₹1500" autocomplete="off"><button aria-label="Send question">'+icon('right')+'</button></form>';
 document.body.append(panel);
 const log=panel.querySelector('[role=log]'),form=panel.querySelector('form'),input=form.querySelector('input');
 let topic='',lastSearch='',context,busy=false,request=0;
 function say(text,mine=false){
  const el=document.createElement('div');el.className=mine?'mine':'reply';el.textContent=text;log.append(el);
  if(SeatzoDeck.motion())gsap.from(el,{opacity:.45,y:7,duration:.2,clearProps:'transform,opacity'});
  while(log.children.length>30)log.firstChild.remove();
  log.scrollTop=log.scrollHeight;return el
 }
 function action(parent,label,click){
  const b=document.createElement('button');b.textContent=label;b.onclick=click;parent.append(b);return b
 }
 let prefs={},last=null,fixture=null,choices=[],offset=0,scope=''
 const ideas=panel.querySelector('.ideas')
 const mode=document.createElement('label')
 mode.className='aiMode'
 mode.innerHTML='<input type="checkbox" disabled><span>Gemini AI · Checking availability</span>'
 log.before(mode)
 const toggle=mode.querySelector('input'),caption=mode.querySelector('span')
 let history=[]
 function modeLabel(){
  caption.textContent=toggle.disabled?'Local guide · Gemini unavailable':toggle.checked?'Gemini on · Keep personal details private':'Use Gemini AI · Google may use chat text to improve AI'
 }
 fetch('/api/assistant').then(r=>r.json()).then(data=>{toggle.disabled=!data.enabled}).catch(()=>{}).finally(modeLabel)
 toggle.onchange=()=>{modeLabel();welcome();input.focus()}
 const chips=labels=>{
  ideas.replaceChildren()
  for(const label of labels)action(ideas,label,()=>ask(label))
 }
 function welcome(){
  history=[]
  topic='';lastSearch='';request++;busy=false;prefs={};last=null;fixture=null;choices=[];offset=0;scope=''
  log.replaceChildren();input.value=''
  panel.querySelector('small').textContent=(room?show.title:'Stadium preview')+' · '+S.st.city
  say('Ask about matches, 3D views, tickets or account help. Try “IPL final for 3 under ₹6,000 total”. Keep passwords and codes private.')
  chips(['Upcoming matches','IPL playoffs','Website help','My tickets'])
 }
 const clear=document.createElement('button')
 clear.textContent='New chat';clear.type='button';clear.onclick=()=>{welcome();input.focus()}
 panel.querySelector('.guideHead button').before(clear)
 const close=panel.querySelector('.guideHead button:last-child')
 close.onclick=()=>panel.close()
 launch.onclick=()=>{
  if(!S.ev||!$('#loading').hidden)return
  if(context!==S.ev){context=S.ev;welcome()}
  panel.showModal();log.scrollTop=log.scrollHeight
  if(SeatzoDeck.motion())gsap.fromTo(panel,{opacity:.4,y:14},{opacity:1,y:0,duration:.26,clearProps:'opacity,transform'})
 }
 panel.onkeydown=e=>e.stopPropagation()
 panel.onclose=()=>{request++;busy=false;log.querySelector('.pending')?.remove()}
 form.onsubmit=e=>{e.preventDefault();if(!busy&&input.value.trim()){ask(input.value.trim());input.value=''}}
 const teamNames=['royal challengers bengaluru','chennai super kings','mumbai indians','kolkata knight riders','sunrisers hyderabad','delhi capitals','gujarat titans','rajasthan royals','punjab kings','lucknow super giants']
 const teams=['rcb','csk','mi','kkr','srh','dc','gt','rr','pbks','lsg']
 function normalize(text){
  let q=text.trim().toLowerCase().replace(/\b(bangalore|banglore)\b/g,'bengaluru').replace(/\bmatches? kab\b/g,'match when').replace(/\b(paas paas|saath|sath)\b/g,'together').replace(/\b(kimat|keemat|daam)\b/g,'price').replace(/\b(do|teen|chaar|char|paanch) (?=tickets?|seats?|log\b)/g,w=>({do:2,teen:3,chaar:4,char:4,paanch:5})[w.trim()]+' ').replace(/,/g,'').replace(/\b(one|two|three|four|five|six|seven|eight)\b/g,w=>String('one two three four five six seven eight'.split(' ').indexOf(w)+1))
  teamNames.forEach((name,i)=>{q=q.replaceAll(name,teams[i])})
  return q.replace(/\b(sasta|saste|sasti|sabse kam)\b/g,'cheap').replace(/\b(dikhao|chahiye|batao)\b/g,'show').replace(/\b(ke andar|tak)\b/g,'budget')
 }
 function useMatch(x){
  fixture=x;last=null;scope=x.title;choices=[]
  panel.querySelector('small').textContent=x.title+' · '+x.city
 }
 function showChoices(){
  if(offset>=choices.length)return
  const current=choices
  const page=choices.slice(offset,offset+3)
  const card=say(scope+' · '+(offset+1)+'–'+(offset+page.length)+' of '+choices.length)
  for(const x of page)action(card,x.title+'\n'+fixtureTime(x)+' · '+x.city+'\n'+(x.available?'From '+money(x.price):'Sold out'),()=>{
   if(busy)return
   say(x.title,true);useMatch(x);ask('Best seats',false)
  })
  offset+=page.length
  if(offset<choices.length)action(card,'More matches →',()=>{if(!busy&&current===choices&&offset<choices.length&&card.isConnected)showChoices()})
  chips(['Next match','Cheapest match','IPL playoffs','New chat'])
  log.scrollTop=log.scrollHeight
 }
 async function findMatches(q){
  const list=await api('/events')
  const names=teams.concat('india','australia').filter(t=>new RegExp('\\b'+t+'\\b').test(q))
  const stage=q.match(/\b(final|qualifier(?: [12])?|eliminator|playoffs?)\b/)?.[1]
  const cities=[...new Set(list.map(x=>x.city.toLowerCase()))].filter(c=>q.includes(c)&&!teamNames.some((name,i)=>name.includes(c)&&names.includes(teams[i])))
  const number=q.match(/\bipl\s*(\d{1,2})\b/)?.[1]
  const month=q.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/)?.[1]
  const day=month&&q.match(new RegExp('\\b([0-3]?\\d)(?:st|nd|rd|th)?\\s+'+month+'|'+month+'[a-z]*\\s+([0-3]?\\d)\\b'))
  const venues=mentionedVenues(q)
  const year=q.match(/\b(20\d\d)\b(?=\s*(?:$|matches|fixtures|\?))/)?.[1]
  let matches=list.filter(x=>{
   const name=x.title.toLowerCase()
   return names.every(t=>new RegExp('\\b'+t+'\\b').test(name))&&
    (!stage||(stage.startsWith('playoff')?/qualifier|eliminator|final/.test(name):name.includes(stage)))&&
    (!number||new RegExp('ipl '+number+'\\b').test(name))&&
    (!/\bipl\b/.test(q)||name.includes('ipl'))&&(!cities.length||cities.includes(x.city.toLowerCase()))&&
    (!venues.length||venues.some(v=>v.id===x.stadium))&&
    (!year||x.date.startsWith(year))&&
    (!day||Number(x.date.slice(-2))===Number(day[1]||day[2]))&&
    (!month||shortDate(x.date).toLowerCase().includes(month))&&
    (!/weekend/.test(q)||[0,6].includes(new Date(x.date+'T12:00:00Z').getUTCDay()))&&
    (!/here|this stadium/.test(q)||x.stadium===S.st.id)
  })
  if(prefs.amount!=null)matches=matches.filter(x=>x.available>=(prefs.n||1)&&x.price*(prefs.total?(prefs.n||1):1)<=prefs.amount)
  if(/cheap|lowest/.test(q))matches=matches.filter(x=>x.available).sort((a,b)=>a.price-b.price)
  if(/\bnext\b|cheapest match\b/.test(q))matches=matches.slice(0,1)
  return matches
 }
 function mentionedVenues(q){
  return S.list.filter(v=>{
   const name=v.name.toLowerCase().replace(/\s+(stadium|ground|arena)$/,'')
   return name.length>3&&q.includes(name)
  })
 }
 function help(result){
  const [kind,,answer,...links]=result
  topic=kind
  const card=say(answer)
  const actions={pick:()=>$('#pick').click(),tickets:()=>tickets(),login:()=>authForm('login'),recover:()=>recoveryForm('email')}
  for(let i=0;i<links.length;i+=2)action(card,links[i],()=>{
   panel.close()
   const target=links[i+1]
   if(actions[target])actions[target]()
   else location.assign(target)
  })
  chips(['Upcoming matches','Compare tiers','New chat'])
  log.scrollTop=log.scrollHeight
 }
 async function aiAnswer(text){
  const id=++request
  busy=true
  const wait=say('Checking Seatzo with Gemini…');wait.classList.add('pending')
  try{
   const r=await fetch('/api/assistant',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json','X-Seatzo-AI':'1'},signal:AbortSignal.timeout(15000),
    body:JSON.stringify({question:text,history,stadium:S.st.id,match:fixture?.id||room||null})})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(id!==request||!panel.open)return
   history=[...history,text,data.answer.slice(0,360)].slice(-4)
   topic='';choices=[];lastSearch=''
   const card=say(data.answer)
   const links={
    events:['Browse events',()=>location.assign('/events')],admin:['Admin sign-in',()=>location.assign('/admin')],
    venues:['Change stadium',()=>$('#pick').click()],tickets:['My tickets',()=>tickets()],
    login:['Customer login',()=>authForm('login')],recover:['Forgot password',()=>recoveryForm('email')]
   }
   if(Object.hasOwn(links,data.action)){
    const [label,go]=links[data.action]
    action(card,label,()=>{panel.close();go()})
   }
   const query=data.action==='seats'&&data.query||'Best seats'
   for(const x of data.matches)action(card,x.title+'\n'+fixtureTime(x)+' · '+x.city+'\n'+(x.available?'From '+money(x.price)+' · Check seats':'Sold out'),()=>{
    if(busy)return
    useMatch(x);ask(query,false)
   })
   if(data.matches.length===1)useMatch(data.matches[0])
   if(data.action==='seats'&&data.matches.length<2){
    wait.remove();busy=false
    return ask(query,false)
   }
   chips(['Compare tiers','Cheapest match','New chat'])
  }catch{
   if(id!==request||!panel.open)return
   wait.remove();busy=false
   say('Using the local guide for this question.')
   return ask(text,false)
  }finally{
   wait.remove()
   if(id===request)busy=false
   log.scrollTop=log.scrollHeight
  }
 }
 async function ask(text,echo=true){
  if(busy)return
  let q=normalize(text)
  if(/^(reset|clear|new chat|start over)$/.test(q))return welcome()
  if(/\b(?:\d[\s-]*){10,16}\b|(?:^|\b)(?:\d[ -]?){6}\b|[^\s@]+@[^\s@]+|(?:password|otp|aadhaar)\s*(?:[:=]|is\s+(?!wrong|incorrect|invalid|not|missing))\s*\S+/i.test(text))return say('Keep personal details, passwords and codes private. Tell me the issue without sharing them.')
  if(echo)say(text,true)
  if(/^(hi|hey|hello|namaste|hii+)\b[!. ]*$/.test(q))return say('Hi! Which match or team are you interested in? You can also tell me how many seats you need.')
  if(/^(thanks|thank you|great|ok)\b/.test(q))return say('You’re welcome. Your picks are previews until you confirm at checkout.')
  if(/^(more|show more|more matches)$/.test(q)&&choices.length)return offset<choices.length?showChoices():say('That’s the last match in this list.')
  const result=seatzoHelp(q,topic)
  if(toggle.checked&&echo&&!['admin','auth','login','delivery','tickets','qr','payment'].includes(result?.[0])&&
   !/password|otp|e-?mail|account|booking id|phone|mobile number|aadhaar|passcode|secret|token|\bqr\b|https?:/i.test(text))return aiAnswer(text)
  if(result)return help(result)
  topic=''
  const venues=mentionedVenues(q)
  if(/capacity|address|location|how many stadium|stadium.*info/.test(q)&&!/\b(match|ipl|final|fixture)\b/.test(q)){
   if(/how many stadium/.test(q))return say('You can explore '+S.list.length+' stadiums. Choose Change stadium to filter by city, country or sport.')
   const venue=venues[0]||S.list.find(v=>v.id===fixture?.stadium)||S.st
   return say(venue.name+' · '+venue.city+' · '+venue.country+'\n'+(venue.addr?venue.addr+'\n':'')+'Capacity '+venue.cap.toLocaleString('en-IN'))
  }
  if(/wheelchair|accessible|disab|step.free/.test(q))return say('Seatzo does not verify step-free routes. Confirm access with the venue. For larger controls and reduced motion, open Quick actions → Easy read.')
  if(/commentary|press box/.test(q))return say('The commentary box is for staff only. VIP offers a lounge view.')
  if(lastSearch&&choices.length&&/^(?:and |only |what about |how about |in |on )?(?:weekends?|cheapest|lowest|next|in \w+|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[0-3]?\d\s+[a-z]{3})/.test(q)&&!/\b(seats?|tickets?|people|friends?)\b/.test(q)){
   q=lastSearch+' '+q
  }
  if(/change.*date|choose.*date/.test(q))return say(room||fixture?'Matches have fixed dates. Ask for upcoming matches to switch.':'Use the calendar beside Change stadium for a standalone preview.')
  const no=q.match(/(?:section|stand|sec|block)\s*#?\s*(\d+)/)?.[1]||q.match(/^(?:gate(?: for)?\s+)?([123]\d\d)$/)?.[1]
  const sec=context.sections.find(s=>s.no===Number(no))
  if(no&&!sec)return say('Choose a section from 101–120, 201–220 or 301–320.')
  if(/gate|entry|exit|entrance/.test(q)){
   const s=sec||last?.s
   if(!s)return say('Which section? Try “gate for section 106”.')
   const same=last?.s.i===s.i
   const c=Number(q.match(/seat\s+(\d+)/)?.[1]||0)-1
   const col=c>=0?c:same?last.c:null
   if(/seat\s+0\b/.test(q)||col!==null&&col>=dimOf(s.i)[1])return say('That seat is outside this stand.')
   const entry=1+Math.floor(s.p/5),exit=s.t===2||col>=7?entry:1+Math.floor(((s.p+19)%20)/5)
   return say('Section '+s.no+' · Entry gate '+entry+(col===null?'. Give a seat number for the nearest exit.':' · Seat '+(col+1)+' · Nearest exit '+exit+'.')+' Check each pass for its gate details.')
  }
  const count=q.match(/(\d+)\s*(?:seats?|people|persons?|tickets?|friends?|together|log)\b/)?.[1]||q.match(/(?:group of|make (?:it|that)|for|instead)\s+(\d{1,2})\b/)?.[1]||q.match(/^([1-8])$/)?.[1]
  if(count!==undefined&&(+count<1||+count>8))return say('Choose 1–8 seats in one booking.')
  const budget=q.match(/(?:for(?=\s+\d{3,})|₹|rs\.?|inr|under|below|max|budget(?: of)?|up to)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k)?/)||q.match(/(\d+(?:\.\d+)?)\s*(k)?\s*(?:total|each|budget|per seat)/)
  const specific=/\b(ipl|playoffs?|final|qualifier|eliminator|rcb|csk|mi|kkr|srh|dc|gt|rr|pbks|lsg|india|australia|weekend)\b/.test(q)
  const search=specific||venues.length>0||/\b(match|games?)\b.*\b(in|at|on|for)\b|\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(q)||/\b(matches|fixtures?|schedule|games|upcoming|next match|cheapest match)\b/.test(q)||(!fixture&&!room&&/\bmatch\b/.test(q))
  if(!search&&!sec&&!count&&!budget&&!/seat|view|best|better|cheap|budget|under|price|cost|vip|group|family|together|lower|upper|close|front|aisle|recommend|suggest|available|ticket|₹|stand|near|afford|compar|difference|when|where|venue|time|date|each|total|another|alternative|how much|more/.test(q))return say('I can help with Seatzo matches, seats and tickets. Try “CSK matches”, “compare tiers” or “2 seats under ₹3k total”.')
  const id=++request;busy=true
  const wait=say('Checking live availability…');wait.classList.add('pending')
  try{
   if(count)prefs.n=+count
   if(budget){prefs.amount=Number(budget[1])*(budget[2]?1000:1);prefs.total=/total|overall/.test(q)}
   if(/no budget|unlimited|remove budget/.test(q))delete prefs.amount
   if(/each|per seat/.test(q))prefs.total=false
   if(/total|overall/.test(q))prefs.total=true
   if(search){
    const matches=await findMatches(q)
    if(id!==request)return
    lastSearch=q.slice(-360)
    choices=matches;offset=0;scope='Fixtures'
    if(!matches.length){fixture=null;last=null;return say(prefs.amount!=null?'No fixture fits those filters and your budget. Choose New chat to clear filters.':'No listed match fits that search. Try a team abbreviation or “IPL playoffs”.')}
    if(matches.length>1){
     fixture=null;last=null
     if(/how many|count|total matches/.test(q))say(matches.length+' listed fixtures match your search.')
     return showChoices()
    }
    useMatch(matches[0])
    const x=fixture
    say(x.title+'\n'+fixtureTime(x)+' · '+x.venue+'\n'+(x.available?x.available.toLocaleString('en-IN')+' seats available · From '+money(x.price):'Sold out'))
   }
   if(!search&&choices.length&&(count||budget||/best|cheap|seat|price|tier/.test(q))){
    offset=0
    say('Choose a fixture below so I can check the right seats and prices.')
    return showChoices()
   }
   if(!search&&/when|where|time|date|venue/.test(q)){
    const x=fixture||(room&&show)
    return say(x?x.title+'\n'+fixtureTime(x)+' · '+x.venue:'Which match? Try “IPL final” or “upcoming matches”.')
   }
   const event=fixture&&fixture.id!==room?await eventRequest('view',{id:fixture.id}):room?await eventView():null
   if(id!==request)return
   const sections=event?.stands||context.sections
   if(/compar|difference/.test(q)){
    const prices=[0,1,2].map(t=>Math.min(...sections.filter(s=>s.t===t).map(s=>s.price)))
    chips(['Upper','Lower','VIP','Cheapest'])
    return say('Starting prices per seat\nUpper · '+money(prices[1])+' · wider view\nLower · '+money(prices[0])+' · closer to play\nVIP · '+money(prices[2])+' · suite seating\nChoose a tier to check availability.')
   }
   const n=prefs.n||1,limit=(prefs.amount??Infinity)/(prefs.total?n:1)
   if(/cheap|lowest|minimum|afford/.test(q))prefs.order='cheap'
   if(/best|view|front|near|vip|lower|upper/.test(q))prefs.order='view'
   const cheap=prefs.order==='cheap',front=/near|front|close/.test(q)
   if(/aisle/.test(q))prefs.aisle=!/no aisle/.test(q)
   const aisle=prefs.aisle
   const tier=/vip/.test(q)?2:/upper/.test(q)?1:/lower/.test(q)||front?0:null
   if(tier!==null||cheap||/any tier|all tiers/.test(q)||sec){prefs.tier=tier;prefs.section=sec?.i}
   const section=sections[prefs.section],rows=[]
   let floor=Infinity
   const retry=/another|alternative|more options/.test(q)
   for(const s of sections){
    if(section?s.i!==section.i:prefs.tier!=null?s.t!==prefs.tier:s.t===2)continue;
    s.rowPrices.forEach((price,r)=>{
     floor=Math.min(price,floor)
     if(price>limit||(retry&&last?.s.i===s.i&&last.r===r))return;
     const angle=Math.abs(Math.cos((s.p+.5)*Math.PI/10));
     const score=cheap?price:front?r*10+angle:angle*8+Math.abs(r-(s.t===2?0:4))*.35+(s.t===1?1:0);
     rows.push({s,r,price,score})
    })
   }
   rows.sort((a,b)=>a.score-b.score||a.price-b.price);
   const checked=new Map();
   for(const {s,r,price} of rows){
    if(id!==request||context!==S.ev||!panel.open)return;
    if(!checked.has(s.i)){
     if(!event&&checked.size>=5)continue;
     const taken=event?[...event.sold,...event.held,...event.blocked].filter(k=>k.startsWith(s.i+'-')).map(k=>k.split('-').slice(1).join('-')):(await api('/event/'+S.st.id+'/'+S.date+'/'+s.i)).taken;
     checked.set(s.i,new Set(taken))
    }
    if(id!==request||context!==S.ev||!panel.open)return;
    const cols=dimOf(s.i)[1],starts=Array.from({length:cols-n+1},(_,i)=>i);
    if(!aisle)starts.sort((a,b)=>Math.abs(2*a+n-cols)-Math.abs(2*b+n-cols));
    const c=starts.find(k=>(!aisle||k===0||k+n===cols)&&Array.from({length:n},(_,j)=>j).every(j=>!checked.get(s.i).has(r+'-'+(k+j))));
    if(c===undefined)continue;
    const why=cheap?'Low price':s.t===2?'Lounge seating':front?'Close to the action':s.z===0?'Side-on field view':s.z===1?'Angled field view':'End-on view';
    last={s,r,c,price};
    const msg=say((event?'':'Stadium preview · '+shortDate(S.date)+'\n')+why+' · '+s.name+'\nSection '+s.no+' · Row '+(r+1)+' · Seat'+(n>1?'s ':' ')+(c+1)+(n>1?'–'+(c+n):'')+'\n'+money(price*n)+(n>1?' total · '+money(price)+' each':'')+' · Gate '+(1+Math.floor(s.p/5))+'\nAvailable now, not held.'+(n>1?' Select each seat on the map.':''));
    const match=fixture
    action(msg,'Preview seat '+(c+1)+' →',()=>{
     if(context!==S.ev)return
     panel.close()
     if(match&&match.id!==room){
      const dest=new URL('/',location.origin)
      dest.searchParams.set('room',match.id);dest.searchParams.set('seat',[s.i,r,c].join('-'))
      location.assign(dest.href)
     }else selectSec(s.i,{r,c})
    })
    chips(['Cheaper','Another option','Compare tiers','Nearest exit'])
    log.scrollTop=log.scrollHeight
    return
   }
   chips(['No budget limit','Cheapest','Compare tiers','New chat'])
   if(floor>limit&&Number.isFinite(floor)){
    const delta=Math.ceil((floor-limit)*n)
    say('For '+n+(n===1?' seat':' seats')+', prices start at '+money(floor*n)+' total. That’s '+money(delta)+' over your budget. I can check a smaller group or a different match.')
    return
   }
   say(!rows.length?'No matching rows. Try a higher budget or another tier.':'No matching seats in the sections checked. Try another section or a smaller group.')
  }catch{if(id===request)say('I couldn’t confirm availability. Please retry or open the seat map.')}
  finally{wait.remove();if(id===request)busy=false;log.scrollTop=log.scrollHeight}
 }
})();
