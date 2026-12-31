// The self-hosted table and the offline short share this state machine.
// Only the view for the authenticated seat may cross the network.
import {randomInt,randomUUID} from 'node:crypto'
import {seats,check} from './game.mjs'
import {combine,critical,score} from './ui5/team.mjs'
import {testTarget} from './ui5/items.mjs'

const lead={I:8,C:8,tags:['Repair','Speech'],ranks:{Repair:3,Speech:2}}
const helper={E:7,I:8,tags:['Survival','Science'],ranks:{Survival:3,Science:3}}
function move(label,skill,attr,difficulty,effect){
 const sheet=difficulty?lead:helper
 return {label,skill,attr,difficulty,effect,target:testTarget(sheet,attr,skill),double:critical(sheet,skill)}
}
export const scenes=[
 {
  title:'The broken span',
  clues:['The BELL circuit warns the drivers and rings a second alarm at the Jackal toll post. A switch marked FERRY still works.',
    'Your map shows a washed-out span. The quarry track is clear. An old cable ferry below the bridge takes two cases.'],
  tips:['The ferry switch still has power.','The ferry is under the bridge. Limit two cases.'],
  link:'Exchange both tips to find a third crossing.',
  moves:[[move('Light the warning lamps','Repair','I',1,'Carry 3 cases. The alarm summons a patrol that demands one.'),
          move('Guide the truck by radio','Speech','C',2,'Up to 3 cases. A harder, quieter run through the quarry.'),
          move('Run the cable ferry','Repair','I',1,'A quiet crossing on foot. Leave one case behind.')],
         [move('Pull Nix to safety','Survival','E',0,'Nix can waive the toll. On a miss, carry just one case.'),
          move('Seal the spare cooler','Science','I',0,'Save a second case if the crossing fails. Nix stays behind.')]]
 },
 {
  title:'The midnight delivery',
  clues:['Nightjar still answers on channel six. Its radio reads the shelter register aloud when it connects. A green light can summon a neutral courier.',
    'The Nightjar ledger lists Jackal gunmen alongside local families. A courier knows the back road to Dry Creek but demands a permanent checkpoint.'],
  tips:['A green lamp summons the night courier.','The courier can reach Dry Creek before dawn.'],
  link:'Exchange both tips to negotiate a split if you save at least two cases.',
  moves:[[move('Call the night shift','Speech','C',1,'The quickest way in. Patient names go over the radio unless your partner scrubs the register.'),
          move('Restart the cold room','Repair','I',2,'Keep the names secret. A miss puts a case at risk.')],
         [move('Scrub the radio register','Science','I',0,'Hide the patients’ names even on an open call.'),
          move('Repack the ice','Survival','E',0,'Protect every remaining case even if the test fails.')]]
 }
]
export function makeSession({seats,scenes,check,score,combine,die,randomId}){
 const partner=who=>seats.find(k=>k!==who)
 const promises=[
  'You promised the Dry Creek midwife one case for the families cut off by the flood.',
  'Your little brother Kit is in the Nightjar ward. Make sure the clinic keeps a case.'
 ]
 const cases=n=>n+(n===1?' case':' cases')
 function fresh(lead,prior){
  const previous=prior&&!prior.before?prior.result:null
  return {id:randomId(),lead,plans:{},sent:{},round:(prior?.round||0)+1,result:null,
   before:previous?{...previous.outcome,ap:previous.gain}:null,
   votes:{},revision:0,ending:null}
 }
 let duo=fresh(seats[0])
 const demos=new Map()
 function get(who,demo){
  check(seats.includes(who),'Join a player first.')
  if(!demo)return duo
  if(!demos.has(who))demos.set(who,fresh(who))
  return demos.get(who)
 }
 function opening(before){
  if(!before)return 'Three cases of fever medicine. One collapsing bridge. Your driver can’t see the gap through the dust. Nix, a wounded Jackal rider, waves from the shoulder.'
  return (before.truck?'The truck pulls up at Nightjar':'You reach Nightjar on foot')+' with '+cases(before.cargo)+'. '+
   (before.nix?'Nix points to a cot beside a child. “My crew gets treated here too.”':'A Jackal jacket hangs beside a child’s coat. “We treat everyone,” says the nurse.')+
   ' A child called Kit shivers by the stove. The ice is melting.'
 }
 function crossing(r,route,rescue){
  const ferry=route===2
  const truck=r.ok&&!ferry
  const alert=route===0||r.comp>0
  const loaded=r.ok?(ferry?2:3):rescue?1:2
  const toll=alert&&!rescue&&loaded>1?1:0
  const cargo=loaded-toll
  const path=['Warning lamps','Quarry road','Cable ferry'][route]
  const story=[]
  if(r.ok)story.push([
   'Two amber lamps blink. The driver swerves onto the service road with all three cases.',
   'The driver follows your voice through the quarry. All three cases make it.',
   'The cable takes your weight and two cases. You watch the third disappear into the dust.'
  ][route])
  else story.push((ferry?'The winch seizes.':'The truck stops at the gap.')+' You scramble across on foot with '+(rescue?'one case and Nix.':'two cases thanks to the sealed cooler.'))
  if(r.comp)story.push(route===0?'A blown fuse leaves a beacon burning over your trail.':'A burst of static gives the Jackals your position.')
  if(alert)story.push(rescue?'Nix flashes a brass badge. The Jackals waive the toll, but follow you.':'The Jackals block the road. One case buys passage.')
  else story.push(rescue?'You carry Nix past a sleeping lookout.':'The lookout never spots you. Nix is still on the far bank.')
  const trace=alert?(rescue?'Patrol alerted · Nix waived the toll':'Jackals took 1 case'):'No patrol alerted'
  return {truck,cargo,nix:rescue,alert,toll,path,trace,story:story.join(' ')}
 }
 function clinic(before,r,call,scrub){
  const exposed=call&&!scrub
  const lost=!r.ok&&scrub&&before.cargo>1?1:0
  const cargo=before.cargo-lost
  const story=[]
  story.push(r.ok?(call?'“Nightjar here.” A nurse unbolts the door.':'The compressor coughs. Frost spreads over the coils.'):
   (lost?'The ice gives out. One case spoils before the nurse gets there.':scrub?'The nurse cracks the last case open in time, but the delay costs the ward its night shift.':'You lose precious minutes, but the fresh ice saves every dose.'))
  if(call)story.push(scrub?'The scrubbed register broadcasts only bed numbers.':'A Jackal lookout repeats the patients’ names back to you.')
  if(r.comp)story.push('A siren brings a patrol to the gate. The night courier demands two checkpoints.')
  const trace=exposed?'Register broadcast':'Names protected'
  return {...before,cargo,lost,exposed,trace,bridgeTrace:before.trace,patrol:before.alert||!!r.comp,
   path:call?'Radio call':'Cold room',bridge:before.path,story:story.join(' ')}
 }
 function finish(scene,extra){
  const first=scene.lead,second=partner(first)
  const moves=scenes[scene.before?1:0].moves
  const route=scene.plans[first],support=scene.plans[second]
  const action=moves[0][route],aid=moves[1][support]
  const dice=Array.from({length:2+extra},()=>die(20))
  const points=dice.map(face=>score(face,action.target,action.double))
  const hit=die(20)
  const r=combine({dice,target:action.target,hits:points.reduce((a,b)=>a+b,0),comp:dice.filter(f=>f===20).length},
   {...aid,face:hit,hits:score(hit,aid.target,aid.double),complications:Number(hit===20)},action.difficulty)
  const outcome=scene.before?clinic(scene.before,r,route===0,support===0):crossing(r,route,support===0)
  const {story,...facts}=outcome
  return {...r,points,story,outcome:facts,action,aid,spent:extra}
 }
 const linked=(scene,demo)=>demo?!!scene.sent[scene.lead]:seats.every(k=>scene.sent[k])
 const agreed=scene=>seats.every(k=>scene.votes[k]!=null)
 function routes(scene,demo){
  const r=scene.result.outcome
  const list=[
   {label:'Send it to Dry Creek',cost:'The settlement gets every dose. The ward gets none.'},
   {label:'Keep it at Nightjar',cost:'Treat the ward, including wounded Jackals. Dry Creek waits.'}
  ]
  if(linked(scene,demo)&&r.cargo>=2)list.push({label:'Strike a courier deal',
   cost:'Send one case to Dry Creek and keep the rest here. Give the Jackals '+(r.patrol?'two permanent checkpoints.':'a permanent checkpoint.')})
  return list
 }
 function end(r,choice){
  const creek=choice===0?r.cargo:choice===2?1:0,ward=r.cargo-creek
  const text=[
   'At dawn the midwife rings the school bell. Families line up for treatment. At Nightjar, the nurse crosses your name off the supply board.',
   'Kit gets a dose. So does a wounded Jackal. The nurse leaves a light on for you. At Dry Creek a runner sets out empty-handed for the next town.',
   'The midwife calls at dawn. “It arrived.” Kit is sleeping through the fever. Outside, the Jackals are painting toll signs for '+(r.patrol?'two new checkpoints.':'their new checkpoint.')
  ][choice]
  const echo=r.exposed?' The families on the leaked register will have to move.':
   r.nix?' Nix slips you a gate key. “You came back for me. I’ll remember that.”':' A rider returns alone to look for Nix.'
  return {choice,creek,ward,title:['The long road home','A light in the ward','The price of passage'][choice],text:text+echo+(choice===2?'':r.patrol?' Jackal scouts now watch the road.':' The back road is still a secret.')}
 }
 function ballot(scene,who,demo){
  if(!scene.before||!scene.result)return null
  const pick=scene.votes[who]??null,other=scene.votes[partner(who)]??null
  const choices=routes(scene,demo)
  const blocked=choices.length===3?'':scene.result.outcome.cargo<2?'There’s only one case. You can’t split it.':'The courier route needs both clinic tips.'
  const final=scene.ending
  return {choices,blocked,revision:scene.revision,pick,partnerVoted:other!==null,
   other:agreed(scene)?other:null,conflict:!final&&agreed(scene),final,
   kept:final?(who===seats[0]?final.creek:final.ward)>0:null}
 }
 function view(who,demo=false){
  const scene=get(who,demo),main=scene.lead===who,other=partner(who),role=main?0:1
  const chapter=scene.before?2:1,content=scenes[chapter-1],team=linked(scene,demo)
  const mine=scene.plans[who]??null,ally=scene.plans[other]??null
  const both=mine!==null&&ally!==null
  const choices=content.moves[role]
  return {id:scene.id,demo,round:scene.round,chapter,title:content.title,opening:opening(scene.before),
   onFoot:scene.before?.truck===false,cargo:scene.before?.cargo??3,ap:scene.before?.ap||0,
   lead:main,clue:content.clues[role],promise:promises[seats.indexOf(who)],tip:content.tips[role],link:content.link,
   sent:!!scene.sent[who],signal:demo||scene.sent[other]?content.tips[1-role]:'',linked:team,
   moves:team?choices:choices.slice(0,2),mine,partner:ally!==null,both,
   // The private clues and promises never become part of the joint plan.
   joint:both?{action:content.moves[0][scene.plans[scene.lead]],aid:content.moves[1][scene.plans[partner(scene.lead)]]}:null,
   aides:demo?content.moves[1]:undefined,
   replay:!!scene.replay?.[who],partnerReplay:!!scene.replay?.[other],result:scene.result,decision:ballot(scene,who,demo)}
 }
 function run(who,b){
  const demo=b.demo===true,scene=get(who,demo)
  if(b.op==='read')return view(who,demo)
  check(scene.id===b.id,'Practice changed. Open the drill again.')
  if(b.op==='vote'||b.op==='undoVote'){
   const v=ballot(scene,who,demo)
   check(v&&!v.final&&b.revision===v.revision,'Review the latest decision first.')
   if(b.op==='undoVote'){
    check(v.pick!==null&&!v.partnerVoted,'Discuss the two votes together.')
    delete scene.votes[who]
   }else{
    check(Number.isInteger(b.choice)&&!!v.choices[b.choice]&&(v.pick===null||v.conflict&&v.pick!==b.choice),'Choose a different destination.')
    scene.votes[who]=b.choice
    if(demo)scene.votes[partner(who)]=b.choice
    if(agreed(scene)){
     scene.revision++
     if(scene.votes[partner(who)]===b.choice)scene.ending=end(scene.result.outcome,b.choice)
    }
   }
  }else if(b.op==='again'){
   check(scene.result&&(!scene.before||scene.ending),'Finish this scene together first.')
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
   if(b.op==='signal'){
    check(!scene.sent[who]&&scene.plans[who]==null,'Send a tip before locking your move.')
    scene.sent[who]=true
   }else if(b.op==='plan'){
    check(Number.isInteger(b.choice)&&!!view(who,demo).moves[b.choice]&&scene.plans[who]==null,'Choose one practice action.')
    scene.plans[who]=b.choice
    if(demo)scene.plans[other]=b.choice===1?1:0
   }else if(b.op==='aid'){
    check(demo&&scene.plans[who]!=null&&(b.choice===0||b.choice===1),'Choose a solo partner action.')
    scene.plans[other]=b.choice
   }else if(b.op==='withdraw'){
    check(scene.plans[who]!=null&&(demo||scene.plans[other]==null),'Both moves are locked.')
    delete scene.plans[who]
    if(demo)delete scene.plans[other]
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
