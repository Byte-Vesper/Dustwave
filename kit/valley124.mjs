// Only settled public actions can create valley consequences. The clock is the
// game's hour / completed round. Rendering, loading and model retries never tick it.
import {log,seats} from './game.mjs'
import {board} from './threads.mjs'
import {places} from './ui4/valley.mjs'
import {identityOf,sector,sentences} from './chronicle.mjs'
import {bulletin} from './living120.mjs'
import {castView} from './social84.mjs'
import {reach} from './space112.mjs'
const enabled=g=>!!(g.duo&&g.world&&!g.table?.adventure&&!g.soloSeat&&!g.paths)
const clean=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const has=(s,t)=>!!clean(t)&&(' '+clean(s)+' ').includes(' '+clean(t)+' ')
const open=q=>['active','lead'].includes(q.status)
const changed=(g,entry)=>!!entry&&g.duo.amendments?.some(a=>a.entry===entry&&a.target==='Story')
const store=g=>g.duo.valleyNews??={works:[],detours:[],visits:[]}
const nameOf=id=>places[id].name
function news(g,text){
 const w=g.world
 w.radio.unshift({source:'Valley dispatch',hour:w.hour,text})
 w.radio.length=Math.min(25,w.radio.length)
 log(g,'Valley dispatch',text,'event')
}
const options=new Map([
 ['The Last Clean Tank',['The tanker has rolled out. The weigh station kept a carbon copy of its last stop.','Check the weigh station ledger for the tanker’s next stop.']],
 ['A Fare for Two',['The tram went dark. Footprints follow the tracks away from the platform.','Follow the passengers’ tracks on foot from the tram stop.']],
 ['Property of the Order',['The patrol has taken charge. A salvage hearing replaces the private handover.','Request a salvage hearing and bring the clinic records.']],
 ['The Names We Buried',['The council chained the cemetery gate. The transmission is still audible outside.','Trace the signal from outside the locked cemetery.']],
 ['The Long Way Home',['The caravan missed the rendezvous. A second set of chalk marks now skirts the wash.','Compare the new chalk marks with the original trail.']]
])
function detour(q){
 const who=q.contact||'the local courier'
 if(q.type==='Promise')return ['The original terms have lapsed. There is still a chance to make amends.','Seek out '+who+' to renegotiate “'+q.name+'” before making a new promise.']
 return options.get(q.name)||['Another crew took the first contract. A disputed claim is still on the public board.','Check the competing crew’s claim on “'+q.name+'” and seek a new agreement with '+who+'.']
}
const match=(row,q)=>row.id===q.id&&row.version===q.history.length&&open(q)
function ageQuests(g){
 const rows=g.duo.valleyNews?.detours||[]
 // No retroactive failure or rewards. A new update to a quest supersedes
 // its old route. A correction that reopens it starts a new clock.
 for(const q of board(g).quests){
  if(!open(q)||q.left==null&&g.duo.round-q.round<24||q.left>0||rows.some(x=>match(x,q)))continue
  if(rows.some(x=>x.id===q.id)&&g.duo.round-q.round<24)continue
  const [outcome,next]=detour(q)
  const data=store(g)
  data.detours=data.detours.filter(x=>x.id!==q.id)
  data.detours.push({id:q.id,name:q.name,version:q.history.length,round:g.duo.round,hour:g.world.hour,outcome,next})
  news(g,q.name+' · '+outcome)
  break
 }
}
const structures={
 camp:['Clinic awning','A patched canvas roof now shelters the clinic queue.','Purified water'],
 well:['Filter shed','A new filter line feeds a spout in the square.','Purified water'],
 home:['Seed exchange','The old ticket window is now a seed exchange.','Mutfruit'],
 file:['Pay window','A brass grille at the pump office opens for workers collecting back pay.','Mutfruit'],
 burn:['Screened clinic','Canvas screens shield the clinic register from the road.','Purified water'],
 pool:['Relief kitchen','A soup line curls around the new stove in the tram depot.','Mutfruit'],
 truce:['Courier station','White flags mark a courier post at the settlement gate.','Purified water'],
 failed:['Shuttered stalls','A relief board hangs on a row of shuttered stalls. Orders are on hold.',null]
}
function build(g,id,key,cause,source,entry,quest){
 if(!enabled(g)||!g.world.towns[id]||!Object.hasOwn(structures,key))return
 const d=store(g)
 if(d.works.some(x=>x.source===source&&!changed(g,x.entry)))return
 const [name,detail,item]=structures[key]
 const row={id,key,name,detail,item,cause,source,entry,quest,round:g.duo.round,hour:g.world.hour}
 d.works.push(row)
 news(g,nameOf(id)+' · '+cause+' · '+detail)
}
export function civicChange(g,kind){
 if(!enabled(g))return
 if(kind==='truce')return build(g,g.world.place,'truce','Ceasefire','truce/'+g.log.length)
 const ending=g.duo.dial?.ending
 const id=({file:'well',burn:'camp',pool:'home'})[ending]
 if(id)build(g,id,ending,'The Missing Minute','verdict/'+ending)
}
function landmarks(g,quests){
 const active=new Map()
 for(const x of g.duo.valleyNews?.works||[]){
  if(changed(g,x.entry)||x.quest&&!quests.some(q=>q.id===x.quest.id&&q.status===x.quest.status&&q.history.length===x.quest.version))continue
  active.set(x.id,x)
 }
 return [...active.values()].map(({id,name,detail,cause,item,round})=>({id,name,detail,cause,item,round,benefit:item?'+1 '+item+' at midnight when below 5.':'No extra daily supply.'}))
}
export function valleyClock(g){
 if(!enabled(g))return
 if(g.world.hour%24===0&&g.duo.valleyNews?.works?.length&&g.duo.valleyNews.lastStock!==g.world.hour){
  g.duo.valleyNews.lastStock=g.world.hour
  for(const x of landmarks(g,board(g).quests)){
   if(!x.item)continue
   const stock=g.world.towns[x.id].stock
   if((stock[x.item]||0)<5)stock[x.item]=(stock[x.item]||0)+1
  }
 }
 if(!g.pending&&!g.enemy)ageQuests(g)
}
function construction(g,story,start){
 const closed=g.duo.facts.slice(start).filter(f=>f.type==='Quest'&&!f.manual&&['completed','failed'].includes(f.status))
 if(!closed.length)return
 for(const q of board(g).quests){
  if(q.type!=='Quest'||q.history.length<2||!closed.some(f=>q.name===f.name&&q.status===f.status))continue
  const place=Object.keys(g.world.towns).find(id=>has(q.where,nameOf(id)))
  if(!place||![q.name,q.contact,nameOf(place)].some(t=>has(story.text,t)))continue
  build(g,place,q.status==='failed'?'failed':place,q.name+' · '+q.status,'quest/'+q.id+'/'+story.id,story.id,{id:q.id,version:q.history.length,status:q.status})
 }
}


// Use a named public broadcast, never a GM note or a private conversation.
// The saved headline and character have to agree with the original public scene.
function aired(g){
 const out=[]
 for(const c of (g.notebook?.sessions||[]).slice(-12).reverse()){
  if(!c.closed||!c.events.length)continue
  const line=bulletin(c)
  for(const e of [c.events.at(-1),c.events[0]]){
   const h=g.duo.history.findLast(x=>x.round===e.round&&x.text===e.text)
   const scene=h&&g.log[h.storyId-1]
   if(!scene||scene.kind!=='story'||scene.conversation||changed(g,h.storyId))continue
   const quote=sentences(line).find(s=>e.text.includes(s)&&s.length>=12&&s.length<=190&&seats.some(k=>has(s,k)&&has(scene.text,k)))
   if(!quote)continue
   const who=seats.find(k=>has(quote,k)&&has(scene.text,k)&&(!e.cast||e.cast[k]===g.players[k].name))
   if(who)out.push({broadcast:c.number,who,quote,entry:h.storyId,then:e.round})
  }
 }
 return out
}
function memories(g,name){
 const person=g.duo.lives?.find(n=>identityOf(g,n.name)===name)
 return (person?.events||[]).filter(e=>e.entry&&e.trust&&seats.includes(e.who)&&!changed(g,e.entry)&&
  (!e.character||g.players[e.who].name===e.character)&&g.log[e.entry-1]?.kind==='story'&&g.log[e.entry-1].text.includes(e.text))
}
const visitValid=(g,x)=>!changed(g,x.entry)&&!changed(g,x.meeting)&&g.players[x.who]?.name===x.character
function encounters(g,story){
 const people=castView(g).filter(n=>!n.dead&&!n.departure&&has(story.text,n.name)&&
  (n.accompanying||n.here||g.duo.situation?.place===sector(g)&&g.duo.situation?.contacts?.some(p=>p.name===n.name&&!/dead|left|gone|absent|away/i.test(p.state))))
 if(!people.length)return
 const seen=(g.duo.valleyNews?.visits||[]).filter(x=>visitValid(g,x))
 const prior=aired(g)
 for(const n of people){
  const direct=sentences(story.text).find(line=>has(line,n.name)&&!/\b(?:radio|yesterday|absent|missing|gone|left|would|once|might|dead|heard about|mentions?|recall\w*|remembers?|was|were|earlier|not|never)\b/i.test(line)&&
   /\b(?:asks?|hands?|greets?|speaks?|gives?|nods?|approaches?|joins?|helps?|answers?|waves?|tells?|says|offers?|thanks?|speaks? to|meets?|talks? to|replies|faces?)\b/i.test(line))
  if(!direct)continue
  const here=k=>{
   if(!has(direct,k))return false
   const path=reach(g,k,n.name)
   return !path?.apart&&path?.voice!=='Blocked'
  }
  const old=memories(g,n.name).findLast(e=>here(e.who)&&g.duo.round-e.round>=24&&!seen.some(x=>x.entry===e.entry&&x.person===n.name&&!x.broadcast))
  const show=!old&&prior.find(b=>here(b.who)&&b.then<g.duo.round&&!seen.some(x=>x.person===n.name&&x.broadcast===b.broadcast))
  const link=old?{who:old.who,quote:old.text,then:old.round,entry:old.entry,feeling:old.trust>0?'favor':'grievance'}:show
  if(!link)continue
  const text=old?n.name+(link.feeling==='favor'?' remembers a kindness from ':' still holds a grudge against ')+link.who+' from round '+link.then+'.':n.name+' recognizes '+link.who+' from Dustwave broadcast '+link.broadcast+'.'
  const row={...link,text,person:n.name,character:g.players[link.who].name,round:g.duo.round,meeting:story.id}
  store(g).visits.push(row)
  log(g,'People',text+' “'+link.quote+'”','event')
  break
 }
}
export function valleyTurn(g,story,start){
 if(!enabled(g)||g.pending||g.enemy||!story||story.conversation)return
 construction(g,story,start)
 ageQuests(g)
 encounters(g,story)
}
export function newsView(g,quests){
 if(!enabled(g))return
 const d=g.duo.valleyNews
 return {works:landmarks(g,quests),detours:(d?.detours||[]).filter(x=>quests.some(q=>match(x,q))),
  visits:(d?.visits||[]).filter(x=>visitValid(g,x)).slice(-16).reverse(),
  tactics:(g.duo.counterReports||[]).slice(-4).reverse()}
}
export function valleyBrief(g,query){
 if(!enabled(g))return
 const {quests,tracked}=board(g),x=newsView(g,quests)
 const residents=castView(g).filter(n=>!n.dead&&!n.departure&&has(query,n.name)).slice(0,3)
 const names=residents.map(n=>n.name)
 const prior=residents.flatMap(n=>seats.map(k=>{
  const e=memories(g,n.name).findLast(m=>m.who===k)
  if(e)return {person:n.name,who:k,round:e.round,entry:e.entry,quote:e.text}
 })).filter(Boolean)
 const visits=x.visits.filter(x=>names.includes(x.person)).slice(0,2)
 const detours=x.detours.filter(q=>q.id===tracked||has(query,q.name)).slice(-2)
 const place=x.works.find(x=>x.id===g.world.place)
 const field=x.tactics.find(x=>has(query,x.group))
 if(!place&&!detours.length&&!prior.length&&!visits.length&&!field)return
 return {place,detours,prior,visits,field}
}
export const valleyRules='valleyNews is public history. Use a local landmark as scenery. Let a present survivor respond to the right person’s prior help or grievance, or recall an aired story. Quote accurately. Recognition is not proof of presence. Do not replay, charge for or reward the past. Detours replace stale routes, keeping unresolved quests open.'

