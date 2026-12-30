import {blockedClaim} from './space112.mjs'
// Public facts only. Model suggestions never create goods or deduct money here.
import {seats,log,check} from './game.mjs'
import {places} from './ui4/valley.mjs'
import {randomInt} from 'node:crypto'
import {add} from './characters.mjs'
import {exposure} from './survival.mjs'
const cut=(s,n=64)=>typeof s==='string'?s.trim().slice(0,n):''
const key=s=>cut(s).toLowerCase().replace(/[’']/g,'').replace(/\W+/g,' ').trim()
const rows=(x,n)=>Array.isArray(x)?x.slice(0,n):[]
const includes=(q,n)=>!!key(n)&&(' '+q.toLowerCase().replace(/[’']/g,'').replace(/\W+/g,' ')+' ').includes(' '+key(n)+' ')
const fact=(story,line)=>line.length>=12&&story.includes(line)&&!/\b(?:if|maybe|might|could|would|will|never|didn['’]t|doesn['’]t|isn['’]t|not|unless|almost|intends?|plans? to|tries to)\b|\?/i.test(line)
const here=g=>g.table?.adventure?g.table.adventure.id+':'+(g.table.adventure.side||(g.table.adventure.hub?'hub-':'')+g.table.adventure.index):g.world.place
const area=g=>g.table?.adventure?g.table.name+' · Scene '+(g.table.adventure.index+1):places[g.world.place].name
const book=g=>g.trail??={sites:[],people:[],evidence:[],incidents:[],rumors:[]}
const stock=(g,id)=>[...seats.filter(s=>g.players[s].stock[id]>0),...(g.loot[id]?['Shared']:[])]
const idOf=(g,item)=>[...Object.keys(g.loot),...seats.flatMap(s=>Object.keys(g.players[s].stock))].find(x=>key(x)===key(item))
export function fieldRecords(g){
 const d=g.trail||{sites:[],people:[],evidence:[],incidents:[],rumors:[]}
 const local=d.sites.filter(x=>x.area===here(g))
 const companion=g.world.companion?g.world.people[g.world.companion]:null
 return {here:area(g),sites:[...local.slice(-12).reverse(),...d.sites.filter(x=>x.area!==here(g)).slice(-12).reverse()],
  people:d.people.slice(-20).reverse(),evidence:d.evidence.slice(-24).reverse().map(x=>({...x,held:stock(g,x.name)})),
  incidents:d.incidents.slice(-16).reverse().map(x=>({...x,held:x.item?stock(g,x.item):[]})),
  rumors:d.rumors.filter(x=>x.due<=g.world.hour).slice(-6).reverse(),
  bounty:Object.fromEntries(seats.map(s=>[s,d.incidents.filter(x=>x.seat===s&&!x.settled).reduce((n,x)=>n+x.bounty,0)])),
  ally:companion?.kit?{name:g.world.companion,...companion.kit}:null}
}
export function localBrief(g,query){
 const f=fieldRecords(g),match=x=>includes(query,x.name),related=k=>[...(g.trail?.[k]||[])].reverse().filter(match)
 return {location:f.here,sites:[...related('sites'),...f.sites.filter(x=>x.area===here(g)&&!match(x))].slice(0,7),people:[...related('people'),...f.people.filter(x=>!match(x)&&(x.area===here(g)||x.status==='dead'))].slice(0,8),
  clues:f.evidence.filter(x=>match(x)||x.held.length||x.area===here(g)).slice(0,6),
  bounty:f.bounty,incidents:f.incidents.filter(x=>!x.settled).slice(0,4),rumors:f.rumors.slice(0,3),ally:f.ally}
}
const status={
 dead:/\b(?:dead|died|dies|killed|lifeless)\b/i,wounded:/\b(?:wound|injur|bleed|hurt|unconscious|critical|collapses|bleeds|dying)/i,
 stable:/\b(?:stable|stabiliz|recovers|healed|steadies|healthy)/i,moved:/\b(?:moves|arrives|leaves|walks|travels|flees|reaches|returns|enters|left)\b/i,
 emptied:/\b(?:empty|emptied|cleared out|nothing left|stripped bare)\b/i,searched:/\b(?:searched|searches|looted|checks|examines|inspects)\b/i,
 destroyed:/\b(?:destroyed|wrecked|burned down|demolished|shattered)\b/i,disabled:/\b(?:disabled|off|severed|cut|dead|broken|damaged|buckles)\b/i,
 repaired:/\b(?:repaired|fixed|restored|online|rebuilds|refilled|restocked)\b/i,locked:/\b(?:locked|sealed|barred)\b/i,open:/\b(?:opened|opens|unlocked|open|unlocks)\b/i,
 found:/\b(?:finds|found|reveals|inside|holds|contains|reads|discovers|writes|records|shows|printed|marked|takes|bags|pockets|learns|written)\b/i
}
const normalized=s=>String(s).toLowerCase().replace(/[’']/g,'').replace(/\W+/g,' ').trim()
const source=(g,story,item)=>(g.trail?.sites||[]).filter(x=>x.area===here(g)&&String(story).split(/(?<=[.!?])\s+|\n/).some(q=>{
 const line=' '+normalized(q)+' '
 return (includes(q,item)||includes(q,item+'s'))&&['from ','from the ','out of the '].some(p=>line.includes(' '+p+key(x.name)+' '))&&(!x.room||includes(q,x.room)||!g.trail.sites.some(y=>y!==x&&y.area===x.area&&key(y.name)===key(x.name)))
}))
export function depleted(g,story,item){
 const hits=source(g,story,item)
 return hits.length===1&&['emptied','destroyed'].includes(hits[0].status)
}
const subject=(q,n,pattern)=>new RegExp('(?:^| )'+key(n)+' '+pattern+'(?: |$)').test(normalized(q))
function saveFact(g,type,name,state,quote,room,contents){
 const d=book(g),list=d[type],areaId=here(g)
 const i=list.findIndex(x=>key(x.name)===key(name)&&(type!=='sites'||x.area===areaId&&key(x.room)===key(room)))
 const prior=list[i]
 if(prior&&(prior.quote===quote||prior.status==='dead'||['emptied','destroyed'].includes(prior.status)&&state!=='repaired'))return
 const x={name,status:state,quote,room,area:areaId,location:area(g),round:g.duo.round,first:prior?.first||area(g),past:prior?[...prior.past,prior.quote].slice(-3):[]}
 if(type==='sites'){
  x.contents=['destroyed','emptied'].includes(state)?[]:prior?.contents||[]
  if(!['destroyed','emptied'].includes(state)&&Array.isArray(contents)){
   const seen=[]
   for(const c of rows(contents,10)){
    const item=cut(c?.item),qty=c?.qty
    if(!item||!Number.isInteger(qty)||qty<1||qty>99||seen.some(y=>key(y.item)===key(item)))continue
    if(includes(quote,qty+' '+item)||includes(quote,qty+' '+item+'s'))seen.push({item,qty})
   }
   if(seen.length)x.contents=seen
  }
 }
 if(i>=0)list.splice(i,1)
 list.push(x);if(list.length>200)list.shift()
}
export function rememberWorld(g,r,plan){
 if(g.pending||g.enemy)return
 const story=String(r.story),d=book(g)
 const claim=r.control,faction=cut(claim?.faction,45),sentence=cut(claim?.quote,240)
 if(!g.table?.adventure&&Object.hasOwn(g.world.factions,faction)&&fact(story,sentence)&&subject(sentence,faction,'(?:take|takes|took|seize|seizes|seized|capture|captures|captured|occupy|occupies|occupied)(?: control of)? (?:the )?'+key(area(g)))){
  ;(g.world.control??={})[here(g)]=faction
  log(g,'Territory',area(g)+' · '+faction+' in control','event')
 }
 for(const o of rows(r.records,8)){
  const name=cut(o?.name),state=cut(o?.status,14),quote=cut(o?.quote,280),room=cut(o?.room)
  if(name.length<3||!fact(story,quote)||!includes(quote,name)||!Object.hasOwn(status,state)||!status[state].test(quote))continue
  const loc=room&&includes(story,room)?room:''
  if(o.type==='npc'&&['dead','wounded','stable','moved'].includes(state)&&!seats.some(s=>[key(s),key(g.players[s].name)].includes(key(name)))){
   const predicates={dead:'(?:is |was |falls |lies |has )?(?:dead|died|dies|killed|lifeless)',wounded:'(?:is |was |lies |has been )?(?:wounded|injured|bleeding|hurt|unconscious|critical|collapses|bleeds|dying)',stable:'(?:is |was |has )?(?:stable|stabilized|recovers|healed|steadies|healthy)',moved:'(?:moves|arrives|leaves|walks|travels|flees|reaches|returns|enters|left)'}
   if(!subject(quote,name,predicates[state])||state==='dead'&&subject(quote,name,'killed'))continue
   saveFact(g,'people',name,state,quote,loc)
   if(state==='moved'&&!g.table?.adventure&&Object.hasOwn(g.world.people,name)&&!g.world.people[name].dead&&g.world.companion!==name){
    const dest=Object.keys(places).find(id=>subject(quote,name,predicates.moved+' (?:to |at |into )?'+key(places[id].name))&&!subject(quote,name,'(?:leaves|left)'))
    if(dest){g.world.people[name].place=dest;const npc=d.people.find(x=>key(x.name)===key(name));npc.area=dest;npc.location=places[dest].name}
   }
   if(d.people.find(p=>key(p.name)===key(name))?.status==='dead'&&Object.hasOwn(g.world.people,name)){
    g.world.people[name].dead=true
    if(name===g.world.companion)g.world.companion=null
   }
  }
  if(o.type==='site'&&['emptied','searched','destroyed','disabled','repaired','locked','open','found'].includes(state))saveFact(g,'sites',name,state,quote,loc,o.contents)
  if(o.type==='clue'&&state==='found')saveFact(g,'evidence',idOf(g,name)||name,state,quote,loc)
 }
 // Also index acquired physical evidence when the GM omitted a record.
 for(const line of plan?.lines||[])for(const m of line.matchAll(/\+\d+ (.+?) \(\d+ left\)/g)){
  const name=m[1],hits=source(g,story,name)
  if(hits.length===1&&hits[0].contents){
   const c=hits[0].contents.find(x=>key(x.item)===key(name))
   if(c){c.qty=Math.max(0,c.qty-parseInt(m[0],10));hits[0].contents=hits[0].contents.filter(x=>x.qty)}
  }
  if(!/manual|note|badge|key|holotape|password|letter|recording|ledger|map|terminal log|data chip|tape\b/i.test(name))continue
  const sentence=story.split(/(?<=[.!?])\s+|\n/).find(x=>includes(x,name))
  if(sentence&&!d.evidence.some(x=>key(x.name)===key(name)))saveFact(g,'evidence',name,'found',cut(sentence,280),'')
 }
 for(const o of rows(r.incidents,2)){
  const seat=o?.player,quote=cut(o?.quote,240),witness=cut(o?.witness,45),faction=cut(o?.faction,45)
  if(seats.includes(seat)&&blockedClaim(g,seat,witness,quote))continue
  if(!seats.includes(seat)||!fact(story,quote)||!includes(quote,seat)&&!includes(quote,g.players[seat].name)||!includes(quote,witness)||witness.length<3||!/\b(?:sees|saw|watches|watched|catches|caught|witnesses|witnessed|spots|spotted)\b/i.test(quote))continue
  if(!/\b(?:steals?|stealing|stole|stolen|robs?|robbed|attacks?|attacked|murders?|murdered|assaults?|assaulted)\b/i.test(quote)||d.incidents.some(x=>x.quote===quote))continue
  if(![seat,g.players[seat].name].some(n=>key(n)!==key(witness)&&subject(quote,n,'(?:steals?|stealing|stole|robs?|robbed|attacks?|attacked|murders?|murdered|assaults?|assaulted)')))continue
  if(!subject(quote,witness,'(?:of (?:the )?'+key(faction)+' )?(?:sees|saw|watches|watched|catches|caught|witnesses|witnessed|spots|spotted)'))continue
  const item=idOf(g,o.item),stolen=item&&includes(quote,item)&&g.players[seat].stock[item]&&/\b(?:steal|stole|rob)/i.test(quote)?item:''
  const known=Object.hasOwn(g.world.factions,faction)&&includes(quote,faction)
  const bounty=known?(/murder/i.test(quote)?50:15):0
  d.incidents.push({seat,witness,quote,item:stolen,location:area(g),bounty,faction:known?faction:'',round:g.duo.round})
  d.rumors.push({due:g.world.hour+3,text:witness+' at '+area(g)+' · '+quote})
  if(known&&r.reputation?.faction!==faction)g.world.factions[faction].rep=Math.max(-5,g.world.factions[faction].rep-1)
  log(g,'Witness',witness+' identified '+seat+(bounty?' · '+faction+' bounty +'+bounty+' caps':''),'event')
 }
 for(const s of seats){
  const quote=cut(r.exposure?.[s],200)
  if(fact(story,quote)&&includes(quote,s)&&/\b(?:infected bite|bitten|infected wound|contaminated water|raw sewage)\b/i.test(quote))exposure(g.players[s],'Wound infection')
 }
}
export function settleBounty(g,who){
 const w=g.world,faction=w.towns[w.place]?.faction
 const open=book(g).incidents.filter(x=>x.seat===who&&x.faction===faction&&!x.settled)
 const amount=open.reduce((n,x)=>n+x.bounty,0)
 check(!g.table?.adventure&&faction&&amount>0&&g.players[who].stock.Caps>=amount&&!g.offers[who],'Check your bounty, caps and active trade.')
 add(g.players[who].stock,'Caps',-amount)
 for(const x of open)x.settled=true
 log(g,who,'Paid '+amount+' caps to clear the '+faction+' bounty.','event')
}
export function equipAlly(g,name){
 const npc=g.world.people[name]
 return npc.kit??={hp:8,maxHP:8,weapon:name==='Moss'?'Hunting rifle':'Pipe pistol',ammo:12,ammoType:name==='Moss'?'.308 rounds':'.38 rounds',wounds:0}
}
export function supportAlly(g,who,kind){
 const name=g.world.companion
 check(name&&['ammo','heal'].includes(kind),'No matching companion.')
 const p=g.players[who],ally=equipAlly(g,name),id=kind==='ammo'?ally.ammoType:'Stimpak'
 check(!g.offers[who]&&p.stock[id]&&(kind==='ammo'||ally.hp<ally.maxHP),'Check your supplies and active trade.')
 const n=kind==='ammo'?Math.min(6,p.stock[id]):1
 add(p.stock,id,-n)
 if(kind==='ammo'){ally.ammo+=n;if(infoAmmo(p)===id)p.ammo=p.stock[id]||0}
 else{ally.hp=Math.min(ally.maxHP,ally.hp+4);ally.wounds=Math.max(0,ally.wounds-1)}
 log(g,who,'Used '+n+' × '+id+' to support '+name+'.','event')
}
import {gun} from './ui4/items.mjs'
const infoAmmo=p=>p.managed?gun(p).ammo:null
export const continuityRules='Use fieldRecords and conditions as established public history. Do not respawn emptied containers, reset damaged fixtures, resurrect dead NPCs, or repeat discoveries. Respect ownership, injuries, witnesses, bounties, rumors and companion ammunition. Mention urgent survival needs in context without repeating warnings every reply. On resolved turns include minutes (conversation 1–5, search 5–30, long travel up to 480). For important visible changes add records:[{type:"site",name,room,status,quote}] with exact names and a 12–280 character verbatim public sentence from this story containing that name and outcome. Where a container visibly holds numbered items, include contents:[{item,qty}] with exact numeric quantities in the sentence. For a confirmed current territory takeover use control:{faction,quote} e.g. The Cutters seize Iron Well. Site states: found, searched, emptied, open, locked, disabled, repaired, destroyed. Use type npc for wounded, dead, stable or moved; clue for found physical evidence including its readable contents. For a witnessed crime only include incidents:[{player,witness,faction,item,quote}] naming the witness, offender and act in the same public sentence. For actual contaminated water, infected bites or sewage contact, use exposure keyed by affected seat (Seat1, Seat2 or both) with an exact public sentence naming each affected person separately. Omit unaffected seats. Never invent a witness or crime. Record scenes selectively and omit empty fields.'

