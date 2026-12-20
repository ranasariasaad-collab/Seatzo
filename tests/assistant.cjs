const test=require('node:test')
const assert=require('node:assert/strict')
const {generate,install}=require('../backend/assistant')
test('Gemini replies can select only public fixtures and supported controls',async()=>{
 const result=await generate('dummy',{fixtures:[['Final']]},async (url,req)=>{
  assert.equal(req.headers['x-goog-api-key'],'dummy')
  assert(!req.body.includes('dummy'))
  return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({answer:'Final',matches:[0,0,1,-1,'0'],action:'delete',seatQuery:'unsafe'})}]}}]})}
 })
 assert.deepEqual(result,{answer:'Final',matches:[0],action:'none',query:''})
 await assert.rejects(generate('dummy',{},async()=>({ok:false})))
})
test('Public AI route filters secrets and limits conversation data',async t=>{
 const original=process.env.GEMINI_API_KEY
 process.env.GEMINI_API_KEY='dummy'
 t.after(()=>{if(original===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=original})
 let handle
 install({get(){},post(path,fn){handle=fn}},async()=>[{id:'public-id',title:'Final',price:1500,available:2}],()=>null)
 let calls=0
 t.mock.method(global,'fetch',async(url,req)=>{
  calls++
  const data=JSON.parse(JSON.parse(req.body).contents[0].parts[0].text)
  assert.equal(data.fixtures[0][5],1500)
  assert(!req.body.includes('public-id'))
  assert(!req.body.includes('private-cookie'))
  return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"answer":"Final","matches":[0],"action":"events"}'}]}}]})}
 })
 const ask=question=>handle({ip:'local',is:()=>true,get:h=>h==='x-seatzo-ai'?'1':'same-origin',body:{question,secret:'private-cookie'}},{set(){},json:x=>x,sendStatus:n=>n})
 assert.equal(await ask('OTP 123456'),400)
 assert.equal(await ask('person@example.com'),400)
 assert.equal(calls,0)
 assert.equal((await ask('Which final?')).matches[0].id,'public-id')
 assert.equal((await ask('Final on 2027-05-30')).matches[0].id,'public-id')
 assert.equal(calls,2)
})
