// Compile only direct, affirmative player declarations. Never recompile a saved
// plan on load or use the model's interpretation to authorize a pack operation.
import {check,seats} from './game.mjs'
import {info,gun,catalog,vitals} from './ui4/items.mjs'
import {isRobot,selfPowered} from './ui4/creation.mjs'
import {canMove} from './inventory.mjs'
import {reach} from './space112.mjs'
import {layout} from './interior.mjs'
import {attackIntent} from './engagement.mjs'
const clean=s=>String(s||'').trim().toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ')
const lead=/^(?:please\s+)?(?:i(?:['’]ll| will)?\s+)?(?:then\s+)?/i
const verb=/^(?:give|hand|pass|toss|drink|sip|eat|consume|equip|draw|ready|switch to|reload|load|use|inject|apply|administer)\b/i
const cautious=/["“”]|\b(?:if|unless|maybe|might|don't|do not|not|never|can't|avoid|would|could|should|want to|before|instead|without|won't|after (?!that)|while|until|or)\b/i
const hand=/^(give|hand|pass|toss)\s+/i
const other=k=>seats.find(x=>x!==k)
const fail=s=>{throw Error(s+' Nothing submitted or spent.')}
const units={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10}
const known=Object.keys(catalog)
const one=s=>s.replace(/s$/,'')
const strip=s=>clean(s).replace(/^(?:of )?(?:my |the |a |an )/,'')
function itemName(p,label,weapon=false){
 let t=strip(label).replace(/^(?:bottles?|cans?) of /,'').replace(/^(?:my |the )/,'')
 if(t==='clean water'||t==='clean waters')t='purified water'
 if(t==='water'||t==='waters')fail('Specify purified water or dirty water.')
 const exact=known.find(id=>clean(id)===t)
 if(exact)return exact
 const matches=known.filter(id=>one(clean(id))===one(t))
 if(matches.length===1)return matches[0]
 if(weapon&&t.length>=3){
  const choices=Object.keys(p.stock).filter(id=>p.stock[id]&&info(id).group==='Weapons'&&clean(id).endsWith(' '+t))
  if(choices.length===1)return choices[0]
  if(choices.length>1)fail('Which weapon? Name it as shown in Items.')
 }
 fail('Name the exact item from your pack and how many.')
}
function sameRoom(g,who,to){
 const at=layout(g).at
 check(!reach(g,who,to)?.apart&&(!at.Seat1||!at.Seat2||at.Seat1===at.Seat2),'Meet in the same room before sharing supplies.')
}
function transfer(g,who,s){
 const to=other(who),p=g.players[who],tail=s.replace(hand,'')
 const names=[clean(to),clean(g.players[to].name),'my partner'].filter(n=>n&&n!==clean(who)&&n!==clean(p.name))
 let part
 for(const n of names){
  if(tail.startsWith(n+' ')){part=tail.slice(n.length+1);break}
  if(tail.endsWith(' to '+n)){part=tail.slice(0,-4-n.length);break}
 }
 if(!part)fail('Name your partner and the exact quantity to hand over.')
 const m=part.match(/^(?:(a|an|one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:of )?)?(.+)$/)
 const item=itemName(p,m[2])
 if(!m[1]&&(/s$/.test(m[2])||info(item).group==='Ammo'))fail('Give a quantity for '+item+'.')
 const qty=Number(units[m[1]]||m[1]||1)
 if(!Number.isSafeInteger(qty)||qty<1||qty>999)fail('Choose a quantity between 1 and 999.')
 if(!['Aid','Ammo','Materials'].includes(info(item).group)&&!['Caps','Bobby pin'].includes(item))fail('Use Trade to transfer equipment or special items.')
 sameRoom(g,who,to)
 return {kind:'give',to,item,qty}
}
function part(g,who,s,p,previous){
 if(hand.test(s))return transfer(g,who,s)
 if(/^(?:equip|draw|ready|switch to) /.test(s)){
  const item=itemName(p,s.replace(/^(?:equip|draw|ready|switch to) /,''),true)
  check(info(item).group==='Weapons'&&(!isRobot(p)||p.arms?.includes(item)),'Choose a weapon you can equip.')
  check(!p.damaged?.includes(item),'Repair that weapon before equipping it.')
  return {kind:'equip',item,qty:1,to:who}
 }
 if(/^(?:reload|load)\b/.test(s)){
  const label=strip(s.replace(/^(?:reload|load)\s*/,''))
  const weapon=p.weapon,ammo=gun(p).ammo
  check(!label||label==='it'&&previous?.kind==='equip'||['weapon','gun','firearm',clean(weapon)].includes(label)||clean(weapon).endsWith(' '+label),'Name your equipped weapon or equip it first.')
  check(p.managed&&ammo&&!p.damaged?.includes(weapon)&&!gun(p).thrown,'Equip a working ranged weapon with tracked ammo before reloading.')
  return {kind:'reload',item:ammo,qty:0,to:who,weapon}
 }
 const m=s.match(/^(eat|drink|sip|consume|use|apply|inject|administer) (?:one |1 )?(.+)$/)
 if(!m)fail('Separate the unclear step or specify a single item.')
 const patient=m[2].match(/^(?:(?:a|my|the) )?(stimpak|super stimpak|robot repair kit|healing salve) (?:on|to|into) (.+)$/)
 if(patient&&!['me','myself',clean(who),clean(p.name)].includes(patient[2])){
  const to=other(who),t=g.players[to]
  if(![clean(to),clean(t.name),'my partner'].includes(patient[2]))fail('Use a separate treatment step for an injured contact.')
  sameRoom(g,who,to)
  const item=itemName(p,patient[1])
  check(isRobot(t)===!!info(item).repair&&t.hp<vitals(t).maxHP,'Check the patient’s health and treatment.')
  return {kind:'aid',item,to,qty:1}
 }
 if(patient)m[2]=patient[1]
 if(/\b(?:on|into|to) (?!me$|myself$)/.test(m[2]))fail('Use one named patient or visibly injured contact in a separate treatment step.')
 const item=itemName(p,m[2].replace(/ (?:on myself|on me|from my (?:pack|bag|inventory))$/,'')),i=info(item)
 check(i.group==='Aid'&&!!i.repair===isRobot(p)&&(!selfPowered(p)||!(i.food||i.water)),'That item does not work for this character.')
 check(!/drink|sip/.test(m[1])||i.water,'Choose a drink from your pack.')
 check(m[1]!=='eat'||i.food,'Choose a food item.')
 if((i.heal||i.repair)&&!i.food&&!i.water)check(p.hp<vitals(p).maxHP,'Already at maximum HP. Keep that supply.')
 check(!i.cleanse||p.rads>0,'No radiation to treat.')
 return {kind:'consume',item,to:who,qty:1,...(i.risk?{risk:'Possible radiation'}:{})}
}
export function planMove(g,who,raw,legacy){
 const text=String(raw||'').trim().replace(/[.!]+$/,'')
 if(!text||legacy?.length)return
 // Preserve food names that contain the conjunction.
 const parts=text.replace(/\b(mac|pork) and (cheese|beans)\b/ig,'$1 & $2')
  .split(/\s*(?:[,;]\s*(?:(?:and then|and|then)\s+)?|[.!]\s+|\s+(?:and then|and|then|after that)\s+)\s*/i)
  .map(x=>x.trim().replace(lead,'').replace(/\b(mac|pork) & (cheese|beans)\b/ig,'$1 and $2'))
 const first=clean(parts[0])
 const supplies=/\b(?:water|food|ammo|stimpaks?|rounds?|shells?|fusion cells?|caps|radaway|rad-x|mutfruit|repair kits?)\b/
 const directed=s=>verb.test(s)&&!/^pass this turn|^ready (?:for|to) |^draw (?:a |the )?(?:map|picture|sketch|attention|fire|diagram|line)|^load (?:the |a )?(?:tape|holotape|file|program|truck|cart)/i.test(s)
 if(!parts.some(s=>directed(s)))return
 if(parts.some(c=>/^(?:if|unless|maybe|might|can i|could i|would|should|don't|do not|never|avoid)\b/i.test(c))&&directed(first))fail('Describe the pack steps separately from questions or conditions.')
 if(parts.length===1&&!/^(?:reload\b|(?:drink|sip|eat|consume) )/.test(first)&&!(hand.test(first)&&supplies.test(first))&&!/^(?:equip|draw|switch to) (?:my |the )?(?:.+ )?(?:pistol|rifle|shotgun|knife|gun|bat|weapon)$/.test(first))return
 if(parts.length===1&&hand.test(first)&&!/seat1|seat2|my partner/.test(first))return
 if(parts.length===1&&/^drink |^eat |^sip /.test(first)&&/\b(?:river|well|lake|stream|fountain|puddle|tap|ground|pond)\b/.test(first))return
 if(!directed(first)){
  if(parts.slice(1).some(s=>/^(?:give|hand|reload|equip|drink|eat|inject|consume)\b/i.test(s)))fail('Put the pack steps first. Leave one scene action for last.')
  return
 }
 // Leave ordinary prose about using a tool to the skill referee.
 if(/^(?:use|apply|administer|inject) /.test(first)&&!supplies.test(first)&&!known.some(k=>info(k).group==='Aid'&&first.includes(clean(k))))return
 if(parts.length>4||parts.some(x=>!x))fail('Use up to four clear steps, with one final scene action.')
 if(cautious.test(clean(text))||text.includes('?'))fail('State each step directly or use Ask GM for a question. Separate conditional actions.')
 check(!g.soloSeat,'Use one pack action at a time on Separate Paths.')
 const p=structuredClone(g.players[who]),orders=[]
 check(p.hp&&!p.dying,'Recover before acting.')
 let focus=''
 for(const [i,rawPart] of parts.entries()){
  const s=clean(rawPart)
  if(!directed(s)){
   if(i!==parts.length-1||! /^(?:check|inspect|examine|review|read|watch|look|study|listen|hold|wait|keep|ask|talk|speak|tell|greet|say|approach|walk|move|enter|open|hack|search|scan|investigate|cover|pick|sneak|climb|repair|rewire|disarm|unlock|persuade|negotiate|convince|distract|trace|access|observe|compare|count|test|follow|try)\b/.test(s)||attackIntent(rawPart,''))fail('Use pack steps first, then one clear scene action. Submit attacks separately.')
   focus=rawPart
   continue
  }
  const x=part(g,who,s,p,orders.at(-1))
  if(['reload','equip','consume','aid'].includes(x.kind)&&orders.some(y=>y.kind===x.kind))fail('Use only one '+x.kind+' step in this turn.')
  check(g.offers[who]?.item!==x.item,'Finish the trade for '+x.item+' first.')
  check(p.stock[x.item]>=Math.max(x.qty,1),'Not enough '+x.item+' for every step. Nothing was spent.')
  if(x.kind==='give')canMove(p,x.item,x.qty)
  if(['give','consume','aid'].includes(x.kind))p.stock[x.item]-=x.qty
  if(x.kind==='equip'){p.weapon=x.item;p.managed=true}
  if(x.kind==='reload')x.available=p.stock[x.item]
  orders.push(x)
 }
 if(!orders.length)return
 return {orders,focus}
}
export function planLines(plan){
 const lines=plan.orders.map(x=>{
  if(x.kind==='reload')return 'Reload '+x.weapon+' · '+x.available+' × '+x.item+' · no ammo spent'
  if(x.kind==='equip')return 'Equip '+x.item
  if(x.kind==='aid')return 'Use 1 × '+x.item+' on '+x.to
  if(x.kind==='give')return 'Give '+x.to+' · '+x.qty+' × '+x.item
  return 'Use 1 × '+x.item+(x.risk?' · '+x.risk:'')
 })
 if(plan.focus)lines.push(plan.focus)
 return lines.map((s,i)=>(i+1)+'. '+s)
}
export function guardPlans(g){
 const d=g.duo
 for(const [who,plan] of Object.entries(d.sequences||d.decision?.sequences||d.job?.sequences||{})){
  const p=g.players[who],stock={...p.stock}
  let weapon=p.weapon
  for(const x of plan.orders){
   if(x.kind==='equip')weapon=x.item
   check((stock[x.item]||0)>=Math.max(1,x.qty)&&g.offers[who]?.item!==x.item&&(x.kind!=='reload'||weapon===x.weapon),'That item is needed by a submitted plan. Withdraw the action before changing it.')
   if(['give','consume','aid'].includes(x.kind))stock[x.item]-=x.qty
  }
 }
}
