import {sector} from './chronicle.mjs'
import {sightPenalty} from './ui5/field-rules.mjs'
const seats=['Seat1','Seat2']
const key=s=>String(s??'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const has=(s,n)=>!!n&&(' '+key(s)+' ').includes(' '+key(n)+' ')
const local=g=>!g.soloSeat&&g.duo?.situation?.place===sector(g)?g.duo.situation:null
const floor=s=>s?.match(/\b(?:[BL]\d+|(?:floor|level|sublevel) \d+|basement|rooftop)\b/i)?.[0].toUpperCase().replace(/^(?:LEVEL|FLOOR) /,'L').replace(/^SUBLEVEL /,'B')||''
const roomsInside=/\b(?:room|infirmary|atrium|workshop|armory|lobby|cafeteria|laboratory|clinic|office|storeroom|quarters|barracks|lounge|kitchen|warehouse|garage|crawlway)\b/i
const dim=/\b(?:dim(?:ly lit)?|faint glow|low light|poorly lit)\b/i
const dark=/\b(?:pitch.black|unlit|no light|in darkness|total darkness|in the dark|lights? (?:are |go |went )?out|completely dark|is dark)\b/i
const bright=/\b(?:brightly lit|well.lit|fully lit|lights? (?:come|flicker|are|switch) (?:back )?on|floodlit|illuminated|daylight)\b/i
const light=s=>dark.test(s)?'Dark':bright.test(s)?'Lit':dim.test(s)?'Dim':''
const sealed=/^(?:locked|sealed|jammed|welded shut|blocked|closed|destroyed)$/
const moved=/\b(?:enters?|moves?|go(?:es)?|climbs?|walks?|steps?|descends?|ascends?|cross(?:es)?|heads?|joins?|leaves?|exits?|follows?|returns?|runs?|crawls?|slips?|pushes?|reunites?|sneaks?)\b/i
export const exterior=s=>outside.test(position(s))
const outside=/\b(?:outdoors?|outside|in the open|open air|out in the open|on the surface|exposed to the sky|street|rooftop|roof|courtyard|parking lot|wasteland|on the road|above ground|not (?:inside|underground|indoors|sheltered))\b/i
const inside=/\b(?:indoors?|inside|under cover|underground|below ground|below deck|b\d+|basement|cellar|stairwell|bunker|vault interior|ventilation shaft|crawlspace|duct(?:work)?|tunnel|corridor|hallway|sublevel|sheltered|(?:control|pump|server|maintenance|storage|engine|generator|utility|exam|back|break) room)\b/i
// Only current positions count. A view of an entrance, a destination or an old
// room on a previous visit is not evidence that this player is sheltered.
function position(line){
 return String(line||'').split(/\b(?:looking|watching|facing|sees?|spots?|towards?|approach(?:es|ing)?|plans? to|about to|wants? to|trying to|near the entrance|beside the entrance|in front of|outside of the view)\b/i)[0]
}
export function cover(g,k,road=false){
 const w=g.world
 if(road)return ''
 if(!g.table?.adventure&&w.towns?.[w.place])return 'Town shelter'
 if(g.soloSeat)return g.soloShelter?'Inside the site':''
 const s=local(g)
 if(!s)return ''
 const here=position(s[k])
 if(outside.test(here)||/\b(?:not|no longer)\s+(?:in|at|on)\b/i.test(here))return ''
 const m=g.duo.interiors?.[sector(g)],id=m?.at?.[k]
 const room=m?.rooms?.find(r=>r.id===id)
 const place=room?.name||id||''
 if(outside.test(place))return ''
 if(inside.test(here)||inside.test(place)||roomsInside.test(place)||/\b(?:in|enters|into|within)\b/i.test(here)&&roomsInside.test(here))return 'Indoors'
 // Sometimes only one map pin exists. Require independent local evidence
 // connecting this player to the shared underground scene.
 const other=k==='Seat1'?'Seat2':'Seat1',near=String(s.nearby||'')
 const level=position(s[other]).match(/\b(?:b\d+|basement|underground|cellar|sublevel)\b/i)?.[0]
 if(level&&near.toLowerCase().includes(level.toLowerCase())&&!outside.test(near)&&
    (/\b(?:tile|tiled|floor|landing|stairs|pipe junction)\b/i.test(here)||
     new RegExp('\\b(?:beside|with|behind|alongside) '+other+'\\b','i').test(here)))return 'Underground'
 return ''
}

// Store light observations against a unique known room, never a declaration.
export function rememberLight(m,story){
 for(const sentence of story.text.split(/(?<=[.!?])\s+|\n/)){
  if(/[?"“”]|\b(?:not|never|if|would|could|might|may|was|were|formerly|rumor|wants?|tries|plans?)\b/i.test(sentence))continue
  const state=light(sentence)
  if(!state)continue
  let rooms=m.rooms.filter(z=>has(sentence,z.name)&&(!z.floor||!floor(sentence)||z.floor===floor(sentence)))
  if(!rooms.length&&/^(?:the )?lights? (?:come|go|flicker|switch)/i.test(sentence)&&m.at.Seat1&&m.at.Seat1===m.at.Seat2)rooms=m.rooms.filter(z=>z.id===m.at.Seat1)
  if(rooms.length===1)rooms[0].lighting={state,entry:story.id}
 }
}
function marker(g,m,s,k,line){
 const here=position(line),out=exterior(here),level=floor(here)
 const matches=m.rooms.filter(r=>has(here,r.name)&&(!level||!r.floor||floor(r.floor)===level))
 const pin=m.rooms.find(r=>r.id===m.at[k])
 const precise=matches.filter(r=>!/^([BL]\d+|(?:level|floor|sublevel) \d+)$/i.test(r.name))
 const specific=precise.filter(r=>!precise.some(z=>z!==r&&(has(z.name,r.name)&&z.name.length>r.name.length||level&&floor(z.floor)===level&&!r.floor&&z.name===r.name)))
 const room=out?matches.find(r=>outside.test(r.name)):pin||(specific.length===1?specific[0]:matches.length===1?matches[0]:null)
 const duct=!room&&here.match(/\b(?:crawlway duct|maintenance duct|ventilation duct|service crawlway|ventilation shaft)\b/i)?.[0]
 const protection=seats.includes(k)?cover(g,k):''
 const site=g.soloSeat?(g.soloShelter?'Indoor':'Outdoor'):out?'Outdoor':protection==='Underground'||/^B\d+|^BASEMENT/.test(level||floor(room?.floor||room?.name))||/\b(?:underground|below ground)\b/i.test(here)?'Underground':protection==='Town shelter'?'Town':protection||inside.test(here)||roomsInside.test(room?.name)?'Indoor':'Unknown'
 const source=room?.lighting
 const known=source&&!g.duo.amendments?.some(a=>a.entry===source.entry&&a.target==='Story')?source.state:''
 const sky=site==='Outdoor'&&!g.table?.adventure?(g.world.hour%24<6||g.world.hour%24>=19?'Dim':'Lit'):''
 const shared=(!m.at.Seat1||!m.at.Seat2||m.at.Seat1===m.at.Seat2)&&!m.rooms.some(r=>r.id!==room?.id&&has(s?.nearby,r.name))
 const lighting=known||light(here)||(shared&&light([s?.nearby,s?.hazard].join(' ')))||sky||'Unknown'
 const night=g.players[k]&&lighting==='Dark'&&!sightPenalty(g.players[k],true)
 return {room:room?.id||'',name:room?.name||duct||'',floor:level||floor(room?.floor||room?.name)||(protection==='Underground'?floor(s?.nearby):''),site,lighting,vision:night?'Night vision':lighting==='Dark'?'Blocked':lighting==='Dim'?'Limited':lighting==='Lit'?'Clear':'Unknown'}
}
function link(m,a,b){
 const different=a.floor&&b.floor&&a.floor!==b.floor
 const levelOnly=z=>z.floor&&floor(z.name)===z.floor&&/^(?:[bl]\d+|(?:level|floor|sublevel) \d+|b\d+ floor)$/i.test(z.name)
 const gap=a.room&&b.room&&a.room!==b.room&&!levelOnly(a)&&!levelOnly(b)
 const boundary=[a.site,b.site].includes('Outdoor')&&[a.site,b.site].some(x=>['Indoor','Underground'].includes(x))
 const paths=gap?m.routes.filter(e=>[e.a,e.b].includes(a.room)&&[e.a,e.b].includes(b.room)):[]
 const exits=paths.map(e=>m.objects.filter(o=>o.name===e.via&&[e.a,e.b].includes(o.room)))
 const closed=paths.length&&exits.every(list=>list.some(o=>sealed.test(o.status)))
 const open=exits.some(list=>list.some(o=>/^(?:open|breached|cleared)$/.test(o.status))&&!list.some(o=>sealed.test(o.status)))
 const together=!!a.room&&a.room===b.room&&!different&&!boundary&&!levelOnly(a)
 const range=different?'Different floors':paths.length?'Adjacent':gap?'Different rooms':boundary?'Across threshold':together?'Same room':a.floor&&a.floor===b.floor?'Same floor':'Unconfirmed'
 const blocked=!!(closed||different&&!open||boundary&&!open)
 const obstructed=gap&&!open
 const sight=blocked||obstructed||a.vision==='Blocked'||b.lighting==='Dark'&&a.vision!=='Night vision'?'Blocked':!together&&!open?'Unknown':a.vision==='Limited'||b.vision==='Limited'?'Limited':open?'Through opening':a.vision==='Unknown'?'Unknown':'Clear'
 return {range,sight,voice:blocked?'Blocked':together||open?'In reach':'Unknown',barrier:closed?paths[0].via:'',apart:!!(gap||different||boundary)}
}
export function space(g,m=g.duo?.interiors?.[sector(g)]){
 const s=local(g)
 const map=s&&m?m:{rooms:[],objects:[],routes:[],at:{}}
 const active=g.soloSeat?[g.soloSeat]:seats
 const players=Object.fromEntries(active.map(k=>[k,marker(g,map,s,k,s?.[k])]))
 const contacts=(s?.contacts||[]).filter(c=>c.name&&!/\b(dead|absent|departed|gone|fled|deceased)\b/i.test(c.state)).slice(-8).map(c=>{
  const where=marker(g,map,s,c.name,c.state)
  return {name:c.name,where,from:Object.fromEntries(active.map(k=>[k,link(map,where,players[k])]))}
 })
 if(g.soloSeat)return {players,contacts}
 return {players,contacts,party:Object.fromEntries(seats.map((k,i)=>[k,link(map,players[k],players[seats[1-i]])]))}
}
export function reach(g,who,to,snapshot=space(g)){
 if(who===to||g.soloSeat)return
 return seats.includes(to)?snapshot.party?.[who]:snapshot.contacts.find(c=>key(c.name)===key(to))?.from[who]
}
export function blockedClaim(g,who,npc,text,snapshot){
 const path=reach(g,who,npc,snapshot)
 if(!path)return false
 if(/\b(?:radio|intercom|comms|loudspeaker|over a speaker)\b/i.test(text)&&!/\b(?:sees|saw|spots|watches|witnesses)\b/i.test(text))return false
 return /\b(?:sees|saw|watches|watched|witnesses|witnessed|spots|spotted|notices|catches)\b/i.test(text)?path.sight==='Blocked':path.voice==='Blocked'
}
export function spatialConflict(g,reply){
 if(typeof reply?.story!=='string'||!local(g))return ''
 const snapshot=space(g)
 for(const t of reply.story.split(/(?<=[.!?])\s+|\n/)){
  if(/[?"“”]|\b(?:not|never|if|could|might|may|would|cannot|unable|without|recalls?|remembers?)\b/i.test(t)||/n['’]t\b/i.test(t))continue
  for(const k of seats){
   if(!has(t,k)&&!has(t,g.players[k].name))continue
   for(const c of snapshot.contacts){
    if(!has(t,c.name))continue
    const path=c.from[k]
    const observed=key(t).startsWith(key(c.name)+' ')&&/\b(?:sees|saw|spots|watches|notices|witnesses|hears|overhears|listens|catches)\b/i.test(t)
    const handoff=/\b(?:hands|passes|touches|injects|bandages|embraces)\b/i.test(t)
    if((observed&&blockedClaim(g,k,c.name,t,snapshot)||handoff&&path.apart)&&!moved.test(g.duo.job?.actions?.[k]||''))return c.name+' and '+k+' are separated or lack visibility. Respect the recorded route, light and hearing.'
   }
  }
 }
 return ''
}
export const spaceRules='Use space for current room, floor, light and range. Unknown means unconfirmed. Blocked sight prevents seeing, blocked voice prevents ordinary speech. Respect barriers for handoffs, overhearing and witnesses. Use explicit movement before changing rooms. Name the room when lighting changes. Do not infer exact distances.'

