'use strict'
const crypto=require('node:crypto')
const clientId=(process.env.PHONE_EMAIL_CLIENT_ID||'').trim()
const until=Date.parse(process.env.PHONE_EMAIL_FREE_UNTIL||'')
const enabled=()=>!!clientId&&Number.isFinite(until)&&Date.now()<until
const schema=['CREATE TABLE IF NOT EXISTS phone_proofs(id TEXT PRIMARY KEY, expires BIGINT NOT NULL)']
function routes(app){
 app.get('/phone/verify/:state',(req,res)=>{
  const nonce=crypto.randomBytes(18).toString('hex')
  res.set({'Cache-Control':'no-store','Referrer-Policy':'strict-origin','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; script-src 'nonce-"+nonce+"' https://www.phone.email/sign_in_button_v1.js 'unsafe-eval'"})
  if(!enabled()||!/^\d+$/.test(clientId)||!/^([a-f0-9]{32})$/.test(req.params.state))return res.sendStatus(404)
  res.type('html').send(`<!doctype html><meta name="viewport" content="width=device-width"><title>Seatzo · Mobile verification</title>
  <style>body{background:#081523;color:#f8faff;display:grid;place-items:center;min-height:90vh;font:16px/1.55 system-ui}main{max-width:340px;padding:24px;text-align:center}strong{letter-spacing:.2em;color:#f5d08e}p{color:#c4d4e6}.pe_signin_button{display:flex;justify-content:center}</style>
  <main><strong>SEATZO</strong><h1>Verify your phone</h1><p>Use the same mobile number you entered on Seatzo. Return to Seatzo after verification.</p>
  <div class="pe_signin_button" data-client-id="${clientId}"><script src="https://www.phone.email/sign_in_button_v1.js" async></script></div>
  <p id="feedback" role="status"></p></main>
  <script nonce="${nonce}">
   const channel=new BroadcastChannel('seatzo-${req.params.state}');
   channel.onmessage=()=>{channel.close();window.close()};
   function phoneEmailListener(user){
    const url=user?.user_json_url;
    if(!url){document.getElementById('feedback').textContent='Please retry verification.';return}
    channel.postMessage(url);
   }
  </script>`)
 })
}
async function verify(Q,token,dest){
 if(!enabled()||typeof token!=='string'||!/^https:\/\/user[.]phone[.]email\/user_[A-Za-z0-9_-]{6,256}[.]json$/.test(token)||!/^\+91[6-9]\d{9}$/.test(dest))return false
 const response=await fetch(token,{signal:AbortSignal.timeout(12000),redirect:'error',cache:'no-store'})
 if(!response.ok)return false
 const created=Date.parse(response.headers.get('last-modified'))
 if(!Number.isFinite(created)||Math.abs(Date.now()-created)>300000)return false
 const data=await response.json()
 if(data.client_id!=null&&String(data.client_id)!==clientId)return false
 if(!/^\+?91$/.test(String(data.user_country_code))||'+91'+data.user_phone_number!==dest)return false
 const digest=crypto.createHash('sha256').update(token).digest('hex')
 const [used]=await Q('INSERT INTO phone_proofs(id,expires) VALUES(?,?) ON CONFLICT(id) DO NOTHING RETURNING id',[digest,until])
 return !!used
}
module.exports={schema,enabled,clientId,routes,verify}
