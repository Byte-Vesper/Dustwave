// One private, disposable checkpoint per busy table. Only generation is replayable.
// No game state, costs, dice, endpoint or credentials are written here.
import {createHash} from 'node:crypto'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {atomic} from './vault.mjs'

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const jobKey=g=>digest([g.table.id,g.duo.id,g.duo.job])
const transient=new Set(['timeout','connection','busy','interrupted'])
const label={timeout:'Response timed out',connection:'Model connection failed',busy:'Model server temporarily busy',interrupted:'Response interrupted',format:'Unreadable response',refused:'Request declined by model server',review:'Turn validation stopped',storage:'Checkpoint unavailable'}
export function serviceError(reason,message){
 return Object.assign(new Error(message),{reason})
}
export function recovery(root,{sleep=wait,clock=Date.now}={}){
 // A null root is an in-memory checkpoint for a disposable playtest.
 const file=root===null?null:join(root,'private','gm-progress.json')
 let doc=null,live=null
 try{if(file&&existsSync(file))doc=JSON.parse(readFileSync(file,'utf8'))}catch{}
 function persist(){
  try{if(file)atomic(file,doc)}catch{if(doc)doc.volatile=true}
 }
 function clear(){
  live=null
  if(doc){doc=null;persist()}
 }
 function status(g){
  if(!doc||doc.table!==g.table.id||doc.key!==jobKey(g))return null
  const {round,steps,problem,volatile}=doc
  return {round,steps:steps.map(({stage,ms,chars,attempt,result})=>({stage,ms,chars,attempt,result})),
   problem:label[problem]||'',durable:!volatile,resumable:doc.completed.length,
   active:live?{stage:live.stage,attempt:live.attempt,seconds:Math.max(0,Math.floor((clock()-live.start)/1000))}:null}
 }
 function begin(g,model,generate,setStage){
  const key=jobKey(g),target=digest(model)
  if(!doc||doc.key!==key||doc.target!==target||!Array.isArray(doc.completed)||!Array.isArray(doc.steps))
   doc={key,table:g.table.id,target,round:g.duo.round,completed:[],steps:[]}
  let index=0,stage='Preparing scene',retryLeft=1
  doc.problem='';persist()
  function show(name){stage=name;setStage(name)}
  function step(meta,result){
   const {stage,start,chars,attempt}=meta
   doc.steps=[...doc.steps,{stage,ms:clock()-start,chars,attempt,result}].slice(-14)
   live=null;persist()
  }
  async function call(system,input,tokens){
   const id=digest([stage,system,input,tokens]),prior=doc.completed[index]
   const chars=system.length+JSON.stringify(input).length
   if(prior?.id===id){
    index++
    step({stage,start:clock(),chars,attempt:0},'Resumed')
    return structuredClone(prior.value)
   }
   doc.completed.length=index
   for(let attempt=1;attempt<=2;attempt++){
    live={stage,start:clock(),chars,attempt}
    setStage(attempt===1?stage:stage+' · retrying once')
    try{
     const value=await generate(system,input,tokens)
     doc.completed.push({id,value:structuredClone(value)})
     index++
     step(live,'Done')
     return value
    }catch(error){
     const reason=error.reason||'review'
     step(live,label[reason]||label.review)
     // Only the planning or narration call may regenerate malformed JSON.
     // The editor owns its own bounded retry. A rules rejection stays final.
     const malformed=reason==='format'&&(tokens===1050||tokens===1900)
     if(!retryLeft||!transient.has(reason)&&!malformed)throw error
     if(malformed)system+='\nYour last reply was unreadable. Return one compact valid JSON object only. Use double-quoted keys and escape dialogue. No markdown, comments or trailing commas.'
     retryLeft--
     setStage(stage+(malformed?' · requesting valid JSON':' · reconnecting'))
     await sleep(2000)
    }
   }
  }
  function fail(error){
   doc.problem=error.reason||'review'
   // Never pin a rejected narrative into an endless retry loop.
   if(!error.reason)doc.completed=[]
   live=null;persist()
  }
  return {call,show,fail,clear}
 }
 return {begin,clear,status}
}
