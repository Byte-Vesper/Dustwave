// A pickup needs a named actor and a completed action in the new narration.
// Earlier prose can disambiguate a noun, never supply an action or quantity.
import {seats} from './game.mjs'
import {catalog} from './ui4/items.mjs'
const tidy=s=>String(s||'').toLowerCase().replace(/[-‐‑]/g,' ').replace(/\s+/g,' ').trim()
const unquote=s=>String(s||'').replace(/“[^”]*(?:”|$)|"[^"]*(?:"|$)/g,' ')
const numberWords=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
const uncertain=/\b(?:not|no|never|if|might|would|could|will|should|unless|without|almost|nearly|before|whether|refuses?|plans?|wants?|pretends?|tries|trying|fails?|failed|hopes?|yesterday|already|earlier|previously|remembers?|offered|offers?|asks?|imagine[sd]?|says?|told|claims? that|had|hasn't|didn't|doesn't|can't)\b|\?/i
const commerce=/\b(?:buys?|bought|sells?|sold|trade[sd]?|barter(?:s|ed)?|in exchange|pays?|paid|hands? over|gives?|gave|passes? to|swaps?|for \d+ caps)\b/i
const verb=/^(.{1,40}?)\s+(?:bags|bagged|stows|stowed|pockets|pocketed|packs|packed|grabs|grabbed|picks up|picked up|collects|collected|takes|took|scoops up|scooped up)\s+(.+)$/i
const boundaries=/,\s*(?:then|but|while|before|after|as|leaving|keeping|using|and (?:then )?[a-z]+s\b)\s+|\s+(?:then|before|while|but|and (?:then )?(?:flips?|opens?|reads?|scans?|examines?|inspects?|checks?|studies|looks?|uses?|leaves?|turns?|walks?))\s+|\s+[—–]\s+/
const special=['Power cell','Spool of signal wire','Service manual']
const itemKeys=id=>{
 const s=tidy(id)
 return [s,s+'s',...(s==='spool of signal wire'?['signal wire','signal wire spool','spools of signal wire']:[])]
}
function decode(phrase,names,source){
 let noun=tidy(phrase).replace(/^(?:the|a|an|his|her|their)\s+/,'')
 const amount=noun.match(/^(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(.+)$/)
 const qty=amount?(Number(amount[1])||numberWords.indexOf(amount[1])):1
 if(amount)noun=amount[2]
 noun=noun.replace(/^(?:first|second|third|remaining|last|other|spare|intact|folded)\s+/,'')
 let id=names.find(k=>itemKeys(k).includes(noun))
 if(!id&&/^(?:cell|spool|manual|pistol|rifle|badge|key|holotape|battery|cartridge)$/.test(noun)){
  const choices=names.filter(k=>tidy(k).split(' ').includes(noun)&&itemKeys(k).some(phrase=>(' '+source+' ').includes(' '+phrase+' ')))
  if(choices.length===1)id=choices[0]
 }
 if(!id||id==='Unarmed'||!Number.isSafeInteger(qty)||qty<1)return
 if(!amount&&noun.endsWith('s')&&(noun!==tidy(id)||id==='Caps'||catalog[id]?.group==='Ammo'))return
 if(qty>(id==='Caps'?1000:catalog[id]?.group==='Ammo'?200:['Weapons','Armor'].includes(catalog[id]?.group)?5:50))return
 return {item:id,qty,noun}
}
export function pickups(g,story,previous=g.log.findLast(r=>r.kind==='story')?.text){
 const names=[...new Set([...Object.keys(catalog),...Object.keys(g.loot),...seats.flatMap(s=>Object.keys(g.players[s].stock)),...special])]
 const source=tidy(unquote(previous)+' '+unquote(story)).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ')
 const found=new Map(),ambiguous=new Set()
 for(let line of unquote(story).replaceAll('’',"'").split(/(?<=[.!?;])\s+|\n+/)){
  line=tidy(line).replace(/^[*_]+/,'')
  if(uncertain.test(line)||commerce.test(line)||/\b(?:from|out of)\s+(?:his|her|their|your|my|[a-z]+'s)\s+(?:own |personal )?(?:pack|bag|inventory|pocket|belt|holster|hand|satchel|pouch)\b/.test(line))continue
  const m=line.match(verb)
  if(!m)continue
  const actors=seats.filter(s=>[s,g.players[s].name].some(n=>tidy(n)===m[1]))
  if(actors.length!==1)continue
  const player=actors[0],shared=/\b(?:shared (?:pile|loot|stash)|party (?:loot|stash))\b/.test(line)
  if(/\b(?:into|in|to) (?:the )?(?:shared|party|other|someone|[a-z]+'s)\b/.test(line))continue
  const list=m[2].split(boundaries)[0].replace(/\s+(?:from|off|out of|into|in)\s+.*$/,'').replace(/[.;!*]+$/,'')
  for(const phrase of list.split(/,\s*(?:and\s+)?|\s+and\s+/)){
   const hit=decode(phrase,names,source)
   if(!hit||catalog[hit.item]?.group==='Aid'&&/\b(?:takes|took)\b/.test(line)||g.loot[hit.item]&&!shared||shared&&!(g.loot[hit.item]>=hit.qty))continue
   const key=player+'|'+hit.item
   if(found.has(key))ambiguous.add(key)
   found.set(key,{player,action:shared?'take':'gain',...hit})
  }
 }
 return [...found].filter(([k])=>!ambiguous.has(k)).map(([,r])=>r)
}
export function samePickup(hit,item){
 const name=tidy(item)
 return hit.noun===name||itemKeys(hit.item).includes(name)||hit.item==='Power cell'&&name==='cell'||hit.item==='Spool of signal wire'&&name==='spool'
}
// Strong verbs also support explicit, non-catalogue quest items proposed by the GM.
// A later inspection in the same sentence is not part of the pickup list.
export function explicitPickup(line,actor,names){
 const raw=tidy(line),m=raw.match(verb)
 if(!m)return
 if(!actor.includes(m[1])){
  // A prior action by the same person can precede the pickup in this sentence.
  const name=actor.find(n=>m[1].startsWith(n+' '))
  if(!name||!m[1].endsWith(' and')||/\b(?:asks?|tells?|orders?|says?|hopes?|wants?|tries)\b/.test(m[1]))return false
 }
 if(uncertain.test(raw)||commerce.test(raw))return false
 const list=' '+m[2].split(boundaries)[0].replace(/\s+(?:from|off|out of|into|in)\s+.*$/,'').replace(/[,;!*]/g,' ').replace(/\.$/,'')+' '
 return names.some(name=>list.includes(' '+name+' ')||list.includes(' '+name+'s '))
}
export const tradeStory=story=>commerce.test(unquote(story))

