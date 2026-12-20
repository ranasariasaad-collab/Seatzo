'use strict'
const crypto=require('node:crypto')
const start=e=>Date.parse(e.date+'T'+e.time+':00+05:30')
function status(e,venue,now){
 if(e.published!==true)return 'Unlisted'
 if(!venue)return 'Unknown venue'
 if(!Number.isFinite(start(e)))return 'Invalid time'
 return start(e)>now?'Public':'Started'
}
async function report(Q,find){
 const now=Date.now(),counts={},slots=new Map()
 const rows=await Q('SELECT id,data FROM judge_events WHERE expires>? ORDER BY expires DESC',[now])
 const events=rows.map(row=>{
  const e=require('./event-title').readEvent(row.data),venue=find(e.stadium),state=status(e,venue,now)
  counts[state]=(counts[state]||0)+1
  const active=e.tickets.filter(t=>!t.cancelled),key=[e.stadium,e.date,e.time].join('/')
  slots.set(key,(slots.get(key)||0)+1)
  return {id:row.id,title:e.title,date:e.date,time:e.time,venue:venue?.name||e.venue,stadium:e.stadium,state,
   locked:!!(e.tickets.length||e.holds.some(h=>h.until>now)),orders:new Set(active.map(t=>t.order)).size,
   seats:active.length,duplicates:active.length-new Set(active.map(t=>t.seat)).size}
 })
 return {events,counts,overlaps:[...slots.values()].filter(n=>n>1).length}
}
// Polls are independent of ticket inventory. Never expose voter identities to participants.
const schema=[
 'CREATE TABLE IF NOT EXISTS seatzo_polls(id TEXT PRIMARY KEY, creator TEXT NOT NULL, choices TEXT NOT NULL, expires BIGINT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS seatzo_votes(poll TEXT REFERENCES seatzo_polls(id) ON DELETE CASCADE, voter TEXT NOT NULL, choice INTEGER NOT NULL, PRIMARY KEY(poll,voter))'
]
function install({app,Q,auth,A,find,dims,withInventory}){
 app.post('/api/seat-polls',auth,A(async(req,res)=>{
  const {stadium,room,seats}=req.body||{}
  if(!find(stadium)||!Array.isArray(seats)||seats.length<2||seats.length>4||new Set(seats).size!==seats.length||
   seats.some(k=>{
    if(typeof k!=='string'||!/^(?:[0-9]|[1-5][0-9])-[0-9]-(?:[0-9]|1[0-3])$/.test(k))return true
    const [i,r,c]=k.split('-').map(Number),[rows,cols]=dims(i)
    return r>=rows||c>=cols
   }))return res.status(400).json({error:'Pin two to four different seats.'})
  let expires=Date.now()+7*86400000
  if(room){
   if(typeof room!=='string')return res.sendStatus(400)
   const [row]=await Q('SELECT data FROM judge_events WHERE id=?',[room])
   const event=row&&require('./event-title').readEvent(row.data)
   if(!event||event.stadium!==stadium||status(event,find(stadium),Date.now())!=='Public')return res.status(400).json({error:'Choose a listed match.'})
   expires=Math.min(expires,start(event))
  }
  const id=crypto.randomBytes(16).toString('hex')
  const created=await withInventory(async db=>{
   const now=Date.now()
   await db('DELETE FROM seatzo_votes WHERE poll IN (SELECT id FROM seatzo_polls WHERE expires<=?)',[now])
   await db('DELETE FROM seatzo_polls WHERE expires<=?',[now])
   if((await db('SELECT id FROM seatzo_polls WHERE creator=?',[req.u.id])).length>=20)return false
   await db('INSERT INTO seatzo_polls(id,creator,choices,expires) VALUES(?,?,?,?)',[id,req.u.id,JSON.stringify({stadium,room:room||null,seats}),expires])
   return true
  })
  if(!created)return res.status(429).json({error:'You already have 20 open polls.'})
  res.json({id,expires})
 }))
 app.post('/api/seat-polls/:id',auth,A(async(req,res)=>{
  res.set('Cache-Control','no-store')
  const id=req.params.id,choice=req.body?.choice
  const [row]=await Q('SELECT choices,expires FROM seatzo_polls WHERE id=? AND expires>?',[id,Date.now()])
  if(!row)return res.status(404).json({error:'Poll expired or unavailable.'})
  const info=JSON.parse(row.choices)
  if(choice!==undefined){
   if(!Number.isInteger(choice)||!info.seats[choice])return res.status(400).json({error:'Choose a seat.'})
   await Q('INSERT INTO seatzo_votes(poll,voter,choice) VALUES(?,?,?) ON CONFLICT(poll,voter) DO UPDATE SET choice=excluded.choice',[id,req.u.id,choice])
  }
  const votes=await Q('SELECT choice,COUNT(*) AS total FROM seatzo_votes WHERE poll=? GROUP BY choice',[id])
  const [own]=await Q('SELECT choice FROM seatzo_votes WHERE poll=? AND voter=?',[id,req.u.id])
  res.json({...info,expires:+row.expires,selected:own?.choice,counts:info.seats.map((_,i)=>Number(votes.find(x=>+x.choice===i)?.total||0))})
 }))
}
module.exports={schema,install,report,status,start}
