import {sector,sentences,reconcilePositions} from './chronicle.mjs'
import {hazards} from './conditions.mjs'
import {seats} from './game.mjs'

const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const title=s=>s.charAt(0).toUpperCase()+s.slice(1)
export const features=[
 ['zone',/\b(?:(?:floor|level) \d+|L\d+ (?:landing|hallway)|B\d+ (?:pipe junction|landing|floor|sublevel)|(?:radio|transmitter|generator|boiler|control|pump|storage|server|engine|relay|security|break|waiting|operating|medical|maintenance|power|dining) room|pipe junction|left wall|right wall|loading bay|service crawlway|(?:north|east|west|south|main|service|maintenance|dark|upper|lower) (?:hallway|passage|corridor|tunnel)|infirmary|atrium|workshop|basement|rooftop|armory|lobby|catwalk|stairwell|landing|corridor|garage|courtyard|cafeteria|vault entrance|(?:main |central |security |service |east |west |north |south )?hall|(?:east|west|north|south) wing|laboratory|clinic|office|storeroom|quarters|barracks|lounge|kitchen|warehouse|(?:B|L)\d+|sublevel \d+)\b/gi],
 ['exit',/\b(?:(?:steel|reinforced|maintenance|blast|security|service|access|vault|emergency|freight|exit|wooden|side|bulkhead|roof|north|south|east|west) )?(?:door|hatch|gate|ladder|elevator|stairs|bulkhead|manhole|hidden passage|secret passage|concealed passage|hidden stairway)\b/gi],
 ['device',/\b(?:(?:security|maintenance|control|master|access|wall|office|relay|service|power) )?(?:terminal|keypad|console|port|switch|breaker|lock|generator|turret|security camera|reactor|pump|alarm|fuse panel)\b/gi],
 ['cache',/\b(?:(?:steel|metal|medical|supply|ammo|first aid|tool|foot|storage|wall|military|red|blue|green|yellow) )?(?:crate|chest|locker|safe|box|cabinet|trunk|cache|toolbox|footlocker|strongbox|duffel bag)\b/gi],
 ['danger',/\b(?:tripwire|pressure plate|bear trap|frag mine|booby trap|gas leak|radiation leak|laser grid|collapsed ceiling|rubble|exposed wires|flooding|fire hazard)\b/gi]
]
const stateWord='unlocked|locked|welded shut|breached|sealed|jammed|blocked|closed|open(?:ed)?|empty|emptied|looted|searched|disarmed|disabled|destroyed|repaired|active|offline|online|broken|damaged|powered|cleared|deactivated|armed|hacked|functional|destroyed'
export function status(line,start,end){
 const before=line.slice(0,start),after=line.slice(end)
 const match=after.match(new RegExp('^\\s+(?:(?:is|was|sits|hangs|remains|stands|lies|now|still|has been|wide|firmly) +)*('+stateWord+')\\b','i'))||before.match(new RegExp('\\b('+stateWord+') +$','i'))
 if(/\b(?:not|never|no longer|isn.t|wasn.t|hasn.t|without)\b/i.test(before.slice(-24)+after.slice(0,18)))return ''
 const verb=before.match(/\b(opens|closes|empties|unlocks|locks|searches|disarms|disables|loots) (?:the )?$/i)?.[1].toLowerCase()
 const word=match?.[1].toLowerCase()||({opens:'open',closes:'closed',empties:'emptied',unlocks:'unlocked',locks:'locked',searches:'searched',disarms:'disarmed',disables:'disabled',loots:'looted'})[verb]
 return word==='opened'?'open':word==='empty'?'emptied':word||''
}
const scene=g=>g.duo.situation?.place===sector(g)?reconcilePositions(g,g.duo.situation):null
function signals(g,s){
 const records=g.duo.surveys?.[sector(g)]||[]
 if(records.length||!s)return records
 return [{text:[s.nearby,...seats.map(k=>s[k]),s.latest].filter(Boolean).join('\n'),round:s.round,event:g.log.findLast(x=>x.kind==='story')?.id}]
}
// Preserve only visible, mappable evidence. Rebuild on read so corrections supersede old signals.
export function rememberSurvey(g,r){
 if(g.pending)return
 const d=g.duo,area=sector(g),event=g.log.findLast(x=>x.kind==='story')?.id
 const rows=signals(g,scene(g)).map(x=>x.event===event&&!d.surveys?.[area]?{...x,event:g.log.filter(e=>e.kind==='story').at(-2)?.id}:x).filter(x=>x.event!==event)
 const text=sentences(r.story).filter(line=>features.some(([,re])=>line.match(re))).join('\n').slice(0,2200)
 if(text)rows.push({text,round:d.round,event})
 if(rows.length)(d.surveys??={})[area]=rows.slice(-100)
}
const group=name=>features.find(([,re])=>name.match(re))?.[0]||'site'
export function survey(g){
 const s=scene(g),area=sector(g),local=g.table?.adventure?g.table.adventure.id+':'+(g.table.adventure.side||(g.table.adventure.hub?'hub-':'')+g.table.adventure.index):area
 const nodes=new Map(),links=new Map()
 function put(name,type,change,quote,round,room=''){
  const id=key(room+' '+name),prev=nodes.get(id)
  if(!id||!name)return
  if(prev&&prev.round>round&&!['emptied','destroyed','disarmed','disabled'].includes(change))return id
  const fixed=prev&&['emptied','destroyed','disarmed','disabled'].includes(prev.status)&&change!=='repaired'
  if(fixed||prev&&prev.status!=='seen'&&(!change||change==='found'))return id
  nodes.delete(id);nodes.set(id,{id,name:title(name),type,status:change||'seen',quote:quote.slice(0,280),round,room})
  return id
 }
 const link=(a,b,quote)=>{if(a&&b&&a!==b)links.set([a,b].sort().join('|'),{a,b,quote:quote.slice(0,200)})}
 for(const row of signals(g,s)){
  const fix=g.duo.amendments?.filter(c=>c.target==='Story'&&c.entry===row.event)||[]
  for(const line of sentences([row.text,...fix.map(x=>x.note)].join('\n'))){
   const found=[]
   for(const [type,re] of features)for(const hit of line.matchAll(re)){
    if(/\b(?:no|not a|without a|imaginary|missing|absent) $/i.test(line.slice(0,hit.index)))continue
    const name=hit[0],end=hit.index+name.length
    if(/^(?:safe|port|lock|switch|box|room)$/i.test(name)&&!/\b(?:the|a|an|this|that|your|my|locked|open|empty|sealed) $/i.test(line.slice(0,hit.index)))continue
    const id=put(name,type,status(line,hit.index,end),line,row.round)
    found.push({id,start:hit.index,end})
   }
   found.sort((a,b)=>a.start-b.start)
   for(let i=1;i<found.length;i++){
    const a=found[i-1],b=found[i]
    if(/\b(?:leads? to|leads? into|opens? (?:to|into|onto)|connects? to|beside|under|at|next to|near|inside|through|above|below|beyond|behind|in|past|down to|up to|into|off|along)\b/i.test(line.slice(a.end,b.start)))link(a.id,b.id,line)
   }
  }
 }
 for(const x of g.trail?.sites||[])if(x.area===local){
  if(x.room){nodes.delete(key(x.name));put(x.room,'zone','',x.quote,x.round)}
  const id=put(x.name,group(x.name),x.status,x.quote,x.round,x.room)
  if(x.room)link(key(x.room),id,x.quote)
 }
 for(const h of hazards(g))put(h.name,'danger',h.cleared?'cleared':h.type,h.quote,g.duo.round)
 const positions=Object.fromEntries(seats.map(k=>[k,s?.[k]||'Position unconfirmed']))
 const list=[...nodes.values()].slice(-36).reverse()
 for(const item of list){
  item.occupants=seats.filter(k=>!seats.includes(positions[k])&&(' '+key(positions[k])+' ').includes(' '+key(item.name)+' ')&&(!item.room||key(positions[k]).includes(key(item.room)))&&!/\b(?:toward|past|away from|left the|watching|approaching)\b/i.test(positions[k]))
  item.near=[...links.values()].filter(l=>l.a===item.id||l.b===item.id).map(l=>nodes.get(l.a===item.id?l.b:l.a)?.name).filter(Boolean)
 }
 const battles=(g.duo.battles||[]).filter(b=>b.place===local).slice(-5).flatMap(b=>b.foes.map(f=>({name:f.name,status:f.status,round:b.round})))
 return {area,positions,nodes:list,battles,links:[...links.values()].filter(l=>list.some(x=>x.id===l.a)&&list.some(x=>x.id===l.b))}
}
export function mapBrief(g){
 const m=survey(g)
 return m.nodes.slice(0,10).map(x=>[x.room,x.name,x.status,...x.near.slice(0,2)].filter(Boolean).join(' · '))
}
