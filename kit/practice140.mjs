// A training table has its own dice and round. It has no game store, model
// client or access to a character sheet. Nothing here enters campaign history.
import {randomInt,randomUUID} from 'node:crypto'
import {seats,resolve,check} from './game.mjs'
import {aidRoll,combine,critical} from './ui5/team.mjs'
import {testTarget} from './ui5/items.mjs'

const moves=[
 [{label:'Patch the broken wire',skill:'Repair',attr:'I',difficulty:1},
  {label:'Talk the crew across',skill:'Speech',attr:'C',difficulty:2}],
 [{label:'Hold a light over the cable',skill:'Survival',attr:'E'},
  {label:'Trace the safe route',skill:'Science',attr:'I'}]
]
const clues=[
 'Under the rust, one wire is marked BELL. It still runs to the warning light.',
 'Your map shows a washed-out span. The yellow service lane goes around it.'
]
const lead={I:8,C:8,tags:['Repair','Speech'],ranks:{Repair:3,Speech:2}}
const helper={E:7,I:8,tags:['Survival','Science'],ranks:{Survival:3,Science:3}}
const choices=moves.map((list,i)=>list.map(m=>{
 const sheet=i?helper:lead
 return {...m,target:testTarget(sheet,m.attr,m.skill),double:critical(sheet,m.skill)}
}))
const partner=who=>seats.find(k=>k!==who)
function fresh(first){
 return {id:randomUUID(),lead:first,plans:{},round:1,result:null}
}
function finish(scene,die){
 const first=scene.lead,second=partner(first)
 const action=choices[0][scene.plans[first]],assist=choices[1][scene.plans[second]]
 const roll=resolve(lead,action.skill,action.attr,action.difficulty,0,die)
 const aid=aidRoll(helper,assist,die(20))
 const r=combine(roll,aid,action.difficulty)
 // Explain the real dice with the same scoring function used by the table.
 const points=roll.dice.map(face=>aidRoll(lead,action,face).hits)
 const story=r.ok?(action.skill==='Repair'?'The wire catches. Two amber lamps blink to life.':'The crew repeats your directions over the radio.')+
   ' The last truck takes the service lane just as the old bridge drops into the river.':
   'The truck brakes at the gap. The crew gets out and walks the service lane. Everyone makes it across, but the truck stays behind.'
 return {...r,points,story:story+(r.comp?' A second voice answers on your frequency. Somebody else was listening.':''),action,aid:assist}
}
export function practice(die=n=>randomInt(1,n+1)){
 let duo=fresh(seats[0])
 const demos=new Map()
 const get=(who,demo)=>{
  check(seats.includes(who),'Join a player first.')
  if(!demo)return duo
  if(!demos.has(who))demos.set(who,fresh(who))
  return demos.get(who)
 }
 function view(who,demo){
  const scene=get(who,demo),main=scene.lead===who,other=partner(who),role=main?0:1
  return {id:scene.id,demo,round:scene.round,lead:main,clue:clues[role],
   moves:choices[role],mine:scene.plans[who]??null,partner:scene.plans[other]!=null,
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
   const next=fresh(demo?who:partner(scene.lead))
   next.round=scene.round+1
   if(demo)demos.set(who,next)
   else duo=next
  }else{
   check(!scene.result,'This roll is complete.')
   const other=partner(who)
   if(b.op==='plan'){
    check((b.choice===0||b.choice===1)&&scene.plans[who]==null,'Choose one practice action.')
    scene.plans[who]=b.choice
    if(demo)scene.plans[other]=1-b.choice
   }else if(b.op==='withdraw'){
    check(scene.plans[who]!=null&&scene.plans[other]==null,'Both moves are locked.')
    delete scene.plans[who]
   }else{
    check(b.op==='roll'&&scene.lead===who&&seats.every(k=>scene.plans[k]!=null),'Only the lead can roll after both moves are ready.')
    scene.result=finish(scene,die)
   }
  }
  return view(who,demo)
 }
 return {run,view}
}
