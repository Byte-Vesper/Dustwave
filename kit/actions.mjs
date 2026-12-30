import {reach,space} from './space112.mjs'
// Only complete, affirmative clauses enter the ledger. No effects from proposals or dialogue.
import {check,log,seats} from './game.mjs'
import {add,sync} from './characters.mjs'
import {use,canMove} from './inventory.mjs'
import {info,vitals} from './ui4/items.mjs'
import {isRobot,perkRank} from './ui4/creation.mjs'
import {sector} from './chronicle.mjs'
import {sightPenalty} from './ui5/field-rules.mjs'

const clean=t=>String(t||'').toLowerCase().replace(/[’]/g,"'").trim()
const nearby=g=>g.duo.situation?.place===sector(g)?g.duo.situation:null
const supplies=['Stimpak','Super stimpak','Robot repair kit','Purified water','RadAway','Rad-X','Bobby pin','Caps','Mentats','Fusion cell','10mm rounds','.38 rounds','.308 rounds','Shotgun shells']
const one=s=>s.replace(/s$/,'')
const itemFor=word=>supplies.find(x=>one(clean(x))===one(word))
const parts=raw=>clean(raw).replace(/[.!]+$/,'').split(/\s*(?:,?\s+(?:and then|then|and|after that)\s+|;\s*|,\s*)/).map(t=>t.replace(/^(?:i |i'll |i will )/,'').trim())
const risk=/^(?:hack|pick |repair |disarm |crack |sneak |climb |persuade |force |rewire |shoot |attack |fire at |treat |stabilize |scavenge )/
// Inspecting a visible label is different from finding, deciphering or obtaining a map.
export function readMap(raw){
 const line=clean(raw).replace(/[.!]$/,'')
 if(line.length>105||/\b(?:hidden|secret|trap|steal|search|find|locate|obscured|decode|cipher|coded|encrypted|faded|without|before|if|while|then|and|for|to|hiding|concealed|forge|hack|take apart|disarm)\b/.test(line))return false
 return /^(?:i )?(?:read|review|study|inspect|examine|check|look at|take a (?:closer )?look at) (?:(?:the |my |our )?(?:[a-z0-9'-]+ ){1,5}on )?(?:the|my|our|this) (?:laminated |paper |vault )?map$/.test(line)
}
// Asking someone to clarify an assignment is separate from performing it.
// Keep requests for hidden facts, conjecture and compound actions with the GM.
export function taskQuestion(raw){
 const line=clean(raw).replace(/^[“"]|[”"]$/g,'')
 if(line.length>116||!line.endsWith('?')||/[,.!;?\n]/.test(line.slice(0,-1))||
  /\b(?:and|then|while|before|after|if|unless|instead|without|secret|hidden)\b/.test(line))return false
 return /^what (?:(?:do|does|did) (?:you|he|she|they|(?:the )?[a-z'-]+) (?:want|need|ask|tell) (?:us|me) to [a-z '-]+|did you (?:search|inspect|investigate|examine)(?: [a-z '-]+)?)\?$/.test(line)
}
export function routine(raw){
 if(readMap(raw)||taskQuestion(raw))return true
 return /^(?:i )?(?:(?:look at|read|check|count|inspect|review) (?:my |our )(?:pip-?boy|ammo|ammunition|pack|inventory|supplies|quest log|journal|map|caps|weapons?|gear|notes?)|wait here|stand still|pass this turn|hold position|say hello|wave hello|listen to (?:my |the )?radio)[.!]?$/i.test(String(raw||'').trim())
}
export function steps(g,who,raw){
 if(!raw||/[?"“”]|\b(?:if|unless|might|maybe|don['’]t|not|avoid|would|could|should|want to|ask|tell|before|instead|without)\b/i.test(raw))return []
 const clauses=parts(raw),other=seats.find(k=>k!==who),out=[]
 if(clauses.length>2)return []
 for(const t of clauses){
  const m=t.match(/^(?:give|hand|pass|offer) (seat1|seat2) (?:(a|an|one|two|three|\d+) (?:of )?)?(?:my |the )?(.+)$/)||t.match(/^(?:give|hand|pass) (?:(a|an|one|two|three|\d+) (?:of )?)?(?:my |the )?(.+) to (seat1|seat2)$/)?.map((x,i,a)=>a[[0,3,1,2][i]])
  if(m&&m[1]===clean(other)&&!t.startsWith('offer ')){
   const item=itemFor(m[3]),qty=({a:1,an:1,one:1,two:2,three:3})[m[2]]??Number(m[2]||1)
   if(!item||!m[2]&&/s$/.test(m[3])||!Number.isSafeInteger(qty)||qty<1||qty>999)return []
   out.push({kind:'give',to:other,item,qty});continue
  }
  const a=t.match(/^(?:use|apply|administer|inject) (?:my |a |one |the )?(.+?)(?: (?:on|to|into) ([\w '-]+))?$/)
  if(a){
   const item=/^(?:other|second|remaining one|another|it)$/.test(a[1])?out.at(-1)?.item:itemFor(a[1])
   if(/s$/.test(a[1])||!['Stimpak','Super stimpak','Robot repair kit'].includes(item))return []
   const target=a[2]||'myself',seat=['myself','me'].includes(target)?who:seats.find(k=>clean(k)===target)
   if(seat)out.push({kind:'aid',to:seat,item,qty:1})
   else{
    const npc=nearby(g)?.contacts?.find(x=>clean(x.name)===target)
    if(!npc||!/\b(?:wounded|injured|bleeding|hurt|unconscious|dying|critical|badly burned)\b/i.test(npc.state)||/\b(?:dead|absent|departed|gone|stable|treated|unhurt|not injured|uninjured|deceased|fled)\b/i.test(npc.state)||item==='Robot repair kit'||/robot|protectron|sentry bot/i.test(npc.name+' '+npc.state))return []
    out.push({kind:'patient',to:npc.name,item,qty:1})
   }
   continue
  }
  return []
 }
 return out
}
export function validateMove(g,who,text){
 const list=steps(g,who,text),p=g.players[who]
 const clauses=parts(text)
 if(!/[?"]|\b(?:if|maybe|could|should|not|don't|would)\b/i.test(text)){
  if(!list.length&&(clauses.length>1||/\b(?:stimpaks|robot repair kits|on|into|to|give|hand)\b/i.test(text))&&clauses.every(t=>/^(?:give|hand|use|apply|administer|inject|pass) /.test(t))&&/\b(?:stimpaks?|robot repair kits?)\b/i.test(text)&&!/\b(?:unless|might|avoid|want to|ask|tell|before|instead|without)\b/i.test(text)){
   check(false,'Specify a quantity and a player or visibly injured contact. Separate other steps. Nothing was spent.')
  }
  check(clauses.filter(t=>risk.test(t)).length<2,'Choose one risky action this turn. Save the next one until the result is known.')
  check(!(clauses.length>2&&clauses.every(t=>/^(give|hand|use|apply|inject|pass) /.test(t))),'Plan up to two supply steps at a time.')
 }
 if(!list.length)return
 check(p.hp&&!p.dying?.stable,'Recover before giving supplies or treating someone.')
 check(list.filter(x=>x.kind!=='give').length<2,'One treatment per turn. You can also hand over supplies.')
 const balance={...p.stock}
 for(const x of list){
  check(!reach(g,who,x.to)?.apart,'Move into the same room before handing over supplies or treating someone.')
  check(g.offers[who]?.item!==x.item,'Finish the trade for '+x.item+' first.')
  check(balance[x.item]>=x.qty,'Not enough '+x.item+' for every step. Nothing was spent.')
  balance[x.item]-=x.qty
  if(x.kind==='give')canMove(p,x.item,x.qty)
  if(x.kind==='aid'){
   const t=g.players[x.to]
   check(isRobot(t)===(x.item==='Robot repair kit'),'Check that the treatment matches the patient.')
   check(t.hp<vitals(t).maxHP,'Already at maximum HP. Save that supply.')
  }
 }
}
export function patientCheck(g,who,list){
 const x=list.find(x=>x.kind==='patient')
 if(!x)return
 return {skill:'Medicine',attr:'I',difficulty:1,source:'Dustwave house rule',reason:'Treating a visibly injured contact.',stakes:'Stabilize '+x.to+'. On failure keep the '+x.item+'. Earlier handoffs still stand.'}
}
export function adjudicate(g,job=g.duo.job){
 if(!job?.actions||!['actions','checks'].includes(job.reason))return []
 const orders=[]
 for(const who of seats){
  if(job.sequences?.[who]){
   for(const x of job.sequences[who].orders)orders.push({...x,who,ok:true,planned:true})
   continue
  }
  if(who===job.assist?.who)continue
  const list=steps(g,who,job.actions[who])
  if(!list.length)continue
  for(const x of list){
   const roll=job.results?.find(y=>y.player===who&&y.skill==='Medicine')
   orders.push({...x,who,ok:x.kind!=='patient'||!!roll?.success})
  }
 }
 return orders
}
export function reservedChange(orders,row){
 if(!row)return false
 if(orders.some(x=>x.planned&&(
   x.kind==='reload'&&row.action==='fire'&&row.player===x.who||
   x.kind==='consume'&&row.player===x.who&&['heal','rads'].includes(row.action)||
   (row.action==='loot'||[x.who,x.to].includes(row.player))&&one(clean(row.item))===one(clean(x.item))
 )))return true
 return orders.some(x=>(clean(row.item).replace(/s$/,'')===one(clean(x.item))||['aid','patient'].includes(x.kind)&&row.action==='heal'&&row.player===(x.kind==='patient'?x.who:x.to))&&[x.who,x.to].includes(row.player))
}
export function executeOrders(g,job,orders=adjudicate(g,job)){
 if(!orders.length||g.enemy||g.pending)return
 const claimed=new Set(),results=[]
 for(const x of orders){
  const p=g.players[x.who],t=g.players[x.to]
  const prefix=x.who+' · '+x.item+' → '+x.to
  if(x.kind==='reload'){
   check(p.weapon===x.weapon&&p.stock[x.item]>0,'Reload no longer matches your weapon or ammo.')
   sync(p)
   results.push(x.who+' · Reloaded '+x.weapon+' · '+p.stock[x.item]+' × '+x.item+' · no ammo spent')
   continue
  }
  if(x.kind==='equip'){
   check(p.stock[x.item]>0,'Planned weapon unavailable.')
   p.managed=true;p.weapon=x.item;sync(p)
   results.push(x.who+' · Equipped '+x.item)
   continue
  }
  if(x.kind==='consume'){
   const before=p.hp
   use(p,x.item);sync(p)
   results.push(x.who+' · Used '+x.item+' · '+(p.stock[x.item]||0)+' left'+(p.hp!==before?' · HP '+before+' → '+p.hp:''))
   continue
  }
  if(!x.ok||claimed.has(x.to)&&x.kind!=='give'||!(p.stock[x.item]>=x.qty)||g.offers[x.who]?.item===x.item){
   results.push(prefix+' · '+(!x.ok?'test failed':'unavailable')+' · no additional supply spent');continue
  }
  if(x.kind==='give'){
   canMove(p,x.item,x.qty)
   add(p.stock,x.item,-x.qty);add(t.stock,x.item,x.qty);sync(p);sync(t)
   results.push(prefix+' × '+x.qty+' · '+(p.stock[x.item]||0)+' left, '+t.stock[x.item]+' received total')
  }else if(x.kind==='aid'){
   if(t.hp>=vitals(t).maxHP){results.push(prefix+' · full HP, supply kept');continue}
   const before=t.hp
   use(t,x.item,p)
   if(t.hp&&t.dying)delete t.dying
   results.push(prefix+' · HP '+before+' → '+t.hp+' · '+(p.stock[x.item]||0)+' left')
   claimed.add(x.to)
  }else{
   add(p.stock,x.item,-1)
   const state='Stabilized by '+x.who+' with a '+x.item+'. Still needs follow-up care.'
   const scene=nearby(g),contact=scene?.contacts?.find(c=>c.name===x.to)
   if(scene&&!contact)(scene.contacts??=[]).push({name:x.to,state,round:job.round})
   if(contact){contact.state=state;contact.round=job.round}
   g.duo.facts.push({type:'NPC',name:x.to,text:state,round:job.round})
   results.push(prefix+' · stabilized · '+(p.stock[x.item]||0)+' left')
   claimed.add(x.to)
  }
 }
 log(g,'Referee',results.join('\n'),'event')
}
export function sceneModifiers(g,who,raw,q){
 const p=g.players[who],reason=[],t=clean(raw),scene=nearby(g)
 let diff=q.difficulty
 const adjust=(label,k)=>{const next=Math.max(0,Math.min(5,diff+k));if(next!==diff)reason.push(label+' '+(k>0?'+':'−')+Math.abs(next-diff));diff=next}
 if(q.source!=='Published adventure'&&q.skill==='Repair'&&p.origin==='Mister Handy'&&/\b(?:weld|welding|cut|torch|saw)\b/.test(t)&&Object.keys(p.stock||{}).some(k=>p.stock[k]&&/torch|buzz[- ]saw/i.test(k)&&!p.damaged?.includes(k)))adjust('Working robot tool (house rule)',-1)
 if(q.source!=='Published adventure'&&q.skill==='Lockpick'&&/\b(?:lockpick set|locksmith.s tools)\b/.test(t)&&Object.keys(p.stock||{}).some(k=>p.stock[k]&&/lockpick set|locksmith.s tools/i.test(k)&&!p.damaged?.includes(k)))adjust('Lock tools (house rule)',-1)
 const roomLight=space(g).players[who]?.lighting
 const dark=roomLight==='Dark'||roomLight!=='Lit'&&/\b(?:pitch.black|unlit|in darkness|no light|total darkness|in the dark)\b/i.test([scene?.nearby,scene?.hazard,t].join(' '))
 const seeing=/\b(?:look|spot|scan|search|inspect|examine|watch|read|find|notice|detect|track|identify)\b/.test(t)
 if(dark&&(seeing||['Lockpick','Repair','Medicine'].includes(q.skill))&&q.source!=='Published adventure'){
  const light=Object.keys(p.stock||{}).some(k=>p.stock[k]>0&&/flashlight|lantern|torch/i.test(k)&&t.includes(clean(k))&&!p.damaged?.includes(k))
  if(light||!sightPenalty(p,true))reason.push(light?'Light offsets darkness':'Night vision offsets darkness')
  else adjust('Darkness (house rule)',1)
 }
 if(q.attr==='P'&&p.origin==='Mister Handy'&&(seeing||/\bsmell\b/.test(t)))adjust('Robot senses · Core 55',-1)
 if(q.skill==='Science'&&perkRank(p,'Hacker')&&/\b(?:hack|hacking|bypass|override)\b.*\b(?:terminal|computer|mainframe|system|network)\b/.test(t))adjust('Hacker · Core 65',-1)
 return {...q,difficulty:diff,modifier:[q.modifier,...reason].filter(Boolean).join(' · ')||undefined}
}
