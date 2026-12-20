const {chromium}=require('playwright'),assert=require('node:assert/strict')
const live='https://seatzo-s9ej.onrender.com'
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390})
 p.on('pageerror',e=>errors.push(e.name))
 await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.origin===live&&r.request().method()==='GET')return r.continue()
 if(u.origin===live&&u.pathname==='/api/reservations'&&r.request().method()==='POST'&&r.request().postDataJSON()?.action==='view')return r.continue()
 return r.abort()
 })
 await p.goto(live+'/events',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('.listing')
 const ids=await p.locator('.listing a.primary').evaluateAll(els=>els.map(el=>el.href))
 console.log('QA',width,'events',ids.length,new Set(ids).size)
 assert.equal(ids.length,new Set(ids).size)
 const preview=await p.locator('.listing a[href*="room="]').first().getAttribute('href')
 const icon=await p.locator('link[rel=icon]').first().getAttribute('href')
 assert.match(icon,/gold2/)
 assert.match(await (await p.request.get(live+icon)).text(),/#EED199/)
 await p.goto(live+preview,{waitUntil:'domcontentloaded'})
 await p.waitForSelector('header #heat',{timeout:45000})
 assert.equal(await p.locator('.eventLink').evaluate(a=>getComputedStyle(a,'::after').content),'none')
 assert.equal(await p.evaluate(()=>G.userData.nightRig.group.children[0].geometry.attributes.position.count),32)
 await p.click('#heat');await p.click('#atmosphere')
 await p.click('#sunClock [data-hour="1"]')
 assert.equal(await p.getAttribute('#heat','aria-pressed'),'false')
 await p.click('[data-scene=night]')
 assert.equal(await p.getAttribute('#sunClock [data-hour="0"]','aria-pressed'),'true')
 await p.click('#applyScene')
 await p.goto(live+'/admin');await p.waitForSelector('#forgot')
 console.log('QA',width,'live gold favicon, event header, night rig, sun and admin login OK')
 await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()