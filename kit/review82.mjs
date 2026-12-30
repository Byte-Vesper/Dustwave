import {check,seats,log,str} from './game.mjs'
import {amend,sector} from './chronicle.mjs'
import {add,sync} from './characters.mjs'
import {inventory} from './inventory.mjs'
import {vitals,recipes,attackProfile} from './ui4/items.mjs'
import {pickups} from './pickups.mjs'
import {correctInterior,layout,collect} from './interior.mjs'
import {failedSeats} from './referee.mjs'
import {depleted} from './continuity.mjs'
import {reserved} from './encounters.mjs'
const clean=x=>String(x||'').trim().toLowerCase().replace(/[.!]$/,'')
const names=(g,k)=>[k,g.players[k].name].map(clean)
const findItem=(list,s)=>list.find(x=>[clean(x),clean(x)+'s'].includes(clean(s)))
const nOf=x=>Number(x)||({one:1,two:2,three:3,four:4,five:5,once:1,twice:2,a:1,an:1})[clean(x)]
export const orderIntent=raw=>/^(?:i )?(?:craft|make|cook|repair|equip|take|offer|trade|sell|empty|loot|collect)\b/i.test(String(raw||'').trim())
export function localOrder(g,k,raw){
 const t=clean(raw).replace(/^i /,'')
 if(!orderIntent(raw))return
 const transfer=t.match(/^(?:empty|loot|(?:take|collect) (?:everything|all|the contents) (?:in|from)) (?:the )?(.+)$/)
 if(transfer){
  const m=layout(g)
  const sources=m.objects.filter(o=>o.type==='cache'&&clean(o.name)===transfer[1])
  if(sources.length){
   const near=sources.filter(o=>!o.room||o.room===m.at[k])
   check(near.length===1,'Choose the container from the room you are in.')
   const o=near[0]
   check(o.status!=='emptied'&&o.status!=='destroyed','Already empty or destroyed. Nothing taken.')
   if(o.stock){collect(g,k,{area:m.area,object:o.id,entry:o.entry,tableId:g.table.id,roundId:g.duo.id});return true}
  }
 }
 const m=t.match(/^(craft|make|cook|repair|equip|take) (?:a |an |the |my )?(.+?)( from (?:the )?shared (?:loot|stash))?$/)
 const p=g.players[k]
 const idle=()=>check(p.hp&&!Object.keys(g.duo.plans).length&&!Object.keys(g.offers).length,'Finish the saved action or trade before changing gear.')
 if(m){
  const type=({cook:'craft',make:'craft'})[m[1]]||m[1]
  if(type==='take'&&!m[3]||type!=='take'&&m[3])return
  const item=findItem(Object.keys(type==='craft'?recipes:type==='take'?g.loot:p.stock),m[2])
  if(!item)return
  if(type==='take'&&/s$/.test(m[2])&&g.loot[item]>1)throw Error('Choose the quantity in Items → Trade.')
  idle();inventory(g,k,{type,item,qty:1},false);return true
 }
 const o=t.match(/^(?:sell|offer|trade) (?:(\d+|one|two|three|a|an) )?(.+?) to (seat1|seat2) for (\d+) caps?$/)
 if(o&&o[3]!==clean(k)){
  const item=findItem(Object.keys(p.stock),o[2])
  if(!item)return
  const {at}=layout(g);check(!at.Seat1||!at.Seat2||at.Seat1===at.Seat2,'Meet in the same room to trade.')
  idle();inventory(g,k,{type:'offer',qty:nOf(o[1]||'one'),item,price:Number(o[4])},false);return true
 }
}
// Concrete numeric losses in the new public outcome override conflicting bookkeeping.
export function losses(g,text){
 const claims=new Map(),ambiguous=new Set()
 for(const s of String(text).replace(/“[^”]*”|"[^"]*"/g,' ').split(/(?<=[.!?])\s+|\n+/)){
  if(/\?|\b(?:if|not|never|almost|might|could|would|earlier|previously|yesterday|would|already|instead|before|remembers?|says|claims|told|last turn)\b/i.test(s))continue
  const match=s.trimStart().match(/^(.{1,38}?) (loses|lost|takes|suffers|fires|fired|shoots) (\d+|once|twice|one|two|three|four|five|a)(?: (hp|hit points?|points? of damage|damage|shots?|rounds?|bullets?))?\b/i)
  if(!match)continue
  const [,name,verb,qty,unit]=match,player=seats.filter(k=>names(g,k).includes(clean(name)))
  if(player.length!==1)continue
  const shot=/^(fires|fired|shoots)$/i.test(verb)
  if(shot?!/^(shots?|rounds?|bullets?)$/i.test(unit)&&!/^once|twice$/i.test(qty):!/^(hp|hit points?|points? of damage|damage)$/i.test(unit))continue
  if(!shot&&/\b(before armor|absorbed|blocked|resisted|reduced|prevented)\b/i.test(s))continue
  const action=shot?'fire':'harm',id=player[0]+action
  if(claims.has(id))ambiguous.add(id)
  claims.set(id,{player:player[0],action,qty:nOf(qty)})
 }
 return [...claims].filter(([id])=>!ambiguous.has(id)).map(([,x])=>x)
}
export function reconcileNumbers(g,r,ops){
 if(!['actions','checks','manual'].includes(g.duo.job?.reason))return ops
 const out=[...ops]
 for(const x of losses(g,r.story)){
  const p=g.players[x.player],w=attackProfile(p)
  if(!x.qty||x.action==='harm'&&x.qty>30||x.action==='fire'&&(w.melee||x.qty>1+w.rate))continue
  const i=out.findIndex(o=>o?.player===x.player&&o.action===x.action)
  if(i>=0){
   if(out[i].qty!==undefined&&out[i].qty>(x.action==='fire'?1+w.rate:30))continue
   out[i]={...out[i],qty:x.qty}
  }else out.push(x)
 }
 return out
}
export function auditStart(g){
 return structuredClone(Object.fromEntries(seats.map(k=>{const p=g.players[k];return [k,{name:p.name,hp:p.hp,stock:p.stock,injuries:p.injuries,ammo:p.ammo,weapon:p.weapon}]})))
}
export function auditEnd(g,before,story,job,plan){
 if(g.pending||g.enemy||!story)return
 const d=g.duo,repairs=[],reasons=[]
 const after=auditStart(g)
 if(plan?.withheld)reasons.push(plan.withheld+' proposed changes lacked matching evidence.')
 const lines=plan?.lines||[]
 for(const k of seats){
  const a=before[k],b=after[k],p=g.players[k]
  if(job.actions?.[k]&&!/^pass this turn/i.test(job.actions[k])&&job.assist?.who!==k&&!names(g,k).some(x=>clean(story.text).includes(x)))reasons.push(k+' has no named outcome. Check the scene.')
  if(!p.dying&&b.hp>0&&a.hp>b.hp&&a.injuries===b.injuries&&lines.some(l=>l.startsWith(k+' · ')&&l.includes('HP '+a.hp+' → '+b.hp)))
   repairs.push({k,kind:'Incorrect damage',amount:a.hp-b.hp,expected:b.hp,name:p.name,label:'Restore '+k+' HP from '+b.hp+' to '+a.hp})
 }
 // Only uncredited, concrete pickups, never an old scene or a failed action.
 if(job.reason!=='combat'&&!/\b(?:from|out of|shared|trade|paid|sold|bought|corpse|remains|body|gives?|hands?)\b/i.test(story.text)){
  for(const x of pickups(g,story.text.replace(/\b(?:squirrels away|tucks away|retrieves|secures|saves for later)\b/gi,'pockets'),'')){
   const k=x.player,id=x.item
   if(x.action!=='gain'||failedSeats(g).includes(k)||g.loot[id]||reserved(g,{story:story.text},id)||depleted(g,story.text,id)||before[k].stock[id]!==after[k].stock[id]||lines.some(l=>l.includes(' '+id+' (')))continue
   repairs.push({k,kind:'Missing loot',item:id,amount:x.qty,name:after[k].name,expected:after[k].stock[id]||0,label:'Add '+x.qty+' × '+id+' to '+k})
  }
 }
 const results=(job.results||[]).map(x=>[x.player,x.skill,x.success?'success':'failure',x.difficulty==null?'':'D'+x.difficulty].join(' '))
 const row={entry:story.id,round:job.round,area:sector(g),reasons,lines:[...results,...lines],repairs}
 d.reviews=[...(d.reviews||[]),row].slice(-40)
}
export const categories=['Missing loot','Incorrect damage','Forgotten action','Story contradiction','Incorrect ruling']
const current=(g,x)=>{const p=g.players[x.k];return p.name===x.name&&(x.item?(p.stock[x.item]||0)===x.expected:p.hp===x.expected&&!p.dying&&p.hp+x.amount<=vitals(p).maxHP)}
export function auditView(g){
 const d=g.duo
 return {categories,proposal:d.repair?.turn===d.id?d.repair:null,rows:(d.reviews||[]).slice(-16).map(r=>({...r,repairs:r.repairs.map((x,i)=>({i,kind:x.kind,label:x.label,available:!x.used&&r.round===d.round-1&&r.area===sector(g)&&current(g,x)&&!d.amendments?.some(a=>a.entry===r.entry)}))}))}
}
export function reviewAction(g,who,b){
 const d=g.duo
 check(b.tableId===g.table.id&&b.roundId===d.id&&!g.enemy&&!g.pending&&!d.job&&!Object.keys(d.plans).length&&!Object.keys(g.offers).length,'Finish this turn and reopen the review.')
 const pending=d.repair?.turn===d.id?d.repair:null
 if(b.op==='dismiss'){check(pending&&pending.id===b.id,'That request expired.');delete d.repair;return}
 const entry=g.log.slice(-150).find(x=>x.id===b.entry&&x.kind==='story')
 check(entry,'Reopen a recent GM scene.')
 const row=d.reviews?.find(x=>x.entry===entry.id)
 if(b.op==='note'){
  check(categories.includes(b.kind)&&['Story',...seats].includes(b.target),'Choose a correction type.')
  const note=str(b.note,280)
  amend(g,who,{entry:entry.id,note,target:b.target,roundId:d.id})
  correctInterior(g,entry.id,note,b.target)
  if(row)(row.notes??=[]).push({who,kind:b.kind,note})
  delete d.repair;return
 }
 const candidate=auditView(g).rows.find(x=>x.entry===entry.id)?.repairs.find(x=>x.i===b.index&&x.available)
 check(candidate,'No supported adjustment remains for that turn.')
 const x=row.repairs[b.index]
 if(b.op==='propose'){
  check(!pending,'Review the current request first.')
  d.repair={id:g.log.length+1,by:who,turn:d.id,entry:entry.id,index:b.index,label:x.label}
  log(g,who,'Requested correction for #'+entry.id+' · '+x.label,'event');return
 }
 check(b.op==='approve'&&pending?.by!==who&&pending?.id===b.id&&pending?.entry===entry.id&&pending?.index===b.index,'Your partner must approve the same request.')
 const p=g.players[x.k]
 if(x.item){add(p.stock,x.item,x.amount);sync(p)}
 else p.hp+=x.amount
 x.used=true;delete d.repair
 const note=x.label+'. Both players confirmed the correction. No action or roll was replayed.'
 ;(row.notes??=[]).push({who,kind:x.kind,note})
 log(g,'Table','Correction #'+entry.id+' · '+note,'event')
 ;(d.repairsDone??=[]).push({entry:entry.id,round:row.round,note})
}
