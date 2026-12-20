const test=require('node:test')
const assert=require('node:assert/strict')
const {summarize}=require('../backend/insight')
test('Organizer AI uses aggregate event data only and excludes cancelled value',()=>{
 const now=Date.now()
 const ticket={seat:'0-1-1',i:0,at:now,order:'private-ref',owner:'private-owner',code:'private-qr',name:'private-name',price:1250}
 const event={wait:[],blocked:[],tickets:[ticket,{...ticket,i:44,seat:'44-1-1',price:5000,entry:now},{...ticket,cancelled:now}]}
 const data=summarize(event,now)
 assert.equal(data.activeOrders,1)
 assert.equal(data.simulatedINR,6250)
 assert.equal(data.checkedIn,1)
 assert.equal(data.overlappingAssignments,0)
 assert.equal(data.vip,1)
 assert.equal(data.cancelled,1)
 assert.equal(Object.values(data).every(Number.isFinite),true)
 assert.equal(JSON.stringify(data).includes('private'),false)
})
