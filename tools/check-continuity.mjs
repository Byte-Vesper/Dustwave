// Exercise the production turn pipeline without a model, server or real save.
import assert from 'node:assert/strict'
import {fresh,seats} from '../kit/game.mjs'
import {initTable} from '../kit/vault.mjs'
import {loadCampaign,view,transition,context,instructions,complete} from '../kit/campaign.mjs'
import {direct,director} from '../kit/director.mjs'
import {closeSession} from '../kit/notebook.mjs'
import {runTable,landScene} from '../kit/continuity160.mjs'
import {validThreads} from '../kit/historian.mjs'
import {sector} from '../kit/chronicle.mjs'
const [a,b]=seats
function table(){
 const g=initTable(loadCampaign(fresh()))
 director(g);g.mode='ai';g.players[a].name='Ada Vale';g.players[b].name='Milo Reed'
 return g
}
const ready=(g,who,text)=>transition(g,who,{type:'ready',text,roundId:g.duo.id},false,true)
const focus=(g,who,id,opts={})=>transition(g,who,{type:'storyControl',op:'focus160',id,roundId:g.duo.id,tableId:g.table.id,...opts},false,true)
const arc=(g,k)=>view(g,k).gmDesk.arc160
const old='Ada Vale repairs the copper radio with a brass washer.'
const oldB='Milo Reed protects the station ledger from the rain.'
const next='The same copper radio gives Ada Vale a clear reading on the weather channel.'
const nextB='Milo Reed can read the pencilled forecast on the dry ledger.'
function history(){
 const g=table()
 ready(g,a,'I check the radio.');ready(g,b,'I cover the station ledger.')
 complete(g,{story:old+' '+oldB,changes:[],personal:{[b]:oldB}},[])
 closeSession(g)
 return g
}
for(const mode of ['quick','balanced','careful']){
 const g=history()
 const first=arc(g,a)[0]
 assert.equal(first.quote,old)
 assert.equal(first.session,1)
 assert.equal(arc(g,b)[0].quote,oldB)
 assert.throws(()=>focus(g,b,first.id))
 assert.throws(()=>focus(g,a,first.id,{roundId:'stale'}))
 assert.throws(()=>focus(g,a,'fake'))
 focus(g,a,first.id)
 assert(arc(g,a)[0].focus)
 assert(!arc(g,b).some(x=>x.focus))
 g.director.mode=mode
 g.duo.notes[b].push({text:'PRIVATE TEST SENTENCE',round:1})
 ready(g,a,'I listen to the copper radio.')
 const before=structuredClone(g.duo)
 assert.throws(()=>focus(g,a,''))
 assert.deepEqual(g.duo,before)
 ready(g,b,'I look at the ledger.')
 const job=structuredClone(g.duo.job),{payload}=context(g),cues=[]
 const reply=await direct(g,payload,instructions,async(_,p,n)=>{
  if(n===340)return {ok:true,evidence:{[a]:next,[b]:nextB}}
  const cue=n===1050?p.tablePlay:p.staging.tablePlay
  assert.equal(cue.memory.id,first.id)
  assert.equal(cue.memory.use,'Return')
  assert.equal(cue.memory.session,1)
  assert(!JSON.stringify(cue).includes('PRIVATE TEST'))
  cues.push(cue)
  if(n===1050)return {direction:'Listen to the equipment and examine the book.'}
  assert.equal(n,1900)
  return {story:next+' '+nextB,changes:[]}
 },()=>{})
 assert(cues.length&&cues.length<=2)
 assert.deepEqual(cues[0],cues.at(-1))
 assert.deepEqual(g.duo.job,job)
 complete(g,reply,[])
 const reload=loadCampaign(JSON.parse(JSON.stringify(g)))
 const x=arc(reload,a)[0]
 assert.equal(x.links.length,1)
 assert.equal(x.links[0].session,2)
 assert.equal(x.links[0].quote,next)
 assert.equal(arc(reload,b)[0].links.length,0)
 const backup=structuredClone(reload)
 reload.duo.amendments=[{entry:x.links[0].entry}]
 assert(!arc(reload,a)[0].links.length)
 reload.duo.amendments=[{entry:first.entry}]
 assert(!arc(reload,a).some(x=>x.id===first.id))
 assert.equal(arc(backup,a)[0].links.length,1)
 focus(backup,a,'')
 assert(!arc(backup,a)[0].focus)
 backup.players[a].name='Other Character'
 assert(!arc(backup,a).length)
}
function cue(g,action,opts={},scene='',beat='progress'){
 const turn={round:g.duo.round,reason:'actions',actions:{[a]:action}}
 g.duo.job=turn
 return runTable(g,{turn,scene,gmBrief:{history:{hooks:[]},beat:{kind:beat},apart:!!opts.apart}},opts)
}
for(const [move,text] of [['Repurpose','I use my belt as a drive chain.'],['Misdirect','I pretend to be the foreman.'],['Bargain','I offer to repair the pump in exchange for passage.'],['Bypass','We go around the fence.'],['Set up','I move on your signal.']]){
 const g=table(),c=cue(g,text)
 assert.equal(c.improv[0].move,move)
 assert(!c.memory&&!c.foreshadow)
 assert(!g.duo.job.tablePlay)
}
{
 const g=history()
 assert.equal(cue(g,'I listen to the copper radio.',{apart:true}),undefined)
 assert.equal(cue(g,'I listen to the copper radio.',{aftermath:true}),undefined)
 assert.equal(cue(g,'I listen to the copper radio.',{guided:true}),undefined)
 assert.equal(cue(g,'I check the snow.')?.memory,undefined)
 assert.equal(cue(g,'I check the window.',{},'The copper radio rests under the window.').memory.use,'Hint')
 g.world.place='another-sector'
 assert.equal(cue(g,'I listen to the copper radio.')?.memory,undefined)
}
{
 const g=history(),from=arc(g,a)[0]
 cue(g,'I listen to the copper radio.')
 const story={id:g.log.length+1,kind:'story',text:'Ada Vale might have repaired the same copper radio. A wind blows.'}
 g.log.push(story)
 landScene(g,{callbacks:[{id:from.id,quote:next,resolved:true}]},story,g.duo.job)
 assert(!arc(g,a)[0].links.length)
 assert(!g.duo.beats160[0].confirmed)
 assert(!cue(g,'I check the copper radio.')?.memory)
}
{
 const g=table()
 const p=cue(g,'I check the enamel casing.')
 assert(p.foreshadow)
 const text='Three green notches mark the enamel casing.',row={id:g.log.length+1,kind:'story',text}
 g.log.push(row)
 landScene(g,{},row,g.duo.job)
 assert.equal(validThreads(g)[0].kind,'Detail')
 assert.equal(validThreads(g)[0].place,sector(g))
 g.duo.round+=2
 assert.equal(cue(g,'I compare the enamel casing with the lock.').memory.quote,text)
}
console.log('16.0 · improvised approaches, recorded details, per-character focus, session returns, corrections and save restoration passed.')
