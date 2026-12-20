'use strict'
const crypto=require('node:crypto')
const clientId=(process.env.PHONE_EMAIL_CLIENT_ID||'').trim()
const until=Date.parse(process.env.PHONE_EMAIL_FREE_UNTIL||'')
const enabled=()=>!!clientId&&Number.isFinite(until)&&Date.now()<until
const schema=['CREATE TABLE IF NOT EXISTS phone_proofs(id TEXT PRIMARY KEY, expires BIGINT NOT NULL)']
function routes(app){
 app.get('/phone/return/:state',(req,res)=>{
  const nonce=crypto.randomBytes(18).toString('hex')
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; script-src 'nonce-"+nonce+"'"})
  if(!/^[a-f0-9]{32}$/.test(req.params.state))return res.sendStatus(400)
  res.type('html').send(`<!doctype html><meta name="viewport" content="width=device-width"><title>Seatzo · Mobile verification</title>
  <p>Return to Seatzo to finish verification.</p>
  <script nonce="${nonce}">
   const token=new URLSearchParams(location.search).get('access_token');
   history.replaceState(null,'','/phone/return');
   const channel=new BroadcastChannel('seatzo-${req.params.state}');
   channel.onmessage=()=>{channel.close();window.close()};
   channel.postMessage(token);
  </script>`)
 })
}
async function verify(Q,token,dest){
 if(!enabled()||typeof token!=='string'||!token||token.length>4096||!/^\+91[6-9]\d{9}$/.test(dest))return false
 const body=new FormData()
 body.append('access_token',token)
 body.append('client_id',clientId)
 const response=await fetch('https://eapi.phone.email/getuser',{method:'POST',body,signal:AbortSignal.timeout(12000),redirect:'error'})
 if(!response.ok)return false
 const data=await response.json()
 if(Number(data.status)!==200||!/^\+?91$/.test(String(data.country_code))||'+91'+data.phone_no!==dest)return false
 const digest=crypto.createHash('sha256').update(token).digest('hex')
 const [used]=await Q('INSERT INTO phone_proofs(id,expires) VALUES(?,?) ON CONFLICT(id) DO NOTHING RETURNING id',[digest,until])
 return !!used
}
module.exports={schema,enabled,clientId,routes,verify}
