// Last Light runs without a campaign, account, model, filesystem or network.
// tools/build-demo.mjs bundles the same session logic and compiled moves offline.
import {randomInt,randomUUID} from 'node:crypto'
import {seats,check} from './game.mjs'
import {combine,critical,score} from './ui5/team.mjs'
import {testTarget} from './ui5/items.mjs'

const lead={I:8,C:8,tags:['Repair','Speech'],ranks:{Repair:3,Speech:2}}
const helper={E:7,I:8,tags:['Survival','Science'],ranks:{Survival:3,Science:3}}
function move(label,skill,attr,difficulty){
 const sheet=difficulty?lead:helper
 return {label,skill,attr,difficulty,target:testTarget(sheet,attr,skill),double:critical(sheet,skill)}
}
export const scenes=[
 {
  title:'The broken span',
  clues:['Under the rust, one wire is marked BELL. It still runs to the warning light.',
    'Your map shows a washed-out span. The yellow service lane goes around it.'],
  moves:[[move('Patch the broken wire','Repair','I',1),move('Talk the crew across','Speech','C',2)],
    [move('Hold a light over the cable','Survival','E'),move('Trace the safe route','Science','I')]]
 },
 {
  title:'The midnight delivery',
  clues:['The dispatcher says the clinic’s old radio still answers on channel six. A hand crank can power it.',
    'A faded dispatch slip lists the clinic’s call sign as Nightjar. Green markers point to its cellar.'],
  moves:[[move('Call for a medic','Speech','C',1),move('Power the cold room','Repair','I',2)],
    [move('Identify the clinic on air','Science','I'),move('Follow the green markers','Survival','E')]]
 }
]
export function makeSession({seats,scenes,check,score,combine,die,randomId}){
 const partner=who=>seats.find(k=>k!==who)
 const fresh=(lead,prior)=>({
  id:randomId(),lead,plans:{},round:(prior?.round||0)+1,result:null,
  // Carry only the public outcome for one scene. Never retain a chain of turns.
  before:prior&&!prior.before?{truck:prior.result.ok,listener:!!prior.result.comp,ap:prior.result.gain}:null
 })
 let duo=fresh(seats[0])
 const demos=new Map()
 function get(who,demo){
  check(seats.includes(who),'Join a player first.')
  if(!demo)return duo
  if(!demos.has(who))demos.set(who,fresh(who))
  return demos.get(who)
 }
 function opening(before){
  if(!before)return 'A convoy carrying medicine is racing toward a broken bridge in a dust storm. You have a radio, a frayed cable and seconds to warn them.'
  return (before.truck?'You pull up at the clinic with a truck full of medicine.':'You reach the clinic on foot. One case of medicine made it out with you.')+
   (before.listener?' The stranger on the radio is repeating your last transmission.':' The clinic doors are bolted from inside.')+
   ' The ice is melting. Get a medic to the door or bring the cold room back online.'
 }
 function ending(before,r,action,aid){
  let text
  if(!before){
   text=r.ok?(action.skill==='Repair'?'The wire catches. Two amber lamps blink to life.':'The driver repeats your directions over the radio.')+
    ' The last truck turns onto the service lane as the bridge drops into the river.':
    'The lead truck brakes on the lip of the gap. Everybody gets out, but you can only carry one case of medicine on foot.'
   if(r.comp)text+=' A second voice answers on your frequency. Someone else was listening.'
  }else{
   const supplies=before.truck?'the entire shipment':'the last case'
   text=r.ok?(action.skill==='Speech'?'A medic in a patched raincoat unbolts the door and takes '+supplies+' inside.':
    'The compressor rattles to life. You get '+supplies+' on ice just in time.')+
    (before.truck?' There’s enough for the next settlement, too.':' The night shift can treat the patients until dawn.'):
    'By the time the night nurse finds you, the ice has melted. She sorts out the usable doses. Tomorrow you’ll ride with her to find more.'
   if(before.listener)text+=' The voice from the bridge comes through again. “My kid’s in there. Thank you.”'
   if(r.comp)text+=' A siren wakes the whole valley. Something answers from the hills.'
  }
  if(r.assist.counted){
   const assist={
    'Hold a light over the cable':'In the beam of the flashlight, the frayed end gleams.',
    'Trace the safe route':'A pencil line on the map shows the way around the gap.',
    'Identify the clinic on air':'“Nightjar, come in.” A green lamp flickers at the window.',
    'Follow the green markers':'A trail of green chevrons leads you to the cellar door.'
   }
   text=assist[aid.label]+' '+text
  }
  return text
 }
 function finish(scene,extra){
  const first=scene.lead,second=partner(first)
  const moves=scenes[scene.before?1:0].moves
  const action=moves[0][scene.plans[first]],aid=moves[1][scene.plans[second]]
  const dice=Array.from({length:2+extra},()=>die(20))
  const points=dice.map(face=>score(face,action.target,action.double))
  const hit=die(20)
  const r=combine({dice,target:action.target,hits:points.reduce((a,b)=>a+b,0),comp:dice.filter(f=>f===20).length},
   {...aid,face:hit,hits:score(hit,aid.target,aid.double),complications:Number(hit===20)},action.difficulty)
  return {...r,points,story:ending(scene.before,r,action,aid),action,aid,spent:extra}
 }
 function view(who,demo=false){
  const scene=get(who,demo),main=scene.lead===who,other=partner(who),role=main?0:1
  const chapter=scene.before?2:1,content=scenes[chapter-1]
  return {id:scene.id,demo,round:scene.round,chapter,title:content.title,opening:opening(scene.before),
   onFoot:scene.before?.truck===false,ap:scene.before?.ap||0,lead:main,clue:content.clues[role],moves:content.moves[role],
   mine:scene.plans[who]??null,partner:scene.plans[other]!=null,
   both:seats.every(k=>scene.plans[k]!=null),replay:!!scene.replay?.[who],partnerReplay:!!scene.replay?.[other],result:scene.result}
 }
 function run(who,b){
  const demo=b.demo===true,scene=get(who,demo)
  if(b.op==='read')return view(who,demo)
  check(scene.id===b.id,'Practice changed. Open the drill again.')
  if(b.op==='again'){
   check(scene.result,'Finish the practice roll first.')
   if(!demo){
    scene.replay??={}
    scene.replay[who]=true
    if(!scene.replay[partner(who)])return view(who,false)
   }
   const next=fresh(demo?who:partner(scene.lead),scene)
   if(demo)demos.set(who,next)
   else duo=next
  }else{
   check(!scene.result,'This roll is complete.')
   const other=partner(who)
   if(b.op==='plan'){
    check((b.choice===0||b.choice===1)&&scene.plans[who]==null,'Choose one practice action.')
    scene.plans[who]=b.choice
    if(demo)scene.plans[other]=b.choice
   }else if(b.op==='withdraw'){
    check(scene.plans[who]!=null&&scene.plans[other]==null,'Both moves are locked.')
    delete scene.plans[who]
   }else{
    check(b.op==='roll'&&scene.lead===who&&seats.every(k=>scene.plans[k]!=null),'Only the lead can roll after both moves are ready.')
    const extra=b.extra??0
    check(extra===0||extra===1&&scene.before?.ap>0,'That practice die needs 1 earned action point.')
    scene.result=finish(scene,extra)
   }
  }
  return view(who,demo)
 }
 return {run,view}
}
export function practice(die=n=>randomInt(1,n+1)){
 return makeSession({seats,scenes,check,score,combine,die,randomId:randomUUID})
}
