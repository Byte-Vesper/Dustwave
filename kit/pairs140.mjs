// These are synthetic identities. No save, user prompt, book, connection or
// live character is an input. Exercise both leads through real turn handlers.
import {setImmediate as pause} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {fresh,log,seats} from './game.mjs'
import {initTable} from './vault.mjs'
import {loadCampaign,transition,view,journal,context,complete} from './campaign.mjs'
import {characters,assign,applyRules,rulesFor,planNames} from './rooms135.mjs'
import {tableVoice} from './qwen133.mjs'
import {forecast} from './forecast92.mjs'
import {direct} from './director.mjs'
import {reconcile} from './tracking.mjs'
import {practice} from './practice140.mjs'
import {catalogue,withShelf} from './custom136.mjs'

const cases=[
 {id:'first',title:'First game · shared names',names:['Jules','Piper'],rules:{pace:'gentle',survival:'paused',mode:'quick'}},
 {id:'swap',title:'Different heroes · swapped equipment',names:['Finley','Jess'],heroes:['Lark','Ellis'],swap:true,genders:['Female','Male'],rules:{personality:'wry',narration:'brief'}},
 {id:'unicode',title:'Accents and spaces · slower survival',names:['Éloïse','Téo Silva'],heroes:['Ana Vega','Ren Mori'],genders:['Nonbinary','Agender'],rules:{survival:'relaxed',mode:'careful',ideas:'hide',personality:'noir'}},
 {id:'gear',title:'Low ammo · higher pressure',names:['Al','Alex'],heroes:['Nora Bell','Nora Moss'],swap:true,low:true,rules:{pace:'dangerous',narration:'vivid',personality:'hopeful'}}
]
const check=(ok,label)=>{if(!ok)throw Error(label)}
const again=g=>initTable(loadCampaign(JSON.parse(JSON.stringify(g))))
const act=(g,k,type,rest={})=>transition(g,k,{type,roundId:g.duo.id,...rest},false,true)
const ready=(g,k,text,rest={})=>act(g,k,'ready',{text,...rest})
const noAI=()=>{throw Error('Model call during a rules check')}
function build(c){
 const g=initTable(loadCampaign(fresh()))
 g.mode='ai'
 const profiles=c.names.map(name=>({name}))
 const [a,b]=seats
 if(c.swap)[g.players[a],g.players[b]]=[g.players[b],g.players[a]]
 if(c.low)for(const k of seats){
  const p=g.players[k]
  const ammo=p.weapon==='Pipe pistol'?'.38 rounds':'10mm rounds'
  check(p.stock[ammo]===p.ammo,'Starting ammo')
  p.ammo=p.stock[ammo]=1
 }
 assign(g,characters(c.heroes,profiles))
 for(const [i,k] of seats.entries())if(c.genders)g.players[k].gender=c.genders[i]
 applyRules(g,c.rules)
 return {g,profiles}
}
async function gate(g){
 const {payload}=context(g)
 const reply=await direct(g,payload,'',noAI,()=>{})
 const ledger=await reconcile(g,reply,payload,noAI,()=>{})
 complete(g,reply,[],ledger??null)
}
const checks=[
 ['Profiles and saved sheets',({g,c})=>{
  const h=again(g)
  check(seats.every((k,i)=>h.players[k].name===(c.heroes||c.names)[i]&&(!c.genders||h.players[k].gender===c.genders[i])),'Names or genders changed')
  check(h.players[seats[0]].weapon===(c.swap?'Pipe pistol':'10mm pistol'),'Swapped role lost')
  check(Object.entries(c.rules).every(([k,v])=>rulesFor(h)[k]===v),'Defaults changed')
  check(seats.every(k=>tableVoice(h).includes(h.players[k].name)),'GM identity mapping')
 }],
 ['Player and character aliases',({g,profiles,a,b})=>{
  const alias=profiles[seats.indexOf(b)].name
  for(const name of [alias,g.players[b].name]){
   check(planNames(g,a,'I help '+name+'.',profiles)==='I help '+b+'.','Assist alias')
   check(planNames(g,a,'I heard '+name+' call out.',profiles)==='I heard '+name+' call out.','Dialogue edited')
  }
  check(planNames(g,a,'I help '+profiles[seats.indexOf(a)].name+'.',profiles)!=='I help '+b+'.','Self alias')
 }],
 ['Private plan and withdrawal',({g,a,b})=>{
  const line='I listen for the blue whistle.'
  ready(g,a,line)
  const h=again(g)
  check(view(h,a).turn.mine===line&&!JSON.stringify(view(h,b)).includes(line),'Plan crossed seats')
  act(h,a,'unready')
  check(!view(h,a).turn.mine&&h.duo.round===1,'Bad withdrawal')
 }],
 ['Private discoveries after reload',({g,a,b})=>{
  ready(g,a,'I look at the map.');ready(g,b,'I watch the road.')
  const notes={[a]:'Your compass points at a buried magnet.',[b]:'A weather vane points east.'}
  complete(g,{story:g.players[a].name+' folds the map. '+g.players[b].name+' watches a passing caravan.',private:notes},[])
  const h=again(g)
  for(const k of seats){
   check(journal(h,k).private.length===1&&journal(h,k).private[0].text===notes[k]&&view(h,k).turn.noteCount===1,'Note owner')
   check(!Object.values(notes).some(n=>JSON.stringify(view(h,k)).includes(n)),'Note in shared data')
  }
 }],
 ['Assist, roll and retry',async({g,a,b})=>{
  const text='Pick the lock.',preview=forecast(g,a,text)
  ready(g,a,text);ready(g,b,'I hold a light for my partner.',{assist:'match'})
  await gate(g)
  check(g.pending?.who===a&&g.pending?.assist?.who===b&&preview.test?.skill===g.pending?.skill,'Check owner')
  act(g,a,'roll',{extra:0})
  if(g.pending?.offer)act(g,a,'resolveCost',{accept:false})
  const h=again(g),before=structuredClone(h.duo.job?.results),ap=h.ap
  act(h,a,'retry')
  check(before?.length===1&&before[0].player===a&&before[0].assist?.who===b&&equal(before,h.duo.job?.results)&&h.ap===ap,'Retry rerolled')
 }],
 ['Named pickup and ownership',async({g,a,b})=>{
  log(g,'Guide','The open toolbox holds a spool of signal wire.')
  ready(g,a,'I take the spool of signal wire.');ready(g,b,'I hold position.')
  const story=g.players[a].name+' bags the spool of signal wire. '+g.players[b].name+' watches the road.'
  const plan=await reconcile(g,{story},context(g).payload,async()=>({changes:[]}),()=>{})
  complete(g,{story},[],plan??null)
  const h=again(g)
  check(h.players[a].stock['Spool of signal wire']===1&&!h.players[b].stock['Spool of signal wire'],'Pickup owner')
 }],
 ['Opening attack and ammo',async({g,a,b})=>{
  log(g,'Guide','A raider steps out from behind the truck. He raises a pipe rifle.')
  const ammo=g.players[a].ammo,left=g.players[b].ammo
  ready(g,a,'I fire at the raider.');ready(g,b,'I hold position.')
  await gate(g)
  check(g.enemy?.turn===a&&g.enemy.index===-1,'Initiative')
  act(g,a,'roll',{extra:0})
  const h=again(g)
  check(h.players[a].ammo===ammo-1&&h.players[b].ammo===left,'Wrong ammo')
 }],
 ['Practice privacy and one roll',({a,b})=>{
  const session=practice(()=>6),read=k=>session.view(k,false)
  for(const seat of seats)session.run(seat,{id:read(seat).id,op:'background',choice:Number(seat===a)})
  if(!read(a).lead){
   for(const k of seats)session.run(k,{op:'plan',choice:0,id:read(k).id})
   session.run(b,{op:'roll',id:read(b).id})
   session.run(b,{op:'again',id:read(b).id})
   check(read(a).result&&read(a).partnerReplay,'Other seat lost the outcome')
   session.run(a,{op:'again',id:read(a).id})
  }
  const id=read(a).id
  session.run(a,{op:'plan',id,choice:1})
  check(read(a).lead&&read(b).mine===null&&read(b).partner&&!JSON.stringify(read(b)).includes(read(a).clue),'Practice privacy')
  session.run(b,{op:'plan',id,choice:0})
  const {result}=session.run(a,{op:'roll',id})
  let denied=false
  try{session.run(a,{op:'roll',id})}catch{denied=true}
  check(denied&&result.assist.counted===1&&result.hits===3&&equal(read(b).result,result),'Practice reroll')
 }]
]
export function pairSweep(lead=seats[0],debug){
 check(seats.includes(lead),'Choose a lead.')
 const report={id:randomUUID(),mode:'pairs',scope:'dead-air',lead,status:'running',started:Date.now(),current:'Setting up',total:cases.length,done:0,passed:0,review:0,failed:0,runs:[]}
 const stop=(why='Stopped by host')=>{
  if(report.status==='running')Object.assign(report,{status:'stopped',current:why,ended:Date.now()})
 }
 async function work(){
  for(const c of cases){
   if(report.status!=='running')return
   const run={id:c.id,title:c.title,checks:[],turns:0,calls:0,clues:[0,0]}
   report.runs.push(run)
   for(const a of [lead,...seats.filter(k=>k!==lead)])for(const [title,test] of checks){
    const label='Player '+(seats.indexOf(a)+1)+' · '+title
    report.current=c.title+' · '+label
    await pause()
    if(report.status!=='running')return
    let ok=true
    try{await test({...build(c),c,a,b:seats.find(k=>k!==a)})}catch(e){ok=false;debug?.(c.id,label,e)}
    if(report.status!=='running')return
    report[ok?'passed':'failed']++
    run.checks.push({label,state:ok?'pass':'fail',notes:ok?[]:['Check this configuration before play.']})
   }
   report.done++
  }
  Object.assign(report,{status:'complete',current:'Finished',ended:Date.now()})
 }
 const done=withShelf(catalogue([]),()=>work().catch(()=>stop('Interrupted')).then(()=>report))
 return {report,done,stop}
}
