// The self-hosted table and the offline short share this state machine.
// Only the view for the authenticated seat may cross the network.
import {randomInt,randomUUID} from 'node:crypto'
import {seats,check,damage} from './game.mjs'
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
          move('Restart the cold room','Repair','I',2,'Keep the names secret. A miss puts a case at risk.'),
          move('Tap out the bridge code','Repair','I',1,'Spend Nix’s favor now. Save every case and keep names quiet. A clean pass shakes the patrol. A miss or a 20 brings it to the yard.')],
         [move('Scrub the radio register','Science','I',0,'Hide the patients’ names even on an open call.'),
          move('Repack the ice','Survival','E',0,'Protect every remaining case even if the test fails.')]]
 }
]
// Shared by the self-hosted game and the self-contained browser build.
// All visible numbers, dialogue and attack results originate in this engine.
export function lastMile({seats,score,damage,check,die}){
 const crew=[
  {key:'rowan',name:'Rowan Pike',job:'Dry Creek · Convoy guide',
   intro:'You know every pothole between the salt flats and Dry Creek. Today the road ends forty feet sooner than it did yesterday.',
   line:'That bridge held up my wedding party. It ought to hold up a truck.'},
  {key:'finch',name:'Finch Hale',job:'Nightjar · Radio operator',
   intro:'You grew up under the clinic’s radio mast. Your first words went out over three counties when the talk switch stuck.',
   line:'I’ve got a weather report, two marriage proposals and a distress call. Guess which one’s for us.'}
 ]
 const jobs=[
  {label:'Road mechanic',detail:'+2 to Repair and Science. Better at fixing the crossing and shutting down the gun.',skills:['Repair','Science']},
  {label:'Caravan scout',detail:'+2 to Speech, Survival and Small Guns. Better at talking the truck through and shooting.',skills:['Speech','Survival','Small Guns']}
 ]
 const radio={
  nix:{key:'nix',name:'Nix',job:'Jackal outrider'},
  mae:{key:'mae',name:'Mae',job:'Nightjar nurse'},
  ruth:{key:'ruth',name:'Ruth',job:'Dry Creek midwife'}
 }
 const message=(key,line)=>({...radio[key],line})
 function roster(s){
  const people=crew.map((p,i)=>({...p,seat:seats[i],background:jobs[s.jobs[seats[i]]]?.label||null}))
  return {people,ready:people.every(p=>p.background),jobs}
 }
 function train(s,k,m){
  const bonus=jobs[s.jobs[k]]?.skills.includes(m.skill)?2:0
  return {...m,target:m.target+bonus,bonus}
 }
 function voice(s){
  const r=s.result?.outcome
  if(!s.before){
   if(!r)return message('mae','Step on the brakes at mile forty-two. I used to tell people forty-three.')
   if(r.nix)return message('nix',r.alert?
    'They’ll follow us. I can get you past my own crew. Getting them to mind their business costs extra.':
    'Fine work. You got the rider across and left the expensive half in the river. Keep this channel open.')
   return message('ruth',r.toll?'Heard you had to pay a case to cross. How many are left for the schoolhouse?':
    'That rider’s still calling from the other bank. I can hear the river over the little ones.')
  }
  if(!r)return message('ruth',s.before.cargo===1?
   'One case. Eight cots, nine children. Hang on, love, I’m talking to the driver. Can you spare it?':
   'Eight cots for nine kids. The little one’s on my lap. How many cases made it across?')
  if(r.diversion)return message('mae',r.patrol?'The guard waved you through. His friends heard it too. Get clear of the yard.':'You found the service entrance. I always wondered what that little brass plate was for.')
  if(r.exposed)return message('mae','Bed six just heard his own name on a Jackal radio. I need to move the ward. Keep this channel clear.')
  if(r.lost)return message('mae','Leave the warm case by the door. I’ve marked it. Bring me the rest.')
  if(r.path==='Cold room')return message('mae',s.result.ok?'Hear that rattle? Best sound in the building. We can keep the medicine here.':
   'Leave the ice packed tight. We’ve got time to make one delivery.')
  return message('mae','Bed six. That’s all they heard. Tonight that boy gets to keep his name to himself.')
 }
 function contacts(s){
  const r=s.result?.outcome||s.before
  if(!r)return []
  const links=[{...radio.nix,ok:r.nix&&!r.diversion,why:r.diversion?'Nix already took the patrol road for you.':r.nix?'You pulled Nix off the bridge.':'You saved the cooler and left Nix on the bank.',
    bond:r.diversion?'Favor spent':r.nix?'Owes you one':'Out of reach',gift:'Strip the gun’s armor to 0 DR',
    line:'Same lock as the toll gates. Count to three. On second thought, duck.'}]
  if(s.before&&s.result)links.push({...radio.mae,ok:!r.exposed,why:r.exposed?'The register leaked. Mae is moving patients.':'You kept the ward register private.',
    bond:r.exposed?'Busy evacuating':'Trusts you',gift:'Close the blast shutters for +3 mast HP',
    line:'Stole these shutters off an armored car. Let’s find out what the warranty covers.'})
  if(s.delivery){
   const ok=s.delivery.creek>0
   links.push({...radio.ruth,ok,bond:ok?'Grateful':'Still waiting',
    why:ok?'A case is on its way to Dry Creek.':'All the medicine stayed at Nightjar.',
    gift:'Send 2 spare rounds for a second burst',
    line:'Look under the driver’s seat. My husband stashed a box there in the winter of ’82.'})
  }
  return links
 }
 function response(s){
  const r=s.result.outcome,f=s.yard,w=f.mast>0
  const key=f.call?.key
  const nix=!r.nix?'A Jackal boat brings Nix home. Next time your callsign comes up, the rider lets someone else answer.':
   r.diversion?(r.patrol?'A dented badge turns up in the morning mail. Three little taps punched clean through the brass.':'Nix sends a toll receipt for an empty road. In the margin, three dots and a crooked smile.'):
   key==='nix'?(f.gun===0?'Nix pins the brass badge to the dead gun. “There. Promoted it to management.”':
    'Nix turns the brass badge over and over. “I used to wave people straight into one of those.”'):
   r.alert?'Nix scratches your callsign off the Jackal toll sheet. “Already paid. Don’t ask what with.”':
   'Nix leaves a brass badge on the driver’s seat. A scratched arrow points to the drawing of a way around the toll gate.'
  const mae=r.exposed?'Mae moves the ward under cover of dark. She sends word that everyone made it. She leaves the return address blank.':
   key==='mae'?(w?'Mae paints both your names on the shutters. “Cheaper than a plaque. Harder to steal.”':
    'Mae runs a thumb down the dents in the shutters. “They bought us enough time to get the beds clear.”'):
   s.delivery.ward?'Mae keeps two cups beside the night kettle. “For the next time you’re passing.”':
   'The empty shelf has your callsign on it in Mae’s careful hand. Underneath she’s written “Next trip.”'
  const ruth=s.delivery.creek?(key==='ruth'?'Ruth sends a school photo with nine faces in it. “Consider us square.”':
   'Ruth saves you two seats at the schoolhouse supper. The littlest child gets a chair of his own.'):'Ruth takes the long road to the next settlement. Tonight she leaves the porch light off.'
  return {title:w?'Still on the air':'A quieter dawn',line:w?'The mast holds. Dry Creek and Nightjar set up a nightly roll call. You get the first two callsigns.':
   'The mast folds into the yard. The medicine gets through, but news will travel by bicycle until the next thaw.',
   crew:[s.before.path==='Cable ferry'?'The ferry keeper names the winch after Rowan. The handle still sticks halfway.':
    s.before.truck?'A route marked “Pike” appears on the dispatch map. It skirts the broken span.':
    'The next road crew finds Rowan’s bootprints. They lay the footpath along them.',
    r.diversion?'Down at Nightjar, Finch’s three taps become the night shift’s new knock.':
    r.exposed?'Finch’s old frequency carries bed numbers now. Mae tore the names out of the log.':
    w?'The first line in the new radio log is in Mae’s hand. “Finch, you left the talk switch on again.”':
    'Mae pulls the talk switch out of the wreckage and keeps it for Finch.'],
   notes:[message('nix',nix),message('mae',mae),message('ruth',ruth)]}
 }
 function start(s){
  const r=s.result.outcome
  s.yard={version:0,gun:4,mast:4,maxMast:4,armor:r.patrol?2:1,ammo:2,call:null,log:[],finished:false}
 }
 function options(s){
  const f=s.yard,seat=seats[f.log.length]
  const base=[['Single shot','Small Guns',1,1,3],['Burst fire','Small Guns',1,2,5],['Override the yard gun','Science',2,0,0]]
  return base.map(([label,skill,difficulty,ammo,cd])=>train(s,seat,{label,skill,target:11,double:2,difficulty,ammo,cd,available:ammo<=f.ammo}))
 }
 // Reconstruct the public beat from the committed log. Refreshes, devices
 // and rooms created before this release all tell the same version.
 function yardBeat(s){
  const f=s.yard,row=f.log.at(-1)
  if(!row){
   const start=['The cases are on the Dry Creek road.','The last case is inside the ward.','The courier has one case. The rest are in the ward.'][s.delivery.choice]
   return start+' The loudspeaker clicks. “Please keep the emergency channel clear.” The old yard gun turns past the clinic windows and sights on the radio mast.'
  }
  const name=crew[seats.indexOf(row.actor)].name.split(' ')[0]
  const {roll,move,prior,counter,shield}=row
  const direct=prior-row.gun-(counter?.comp?1:0)
  const attack=!move.cd?
   (roll.ok?name+' cuts the feed. The barrel sinks into the dirt.':name+' gets a red light. The barrel keeps turning.'):
   !roll.ok?(move.ammo===2?name+'’s burst rips a seam in the dirt beside the gun.':name+'’s shot goes wide of the housing.'):
   !direct?'A bright scar marks where '+name+' hit the plate. The gun keeps tracking.':
   !counter?name+' hits the drive. The last thing the gun does is lower its head.':
   name+' tears a hole in the housing. The barrel swings around for another shot.'
  if(!counter)return attack
  const reply=!row.mast?'The top of the mast folds. The carrier tone cuts off.':
   row.mast<shield?'Return fire clips a brace. The mast shudders, still transmitting.':
   !counter.ok?'The return volley passes over the wires.':'The support holds under the return fire.'
  return attack+' '+reply+(counter.comp?(row.gun?' A coil burns out inside the gun.':' The gun burns itself out.'):'')
 }
 function field(s){
  const f=s.yard
  if(!f)return null
  const actor=f.finished?null:!f.call?seats[1]:seats[f.log.length]
  return {...f,actor,beat:yardBeat(s),choices:f.finished||!f.call?[]:options(s),
    destination:s.delivery.choice===2?'Both settlements':s.delivery.creek?'Dry Creek':'Nightjar',
    ending:f.finished?response(s):null}
 }
 function attack(target,crit,diff){
  const dice=[die(20),die(20)]
  const hits=dice.reduce((n,d)=>n+score(d,target,crit),0)
  return {dice,hits,target,crit,diff,ok:hits>=diff,comp:dice.includes(20)}
 }
 function command(s,who,b,demo){
  const f=s.yard
  check(f&&!f.finished&&b.revision===f.version,'Review the latest move first.')
  const actor=field(s).actor
  check(demo||who===actor,'Wait for your turn in the yard.')
  check(Number.isInteger(b.choice),'Choose a move.')
  if(!f.call){
   check(b.op==='backing','Choose who to call first.')
   const person=contacts(s)[b.choice]
   check(b.choice===3||person?.ok,'That contact is unavailable.')
   f.call=person||{key:'crew',name:'Your crew',job:'No call',line:'You stack the empty crates around the mast. It’s one more layer between the gun and the only radio for miles.'}
   if(f.call.key==='nix')f.armor=0
   if(f.call.key==='ruth')f.ammo+=2
   if(f.call.key==='mae'||f.call.key==='crew'){f.mast+=f.call.key==='mae'?3:1;f.maxMast=f.mast}
  }else{
   const move=options(s)[b.choice]
   check(b.op==='strike'&&move?.available,'Check the ammunition and choose an available move.')
   const roll=attack(move.target,move.double,move.difficulty)
   const prior=f.gun,shield=f.mast
   f.ammo-=move.ammo
   if(roll.ok){
    if(!move.cd)f.gun=0
    else{
     roll.damage=damage(move.cd,f.armor,die,'torso')
     f.gun=Math.max(0,f.gun-roll.damage.total)
    }
   }
   let counter=null
   if(f.gun){
    counter=attack(13,1,1)
    if(counter.ok){
     counter.damage=damage(4+Number(roll.comp),0,die,'torso')
     f.mast=Math.max(0,f.mast-counter.damage.total)
    }
    if(counter.comp)f.gun=Math.max(0,f.gun-1)
   }
   f.log.push({actor,move,roll,counter,prior,shield,gun:f.gun,mast:f.mast,ammo:f.ammo})
   f.finished=!f.gun||!f.mast||f.log.length===2
   if(f.finished)s.ending=s.delivery
  }
  f.version++
 }
 return {roster,train,voice,contacts,start,field,command}
}
export function makeSession({seats,scenes,check,score,combine,die,randomId,saved}){
 const story=lastMile({seats,score,damage,check,die})
 const partner=who=>seats.find(k=>k!==who)
 const promises=[
  'You promised Ruth, the Dry Creek midwife, one case for the families cut off by the flood.',
  'Your little brother Kit is in the Nightjar ward. Make sure the clinic keeps a case.'
 ]
 const cases=n=>n+(n===1?' case':' cases')
 function fresh(lead,prior){
  const previous=prior&&!prior.before?prior.result:null
  return {id:randomId(),lead,plans:{},sent:{},round:(prior?.round||0)+1,result:null,
   before:previous?{...previous.outcome,ap:previous.gain}:null,
   jobs:previous?{...prior.jobs}:{},votes:{},revision:0,delivery:null,yard:null,ending:null}
 }
 let duo=saved??fresh(seats[0])
 const demos=new Map()
 function get(who,demo){
  check(seats.includes(who),'Join a player first.')
  if(!demo)return duo
  if(!demos.has(who))demos.set(who,fresh(who))
  return demos.get(who)
 }
 function opening(before){
  if(!before)return 'The bridge folds at the middle. Through the dust, the driver of the medicine truck can still see the far end. It looks like a road. On the shoulder, a wounded Jackal rider named Nix waves both arms. A brass badge strikes the guardrail. Two quick taps, then a third after a long pause. Three cases of fever medicine ride in the back.'
  const arrival=before.truck?'The truck rattles to a stop at Nightjar.':'By the time you reach Nightjar on foot, the handles have cut grooves in your palms.'
  const inventory=before.toll?'Mae counts '+cases(before.cargo)+'. “What did the toll cost you?”':before.path==='Cable ferry'?'Mae takes '+cases(before.cargo)+' off your hands and checks the wet seals.':'Mae counts '+cases(before.cargo)+' on the clinic steps.'
  const ward=before.nix?'Nix taps twice on the service intercom, waits, then taps again. A bolt shifts. “I can draw their patrol off. That’ll make us square.”':'A Jackal jacket hangs beside a child’s coat.'
  return arrival+' '+inventory+' '+ward+' Kit shivers under a blanket. Meltwater drips out of the cooler.'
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
   'Two amber lamps blink through the dust. The truck swings onto the service road with all three cases. Up at the toll post, a bell rings.',
   'The driver edges through the quarry on your directions. Three cases thump against the tailgate as the truck climbs out.',
   'The ferry cable sags under two cases. The third stays on the bank, its red cross getting smaller with every turn of the winch.'
  ][route])
  else story.push((ferry?'The winch seizes halfway across.':'The driver stops inches from the drop.')+
   (rescue?' On foot, you can manage Nix and one case.':' The cooler holds. You get two cases across on foot.'))
  if(r.comp)story.push(route===0?'A blown fuse leaves a beacon burning over your trail.':'A burst of static gives the Jackals your position.')
  if(alert)story.push(rescue?'Nix holds up a brass badge. The Jackals wave you through, then fall in behind you.':'A Jackal lifts one case off the stack and raises the barrier. “Have a safe trip.”')
  else story.push(rescue?'A sleeping lookout stirs. Nix holds a breath until you’re past.':'The lookout sleeps through it. Nix is still on the far bank.')
  const trace=alert?(rescue?'Patrol alerted · Nix waived the toll':'Jackals took 1 case'):'No patrol alerted'
  return {truck,cargo,nix:rescue,alert,toll,path,trace,story:story.join(' ')}
 }
 function clinic(before,r,call,scrub,knock){
  if(knock){
   const patrol=!r.ok||!!r.comp
   const story='Two taps. A long pause. On the third, a porter opens the service door. The cases go straight into the cold room. The register stays silent. '+
    (patrol?(r.ok?'The return buzzer sticks. The patrol doubles back before Nix reaches the turnoff.':'The intercom squeals. The patrol sees Nix break for the road and turns into the yard.'):
     before.alert?'The tail lights follow Nix toward the old bridge. The patrol loses you at the fork.':
      'Nix takes the long road around Nightjar. The patrol never looks down the service lane.')
   return {...before,lost:0,exposed:false,diversion:true,trace:patrol?'Favor spent · Patrol alerted':'Favor spent · Clear yard',
    bridgeTrace:before.trace,patrol,path:'Bridge code',bridge:before.path,story}
  }
  const exposed=call&&!scrub
  const lost=!r.ok&&scrub&&before.cargo>1?1:0
  const cargo=before.cargo-lost
  const story=[]
  story.push(r.ok?(call?'Mae answers on the first ring. The bolt slides back before the line goes quiet.':'The compressor kicks twice. A white line of frost creeps along the pipe.') :
   (lost?'Meltwater pools around Mae’s boots. One case has gone warm. She draws a black X on the lid.':scrub?'Mae opens the last case just in time. The night shift works through breakfast.':'The spare ice holds until Mae gets there. She checks every seal. Every dose made it.'))
  if(call)story.push(scrub?'The register reads out bed numbers. The names stay off the air.':'A Jackal lookout reads the patients’ names back to you, one by one.')
  else if(r.ok)story.push(scrub?'The register is clean. No names went out.':'Fresh ice keeps the doses cold while the room chills.')
  if(r.comp)story.push('The siren brings a patrol to the gate. The night courier wants two checkpoints now.')
  const trace=exposed?'Register broadcast':'Names protected'
  return {...before,cargo,lost,exposed,trace,bridgeTrace:before.trace,patrol:before.alert||!!r.comp,
   path:call?'Radio call':'Cold room',bridge:before.path,story:story.join(' ')}
 }
 function finish(scene,extra){
  const first=scene.lead,second=partner(first)
  const moves=scenes[scene.before?1:0].moves
  const route=scene.plans[first],support=scene.plans[second]
  const action=story.train(scene,first,moves[0][route]),aid=story.train(scene,second,moves[1][support])
  const dice=Array.from({length:2+extra},()=>die(20))
  const points=dice.map(face=>score(face,action.target,action.double))
  const hit=die(20)
  const r=combine({dice,target:action.target,hits:points.reduce((a,b)=>a+b,0),comp:dice.filter(f=>f===20).length},
   {...aid,face:hit,hits:score(hit,aid.target,aid.double),complications:Number(hit===20)},action.difficulty)
  const outcome=scene.before?clinic(scene.before,r,route===0,support===0,route===2):crossing(r,route,support===0)
  const {story:narration,...facts}=outcome
  return {...r,points,story:narration,outcome:facts,action,aid,spent:extra}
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
   'Ruth rings the school bell at dawn. By the time the first family arrives, she has the doses laid out on a desk. At Nightjar, Mae wipes the delivery time off the board.',
   'The first dose goes to Kit, the next to a Jackal with a bandaged shoulder. Down at Dry Creek, Ruth wakes the fastest runner in town and helps lace his boots.',
   'The courier brings back a school attendance slip. Nine ticks in green pencil. Kit sleeps through the fever. Outside, the Jackals are painting toll signs for '+(r.patrol?'two new checkpoints.':'their new checkpoint.')
  ][choice]
  const echo=r.exposed?' Mae starts packing the ward before the Jackals can use the names they heard.':''
  return {choice,creek,ward,title:['The long road home','A light in the ward','The price of passage'][choice],text:text+echo+(choice===2?'':r.patrol?' Jackal scouts now watch the road.':' The back road is still a secret.')}
 }
 function ballot(scene,who,demo){
  if(!scene.before||!scene.result)return null
  const pick=scene.votes[who]??null,other=scene.votes[partner(who)]??null
  const choices=routes(scene,demo)
  const blocked=choices.length===3?'':scene.result.outcome.cargo<2?'There’s only one case. You can’t split it.':'The courier route needs both clinic tips.'
  const final=scene.ending
  return {choices,blocked,revision:scene.revision,pick,partnerVoted:other!==null,
   other:agreed(scene)?other:null,conflict:!scene.delivery&&agreed(scene),final,
   kept:final?(who===seats[0]?final.creek:final.ward)>0:null}
 }
 function view(who,demo=false){
  const scene=get(who,demo),main=scene.lead===who,other=partner(who),role=main?0:1
  const chapter=scene.before?2:1,content=scenes[chapter-1],team=linked(scene,demo)
  const mine=scene.plans[who]??null,ally=scene.plans[other]??null
  const both=mine!==null&&ally!==null
  const choices=content.moves[role].map(m=>story.train(scene,who,m))
  const crew=story.roster(scene)
  return {id:scene.id,demo,round:scene.round,chapter,title:content.title,opening:opening(scene.before),
   onFoot:scene.before?.truck===false,cargo:scene.before?.cargo??3,ap:scene.before?.ap||0,
   crew,voice:story.voice(scene),contacts:story.contacts(scene),fight:story.field(scene),
   lead:main,clue:content.clues[role],promise:promises[seats.indexOf(who)],tip:content.tips[role],link:content.link+(scene.before?.nix?' Both tips also let the lead use Nix’s knock.':''),
   sent:!!scene.sent[who],signal:demo||scene.sent[other]?content.tips[1-role]:'',linked:team,
   moves:team&&(!scene.before||scene.before.nix)?choices:choices.slice(0,2),mine,partner:ally!==null,both,
   // The private clues and promises never become part of the joint plan.
   joint:both?{action:story.train(scene,scene.lead,content.moves[0][scene.plans[scene.lead]]),
    aid:story.train(scene,partner(scene.lead),content.moves[1][scene.plans[partner(scene.lead)]])}:null,
   aides:demo?content.moves[1].map(m=>story.train(scene,other,m)):undefined,
   replay:!!scene.replay?.[who],partnerReplay:!!scene.replay?.[other],result:scene.result,decision:ballot(scene,who,demo)}
 }
 function run(who,b){
  const demo=b.demo===true,scene=get(who,demo)
  if(b.op==='read')return view(who,demo)
  check(scene.id===b.id,'Practice changed. Open the drill again.')
  if(b.op==='background'||b.op==='reselect'){
   check(!scene.before&&!story.roster(scene).ready,'Your crew is already on the road.')
   if(b.op==='reselect'){
    check(scene.jobs[who]!=null,'Choose a background first.')
    delete scene.jobs[who]
   }else{
    check(scene.jobs[who]==null&&(b.choice===0||b.choice===1),'Choose a background for your own character.')
    scene.jobs[who]=b.choice
    if(demo)scene.jobs[partner(who)]=1-b.choice
   }
   return view(who,demo)
  }
  check(story.roster(scene).ready,'Choose a background for each character first.')
  if(b.op==='backing'||b.op==='strike'){
   story.command(scene,who,b,demo)
  }else if(b.op==='vote'||b.op==='undoVote'){
   const v=ballot(scene,who,demo)
   check(v&&!scene.delivery&&b.revision===v.revision,'Review the latest decision first.')
   if(b.op==='undoVote'){
    check(v.pick!==null&&!v.partnerVoted,'Discuss the two votes together.')
    delete scene.votes[who]
   }else{
    check(Number.isInteger(b.choice)&&!!v.choices[b.choice]&&(v.pick===null||v.conflict&&v.pick!==b.choice),'Choose a different destination.')
    scene.votes[who]=b.choice
    if(demo)scene.votes[partner(who)]=b.choice
    if(agreed(scene)){
     scene.revision++
     if(scene.votes[partner(who)]===b.choice){
      scene.delivery=end(scene.result.outcome,b.choice)
      story.start(scene)
     }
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
 return {run,view,snapshot:()=>structuredClone(duo)}
}
export function practice(die=n=>randomInt(1,n+1)){
 return makeSession({seats,scenes,check,score,combine,die,randomId:randomUUID})
}
