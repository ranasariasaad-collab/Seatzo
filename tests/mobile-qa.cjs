const {chromium}=require('playwright'), assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const local='http://127.0.0.1:39729',live='https://seatzo-s9ej.onrender.com'
const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'seatzo-')),'test.db')
const server=require('node:child_process').spawn(process.execPath,['backend/server.js'],{env:{PATH:process.env.PATH,DB_FILE:file,PORT:'39729',NODE_ENV:'test'},stdio:['ignore','pipe','inherit']})
server.stdout.once('data',async()=>{
 const db=new(require('node:sqlite').DatabaseSync)(file)
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const email='owner@example.test',password=crypto.randomUUID(),digest=x=>crypto.createHash('sha256').update(x).digest('hex')
 try{
 db.prepare('insert into seatzo_admin_credentials values(?,?)').run(digest(email),require('bcryptjs').hashSync(password,4))
 const id='a'.repeat(32)
 const event={id,stadium:'narendra-modi-stadium',title:'Layout check',date:'2031-05-30',time:'19:30',category:'Cricket',published:true,venue:'Narendra Modi Stadium',tickets:[],blocked:[],holds:[],alerts:[],wait:[],prices:{},log:[]}
 db.prepare('insert into judge_events values(?,1,?,?)').run(id,JSON.stringify(event),Date.now()+1e10)
 const issues=[]
 for(const w of [360,390,1440]){
 const p=await browser.newPage({viewport:{width:w,height:w<600?844:920},isMobile:w<600,hasTouch:w<600})
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>issues.push(e.name+' '+e.message.slice(0,100)))
 await p.route('**/*',r=>{
 const url=new URL(r.request().url())
 if(url.origin===local||url.origin===live&&r.request().method()==='GET')return r.continue()
 return r.abort()
 })
 async function check(name){
 await p.waitForTimeout(550)
 const result=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,clipped:[...document.querySelectorAll('button,h1,h2,.arenaText, .fields label')].filter(b=>!b.closest(".sr")&&b.clientWidth&&b.scrollWidth>b.clientWidth+3).map(b=>b.id||b.className||b.tagName).slice(0,5)}))
 console.log('QA',w,name,JSON.stringify(result))
 if(result.overflow>1)issues.push(name)
 }
 try{
 await p.goto(live+'/events',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('.listing')
 const ids=await p.locator('.listing a.primary').evaluateAll(els=>els.map(el=>el.href))
 assert.equal(ids.length,new Set(ids).size)
 console.log('QA events',ids.length)
 await check('grid');await p.click('#rowsView');await check('list')
 await p.click('[data-kind=playoffs]');await check('playoffs')
 await p.goto(live+'/admin');await p.waitForSelector('#forgot');await check('live admin login')
 }catch(e){issues.push('live '+e.message.slice(0,100))}
 const headers={'X-SS-Admin':'1'}
 assert((await p.request.post(local+'/api/admin/login',{headers,data:{email,password}})).ok())
 await p.goto(local+'/admin');await p.click('[data-section=createBox]');await check('admin')
 assert.equal(await p.inputValue('#createBox input[name=title]'),'')
 assert.equal(await p.locator('#venueButton .venueArrow').count(),1)
 await p.click('#venueButton');await p.fill('#arenaQuery','Mumbai');await check('venues')
 await p.locator('#arenaList button').first().click()
 await check('selected')
 for(const tab of ['orders','senderSettings','eventLibrary']){await p.click('[data-section='+tab+']');await check(tab)}
 await p.goto(local+'/admin/reset')
 for(const mode of ['bookings','all']){await p.click('[data-scope='+mode+']');await check(mode)}
 const user={email:'user'+w+'@example.test',name:'Test',password}
 assert((await p.request.post(local+'/api/signup',{data:user})).ok())
 await p.goto(local+'/?s=narendra-modi-stadium',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('#loading',{state:'hidden',timeout:25000})
 assert.equal(await p.locator('.eventLink').evaluate(a=>getComputedStyle(a,'::after').content),'none')
 assert.equal(await p.evaluate(()=>G.userData.nightRig.group.children[0].geometry.attributes.position.count),32)
 await p.click('#li',{timeout:25000});await p.fill('#ae',user.email);await p.fill('#ap',password);await p.click('#go')
 await p.waitForSelector('#mt');await p.click('#profile');await check('account');await p.click('#allTickets');await check('wallet')
 await p.goto(local+'/?room='+id,{waitUntil:'domcontentloaded'})
 await p.waitForSelector('header #heat',{timeout:20000})
 await p.waitForSelector('#mt')
 await check('event header')
 const fits=await p.evaluate(()=>{const items=['.homeNav','#heat','#acct'].map(s=>document.querySelector(s).getBoundingClientRect());return items[0].right<=items[1].left+1&&items[1].right<=items[2].left+1&&items[2].right<=innerWidth})
 if(!fits)issues.push('header '+w)
 await p.click('#heat')
 await p.click('#atmosphere')
 await p.click('#sunClock [data-hour="2"]')
 assert.equal(await p.getAttribute('#heat','aria-pressed'),'false')
 await check('sun panel')
 await p.click('#applyScene')
 await p.click('#atmosphere')
 assert.equal(await p.getAttribute('#sunClock [data-hour="2"]','aria-pressed'),'true')
 await p.click('[data-scene=night]')
 assert.equal(await p.getAttribute('#sunClock [data-hour="0"]','aria-pressed'),'true')
 await p.close()
 }
 console.log('QA issues',JSON.stringify(issues));assert.equal(issues.length,0)
 }finally{server.kill();db.close();await browser.close()}
})
