import {rememberLight,exterior,spatialConflict} from './space112.mjs'
import {continuityIssues} from './memory92.mjs'
// Only public, completed observations become physical state. Old saves are projected on read.
import {features,status,survey} from './survey.mjs'
import {sector,sentences} from './chronicle.mjs'
import {seats,check,log} from './game.mjs'
import {catalog} from './ui4/items.mjs'
import {add,sync} from './characters.mjs'
import {localBodies} from './skirmish.mjs'
const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const has=(s,n)=>!!n&&(' '+norm(s)+' ').includes(' '+norm(n)+' ')
const title=s=>s.charAt(0).toUpperCase()+s.slice(1).toLowerCase()
const unsafe=/\b(?:not|never|might|may|failed|fails|tries|wants|rumou?r|imagined|previously|without|before|used to|yesterday|claims|told|asked|recalls|remembers)\b|n['’]t\b|\?/i
const bare=s=>sentences(s).filter(t=>!unsafe.test(t))
const floor=/^(?:b\d+|l\d+|level \d+|floor \d+|sublevel \d+|basement|rooftop)$/i
const closed=/^(?:locked|sealed|jammed|welded shut|blocked|closed|destroyed|emptied)$/
const changing=/\b(?:enters?|moves?|climbs?|walks?|takes? cover|heads?|follows?|cross(?:es)?|go(?:es)?|travels?|ascends?|descends?|returns?|steps?|runs?|leaves?|slips?|advances?|retreats?|jumps?|drops?|crawls?|pushes?|approaches?|sneaks?|explores?|checks? the route|joins?|opens?|passes? through)\b/i
const verbs={unlocks:'unlocked',locks:'locked',opens:'open',closes:'closed',welds:'welded shut',seals:'sealed',destroys:'destroyed',breaks:'broken',repairs:'repaired',restores:'repaired',disarms:'disarmed',disables:'disabled',activates:'active',restarts:'online',hacks:'hacked',clears:'cleared',empties:'emptied',deactivates:'disabled',breaches:'breached',rearms:'armed',restocks:'stocked'}
const items=[...Object.keys(catalog),'Power cell','Spool of signal wire','Service manual'].filter(k=>k!=='Unarmed')
const keyFor=(a,b)=>[norm(a),norm(b)].join('/')
const roomId=(name,f)=>keyFor(f,name)
function find(text){
 const hits=[]
 for(const [type,re] of features)for(const m of text.matchAll(re)){
  const start=m.index,end=start+m[0].length
  if(hits.some(x=>x.start<=start&&x.end>=end)||/\b(no|absent|missing|imaginary|not a) $/i.test(text.slice(0,start)))continue
  if(/^(port|safe|lock|switch|box|hall)$/i.test(m[0])&&!/\b(the|a|an|this|that|locked|open|empty|sealed|is|at|in) $/i.test(text.slice(0,start))&&start)continue
  const verb=text.slice(0,start).match(/\b(\w+) (?:the |a )?$/)?.[1]?.toLowerCase()
  const action=Object.hasOwn(verbs,verb)?verb:''
  const state=(action&&verbs[action])||(/^(?:(?: is| remains)? (?:welded|fused) shut)\b/i.test(text.slice(end))?'welded shut':'')||status(text,start,end)
  hits.push({name:title(m[0]),type,start,end,state,action})
 }
 return hits.sort((a,b)=>a.start-b.start)
}
function contents(t){
 const phrase=t.match(/^\s+(?:now |still )?(?:contains|holds|is stocked with|is restocked with|has)\s+(.+?)\.?$/i)?.[1]
 if(!phrase)return
 const stock={}
 for(const chunk of phrase.split(/,\s*(?:and )?| and /i)){
  const m=chunk.trim().match(/^([1-9]\d?|a|an|one|two|three|four|five|six)\s+(.+)$/i)
  if(!m)return
  const name=items.find(k=>[norm(k),norm(k)+'s'].includes(norm(m[2])))
  if(!name||stock[name])return
  stock[name]=Number(m[1])||({a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6})[m[1].toLowerCase()]
 }
 return stock
}
const blank=()=>({rooms:[],objects:[],routes:[],at:{}})
const exists=(g,n)=>!n.entry||!g.duo.amendments?.some(x=>x.entry===n.entry&&x.target==='Story')
function merge(g,m,text,round,entry,legacy=false,override=false){
 const warnings=[]
 for(const line of bare(text)){
  const hits=find(line)
  const levels=hits.filter(x=>x.type==='zone'&&floor.test(x.name))
  const zones=hits.filter(x=>x.type==='zone'&&!floor.test(x.name))
  if(!zones.length)zones.push(...levels)
  const named=seats.filter(k=>has(line,k)||has(line,g.players[k].name))
  const actor=named.length===1?named[0]:null
  const rooms=zones.map(z=>{
   const f=levels.length===1&&z!==levels[0]?levels[0].name.toUpperCase():''
   const matches=m.rooms.filter(x=>x.name===z.name&&(!f||f===x.floor))
   if(matches.length>1)return matches.find(x=>x.id===m.at[actor])
   if(matches.length)return matches[0]
   const o={name:z.name,id:roomId(z.name,f),floor:f,quote:line.slice(0,240),round,entry}
   m.rooms.push(o);return o
  }).filter(Boolean)
  const door=hits.find(x=>x.type==='exit')
  if(rooms.length===2&&/\b(?:leads? (?:to|into)|connects? (?:to|the)|opens? (?:into|onto|to)|through|joins?|between)\b/i.test(line)){
   const [a,b]=rooms
   if(!m.routes.some(e=>[e.a,e.b].includes(a.id)&&[e.a,e.b].includes(b.id)&&e.via===door?.name))
    m.routes.push({a:a.id,b:b.id,via:door?.name,entry,quote:line.slice(0,220)})
  }
  if(actor&&rooms.length&&[actor,g.players[actor].name].some(n=>norm(line).startsWith(norm(n)+' '))&&/\b(steps? into|enters?|reaches?|walks? into|moves? (?:to|into)|returns? to|is in|stands? in|waits? in|remains? in|is at|arrives? at|climbs? into)\b/i.test(line)){
   const prev=m.at[actor],dest=rooms.at(-1).id
   if(prev&&prev!==dest&&!override&&!legacy){
    const paths=m.routes.filter(e=>[e.a,e.b].includes(prev)&&[e.a,e.b].includes(dest))
    if(paths.length&&paths.every(e=>e.via&&m.objects.some(x=>x.name===e.via&&[prev,dest].includes(x.room)&&closed.test(x.status)&&!has(line,'unlocks')&&!has(line,'opens'))))
     warnings.push(actor+' cannot cross the blocked exit to '+rooms.at(-1).name+'.')
   }
   m.at[actor]=dest
  }
  for(const h of hits.filter(x=>x.type!=='zone')){
   const same=m.objects.filter(x=>x.name===h.name)
   let room=rooms[0]?.id||m.at[actor]||''
   if(!room&&same.length===1)room=same[0].room||''
   if(!rooms.length&&actor&&room&&same.length===1&&same[0].room&&same[0].room!==room&&h.action&&!legacy&&!override)warnings.push(actor+' is in a different room from '+h.name+'.')
   if(!room&&same.length>1)continue
   let o=same.find(x=>x.room===room)
   if(!o&&room&&same.length===1&&!same[0].room){
    o=same[0];o.room=room;o.id=keyFor(room,h.name)
   }
   if(!o){o={id:keyFor(room,h.name),room,type:h.type,name:h.name,status:'seen',history:[]};m.objects.push(o)}
   const after=line.slice(h.end),stock=h.type==='cache'?contents(after.replace(/^ in (?:the )?[a-z0-9 ]+? (?=contains|holds|is stocked|has )/i,' ')):null
   const need=after.match(/^\s+(?:requires|needs|accepts)\s+(?:a |the |an )?([\w -]{0,32}(?:keycard|key|badge|pass|code))\b/i)?.[1]
   const access=after.match(/^\s+(?:grants access to|recognizes)\s+(Seat1|Seat2)\b/i)?.[1]
   const state=h.state||((after.match(/^\s+in (?:the )?[\w ]+? (?:is|stands|remains) (locked|open|closed|sealed|empty|broken|online|offline|disarmed|disabled|destroyed|repaired|welded shut)\b/i)?.[1]||'').toLowerCase().replace(/^empty$/,'emptied'))
   const take=/\b(bags|pockets|collects|stows|takes|took|loots|picks up|recovers)\b/i.test(line.slice(0,h.start))&&/\b(from|out of|inside) (the )?$/i.test(line.slice(0,h.start))
   const change=state&&state!==o.status
   const impossible=o.status==='destroyed'&&(take||stock||change&&!['repaired'].includes(state))||
    o.status==='emptied'&&(take||stock||state==='stocked')&&!/restock|refill/i.test(line)||
    /^(?:locked|sealed|welded shut|blocked|jammed)$/.test(o.status)&&(take||['open','unlocked','breached'].includes(state)&&!/\b(unlocks?|cuts?|pries|breaches|repairs?|picks?|forces?|overrides?|unseals?|hacks?|bypasses?)\b/i.test(line))||
    /^(?:repaired|online|active|disarmed|cleared|disabled|hacked|open|unlocked|breached)$/.test(o.status)&&change&&!h.action&&/^(?:broken|offline|armed|active|locked|sealed|jammed|disabled|destroyed)$/.test(state)||
    stock&&o.stock&&!/restock|refill/i.test(line)&&Object.entries(stock).some(([k,v])=>o.stock[k]!==v)
   if(take&&o.room&&actor&&m.at[actor]&&m.at[actor]!==o.room&&!legacy)warnings.push(actor+' cannot take items from a different room.')
   if(impossible&&!override){if(!legacy)warnings.push(h.name+' was '+o.status+' at R'+o.round+'. Preserve that state or describe a valid change.');continue}
   if(!change&&!stock&&!need&&!access&&o.quote)continue
   if(o.quote)o.history=[...o.history,{round:o.round,status:o.status,quote:o.quote,entry:o.entry}].slice(-5)
   if(state&&!(o.status==='emptied'&&['open','searched','looted'].includes(state)))o.status=state
   if(stock){o.stock=stock;if(['seen','emptied'].includes(o.status))o.status='stocked'}
   if(['destroyed','emptied'].includes(o.status))o.stock={}
   if(need)o.requires=need
   if(access)o.access=[...new Set([...(o.access||[]),seats.find(k=>norm(k)===norm(access))])]
   Object.assign(o,{quote:line.slice(0,260),round,entry})
  }
 }
 return warnings
}
export function inside(g){
 const area=sector(g),saved=g.duo.interiors?.[area]
 if(saved)return structuredClone(saved)
 const m=blank()
 for(const r of g.duo.surveys?.[area]||[]){
  if(!exists(g,{entry:r.event}))continue
  merge(g,m,r.text,r.round,r.event,true)
 }
 if(!g.duo.surveys?.[area]?.length&&g.duo.situation?.place===area)merge(g,m,g.duo.situation.latest||"",g.duo.situation.round,undefined,true)
 for(const x of survey(g).nodes.slice().reverse()){
  if(x.type==='zone'||m.objects.some(o=>norm(o.name)===norm(x.name)))continue
  if(x.status==='seen'&&x.type==='site')continue
  const room=m.rooms.find(z=>norm(x.room)===norm(z.name))?.id||''
  m.objects.push({id:keyFor(room,x.name),name:x.name,room,type:x.type,status:x.status,quote:x.quote,round:x.round,history:[]})
 }
 // Historical lists are clues only. They may predate pickups and cannot mint loot.
 for(const o of m.objects)delete o.stock
 m.at={}
 const s=g.duo.situation
 if(s?.place===area)for(const k of seats){
  const hit=m.rooms.filter(z=>has(s[k],z.name))
  if(hit.length===1)m.at[k]=hit[0].id
 }
 return m
}
export function layout(g,m=inside(g)){
 const here=g.duo.situation?.place===sector(g)
 return {...m,at:here?m.at:{},area:sector(g),bodies:localBodies(g).map(({id,name,round,searched})=>({id,name,round,searched:!!searched}))}
}
export function localState(g){
 const m=layout(g),q=Object.values(g.duo.job?.actions||{}).join(' ')
 const sorted=m.objects.slice().sort((a,b)=>Number(has(q,b.name))-Number(has(q,a.name))||b.round-a.round)
 return {positions:m.at,rooms:m.rooms.slice(-15).map(r=>r.id),routes:m.routes.slice(-10).map(r=>[r.a,r.b,r.via]),objects:sorted.slice(0,18).map(o=>[o.room,o.name,o.status,o.requires,o.access,o.stock])}
}
export const placeRules='The interior is authoritative over old prose. Never replenish an empty container, reverse a repair, move a player without their action or cross a blocked exit. Describe actual positions as “Seat1 enters the pump room.” State objects in their rooms, e.g. “The steel locker in the pump room is locked.” Prefer “The steel locker is locked in the pump room.” When contents are clearly visible, use a complete single sentence like “The red locker contains 2 Stimpaks and 1 RadAway.” Leave known stock for Map collection. Do not duplicate it in loot or changes. Describe a discovered passage only after discovery. Avoid unearned player or NPC knowledge. Never invent a cost. Use concrete risk and consequence for all proposed checks.'
export function contradictions(g,r){
 if(!r?.story||g.enemy||r.enemy||r.check||r.checks?.length)return []
 const m=inside(g)
 if(g.duo.situation?.place!==sector(g))m.at={}
 const spatial=spatialConflict(g,r)
 const old={...m.at},warnings=continuityIssues(g,r,m,changing)
 if(spatial)warnings.push(spatial)
 warnings.push(...merge(g,m,r.story,g.duo.round))
 for(const k of seats){
  const other=seats.find(x=>x!==k)
  if(old[k]&&old[other]&&old[k]!==old[other]&&m.at[k]!==m.at[other]&&bare(r.story).some(t=>has(t,k)&&has(t,other)&&/\b(hands|passes|gives|embraces|touches|injects|bandages|high.fives)\b/i.test(t)))warnings.push('Physical interaction requires a reunion. Keep distinct rooms separate.')
 }
 for(const k of seats){
  const t=g.duo.job?.actions?.[k]
  if(t&&old[k]&&old[k]!==m.at[k]&&!changing.test(t))warnings.push(k+' did not choose to leave the previous room.')
  const claimed=m.rooms.filter(z=>has(r.situation?.[k],z.name))
  if(m.at[k]&&claimed.length===1&&claimed[0].id!==m.at[k])warnings.push(k+' position conflicts with the last confirmed room. Omit that position or describe the move.')
 }
 for(const p of g.trail?.people||[])if(p.status==='dead'&&bare(r.story).some(t=>norm(t).startsWith(norm(p.name)+' ')&&/^(speaks|walks|moves|attacks|says|replies|runs|shoots|answers|stands up)\b/.test(norm(t).slice(norm(p.name).length+1))))warnings.push(p.name+' is dead and cannot act.')
 for(const s of bare(r.story)){
  const t=s.match(/^(Seat1|Seat2) (?:has|is down to|now has) (\d+) (HP|hit points|rounds|shots|caps)(?: left| remaining)?[.!]?$/i)
  if(t){
   const k=seats.find(a=>norm(a)===norm(t[1])),p=g.players[k],v=norm(t[3])
   const value=v==='caps'?p.stock.Caps||0:v==='hp'||v==='hit points'?p.hp:p.ammo
   if(Number(t[2])!==value)warnings.push('Omit unsupported '+t[3]+' totals for '+k+'. Report changes only. The table calculates balances.')
  }
  for(const o of m.objects.filter(x=>x.type==='cache'&&x.stock&&Object.keys(x.stock).length&&has(s,x.name))){
   if(/\b(contains|holds|is stocked with)\b/i.test(s)&&(Array.isArray(r.changes)?r.changes:[]).some(c=>['gain','loot','take'].includes(c?.action)&&Object.keys(o.stock).some(i=>norm(c.item)===norm(i))))warnings.push('Leave the contents in '+o.name+' for the map. Do not award them again.')
  }
 }
 return warnings
}
export function rememberInterior(g,m,story,plan){
 if(g.enemy||g.pending)return
 const area=sector(g)
 merge(g,m,story.text,g.duo.round,story.id)
 rememberLight(m,story)
 for(const line of plan?.lines||[])for(const hit of line.matchAll(/\+(\d+) (.+?) \(\d+ left\)/g)){
  const [,n,item]=hit
  for(const s of bare(story.text)){
   const actor=line.split(' · ')[0]
   const found=m.objects.filter(o=>o.stock&&['from the ','out of the ','from ','out of '].some(prefix=>has(s,prefix+o.name))&&(has(s,item)||has(s,item+'s'))&&(!o.room||!m.at[actor]||o.room===m.at[actor]))
   if(found.length!==1)continue
   const o=found[0]
   check(o.stock[item]>=Number(n),'The container cannot supply that pickup. Retry the saved turn.')
   o.stock[item]-=Number(n);if(!o.stock[item])delete o.stock[item]
   if(!Object.keys(o.stock).length)o.status='emptied'
   o.round=g.duo.round;o.entry=story.id;o.quote=s.slice(0,260);break
  }
 }
 for(const k of seats){
  const s=g.duo.situation
  if(s?.place!==area)continue
  if(exterior(s[k])&&!exterior(m.rooms.find(x=>x.id===m.at[k])?.name)){delete m.at[k];continue}
  if(!m.at[k]&&s[k]&&!/\b(?:toward|near|approaching|watching|past|leaving|outside)\b/i.test(s[k])){
   const matches=m.rooms.filter(z=>has(s[k],z.name)&&has(story.text,z.name)&&has(story.text,k))
   if(matches.length===1)m.at[k]=matches[0].id
  }
  const room=m.rooms.find(x=>x.id===m.at[k])
  if(room&&!has(s[k],room.name)){s[k]=room.name+(room.floor?' · '+room.floor:'');(s.updated??={})[k]=g.duo.round}
 }
 ;(g.duo.interiors??={})[area]=m
}
export function correctInterior(g,entry,note,target){
 const area=sector(g),m=inside(g)
 if(target!=='Story'){
  const z=m.rooms.filter(r=>has(note,r.name))
  if(z.length===1)m.at[target]=z[0].id
  else delete m.at[target]
 }else{
  if(![...m.rooms,...m.objects].some(x=>x.entry===entry)&&g.log.findLast(x=>x.kind==='story')?.id!==entry)return
  for(const o of m.objects)if(o.entry===entry&&!o.collected&&has(note,o.name)){
   const prev=o.history.pop()
   Object.assign(o,prev||{status:'seen',quote:'Earlier sighting corrected.',entry:undefined})
   delete o.stock;delete o.requires;delete o.access
  }
  m.routes=m.routes.filter(x=>x.entry!==entry||!x.via||!has(note,x.via))
  // A correction may describe a state but cannot create collectible resources.
  const before=structuredClone(m)
  merge(g,m,note,g.duo.round,entry,false,true)
  for(const o of m.objects){const old=before.objects.find(x=>x.id===o.id);if(old?.stock)o.stock=old.stock;else delete o.stock}
 }
 ;(g.duo.interiors??={})[area]=m
}
export function collect(g,who,b){
 const m=layout(g),p=g.players[who],d=g.duo
 check(b.area===m.area&&b.tableId===g.table.id&&b.roundId===d.id&&!d.job&&!g.pending&&!g.enemy&&!Object.keys(d.plans).length&&!Object.keys(g.offers).length&&p.hp,'Finish this turn and reopen the map.')
 const o=m.objects.find(x=>x.id===b.object)
 check(o?.stock&&Object.keys(o.stock).length&&!closed.test(o.status)&&o.entry===b.entry,'That container is unavailable or has changed.')
 check(!o.room||m.at[who]===o.room,'Move into that room first.')
 check(!o.requires||o.access?.includes(who)||['open','unlocked','hacked','breached'].includes(o.status)||Object.keys(p.stock).some(i=>norm(i)===norm(o.requires)&&p.stock[i]),'Access required.')
 for(const [id,qty] of Object.entries(o.stock)){check(items.includes(id)&&qty>0&&qty<=99);add(p.stock,id,qty)}
 sync(p)
 const text=who+' emptied the '+o.name+' · '+Object.entries(o.stock).map(([k,v])=>v+' × '+k).join(', ')
 log(g,who,text,'event')
 o.history.push({round:o.round,entry:o.entry,quote:o.quote,status:o.status})
 Object.assign(o,{status:'emptied',stock:{},collected:true,quote:text,round:d.round,entry:g.log.length})
 delete m.area;delete m.bodies
 ;(d.interiors??={})[sector(g)]=m
}
export function freeLook(g,text){
 const t=norm(text).replace(/^i /,'')
 if(!/^(inspect|look at|read|check|count|review) (the )?/.test(t))return false
 const name=t.replace(/^(inspect|look at|read|check|count|review) (the )?/,'')
 return inside(g).objects.some(x=>name===norm(x.name)&&!['danger'].includes(x.type)&&!['armed','active'].includes(x.status))
}
export function reservedStock(g,text,item,action,who){
 if(!text||!/(?:contains|holds|stocked with|from|out of|inside|in the)\b/i.test(text))return false
 for(const line of bare(text)){
  if(!has(line,item)&&!has(line,item+'s'))continue
  const caches=find(line).filter(h=>h.type==='cache')
  if(!caches.length)continue
  if(/\b(contains|holds|is stocked with)\b/i.test(line))return true
  const m=layout(g)
  for(const c of caches){
   const matches=m.objects.filter(o=>o.name===c.name)
   if(!matches.length)continue
   const nearby=matches.filter(o=>!o.room||o.room===m.at[who])
   if(nearby.length!==1)return true
   const o=nearby[0]
   if(closed.test(o.status)||o.stock&&(!o.stock[item]||action==='loot'||!/(?:from|out of)\b/i.test(line)))return true
  }
 }
 return false
}
