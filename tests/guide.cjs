const test=require('node:test')
const assert=require('node:assert/strict')
const answer=require('../frontend/public/guide-help.js')
test('Seatzo guide routes similar questions to different actions',()=>{
 for(const [question,expected,previous] of [
  ['why is admin login failing','admin'],['forgot my password','login'],
  ['otp not received','admin','admin'],['otp not received','login','login'],
  ['how to get my ticket pdf','delivery'],['my ticket is missing','tickets'],
  ['where is the qr','qr'],['how to use gyro','motion'],['fan passport','passport'],
  ['how to book','booking'],['book kaise karu','booking'],['fireworks','effects'],
  ['how do i change stadium','stadium'],['compare seat views','compare'],
  ['2 seats under ₹1500',undefined],['2 tickets for ₹3600',undefined],['ipl final',undefined],['gate for section 106',undefined]
 ])assert.equal(answer(question,previous)?.[0],expected,question)
})
