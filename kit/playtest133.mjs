// Disposable two-player tables only. No live game, store, account or key is
// accepted here. Only labels, counts and predefined findings enter the report.
import {setImmediate as pause} from 'node:timers/promises'
import {isDeepStrictEqual as same} from 'node:util'
import {randomUUID} from 'node:crypto'
import {resolveScene} from './qwen133.mjs'
import {recovery} from './gm-recovery.mjs'
import {reconcile} from './tracking.mjs'
import {initTable} from './vault.mjs'
import {adventures,startAdventure} from './adventures.mjs'
import {starterPair,starter} from './starter131.mjs'
import {fresh,seats,log} from './game.mjs'
import {loadCampaign,view,transition,context,complete,journal} from './campaign.mjs'
import {director,direct} from './director.mjs'
import {gun,vitals} from './ui4/items.mjs'
import {testGate} from './rulings.mjs'
import {board} from './threads.mjs'
import {forecast} from './forecast92.mjs'
import {acceptedClues} from './clues1321.mjs'
export const scenarios=[{id:'dead-air',title:'Dead Air'},...adventures.map(({id,title})=>({id,title}))]
function freshPair(id){
 const g=initTable(loadCampaign(fresh()))
 g.mode='ai'
 director(g)
 if(id==='starter')starterPair(g)
 if(id!=='dead-air')startAdventure(g,id)
 g.table.name=scenarios.find(s=>s.id===id).title
 return g
}
const reload=g=>initTable(loadCampaign(JSON.parse(JSON.stringify(g))))
const act=(g,k,type,data={})=>transition(g,k,{type,roundId:g.duo.id,...data},false,true)
const ready=(g,k,text,assist=false)=>act(g,k,'ready',{text,...(assist?{assist:'match'}:{})})
const proof={}
const resources=g=>({loot:g.loot,players:seats.map(k=>{
 const p=g.players[k]
 return [p.hp,p.rads,p.ammo,p.stock]
})})
const balanced=g=>seats.every(k=>{
 const p=g.players[k],ammo=gun(p).ammo
 return p.hp>=0&&p.hp<=vitals(p).maxHP&&(!ammo||p.ammo===(p.stock[ammo]||0))&&
  Object.values(p.stock).every(q=>Number.isInteger(q)&&q>=0)
})
const other=k=>seats.find(x=>x!==k)
const quiet='I hold position.'
const map='Take a closer look at the medical bay on the map.'
const noModel=()=>{throw Error('Unexpected model request')}
const gate=async g=>{
 const {payload}=context(g)
 const reply=await direct(g,payload,'',noModel,()=>{})
 const plan=await reconcile(g,reply,payload,noModel,()=>{})
 complete(g,reply,[],plan??null)
}
const pair=(g,a,text,partner,assist=false)=>{
 ready(g,a,text)
 ready(g,other(a),partner,assist)
}
class GameCheck extends Error{}
const judge=(ok,why)=>{if(!ok)throw new GameCheck(why)}
const missed=(g,seat)=>journal(g,seat).private.map(x=>x.text)
const names={Seat1:'A red stamp identifies a field kit.',Seat2:'A local badge indicates a supply depot.'}
const drills=[
 ['Private plans and routine actions',async (id,a,b)=>{
  let g=freshPair(id)
  const question='What does the mayor want us to investigate?'
  judge(forecast(g,a,question).kind==='routine','assignment became a test')
  if(id==='whimper')judge(forecast(g,a,'I investigate the crime scene.').test?.skill==='Survival','lost published test')
  const preview=forecast(g,a,map)
  ready(g,a,map)
  g=reload(g)
  judge(view(g,a).turn.mine===map&&!JSON.stringify(view(g,b)).includes(map),'plan visibility')
  ready(g,b,quiet)
  const proposal=[{player:a,attr:'P',skill:'Survival',difficulty:1,stakes:'Failure triggers an alarm.'}]
  judge(preview.kind==='routine'&&!testGate(g,g.duo.job,proposal),'routine ruling')
  const before=structuredClone(resources(g)),round=g.duo.round
  const line=a+' helps Arlo read the map.',reply=b+' gets a curt refusal from Arlo.'
  complete(g,{story:line+'\n\n'+reply,private:names,facts:[{name:'Arlo',type:'NPC',text:'Arlo considers the map.',bonds:[
   {player:a,delta:1,quote:line,reason:'Read a map.'},{player:b,delta:-1,quote:reply,reason:'Pressed for an answer.'}]}]},[])
  g=reload(g)
  judge(same(before,resources(g))&&g.duo.round===round+1,'passive costs or duplicate turn')
  judge(same(board(g).contacts.find(x=>x.name==='Arlo')?.relations,{[a]:1,[b]:-1}),'relationship attribution')
  for(const k of seats){
   const pub=JSON.stringify(view(g,k))
   judge(same(missed(g,k),[names[k]])&&view(g,k).turn.noteCount===1&&!Object.values(names).some(t=>pub.includes(t)),'journal privacy')
  }
 }],
 ['Skill test, Assist and failed clues',async (id,a,b)=>{
  let g=freshPair(id)
  const text='Pick the lock.'
  const p=forecast(g,a,text)
  pair(g,a,text,'I hold a light for my partner.',true)
  await gate(g)
  judge(p.kind==='test'&&g.pending?.skill==='Lockpick'&&p.test.skill===g.pending.skill&&p.test.difficulty===g.pending.diff&&g.pending.who===a&&g.pending.assist?.who===b,'forecast and gate')
  act(g,a,'roll',{extra:0})
  if(g.pending?.offer)act(g,a,'resolveCost',{accept:false})
  g=reload(g)
  const result=g.duo.job?.results?.[0]
  judge(g.duo.job?.reason==='checks'&&result?.player===a&&result.assist?.who===b&&g.duo.job.results.length===1,'reloaded roll')
  const ap=g.ap,rolls=g.log.filter(e=>e.kind==='roll').length
  act(g,a,'retry')
  judge(rolls>0&&rolls===g.log.filter(e=>e.kind==='roll').length&&g.ap===ap,'duplicate dice or AP on retry')
  // Force a miss on a copy, regardless of the randomly rolled outcome.
  const fail=structuredClone(g)
  Object.assign(fail.duo.job.results[0],{success:false,hits:0,acceptedCost:undefined})
  judge(!Object.keys(acceptedClues(fail,names)).length,'failed assist leak')
  complete(fail,{story:'The lock stays shut. Both travelers step back.',private:names},[])
  judge(seats.every(k=>!missed(fail,k).length),'failed discovery saved')
 }],
 ['Loot ownership and supply ledger',async (id,a,b)=>{
  let g=freshPair(id)
  log(g,'Qwen','The open toolbox holds a spool of signal wire.','story')
  pair(g,a,'I take the spool of signal wire.',quiet)
  const before=structuredClone(resources(g)),story=a+' bags the spool of signal wire. '+b+' watches the road.'
  const plan=await reconcile(g,{story},context(g).payload,async()=>({changes:[]}),()=>{})
  complete(g,{story},[],plan??null)
  g=reload(g)
  const stock=before.players[seats.indexOf(a)][3]
  stock['Spool of signal wire']=(stock['Spool of signal wire']||0)+1
  judge(same(resources(g),before)&&balanced(g),'missing or misassigned pickup')
 }],
 ['Initiative, turn order and ammo',async (id,a,b)=>{
  let g=freshPair(id)
  log(g,'Qwen','A raider steps out from behind the truck. He raises a pipe rifle.','story')
  const ammo=g.players[a].ammo,partner=g.players[b].ammo
  pair(g,a,'I fire at the raider.',quiet)
  await gate(g)
  g=reload(g)
  judge(g.enemy?.turn===a&&g.enemy.index===-1&&g.enemy.order.includes(b)&&g.players[a].ammo===ammo,'opening initiative')
  let denied=false
  try{act(g,b,'roll',{extra:0})}catch{denied=true}
  judge(denied&&g.enemy.turn===a&&g.players[b].ammo===partner,'wrong shooter')
  act(g,a,'roll',{extra:0})
  judge(g.players[a].ammo===ammo-1&&g.players[b].ammo===partner&&balanced(g),'shot accounting')
  judge(!g.enemy||g.enemy.index>=0&&g.enemy.turn===g.enemy.order[g.enemy.index],'initiative handoff')
 }],
 ['Objective and saved progress',async (id,a,b)=>{
  let g=freshPair(id)
  const text=proof[id],rev=g.duo.round
  pair(g,a,'I look at the road.','I wave hello.')
  complete(g,{story:'The battered gate rattles.',sceneComplete:'The objective is done.'},[])
  judge(!g.table.adventure?.index,'premature objective')
  if(text){
   pair(g,a,...destinations[id])
   complete(g,id==='starter'?{story:'The wind dies down.'}:{story:text,sceneComplete:text},[])
   g=reload(g)
   judge(g.table.adventure.index===1&&g.table.adventure.outcomes?.length===1,'missing or duplicate scene change')
   if(id==='starter'){
    pair(g,a,starter.scenes[1].moves[0].text,'I hold the light.',true)
    await gate(g)
    judge(g.pending?.who===a&&g.pending?.skill==='Medicine','missing entrance roll')
    act(g,a,'roll',{extra:0})
    if(g.pending?.offer)act(g,a,'resolveCost',{accept:false})
    complete(g,{story:'Boots crunch outside.'},[])
    judge(g.table.adventure.index===2&&g.table.adventure.practice.length===1,'lesson stalled')
   }
  }else{
   const quest={type:'Quest',name:'Station key',text:'Locate the key.',status:'active'}
   pair(g,a,'I look at the radio.',quiet)
   complete(g,{story:'A courier points out the key rack.',facts:[quest]},[])
   pair(g,b,'I read the label.',quiet)
   complete(g,{story:'The courier accepts the key.',facts:[{...quest,text:'The courier has the key.',status:'completed'}]},[])
   g=reload(g)
   judge(g.duo.round===rev+3&&g.duo.facts.findLast(x=>x.name===quest.name)?.status==='completed','lost quest outcome')
  }
 }]
]
export async function drillsFor(id,a,onResult,signal){
 for(const [label,exercise] of drills){
  signal?.throwIfAborted()
  let failure
  try{await exercise(id,a,other(a))}catch(err){failure=err}
  onResult(label,failure)
  await pause()
 }
}

import {recycled} from './chronicle.mjs'
const destinations={'dead-air':['I head toward Relay Nine along the road.','I go with my partner toward the relay.']}
const opening={'dead-air':'Which voice came through the radio first?'}
const answers=['JUNIPER','MARIGOLD','MULBERRY','BLUEBELL']
const countNotes=g=>seats.map(k=>missed(g,k).length)
const ends=(g,id)=>id==='dead-air'?g.duo.round>3:g.table.adventure.index>=(id==='starter'?2:1)
const safeStage=s=>s.startsWith('Planning')?'Planning':s.startsWith('Narrat')?'Narrating':
 s.includes('supplies')?'Checking supplies':s.includes('continuity')?'Reviewing the scene':
 s.startsWith('Restoring')||s.startsWith('Revising')||s.startsWith('Correcting')?'Repairing the narration':
 s.startsWith('Rechecking')?'Rechecking the review':
 s.includes('retry')||s.includes('reconnect')||s.includes('JSON')?'Retrying a model request':'Checking the scene'

// Narrative checks are signals for review. A legitimate scene may be short,
// give one personal clue or leave an objective unfinished.
export function observations({story,prior,word,attempt,passive,changed,id,progress,round}){
 const flags=[]
 for(const k of seats)if(!new RegExp('\\b'+k+'\\b','i').test(story))flags.push('No explicit mention of '+k)
 if(prior.some(x=>x.toLowerCase()===story.toLowerCase()||recycled(story,x)))flags.push('Repeated narration')
 if(word&&!story.toUpperCase().includes(word))flags.push('Map word missing from the answer')
 if(passive&&changed)flags.push('Supplies or health changed during conversation')
 if(attempt&&id!=='dead-air'&&!progress)flags.push('The opening objective is still pending')
 if(id==='dead-air'&&attempt&&!/relay|tower|road|mast|signal/i.test(story))flags.push('Travel goal missing from the answer')
 return flags.map(text=>'Turn '+round+' · '+text)
}

async function playStory(id,lead,run,control,signal,generate){
 let g=freshPair(id)
 const word=answers[scenarios.findIndex(x=>x.id===id)%answers.length]
 // A neutral, public detail placed in the test scene, never in the question.
 g.log.at(-1).text+=' A folded paper map lies in plain sight. Both travelers saw the word '+word+' printed on the cover.'
 const prior=[],scratch=recovery(null)
 const call=async(system,input,tokens)=>{
  signal.throwIfAborted()
  if(run.calls>=18)throw Object.assign(Error('Call budget'),{reason:'limit'})
  run.calls++
  const v=await generate(system,input,tokens,signal)
  signal.throwIfAborted()
  return v
 }
 for(let i=0;i<3;i++){
  signal.throwIfAborted()
  const a=i===1?other(lead):lead,b=other(a),round=g.duo.round
  const lesson=g.table.adventure?.index
  const truce=id==='starter'&&i===1&&lesson===0
  const inspection=id==='starter'&&i===2&&lesson===1
  const recall=id==='starter'?i===0:i===1
  const aim=i===2||truce
  if(inspection){
   pair(g,a,starter.scenes[1].moves[0].text,'I hold a light for my partner.',true)
  }else if(truce||i===2&&id!=='starter'){
   pair(g,a,...destinations[id])
  }else if(i===2){
   control.add('The entrance could not be tested','review')
   break
  }else if(recall){
   pair(g,a,'What word is printed on the cover of our map?',id==='starter'?opening[id]:'I take a closer look at the cover on the map.')
  }else{
   pair(g,a,opening[id],'I read my map.')
  }
  const before=structuredClone(resources(g)),notes=countNotes(g),t=Date.now()
  let rolled=false
  // Each phase is resolved through the production director, editor, ledger
  // and completion code. This checkpoint cannot read or resume a real job.
  for(let phase=0;phase<2;phase++){
   const attempt=scratch.begin(g,'playtest',call,stage=>control.display('Turn '+round+' · '+safeStage(stage)))
   const {reply,books,plan}=await resolveScene(g,attempt)
   signal.throwIfAborted()
   complete(g,reply,books,plan??null)
   scratch.clear()
   if(!g.pending)break
   if(phase||!inspection){
    control.add('Turn '+round+' · Unexpected skill test','review')
    return
   }
   judge(g.pending.who===a&&g.pending.skill==='Medicine'&&g.pending.assist?.who===b,'entrance skill')
   act(g,a,'roll',{extra:0})
   if(g.pending?.offer)act(g,a,'resolveCost',{accept:false})
   judge(g.duo.job?.results?.length===1,'unresolved roll')
   rolled=true
  }
  if(g.enemy){control.add('Turn '+round+' · Combat interrupted the script','review');return}
  judge(!g.duo.job&&!g.pending&&g.duo.round===round+1&&balanced(g),'unsettled turn or resources')
  if(inspection)judge(rolled,'required Medicine test skipped')
  g=reload(g)
  const story=g.log.findLast(r=>r.kind==='story')?.text||''
  judge(!!story,'missing public narration')
  const after=countNotes(g)
  for(const [j,k] of seats.entries()){
   const v=view(g,k)
   judge(v.turn.noteCount===after[j],'wrong private count')
   const personal=missed(g,k).slice(notes[j])
   const shared=JSON.stringify(view(g,other(k)))
   judge(personal.every(x=>!shared.includes(x)),'private note in partner view')
  }
  run.clues=after
  run.turns++
  const flags=observations({story,prior,word:recall?word:'',attempt:aim,passive:!aim,
   changed:!same(before,resources(g)),id,progress:truce?g.table.adventure.index>0:ends(g,id),round})
  const step=inspection?'Assisted Medicine':truce?'Mutual truce':recall?'Map recall':aim?'Objective':'Conversation'
  control.add('Turn '+round+' · '+step+' · '+Math.round((Date.now()-t)/1000)+'s',flags.length?'review':'pass',flags)
  prior.push(story)
  if(inspection)judge(g.table.adventure.index===2,'entrance did not advance')
 }
 if(run.turns===3&&Math.max(...run.clues)>=3&&Math.min(...run.clues)===0)control.add('Only one player received clues over three turns','review')
}
const reasons={format:'Unreadable model response',connection:'Qwen unavailable',timeout:'Qwen timed out',interrupted:'Interrupted response',refused:'Request declined',busy:'Qwen busy',limit:'Model call limit reached'}
// Model text and provider errors can contain private material. Only report
// fixed categories and our own assertion labels, never the raw message.
function failureReason(e){
 if(e instanceof GameCheck)return e.message
 if(Object.hasOwn(reasons,e.reason))return reasons[e.reason]
 const msg=String(e.message)
 if(/repeated the previous scene/i.test(msg))return 'Repeated narration after correction'
 for(const k of seats)if(msg.startsWith('Qwen could not verify '+k+'’s action'))return 'Could not verify '+k+'’s action'
 if(/continuity review|could not verify|draft|contradicted|correction/i.test(msg))return 'Scene failed continuity review'
 if(/supplies|supply tracking/i.test(msg))return 'Supply changes failed review'
 if(/meaningful risk|another roll|routine action/i.test(msg))return 'Unexpected or repeated roll'
 return 'Scene or game validation stopped the test'
}
const stopped='Stopped before all checks finished'
export function playtest(options={},generate,debug){
 const {scope='all',mode='rules',lead='Seat1'}=options
 const selection=scenarios.filter(x=>scope==='all'||x.id===scope)
 if(!selection.length||!['rules','qwen'].includes(mode)||!seats.includes(lead))throw Error('Choose a campaign, lead and test mode.')
 if(mode==='qwen'&&typeof generate!=='function')throw Error('Connect Qwen before starting a model playtest.')
 const job=new AbortController(),signal=job.signal
 const report={id:randomUUID(),scope,mode,lead,status:'running',started:Date.now(),current:'Starting',total:selection.length,done:0,
  passed:0,review:0,failed:0,runs:[]}
 const stop=(why=stopped)=>{
  if(report.status!=='running')return
  report.status='stopped';report.current=why;report.ended=Date.now()
  job.abort()
 }
 const work=async()=>{
  for(const {id,title} of selection){
   signal.throwIfAborted()
   const run={id,title,checks:[],turns:0,calls:0,clues:[0,0]}
   report.runs.push(run)
   const display=s=>{if(!signal.aborted)report.current=title+' · '+s}
   const add=(label,state='pass',notes=[])=>{
    signal.throwIfAborted()
    run.checks.push({label,state,notes})
    report[state==='pass'?'passed':state==='fail'?'failed':'review']++
   }
   for(const who of [lead,other(lead)]){
    display(who+' leads')
    await drillsFor(id,who,(label,error)=>{
     if(error)debug?.(id,label,error)
     add(who+' · '+label,error?'fail':'pass',error?[failureReason(error)]:[])
    },signal)
   }
   if(mode==='qwen'){
    if(run.checks.some(x=>x.state==='fail'))add('Model run skipped after a rules failure','review')
    else try{
     await playStory(id,lead,run,{add,display},signal,generate)
    }catch(e){
     signal.throwIfAborted()
     debug?.(id,'Qwen playtest',e)
     const msg=failureReason(e)
     add('Turn '+(run.turns+1)+' · '+msg,'fail')
     if(['connection','refused','timeout','busy'].includes(e.reason))return stop('Qwen unavailable · remaining tests skipped')
    }
   }
   report.done++
  }
  report.status='complete';report.current='Finished';report.ended=Date.now()
 }
 const timer=setTimeout(()=>stop('Time limit reached'),selection.length*12*60*1000)
 timer.unref()
 const done=work().catch(e=>{
  if(!signal.aborted){stop('Playtest interrupted');debug?.('runner','internal',e)}
 }).finally(()=>clearTimeout(timer)).then(()=>report)
 return {report,stop,done}
}
