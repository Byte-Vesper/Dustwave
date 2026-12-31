// Synthetic table only. No installed model, physical audio or real profile needed.
import assert from 'node:assert/strict'
import {fresh,seats} from '../kit/game.mjs'
import {initTable} from '../kit/vault.mjs'
import {loadCampaign,view,transition,context,instructions,complete} from '../kit/campaign.mjs'
import {direct,director} from '../kit/director.mjs'
import {storyTaste,learnTurn,tasteView} from '../kit/taste154.mjs'
import {narratorKit} from '../kit/ui5/narrator153.mjs'
import {readLines} from '../kit/ui5/field-kit.mjs'
const [a,b]=seats
const table=()=>{
 const g=initTable(loadCampaign(fresh()))
 director(g);g.mode='ai'
 return g
}
const pref=(g,who,data)=>transition(g,who,{type:'taste154',roundId:g.duo.id,tableId:g.table.id,learn:true,levels:{},...data},false,true)
const ready=(g,who,text)=>transition(g,who,{type:'ready',text,roundId:g.duo.id},false,true)
const g=table()
assert.equal(storyTaste(g),undefined)
assert(!view(g,b).taste.learn)
for(const bad of [{tableId:'wrong'},{roundId:'wrong'},{levels:{wit:3}},{levels:{unknown:1}},{learn:'yes'}])assert.throws(()=>pref(g,a,bad))
pref(g,a,{seat:b})
assert(!view(g,b).taste.learn)
const words='I ask Wren about the locks.'
for(let i=0;i<2;i++){
 ready(g,a,words)
 const before=structuredClone(g.duo)
 assert.throws(()=>pref(g,b,{clear:true}))
 assert.deepEqual(g.duo,before)
 ready(g,b,'I check the chain.')
 assert.throws(()=>pref(g,a,{clear:true}))
 const job=structuredClone(g.duo.job)
 assert.equal(storyTaste(g),undefined)
 complete(g,{story:'The grease around the chain is fresh. Wren tells you the last lock came off last night.',changes:[],options:{[a]:['Trace the oil','Ask Wren'],[b]:['Trace the oil','Ask Wren']}},[])
 learnTurn(g,g.log.findLast(r=>r.kind==='story'),job)
 assert.equal(view(g,a).taste.total,i+1)
}
assert.deepEqual(storyTaste(g).favor,['negotiation and relationships'])
assert.equal(view(g,b).taste.total,0)
assert.equal(view(g,a).turn.options[0],'Ask Wren')
assert.equal(view(g,b).turn.options[0],'Trace the oil')
assert(!JSON.stringify(g.duo.taste).includes('Wren'))
assert(!JSON.stringify(view(g,a).taste).includes('history'))
assert(!JSON.stringify(context(g).payload).includes('"taste"'))
const id=g.duo.taste[a].history[0].id
g.duo.amendments=[{entry:id}]
assert.equal(storyTaste(g),undefined)
delete g.duo.amendments
pref(g,b,{learn:false,levels:{people:-1,wit:1}})
assert.deepEqual(storyTaste(g).easeOff,['negotiation and relationships'])
pref(g,a,{levels:{people:1,threads:1}})
assert(!JSON.stringify(storyTaste(g)).includes('negotiation'))
assert(!JSON.stringify(storyTaste(g)).includes(a+'"'))
for(const mode of ['quick','balanced','careful']){
 const copy=structuredClone(g)
 copy.director.mode=mode
 ready(copy,a,words)
 ready(copy,b,'I check the chain.')
 const before=structuredClone(copy.duo)
 let seen=false
 const left='A loose link slides off the chain.',right='Wren points out the marks by the lock.'
 await direct(copy,context(copy).payload,instructions,async(_,p,n)=>{
  if(n===340)return {ok:true,evidence:{[a]:right,[b]:left}}
  const packet=n===1050?p.preference:p.staging.preference
  assert.deepEqual(packet,storyTaste(g))
  if(n===1050)return {direction:'Follow the existing evidence.'}
  seen=true
  return {story:left+' '+right,changes:[]}
 },()=>{})
 assert(seen)
 for(const field of ['job','plans','id','taste','round'])assert.deepEqual(copy.duo[field],before[field])
}
const act={reason:'actions',actions:{[a]:'I make a joke.'}}
for(const part of [{pending:{}},{enemy:{}},{paths:{}}]){
 const copy={...structuredClone(g),...part}
 learnTurn(copy,{id:888},act)
 assert.equal(tasteView(copy,a).total,2)
 assert.throws(()=>pref(copy,a,{clear:true}))
}
for(let i=1000;i<1012;i++)learnTurn(g,{id:i},act)
assert.equal(tasteView(g,a).counts.wit,10)
assert.equal(tasteView(g,a).counts.people,0)
pref(g,a,{learn:false,levels:{rest:-1}})
assert.equal(tasteView(g,a).total,0)
assert.deepEqual(storyTaste(g).easeOff.sort(),['negotiation and relationships','quiet character moments'])
pref(g,a,{clear:true})
assert(tasteView(g,b).levels.wit===1)
pref(g,b,{clear:true})
assert(!g.duo.taste)
{
 const z=table()
 z.duo.facts.push({type:'Quest',status:'active',name:'The Grey Lock',text:'A public lead.',round:1})
 const key='Quest:the grey lock'
 assert.throws(()=>pref(z,a,{thread:'Not on the board'}))
 pref(z,b,{thread:key,learn:false})
 assert.deepEqual(storyTaste(z).revisitIfRelevant,['The Grey Lock'])
 assert.equal(view(z,a).taste.thread,'')
 assert.equal(view(z,b).taste.thread,key)
 assert(!z.duo.tracked)
 pref(z,b,{clear:true});pref(z,a,{})
 for(const id of [70,71])learnTurn(z,{id},{reason:'actions',actions:{[a]:'We look into The Grey Lock.'}})
 assert.equal(view(z,a).taste.learned,'The Grey Lock')
 assert.deepEqual(storyTaste(z).revisitIfRelevant,['The Grey Lock'])
 z.duo.facts.push({type:'Quest',status:'completed',name:'The Grey Lock',text:'Resolved.',round:4})
 assert.equal(storyTaste(z)?.revisitIfRelevant,undefined)
}
const kit=narratorKit()
const lines=readLines('“Still there?” whispers Nell.\nN: On the other side…\nShe knocks twice. No answer.',[{name:'Nell',aliases:['N']}])
assert.equal(lines[0].name,'Nell')
assert(lines[0].soft)
assert.equal(lines[2].name,'Nell')
const voices=['Amy','Ben','Callie'].map(name=>({name,lang:'en-US',localService:true}))
const score=kit.score(lines,voices,{pinned:n=>n==='nell'?'Callie':''})
assert(score[1].gap>=300)
assert.equal(score[3].gap,560)
assert(score.filter(x=>x.name).every(x=>x.voice.name==='Callie'))
assert(kit.score(lines,voices,{expressive:false}).every(x=>!x.gap))
const long='x'.repeat(180)+' ☀️ '+('Hold on! '.repeat(60)).trim()
assert.equal(kit.score([{text:long}],voices).map(x=>x.text).join('').replaceAll(' ',''),long.replaceAll(' ',''))
const p={opening:'A bridge',voice:{name:'Wren',line:'Wait!'},clue:'SECRET',promise:'SECRET',signal:'SECRET'}
assert(!JSON.stringify(kit.publicLines(p,'opening')).includes('SECRET'))
for(const step of ['cover','vote','review','crew'])assert.deepEqual(kit.publicLines(p,step),[])
const spoken=[],events=[]
globalThis.document={hidden:false}
globalThis.window={speechSynthesis:{
 getVoices:()=>[{name:'Cloud',lang:'en',localService:false},...voices],
 speak:u=>spoken.push(u),cancel:()=>{}
},SpeechSynthesisUtterance:class{constructor(text){this.text=text}}}
try{
 const r=kit.reader(s=>events.push(s.phase))
 r.start(lines,{voice:'Cloud'})
 assert.equal(spoken[0].voice.localService,true)
 r.toggle();spoken[0].onend()
 assert.equal(events.at(-1),'paused')
 r.toggle()
 assert.equal(spoken[1].text,spoken[0].text)
 spoken[1].onend()
 r.stop();spoken[1].onerror()
 await new Promise(resolve=>setTimeout(resolve,400))
 assert.equal(spoken.length,2)
 assert.equal(events.at(-1),'idle')
 window.speechSynthesis.getVoices=()=>[]
 r.start(lines)
 assert.equal(events.at(-1),'unavailable')
}finally{delete globalThis.document;delete globalThis.window}
console.log('Story preferences, anonymous direction, turn locks, local-only voices, pause, cancellation and handoffs passed.')
