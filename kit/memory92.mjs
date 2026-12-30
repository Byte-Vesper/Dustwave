import {blockedClaim} from './space112.mjs'
// Public, attributed evidence. A claim or promise is never proof that it happened.
import {identityOf,sector,reconcilePositions,relevantNotes} from './chronicle.mjs'
import {seats,check,log} from './game.mjs'

const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const has=(s,n)=>!!norm(n)&&(' '+norm(s)+' ').includes(' '+norm(n)+' ')
const tokens=t=>[...new Set(norm(t).split(' ').filter(w=>w.length>3&&!['this','that','what','were','from','with','have','your','about','there','them','they','their'].includes(w)))]
const topic=t=>/\b(?:promis(?:e|ed|es)|swear(?:s)?|owes?|pledges?|gave (?:his|her|their|my) word)\b/i.test(t)?'Promise':
 /\b(?:lies? to|lied to|bluffs?|false name|deceives?|pretends? to)\b/i.test(t)?'Deception':
 /\b(?:secret|in confidence|keep (?:this|it) quiet|between us|don['’]t tell)\b/i.test(t)?'Confidence':
 /\b(?:unfinished|unanswered|interrupted|cuts? (?:out|off)|ask me later|talk later|finish (?:this|our) later|come back (?:later|tomorrow)|not now)\b/i.test(t)?'Unfinished':''
const open=x=>!x.closed&&['Promise','Unfinished'].includes(x.kind)
const local=g=>g.duo.situation?.place===sector(g)?reconcilePositions(g,g.duo.situation):null
function keep(g,row){
 const rows=g.duo.recollections??=[]
 if(rows.some(x=>x.entry===row.entry&&x.quote===row.quote&&x.person===row.person))return
 rows.push({...row,id:row.entry+'-'+rows.filter(x=>x.entry===row.entry).length,place:sector(g),round:g.duo.round})
}
export function rememberDialogue(g,speaker,who,message,entry){
 const classify=s=>/[?]|\b(?:never|not|didn't|don't|would|could|maybe|might)\b/i.test(s)?'':topic(s)
 const kind=classify(entry.text)||classify(message)
 // Keep the addressee and the source. Never treat a player's allegation as narrator truth.
 keep(g,{entry:entry.id,person:speaker,dialogue:true,kind:kind||'Conversation',seat:who,quote:who+' → '+speaker+' · '+message.slice(0,180)+' / '+speaker+' · '+entry.text.slice(0,190)})
}
const heard=/^(?:sees|saw|watches|witnesses|hears|heard|receives|accepts|notices|tells|told|warns|hands|shows|gives|rescues|treats|helps|thanks|promises|asks|replies|answers|whispers|pledges|lies to|owes)\b/i
const told=/^(?:tells|told|warns|hands|shows|gives|thanks|asks|promises|lies to|lied to|whispers to|speaks to|confides in|owes)\s+/i
const speculative=/\?|["“”]|\b(?:would|might|maybe|if|rumou?r|elsewhere|unseen|unknown to|unaware|without|unnoticed|secretly|never|not|before|previously|recalls?|remembers?|claims?|supposedly)\b|n['’]t\b/i
export function rememberEvidence(g,story){
 const contacts=local(g)?.contacts||[]
 const actors=seats.flatMap(k=>[k,g.players[k].name].map(name=>({k,name:norm(name)})))
 for(const quote of story.text.split(/(?<=[.!?])\s+|\n+/).map(x=>x.trim())){
  if(quote.length<8||quote.length>260||speculative.test(quote))continue
  const t=norm(quote),actor=actors.find(a=>t.startsWith(a.name+' '))
  const seat=actor?.k||actors.find(a=>has(t,a.name))?.k
  const kind=topic(quote)
  let found=false
  for(const c of contacts){
   if(/\b(dead|absent|departed|gone|fled|deceased)\b/i.test(c.state))continue
   const name=norm(c.name)
   const subject=t.startsWith(name+' ')&&heard.test(t.slice(name.length+1))
   const rest=actor&&t.slice(actor.name.length+1)
   const recipient=rest&&told.test(rest)&&(' '+rest.replace(told,'')+' ').startsWith(' '+name+' ')
   if(!subject&&!recipient)continue
   if(seat&&blockedClaim(g,seat,c.name,quote))continue
   // Witnesses can know what was said, never the narrator's description of a lie.
   const person=identityOf(g,c.name)
   if(kind!=='Deception'&&!/\b(?:but|while|whereas|meanwhile|unbeknownst|in fact|actually)\b|;/i.test(quote)){
    ;(g.duo.witnesses??=[]).push({entry:story.id,name:person,round:g.duo.round,quote})
   }
   keep(g,{person,kind:kind||'Witness',entry:story.id,seat,quote})
   found=true
  }
  if(kind&&!found)keep(g,{kind,entry:story.id,seat,quote})
 }
}
// Read older verified witnesses and direct public conversations without rewriting old turns.
function legacyAccounts(g,rows){
 const entries=new Set(rows.map(x=>x.entry)),out=[]
 const prior=(g.duo.witnesses||[]).filter(x=>!entries.has(x.entry)).slice(-40)
 for(const w of prior){
  const source=g.log[w.entry-1]
  if(source?.kind!=='story'||source.id!==w.entry||!source.text.includes(w.quote)||!has(w.quote,w.name)||speculative.test(w.quote))continue
  const name=norm(w.name),t=norm(w.quote)
  if(t.startsWith(name+' ')&&heard.test(t.slice(name.length+1))&&topic(w.quote)!=='Deception')
   out.push({entry:w.entry,person:w.name,kind:'Witness',round:w.round,quote:w.quote})
 }
 for(let i=g.log.length-1;i>0&&i>=g.log.length-180;i--){
  const a=g.log[i],q=g.log[i-1]
  if(entries.has(a.id)||a.kind!=='aside'||!a.conversation||!q.conversation||q.kind!=='chat'||!seats.includes(q.who)||!q.text.startsWith('To '+a.who+' · '))continue
  out.push({entry:a.id,seat:q.who,person:a.who,kind:'Conversation',quote:q.who+' → '+a.who+' · '+q.text.slice(a.who.length+6,a.who.length+186)+' / '+a.who+' · '+a.text.slice(0,190)})
 }
 return out.sort((a,b)=>a.entry-b.entry)
}
function valid(g){
 const superseded=new Set((g.duo.amendments||[]).filter(x=>!x.target||x.target==='Story').map(x=>x.entry))
 const rows=g.duo.recollections||[]
 return [...legacyAccounts(g,rows),...rows].filter(x=>!superseded.has(x.entry))
}
export function recallEvidence(g,query,listener=''){
 const words=tokens(query)
 const ranked=[]
 for(const row of valid(g)){
  if(row.closed)continue
  if(listener&&(!row.person||identityOf(g,row.person)!==listener||!['Conversation','Promise','Unfinished','Confidence'].includes(row.kind)))continue
  if(listener&&row.kind!=='Conversation'&&!row.dialogue&&!g.duo.witnesses?.some(w=>w.entry===row.entry&&w.quote===row.quote&&identityOf(g,w.name)===listener))continue
  const matches=words.filter(w=>has(row.quote,w)).length
  const score=3*matches+Number(open(row))*2+Number(row.place===sector(g))+Number(has(query,row.person))*3
  if(score||listener)ranked.push({row,score})
 }
 return ranked.sort((a,b)=>b.score-a.score||b.row.entry-a.row.entry).slice(0,listener?3:6).map(({row})=>({person:row.person,round:row.round,entry:row.entry,kind:row.kind,quote:row.quote}))
}
export function anchors(g,query){
 const scene=local(g)
 const positions=Object.fromEntries(seats.filter(k=>scene?.[k]).map(k=>[k,{at:scene[k],round:scene.updated?.[k]??scene.round}]))
 return {positions,accounts:recallEvidence(g,query),corrections:relevantNotes(g,query).map(({entry,target,note})=>({entry,target,note}))}
}
export function deskMemory(g){
 const rows=valid(g).slice().reverse()
 return {open:rows.filter(open).length,rows:rows.filter(open).concat(rows.filter(x=>!open(x)).slice(0,40)).map(x=>({...x,actionable:open(x)}))}
}
export function closeMemory(g,who,id){
 const x=valid(g).find(x=>x.id===id)
 check(x&&open(x),'That conversation has already been closed or corrected.')
 x.closed=g.duo.round
 log(g,who,'Closed reminder from #'+x.entry+' · '+x.kind+'. No quest or reward changed.','event')
}
export const memoryRules='gmBrief.anchors contains public evidence. Positions are last confirmed, never advance them on a proposed or failed move. Honor corrections above older summaries. Accounts are past statements or observations only. Keep promises and unfinished discussions open until evidenced otherwise. A deception is GM knowledge, not something the listener automatically detects. Confidences stay between the participants. No offscreen knowledge transfer. Never recreate contents of depleted caches. Give a distinct, concrete consequence for each active player, naming them when practical.'
// A new card can describe an existing position, but cannot silently swap floors.
const levels=[['above',/\b(upstairs|upper (?:level|floor)|roof(?:top)?)\b/i],['below',/\b(downstairs|lower (?:floor|level)|basement|cellar)\b/i]]
function level(s){
 const hits=levels.filter(([,re])=>re.test(s||''))
 return hits.length===1?hits[0][0]:''
}
export function continuityIssues(g,r,m,changing){
 const errors=[]
 const scene=local(g)
 const lines=r.story.split(/(?<=[.!?])\s+|\n+/).filter(s=>!speculative.test(s))
 for(const k of seats){
  const declaration=g.duo.job?.actions?.[k]
  if(!scene?.[k]||!declaration||changing.test(declaration)||/\b(?:lift|ride|jump|pursue|sprint|rejoin|backtrack|return|fall|dragged|knocked|carried)\b/i.test(declaration))continue
  const before=level(scene[k])
  const explicit=lines.filter(s=>[k,g.players[k].name].some(n=>norm(s).startsWith(norm(n)+' '))&&/^(?:\S+ )+(?:is|stays|stands|waits|moves|climbs|walks|remains|steps|runs) (?:in |on |to |at |the )*(?:upstairs|downstairs|(?:upper|lower) (?:floor|level)|basement|cellar|roof(?:top)?)\b/i.test(s.trim()))
  if(before&&[...explicit,r.situation?.[k]].some(v=>typeof v==='string'&&level(v)&&level(v)!==before)&&!lines.some(s=>has(s,k)&&/\b(?:falls through|is dragged|is knocked|is carried)\b/i.test(s)))errors.push(k+' did not change floors. Keep the confirmed position and correct the situation card.')
 }
 for(const o of m.objects){
  if(o.type!=='cache'||!['emptied','destroyed'].includes(o.status)||m.objects.filter(y=>norm(y.name)===norm(o.name)).length!==1)continue
  for(const line of lines){
   if(!has(line,o.name)||/\b(?:nothing|empty|emptied|no|refill\w*|restock\w*|places?|puts?|stores?|leaves?|near|behind|beside|underneath)\b/i.test(line))continue
   const [left,right]=(' '+norm(line)+' ').split(' '+norm(o.name)+' ')
   if(/^(?:(?:still|now|also) )?(?:contains|holds|conceals|yields|reveals|is full of|is stocked with|has inside) /.test(right)||/\b(?:finds|discovers|retrieves|pulls|takes|removes|recovers) .{1,60} (?:in|inside|from|out of) (?:the )?$/.test(left+' ')){
    errors.push(o.name+' was '+o.status+'. It cannot yield new contents without a confirmed change.');break
   }
  }
 }
 return errors
}
