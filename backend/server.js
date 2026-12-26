const express=require('express'),path=require('path'),fs=require('fs'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),crypto=require('crypto');
const PORT=process.env.PORT||3000,BRAND='Seatzo',PROD=process.env.NODE_ENV==='production';
if(PROD&&!process.env.JWT_SECRET)throw new Error('Set JWT_SECRET');
const SECRET=process.env.JWT_SECRET||'dev-secret-change-me',BASE=(process.env.BASE_URL||process.env.RENDER_EXTERNAL_URL||`http://localhost:${PORT}`).replace(/\/$/,'');
const DEV_OTP=process.env.OTP_DEV==='true'||(!PROD&&!process.env.SMS_PROVIDER),DEMO=process.env.DEMO_SOLD!=='false'; // DEMO_SOLD=false → no fake sold seats
// ---------- database: Postgres when DATABASE_URL is set (hosting), otherwise SQLite file (localhost) ----------
let Q,withInventory;
if(process.env.DATABASE_URL){const{Pool}=require('pg'),pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)?false:{rejectUnauthorized:false}});
 const run=client=>async(s,p=[])=>{let i=0;return(await client.query(s.replace(/\?/g,()=>'$'+ ++i),p)).rows};
 Q=run(pool);
 // Serialize scheduling and standalone bookings across Render instances.
 withInventory=async fn=>{
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   await client.query('SELECT pg_advisory_xact_lock(738201,1)');
   const result=await fn(run(client));
   await client.query('COMMIT');
   return result
  }catch(error){await client.query('ROLLBACK');throw error}
  finally{client.release()}
 }
}
else{const f=process.env.DB_FILE||path.join(__dirname,'..','seatsphere.db');let D;try{D=new(require('node:sqlite').DatabaseSync)(f)}catch{D=require('better-sqlite3')(f)}D.exec('PRAGMA journal_mode=WAL');
 Q=async(s,p=[])=>(/^\s*select/i.test(s)||/RETURNING (rev|id)$/i.test(s))?D.prepare(s).all(...p):(D.prepare(s).run(...p),[]);
 let queue=Promise.resolve();
 withInventory=fn=>{
  const result=queue.then(async()=>{
   D.exec('BEGIN IMMEDIATE');
   try{const value=await fn(Q);D.exec('COMMIT');return value}
   catch(error){D.exec('ROLLBACK');throw error}
  });
  queue=result.catch(()=>{});
  return result
 }
}
const phoneEmail=require('./phone-email');
const init=async()=>{for(const s of[...phoneEmail.schema,...require('./authenticator').schema,...require('./recovery').schema,...require('./delivery').schema,...require('./plus').schema,
 'CREATE TABLE IF NOT EXISTS judge_events(id TEXT PRIMARY KEY,rev INTEGER,data TEXT,expires BIGINT)',
 'CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE,phone TEXT UNIQUE,hash TEXT)',
 'CREATE TABLE IF NOT EXISTS seatzo_admin_credentials(id TEXT PRIMARY KEY,password_hash TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS google_accounts(subject TEXT PRIMARY KEY,uid TEXT UNIQUE NOT NULL REFERENCES users(id))',
 'CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,stadium TEXT NOT NULL,stadium_name TEXT,addr TEXT,event_date TEXT NOT NULL,sec INTEGER NOT NULL,sec_name TEXT,seats TEXT NOT NULL,total INTEGER NOT NULL,method TEXT,last4 TEXT,booked_at TEXT)',
 'CREATE TABLE IF NOT EXISTS seats(stadium TEXT,event_date TEXT,sec INTEGER,seat TEXT,booking_id TEXT,PRIMARY KEY(stadium,event_date,sec,seat))','CREATE INDEX IF NOT EXISTS seats_booking_idx ON seats(booking_id)']) await Q(s)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const stadiums=require('./stadiums').map(r=>{const[name,city,country,sport,cap,addr]=r.split('|'),IN=country==='India';return{id:slug(name),name,city,country,sport,cap:+cap,addr,base:IN?(sport==='cricket'?900:500):(sport==='cricket'?2500:3500)}});
// sections: 0-19 lower tier (front), 20-39 upper tier, 40-59 VIP suites. Front/sideline & VIP cost more.
const N=20,TOT=3*N,ZN=['Sideline','Corner','End'],MUL=[[2.8,2,1.5],[1.2,1.1,1]],dims=i=>i>=2*N?[3,8]:[10,14];
const zone=p=>{const s=Math.abs(Math.sin((p+.5)/N*2*Math.PI));return s>.75?0:s>.4?1:2};
const rawSections=st=>Array.from({length:TOT},(_,i)=>{const p=i%N;if(i>=2*N)return{i,t:2,p,z:0,no:300+p+1,name:'VIP Suite',price:Math.round(st.base*6/10)*10};const t=i<N?0:1,z=zone(p);return{i,t,p,z,no:(t?200:100)+p+1,name:`${t?'Upper Tier':'Lower Front'} ${ZN[z]}`,price:Math.round(st.base*MUL[t][z]/10)*10}});
// Row 1 is pitch-side. Use one schedule for the seat map and reservation.
const sections=st=>rawSections(st).map(sec=>{
 const rows=dims(sec.i)[0];
 const rowPrices=Array.from({length:rows},(_,r)=>Math.round(sec.price*(1+.20*(rows-1-r)/(rows-1))/10)*10);
 return {...sec,rowPrices}
});
const seatPrice=(sc,r)=>sc.rowPrices[r];
// Pick a stable fifth of each demo section. Adjacent seat numbers must not sell out a whole block.
const taken=async(sid,date,i)=>{const t=new Set,[R,C]=dims(i);
 if(DEMO){
  const seats=Array.from({length:R*C},(_,n)=>Math.floor(n/C)+'-'+n%C);
  let seed;
  for(let n=0;n<Math.round(R*C/5);n++){
   if(n%32===0)seed=crypto.createHash('sha256').update([sid,date,i,n].join('|')).digest();
   const j=n+Math.floor(seed[n%32]/256*(seats.length-n));
   [seats[n],seats[j]]=[seats[j],seats[n]];
   t.add(seats[n]);
  }
 }
 (await Q('SELECT seat FROM seats WHERE stadium=? AND event_date=? AND sec=?',[sid,date,i])).forEach(x=>t.add(x.seat));return t};
const find=id=>stadiums.find(s=>s.id===id),okDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&typeof d==='string'&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d&&d>=new Date(Date.now()+19800000).toISOString().slice(0,10);
const newId=()=>Date.now().toString(36)+crypto.randomBytes(3).toString('hex');
const sessionTag=u=>crypto.createHmac('sha256',SECRET).update(u.id+'|'+(u.hash||'')).digest('hex');
async function signedUser(token){
 const user=jwt.verify(token,SECRET);
 const [account]=await Q('SELECT users.id,users.hash,google_accounts.subject,reset_sessions.uid AS reset_uid FROM users LEFT JOIN google_accounts ON users.id=google_accounts.uid LEFT JOIN reset_sessions ON reset_sessions.uid=users.id WHERE users.id=?',[user.id]);
 if(!account||(user.tag?user.tag!==sessionTag(account):account.reset_uid||account.hash&&account.subject))throw Error('Session expired');
 return user
}
const sess=u=>({token:jwt.sign({id:u.id,name:u.name,tag:sessionTag(u)},SECRET,{expiresIn:'7d'}),user:{name:u.name,email:u.email||'',phone:u.phone||''}});
const auth=async(q,s,n)=>{try{q.u=await signedUser((q.headers.authorization||'').slice(7));n()}catch{s.status(401).json({error:'Please log in first'})}};
const isDup=e=>/CONSTRAINT|23505/.test(e?.code||'')||[1555,2067].includes(e?.errcode);
const A=f=>(rq,rs,n)=>f(rq,rs,n).catch(e=>{if(isDup(e))return rs.status(409).json({error:'Already exists'});console.error(e);rs.status(500).json({error:'Server error. Please try again.'})});
const {ticketGates}=require('./demo');
const shape=r=>{
 const seats=JSON.parse(r.seats);
 const gates=seats.map(key=>ticketGates({i:Number(r.sec),c:Number(key.split('-')[1])}));
 return {id:r.id,stadiumName:r.stadium_name,addr:r.addr,date:r.event_date,secName:r.sec_name,seats,gates,total:+r.total,method:r.method,last4:r.last4||undefined}};
// payment validation only. Card data is NEVER stored. Replace the "SIMULATED GATEWAY" step in /api/book with Razorpay / Stripe / PayU.
const PM={upi:p=>/^[\w.-]{2,}@[a-z]{2,}$/i.test(p.upi||''),card:p=>/^\d{13,19}$/.test((p.card||'').replace(/\s/g,''))&&/^(0[1-9]|1[0-2])\/\d{2}$/.test(p.exp||'')&&/^\d{3,4}$/.test(p.cvv||''),netbanking:p=>!!p.bank,wallet:p=>!!p.wallet};

const app=express();app.set('trust proxy',1);app.use(express.json({limit:'10kb'}));
const clientId=(process.env.GOOGLE_CLIENT_ID||'').trim();
const googleClient=/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)?new (require('google-auth-library').OAuth2Client)(clientId):null;
const mobileLogin=(!PROD&&DEV_OTP)||(process.env.SMS_PROVIDER==='twilio'&&['TWILIO_SID','TWILIO_TOKEN','TWILIO_FROM'].every(k=>!!process.env[k]?.trim()));
phoneEmail.routes(app);
app.get('/api/google',A(async(_,s)=>s.set('Cache-Control','no-store').json({clientId:googleClient?clientId:null,mobileLogin:mobileLogin||phoneEmail.enabled(),phoneClient:phoneEmail.enabled()?phoneEmail.clientId:null,emailRecovery:await recovery.emailReady()})));
app.post('/api/google',A(async(q,s)=>{
 if(!googleClient)return s.status(503).json({error:'Google sign-in is unavailable.'});
 const {credential,password,newPassword,recover}=q.body||{};
 if(!q.is('application/json')||typeof credential!=='string'||credential.length>7000)return s.status(400).json({error:'Invalid sign-in request'});
 let p;
 try{p=(await googleClient.verifyIdToken({idToken:credential,audience:clientId})).getPayload()}
 catch{return s.status(401).json({error:'Please sign in with Google again.'})}
 if(!p?.sub||p.email_verified!==true||!p.email||(!p.hd&&!/@gmail\.com$/i.test(p.email)))return s.status(403).json({error:'Use a verified Gmail or Google Workspace account.'});
 const [linked]=await Q('SELECT users.* FROM users JOIN google_accounts ON users.id=google_accounts.uid WHERE google_accounts.subject=?',[p.sub]);
 const email=p.email.toLowerCase();
 const fresh=Number.isInteger(p.iat)&&Math.abs(Date.now()/1000-p.iat)<300;
 if(linked){
  if(recover!==true)return s.json(sess(linked));
  if(!fresh||linked.email?.toLowerCase()!==email)return s.status(401).json({error:'Verify the original Google account again.'});
  if(newPassword===undefined)return s.json({link:true,email,canReset:true});
  if(typeof newPassword!=='string'||newPassword.length<10||Buffer.byteLength(newPassword)>72)return s.status(400).json({error:'Use at least 10 characters and at most 72 bytes.'});
  const next=await bcrypt.hash(newPassword,10);
  const changed=await Q("UPDATE users SET hash=? WHERE id=? AND COALESCE(hash,'')=? AND EXISTS (SELECT 1 FROM google_accounts WHERE subject=? AND uid=?) RETURNING id",[next,linked.id,linked.hash||'',p.sub,linked.id]);
  if(!changed.length)return s.status(409).json({error:'Account changed. Sign in again.'});
  return s.json(sess({...linked,hash:next}))
 }
 const [existing]=await Q('SELECT * FROM users WHERE email=?',[email]);
 if(existing){
  if(!existing.hash)return s.status(409).json({error:'Please use your original sign-in method.'});
  const canReset=/@gmail\.com$/i.test(email)&&fresh;
  if(recover===true&&!canReset)return s.status(401).json({error:'Verify your original Gmail account again.'});
  if(newPassword!==undefined){
   if(!canReset)return s.status(401).json({error:'Sign in again with your Gmail account to reset.'});
   if(typeof newPassword!=='string'||newPassword.length<10||Buffer.byteLength(newPassword)>72)return s.status(400).json({error:'Choose a new Seatzo password of at least 10 characters and at most 72 bytes.'});
   const next=await bcrypt.hash(newPassword,10);
   const changed=await Q('UPDATE users SET hash=? WHERE id=? AND hash=? AND NOT EXISTS (SELECT 1 FROM google_accounts WHERE uid=?) RETURNING id',[next,existing.id,existing.hash,existing.id]);
   if(!changed.length)return s.status(409).json({error:'Account changed. Sign in again.'});
   existing.hash=next
  }else{
  if(!password)return s.json({link:true,email,canReset});
  if(typeof password!=='string'||!(await bcrypt.compare(password,existing.hash)))return s.status(401).json({error:'Incorrect Seatzo password.'});
  }
  await Q('INSERT INTO google_accounts(subject,uid) VALUES(?,?)',[p.sub,existing.id]);
  return s.json(sess(existing))
 }
 if(recover===true)return s.status(404).json({error:'No Seatzo account for this Google address. Choose the email you originally used.'});
 const u={id:'g_'+crypto.randomBytes(24).toString('hex'),email,name:String(p.name||email.split('@')[0]).slice(0,60)};
 await Q('INSERT INTO users(id,name,email) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING',[u.id,u.name,email]);
 await Q('INSERT INTO google_accounts(subject,uid) VALUES(?,?) ON CONFLICT(subject) DO NOTHING',[p.sub,u.id]);
 const [account]=await Q('SELECT users.* FROM users JOIN google_accounts ON users.id=google_accounts.uid WHERE google_accounts.subject=?',[p.sub]);
 s.json(sess(account))
}));

app.get('/healthz',(q,s)=>{
  const revision=process.env.RENDER_GIT_COMMIT;
  if(revision && /^[0-9a-f]{40}$/i.test(revision))s.set('X-Seatzo-Revision',revision.slice(0,12));
  s.set('Cache-Control','no-store').send('ok');
});
app.get('/api/stadiums',(q,s)=>s.json(stadiums));
app.get('/api/event/:id/:date',(q,s)=>{const st=find(q.params.id);if(!st||!okDate(q.params.date))return s.status(400).json({error:'Invalid stadium or date'});s.json({stadium:st,sections:sections(st)})});
app.get('/api/event/:id/:date/:sec',A(async(q,s)=>{const st=find(q.params.id),i=+q.params.sec;if(!st||!okDate(q.params.date)||!Number.isInteger(i)||i<0||i>=TOT)return s.status(400).json({error:'Invalid request'});const[rows,cols]=dims(i);s.json({rows,cols,taken:[...await taken(st.id,q.params.date,i)]})}));
app.post('/api/signup',A(async(q,s)=>{const{name,email,password}=q.body||{};
 if(!name||String(name).trim().length<2||!/^\S+@\S+\.\S+$/.test(email||'')||String(password||'').length<8)return s.status(400).json({error:'Enter your name, a valid email and a password of 8+ characters'});
 const em=email.toLowerCase();if((await Q('SELECT id FROM users WHERE email=?',[em])).length)return s.status(409).json({error:'This email is already registered'});
 const u={id:newId(),name:String(name).trim().slice(0,60),email:em,hash:await bcrypt.hash(String(password),10)};await Q('INSERT INTO users(id,name,email,hash) VALUES(?,?,?,?)',[u.id,u.name,em,u.hash]);s.json(sess(u))}));
app.post('/api/login',A(async(q,s)=>{const{email,password}=q.body||{},[u]=await Q('SELECT * FROM users WHERE email=?',[String(email||'').trim().toLowerCase()]);
 if(!u||!u.hash||!(await bcrypt.compare(String(password||''),u.hash)))return s.status(401).json({error:'Email or password didn’t match. Use Forgot password? to set a Seatzo password.'});s.json(sess(u))}));
// ---------- Mobile number + OTP ----------
// Production SMS: SMS_PROVIDER=twilio + TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM (India: DLT-registered sender/template, e.g. MSG91 – swap the fetch below).
// Local testing: OTP is printed in the console and returned to the page (automatic when not in production).
const otps=new Map(),normPhone=p=>{p=String(p||'').replace(/[\s()-]/g,'');if(/^\d{10}$/.test(p))p='+91'+p;return /^\+\d{10,15}$/.test(p)?p:null};
const otpHash=(p,o)=>crypto.createHash('sha256').update(p+o+SECRET).digest('hex');
async function sendSms(to,body){
 if(process.env.SMS_PROVIDER==='twilio'){const r=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_SID}/Messages.json`,{method:'POST',signal:AbortSignal.timeout(10000),headers:{Authorization:'Basic '+Buffer.from(process.env.TWILIO_SID+':'+process.env.TWILIO_TOKEN).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({To:to,From:process.env.TWILIO_FROM,Body:body})});if(!r.ok)throw new Error('SMS provider error '+r.status);return true}
 if(!PROD&&DEV_OTP)return false;throw new Error('SMS provider not configured')}
const recovery=require('./recovery').setup({app,Q,A,auth,SECRET,sessionTag,mobileLogin:mobileLogin&&process.env.SMS_PROVIDER==='twilio',sendSms,normPhone,sess});
require('./authenticator').setup({app,Q,A,auth,SECRET,sessionTag,sess,recovery});
app.post('/api/otp/send',A(async(q,s)=>{
 if(!mobileLogin)return s.status(503).json({error:'Mobile sign-in is unavailable. Please use email instead.'});
 const phone=normPhone(q.body&&q.body.phone);if(!phone)return s.status(400).json({error:'Enter a valid mobile number'});
 if(!await recovery.limit('ip:'+q.ip,12,900000)||!await recovery.limit('dest:'+phone,5,3600000))return s.status(429).json({error:'Too many requests. Try again later.'});
 const old=otps.get(phone);if(old&&Date.now()-old.at<30000)return s.status(429).json({error:'Please wait 30 seconds before requesting another OTP'});
 const otp=String(crypto.randomInt(100000,1000000));
 try{const sent=await sendSms(phone,`${otp} is your ${BRAND} login OTP. Valid for 5 minutes.`);otps.set(phone,{h:otpHash(phone,otp),exp:Date.now()+3e5,tries:0,at:Date.now()});
  if(!sent)console.log(`[DEV OTP] ${phone}: ${otp}`);s.json(sent?{phone}:{phone,devOtp:otp})}catch{s.status(503).json({error:'Mobile sign-in is unavailable. Please use email instead.'})}}));
app.post('/api/otp/verify',A(async(q,s)=>{const{otp,name}=q.body||{},phone=normPhone(q.body&&q.body.phone),r=phone&&otps.get(phone);
 if(!r||r.exp<Date.now())return s.status(400).json({error:'OTP expired. Please request a new one.'});
 if(++r.tries>5){otps.delete(phone);return s.status(429).json({error:'Too many attempts. Please request a new OTP.'})}
 if(otpHash(phone,String(otp||''))!==r.h)return s.status(400).json({error:'Wrong OTP'});
 otps.delete(phone);
 let[u]=await Q('SELECT * FROM users WHERE phone=?',[phone]);
 if(!u){if(q.body.signup!==true)return s.status(400).json({error:'No linked account. Log in by email and link your number first.'});if(!name||String(name).trim().length<2){return s.status(400).json({error:'New number – please enter your name to create your account'})}
  u={id:newId(),name:String(name).trim().slice(0,60),phone};await Q('INSERT INTO users(id,name,phone) VALUES(?,?,?)',[u.id,u.name,phone])}
 s.json(sess(u))}));
app.get('/api/me',auth,A(async(q,s)=>{const[u]=await Q('SELECT name,email,phone FROM users WHERE id=?',[q.u.id]);if(!u)return s.status(401).json({error:'Please log in first'});s.json({user:{name:u.name,email:u.email||'',phone:u.phone||''}})}));
app.get('/api/bookings',auth,A(async(q,s)=>s.json((await Q('SELECT * FROM bookings WHERE user_id=? AND EXISTS(SELECT 1 FROM seats WHERE booking_id=bookings.id) ORDER BY booked_at DESC',[q.u.id])).map(shape))));
app.post('/api/book',auth,A(async(q,s)=>{const{stadium,date,sec,seats,method,pay}=q.body||{},st=find(stadium);
 if(!st||!okDate(date)||!Number.isInteger(sec)||sec<0||sec>=TOT||!Array.isArray(seats)||!seats.length||seats.length>8)return s.status(400).json({error:'Invalid booking request'});
 const[R,C]=dims(sec),ids=[...new Set(seats)];
 if(!ids.every(x=>typeof x==='string'&&/^(0|[1-9]\d*)-(0|[1-9]\d*)$/.test(x)&&+x.split('-')[0]<R&&+x.split('-')[1]<C))return s.status(400).json({error:'Invalid seats'});
 if(!Object.hasOwn(PM,method)||(q.body.simulation!==true&&!PM[method](pay||{})))return s.status(400).json({error:'Please check your payment details'});
 const tk=await taken(st.id,date,sec);if(ids.some(x=>tk.has(x)))return s.status(409).json({error:'Some seats were just taken. Please pick others.'});
 const sc=sections(st)[sec],total=ids.reduce((a,x)=>a+seatPrice(sc,+x.split('-')[0]),0),id='BK'+newId().toUpperCase();
 if(q.body.quotedTotal!==undefined&&q.body.quotedTotal!==total)return s.status(409).json({error:'Prices changed. Reload the map and review your seats.'});
 const last4=method==='card'&&q.body.simulation!==true?pay.card.replace(/\s/g,'').slice(-4):null;
 try{
  const booked=await withInventory(async db=>{
   const field=k=>process.env.DATABASE_URL?"data::jsonb->>'"+k+"'":"json_extract(data,'$."+k+"')";
   const matches=await db('SELECT id FROM judge_events WHERE '+field('stadium')+'=? AND '+field('date')+'=? LIMIT 1',[stadium,date]);
   if(matches.length)return false;
   await db(`INSERT INTO seats(stadium,event_date,sec,seat,booking_id) VALUES ${ids.map(()=>'(?,?,?,?,?)').join(',')}`,ids.flatMap(x=>[st.id,date,sec,x,id]));
   await db('INSERT INTO bookings(id,user_id,stadium,stadium_name,addr,event_date,sec,sec_name,seats,total,method,last4,booked_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',[id,q.u.id,st.id,st.name,st.addr,date,sec,`${sc.no} · ${sc.name}`,JSON.stringify(ids),total,method,last4,new Date().toISOString()]);
   return true
  });
  if(!booked)return s.status(409).json({error:'This date has a scheduled event. Choose the match in the seat map.'})
 }catch(e){
  if(isDup(e))return s.status(409).json({error:'Some seats were just taken. Please pick others.'});
  throw e
 }
 const emailStatus=await delivery.enqueue(q,'',id,q.u.id);
 s.json({emailStatus,booking:shape({id,sec,stadium_name:st.name,addr:st.addr,event_date:date,sec_name:`${sc.no} · ${sc.name}`,seats:JSON.stringify(ids),total,method,last4})})}));

// ---------- SEO ----------
const assetVersion=name=>crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'..','frontend','public',name))).digest('hex').slice(0,12);
// All local JS and CSS in the same release must be cache-busted together.
const versionedPage=(file,folder='public')=>fs.readFileSync(path.join(__dirname,'..','frontend',folder,file),'utf8')
 .replace(/((?:src|href)=")\/((?!vendor\/)[a-zA-Z0-9_./-]+\.(?:js|css))(?:\?v=[a-zA-Z0-9_-]+)?(")/g,(_,start,name,end)=>start+'/'+name+'?v='+assetVersion(name)+end);
const page=versionedPage('index.html'),eventsPage=versionedPage('demo.html'),welcome=versionedPage('welcome.html','').replace(/\{\{BASE\}\}/g,BASE);
const jsonLD=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const siteImage=BASE+'/bowl.jpg';
const venueImage=id=>fs.existsSync(path.join(__dirname,'..','frontend','public','venues',id+'.webp'))?BASE+'/venues/'+id+'.webp':siteImage;
function seoTags({title,description,url,image=siteImage,noindex=false,schema}){
 return `<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(url)}"><meta name="robots" content="${noindex?'noindex, follow':'index, follow, max-image-preview:large'}"><meta property="og:type" content="website"><meta property="og:site_name" content="Seatzo"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}">${schema?'<script type="application/ld+json">'+jsonLD(schema)+'</script>':''}`
}
const websiteSchema={'@context':'https://schema.org','@type':'WebSite',name:'Seatzo',url:BASE+'/'};
const publicMeta=(row,now=Date.now())=>{
 const e=require('./event-title').readEvent(row.data),venue=find(e.stadium);
 if(require('./plus').status(e,venue,now)!=='Public')return null;
 return {id:row.id,title:e.title,venue,date:e.date,time:e.time}
};
async function publicMetaList(){
 const now=Date.now();
 return (await Q('SELECT id,data FROM judge_events WHERE expires>?',[now])).map(row=>publicMeta(row,now)).filter(Boolean).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
}
const eventUrl=id=>BASE+'/events?id='+encodeURIComponent(id);
function eventsSEO(meta,privateView=false){
 const title=meta?meta.title+' – Seat preview at '+meta.venue.name+' | Seatzo':'Upcoming events and 3D seat previews | Seatzo';
 const description=meta?`Explore seating for ${meta.title} at ${meta.venue.name}, ${meta.venue.city}, on ${meta.date} at ${meta.time} IST. Practice reservations only; no payment or entry.`:'Discover cricket and football fixtures, compare stadium seat views, and plan your reservation. Practice reservations only; no payment or venue entry.';
 const url=meta?eventUrl(meta.id):BASE+'/events';
 return seoTags({title,description,url,noindex:privateView,image:meta?venueImage(meta.venue.id):siteImage,schema:privateView?null:{'@context':'https://schema.org','@type':'WebPage',name:title,description,url,isPartOf:websiteSchema}})
}
const list='<ul>'+stadiums.map(x=>`<li><a href="/stadium/${x.id}">${esc(x.name)}, ${esc(x.city)}</a> – ${esc(x.addr)}</li>`).join('')+'</ul>';
app.get('/index.html',(q,s)=>s.redirect(301,'/'));
require('./admin')({app,Q,signedUser,PROD,A,withInventory,otps,recovery,eventsPage});
require('./plus').install({app,Q,auth,A,find,dims,withInventory});
app.get('/events',A(async(req,res)=>{
 const id=typeof req.query.id==='string'&&/^[a-f0-9]{32}$/.test(req.query.id)?req.query.id:null;
 const rows=id?await Q('SELECT id,data FROM judge_events WHERE id=? AND expires>?',[id,Date.now()]):[];
 const meta=rows.length?publicMeta(rows[0]):null;
 const privateView=Object.keys(req.query).some(key=>key!=='id')||(Object.hasOwn(req.query,'id')&&!meta);
 if(privateView)res.set('X-Robots-Tag','noindex, follow');
 const initial=meta&&!privateView?`<h1>${esc(meta.title)}</h1><p>${esc(meta.venue.name)} · ${esc(meta.date)} · ${esc(meta.time)} IST</p><p>Explore the 3D seat map. Practice reservations only.</p><a href="/?room=${meta.id}">Explore in 3D</a>`:
  privateView?'Loading event…':'<h1>Upcoming events</h1><p>Explore cricket and football stadium seating and practice reservations.</p><noscript><p>Enable JavaScript to view event availability and choose seats.</p><ul>'+ (await publicMetaList()).map(e=>'<li><a href="/events?id='+e.id+'">'+esc(e.title)+' · '+esc(e.date)+'</a></li>').join('')+'</ul></noscript>';
 res.set('Cache-Control','no-cache').type('html').send(eventsPage.replace('<title>Seatzo • Events</title>',()=>eventsSEO(meta,privateView)).replace('Loading events…',()=>initial))
}));
app.get('/demo.html',(req,res)=>res.redirect(302,'/events'+(req.originalUrl.includes('?')?req.originalUrl.slice(req.originalUrl.indexOf('?')):'')));
app.get('/vendor/gsap.min.js',(_,res)=>res.sendFile(require.resolve('gsap/dist/gsap.min.js')));
app.use(express.static(path.join(__dirname,'..','frontend','public'),{index:false}));
// Use the generic stadium illustration only for known venues without individual art.
app.get('/venues/:id.webp',(q,s,next)=>find(q.params.id)?s.redirect(302,'/bowl.jpg'):next());
app.get('/',(q,s,next)=>{
 if(['s','room','booking','stand','seat','map','picker'].some(key=>Object.hasOwn(q.query,key)))return next();
 s.set('Cache-Control','no-cache').type('html').send(welcome.replace('<!--SEO-STADIUMS-->',()=>'<noscript>'+list+'</noscript>'));
});
app.get('/',(q,s)=>{
 const st=typeof q.query.s==='string'?find(q.query.s):null,privateView=Object.keys(q.query).some(key=>key!=='s')||!st;
 const title=st?st.name+' 3D Seat Map | Seatzo':'Seatzo – 3D stadium explorer';
 const url=st?BASE+'/stadium/'+st.id:BASE+'/';
 const description=st?`Explore ${st.name} in ${st.city}. Compare interactive 3D seating views and plan a practice reservation.`:'Explore 3D cricket and football stadiums and compare the view from different seats.';
 if(privateView)s.set('X-Robots-Tag','noindex, follow');
 const html=page.replace('<!--SEO-->',()=>seoTags({title,description,url,image:st?venueImage(st.id):siteImage,noindex:privateView,schema:privateView?null:{'@context':'https://schema.org','@type':'WebPage',name:title,url,description,isPartOf:websiteSchema}})).replace('<!--STADIUMS-->',()=>list);
 s.set('Cache-Control','no-cache').type('html').send(html)
});
app.get('/robots.txt',(q,s)=>s.type('text').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: ${BASE}/sitemap.xml\n`));
app.get('/sitemap.xml',A(async(q,s)=>{
 const events=await publicMetaList(),urls=[BASE+'/',BASE+'/events',...stadiums.map(x=>BASE+'/stadium/'+x.id),...events.map(e=>eventUrl(e.id))];
 s.set('Cache-Control','public, max-age=300').type('xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+esc(url)+'</loc></url>').join('')+'</urlset>')
}));
app.get('/stadium/:id',(q,s)=>{const x=find(q.params.id);if(!x)return notFound(q,s);
 const t=`${x.name}, ${x.city} – 3D Seat Map & ${x.sport==='cricket'?'Cricket':'Football'} Tickets | ${BRAND}`,d=`Explore seating at ${x.name}, ${x.addr}. Capacity ${x.cap.toLocaleString('en-IN')}. Explore sections in 3D and plan a practice reservation.`,url=`${BASE}/stadium/${x.id}`;
 const ld=JSON.stringify({'@context':'https://schema.org','@type':'StadiumOrArena',name:x.name,url,maximumAttendeeCapacity:x.cap,address:{'@type':'PostalAddress',streetAddress:x.addr,addressLocality:x.city,addressCountry:x.country}}).replace(/</g,'\\u003c');
 s.type('html').send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${seoTags({title:t,description:d,url,image:venueImage(x.id),schema:JSON.parse(ld)})}</head><body style="font-family:system-ui;max-width:640px;margin:40px auto;padding:0 16px"><h1>${esc(x.name)}</h1><p>${esc(x.addr)} · ${x.sport} · capacity ${x.cap.toLocaleString('en-IN')}</p><p><a href="/?s=${x.id}">Open the 3D seat map and plan seats →</a></p><p>Seatzo reservations are for planning only. No payment or venue admission.</p><p><a href="/events">Browse events</a> · <a href="/">Seatzo home</a></p></body></html>`)});
const delivery=require('./delivery').setup({app,Q,A,auth,recovery,signedUser,googleClient,clientId,BASE,find,sections,pdf:require('./demo').ticketsPDF});
require('./demo')({app,Q,find,sections,dims,okDate,signedUser,delivery,withInventory});
function notFound(req,res){
 res.status(404).set('X-Robots-Tag','noindex').type('html').send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | Seatzo</title>
<style>body{margin:0;background:#061324;color:#f4f8fd;font:16px/1.6 system-ui,sans-serif;min-height:100vh;display:grid;place-items:center}main{width:min(90%,520px);padding:32px;box-sizing:border-box}img{width:150px;max-width:100%}h1{font-size:clamp(2rem,7vw,3rem);line-height:1.1;margin:18px 0}p{color:#c1d2e5}nav{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}a{display:inline-block;color:#061324;background:#b3fa55;font-weight:700;text-decoration:none;padding:12px 18px;border-radius:10px}a+a{background:#172f47;color:white}a:focus-visible{outline:3px solid white;outline-offset:3px}</style></head>
<body><main><a href="/" style="padding:0;background:none"><img alt="Seatzo home" src="/seatzo.svg"></a><p>404</p><h1>Page not found</h1><p>The page may have moved or the link may be incorrect. Explore available stadiums or events.</p><nav aria-label="Recovery links"><a href="/">Go to home</a><a href="/events">Browse events</a></nav></main></body></html>`)
}
app.use('/api',(req,res)=>res.status(404).json({error:'API route not found'}));
app.use(notFound);
// Expiration ends event operations. Retain receipts and their booking records.
init().then(()=>{
 require('./plus').report(Q,find).then(({events,counts,overlaps})=>console.log('Seatzo listing counts',JSON.stringify({library:events.length,...counts,overlaps,exceptions:events.filter(x=>x.state!=='Public').slice(0,10).map(x=>({ref:x.id.slice(-6),state:x.state,seats:x.seats}))}))).catch(()=>console.warn('Listing summary unavailable'));
 return app.listen(PORT,()=>console.log(`${BRAND} running at ${BASE}`+(process.env.DATABASE_URL?' (Postgres)':' (SQLite)')))}).catch(e=>{console.error(e);process.exit(1)});
