// Private, per-campaign preparation. Only the session cards have a public projection.
import {board} from './threads.mjs'
const text=(s,n=160)=>typeof s==='string'?s.trim().slice(0,n):''
const rows=(x,n)=>Array.isArray(x)?x.slice(0,n):[]
const key=s=>text(s,75).toLowerCase()
const open=q=>['lead','active'].includes(q.status)
function book(g){
 return g.notebook??={bible:[],prep:[],branches:[],timelines:[],sessions:[],serial:0}
}
export function prepareNotebook(g,plan,payload){
 const n=book(g),active=board(g).quests.filter(open)
 // Bind the record to a quote, never to an inferred or revised version of history.
 for(const f of rows(plan.lore,2)){
  const label=text(f?.label,60),quote=text(f?.quote,200)
  if(label&&quote.length>=16&&payload.recent.some(e=>e.kind==='story'&&e.text.includes(quote))&&
     n.bible.length<150&&!n.bible.some(x=>key(x.label)===key(label)||x.quote===quote))
   n.bible.push({label,quote,round:g.duo.round})
 }
 const prep=rows(plan.prep,3).map(p=>({when:text(p?.when),encounter:text(p?.encounter)})).filter(p=>p.when&&p.encounter)
 if(prep.length)n.prep=prep
 for(const b of rows(plan.branches,2)){
  const q=active.find(q=>key(b?.quest)===key(q.name))
  if(!q)continue
  const routes=rows(b.routes,3).map(r=>({choice:text(r?.choice,90),effect:text(r?.effect)})).filter(r=>r.choice&&r.effect)
  if(new Set(routes.map(r=>key(r.choice))).size>=2)
   n.branches=[...n.branches.filter(x=>x.id!==q.id),{id:q.id,quest:q.name,routes}].slice(-20)
 }
 for(const t of rows(plan.timelines,2)){
  const faction=text(t?.faction,60),move=text(t?.move)
  const q=active.find(q=>key(q.name)===key(t?.quest))
  if(!faction||!move||!Object.hasOwn(g.world.factions,faction)&&!q)continue
  if(n.timelines.some(x=>key(x.faction)===key(faction)&&!x.closed)||n.timelines.filter(x=>!x.closed).length>=8)continue
  if(!Number.isInteger(t.hours)||t.hours<1||t.hours>168)continue
  n.timelines.push({faction,move,due:q?.due??(g.world.hour+t.hours),quest:q?.id})
 }
}
export function briefNotebook(g){
 const n=book(g),active=board(g).quests.filter(open)
 const relevant=x=>active.some(q=>q.id===x.id)
 return {prep:n.prep,branches:n.branches.filter(relevant).slice(-5),
  timelines:n.timelines.filter(t=>!t.closed&&(!t.quest||relevant({id:t.quest}))).map(t=>({
   faction:t.faction,move:t.move,hoursLeft:Math.max(0,t.due-g.world.hour),due:t.due<=g.world.hour})),
  lastSession:n.sessions.at(-1)}
}
export function bible(g){return book(g).bible}
export function hiddenNotes(g){
 const n=book(g)
 return [...n.prep.map(p=>p.encounter),...n.timelines.map(t=>t.move),...n.branches.flatMap(b=>b.routes.map(r=>r.effect))]
}
import {bulletin,wrapSession} from './living120.mjs'
export function finishRound(g,summary,objective,now=Date.now()){
 const n=book(g),round=g.duo.round,{quests,tracked}=board(g)
 const story=g.log.findLast(e=>e.kind==='story')?.text||''
 const decision=g.duo.decisions?.at(-1)?.round===round?text(g.duo.decisions.at(-1).text,200):''
 if(decision.length>=16&&story.includes(decision)&&!n.bible.some(x=>x.quote===decision)&&n.bible.length<150)n.bible.push({label:'Decision '+round,quote:decision,round})
 for(const t of n.timelines){
  if(t.closed)continue
  if(t.quest&&!quests.some(q=>q.id===t.quest&&open(q)))t.closed='settled'
  else if(g.world.hour>=t.due&&g.log.findLast(e=>e.kind==='story')?.text.toLowerCase().includes(t.faction.toLowerCase()))t.closed='addressed'
 }
 n.timelines=n.timelines.filter(t=>!t.closed)
 let card=n.sessions.at(-1)
 if(!card||card.closed||now-card.time>=14400000){
  if(card)wrapSession(g,card)
  card={number:++n.serial,start:round,events:[],changes:[]}
  n.sessions.push(card)
 }
 card.end=round;card.time=now
 card.events.push({round,text:summary,cast:{Seat1:g.players.Seat1.name,Seat2:g.players.Seat2.name}})
 const updates=g.duo.facts.filter(f=>f.round===round).map(f=>f.name+' · '+f.text)
 const last=g.duo.history.at(-1)?.logId
 const receipts=g.log.slice(last).filter(e=>['Adventure','Rewards'].includes(e.who)).map(e=>e.text)
 card.changes=[...new Set([...card.changes,...updates,...receipts])].slice(-5)
 const q=quests.find(q=>q.id===tracked&&open(q))||quests.find(open)
 // The recap is shared. Never turn one seat’s personal suggestion into the party’s plan.
 const ideas=g.duo.options
 const shared=ideas?.Seat1?.find(line=>ideas.Seat2?.includes(line))
 card.next=objective||q?.next||q?.name||shared||'Choose the next move together.'
 if(card.events.length>=6){wrapSession(g,card);resetDoses(g)}
}
import {resetDoses} from './survival.mjs'
export function closeSession(g){
 const c=book(g).sessions.at(-1)
 if(!c||c.closed)throw Error('No open session to close.')
 wrapSession(g,c);resetDoses(g)
}
export function sessionCards(g){
 const saved=g.notebook?.sessions||[],first=saved[0]?.start??g.duo.round
 const cards=saved.slice(-10).reverse().map(c=>{const {number,start,end,events,changes,next,closed}=c;return {number,start,end,events:events.map(({round,text})=>({round,text})),changes,next,closed:!!closed,...(closed&&number?{bulletin:bulletin(c)}:{})}})
 if(cards.length<10){
  const events=g.duo.history.filter(h=>h.round>0&&h.round<first).slice(-6).map(({round,text})=>({round,text}))
  if(events.length)cards.push({number:0,start:events[0].round,end:events.at(-1).round,events,changes:[],next:'See Journal for earlier turns.',closed:true})
 }
 return cards
}
export const notebookRules='Your notebook is private. Maintain just the most useful entry each turn. Host canon overrides bible quotations, which are historical facts. Never invent a player decision. Optional fields: lore:[{label,quote}] verbatim 16+ characters from a prior story for permanent history, prep:[{when,encounter}] possible next scene, branches:[{quest,routes:[{choice,effect},{choice,effect}]}] for an open quest by exact name, timelines:[{faction,quest,hours,move}] for a known faction or open quest. A due move may affect the scene only if still plausible. Describe a visible symptom without copying hidden notes. Include cast.secret, cast.personality and secrets[].clues as useful. Keep locked answers out of direction, use reveal when earned. Never repeat hidden wording.'
