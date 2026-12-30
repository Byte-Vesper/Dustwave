// The UI and server use the same conservative single-action recognizer. Only
// the server changes stock, after a deliberate submission and revision check.
import {ammoNames,attackProfile,info} from './items.mjs'
const clean=t=>String(t||'').toLowerCase().replace(/[’]/g,"'").trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ')
const own=/\bmy (?:own )?(?:backpack|bag|pack|inventory|supplies|gear|pockets?|satchel|kit|items|rucksack|stash|water|ammo|ammunition|remaining (?:ammo|ammunition|water)|current (?:ammo|ammunition)|rounds|bullets|equipment|canteen|weapons?|gun|pistol|rifle|stimpaks?|caps|food|meds|medical supplies)\b/
const counting=/\b(?:how (?:many|much)|any|what)\b.{0,60}\b(?:(?:do|have) i|i (?:have|carry|am carrying|have left)|i've got)\b|\bdo i (?:still )?have\b/
export const packWords=t=>own.test(clean(t))||counting.test(clean(t))
export const waterRisk=t=>/\bwater\b/.test(clean(t))&&/\b(?:safe|safety|drinkable|potable|contaminat\w*|irradiated|poison\w*|toxic|radiation|radioactive|unfamiliar|unknown|analy[sz]e)\b|\btest (?:a |some |the |this |that |my |our |bottle of |sample of )*water\b/.test(clean(t))
export function packIntent(raw){
 const t=clean(raw).replace(/\b(water|ammo|ammunition|food) and (water|ammo|ammunition|food)\b/g,'$1 plus $2').replace(/^(?:i )?(?:check|see) (?:if|whether) i (?:still )?have /,'do i have ').replace(/^(?:please |i(?:'ll| will| want to| would like to)? |let me )/,'')
 if(!t||/[\n;]/.test(raw))return
 if(!String(raw).includes('?')&&/^(?:drink|sip|consume|take a (?:drink|sip) of) (?:some |one |1 |a |my |a bottle of |one bottle of |one of my )?(?:my )?(?:purified |clean )?water(?: from my (?:pack|bag|backpack|inventory|supplies|canteen))?$/.test(t))return {kind:'drink',item:'Purified water'}
 if(waterRisk(t)||/\b(?:and|then|or|but|if|unless|while|before|after|not|never|don't|won't|could|might|should|would|give|trade|drop|take|drink|eat|use|shoot|fire|treat|disarm|repair|attack|traps?|hidden|steal|lost|stolen|missing|find out who|somebody|someone|their|his|her|seat2|seat1|room|well|river|building|shelf|ruins|nearby|outside|crate|locker|desk|cabinet|floor|hatch|behind|under|around|truck|camp|body|corpse|shared|loot|where|who|why|require|need|survival|roll|difficulty|radiated|trapped|broken|diagnose|fix|jammed|scavenge|forage|stashed|concealed|lock|leaking|damage|damaged|tampered|poison|hazards?|clues?|mines?|threats?|tripwires?|injuries|wounds?|pulse|blood|tracks?|terminal|door|grenade trap)\b|[;,\n!?]|\.(?!\d)/.test(t))return
 if(!/^(?:check|look|search|inspect|count|review|dig|rummage|see|list|show|open|go through|take stock of|what|do i|how|can i (?:check|see))\b/.test(t))return
 if(!packWords(t)&&!/\b(?:ammo|ammunition|bullets|rounds|water) (?:remaining|left)\b/.test(t)&&!/^(?:check|count|show)(?: my)? (?:remaining )?(?:ammo|ammunition|inventory|rounds)$/.test(t))return
 if(/\bour (?:supplies|stash|items|inventory|pack|gear|water|ammo)\b/.test(t))return
 if(t.includes(' plus '))return {kind:'lookup',topic:'pack'}
 const filter=ammoNames.find(k=>t.includes(k.toLowerCase()))
 if(filter)return {kind:'lookup',topic:'item',item:filter}
 if(/\bwater\b/.test(t))return {kind:'lookup',topic:'water'}
 if(/\b(?:ammo|ammunition|rounds|bullets|shots|cells|cartridges|shells)\b/.test(t))return {kind:'lookup',topic:'ammo'}
 if(/\bcaps\b/.test(t))return {kind:'lookup',topic:'item',item:'Caps'}
 if(/\bfood\b/.test(t))return {kind:'lookup',topic:'food'}
 if(/\b(?:stimpaks?|stimpacks?)\b/.test(t))return {kind:'lookup',topic:'item',item:'Stimpak'}
 return {kind:'lookup',topic:'pack'}
}
export function packSummary(p,op){
 const stock=p.stock||{},rows=Object.entries(stock).filter(([,n])=>n>0)
 const list=xs=>xs.map(([id,n])=>n+' × '+id).join(' · ')
 if(op.kind==='drink')return 'Drink 1 purified water · '+(stock['Purified water']||0)+' in pack'
 if(op.topic==='item')return (stock[op.item]||0)+' × '+op.item
 if(op.topic==='water')return list(rows.filter(([k])=>/\bwater\b/i.test(k)))||'No water in your pack'
 if(op.topic==='ammo'){
  const a=attackProfile(p).ammo
  const rest=rows.filter(([id])=>id!==a&&ammoNames.includes(id))
  return [a?p.weapon+' · '+(stock[a]||0)+' × '+a:p.managed===false?p.weapon+' · '+p.ammo+' rounds':'',list(rest)].filter(Boolean).join(' · ')||'No ammo in your pack'
 }
 if(op.topic==='food')return list(rows.filter(([k])=>info(k).food))||'No food in your pack'
 return list(rows)||'Your pack is empty'
}
export function explainRoll(q){
 if(!q)return ''
 const kind=q.source||'Source unavailable'
 const diff=q.diff??q.difficulty
 return [kind,q.attr+' + '+q.skill+' D'+diff,q.reason,q.stakes,q.modifier,q.assist?'Assisted by '+q.assist.who:''].filter(Boolean).join(' · ')
}