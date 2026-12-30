import {board} from './threads.mjs'
import {check,log} from './game.mjs'
import {add} from './characters.mjs'
import {legends} from './ui4/items.mjs'
import {search,ruleQuery} from './library.mjs'

export function prizes(g){
 const count=board(g).quests.filter(q=>q.status==='completed'&&!g.duo.facts.findLast(f=>f.type===q.type&&f.name===q.name&&f.status)?.manual).length+
 (g.duo.battles||[]).filter(b=>b.outcome==='victory').length
 return {count,used:g.duo.relics||[]}
}
export function claim(g,who,name){
 const {used,count}=prizes(g)
 check(!g.enemy&&!g.pending&&!g.duo.job&&!Object.keys(g.duo.plans).length&&!Object.keys(g.offers).length,'Finish the turn or trade first.')
 check(Object.hasOwn(legends,name)&&count>used.length&&!used.some(x=>x.name===name)&&!g.loot[name]&&!Object.values(g.players).some(p=>p.stock[name]),'That reward is unavailable.')
 add(g.loot,name)
 ;(g.duo.relics??=[]).push({name,round:g.duo.round,who})
 log(g,who,'Optional legendary reward · '+name+' added to shared loot.','event')
}
const media=/\b(holotape|audio log|terminal|recording|journal|letter|note|diary|memo|log entry|printout)\b/i
export function collection(g){
 const list=(g.world.finds||[]).map(x=>({name:x.title,body:x.body,kind:'Local record'}))
 const seen=new Set()
 for(const x of g.trail?.evidence||[])if(media.test(x.name+' '+x.quote)){
  list.push({name:x.name,body:x.quote,kind:'Evidence',round:x.round})
  seen.add(x.quote)
 }
 const amended=new Set(g.duo.amendments?.map(x=>x.entry))
 for(const m of g.duo.media||[])if(!seen.has(m.body)&&!amended.has(m.entry)){list.push(m);seen.add(m.body)}
 return list.reverse().slice(0,80)
}
export function archiveScene(g,r){
 if(g.enemy||g.pending)return
 const row=g.log.findLast(x=>x.kind==='story')
 if(!row)return
 for(const line of row.text.split(/\n+|(?<=[.!?][”"]?)\s+(?=[A-Z])/)){
  const match=line.match(media)
  if(!match||line.length<14||line.length>480||/\b(if|might|could|would|will|maybe|unread|unable|cannot|not|never|unopened|without)\b|\?|n['’]t\b/i.test(line))continue
  if(!/\b(?:reads?|plays?|displays?|records?|says?|shows?|prints?|reveals?|listens? to|decodes?|opens?|recovered|flashes|transcript)\b/i.test(line))continue
  if(g.duo.media?.some(x=>x.body===line))continue
  ;(g.duo.media??=[]).push({name:match[0],kind:'Scene record',round:g.duo.round,entry:row.id,body:line})
 }
 if(g.duo.media?.length>120)g.duo.media.splice(0,g.duo.media.length-120)
 const a=g.table?.adventure
 const q=board(g).quests.find(x=>x.round===g.duo.round&&['completed','failed'].includes(x.status))
 const spot=g.duo.decisions?.findLast(x=>x.round===g.duo.round)
 const copy=typeof r.radio==='string'?r.radio.trim().slice(0,280):''
 const bulletin=q?'Word from the trail. '+q.name+' · '+q.status+'. '+q.text:spot&&row.text.includes(spot.text)?'Field report. '+spot.text:''
 const news=a?copy||bulletin:copy?'':bulletin
 if(news&&!g.world.radio.some(x=>x.text===news)){
  g.world.radio.unshift({source:'Dustwave · Field wire',hour:g.world.hour,text:news,round:g.duo.round})
  g.world.radio.splice(25)
 }
}
// Private direction is recomputed against the current adventure and never joins a player view.
export function arcBrief(g,payload){
 const a=payload.adventure,d=g.director,b=payload.casebook
 const last=g.duo.history.slice(-4)
 const open=b.threads.filter(x=>['active','lead'].includes(x.status))
 const pressure=last.filter(r=>['checks','combat'].includes(r.source)).length
 const beat=a?.done?'Epilogue':payload.combatRecord?.result||pressure>=2?'Breather':b.outcomes.length&&!open.length?'Aftermath':!last.length?'Opening':open.some(q=>q.hoursRemaining<=2)?'Deadline':d.secrets.length?'Foreshadow':'Development'
 const callback=collection(g).find(x=>x.round&&x.round<g.duo.round-1)
 return {beat,goal:a?.goal||open[0]?.next||open[0]?.name,source:a?.source,callback:callback?.body.slice(0,190),openQuestions:d.secrets.length,
  guidance:({Epilogue:'Show lasting changes and personal farewells. Let the players choose whether to continue.',Breather:'Offer respite, a conversation or a resource decision after the pressure. No forced new threat.',Aftermath:'Show who benefited and who paid. Let the party close this arc before introducing another.',Opening:'Establish a concrete need, an identifiable person and a choice.',Deadline:'Advance the cost of delay without forcing a path.',Foreshadow:'Echo one established clue if relevant. Do not reveal the answer until the trigger is met.',Development:'Advance an existing lead through the players’ actions. Avoid adding a mystery to every turn.'})[beat]}
}
export function enrich(g,payload){
 const arc=arcBrief(g,payload)
 payload.pacing=arc
 if(!payload.adventure||payload.adventure.done)return
 const q=[payload.adventure.scene,arc.goal,...Object.values(payload.turn.actions||{})].join(' ')
 const matches=search(ruleQuery(q),4).filter(x=>!payload.books.some(b=>x.page===b.page&&x.book===b.book))
 if(matches.length&&payload.books.length<6)payload.books.push(matches[0])
}
