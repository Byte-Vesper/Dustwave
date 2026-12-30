import {identityOf,sentences} from './chronicle.mjs'
import {log,seats,check} from './game.mjs'
import {board} from './threads.mjs'
const low=s=>s.toLowerCase().trim()
const contains=(line,name)=>(' '+low(line).replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+low(name).replace(/[^a-z0-9]+/g,' ')+' ')
const bind=(g,name)=>low(identityOf(g,name))
const clamp=n=>Math.min(3,Math.max(0,n))
const reactions=[
 ['fear',1,/\b(?:fears?|flinch(?:es|ed)?|recoils?|trembles?|terrified|afraid|cowers?|backs away)\b/i],
 ['fear',-1,/\b(?:relaxes|calms down|no longer afraid|stops shaking|lets out a breath of relief)\b/i],
 ['loyalty',1,/\b(?:protects?|defends?|vouches for|swears (?:an oath|allegiance)|stands by|pledges|backs up|shields?|risks (?:his|her|their) life for)\b/i],
 ['loyalty',-1,/\b(?:betrays?|abandons?|turns (?:on|against)|deserts?|disowns?|refuses to help)\b/i]
]
export function rememberDeeds(g,r){
 if(g.enemy||g.pending)return
 const d=g.duo,story=sentences(r.story),people=board(g).contacts
 for(const p of people.slice(0,40)){
  const names=[p.name,...(p.aliases||[])]
  for(const line of story){
   const actor=names.find(n=>low(line).startsWith(low(n)+' ')||low(line).startsWith('the '+low(n)+' '))
   if(!actor||line.length>280||/\b(?:might|never|rumor|heard|denies|thinks|not|claims|says|asks|tells|wonder|wishes)\b|n['’]t\b/i.test(line))continue
   const targets=seats.filter(k=>contains(line,k)||contains(line,g.players[k].name))
   if(targets.length!==1)continue
   const who=targets[0],prefix=line.slice(0,Math.min(...[who,g.players[who].name].map(n=>low(line).indexOf(low(n))).filter(i=>i>=0)))
   const cue=reactions.find(([,v,re])=>re.test(prefix)&&!(v===1&&/no longer|stops|refuses/i.test(prefix)))
   if(!cue||d.deeds?.some(x=>bind(g,x.name)===bind(g,p.name)&&x.who===who&&x.kind===cue[0]&&(x.round===d.round||low(x.quote)===low(line))))continue
   ;(d.deeds??=[]).push({name:p.name,who,kind:cue[0],change:cue[1],quote:line,round:d.round})
  }
 }
 // Consequences are tied to a public promise, not a guessed failure or a hidden deadline.
 const b=board(g)
 for(const q of b.quests.filter(x=>x.left!=null)){
  if(d.clocks?.some(x=>x.id===q.id&&x.due===q.due))continue
  ;(d.clocks??=[]).push({id:q.id,due:q.due,name:q.name,stakes:q.stakes||q.text})
 }
}
export function repercussions(g){
 const d=g.duo
 if(!d?.clocks?.some(x=>!x.closed&&x.due<=g.world.hour))return
 const b=board(g)
 for(const c of d.clocks){
  if(c.closed||g.world.hour<c.due)continue
  c.closed=true
  const q=b.quests.find(x=>x.id===c.id)
  if(!q||q.left==null||q.due!==c.due)continue
  const text='Deadline passed · '+q.name+'. Check what changed before relying on the old plan.'
  c.expired=true;c.round=d.round
  log(g,'Pip log',text,'event')
  d.facts.push({name:q.name,type:q.type,round:d.round,status:q.status,text,next:'Check the fallout of the missed deadline.',paths:['Contact '+(q.contact||'someone involved')+' to renegotiate the deadline for '+q.name+'.','Investigate what changed since the deadline for '+q.name+' and find another route.']})
 }
}
export function diplomacy(g,r){
 if(g.enemy||g.pending||g.table?.adventure)return
 const w=g.world,all=Object.keys(w.factions)
 for(const q of sentences(r.story)){
  if(q.length>260||/\b(?:not|no|never|might|claims?|says?|denies|rumors?)\b/i.test(q))continue
  const names=all.filter(n=>contains(q,n))
  if(names.length!==2)continue
  const [a,b]=names.sort((x,y)=>low(q).indexOf(low(x))-low(q).indexOf(low(y)))
  const phrase=low(q).replace(/^the /,'')
  if(!phrase.startsWith(low(a)+' '))continue
  const verb=phrase.slice(a.length,phrase.indexOf(low(b),a.length)).trim().replace(/ the$/,'')
  const stance=/^(?:ally|allies|form an alliance|forms an alliance|sign a pact|signs a pact) with$/.test(verb)?'Allied':/^(?:declare war on|declares war on|go to war with|goes to war with|turn against|turns against)$/.test(verb)?'Hostile':/^(?:sign a truce with|signs a truce with|make peace with|makes peace with)$/.test(verb)?'Truce':''
  if(!stance)continue
  const pair=names.sort().join(' / ')
  if(w.treaties?.findLast(t=>t.pair===pair)?.stance===stance)continue
  ;(w.treaties??=[]).push({pair,stance,quote:q,round:g.duo.round})
  log(g,'Valley wire',pair+' · '+stance,'event')
 }
}
export function legacyBrief(g){
 const d=g.duo,w=g.world
 return {deeds:d.deeds?.slice(-5),overdue:d.clocks?.filter(c=>c.expired&&d.round-c.round<=2).map(c=>[c.name,c.stakes]).slice(-3),diplomacy:w.treaties?.slice(-4),reputation:w.standing?.slice(-3)}
}
export function orderAlly(g,kind){
 const name=g.world.companion,a=g.world.people[name]?.kit
 check(a?.hp&&['attack','guard','reserve'].includes(kind),'Choose a healthy companion and a valid order.')
 a.order=kind
 log(g,'Party',name+' · '+({attack:'Fire at will',guard:'Cover the party',reserve:'Hold fire'})[kind],'event')
}
export function relationship(g,name){
 const memories=g.duo.deeds?.filter(x=>bind(g,x.name)===bind(g,name))||[]
 if(!memories.length)return
 const reactions={Seat1:{fear:0,loyalty:0},Seat2:{fear:0,loyalty:0}}
 for(const x of memories)reactions[x.who][x.kind]=clamp(reactions[x.who][x.kind]+x.change)
 return {reactions,memories:memories.slice(-8)}
}
