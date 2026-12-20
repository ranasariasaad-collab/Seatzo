'use strict'
const crypto=require('node:crypto')
const bcrypt=require('bcryptjs')
module.exports=function({app,Q,A,mac,code,emailReady,limit,credential,isOwner,ownerDigest,valid,withInventory,sessions}){
 const id=mac('admin:v1')
 const invalid=res=>res.status(400).json({error:'Invalid or expired verification. Use the latest code or request another.'})
 const slow=res=>res.status(429).json({error:'Too many attempts. Please wait before trying again.'})
 for(const step of ['send','verify','change'])app.post('/api/admin/recovery/'+step,A(async(req,res)=>{
  const {email,otp,password,token}=req.body||{}
  if(typeof email!=='string'||email.length>254)return invalid(res)
  if(!await limit('admin:'+step+':'+req.ip,step==='send'?10:20,900000))return slow(res)
  const owner=await credential()
  if(step==='send'){
   if(!await emailReady())return res.status(503).json({error:'Gmail delivery is offline. Try again later.'})
   // Only a normalized address matching the fixed owner digest can enter the mail queue.
   if(owner&&isOwner(email)&&await limit('admin:mail',5,3600000)){
    const now=Date.now()
    await Q('INSERT INTO reset_codes(id,uid,stamp,nonce,created,tries,pending) VALUES(?,?,?,?,?,0,2) ON CONFLICT(id) DO UPDATE SET uid=excluded.uid,stamp=excluded.stamp,nonce=excluded.nonce,created=excluded.created,tries=0,pending=2 WHERE reset_codes.created<=? AND (reset_codes.pending<>-2 OR reset_codes.created<=?)',
     [id,email.trim().toLowerCase(),mac(owner.password_hash),crypto.randomBytes(32).toString('hex'),now,now-60000,now-300000])
   }
   return res.json({ok:true})
  }
  if(!owner||!isOwner(email))return invalid(res)
  const stamp=mac(owner.password_hash)
  const [row]=await Q('SELECT * FROM reset_codes WHERE id=? AND stamp=?',[id,stamp])
  if(!row)return invalid(res)
  if(step==='verify'){
   if(typeof otp!=='string'||!/^\d{6}$/.test(otp))return invalid(res)
   const [attempt]=await Q('UPDATE reset_codes SET tries=tries+1 WHERE id=? AND nonce=? AND pending=0 AND tries<5 AND created>? RETURNING id',[id,row.nonce,Date.now()-600000])
   if(!attempt||!crypto.timingSafeEqual(Buffer.from(code(row)),Buffer.from(otp)))return invalid(res)
   const grant=crypto.randomBytes(32).toString('hex')
   const [verified]=await Q('UPDATE reset_codes SET pending=-2,nonce=?,created=? WHERE id=? AND nonce=? AND pending=0 RETURNING id',[mac(grant),Date.now(),id,row.nonce])
   return verified?res.json({token:grant}):invalid(res)
  }
  if(!valid(password))return res.status(400).json({error:'Use at least 12 characters and at most 72 bytes.'})
  if(row.pending!==-2||typeof token!=='string'||row.nonce!==mac(token)||+row.created<=Date.now()-300000)return invalid(res)
  const hash=await bcrypt.hash(password,12)
  const saved=await withInventory(async db=>{
   const [used]=await db('DELETE FROM reset_codes WHERE id=? AND nonce=? AND stamp=? AND pending=-2 AND created>? RETURNING id',[id,mac(token),stamp,Date.now()-300000])
   if(!used)return false
   const [changed]=await db('UPDATE seatzo_admin_credentials SET password_hash=? WHERE id=? AND password_hash=? RETURNING id',[hash,ownerDigest,owner.password_hash])
   return !!changed
  })
  if(!saved)return invalid(res)
  sessions.clear()
  res.json({ok:true})
 }))
}
