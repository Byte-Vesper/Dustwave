// Public, campaign-local evidence only. Index from source records so corrections
// and save restoration take effect without an external cache or vector service.
import {identityOf,sector} from './chronicle.mjs'
import {board} from './threads.mjs'
const clean=s=>String(s||'').toLowerCase().replace(/['’]s\b/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const groups=[
 'spare spared mercy forgive forgave pardon release released freed surrender surrendered let-go',
 'heal healed help helped aid aided rescue rescued save saved stabilize stabilized treated treatment stimpak medicine medic injured wounded bleeding',
 'water purifier purified drinking reservoir pump filtration filter clean thirsty thirst well',
 'betray betrayed broken broke lie lied deception traitor doublecross cheated deceit',
 'promise promises promised oath vowed pledge pledged debt owe owes owed favor repay repaid deal bargain',
 'radio frequency broadcast transmitter transmission transmissions signal static station tower relay antenna voices',
 'missing lost vanished disappeared gone find locate search disappearance kidnapped captive',
 'caravan shipment convoy cargo delivery truck supplies courier freight merchant trader',
 'fight combat firefight gunfire shot shoot attack attacked ambush battle raid raiders',
 'escape escaped retreat retreated fled flee ran survivor survived getaway',
 'terminal hack hacked computer password override network mainframe',
 'door hatch entrance gate lock locked key code keypad opened passage tunnel access',
 'evidence clue clues mystery mysterious secret suspect proof witness lead investigation investigate strange unknown',
 'died dead death killed kill defeated corpse grave buried funeral',
 'radiation rad rads irradiated fallout storm contaminated',
 'shelter settlement settlers village town residents colony home',
 'family sister brother mother father parent parents daughter son sibling child children',
 'power electricity generator battery fusion cell cells energy circuit wiring wire',
 'hostile rival enemy enemies revenge grudge vendetta bounty wanted hunt hunting',
 'vault bunker underground basement shelter sublevel',
 'rations food hungry hunger starving famine crops harvest',
 'caps paid payment pay price cost money currency bought sold',
 'winter frozen freezing snow blizzard cold ice warmth warm',
 'robot protectron machine automaton synth android mechanical'
]
const topics=new Map()
groups.forEach((row,i)=>row.split(' ').forEach(w=>topics.set(w,[...(topics.get(w)||[]),'~'+i])))
const ignored=new Set('the this that here there when where who why how before after last what about have has had was were are did can could would will should our their them they him her she its with and from into through then tell remember player round time seat2 seat1 now you for his any does again happened next out your'.split(' '))
const terms=text=>{
 const set=new Set()
 for(const w of clean(text).split(' ')){
  if(ignored.has(w)||w.length<3&&!/\d/.test(w))continue
  set.add(w)
  for(const k of topics.get(w)||[])set.add(k)
 }
 return set
}
const clip=(s,n=220)=>String(s||'').trim().slice(0,n)
export function includesName(text,name){
 return !!clean(name)&&(' '+clean(text)+' ').includes(' '+clean(name)+' ')
}
export function corrections(g){
 return new Set((g.duo.amendments||[]).map(x=>x.entry))
}
// Older saves point at the last event of a turn, which can be a receipt.
export function storyIndex(g){
 const stories=new Map()
 let previous
 for(const row of g.log){
  if(row.kind==='story')previous=row
  if(previous)stories.set(row.id,previous)
 }
 return stories
}
function sources(g){
 const d=g.duo,rows=[],fixed=corrections(g)
 const rounds=new Map(),skip=new Set(),byEntry=storyIndex(g)
 for(const h of d.history){
  const entry=h.storyId||h.logId
  if(!entry)continue
  const story=byEntry.get(entry)
  if(story){
   rounds.set(story.id,h.round)
   if(fixed.has(story.id))skip.add(h.round)
  }
 }
 for(const x of d.amendments||[])rows.push({entry:x.entry,round:x.round,kind:'Correction',text:x.note})
 for(const x of g.log){
  if(x.kind!=='story'||fixed.has(x.id))continue
  const round=rounds.get(x.id)
  for(const line of x.text.split(/(?<=[.!?])\s+|\n+/).filter(s=>s.length>=8))
   rows.push({entry:x.id,round,kind:'Scene',text:line})
 }
 for(const x of d.facts)if(!skip.has(x.round))rows.push({round:x.round,kind:x.type,text:x.name+' · '+x.text})
 for(const x of d.history)if(!skip.has(x.round)&&!rounds.has(x.storyId||x.logId))rows.push({round:x.round,kind:'Recap',text:x.text})
 for(const b of d.battles||[])for(const f of b.foes)rows.push({entry:b.event,round:b.round,kind:'Combat',text:f.name+' · '+f.status+' · '+b.place})
 for(const x of g.world.valley?.wire||[])rows.push({kind:'Valley wire',text:x.text})
 return rows
}
export function recall(g,query,limit=6,prior=false){
 const q=terms(clip(query,1500)),keys=[...q]
 if(!keys.length)return []
 const docs=sources(g).filter(x=>!prior||x.round==null||x.round<g.duo.round-1)
 const df=new Map()
 const indexed=[]
 for(const row of docs){
  const words=terms(row.text),common=keys.filter(k=>words.has(k))
  if(!common.length)continue
  for(const k of common)df.set(k,(df.get(k)||0)+1)
  indexed.push({row,common,size:words.size})
 }
 const hits=indexed.map(({row,common,size})=>{
  const score=common.reduce((s,k)=>s+(k.startsWith('~')?.74:1)*Math.log(1+(docs.length+1)/df.get(k)),0)
  return {row,score:score/(1+size/65)+(row.kind==='Correction'?3:0)}
 }).sort((a,b)=>b.score-a.score||(b.row.round||0)-(a.row.round||0))
 const out=[],seen=new Set()
 for(const {row} of hits){
  const key=clean(row.text)
  if(seen.has(key)||row.entry&&out.some(r=>r.entry===row.entry))continue
  seen.add(key);out.push({...row,text:clip(row.text,290)})
  if(out.length===limit)break
 }
 return out
}
const seats=['Seat1','Seat2']
const carries=(g,who,line)=>[who,g.players[who].name].some(name=>includesName(line,name))
const cause=/\b(spare[ds]?|forg[ai]ve|release[sd]?|rescue[ds]?|save[ds]?|help(?:ed|s)?|stabilize[ds]?|treat(?:ed|s)?|betray(?:ed|s)?|abandon(?:ed|s)?|refuse[ds]?|threaten(?:ed|s)?|promise[ds]?|deliver(?:ed|s)?|owe[ds]?|repay[sd]?|surrender(?:ed|s)?|fled|retreat(?:ed|s)?|escape[ds]?|warn(?:ed|s)?|trust(?:ed|s)?|repair(?:ed|s)?)\b/i
const uncertain=/\b(if|may|maybe|might|would|could|will|not|never|tries|plans|hopes|wants|claims|asks|rumor|nearly|almost|denies|refuses to|fails? to|failed to)\b|n['’]t\b|\?/i
const puzzle=/\b(unexplained|mystery|unidentified|unknown|missing|unsolved|vanished|disappeared|unaccounted for|unmarked|strange signal|nobody knows)\b/i
// Lazy non-mutating upgrade for a 7.x table. Persist only with the next completed scene.
const legacyCache=new WeakMap()
export function legacyThreads(g){
 const d=g.duo
 if(d.indexedStories||!d.history.length)return []
 const signature=[d.history.length,d.amendments?.length,g.log.length,d.facts.length,g.players.Seat1.name,g.players.Seat2.name].join('|')
 if(legacyCache.get(g)?.signature===signature)return legacyCache.get(g).rows
 const shadow={...g,duo:{...d,strands:[],indexedStories:true}}
 const entries=storyIndex(g)
 const actors=board(g).contacts.map(x=>x.name),fixed=corrections(g)
 for(const h of d.history){
  const entry=entries.get(h.storyId||h.logId)
  if(entry&&h.round<d.round&&!fixed.has(entry.id))recordStory(shadow,{},entry,h.round,true,actors)
 }
 const rows=shadow.duo.strands
 legacyCache.set(g,{signature,rows})
 return rows
}
export function validThreads(g){
 const bad=corrections(g),byId=new Map(g.log.map(x=>[x.id,x]))
 return [...legacyThreads(g),...(g.duo.strands||[])].filter(x=>!bad.has(x.entry)&&byId.get(x.entry)?.text.includes(x.quote)).map(x=>({...x,links:x.links.filter(t=>!bad.has(t.entry)&&byId.get(t.entry)?.text.includes(t.quote))}))
}
export function rivals(g){
 const last=new Map()
 for(const b of g.duo.battles||[])for(const f of b.foes){
  if(/^(?:raider|lookout|guard|bandit|robot|enemy|opponent|feral ghoul|sentry|scout|gunner|soldier|sniper|mutant|brute|cutter patrol|cutter lookout|mole rat|turret|drone|ghoul|hound|radroach)(?: \d+)?$/i.test(f.name))continue
  const name=identityOf(g,f.name)
  last.set(clean(name),{name,status:f.status,round:b.round,place:b.place,entry:b.event})
 }
 return [...last.values()].filter(x=>['surrendered','retreated'].includes(x.status)&&!g.world.people?.[x.name]?.dead&&
 !g.duo.facts.some(f=>f.type==='NPC'&&identityOf(g,f.name)===x.name&&f.round>=x.round&&/\b(dead|deceased|killed)\b/i.test(f.text))).slice(-8).reverse()
}
export function recordStory(g,r,entry,round,legacy=false,names){
 if(!entry||entry.kind!=='story'||g.pending||g.enemy)return
 const d=g.duo
 const lines=entry.text.split(/(?<=[.!?])\s+|\n+/).map(x=>x.trim()).filter(x=>x.length>=12&&x.length<=320)
 const contacts=names||board(g).contacts.map(x=>x.name)
 const actors=[...new Set([...contacts,...(legacy?[]:rivals(g).map(x=>x.name))])]
 const valid=legacy?[]:validThreads(g)
 const strands=d.strands??=[]
 const known=new Set(valid.map(x=>x.id))
 const quote=t=>typeof t==='string'&&t.trim().length>=12&&t.length<=280&&entry.text.includes(t.trim())?t.trim():null
 const add=(kind,t,subject,seat)=>{
  if(!t||strands.slice(-80).some(x=>x.quote===t))return
  const id=entry.id+'.'+strands.slice(-30).filter(x=>x.entry===entry.id).length
  strands.push({id,kind,entry:entry.id,round,place:legacy?undefined:sector(g),quote:t,subject,seat,character:seat?g.players[seat].name:undefined,links:[]})
 }
 for(const x of (Array.isArray(r.callbacks)?r.callbacks:[]).slice(0,2)){
  const base=strands.find(a=>a.id===x?.id&&known.has(a.id)),t=quote(x?.quote)
  if(!base||!t||base.round>=round||base.links.some(l=>l.entry===entry.id)||uncertain.test(t))continue
  const common=[...terms(t)].filter(k=>terms(base.quote).has(k)&&!k.startsWith('~')&&k.length>=4)
  if(!(base.subject&&includesName(t,identityOf(g,base.subject)))&&common.length<2)continue
  const resolved=x.resolved===true&&/\b(reveals?|revealed|solved|proved|proves|identified|explains?|explained|turns out|found|repaid|settled|fulfilled|answered|confirmed|returned)\b/i.test(t)
  base.links.push({round,entry:entry.id,quote:t,resolved})
 }
 for(const t of lines){
  if(uncertain.test(t)||/["“”]/.test(t))continue
  const person=actors.find(x=>includesName(t,x)),who=seats.filter(k=>carries(g,k,t))
  for(const old of valid.filter(x=>x.subject&&includesName(t,identityOf(g,x.subject))&&x.round<round&&!x.links.some(l=>l.resolved)).slice(-2)){
   if(!cause.test(t)||old.quote===t)continue
   const src=strands.find(x=>x.id===old.id)
   if(!src.links.some(x=>x.entry===entry.id))src.links.push({round,entry:entry.id,quote:t,resolved:false})
  }
  const seat=who.length===1?who[0]:undefined
  if(puzzle.test(t))add('Mystery',t,person,seat)
  else if(cause.test(t)&&(seat||person))add('Choice',t,person,seat)
 }
 for(const seat of seats){
  const t=quote(r.personal?.[seat])
  if(t&&carries(g,seat,t))add('Personal',t,undefined,seat)
 }
 const decision=quote(r.decision)
 if(decision&&!uncertain.test(decision))add('Choice',decision,actors.find(x=>includesName(decision,x)),seats.find(k=>carries(g,k,decision)))
}
export function historyBrief(g,query){
 const all=validThreads(g),open=all.filter(x=>!x.links.some(l=>l.resolved))
 const evidence=recall(g,query,4,true)
 const matches=new Set(evidence.map(x=>x.entry).filter(Boolean))
 const relevant=x=>x.subject&&includesName(query,identityOf(g,x.subject))
 const hooks=open.filter(x=>x.round<g.duo.round&&(!x.seat||x.character===g.players[x.seat].name))
  .map(x=>({x,weight:(matches.has(x.entry)?10:0)+(relevant(x)?12:0)+(x.place===sector(g)?3:0)+(x.kind==='Mystery'?2:0)+Math.min(5,(g.duo.round-(x.links.at(-1)?.round||x.round))/3)}))
  .sort((a,b)=>b.weight-a.weight).slice(0,3).map(({x})=>({id:x.id,round:x.round,kind:x.kind,quote:x.quote,last:x.links.at(-1)?.quote}))
 return {evidence,hooks,returning:rivals(g).filter(x=>relevant({...x,subject:x.name})||g.duo.round-x.round>=3).slice(0,2)}
}
