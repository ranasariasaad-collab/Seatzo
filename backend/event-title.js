'use strict'
// Remove legacy display suffixes without changing fixture identity or schedule.
function title(value){
 if(typeof value!=='string')return value
 return value.replace(/(?:\s*\(practice(?:\s+booking)?\))+\s*$/i,'').trimEnd() || value
}
function readEvent(data){
 const event=JSON.parse(data)
 event.title=title(event.title)
 return event
}
module.exports={title,readEvent}
