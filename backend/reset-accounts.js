'use strict'
const {randomBytes}=require('node:crypto')
const tables=['ticket_outbox','seats','bookings','seatzo_votes','seatzo_polls','authenticators','verified_mail','reset_codes','reset_limits','reset_sessions','google_accounts','users','seatzo_admin_credentials']
module.exports=async function resetAccounts(db,postgres,owner,expected){
 if(postgres)await db('LOCK TABLE judge_events,'+tables.join(',')+' IN ACCESS EXCLUSIVE MODE')
 const [credential]=await db('SELECT password_hash FROM seatzo_admin_credentials WHERE id=?',[owner])
 if(!credential||credential.password_hash!==expected)throw Error('Owner verification expired')
 if((await db("SELECT id FROM ticket_outbox WHERE state='pending' AND lease>? LIMIT 1",[Date.now()])).length)throw Error('Email delivery still active')
 await db('CREATE TABLE IF NOT EXISTS seatzo_maintenance(id TEXT PRIMARY KEY)')
 const inserted=await db("INSERT INTO seatzo_maintenance(id) VALUES('owner-reset-1') ON CONFLICT(id) DO NOTHING RETURNING id")
 if(!inserted.length)throw Error('Already reset')
 const events=await db('SELECT id,rev,data FROM judge_events ORDER BY id')
 const before={}
 for(const table of tables)before[table]=Number((await db('SELECT COUNT(*) AS n FROM '+table))[0].n)
 if(before.seatzo_admin_credentials!==1||!events.length)throw Error('Unexpected inventory')
 let passes=0
 for(const row of events){
  const event=require('./event-title').readEvent(row.data)
  if(event.id!==row.id||!Array.isArray(event.tickets))throw Error('Unexpected event structure')
  passes+=event.tickets.length
  for(const field of ['tickets','holds','wait','alerts','log'])event[field]=[]
  event.gate=randomBytes(16).toString('hex')
  delete event.admin
  if(event.sheet){event.sheet.revision=-1;event.sheet.synced=0}
  const saved=await db('UPDATE judge_events SET data=?,rev=rev+1 WHERE id=? AND rev=? RETURNING rev',[JSON.stringify(event),row.id,row.rev])
  if(saved.length!==1)throw Error('Event changed')
 }
 for(const table of tables){
  await db('DELETE FROM '+table)
  if(Number((await db('SELECT COUNT(*) AS n FROM '+table))[0].n))throw Error('Reset incomplete')
 }
 const retained=await db('SELECT id,data FROM judge_events ORDER BY id')
 if(retained.length!==events.length||retained.some((row,i)=>row.id!==events[i].id||require('./event-title').readEvent(row.data).tickets.length))throw Error('Inventory mismatch')
 return {events:events.length,customersRemoved:before.users,ordersRemoved:before.bookings,eventTicketsRemoved:passes,remaining:0}
}
