// Real game, reviewer and prompt routing. Scripted replies isolate these tests
// from any live model, table, account or save directory.
import assert from 'node:assert/strict'
import {seats,fresh} from '../kit/game.mjs'
import {loadCampaign,transition,context,instructions} from '../kit/campaign.mjs'
import {initTable} from '../kit/vault.mjs'
import {direct,director} from '../kit/director.mjs'
import {askTable} from '../kit/fieldwork.mjs'
import {record,board} from '../kit/threads.mjs'
import {reviewScene} from '../kit/scene-memory.mjs'
import {stageScene,asideVoice} from '../kit/narration152.mjs'
import {tableVoice} from '../kit/qwen133.mjs'
const [a,b]=seats
function table(){
 const g=initTable(loadCampaign(fresh()))
 director(g)
 g.mode='ai'
 g.players[a].name='Jo March'
 g.players[b].name='Zoë'
 return g
}
const actions={[a]:'I ask Wren about the locks.',[b]:'I check the chain.'}
const turn={reason:'actions',actions}
const cuts={[a]:{name:'Jo March'},[b]:{name:'Zoë'}}
const first='The chain rattles under Zoë’s thumb.',second='In answer to Jo March, Wren points to the single keyhole.'
const story=first+' '+second,ok={ok:true,evidence:{[a]:second,[b]:first}}
const profile={name:'Wren',attitudes:[[a,'Friendly','Friends','Helped Wren.'],[b,'Guarded','platonic','Refused Wren.']]}
const brief={cuts,cast:[{name:'Wren',observed:'At the gate.'}],residents:[profile],beat:{kind:'dialogue'}}
{
 const g=table()
 const p={gmBrief:brief,turn}
 g.director.cast.push({name:'Wren',voice:'Short syllables',secret:'HIDDEN MOTIVE',goal:'OLD PLOT'})
 g.duo.notes[b].push({round:1,text:'PRIVATE CLUE'})
 const prior=structuredClone(g)
 const contact=stageScene(g,p).cast[0]
 assert.deepEqual(prior,g)
 assert.match(contact.say,/syllables/)
 assert.match(contact.respondTo[a],/gratitude/)
 assert.deepEqual(Object.keys(contact.respondTo),[a])
 assert.doesNotMatch(JSON.stringify(contact),/HIDDEN MOTIVE|PRIVATE CLUE|OLD PLOT/)
 assert.deepEqual(stageScene(JSON.parse(JSON.stringify(g)),p).cast[0],contact)
 const both=stageScene(g,{...p,turn:{...turn,actions:{...actions,[b]:'I ask Wren why.'}}}).cast[0]
 assert.match(both.respondTo[b],/strain/)
 assert.notEqual(both.respondTo[a],both.respondTo[b])
 const single=stageScene(g,{...p,turn:{...turn,actions:{[a]:'Pass this turn',[b]:'I ask Wren by radio.'}}})
 assert.equal(single.cast[0].habit,undefined)
 assert.deepEqual(Object.keys(single.cast[0].respondTo),[b])
 assert.equal(stageScene(g,{...p,space:{contacts:[{name:'Wren',from:{[a]:{voice:'Blocked'}}}]}}).cast.length,0)
 const split=stageScene(g,{...p,gmBrief:{...brief,apart:true}})
 assert.match(split.form,/Separate/)
 assert.equal(split.cast[0].habit,undefined)
 assert.match(stageScene(g,{...p,turn:{...turn,assist:{who:b}}}).form,/helper/)
 assert.equal(stageScene(g,{...p,turn:{...turn,reason:'checks',results:[{player:b,success:false}]}}).kind,'result')
 assert.equal(stageScene(g,p,{aftermath:true}).kind,'aftermath')
 assert.match(stageScene(g,p).form,/continuous/)
 g.table.rules135={narration:'brief'}
 const lean=stageScene(g,p).target
 g.table.rules135.narration='vivid'
 assert.notEqual(lean,stageScene(g,p).target)
 for(const id of [101,102])g.log.push({id,text:'Jo March waits at the gate.',kind:'story'})
 assert.match(stageScene(g,p).opening,/name-first/)
 g.duo.amendments=[{entry:102}]
 assert.doesNotMatch(stageScene(g,p).opening,/name-first/)
 g.duo.battles=[{foes:[{name:'Wren',status:'defeated'}]}]
 assert.equal(stageScene(g,p).cast.length,0)
}
{
 const g=table()
 record(g,{type:'NPC',name:'Wren',text:'The keeper of the locks.'},1)
 const npc=board(g).contacts.find(x=>x.name==='Wren')
 g.duo.notes[b].push({text:'PRIVATE CLUE',round:1})
 g.director.cast=[{name:'Wren',voice:'Talk in pairs.',goal:'LOCKED GOAL',secret:'NEVER TELL'}]
 const before=structuredClone(g.players)
 await askTable(g,a,{mode:'npc',message:'Which key?',npc:npc.id},async(system,p,tokens)=>{
  assert.equal(tokens,420)
  assert.match(system,/Answer the actual question/)
  assert.equal(p.performance.say,'Talk in pairs.')
  assert.equal(p.performance.listener,a)
  assert.doesNotMatch(JSON.stringify(p),/LOCKED GOAL|PRIVATE CLUE|NEVER TELL/)
  return {speaker:'Wren',to:a,answer:'Brass. Short teeth.'}
 })
 assert.deepEqual(before,g.players)
 assert.equal(g.duo.round,1)
 const rel=attitude=>asideVoice(g,npc,{relationship:{attitude}},a)
 assert.notEqual(rel('Wary').address,rel('Friendly').address)
}
for(const mode of ['quick','balanced','careful']){
 const g=table()
 g.director.mode=mode
 g.director.cast.push({name:'Wren',voice:'Two words at a time.'})
 for(const k of seats)transition(g,k,{type:'ready',text:actions[k],roundId:g.duo.id},false,true)
 const job=structuredClone(g.duo.job)
 const {payload}=context(g)
 const calls=[]
 const reply=await direct(g,payload,instructions,async(system,p,tokens)=>{
  calls.push(tokens)
  if(tokens===1050)return {direction:'Stay with the lock.',cast:[{name:'Wren',voice:'New and inconsistent.'}]}
  if(tokens===340){assert.deepEqual(p.required,seats);return ok}
  assert.equal(tokens,1900)
  assert.match(system,/staging\.target/)
  assert.doesNotMatch(system,/separate short paragraph starting|55–110 words|55-110 words|45–80 words/)
  assert.equal(p.staging.cast.find(x=>x.name==='Wren').say,'Two words at a time.')
  assert.match(tableVoice(g),/Jo March/)
  return {story,changes:[]}
 },()=>{})
 assert.equal(reply.story,story)
 assert.equal(calls.filter(t=>t===1900).length,1)
 assert.equal(calls.filter(t=>t===340).length,1)
 assert.deepEqual(g.duo.job,job)
}
{
 const payload={turn,space:{},gmBrief:brief}
 const bad={ok:true,evidence:{[a]:first,[b]:first}}
 const responses=[bad,bad,{append:'Jo March gets an answer. Wren points to the single keyhole.'},
  {ok:true,evidence:{[a]:'Jo March gets an answer.',[b]:first}}]
 const seen=[]
 const final=await reviewScene({payload,reply:{story:first},generate:async(_,p,t)=>{
  seen.push(t)
  if(t===480){assert.equal(p.characterName,'Jo March');assert.equal(p.seat,a)}
  return responses.shift()
 },mode:'balanced',stage:()=>{}})
 assert.deepEqual(seen,[340,340,480,340])
 await assert.rejects(reviewScene({payload,reply:{story:first},mode:'careful',stage:()=>{},generate:async(_,p,n)=>
  n===340?{ok:false,fix:'Missing Jo March outcome.'}:{story:first}
 }),/continuity review/)
 assert.equal(final.story,first+'\n\nJo March gets an answer. Wren points to the single keyhole.')
}
console.log('Narration passed · interwoven results, display names, narrow repairs, cadence, distinct relationships, distance, defeated contacts and private knowledge')
