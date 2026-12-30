// Last Bus Out. All decisions and outcomes belong to the saved table.
// Never initialize from a view, a transcript, or a model's suggested update.
import {randomUUID} from 'node:crypto'
import {check,log,seats,skills} from './game.mjs'
import {places} from './ui4/valley.mjs'
import {reach} from './space112.mjs'
import {layout} from './interior.mjs'
import {board} from './threads.mjs'
import {castView} from './social84.mjs'
import {treaty} from './frontier84.mjs'
import {curtain} from './curtain130.mjs'
const original=g=>!!(g.duo&&g.table?.id==='original'&&!g.table.adventure&&!g.paths&&!g.soloSeat)
const active=g=>original(g)&&g.duo.bus&&!g.duo.bus.end
const route='Last Bus Out'
const open='A bus that ran empty for two centuries has printed two tickets in your names. Twenty other seats are already sold. The valley has room for twenty-two on the last run before the dust front. Three towns have sent forty-six names.'
const start={key:'start',title:'Tune in together',text:'Begin a new story inside Dead Air. You keep your location, sheets and other quests. Two rival plans start ticking once you reach the dispatch roll at Switchyard.'}
const ops={
 roll:{where:'home',title:'Two tickets',intro:'At the old dispatch window a mechanical reader stamps tomorrow’s date on yesterday’s tickets. The ribbon will shred on the next jam.',
  moves:[['Repair','I repair the yellow route reader.'],['Science','I hack the yellow route reader.']],base:1,
  stakes:'Recover the passenger carbon before it shreds. On a miss, only the stop list survives.',
  win:'The carbon survives. Every reserved seat bears the same serial number. A spare authorization strip comes away with it.',
  miss:'The teeth eat the carbon. A metal stop list survives under the rollers. A service punch points to Iron Well.'},
 clinic:{where:'camp',title:'Paper patients',intro:'A clinic printer has given the same bed number to twelve patients. A duplicate manifest would prove they are twelve different people.',
  moves:[['Science','I hack the blue triage kiosk.'],['Medicine','I match the blue triage charts.']],base:2,side:true,
  stakes:'Save twelve individual records. On a miss, the clinic gets a single group permit.',
  win:'Twelve separate wristbands come off the spool. One bears the coordinates of a stop erased from the map.',
  miss:'One GROUP permit drops out. Somebody has written twelve names on the back in tiny pencil.'},
 stop:{where:'salt',title:'The ghost stop',intro:'Tire tracks vanish into the salt. A painted school crossing stands a mile from any house. One hand has rubbed the paint clean at child height.',
  moves:[['Survival','I track the school bus ruts.'],['Repair','I repair the ghost stop meter.']],base:2,side:true,
  stakes:'Find the families’ private stop code. On a miss, the only pickup is at the toll gate.',
  win:'The families have been marking the old bus stop with numbered stones. Their code also opens the driver’s half of the clinic register.',
  miss:'Salt has welded the numbers together. A toll gate receipt is the only address that still works.'},
 pump:{where:'well',title:'The price of a seat',intro:'The pump governor feeds the bus charger. Its brass plate promises uninterrupted service to all essential personnel. Someone scratched out “all”.',
  moves:[['Repair','I repair the bus governor.'],['Science','I bypass the bus governor.']],base:2,
  stakes:'Keep the filters running during the charge. On a miss, the pumps must skip a shift (Pump Union −1).',
  win:'The charger hums in time with the pumps. The night shift can keep the filters wet while the bus runs.',
  miss:'The emergency circuit charges the bus at the expense of one filtration shift. Iron Well posts a ration notice.'},
 aerial:{where:'relay',title:'One clean channel',intro:'A transit antenna has its own battery on the slope below Relay Nine. It can reach the depot without touching the tower transmitter.',
  moves:[['Repair','I align the transit antenna.'],['Science','I decode the transit beacon.']],base:2,
  stakes:'Clear the two-way channel. On a miss, only one dispatch order can get through.',
  win:'Two coils answer. For the first time the bus can take a return order instead of dying at the terminus.',
  miss:'One coil goes dark. The bus will accept a single route before it locks its brakes.'}
}
const actors=[
 {name:'Ada Pike',faction:'Pump Union',task:'clinic',goal:'Keep the filtration crew on shift, even if the sick lose their seats.',hours:6,rounds:3,
  line:'“Lose those pump hands and in two days your clinic is handing out sand.”',plan:'Reserve the clinic seats for pump staff.',
  block:'The nurses pin twelve wristbands to the board. The union withdraws its blanket reservation.',
  take:'The union stamps CREW on the clinic block. The Lanterns walk out of the water council.',pair:['Lanterns','Pump Union']},
 {name:'Jory Flint',faction:'Cutters',task:'stop',goal:'Get the overlooked salt families aboard and own every fare after that.',hours:12,rounds:6,
  line:'“They called that stop empty. I know the names of every kid out there. I also know what a ticket’s worth.”',plan:'Seize the only pickup point on the flats.',
  block:'The families send their own stop code. The toll crew has lost its monopoly.',
  take:'A chain goes up on the flats. The Cutters demand a fare from every depot family.',pair:['Cutters','Residents']}
]
const choose=(key,title,text,rep=[],pact=[])=>({key,title,text,rep,pact})
const compacts={
 crew:choose('crew','The water contract','Reserve the front bench for pump hands. Pike’s office sets the timetable.',[['Pump Union',1],['Lanterns',-1]],[['Pump Union','Residents','Allied'],['Cutters','Pump Union','Hostile']]),
 road:choose('road','The road contract','Give the flats a guaranteed stop. The toll crew gets a seat on the clinic board.',[['Cutters',1],['Pump Union',-1]],[['Cutters','Lanterns','Truce'],['Residents','Pump Union','Hostile']]),
 public:choose('public','One rider, one vote','Send both manifests to the depot. The clinic and the yard take joint control of dispatch.',[['Residents',1],['Lanterns',1]],[['Lanterns','Residents','Allied'],['Cutters','Residents','Truce'],['Lanterns','Pump Union','Truce']])
}
const endings={
 water:choose('water','The night shift','Run to Iron Well. Water keeps moving but the clinic waits for stretchers.',[['Pump Union',1],['Lanterns',-1]],[['Pump Union','Residents','Allied'],['Lanterns','Pump Union','Hostile']]),
 mercy:choose('mercy','A white flag','Collect the clinic first. The outer farms pay for the lost shift in ration days.',[['Lanterns',1],['Pump Union',-1]],[['Lanterns','Residents','Allied'],['Lanterns','Pump Union','Hostile']]),
 flats:choose('flats','The long detour','Send the bus across the salt. The forgotten stop gets a ride and the depot loses its last working charger.',[['Cutters',1],['Residents',-1]],[['Residents','Cutters','Truce'],['Cutters','Pump Union','Hostile']]),
 circle:choose('circle','The return ticket','Run a shared circuit through all three stops. Each settlement must give up a generator shift to keep it going.',[['Residents',1],['Cutters',-1]],[['Lanterns','Pump Union','Allied'],['Cutters','Residents','Truce'],['Lanterns','Residents','Allied']])
}
const chapters=['I · Two tickets','II · The waiting list','III · The vote','IV · One clean channel','V · Last call','Epilogue']
const phase=x=>x.end?5:x.jobs.aerial?4:x.pact?3:x.jobs.pump?2:x.jobs.roll?1:0
const available=x=>!x||x.end?[]:!x.jobs.roll?['roll']:x.pact?(x.jobs.aerial?[]:['aerial']):['pump','clinic','stop'].filter(k=>!x.jobs[k])
const seatCard=(p,k)=>{
 const s=(p.origin+' '+(p.background||'')).toLowerCase()
 const [title,dilemma,protect,share]=
 /brotherhood|initiate|paladin|military|soldier/.test(s)?
 ['Chain of custody','The dispatch plate carries a military recovery stamp. An initiate could turn in a clean log or leave the civilian overrides in place.','File the plate under guard','Teach the depot the override']:
 /medic|doctor|nurse|clinic/.test(s)?
 ['First, do no harm','The charts have two margins. One lists prognosis. The other lists who can get someone home.','Keep the charts sealed','Train volunteer orderlies']:
 /synth|robot|protectron|handy|machine/.test(s)?
 ['Passenger or freight','The manifest lists machines as spare parts. A technician can certify them or strike the category entirely.','Keep a service ledger','Give every voice a seat']:
 /vault|engineer|scientist|technician/.test(s)?
 ['Outside the hatch','The depot manual provides one master key. It says nothing about copies.','Secure the master key','Print a key for each stop']:
 /ghoul|atom|mutant/.test(s)?
 ['Clean bill of health','A scanner calls some passengers contamination. You can blind it or publish the rejection list.','Cover the scanner','Expose the exclusions']:
 /alone|family|parents|practical|survivor|wasteland/.test(s)?
 ['Leave a trail','You know why families keep their camps off road maps. A driver needs a trail. So does a raider.','Keep the family route private','Mark a public pickup trail']:
 ['Two fares','The return stub has space for one name. The back has space for a whole neighborhood.','Save a seat for home','Start a waiting list']
 return {who:k,name:p.name,origin:p.origin,title,dilemma,choices:[{key:'keep',title:protect,text:'Put safety first. Reduce the governor test difficulty by one.'},{key:'share',title:share,text:'Trust the neighbors. Reduce a side job’s difficulty by one.'}]}
}
const other=k=>k==='Seat1'?'Seat2':'Seat1'
const source='Dustwave house rule'
const normalize=t=>String(t||'').trim().toLowerCase().replace(/^(?:i |i'll |i will )/,'').replace(/[.!]$/,'').replace(/\bthe /g,'').trim()
function benefits(g,x,key){
 const {jobs:j,paths}=x
 const kept=seats.some(k=>paths[k]?.key==='keep'),shared=seats.some(k=>paths[k]?.key==='share')
 const marks=[]
 if(ops[key].side){
  if(shared)marks.push('public access')
  if(j[key==='clinic'?'stop':'clinic']?.success)marks.push('linked manifest')
  if(key==='clinic'&&g.duo.dial?.ending==='pool')marks.push('Minute relief fund')
  if(key==='stop'&&board(g).quests.some(q=>q.name==='A Fare for Two'&&q.status==='completed'))marks.push('tram passengers')
 }
 if(key==='pump'){
  if(kept)marks.push('protected records')
  if(j.roll?.success)marks.push('authorization strip')
 }
 if(key==='aerial'&&(j.pump?.success||x.pact==='public'))marks.push('spare power')
 return marks
}
function rule(g,x,key,skill){
 const m=ops[key],marks=benefits(g,x,key)
 return {skill,attr:skills[skill],source,reason:route+' · '+m.title,difficulty:Math.max(1,m.base-Number(!!marks.length)),modifier:marks.length?'D−1 · '+marks.join(' / '):'',stakes:m.stakes}
}
function match(g,x,text){
 const s=normalize(text)
 for(const key of available(x)){
  const m=ops[key],move=m.moves.find(([,t])=>normalize(t)===s)
  if(move)return {key,where:m.where,title:m.title,skill:move[0]}
 }
}
export function busTest(g,text){
 if(!active(g))return
 const x=g.duo.bus,m=match(g,x,text)
 if(m&&m.where===g.world.place)return rule(g,x,m.key,m.skill)
}
export function busReady(g,who,text){
 if(!active(g))return
 const d=g.duo,x=d.bus,k=other(who)
 const task=match(g,x,text)
 if(!task)return
 check(task.where===g.world.place,'Travel to '+places[task.where].name+' before this objective.')
 check(!g.world.road,'Finish the road encounter first.')
 check(!d.plans[k]||match(g,x,d.sequences?.[k]?.focus??d.plans[k])?.key!==task.key,'Choose one lead for this objective. Your partner can use Assist.')
}
function resolved(g,j){
 if(!active(g)||j?.reason!=='checks')return
 for(const r of j.results||[]){
  const raw=j.sequences?.[r.player]?.focus??j.actions?.[r.player]
  const t=match(g,g.duo.bus,raw)
  if(!t||t.where!==g.world.place||t.skill!==r.skill||r.source!==source||r.reason!==route+' · '+t.title)continue
  const m=ops[t.key]
  let text=r.success?m.win:m.miss
  if(t.key==='pump'){
   const cleared=board(g).quests.some(q=>q.name.toLowerCase()==='shut down relay nine'&&q.status==='completed')
   text+=cleared?' A carbon stub dated before the Relay Nine shutdown names the source. An old safety program copied both of your call signs into the drivers’ register. The tower can stay silent.':' The charger feeds out two driver stubs. A civil defense program promoted the first two voices on its line to emergency drivers. That was you.'
  }
  return {key:t.key,who:r.player,success:!!r.success,title:t.title,text,cost:r.acceptedCost}
 }
}
function report(g,x,by,line){
 const w=g.world
 x.wire.push({by,line,round:g.duo.round,hour:w.hour})
 w.radio=[{hour:w.hour,source:route,text:by+' · '+line},...w.radio].slice(0,25)
 log(g,route,by+' · '+line,'event')
}
function diplomacy(g,c,why){
 const w=g.world,round=g.duo.round
 for(const [f,step] of c.rep||[]){
  const faction=w.factions[f]
  faction.rep=Math.min(5,Math.max(-5,faction.rep+step))
  ;(w.standing??=[]).push({name:f,rep:faction.rep,round,quote:why})
 }
 for(const [a,b,stance] of c.pact||[]){
  if(treaty(w,a,b)===stance)continue
  ;(w.treaties??=[]).push({pair:[a,b].sort().join(' / '),stance,quote:why,round,hour:w.hour})
 }
}
const gone=(g,cast,n)=>cast.some(p=>p.name.toLowerCase()===n.name.toLowerCase()&&(p.dead||p.departure))||
 g.duo.battles?.some(b=>b.foes?.some(f=>f.name.toLowerCase()===n.name.toLowerCase()&&f.status==='defeated'))||g.trail?.people?.some(p=>p.name===n.name&&p.status==='dead')||false
function resolvePlan(g,x,i,cast){
 const n=actors[i],timer=x.plans[i]
 if(timer.outcome)return
 if(gone(g,cast,n)){
  timer.outcome='Absent'
  report(g,x,n.faction,n.name+' is out of the running. The office drops the motion.')
  return
 }
 const foiled=!!x.jobs[n.task]?.success
 timer.outcome=foiled?'Blocked':'In force'
 const text=foiled?n.block:n.take
 const stance=foiled?'Truce':'Hostile'
 const pair=n.pair
 if(!(foiled&&treaty(g.world,...pair)==='Allied'))diplomacy(g,{pact:[[...pair,stance]]},text)
 report(g,x,n.name,text)
}
export function busClock(g,after=false){
 if(!active(g))return
 const x=g.duo.bus
 if(!x.plans||x.pact)return
 x.plans.forEach((p,i)=>{
  if(!p.outcome&&(g.world.hour>=p.hour||g.duo.round+Number(after)>=p.round))resolvePlan(g,x,i,castView(g))
 })
}
export function busTurn(g,job){
 if(!active(g)||g.pending||g.enemy)return
 const x=g.duo.bus,r=resolved(g,job)
 if(r){
  x.jobs[r.key]={...r,round:g.duo.round}
  report(g,x,r.title,r.who+' · '+r.text+(r.cost?' '+r.cost:''))
  if(r.key==='roll'){
   x.plans=actors.map(n=>({hour:g.world.hour+n.hours,round:g.duo.round+1+n.rounds}))
   const cast=castView(g)
   for(const n of actors)if(!gone(g,cast,n))report(g,x,n.name,n.line)
   for(const id of ['well','salt'])if(!g.world.discovered.includes(id))g.world.discovered.push(id)
   report(g,x,'Dispatch','Iron Well and the Salt Flats marked on the map. The pump office and the toll crew are filing rival claims.')
  }else if(r.key==='clinic'||r.key==='stop'){
   const i=r.key==='clinic'?0:1,t=x.plans[i],a=actors[i]
   if(!t.outcome&&r.success)resolvePlan(g,x,i,castView(g))
   else if(t.outcome==='In force'&&r.success){
    t.outcome='Contested'
    report(g,x,a.faction,'Late evidence opens an appeal. The posted restriction still stands until a new agreement.')
   }
  }else if(r.key==='pump'&&!r.success){
   diplomacy(g,{rep:[['Pump Union',-1]]},r.text)
  }
 }
 busClock(g,true)
}
const seal=g=>JSON.stringify([g.duo.id,g.world.place,g.world.hour,g.world.seconds||0,g.log.length,...seats.map(k=>[g.players[k].name,g.players[k].origin])])
const pending=g=>g.duo.busVote?.seal===seal(g)?g.duo.busVote:null
function lock(g){
 const d=g.duo,w=g.world
 if(g.pending||g.enemy||d.job||d.queue.length||d.decision||Object.keys(d.plans).length)return 'Finish the current turn first.'
 if(Object.keys(g.offers).length||w.road)return 'Finish the trade or road encounter first.'
 if(seats.some(k=>!g.players[k].hp||g.players[k].dying))return 'Both players need to be able to act.'
 const f=d.fieldProposal
 if(f&&f.turn===d.id&&f.place===w.place&&f.hour===w.hour&&f.seconds===(w.seconds||0)&&f.entry===g.log.length)return 'Close your field kit proposal first.'
 const at=layout(g).at
 if(reach(g,'Seat1','Seat2')?.apart||at.Seat1&&at.Seat2&&at.Seat1!==at.Seat2)return 'Regroup in the same room for shared decisions.'
 return ''
}
// Preview any unsettled claims too. A contract can supersede a claim on the same pair.
function settlement(g,x,c){
 const cast=castView(g),pairs=new Map()
 x.plans.forEach((p,i)=>{
  const a=actors[i]
  if(!p.outcome&&!gone(g,cast,a))pairs.set([...a.pair].sort().join('/'),[...a.pair,x.jobs[a.task]?.success?'Truce':'Hostile'])
 })
 for(const t of c.pact)pairs.set(t.slice(0,2).sort().join('/'),t)
 return {...c,pact:[...pairs.values()]}
}
function enabledChoices(g,x){
 if(!x)return [start]
 const n=phase(x)
 if(n===2&&seats.every(k=>x.paths[k])){
  const result=[compacts.crew,compacts.road]
  if(x.jobs.clinic?.success&&x.jobs.stop?.success)result.push(compacts.public)
  return result.map(c=>settlement(g,x,c))
 }
 if(n!==4||!seats.every(k=>x.legacies[k]))return []
 const result=[endings.water,endings.mercy,endings.flats]
 if(x.pact==='public'&&x.jobs.aerial.success)result.push(endings.circle)
 return result
}
function reason(g,x){
 if(!x)return 'Start whenever you are both ready. The emergency bus loop is independent of Relay Nine.'
 if(x.end)return 'The account is closed. Continue exploring Dead Air whenever you like.'
 if(!x.jobs.roll)return g.world.place==='home'?'Choose how to get the passenger list. One player leads the test.':'Visit Switchyard. Look for the mechanical reader at the dispatch window.'
 if(!x.jobs.pump)return (seats.every(k=>x.paths[k])?'':'Choose a personal commitment. ')+'Reach Iron Well for the charge. Side jobs stay open until you sign a contract.'
 if(!x.pact){
  const left=seats.filter(k=>!x.paths[k])
  if(left.length)return 'Still to choose a personal commitment · '+left.join(' and ')+'.'
  return 'Meet at Switchyard to sign a contract. Proving both side cases opens a public vote. Signing closes the remaining jobs and settles both rivals’ claims.'
 }
 if(!x.jobs.aerial)return 'Visit the independent transit antenna at Relay Nine. A two-way signal plus a public vote could put a return journey within reach.'
 const stubs=seats.filter(k=>!x.legacies[k])
 if(stubs.length)return 'Use the last ticket stubs to settle your personal stories · '+stubs.join(' and ')+'. Then meet at Switchyard.'
 return 'Return to Switchyard. Both of you must agree where the bus goes. This closes the storyline and records the epilogue. Free play continues.'
}
function rivals(g,x){
 if(!x.plans||x.end)return []
 const cast=castView(g)
 return actors.map((n,i)=>{
  const p=x.plans[i]
  return {name:n.name,goal:n.goal,plan:n.plan,stop:ops[n.task].title,faction:n.faction,absent:gone(g,cast,n),outcome:p.outcome,hours:Math.max(0,p.hour-g.world.hour),rounds:Math.max(0,p.round-g.duo.round)}
 })
}
function activeLinks(g,x){
 const links=[]
 if(g.duo.dial?.ending==='pool')links.push('The Missing Minute relief fund backs the clinic.')
 if(board(g).quests.some(q=>q.name==='A Fare for Two'&&q.status==='completed'))links.push('A Fare for Two left a passenger list for the flats.')
 if(x.jobs.stop?.success||x.jobs.clinic?.success)links.push('A recovered manifest helps trace the other stop.')
 return links
}
function personal(g,k,x){
 const earlier=x.paths[k],p=g.players[k]
 if(!earlier){
  const card=seatCard(p,k)
  if(x.jobs.pump)card.choices[0].text='Keep the records protected. The governor test is already settled.'
  if(x.jobs.clinic&&x.jobs.stop)card.choices[1].text='Share the evidence with the neighbors. Both side jobs are already settled.'
  return card
 }
 if(!x.jobs.aerial||x.legacies[k])return
 const keep=earlier.key==='keep'
 return {who:k,name:p.name,title:earlier.title,dilemma:earlier.name+' chose “'+earlier.choice+'”. Now the last two ticket stubs are on the table. What will you do with yours?',
  choices:[{key:'stand',title:keep?'Keep a reserved place':'Give the stop a vote',text:keep?'The safe list goes to the pump crew. Pump Union +1.':'The clinic gets a permanent seat at the yard. Lanterns +1.'},
   {key:'change',title:keep?'Release the reservation':'Protect the unlisted',text:'Entrust the stub to families at Switchyard. Residents +1.'}]}
}
export function busView(g,who){
 if(!original(g))return
 const x=g.duo.bus,p=pending(g),blocked=lock(g)
 const final=x?.end
 const vote=p&&{by:p.by,id:p.id,key:p.key}
 const common={title:route,open,objective:reason(g,x),lock:blocked,vote,here:places[g.world.place]?.name,
  choices:enabledChoices(g,x),shared:!x||g.world.place==='home'}
 if(!x)return {...common,chapter:'Main story',started:false}
 const n=phase(x)
 const tasks=available(x).map(key=>{
  const m=ops[key]
  return {key,title:m.title,side:m.side,where:places[m.where].name,here:m.where===g.world.place,intro:m.intro,
   moves:m.moves.map(([skill,text])=>({...rule(g,x,key,skill),text}))}
 })
 return {...common,started:true,phase:n,chapter:chapters[n],jobs:Object.values(x.jobs),tasks,
  paths:x.paths,legacies:x.legacies,links:n>0&&n<3?activeLinks(g,x):[],wire:x.wire,
  personal:n>0&&!final?personal(g,who,x):undefined,rivals:rivals(g,x),contract:x.pact&&compacts[x.pact].title,
  ending:final&&endings[final].title,slides:x.slides}
}
function agree(g,x,c){
 const d=g.duo
 if(!x){
  x=d.bus={jobs:{},paths:{},legacies:{},wire:[],started:d.round}
  report(g,x,'Dispatch',open+' The first stub says SWITCHYARD. The other says NO REFUNDS AFTER THE END OF THE WORLD.')
  return
 }
 const cast=castView(g)
 if(!x.pact){
  for(let i=0;i<actors.length;i++)resolvePlan(g,x,i,cast)
  x.pact=c.key
  diplomacy(g,c,c.title+' · '+c.text)
  report(g,x,c.title,c.text)
  for(const [i,a] of actors.entries()){
   if(gone(g,cast,a))continue
   const backed=c.key===(i?'road':'crew')
   const line=i?(backed?'“Get the kids on first. We can argue about my cut on the way.”':'“When you see the stones out there, remember somebody set each one by hand.”'):
    (backed?'“I’ll put the kettle on. When you hear it whistle, thank a pump hand.”':'“I hope you can drink a ballot.”')
   report(g,x,a.name,line)
  }
  return
 }
 x.end=c.key
 diplomacy(g,c,c.title+' · '+c.text)
 report(g,x,'Last call',c.title+' · '+c.text)
 x.slides=curtain(g,x,c,compacts[x.pact],cast,actors)
 log(g,route,'The last ticket has been punched. Read or play the epilogue in Data → Last Bus Out. Dead Air continues.','event')
}
export function busAction(g,who,b){
 check(original(g)&&seats.includes(who)&&b.tableId===g.table.id&&b.roundId===g.duo.id,'Reopen Last Bus Out in the shared valley.')
 const d=g.duo,x=d.bus,v=busView(g,who)
 check(!v.lock,v.lock)
 check(!x?.end,'The last bus has departed.')
 const vote=v.vote
 if(b.op==='cancel'||b.op==='agree'){
  check(vote&&vote.id===b.id,'That proposal has expired.')
  if(b.op==='agree'){
   check(who!==vote.by,'Your partner must confirm this decision.')
   const c=v.choices.find(o=>o.key===vote.key)
   check(c&&v.shared,'Reopen the decision at the right location.')
   agree(g,x,c)
  }else log(g,who,'Closed the bus proposal. The route is unchanged.','event')
  delete d.busVote
  return
 }
 check(!vote,'Close the previous proposal first.')
 if(b.op==='personal'){
  const a=v.personal,o=a?.choices.find(t=>t.key===b.key)
  check(o,'That personal choice is no longer available.')
  const prior=x.paths[who]
  if(!prior)x.paths[who]={key:o.key,choice:o.title,name:a.name,title:a.title,origin:a.origin}
  else{
   const f=b.key==='change'?'Residents':prior.key==='keep'?'Pump Union':'Lanterns'
   x.legacies[who]={key:b.key,choice:o.title,name:a.name,faction:f}
   diplomacy(g,{rep:[[f,1]]},a.name+' · '+o.title)
  }
  return report(g,x,a.name,a.title+' · '+o.title+'.')
 }
 const c=v.choices.find(o=>o.key===b.key)
 check(b.op==='propose'&&c&&v.shared,'Choose an available decision at the right location.')
 d.busVote={by:who,key:c.key,id:randomUUID(),seal:seal(g)}
}
export function busBrief(g,job=g.duo?.job){
 if(!original(g)||!g.duo.bus)return
 const x=g.duo.bus
 const result=resolved(g,job)
 if(x.end)return {title:route,closed:true,final:x.slides[0].text,contract:compacts[x.pact].title}
 const here=available(x).find(k=>ops[k].where===g.world.place)
 return {title:route,chapter:chapters[phase(x)],premise:'A separate transit loop has 22 seats for 46 names. Never change Relay Nine to operate it.',
  local:here?ops[here].intro:undefined,goal:reason(g,x),contract:x.pact&&compacts[x.pact].title,
  last:Object.values(x.jobs).at(-1)?.text,dispatch:x.wire.at(-1),paths:Object.values(x.paths).map(p=>[p.name,p.choice]),
  rivals:rivals(g,x).filter(n=>!n.absent).map(n=>[n.name,n.faction,n.goal,n.outcome||n.plan]),result}
}
export const busRules='Last Bus Out is optional and already tracked. Use lastBus only when relevant to the actions. It never moves, speaks or chooses for players. The dispatchers are remote radio voices, not present targets. Keep every test result exactly as supplied, including failed consequences. No extra check, new quest record, automatic standing changes, items, expenses or duplicated rewards for it. Never decide a commitment, contract or departure in narration. A closed route remains history. Never reopen it.'

