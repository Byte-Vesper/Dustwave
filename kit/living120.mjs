import {check,log,seats} from './game.mjs'
import {places} from './ui4/valley.mjs'

// Only revealed exhibits may enter a player view, recap, or model request.
const exhibits={
 relay:['Terminal · Payroll exception','PUNCHMASTER / Error 60. One minute unaccounted for on every shift. Please report stolen time to yourself. Forwarding slips went to Lantern Camp and Switchyard.'],
 camp:['Handwritten note · Under a syrup tin','Mara, the blank minutes line up with the laundry truck. I hid the shift cards in the hem. Please stop calling them stowaways. They work here. — Tess'],
 home:['Holotape · Lost and found','[A time clock clacks.] Finch here. Someone scrubbed the names of sixteen pump hands. Now the relief office says no names, no back pay. The original reel is at Iron Well.'],
 well:['Punch reel · Final shift','Sixteen names, sixteen matching debt warrants. The foreman booked their escape as a paid minute. The claims office and the bounty desk share one reader.']
}
const outcomes={
 file:['Back pay','File the reel. Wages clear, but the warrants become public.','Pump Union','Lanterns'],
 burn:['Clean break','Destroy the reel. The workers stay hidden and forfeit their wages.','Lanterns','Pump Union'],
 pool:['Mutual aid','Trade the anonymous totals for a relief fund. Neither office will certify the workers.','Residents','Cutters']
}
const jobs=[
 ['Lanterns','Mara is hiding the laundry truck.','camp','Mara got the truck past the checkpoint.','The checkpoint turned the truck back.'],
 ['Pump Union','Finch is gathering signatures for a wage claim.','home','Finch secured a hearing for the night shift.','The night shift lost its hearing.']
]
const enabled=g=>g.table?.id==='original'&&!g.table.adventure&&!g.soloSeat&&!g.paths
function lead(p){
 const bg=(p.background||'')+' '+p.origin
 if(/medic|doctor|nurse|clinic|aid/i.test(bg))return ['camp','Clinic ledger','Match the missing shift to sixteen unsigned bandage receipts.']
 if(/vault|engineer|tech|repair|robot|synth|mechanic/i.test(bg))return ['home','Service log','Identify the missing relay tooth that fed every sixtieth stamp into a second tray.']
 if(/army|guard|soldier|brotherhood|merc|scout/i.test(bg))return ['camp','Guard detail','Compare the chalk marks with the duty roster. The escort left a deliberate gap.']
 return ['home','Freight trail','Trace the flour prints on the cards to a bakery that fed sixteen extra mouths.']
}
function report(g,x,text){
 x.reports.push(text)
 const w=g.world
 w.radio.unshift({hour:w.hour,source:'Minute News',text})
 w.radio.length=Math.min(25,w.radio.length)
 log(g,'Minute News',text,'event')
}
function reputation(w,k,delta){
 const f=w.factions[k]
 f.rep=Math.max(-5,Math.min(5,f.rep+delta))
}
function settle(g,x,i){
 const job=x.ops[i]
 if(job.result)return
 const [f,,site,yes,no]=jobs[i]
 const ok=x.found.includes(site)||g.world.factions[f].rep>0||Object.values(x.links).some(l=>l.site===site)
 job.result=ok?'Succeeded':'Failed'
 if(ok)g.world.factions[f].progress++
 report(g,x,f+' · '+(ok?yes:no))
}
export function tickDial(g,session){
 const x=g.duo?.dial
 if(!x||x.ending||g.soloSeat||g.table?.id!=='original'||g.table.adventure)return
 // A completed session counts as a shift for these two jobs only.
 if(session&&session>x.session){
  x.session=session;x.shifts++
 }
 x.ops.forEach((job,i)=>{
  if(g.world.hour>=job.due||x.shifts>=i+1)settle(g,x,i)
 })
}
function next(x){
 if(!x)return ['I · Time theft',['relay']]
 if(x.ending)return ['Epilogue · '+outcomes[x.ending][0],[]]
 const missing=['camp','home'].filter(k=>!x.found.includes(k))
 if(missing.length)return ['II · Split shift',missing]
 return ['III · Claim window',x.found.includes('well')?[]:['well']]
}
function options(x){
 return x?.found.includes('well')&&!x.ending?Object.keys(outcomes).filter(k=>k!=='pool'||seats.every(s=>x.links[s])).map(k=>{
  const [title,detail,plus,minus]=outcomes[k]
  return {k,title,detail,rep:plus+' +1 · '+minus+' −1'}
 }):[]
}
export function dialView(g,who){
 if(!enabled(g))return
 const x=g.duo.dial,here=g.world.place,[chapter,sites]=next(x)
 const site=sites.includes(here)?here:null
 const [at,title,hint]=lead(g.players[who])
 return {chapter,site,read:site&&exhibits[site][0],go:sites.map(k=>places[k].name),
  pages:x?.found.map(k=>({site:places[k].name,title:exhibits[k][0],body:exhibits[k][1]}))||[],
  ops:x?.ops.map(({due,result},i)=>({faction:jobs[i][0],action:jobs[i][1],at:places[jobs[i][2]].name,hours:Math.max(0,due-g.world.hour),sessions:i+1-x.shifts,result})),
  reports:x?.reports||[],ending:x?.ending,links:x?.links,options:options(x),
  lead:x&&!x.ending&&!x.links[who]?{title,hint,at:places[at].name,here:at===here}:null}
}
export function dialAction(g,who,op,choice){
 check(enabled(g),'This case is for the shared Dead Air valley.')
 let x=g.duo.dial
 if(op==='read'){
  const site=g.world.place
  check(next(x)[1].includes(site)&&choice===site,'Follow the current lead at its location.')
  if(!x){
   x=g.duo.dial={session:0,shifts:0,found:[],links:{},ops:[6,12].map(h=>({due:g.world.hour+h})),reports:[]}
   x.session=g.notebook?.sessions?.filter(s=>s.closed).at(-1)?.number||0
  }
  x.found.push(site)
  if(x.found.length===3&&!g.world.discovered.includes('well'))g.world.discovered.push('well')
  log(g,who,'The Missing Minute · '+exhibits[site].join(' — '),'event')
  return
 }
 check(x&&!x.ending,'Open the active case first.')
 if(op==='lead'){
  const p=g.players[who],[site,title,hint]=lead(p)
  check(!x.links[who]&&g.world.place===site,'Follow your own unfinished lead at its location.')
  x.links[who]={site,title,hint,name:p.name}
  return log(g,who,title+' · '+hint,'event')
 }
 check(['ending','resolve'].includes(op)&&options(x).some(o=>o.k===choice),'Choose an available resolution.')
 if(op==='ending')return
 x.ops.forEach((_,i)=>settle(g,x,i))
 x.ending=choice
 const [title,detail,plus,minus]=outcomes[choice]
 reputation(g.world,plus,1);reputation(g.world,minus,-1)
 const success=x.ops.filter(o=>o.result==='Succeeded').length
 report(g,x,title+' · '+detail+' '+['No witnesses attend the last shift.','A single delegation marks the final shift.','Both crews turn up for the final shift.'][success])
}
export function caseCanon(g){
 const x=enabled(g)&&g.duo.dial
 if(!x)return
 return {title:'The Missing Minute',chapter:next(x)[0],lastEvidence:exhibits[x.found.at(-1)][1],personal:Object.values(x.links).map(l=>l.name+' · '+l.hint),news:x.reports.slice(-3),verdict:x.ending?outcomes[x.ending][0]:'Undecided'}
}
export function bulletin(card){
 const events=card.events
 if(!card.closed||!events.length)return
 const headlines=[...new Set([events[0].text,events.at(-1).text,card.dispatch].filter(Boolean))].map(t=>t.length<=220?t:t.slice(0,217).replace(/\s+\S*$/,'')+'…')
 return ['This is Dustwave. Keep one ear on the dial.','Dustwave here, broadcasting on borrowed batteries.','You found Dustwave. The station with more static than staff.'][card.number%3]+' '+headlines.join('  ')+' '+['Stay low and keep your receipts.','Until next time, mind the dust.','That’s the news. The rest is weather.'][card.number%3]
}
export function wrapSession(g,c){
 if(c.closed)return
 c.closed=true
 const x=g.duo.dial
 if(!x||!enabled(g))return
 const prior=x.reports.length
 tickDial(g,c.number)
 const updates=x.reports.slice(prior)
 if(updates.length)c.dispatch=updates.join(' ')
}
