'use strict'
// No guest, order, event, device, or account identifiers leave the service.
function summarize(event,now=Date.now()){
 const active=event.tickets.filter(t=>!t.cancelled)
 const revenue=items=>items.reduce((sum,t)=>sum+t.price,0)
 const bands=[0,1,2].map(i=>active.filter(t=>Math.floor(t.i/20)===i).length)
 return {activeEventSeats:active.length,simulatedINR:revenue(active),lower:bands[0],upper:bands[1],vip:bands[2],
  activeOrders:new Set(active.map(t=>t.order)).size,checkedIn:active.filter(t=>t.entry).length,
  cancelled:event.tickets.length-active.length,waitlist:event.wait.length,blocked:event.blocked.length,
  overlappingAssignments:active.length-new Set(active.map(t=>t.seat)).size,
  last7DaysINR:revenue(active.filter(t=>t.at>now-604800000))}
}
module.exports={summarize,install({app,Q,A}){
 const key=process.env.GEMINI_API_KEY?.trim()
 let next=0
 app.post('/api/admin/insight',A(async(req,res)=>{
  if(!/^[a-f0-9]{32}$/.test(req.body?.id||''))return res.sendStatus(400)
  const [row]=await Q('SELECT data FROM judge_events WHERE id=?',[req.body.id])
  if(!row)return res.sendStatus(404)
  const totals=summarize(JSON.parse(row.data))
  if(!key||Date.now()<next)return res.json({totals})
  next=Date.now()+15000
  try{
   const reply=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({contents:[{role:'user',parts:[{text:'Give a stadium organizer two observations and one recommended check in at most 65 words. Plain text. Use only these simulated event booking aggregates. No standalone reservations included. Avoid predictions or accusations. If no sales, say so. '+JSON.stringify(totals)}]}],generationConfig:{temperature:.15,maxOutputTokens:900}})
   })
   if(reply.ok){
    const text=(await reply.json()).candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('')
    if(text)return res.json({totals,text:text.slice(0,850)})
   }
  }catch{/* Local summary remains available. */}
  res.json({totals})
 }))
}}
