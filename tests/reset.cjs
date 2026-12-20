const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const reset=require('../backend/reset-accounts')
for(const scope of ['bookings','all'])test('Owner reset preserves fixture identity for '+scope,async t=>{
 const sql=new DatabaseSync(':memory:')
 t.after(()=>sql.close())
 const db=async(query,args=[])=>sql.prepare(query).all(...args)
 const accounts=['users','google_accounts','authenticators','verified_mail','reset_codes','reset_limits','reset_sessions','seatzo_votes','seatzo_polls']
 const orders=['bookings','seats','ticket_outbox']
 for(const table of [...accounts,...orders,'seatzo_admin_credentials']){
  sql.exec("CREATE TABLE "+table+"(id TEXT, password_hash TEXT, state TEXT, lease INTEGER); INSERT INTO "+table+" VALUES('owner','hash','sent',0)")
 }
 const event={id:'fixture',title:'Match',tickets:[{id:'ticket'}],holds:['hold'],gate:'gate',published:true,blocked:['seat']}
 sql.exec('CREATE TABLE judge_events(id TEXT PRIMARY KEY,rev INTEGER,data TEXT)')
 await db("INSERT INTO judge_events VALUES('fixture',1,?)",[JSON.stringify(event)])
 await assert.rejects(reset(db,false,'owner','hash',undefined,'request'))
 await assert.rejects(reset(db,false,'owner','wrong',scope,'request'))
 assert.equal((await db('SELECT rev FROM judge_events'))[0].rev,1)
 await reset(db,false,'owner','hash',scope,'request')
 const rows=await db('SELECT * FROM judge_events')
 assert.equal(rows.length,1)
 const saved=JSON.parse(rows[0].data)
 assert.deepEqual(saved.tickets,[])
 assert.deepEqual(saved.holds,[])
 for(const key of ['id','title','published','blocked'])assert.deepEqual(saved[key],event[key])
 for(const table of orders)assert.equal((await db('SELECT * FROM '+table)).length,0)
 for(const table of [...accounts,'seatzo_admin_credentials'])assert.equal((await db('SELECT * FROM '+table)).length,scope==='all'?0:1)
 if(scope==='bookings'){
  assert.equal(saved.gate,event.gate)
  await assert.rejects(reset(db,false,'owner','hash',scope,'request'),/Already reset/)
 }
})

