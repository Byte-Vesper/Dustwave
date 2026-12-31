import {board} from './threads.mjs'
import {seats,check} from './game.mjs'

// No free text, player identifiers or model guesses in the direction packet.
const themes={
 people:['negotiation and relationships',/\b(ask|convince|bargain|negotiate|comfort|persuade|befriend|reassure|talk|interview|flirt|diplomacy)\b/i],
 clues:['mysteries and evidence',/\b(investigate|decrypt|decipher|deduce|clue|clues|evidence|fingerprints|footprints|analy[zs]e|examine|inspect|trace)\b/i],
 danger:['tactical action',/\b(ambush|snipe|outflank|suppress|flank|breach|charge at|lay a trap|open fire|attack)\b/i],
 places:['exploring new places',/\b(explore|scout|survey|map out|chart|detour|take the scenic route|investigate the ruins)\b/i],
 resource:['survival and making do',/\b(scavenge|forage|improvise|salvage|craft|hunt for|purify|build a shelter)\b/i],
 wit:['dry humor',/\b(joke|quip|pun|wisecrack|kidding|tease|deadpan|sarcastic|sarcastically|sarcasm|crack wise)\b/i],
 rest:['quiet character moments',/\b(reminisce|confide|share a meal|tell a story|open up|heart.to.heart|share a memory|sit together)\b/i],
 threads:['returning to existing promises and storylines',/\b(follow up|keep my word|promise|return to|revisit|check back|check in on|unfinished business|pay back|settle up|old debt)\b/i]
}
const keys=Object.keys(themes)
const valid=k=>keys.includes(k)
function signals(text){
 if(typeof text!=='string'||/\b(?:don't|do not|won't|never|avoid|refuse|pass my turn|hold position)\b|^assist\b/i.test(text))return []
 return keys.filter(k=>themes[k][1].test(text)).slice(0,2)
}
const openThreads=g=>board(g).quests.filter(q=>['active','lead'].includes(q.status))
function mentioned(text,threads){
 const t=text.toLowerCase().replace(/\s+/g,' ')
 const match=threads.filter(q=>q.name.length>=5&&t.includes(q.name.toLowerCase()))
 return match.length===1?match[0].id:''
}
function selected(p,threads){
 const direct=threads.find(q=>q.id===p.thread)
 if(direct)return direct
 if(p.levels.threads===-1)return
 const hits=threads.map(q=>[q,p.history.filter(e=>e.thread===q.id).length]).filter(([,n])=>n>=2)
 return hits.sort((a,b)=>b[1]-a[1])[0]?.[0]
}
function profile(g,who){
 const old=g.duo?.taste?.[who],learn=old?.learn===true,levels={},history=[]
 for(const k of keys)if([1,-1].includes(old?.levels?.[k]))levels[k]=old.levels[k]
 if(learn&&Array.isArray(old.history)){
  for(const e of old.history.slice(-10)){
   if(!Number.isSafeInteger(e?.id)||!Array.isArray(e.tags)||history.some(h=>h.id===e.id)||g.duo.amendments?.some(a=>a.entry===e.id))continue
   history.push({id:e.id,...(typeof e.thread==='string'?{thread:e.thread}:{}),tags:[...new Set(e.tags.filter(valid))].slice(0,2)})
  }
 }
 return {learn,levels,history,thread:typeof old?.thread==='string'?old.thread:''}
}
function counts(history){
 return Object.fromEntries(keys.map(k=>[k,history.filter(e=>e.tags.includes(k)).length]))
}
function open(g){
 const d=g.duo
 return !g.paths&&!g.enemy&&!g.pending&&!d.job&&!d.decision&&!d.queue?.length&&
  !Object.keys(d.plans||{}).length&&!Object.keys(g.offers||{}).length
}
export function tasteView(g,who,quests){
 const p=profile(g,who),{learn,levels,history}=p
 const threads=quests?quests.filter(q=>['active','lead'].includes(q.status)):openThreads(g)
 const thread=threads.find(q=>q.id===p.thread)?.id||''
 const learned=thread?'':selected(p,threads)?.name||''
 return {learn,levels,thread,learned,counts:counts(history),total:history.length,editable:open(g)}
}
export function setTaste(g,who,b){
 check(seats.includes(who)&&g.table?.id&&b.tableId===g.table.id&&b.roundId===g.duo.id&&open(g),'Finish the turn and close trades, then reopen Story preferences.')
 const d=g.duo
 if(b.clear===true){
  if(d.taste){delete d.taste[who];if(!Object.keys(d.taste).length)delete d.taste}
  return
 }
 check(typeof b.learn==='boolean'&&b.levels&&typeof b.levels==='object'&&!Array.isArray(b.levels)&&
  Object.entries(b.levels).every(([k,v])=>valid(k)&&[-1,0,1].includes(v)),'Choose a listed story preference.')
 const levels=Object.fromEntries(Object.entries(b.levels).filter(([,v])=>v!==0))
 const thread=b.thread??''
 check(thread===''||openThreads(g).some(q=>q.id===thread),'Choose an open storyline in this campaign.')
 const history=b.learn?profile(g,who).history:[]
 d.taste??={}
 d.taste[who]={learn:b.learn,levels,history,thread}
}
export function learnTurn(g,story,job){
 if(!g.duo?.taste||!Number.isSafeInteger(story?.id)||!job?.actions||!['checks','actions'].includes(job.reason)||
  g.pending||g.enemy||g.paths||g.duo.queue?.length||g.duo.amendments?.some(a=>a.entry===story.id))return
 for(const who of seats){
  const p=profile(g,who),action=job.sequences?.[who]?.focus??job.actions[who]
  if(!p.learn||p.history.some(x=>x.id===story.id)||typeof action!=='string'||!action.trim()||
   /^(?:pass\b|hold position\b|assist\b|wait\b|skip\b|roll\b|\/)/i.test(action.trim()))continue
  const thread=mentioned(action,openThreads(g))
  p.history=[...p.history,{id:story.id,tags:signals(action),...(thread?{thread}:{})}].slice(-10)
  g.duo.taste[who]=p
 }
}
function weights(g,who){
 const {levels,history}=profile(g,who),n=counts(history)
 return Object.fromEntries(keys.map(k=>[k,levels[k]?levels[k]*2:n[k]>=2?1:0]))
}
export function orderOptions(g,who,options){
 if(!g.duo.taste?.[who]||g.enemy||g.pending||g.paths||!Array.isArray(options))return options
 const w=weights(g,who),thread=selected(profile(g,who),openThreads(g))
 const value=text=>signals(text).reduce((v,k)=>v+w[k],thread&&text.toLowerCase().includes(thread.name.toLowerCase())?2:0)
 return [...options].sort((a,b)=>value(b)-value(a))
}
export function storyTaste(g){
 if(!g.duo?.taste||g.paths)return
 const prefs=seats.map(who=>weights(g,who))
 const favor=[],ease=[]
 // Rotate equal priorities and lead seat. A manual preference beats inferred interest.
 const round=Math.max(0,(g.duo.round||1)-1)
 const cycle=keys.slice(round%keys.length).concat(keys.slice(0,round%keys.length))
 const lanes=prefs.map(()=>[])
 for(const k of cycle){
  const manual=prefs.map(w=>w[k]).filter(x=>Math.abs(x)===2)
  const score=manual.length?manual.reduce((a,b)=>a+b,0):prefs.some(w=>w[k]>0)?1:0
  if(score<0)ease.push(themes[k][0])
  if(score>0)prefs.forEach((w,i)=>{if(w[k]>0)lanes[i].push(k)})
 }
 if(round%2)lanes.reverse()
 for(let j=0;j<cycle.length;j++)for(const lane of lanes){
  const k=lane[j]
  if(k&&!favor.includes(themes[k][0]))favor.push(themes[k][0])
 }
 const threads=openThreads(g)
 const revisit=[...new Set(seats.map(who=>selected(profile(g,who),threads)?.name).filter(Boolean))]
 if(round%2)revisit.reverse()
 if(!favor.length&&!ease.length&&!revisit.length)return
 return {...(revisit.length?{revisitIfRelevant:revisit}:{}),favor:favor.slice(0,3),easeOff:ease,rule:'Optional flavor only. Where the scene allows, reflect one preference in dialogue or an existing hook. Vary the approach. Never mention preferences, force an event, alter checks, outcomes, canon or player intent.'}
}
