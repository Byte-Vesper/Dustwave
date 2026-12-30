// Original optional Dead Air story. Keep unrecovered records and endings off both clients.
import {check,log,seats} from './game.mjs'
import {places} from './ui4/valley.mjs'
const records={
 home:{title:'Punch card · W-17',type:'Read the punch card',text:'SWITCHYARD BENEFITS OFFICE / One courtesy call per household. Dependents under six may be declared as luggage. Someone has punched the same hole seventeen times.'},
 well:{title:'Pump room tape · W-17',type:'Play the pump room tape',text:'“That isn’t a dial tone. That’s our pressure alarm. Seventeen families have a wire to it. Pull that plug and the night shift won’t know the tank’s run dry until the pump starts chewing itself up.”'},
 camp:{title:'Triage slip · W-17',type:'Unfold the triage slip',text:'Two stretchers. One driver. The nurse has pencilled a telephone number beside each address. Beneath the last one, in a child’s hand, “We kept the porch light on.”'},
 relay:{title:'Service terminal · W-17',type:'Read the service terminal',text:'WELCOME, VALUED NEIGHBOR. This selector supports one emergency circuit. Current allocation · HOLD MUSIC. A neat row of tally marks runs off the edge of the screen.'}
}
const endings={
 clinic:{label:'Connect the clinic',up:'Lanterns',down:'Pump Union',news:'A driver at Lantern Camp got the call in time. Two people came home under one blanket. At Iron Well the night crew takes turns sleeping beside the pressure gauge.',camp:'A hand-painted dispatch board hangs over the clinic phone.',well:'A cot and a wind-up alarm clock sit beside the pressure gauge.'},
 pump:{label:'Connect the pump alarm',up:'Pump Union',down:'Lanterns',news:'The alarm caught a dry intake at Iron Well before the impeller cracked. At Lantern Camp a runner is wearing out a second pair of shoes carrying calls for the clinic.',camp:'A tin marked SHOE MONEY sits beside the silent phone.',well:'The night crew has pinned a polished impeller above the alarm bell.'}
}
const local=g=>g.table?.id==='original'&&!g.table.adventure
const eligible=(g,k)=>g.players[k]?.hp>0&&!g.players[k].dying?.stable
const picks=(g,c)=>Object.fromEntries(seats.filter(k=>c?.votes?.[k]?.name===g.players[k].name).map(k=>[k,c.votes[k].key]))
export function caseFile(g){
 if(!local(g))return
 const c=g.duo.line17,w=g.world,here=w.place,found=c?.found||[]
 const ready=found.length===4
 const choice=endings[c?.chosen]
 const available=records[here]&&!found.some(x=>x.place===here)
 return {name:'The Courtesy Line',here,found:found.map(x=>({...x,site:places[x.place].name,title:records[x.place].title,text:records[x.place].text})),
  read:available?records[here].type:undefined,
  next:choice?c.aired?'Filed · '+choice.label:'Line connected. Listen for word on the radio.':ready?here==='relay'?'Both players must choose the same circuit.':'Return to Relay Nine to set the selector.':
   'Look for W-17 at '+Object.keys(records).filter(id=>!found.some(x=>x.place===id)).map(id=>places[id].name).join(', ')+'.',
  votes:ready&&!choice?picks(g,c):undefined,
  options:ready&&here==='relay'&&!choice?Object.entries(endings).map(([key,{label,up,down}])=>({key,label,up,down})):undefined,
  news:c?.aired?choice.news:undefined,detail:c?.aired?choice[here]:undefined}
}
export function lineAction(g,k,b){
 const d=g.duo,w=g.world,v=caseFile(g)
 check(v&&seats.includes(k)&&eligible(g,k)&&b.roundId===d.id&&b.tableId===g.table.id&&v.here===b.place&&!g.pending&&!g.enemy&&!d.job&&!Object.keys(d.plans).length&&!Object.keys(g.offers).length,'Finish this turn and reopen the Archive.')
 const c=d.line17||{found:[],votes:{}}
 if(b.op==='read'){
  check(v.read,'That record is already filed or unavailable here.')
  c.found.push({place:w.place,round:d.round,who:k})
  d.line17=c
  log(g,k,'W-17 · '+records[w.place].title+' · '+records[w.place].text,'event')
  return
 }
 check(b.op==='vote'&&v.options&&seats.every(s=>eligible(g,s)),'Both players must be available at Relay Nine.')
 const mine=v.votes[k]
 if(b.key==='withdraw'){
  check(mine,'You have no selection to withdraw.')
  delete c.votes[k];log(g,k,'Withdrew the W-17 selection.','event');return
 }
 check(v.options.some(x=>x.key===b.key)&&mine!==b.key,'Choose another circuit.')
 c.votes[k]={name:g.players[k].name,key:b.key}
 log(g,k,'W-17 preference · '+endings[b.key].label,'event')
 const votes=picks(g,c)
 if(seats.every(s=>votes[s]===b.key)){
  c.chosen=b.key;c.due=d.round+1
  log(g,'Relay Nine','W-17 · '+endings[b.key].label+'. The hold music cuts off halfway through the first note.','event')
 }
}
export function airLine(g){
 const c=g.duo.line17
 if(!local(g)||!c?.chosen||c.aired||g.pending||g.enemy||g.duo.round<c.due)return
 const w=g.world,e=endings[c.chosen],round=g.duo.round
 c.aired=round
 const changes=[]
 for(const [name,delta] of [[e.up,1],[e.down,-1]]){
  const f=w.factions[name],old=f.rep
  f.rep=Math.max(-5,Math.min(5,old+delta))
  changes.push(name+' '+old+' → '+f.rep)
  w.standing=[...(w.standing||[]),{name,rep:f.rep,round,quote:e.label+' · W-17'}].slice(-60)
 }
 w.radio=[{source:'Mara · W-17',hour:w.hour,text:e.news,round},...w.radio].slice(0,25)
 g.duo.broadcasts=[...(g.duo.broadcasts||[]),{round,text:e.news}].slice(-32)
 log(g,'Valley wire',e.news+' · '+changes.join(' / '),'event')
}
export function lineBrief(g){
 const c=caseFile(g)
 if(!c?.found.length)return
 return {id:'W-17',records:c.found.map(x=>[x.title,x.text]),
  decision:g.duo.line17.chosen?endings[g.duo.line17.chosen].label:'Undecided. Only a joint Archive vote can connect a circuit.',
  local:c.found.some(x=>x.place===c.here),report:c.news,visibleHere:c.detail}
}
