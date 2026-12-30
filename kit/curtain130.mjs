// The last dispatch is a public snapshot, written once. No private messages,
// model notes, future rolls or guessed deaths enter the passenger register.
import {identityOf} from './chronicle.mjs'
import {seats} from './game.mjs'
import {places} from './ui4/valley.mjs'
import {treaty} from './frontier84.mjs'
const stories={
 water:['At dawn a line of pump hands climbed aboard in wet boots. The taps came on before the breakfast whistle. Outside the clinic, twelve empty cups lined a windowsill. Somebody had filled every one.','The union kept the pumps staffed. The clinic still had to carry its patients out by hand.'],
 mercy:['They took the seats out with a tire iron. The first stretcher slid all the way to the back, right under a sign that read NO LYING DOWN. For once, nobody enforced it.','The clinic got its convoy. A dry furrow on the outer farms marked the price.'],
 flats:['The driver counted stones until a little hand waved from a ditch. The last names on the list were the first into the bus. The depot charger gave out just as the tail lights dipped below the salt.','The flats finally made the timetable. The depot had to find another charger.'],
 circle:['They watched the red tail lights die in the dust. An hour later, two white lights appeared on the same road. For the first time in two hundred years someone at Switchyard got to say, “Here it comes again.”','Three towns shared a route. Each paid for the next trip with a dark shift at its generator.']
}
const personal={
 'Chain of custody':['A serial number went into a locked strongbox.','Copies of the override outlasted the ink on the original plate.'],
 'First, do no harm':['The sealed charts stayed in the clinic.','Volunteer orderlies learned to make a splint from a bus map.'],
 'Passenger or freight':['The service ledger kept a place for a machine with a name.','The fare box learned to accept a synthesized voice.'],
 'Outside the hatch':['One master key kept its place on the hook.','Copies of the key traveled farther than the bus.'],
 'Clean bill of health':['A folded rag kept the scanner blind.','Somebody pinned the rejection list over a poster about equal treatment.'],
 'Leave a trail':['The family tracks ended at a blank square on the official map.','The little white marks along the trail brought strangers to the stop.'],
 'Two fares':['One place on the ticket stayed reserved for home.','The names on the back of a ticket filled an entire notice board.']
}
const detail=(g,n)=>{
 const a=n.name
 if(n.dead)return 'The dispatch clerk crossed out '+a+'’s name. There was no return fare.'
 if(n.departure)return a+' had already left the party. No forwarding address came with the last dispatch.'
 const bond=seats.find(k=>n.scores[k]?.bond)
 const close=seats.find(k=>n.scores[k]?.trust>=60)
 const distant=seats.find(k=>n.scores[k]?.trust<40)
 const contact=k=>g.players[k].name
 const promise=n.promises?.[0]
 const note=promise?' The record for “'+promise[0]+'” read '+promise[1]+'.':''
 const work=n.mission?.step===3?' The job called “'+n.mission.title+'” was done.':''
 let text
 if(n.accompanying)text=a+' was still on the road with the pair when the bus pulled out.'
 else if(bond)text=a+' had a place in '+contact(bond)+'’s story. The last entry in the ledger reads “'+n.scores[bond].bond+'”.'
 else if(distant)text=a+' kept a careful distance from '+contact(distant)+'. Their last business left a mark.'
 else if(close)text=a+' counted '+contact(close)+' among the few people worth trusting on that road.'
 else if(n.role&&n.origin==='Valley')text=a+'’s entry survived in the local directory'+(n.where?' at '+n.where:'')+'. Beside the name, the clerk penciled in “'+n.role.split(' · ')[0]+'”.'
 else text='The last trace of '+a+(n.where?' led to '+n.where:' was a name in the dispatch book')+'. No later report confirmed where '+a+' went.'
 return text+work+note
}
export function curtain(g,x,c,compact,cast,actors){
 const rows=[]
 const add=(title,text,kind='Valley')=>rows.push({title,text,kind})
 const [opening,close]=stories[c.key]
 add(c.title,opening+' '+close,'Final transmission')
 for(const k of seats){
  const p=x.paths[k],legacy=x.legacies[k],lines=personal[p.title]
  const first=lines[p.key==='keep'?0:1]
  const last=legacy.key==='stand'?(p.key==='keep'?'A reserved stub went to the pump crew.':'The nurses got a voice at the yard.'):'But the last stub went back to the families at Switchyard. They framed it above the waiting list.'
  add(p.name+' · '+p.title,first+' '+(legacy.name!==p.name?legacy.name+' took up that promise. ':'')+last,k+' · '+p.origin)
 }
 const folded=n=>identityOf(g,n).trim().toLowerCase()
 const seen=new Set()
 const opponents=new Map()
 for(const fight of g.duo.battles||[])for(const row of fight.foes||[])opponents.set(folded(row.name),row)
 for(const [i,n] of actors.entries()){
  const id=folded(n.name),p=cast.find(a=>folded(a.name)===id)
  seen.add(id)
  const won=(i?'flats':'water')===c.key
  const retired=p?.dead||p?.departure||opponents.get(id)?.status==='defeated'||g.trail?.people?.some(t=>t.name===n.name&&t.status==='dead')
  const answer=i?
   won?'The families made it out. The toll book lost its customers as soon as they boarded.':c.key==='circle'?'A free return trip made the toll chain worth more as scrap.':'The crew kept a painted sign by the salt, waiting for a second bus.':
   won?'The crew roster stayed full. There was no room left on the board for the clinic’s thank-you notes.':c.key==='circle'?'The union traded a monopoly for a seat on the shared schedule.':'The union posted shorter shifts and began counting the dry days.'
  add(n.name,retired?'The campaign records show '+n.name+' was out of the running. '+answer:n.name+' wanted to '+n.goal[0].toLowerCase()+n.goal.slice(1)+' '+answer,n.faction+' · '+x.plans[i].outcome)
 }
 const terms=treaty(g.world,'Lanterns','Pump Union')
 const account={Hostile:'The clinic and pump hands were still at odds. The clerk kept two ledgers to avoid a fight.',Allied:'The nurses and the pump hands signed their names in the same book.',Truce:'The nurses and pump hands observed an uneasy truce.',Neutral:'The clinic and the pump office kept separate accounts.'}
 add(compact.title,'The original promise was simple. '+compact.text+' '+account[terms])
 for(const [id,town] of Object.entries(g.world.towns)){
  const note=id==='well'?(x.jobs.pump.success?'The filtration logs showed an unbroken shift.':'The missing shift was still circled on the wall.'):
   id==='camp'?(x.jobs.clinic?.success?'Twelve wristbands hung above the clerk’s desk.':'No complete set of individual wristbands survived.'):
   (x.jobs.stop?.success?'The drivers kept a copy of the ghost stop code under the counter.':'The toll gate remained the only listed salt pickup.')
  add(places[id]?.name||id,note+' The last census recorded '+town.population+' residents.')
 }
 for(const n of cast){
  const id=folded(n.name)
  if(seen.has(id))continue
  seen.add(id)
  add(n.name,detail(g,n),'People')
 }
 for(const [id,f] of opponents){
  if(seen.has(id))continue
  seen.add(id)
  add(f.name,f.name+' was last recorded as '+f.status+'. No later dispatch overturned the battle report.','Field record')
 }
 for(const person of g.trail?.people||[]){
  const id=folded(person.name)
  if(seen.has(id))continue
  seen.add(id)
  add(person.name,'The last public record for '+person.name+(person.location?' came from '+person.location:'')+'.'+(person.status?' It listed their condition as '+person.status+'.':' No later report reached the depot.'),'Field record')
 }
 add('End of the line','The driver emptied the fare box. Two old tickets fell out, one for '+x.paths.Seat1.name+' and one for '+x.paths.Seat2.name+'. Neither had an expiry date.','Dustwave')
 return rows
}

