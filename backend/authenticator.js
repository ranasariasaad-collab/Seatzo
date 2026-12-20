'use strict'
const crypto=require('node:crypto')
const bcrypt=require('bcryptjs')
const {TOTP,Secret}=require('otpauth')
const qr=require('qrcode')

const schema=['CREATE TABLE IF NOT EXISTS authenticators (id TEXT PRIMARY KEY, encrypted TEXT NOT NULL, stamp TEXT NOT NULL, expires BIGINT NOT NULL, last_step BIGINT NOT NULL)']
function setup({app,Q,A,auth,SECRET,sessionTag,sess,recovery}){
 const key=crypto.hkdfSync('sha256',Buffer.from(SECRET),Buffer.from('Seatzo'),Buffer.from('authenticator-v1'),32)
 function seal(secret,stamp){
  const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv)
  cipher.setAAD(Buffer.from(stamp))
  const message=Buffer.concat([cipher.update(secret,'ascii'),cipher.final()])
  return Buffer.concat([iv,cipher.getAuthTag(),message]).toString('base64')
 }
 function open(row){
  const bytes=Buffer.from(row.encrypted,'base64')
  const cipher=crypto.createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
  cipher.setAAD(Buffer.from(row.stamp))
  cipher.setAuthTag(bytes.subarray(12,28))
  return Secret.fromBase32(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString('ascii'))
 }
 const generator=(user,secret)=>new TOTP({issuer:'Seatzo',label:user.email,secret,algorithm:'SHA1',digits:6,period:30})
 const invalid=res=>res.status(400).json({error:'Check your account and code, or wait for the next code.'})
 app.post('/api/authenticator',(req,res,next)=>{
  res.set('Cache-Control','no-store')
  if(req.body?.action==='login')return next()
  auth(req,res,next)
 },A(async(req,res)=>{
  const {action,email,password,otp}=req.body||{}
  const login=action==='login'
  if(!['login','status','start','confirm','remove'].includes(action))return res.sendStatus(400)
  const identity=login?String(email||'').trim().toLowerCase():req.u.id
  if(!identity||identity.length>254)return invalid(res)
  if(action!=='status'&&(!await recovery.limit('app-ip:'+req.ip,30,300000)||!await recovery.limit('app:'+action+':'+identity,6,300000)))return res.status(429).json({error:'Too many attempts. Try again in five minutes.'})
  const [user]=await Q('SELECT * FROM users WHERE '+(login?'email':'id')+'=?',[identity])
  if(!user||!user.email)return invalid(res)
  const stamp=sessionTag(user)
  const [row]=await Q('SELECT * FROM authenticators WHERE id=? AND stamp=?',[user.id,stamp])
  const active=!!row&&Number(row.expires)===0
  if(action==='status')return res.json({active})
  if(action==='start'||action==='remove'){
   if(!user.hash||typeof password!=='string'||!await bcrypt.compare(password,user.hash))return res.status(403).json({error:'Enter your Seatzo password. If you use Google, set a Seatzo password first.'})
   if(action==='remove'){
    await Q('DELETE FROM authenticators WHERE id=? AND stamp=?',[user.id,stamp])
    return res.json({active:false})
   }
   const secret=new Secret({size:20})
   const [saved]=await Q('INSERT INTO authenticators(id,encrypted,stamp,expires,last_step) VALUES(?,?,?,?,-1) ON CONFLICT(id) DO UPDATE SET encrypted=excluded.encrypted,stamp=excluded.stamp,expires=excluded.expires,last_step=-1 WHERE authenticators.expires<>0 OR authenticators.stamp<>excluded.stamp RETURNING id',[user.id,seal(secret.base32,stamp),stamp,Date.now()+600000])
   if(!saved)return res.status(409).json({error:'Authenticator is already enabled.'})
   return res.json({key:secret.base32,image:await qr.toDataURL(generator(user,secret).toString(),{width:320,margin:4})})
  }
  const now=Date.now()
  if(!row||(login?!active:active||+row.expires<=now)||typeof otp!=='string'||!/^\d{6}$/.test(otp))return invalid(res)
  const delta=generator(user,open(row)).validate({token:otp,timestamp:now,window:1})
  if(delta===null)return invalid(res)
  const step=Math.floor(now/30000)+delta
  const [used]=await Q('UPDATE authenticators SET expires=0,last_step=? WHERE id=? AND encrypted=? AND expires=? AND last_step<? RETURNING id',[step,user.id,row.encrypted,row.expires,step])
  if(!used)return invalid(res)
  return res.json(login?sess(user):{active:true})
 }))
}
module.exports={schema,setup}
