import {relationship} from './legacy.mjs'
import {identityOf} from './chronicle.mjs'
import {check,log,seats,str} from './game.mjs'

const clean=(s,n=180)=>typeof s==='string'?s.trim().slice(0,n):''
const norm=s=>clean(s,80).replace(/\s+/g,' ').toLowerCase()
const identity=(type,name)=>type+':'+norm(name)
const open=q=>['active','lead'].includes(q.status)
const labels=['Hostile','Cold','Guarded','Neutral','Open','Friendly','Trusted']
const jobs=[
 {id:'custody',origin:'Brotherhood of Steel',name:'Property of the Order',person:'Scribe Orla Finch',place:'Relay Nine',hours:36,
  briefing:'An open Brotherhood requisition asks an initiate to recover a targeting module. A handwritten addendum says it now aims a surgical laser at Lantern Camp. The receipt has room for one signature.',
  stakes:'A patrol arrives in 36 hours. An intact component may win a recommendation, but removing it could close the clinic.',
  paths:['Ask Scribe Finch for a field exemption and offer to inspect the clinic.','Examine the module records for a way to satisfy the requisition with a substitute.'],
  voice:'Finch calls everyone by rank. She reads out serial numbers when she needs time to think.',
  guide:'Let the Brotherhood player decide what service means. Finch once authorized the loan and fears an audit. A survivor can find a discarded optical assembly via a back route or expose the mismatch in the original claim. Let proof, leverage or a credible repair change the order. Record the decision, individual bonds and the effect on the clinic. After the deadline the patrol demands an explanation, not an automatic confiscation.'},
 {id:'markers',origin:'Survivor',name:'The Long Way Home',person:'Rae Ellis',place:'Salt Flats',hours:24,
  briefing:'A courier has found an old family trail mark on a new fence. Two caravans followed it and came back empty. Rae wants a survivor who can read the signs before the next group sets out.',
  stakes:'The shortcut could feed a settlement or give raiders a map of its hiding places.',
  paths:['Ask Rae for a rubbing of the trail mark and compare it to signs I know.','Scout the fence from cover and see who changes the markers.'],
  voice:'Rae gives distances in minutes and never says anyone is lost until she sees a body.',
  guide:'Ask the survivor what the symbol means to them. Never invent their parents’ fate. A scout erased the safe path to protect a refuge. The two caravans traded their cargo for passage and are covering up the terms. A technical partner can trace a broken beacon without revealing the refuge. Respect alternatives to publishing or destroying the map. Show how the choice affects trade and remember who earned Rae’s trust. After a day a new caravan is on the road and can be intercepted.'},
 {id:'water',name:'The Last Clean Tank',person:'June Bell',place:'Iron Well',hours:18,
  briefing:'June, the night pump operator, has one clean tank left. The clinic and a caravan of families both hold a signed claim. The same witness signed each slip.',
  stakes:'The tanker leaves at dawn unless someone changes the deal.',
  paths:['Compare the signatures with June’s pump log.','Ask the caravan to help repair a second filter in exchange for water.'],
  voice:'June gives exact quantities, never estimates. She taps twice before answering a hard question.',
  guide:'June signed both slips to keep a hospital open after her supervisor sold the spare filter. A public accusation risks her job and wins the caravan’s trust. Repairing the filter requires the supervisor’s cooperation or tangible parts. A rushed split buys time but leaves a medical debt. Let an alternative plan work if earned. After the deadline show where the tanker went and offer a pursuit, never force an outcome.'},
 {id:'names',name:'The Names We Buried',person:'Ira Pike',place:'Lantern Camp',hours:30,
  briefing:'An undertaker named Ira Pike hears three people he buried answering roll call over the radio. He offers to trade the camp’s burial ledger for one living witness.',
  stakes:'The camp council plans to seal the cemetery before the next storm.',
  paths:['Ask Ira whose voices he recognized and what they said.','Trace the roll call and compare its names with the missing persons board.'],
  voice:'Ira calls people by their full names. He pauses to let an absent person answer.',
  guide:'Two voices come from an old training tape. The third is a living deserter using the dead as cover to guide refugees. The ledger contains an identity that could put those refugees in danger. Make disclosure, concealment and a negotiated sanctuary have different lasting costs. After the deadline the council seals the cemetery, leaving the radio source reachable.'},
 {id:'rail',name:'A Fare for Two',person:'Pip Vale',place:'Switchyard',hours:12,
  briefing:'Pip Vale has coaxed a battery tram back to life. There are two seats, three passengers and a cargo case that keeps getting warmer. He needs a pair of impartial conductors.',
  stakes:'Pip can hold the tram until the battery runs down.',
  paths:['Interview the three passengers separately before assigning seats.','Ask Pip to show me the cargo manifest and check the case from a safe distance.'],
  voice:'Pip punches imaginary tickets and talks in station announcements when nervous.',
  guide:'The case holds a failing incubator of crop seedlings, promised to two rival farms. One passenger plans to steal it for a starving settlement. Investigating the case, arranging a relay trip or choosing who stays should shift a concrete alliance. If the battery dies, the passengers set out on foot, leaving tracks and an abandoned case.'}
]
const bondList=f=>Array.isArray(f.bonds)?f.bonds:f.bond?[f.bond]:[]
function npcBonds(g,item,round,name){
 const multiple=Array.isArray(item.bonds),changes=[]
 const story=g.log.findLast(x=>x.kind==='story')?.text||''
 for(const bond of bondList(item).slice(0,6)){
  const k=bond?.player,reason=clean(bond?.reason,145)
  if(!seats.includes(k)||![1,-1].includes(bond.delta)||!reason||changes.some(x=>x.player===k))continue
  const job=g.duo.job
  if(/^pass this turn\b/i.test(job?.actions?.[k]||'')||job?.team?.who===k&&job.team.resolved==='held')continue
  // Paired updates must be supported by the actual public outcome, even when
  // the same NPC reacts differently to the two players. Keep old single bonds.
  if(multiple){
   const proof=clean(bond.quote,300)
   if(proof.length<12||!story.includes(proof)||!new RegExp('\\b'+k+'\\b','i').test(proof))continue
  }
  const seen=g.duo.facts.some(f=>f.type==='NPC'&&norm(identityOf(g,f.name))===norm(identityOf(g,name))&&
   bondList(f).some(b=>b.player===k&&(round===f.round||norm(b.reason)===norm(reason))))
  if(!seen)changes.push({player:k,delta:bond.delta,reason})
 }
 return changes
}
export function record(g,item,round){
 const d=g.duo
 const name=clean(item?.name,60),text=clean(item?.text,300)
 if(!name||!text)return
 const type=['NPC','Quest','Promise','Decision','Place','Faction','Consequence'].includes(item.type)?item.type:'Consequence'
 const old=d.facts.findLast(f=>f.type===type&&norm(f.name)===norm(name))
 const row={round,type,name:old?.name||name,text}
 const settled=!g.pending&&!g.enemy
 if(type==='NPC'){
  for(const k of ['want','where','topic'])if(clean(item[k],120))row[k]=clean(item[k],120)
  const bonds=settled?npcBonds(g,item,round,name):[]
  if(bonds.length===1)row.bond=bonds[0]
  else if(bonds.length)row.bonds=bonds
 }else if(type==='Quest'||type==='Promise'){
  const lastStatus=d.facts.findLast(f=>f.type===type&&norm(f.name)===norm(name)&&f.status)?.status
  if(['completed','failed'].includes(lastStatus))return
  const status=norm(item.status)
  if(!settled&&['completed','failed'].includes(status))return
  if(['lead','active','completed','failed'].includes(status)&&!(status==='lead'&&lastStatus==='active'))row.status=status
  for(const k of ['contact','next','stakes','where'])if(clean(item[k]))row[k]=clean(item[k])
  const branch=clean(item.taken),proof=clean(item.evidence,250)
  if(settled&&branch&&proof.length>=12&&g.log.findLast(x=>x.kind==='story')?.text.includes(proof)&&d.facts.findLast(f=>f.type===type&&norm(f.name)===norm(name)&&f.paths)?.paths.includes(branch)){row.taken=branch;row.evidence=proof}
  if(Array.isArray(item.paths)){
   const choices=[...new Set(item.paths.map(x=>clean(x)).filter(Boolean))].slice(0,3)
   if(choices.length)row.paths=choices
  }
  if(Number.isInteger(item.hoursLeft)&&item.hoursLeft>=1&&item.hoursLeft<=240)row.due=g.world.hour+item.hoursLeft
 }
 if(old?.text===text&&Object.keys(row).every(k=>k==='round'||k==='due'||JSON.stringify(row[k])===JSON.stringify(old[k])))return
 d.facts.push(row)
}
export function board(g){
 const qs=new Map(),people=new Map()
 let seq=0
 for(const raw of g.duo.facts){
  const f=raw.type==='NPC'?{...raw,name:identityOf(g,raw.name)}:raw.contact?{...raw,contact:identityOf(g,raw.contact)}:raw
  const id=identity(f.type,f.name)
  const base={id,name:f.name,type:f.type,history:[]}
  const line={round:f.round,text:f.text}
  if(f.type==='NPC'){
   const npc=people.get(id)||{...base,relations:{Seat1:0,Seat2:0},reasons:{}}
   for(const k of ['want','where','topic'])if(f[k])npc[k]=f[k]
   for(const {player,delta,reason} of bondList(f)){
    npc.relations[player]=Math.min(3,Math.max(-3,npc.relations[player]+delta))
    npc.reasons[player]=reason
    line.change=[line.change,player+' '+(delta>0?'+1':'−1')+' · '+reason].filter(Boolean).join(' / ')
   }
   npc.history.push(line);npc.text=f.text;npc.round=f.round;npc.seq=seq++
   people.set(id,npc)
  }else if(f.type==='Quest'||f.type==='Promise'){
   const q=qs.get(id)||{...base,status:'lead',paths:[]}
   if(f.status&&(open(q)||f.manual)&&!(q.status==='active'&&f.status==='lead'))q.status=f.status
   if(!open(q)&&!f.manual&&q.history.length&&q.history.at(-1).status===q.status)continue
   if(f.manual&&f.status==='active'){delete q.due;delete q.next;q.paths=[]}
   for(const k of ['contact','next','stakes','paths','where'])if(f[k])q[k]=f[k]
   if(f.due&&q.due==null)q.due=f.due
   if(f.taken){line.change=f.taken+" · "+f.evidence;q.taken=f.taken;if(!f.paths)q.paths=[]}
   line.status=q.status
   q.text=f.text;q.round=f.round;q.seq=seq++;q.history.push(line)
   qs.set(id,q)
  }
 }
 const latest=(a,b)=>b.seq-a.seq
 const quests=[...qs.values()].sort(latest)
 const contacts=[...people.values()].sort(latest)
 for(const q of quests){
  if(q.due!=null&&open(q))q.left=q.due-g.world.hour
  q.people=contacts.filter(p=>norm(q.contact)===norm(p.name)||q.history.some(f=>f.text.toLowerCase().includes(norm(p.name)))).map(p=>p.id)
 }
 for(const p of contacts){
  const aliases=(g.duo.identities||[]).filter(a=>identityOf(g,a.former)===p.name).map(a=>a.former)
  if(aliases.length)p.aliases=aliases
  Object.assign(p,relationship(g,p.name))
  p.bonds=Object.fromEntries(seats.map(s=>[s,p.reasons[s]?labels[p.relations[s]+3]:'Unknown']))
 }
 const tracked=quests.find(q=>q.id===g.duo.tracked&&open(q))?.id||''
 const offers=g.table?.adventure?[]:jobs.filter(j=>(!j.origin||seats.some(s=>g.players[s].origin===j.origin))&&!qs.has(identity('Quest',j.name))).map(({id,name,person,place,hours,briefing,stakes})=>({id,name,person,place,hours,briefing,stakes}))
 return {quests,contacts,tracked,offers}
}
export function boardAction(g,who,b){
 const d=g.duo
 check(!d.job&&!g.pending&&!g.enemy&&!Object.keys(d.plans).length,'Finish your current turn before changing shared quests.')
 const state=board(g)
 const q=state.quests.find(x=>x.id===b.id)
 if(b.type==='takeJob'){
  const job=jobs.find(j=>j.id===b.id&&state.offers.some(x=>x.id===j.id))
  check(job,'That broadcast has already been picked up.')
  const {name,person,place,briefing,paths,stakes,hours}=job
  record(g,{type:'Quest',name,status:'active',text:briefing,contact:person,where:place,stakes,paths,hoursLeft:hours},d.round)
  record(g,{type:'NPC',name:person,text:briefing,where:place,topic:name},d.round)
  d.tracked=identity('Quest',name)
  d.jobs??=[];d.jobs.push(job.id)
  log(g,who,'Picked up a broadcast · '+name+' · '+hours+' in-game hours','event')
 }else if(b.type==='trackQuest'){
  check(q&&open(q),'Choose an open lead.')
  d.tracked=d.tracked===q.id?'':q.id
  log(g,who,(d.tracked?'Tracking · ':'Stopped tracking · ')+q.name,'event')
 }else{
  check(q&&['completed','failed','active'].includes(b.status)&&open(q)!==(b.status==='active'),'That quest changed. Reopen its record.')
  const text=str(b.text,300)
  d.facts.push({type:q.type,name:q.name,text,round:d.round,status:b.status,manual:true})
  if(d.tracked===q.id)d.tracked=''
  log(g,who,q.name+' · '+b.status+' · '+text,'event')
 }
}
export function storyBrief(g,recent){
 const {quests,contacts,tracked}=board(g)
 const query=recent.slice(-6).map(r=>r.text).join(' ').toLowerCase()
 const score=q=>(q.id===tracked?100:0)+(query.includes(norm(q.name))?50:0)+(q.left<=4?20:0)+(open(q)?5:0)
 const sorted=quests.slice().sort((a,b)=>score(b)-score(a))
 const focus=sorted.slice(0,4)
 const relevant=p=>Number(query.includes(norm(p.name)))*2+Number(focus.some(q=>q.people.includes(p.id)))
 return {tracked:quests.find(q=>q.id===tracked)?.name,
  threads:focus.map(({name,type,status,text,contact,next,stakes,where,paths,taken,left})=>({name,type,status,text,contact,next,stakes,where,paths,taken,hoursRemaining:left})),
  people:contacts.sort((a,b)=>relevant(b)-relevant(a)).slice(0,6).map(({name,text,want,where,topic,bonds,reasons,reactions})=>({name,text,want,where,topic,bonds,reasons,reactions})),
  outcomes:quests.filter(q=>!open(q)).slice(0,4).map(({name,status,text})=>({name,status,text}))}
}
export function privateJobs(g,brief){
 if(!brief)return []
 return jobs.filter(j=>g.duo.jobs?.includes(j.id)&&brief.threads.some(q=>q.name===j.name&&open(q))).map(({name,voice,guide})=>({name,voice,guide}))
}
export const questInstructions=`Use the public casebook as persistent state. Let past deals, broken promises and each person's separate feelings about Seat1 and Seat2 change what they offer, withhold or ask in return. Give returning speakers distinctive voices, independent goals and credible limits. Keep absent people offstage until contacted. Respect completed and failed outcomes. Bring up the tracked thread when relevant, never force it over current actions. An overdue clock changes the situation and opens a new route, never automatically fails the party. Honor creative alternatives.
Use facts for significant changes. Update the SAME exact named Quest or Promise with text, status (lead, active, completed or failed), contact (exact name), where, next, stakes and paths (two different playable approaches with different trade-offs). When an approach actually succeeds, set taken to its exact prior path text and evidence to a literal sentence from this new story. Give changed paths for the next stage. Only include hoursLeft for a NEW explicit in-world deadline. For NPC facts add public want, where and topic if known. Evaluate Seat1 and Seat2 independently. Only for changed relationships add bonds, an array of {player,delta,reason,quote} for the relevant seat or both. Use 1 or -1, a specific public reason and an exact sentence from this story naming the acting seat and deed. Different reactions are valid. Omit unchanged relationships. No mechanical changes on mere intent. Never invent a bond, finish a quest, or announce a reward before a required test or fight resolves. Omit unused fields, secrets and plans. Give the next open decision.`
