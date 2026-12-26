const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')

test('Seatzo serves the split frontend, API and owner sign-in', async t => {
  const port = 44000 + Math.floor(Math.random()*1000)
  const child = spawn(process.execPath, [require.resolve('./server')], {
    env: {...process.env, PORT:String(port), BASE_URL:'', RENDER_EXTERNAL_URL:'https://seatzo.example',
      GOOGLE_CLIENT_ID:'seatzo-test.apps.googleusercontent.com',
      NODE_ENV:'test', DATABASE_URL:'', DB_FILE:':memory:', RESEND_API_KEY:'', SMS_PROVIDER:'', JWT_SECRET:require('node:crypto').randomUUID()},
    stdio:'inherit'
  })
  t.after(() => child.kill())
  const get = path => fetch('http://127.0.0.1:'+port+path,{signal:AbortSignal.timeout(3000)})
  for(let i=0;i<60;i++){
    if(child.exitCode!==null)assert.fail('Server stopped')
    if(await get('/healthz').catch(()=>null))break
    await new Promise(resolve=>setTimeout(resolve,100))
  }
  for(const path of ['/healthz','/','/events','/admin','/ticket-delivery.js','/api/events','/api/stadiums']){
    const res=await get(path)
    assert.equal(res.status,200,path)
    if(path.startsWith('/api/'))await res.json()
    else assert.ok((await res.text()).length>0,path)
  }
  assert.ok((await (await get('/')).text()).includes('href="https://seatzo.example/"'))
  const landing=await (await get('/')).text()
  assert.match(landing,/Enter stadium/)
  assert.doesNotMatch(landing,/three\.min\.js/)
  for(const query of ['s=narendra-modi-stadium','booking=BKTEST','room=test','seat=1-1-1']){
    assert.match(await (await get('/?'+query)).text(),/<canvas id="c"/)
  }
  assert.equal((await (await get('/api/google')).json()).clientId,'seatzo-test.apps.googleusercontent.com')
  for(const asset of ['/vendor/gsap.min.js','/motion.js','/welcome.js']){
    const script=await get(asset)
    assert.equal(script.status,200)
    assert.match(script.headers.get('content-type'),/javascript/)
    assert.ok((await script.text()).length>500)
  }
  for(const [route,bundle] of [['/','welcome'],['/?s=eden-gardens','stadium'],['/events','events'],['/admin','login']]){
    const html=await (await get(route)).text()
    const links=Array.from(html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g),match=>match[1])
    assert.deepEqual(links.map(link=>link.split('?')[0]),['/ui/'+bundle+'.css','/responsive.css'])
    const response=await get(links[0])
    assert.equal(response.status,200)
    assert.match(response.headers.get('content-type'),/text\/css/)
    const css=await response.text()
    assert.match(css,/tailwindcss v4/)
    assert.doesNotMatch(css,/@apply|@source|@import/)
  }
  for(const [route,canonical] of [['/','https://seatzo.example/'],['/events','https://seatzo.example/events'],['/?s=eden-gardens','https://seatzo.example/stadium/eden-gardens'],['/stadium/eden-gardens','https://seatzo.example/stadium/eden-gardens']]){
    const html=await (await get(route)).text()
    assert.equal((html.match(/rel="canonical"/g)||[]).length,1,route)
    assert.ok(html.includes('href="'+canonical+'"'),route)
    assert.match(html,/meta name="description"/);assert.match(html,/og:image/);assert.match(html,/twitter:card/)
  }
  const sitemap=await (await get('/sitemap.xml')).text()
  assert.match(sitemap,/<loc>https:\/\/seatzo.example\/events<\/loc>/);assert.match(sitemap,/stadium\/eden-gardens/);assert.doesNotMatch(sitemap,/admin|api\//)
  assert.match((await get('/?room=test')).headers.get('x-robots-tag'),/noindex/)
  assert.match((await get('/events?tab=Inbox')).headers.get('x-robots-tag'),/noindex/)
  const page=await (await get('/admin')).text()
  assert.match(page,/type="password"/)
  assert.doesNotMatch(page,/accounts.google.com/)
  for(const route of ['setup','login']){
    const result=await fetch('http://127.0.0.1:'+port+'/api/admin/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-SS-Admin':'1'},body:'{}'})
    assert.equal(result.status,403)
    assert.equal(result.headers.get('set-cookie'),null)
  }
  for(const route of ['/missing-qa-page','/stadium/no-such-stadium']){
    const response=await get(route);assert.equal(response.status,404);assert.match(await response.text(),/Page not found[\s\S]+Browse events/)
  }
  const invalidAPI=await get('/api/unknown');assert.equal(invalidAPI.status,404);assert.deepEqual(await invalidAPI.json(),{error:'API route not found'})
  for(const [route,file] of [['/?s=eden-gardens','stadium.js'],['/?s=eden-gardens','app.js'],['/events','demo-ui.js'],['/events','match-tools.js'],['/events','event-locale.js']]){
    const source=await (await get(route)).text();assert.match(source,new RegExp('/'+file.replace('.','\\.')+'\\?v=[0-9a-f]{12}'))
  }
  assert.equal((await get('/backend/sender.gs')).status,404)
})
