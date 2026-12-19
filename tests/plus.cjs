'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const {DatabaseSync}=require('node:sqlite')
const {status,install,schema,start}=require('../backend/plus')
test('Visibility matches public schedule boundaries in IST',()=>{
 const e={date:'2030-04-30',time:'19:30',published:true}
 const now=Date.parse('2030-04-30T14:00:00Z')
 assert.equal(start(e),now)
 assert.equal(status(e,true,now-1),'Public')
 assert.equal(status(e,true,now),'Started')
 assert.equal(status({...e,published:false},true,now-1),'Unlisted')
 assert.equal(status(e,null,now-1),'Unknown venue')
 assert.equal(status({...e,time:'bad'},true,now-1),'Invalid time')
})
test('Poll votes change in place, expire and never write ticket inventory',async()=>{
 const db=new DatabaseSync(':memory:')
 for(const sql of schema)db.exec(sql)
 const Q=async (sql,args=[])=>db.prepare(sql).all(...args)
 const endpoints={},auth=()=>{}
 install({app:{post(path,guard,handler){assert.equal(guard,auth);endpoints[path]=handler}},Q,auth,A:f=>f,find:s=>s==='qa',dims:i=>i>=40?[3,8]:[10,14],withInventory:f=>f(Q)})
 async function run(user,body,id){
  const res={code:200,set(){},status(n){this.code=n;return this},json(v){this.value=v}}
  await endpoints['/api/seat-polls'+(id?'/:id':'')]({u:{id:user},body,params:{id}},res)
  return res
 }
 const create=seats=>run('a',{stadium:'qa',seats})
 assert.equal((await create(['0-0-0','0-0-0'])).code,400)
 assert.equal((await create(['0-0-0','40-3-0'])).code,400)
 const {id}=(await create(['0-0-0','40-2-7'])).value
 assert.equal((await run('b',{choice:2},id)).code,400)
 await run('a',{choice:0},id)
 await run('a',{choice:1},id)
 const result=(await run('b',{choice:1},id)).value
 assert.deepEqual(result.counts,[0,2])
 assert.equal(result.selected,1)
 assert.equal(Object.hasOwn(result,'creator'),false)
 db.exec('UPDATE seatzo_polls SET expires=0')
 assert.equal((await run('a',{},id)).code,404)
 db.close()
})
