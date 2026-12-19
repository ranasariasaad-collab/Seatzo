const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {spawn}=require('node:child_process')
const {DatabaseSync}=require('node:sqlite')
test('customer recovery preserves ownership, limits guesses and consumes codes once',async t=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'seatzo-test-'))
 const port=47000+crypto.randomInt(1000),dbFile=path.join(dir,'test.db')
 const mock=path.join(dir,'sms.cjs')
 fs.writeFileSync(mock,"global.fetch=async (url,opts)=>{if(!url.startsWith('https://api.twilio.com/'))throw Error();process.send(opts.body.get('Body').slice(0,6));return {ok:true}}")
 const child=spawn(process.execPath,['-r',mock,require.resolve('../backend/server')],{stdio:['ignore','ignore','inherit','ipc'],env:{...process.env,JWT_SECRET:crypto.randomUUID(),DATABASE_URL:'',DB_FILE:dbFile,PORT:String(port),NODE_ENV:'production',SMS_PROVIDER:'twilio',TWILIO_SID:'test',TWILIO_TOKEN:'test',TWILIO_FROM:'test'}})
 let db
 t.after(async()=>{db?.close();if(child.exitCode===null){const stop=require('events').once(child,'exit');child.kill();await stop}fs.rmSync(dir,{recursive:true,force:true})})
 const api=async(route,body,headers={})=>{
  const res=await fetch('http://127.0.0.1:'+port+'/api/'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)})
  return {status:res.status,...await res.json()}
 }
 for(let i=0;i<70;i++){if(await api('google').catch(()=>false))break;await new Promise(r=>setTimeout(r,100))}
 db=new DatabaseSync(dbFile)
 const email='member@example.org',password='initial password',next='updated password'
 const account=await api('signup',{email,password,name:'Member'})
 const auth={Authorization:'Bearer '+account.token}
 const request={channel:'email',contact:email},send=(body,h)=>api('recovery/send',body,h),verify=(body,h)=>api('recovery/verify',body,h)
 assert.equal((await send(request)).status,503)
 const key=crypto.randomUUID()
 db.prepare('INSERT INTO mail_sender VALUES(1,?,?,100)').run(crypto.createHash('sha256').update(key).digest('hex'),Date.now())
 const pull=()=>api('ticket-dispatch',{action:'pull',quota:99,recovery:true},{'X-Delivery-Key':key})
 await pull()
 const uid=db.prepare('SELECT id FROM users').get().id
 db.prepare("INSERT INTO bookings(id,user_id,stadium,event_date,sec,seats,total) VALUES('test',?,'test','2030-01-01',1,'[]',0)").run(uid)
 assert.deepEqual(await send(request),{status:200,ok:true})
 assert.equal((await send(request)).status,429)
 const {otp,to}=await pull()
 assert.equal(to,email)
 assert.equal((await pull()).idle,true)
 const reset={...request,password:next,otp}
 assert.equal((await verify({...reset,otp:'invalid'})).status,400)
 const results=await Promise.all([verify(reset),verify(reset)])
 assert.deepEqual(results.map(r=>r.status).sort(),[200,400])
 assert.equal((await api('me',undefined,auth)).status,401)
 assert.equal((await api('login',{email,password})).status,401)
 const session=await api('login',{email,password:next})
 assert.equal(session.status,200)
 const headers={Authorization:'Bearer '+session.token}
 const link={channel:'link',contact:'9876543210',password:next}
 assert.equal((await send(link)).status,401)
 const sms=()=>require('node:events').once(child,'message',{signal:AbortSignal.timeout(5000)}).then(([value])=>value)
 const first=sms()
 assert.equal((await send(link,headers)).status,200)
 assert.equal((await verify({...link,otp:await first},headers)).phone,'+919876543210')
 const second=sms(),mobile={channel:'sms',contact:link.contact}
 assert.equal((await send(mobile)).status,200)
 assert.equal((await verify({...mobile,otp:await second,password:'final password'})).status,200)
 assert.equal((await api('login',{email,password:'final password'})).status,200)
 assert.equal(db.prepare('SELECT user_id FROM bookings').get().user_id,uid)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n,1)
 db.exec('DELETE FROM reset_codes')
 await send(request)
 const expired=await pull()
 db.exec('UPDATE reset_codes SET created=0')
 assert.equal((await verify({...reset,otp:expired.otp})).status,400)
 await send(request)
 const fresh=await pull()
 for(let i=0;i<5;i++)assert.equal((await verify({...reset,otp:fresh.otp==='000000'?'111111':'000000'})).status,400)
 assert.equal((await verify({...reset,otp:fresh.otp})).status,400)
 assert.deepEqual(await send({...request,contact:'absent@example.org'}),{status:200,ok:true})
})
