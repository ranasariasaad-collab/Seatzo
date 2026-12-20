'use strict'
const crypto=require('node:crypto')
const bcrypt=require('bcryptjs')
const phoneEmail=require('./phone-email')
const schema=[
 'CREATE TABLE IF NOT EXISTS recovery_sender (id INTEGER PRIMARY KEY, seen BIGINT)',
 'CREATE TABLE IF NOT EXISTS reset_codes (id TEXT PRIMARY KEY, uid TEXT, stamp TEXT, nonce TEXT, created BIGINT, tries INTEGER, pending INTEGER)',
 'CREATE TABLE IF NOT EXISTS reset_limits (id TEXT PRIMARY KEY, until_ms BIGINT, hits INTEGER)',
 'CREATE TABLE IF NOT EXISTS reset_sessions (uid TEXT PRIMARY KEY)'
]
function setup({app,Q,A,auth,SECRET,sessionTag,mobileLogin,sendSms,normPhone,sess}){
 const mac=value=>crypto.createHmac('sha256',SECRET).update('seatzo-reset:'+value).digest('hex')
 const code=row=>String(parseInt(mac(row.id+':'+row.nonce).slice(0,12),16)%1000000).padStart(6,'0')
 const emailReady=async()=>{
  const [row]=await Q('SELECT r.seen,m.quota FROM recovery_sender r JOIN mail_sender m ON r.id=m.id WHERE r.id=1 AND m.seen>=r.seen')
  return !!row&&+row.seen>Date.now()-240000&&+row.quota>0
 }
 async function pull(){
  const [owner]=await Q('SELECT * FROM reset_codes WHERE id=? AND pending=2 AND created>?',[mac('admin:v1'),Date.now()-420000])
  if(owner){
   const [claim]=await Q('UPDATE reset_codes SET pending=0 WHERE id=? AND nonce=? AND pending=2 RETURNING id',[owner.id,owner.nonce])
   if(claim)return {reset:true,to:owner.uid,otp:code(owner)}
  }
  const [row]=await Q('SELECT r.*,u.email FROM reset_codes r JOIN users u ON u.id=r.uid WHERE r.pending=1 AND r.created>? ORDER BY r.created LIMIT 1',[Date.now()-420000])
  if(!row)return
  const [claim]=await Q('UPDATE reset_codes SET pending=0 WHERE id=? AND nonce=? AND pending=1 RETURNING id',[row.id,row.nonce])
  if(claim)return {reset:true,to:row.email,otp:code(row)}
 }
 async function limit(key,max,ms){
  const now=Date.now()
  const rows=await Q('INSERT INTO reset_limits(id,until_ms,hits) VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET hits=CASE WHEN reset_limits.until_ms<=? THEN 1 ELSE reset_limits.hits+1 END,until_ms=CASE WHEN reset_limits.until_ms<=? THEN excluded.until_ms ELSE reset_limits.until_ms END WHERE reset_limits.until_ms<=? OR reset_limits.hits<? RETURNING id',[mac(key),now+ms,now,now,now,max])
  return !!rows.length
 }
 const fail=res=>res.status(400).json({error:'Invalid or expired code. Check the latest message or request a new code.'})
 const slow=res=>res.status(429).json({error:'Too many requests. Wait before trying again.'})
 const member=(req,res,next)=>['tickets','link'].includes(req.body?.channel)?auth(req,res,next):next()
 for(const step of ['send','verify','reset','phone'])app.post('/api/recovery/'+step,member,A(async(req,res)=>{
  res.set('Cache-Control','no-store')
  const {channel,contact,otp,password}=req.body||{}
  const tickets=channel==='tickets',link=channel==='link',email=channel==='email'||tickets
  const signIn=channel==='signin'&&step==='phone'
  if(typeof contact!=='string'||(!signIn&&!['email','sms','link','tickets'].includes(channel)))return res.sendStatus(400)
  const dest=email?contact.trim().toLowerCase():normPhone(contact)
  if(!dest||email&&(dest.length>254||!/^[a-z0-9._%+\-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(dest)))return res.status(400).json({error:'Check your email or mobile number.'})
  if(tickets&&!(await Q('SELECT id FROM users WHERE id=? AND email=?',[req.u.id,dest])).length)return fail(res)
  const id=mac((tickets||link?'':'v2:')+channel+':'+dest+':'+(req.u?.id||''))
  if(link&&(!req.u.iat||Date.now()-req.u.iat*1000>600000))return res.status(403).json({error:'Sign in again before linking a new number. Link it within 10 minutes.'})
  if(step==='phone'){
   if(email||!phoneEmail.enabled())return res.status(503).json({error:'Mobile verification is unavailable. Use email.'})
   if(!await limit('phone-ip:'+req.ip,15,900000)||!await limit('phone-dest:'+dest,5,900000))return slow(res)
   const [user]=await Q('SELECT * FROM users WHERE '+(link?'id':'phone')+'=?',[link?req.u.id:dest])
   const denied=()=>res.status(400).json({error:'Unable to verify this number. Use the mobile number linked to your account.'})
   if(link&&(!user||user.phone))return res.status(403).json({error:'This account already has a linked number.'})
   try{
    if(!await phoneEmail.verify(Q,req.body.phoneToken,dest)||!user)return denied()
   }catch{return res.status(503).json({error:'Mobile verification failed. Try again later.'})}
   if(link){
    const [saved]=await Q("UPDATE users SET phone=? WHERE id=? AND phone IS NULL AND COALESCE(hash,'')=COALESCE(?, '') RETURNING id",[dest,user.id,user.hash])
    return saved?res.json({phone:dest}):denied()
   }
   if(signIn)return res.json(sess(user))
   if(!user.email)return denied()
   const resetToken=crypto.randomBytes(32).toString('hex')
   await Q('INSERT INTO reset_codes(id,uid,stamp,nonce,created,tries,pending) VALUES(?,?,?,?,?,0,-1) ON CONFLICT(id) DO UPDATE SET uid=excluded.uid,stamp=excluded.stamp,nonce=excluded.nonce,created=excluded.created,tries=0,pending=-1',[id,user.id,sessionTag(user),mac(resetToken),Date.now()])
   return res.json({resetToken})
  }
  if(step==='send'){
   if(email?!await emailReady():!mobileLogin)return res.status(503).json({error:email?'Email delivery is offline. Use Google recovery.':'SMS delivery is offline. Use email or Google.'})
   if(!await limit('ip:'+req.ip,12,900000)||!await limit('dest:'+dest,5,3600000))return slow(res)
   const [u]=await Q('SELECT * FROM users WHERE '+(link?'id':email?'email':'phone')+'=?',[link?req.u.id:dest])
   if(link){
    if(!u||u.phone)return res.status(403).json({error:'This account already has a linked number.'})
    if((await Q('SELECT id FROM users WHERE phone=?',[dest])).length)return res.status(409).json({error:'This number cannot be linked. Use the account already linked to it.'})
   }
   const nonce=crypto.randomBytes(24).toString('hex'),now=Date.now()
   const [created]=await Q('INSERT INTO reset_codes(id,uid,stamp,nonce,created,tries,pending) VALUES(?,?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET uid=excluded.uid,stamp=excluded.stamp,nonce=excluded.nonce,created=excluded.created,tries=0,pending=excluded.pending WHERE reset_codes.created<=? RETURNING id',[id,u?.id||null,u?sessionTag(u):null,nonce,now,email&&u?1:0,now-60000])
   if(!created)return res.status(429).json({error:'Wait one minute before requesting another code.'})
   if(u&&!email){
    const body=code({id,nonce})+' is your Seatzo '+(link?'link mobile':'password reset')+' code. Expires in 10 minutes. Never share it.'
    const delivery=sendSms(dest,body).catch(async()=>{
     await Q('DELETE FROM reset_codes WHERE id=? AND nonce=?',[id,nonce])
     console.warn('Seatzo SMS delivery failed');return false
    })
    if(link){if(!await delivery)return res.status(503).json({error:'SMS could not be sent. Try again later.'})}
    else delivery.catch(()=>{})
   }
   return res.json({ok:true})
  }
  const [row]=await Q('SELECT * FROM reset_codes WHERE id=?',[id])
  if(!row)return fail(res)
  if(step==='reset'){
   const token=req.body.resetToken
   if(link||tickets||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return fail(res)
   if(typeof password!=='string'||password.length<10||Buffer.byteLength(password)>72)return res.status(400).json({error:'Choose a Seatzo password of 10 characters or more, up to 72 bytes.'})
   const [used]=await Q('DELETE FROM reset_codes WHERE id=? AND nonce=? AND pending=-1 AND created>? RETURNING id',[id,mac(token),Date.now()-300000])
   if(!used)return res.status(400).json({error:'Verification expired. Request another code.'})
  }else{
   if(typeof otp!=='string'||!/^\d{6}$/.test(otp))return fail(res)
   const [attempt]=await Q('UPDATE reset_codes SET tries=tries+1 WHERE id=? AND nonce=? AND pending>=0 AND tries<5 AND created>? RETURNING id',[id,row.nonce,Date.now()-600000])
   if(!attempt||!crypto.timingSafeEqual(Buffer.from(code(row)),Buffer.from(otp))||!row.uid)return fail(res)
   if(!link&&!tickets){
    const resetToken=crypto.randomBytes(32).toString('hex')
    const [verified]=await Q('UPDATE reset_codes SET nonce=?,pending=-1,created=? WHERE id=? AND nonce=? AND pending>=0 RETURNING id',[mac(resetToken),Date.now(),id,row.nonce])
    return verified?res.json({resetToken}):fail(res)
   }
   const [used]=await Q('DELETE FROM reset_codes WHERE id=? AND nonce=? RETURNING id',[id,row.nonce])
   if(!used)return fail(res)
  }
  const [user]=await Q('SELECT * FROM users WHERE id=?',[row.uid])
  if(!user||row.stamp!==sessionTag(user))return fail(res)
  if(tickets){
   if(req.u.id!==user.id||user.email!==dest)return fail(res)
   await Q('INSERT INTO verified_mail(uid,email) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET email=excluded.email',[user.id,dest])
   return res.json({verified:true})
  }
  if(link){
   const [ok]=await Q("UPDATE users SET phone=? WHERE id=? AND phone IS NULL AND COALESCE(hash,'')=COALESCE(?, '') RETURNING id",[dest,req.u.id,user.hash])
   return ok?res.json({phone:dest}):fail(res)
  }
  const hash=await bcrypt.hash(password,10)
  await Q('INSERT INTO reset_sessions(uid) VALUES(?) ON CONFLICT(uid) DO NOTHING',[user.id])
  const [ok]=await Q("UPDATE users SET hash=? WHERE id=? AND COALESCE(hash,'')=? RETURNING id",[hash,user.id,user.hash||''])
  if(ok&&email)await Q('INSERT INTO verified_mail(uid,email) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET email=excluded.email',[user.id,dest])
  return ok?res.json(sess({...user,hash})):fail(res)
 }))
 setInterval(()=>{
  Q('DELETE FROM reset_codes WHERE created<?',[Date.now()-600000]).catch(()=>{})
  Q('DELETE FROM reset_limits WHERE until_ms<?',[Date.now()]).catch(()=>{})
 },600000).unref()
 return {pull,emailReady,limit,installAdmin:options=>require('./admin-recovery')({...options,app,Q,A,mac,code,emailReady,limit})}
}
module.exports={schema,setup}
