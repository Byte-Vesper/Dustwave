// Tactical house rules. All quantities, damage and outcomes belong to the table.
import {randomInt} from 'node:crypto'
import {check,seats,log,advance,hit,resolve,spendAmmo} from './game.mjs'
import {add,sync} from './characters.mjs'
import {account} from './referee.mjs'
import {foes,info,attackProfile,vitals} from './ui4/items.mjs'
import {firingMods,shotDistance} from './ui5/field-rules.mjs'
import {prepareStrike,afterStrike} from './tactics.mjs'
import {sector} from './chronicle.mjs'

import {counterMove} from './counter124.mjs'
const laneNames=['Left','Center','Right']
export function roleFor(name){
 if(/protectron|assaultron|sentry|turret|robot|drone|mister handy|eyebot|robobrain|automatron/i.test(name))return 'Machine'
 if(/feral|glowing one|ghoul horde/i.test(name))return 'Swarm'
 if(/hound|mole ?rat|deathclaw|radroach|scorpion|bloatfly|bloodbug|yao guai|wolf|wild dog|beast|creature|brahmin/i.test(name))return 'Wildlife'
 if(/super mutant|brute|behemoth/i.test(name))return 'Heavy'
 if(/merc|gunner|trooper|soldier|sniper|ranger|veteran|patrol|knight|guard/i.test(name))return 'Soldier'
 return 'Raider'
}
const social=f=>['Soldier','Heavy','Raider'].includes(f.role)
export function equipFoe(f,i=0){
 if(f.role)return
 f.role=roleFor(f.name)
 f.lane=['Center','Left','Right'][i%3];f.offset=0
 f.boss=!!(/\b(?:boss|warlord|commander|behemoth|chieftain|alpha|overseer|queen|king|champion)\b/i.test(f.name)||f.maxHP>=18&&/brute|leader|deathclaw|sentry/i.test(f.name))
 f.pack={}
 if(['Wildlife','Swarm'].includes(f.role)){f.kit='Melee';f.rounds=0;f.weapon='Natural attack';return}
 if(f.role==='Machine'){f.weapon=f.weapon||'Integrated weapon';return}
 if(f.sourcePage&&f.weapon)return
 const aliases={knife:'Combat knife',bat:'Baseball bat',club:'Board',sword:'Machete'}
 const actual=f.weapon&&(aliases[f.weapon.toLowerCase()]||f.weapon)
 f.weapon=actual&&info(actual).damage?actual:f.kit==='Melee'?(f.role==='Heavy'?'Sledgehammer':'Combat knife'):f.kind==='energy'?'Laser pistol':f.role==='Soldier'?'Combat rifle':'Pipe pistol'
 f.ammoType=info(f.weapon).ammo||null
 if(!f.sourcePage){
  if(f.role==='Soldier'||f.boss)f.pack.Stimpak=1
  if(f.role==='Heavy'||f.boss||f.role==='Soldier'&&i===0)f.pack['Frag grenade']=1
 }
}
export function rememberAmbush(g,job){
 if(job.reason!=='checks'||g.enemy||g.pending)return
 const hidden=job.results.filter(x=>x.success&&x.skill==='Sneak'&&/^(?:i )?(?:set (?:up )?(?:an? )?ambush|lie in wait)\b/i.test(job.actions[x.player]?.trim())).map(x=>x.player)
 if(job.team?.kind==='ambush'&&job.results.some(r=>r.player===job.team.lead&&r.skill==='Sneak'&&r.success)){
  hidden.splice(0,hidden.length,job.team.lead,job.team.who)
 }
 if(!hidden.length)return
 g.duo.ambush={place:sector(g),round:g.duo.round+1,hidden}
 log(g,'Combat',hidden.join(' and ')+' prepared an ambush · start hidden if combat begins here next turn.','event')
}
export function prepareField(e,story,g){
 const ambush=g?.duo?.ambush
 if(ambush){
  delete g.duo.ambush
  if(ambush.round===g.duo.round&&ambush.place===sector(g)){
   for(const seat of ambush.hidden)e.field.positions[seat].hidden=true
   log(g,'Combat','Ambush · '+ambush.hidden.join(' and ')+' start hidden.','event')
  }
 }
 const f=e.field
 f.dark=/\b(?:pitch.black|unlit|in darkness|no light|total darkness|in the dark)\b/i.test(story)
 f.coverHP=2*f.coverDice+2
 f.hazardLive=!!f.hazard
 f.start=e.round
 foes(e).forEach((t,i)=>equipFoe(t,i))
 counterMove(g,e)
}
export function chooseTarget(g,foe,alive,roll=randomInt){
 const pos=g.enemy.field.positions
 const score=s=>{
  const p=g.players[s],where=pos[s],distance=shotDistance(where,foe)
  const visibility=where.screened?-50:where.hidden?-10:0
  if(foe.role==='Machine')return visibility+(where.cover?0:3)+(p.weapon==='Unarmed'?0:2)-distance
  if(foe.role==='Swarm'||foe.role==='Wildlife'||foe.kit==='Melee')return visibility-distance*5-p.hp/vitals(p).maxHP
  if(foe.role==='Soldier')return visibility+(where.cover?0:4)+(where.overwatch?2:0)-distance
  return visibility+(where.cover?0:1)-p.hp/vitals(p).maxHP
 }
 const best=Math.max(...alive.map(score)),pool=alive.filter(s=>score(s)===best)
 return pool[roll(pool.length)]
}
function leave(g,f,status){
 f.morale=status;f.departed=true;f.remainingHP=f.hp;f.hp=0
 log(g,f.name,status+' · leaves the fight. No body or kill reward.','event')
}
export function enemyAction(g,f,seat,roll=randomInt){
 const e=g.enemy,pos=e.field.positions[seat],range=shotDistance(pos,f)
 if(!f.role)equipFoe(f)
 if(f.boss&&!f.phase&&f.hp*2<=f.maxHP){
  f.phase=2;f.morale='Enraged';f.cover=false
  if(f.kit==='Melee'){f.offset=Math.max(-3,f.offset-1);f.vicious=true}
  else{f.pierce=(f.pierce||0)+1;f.lane=f.lane==='Left'?'Right':'Left'}
  log(g,f.name,'Phase II · '+(f.kit==='Melee'?'Frenzy, Vicious strikes':'Armor-piercing fire, shifts flank'),'event')
 }
 if(f.role==='Wildlife'&&!f.boss&&!f.sourcePage&&f.hp*4<=f.maxHP&&roll(6)<3){leave(g,f,'Retreated');return true}
 if(f.pack.Stimpak&&f.hp*3<=f.maxHP&&f.maxHP>3&&!f.phase){
  delete f.pack.Stimpak
  const n=Math.min(4,f.maxHP-f.hp)
  f.hp+=n;f.cover=e.field.coverHP>0
  log(g,f.name,'Uses a Stimpak · +'+n+' HP · '+f.hp+' HP left','event');return true
 }
 if(f.kit==='Melee'&&range>0){
  f.offset=Math.max(-3,f.offset-(f.role==='Swarm'||f.phase?2:1))
  f.cover=false
  log(g,f.name,'Rushes '+seat+' · '+['Close','Medium','Long','Extreme'][shotDistance(pos,f)],'event');return true
 }
 if(pos.screened||pos.hidden||f.suppressed)return false
 if(f.pack['Frag grenade']&&range<=1&&pos.cover&&e.round>=2){
  delete f.pack['Frag grenade'];f.cover=false
  log(g,f.name,'Throws last frag grenade at '+seat+' · blast hits the barricade.','event')
  damageCover(g,2)
  hit(g,f.name,g.players[seat],Math.min(4,f.damage+1),{kind:'physical'})
  return true
 }
 if(!f.sourcePage&&f.kit!=='Melee'&&e.round>1&&pos.cover&&!f.flanked&&f.role==='Raider'){
  f.flanked=true;f.lane=pos.flank==='Left'?'Right':'Left';f.cover=false
  log(g,f.name,'Flanks '+seat+' on the '+f.lane.toLowerCase()+' · next clear attack bypasses cover.','event')
  f.crossfire=seat;return true
 }
 if(f.role==='Soldier'&&e.field.coverHP>0&&!f.phase)f.cover=true
 if(f.role==='Soldier'&&f.rounds>=2&&e.round%2===0&&!pos.suppressed){
  f.rounds-=2;pos.suppressed=true
  log(g,f.name,'Suppresses '+seat+' · 2 rounds spent · +1 difficulty on the next attack until repositioning.','event');return true
 }
 return false
}
export function damageCover(g,amount){
 const e=g.enemy
 if(!e?.field?.coverHP||amount<1)return
 const field=e.field
 field.coverHP=Math.max(0,field.coverHP-amount)
 if(!field.coverHP){
  for(const t of [...foes(e),...Object.values(field.positions)])t.cover=false
  log(g,'Combat','Barricade destroyed · everyone loses its protection.','event')
 }else log(g,'Combat','Cover · '+field.coverHP+' integrity left.','event')
}
export function react(g,f){
 for(const s of seats){
  const p=g.players[s],pos=g.enemy.field.positions[s]
  if(!pos.overwatch||!f.hp||!p.hp||p.dying?.stable||p.stunned||pos.screened)continue
  delete pos.overwatch
  const w=attackProfile(p)
  if(w.melee||!p.ammo||p.damaged?.includes(p.weapon))continue
  firingMods(p,w,f,pos)
  const diff=prepareStrike(g,s,w,f),spent=spendAmmo(p,1)
  const r=resolve(p,w.skill,w.attr,diff,0)
  account(g,s,r,true);afterStrike(g,s,w)
  log(g,s,'Overwatch → '+f.name+' · '+(r.ok?'Hit':'Miss')+' · '+spent,'roll',{dice:r.dice,label:'Reaction · D'+diff})
  if(r.ok)hit(g,s,f,w.damage,w)
  if(p.managed)sync(p)
 }
}
export function tactic(g,who,b,roll=n=>randomInt(1,n+1)){
 const e=g.enemy,p=g.players[who],pos=e?.field?.positions[who]
 check(pos&&e.turn===who&&p.hp&&!p.dying?.stable&&!e.second&&!g.pending,'Wait for your next main action.')
 const f=foes(e)[b.index]
 const w=attackProfile(p)
 if(b.mode==='negotiate'){
  check(Number.isInteger(b.index)&&f?.hp&&social(f)&&!f.boss&&!f.sourcePage&&!f.refused,'Cannot negotiate with this target.')
  const diff=f.hp*2<=f.maxHP||f.morale==='Shaken'?1:3
  const r=resolve(p,'Speech','C',diff,0,roll)
  account(g,who,r)
  log(g,who,'Parley with '+f.name+' · '+(r.ok?'Accepted':'Refused')+' · Speech D'+diff,'roll',{dice:r.dice,label:'CHA + Speech · no repeat attempt'})
  if(r.ok)leave(g,f,'Surrendered');else f.refused=true
 }else if(b.mode==='hazard'){
  check(e.field.hazard&&e.field.hazardLive,'No active local hazard.')
  const r=resolve(p,'Repair','I',2,0,roll)
  account(g,who,r)
  log(g,who,'Isolate '+e.field.hazard+' · '+(r.ok?'Safe for this encounter':'Still active'),'roll',{dice:r.dice,label:'INT + Repair D2'})
  if(r.ok){e.field.hazardLive=false;e.field.hazard=null}
 }else{
  check(!pos.screened&&!p.damaged?.includes(p.weapon)&&!w.melee&&!w.thrown&&p.ammo>0,'Ready a working firearm with a clear line of sight.')
  if(b.mode==='overwatch'){
   pos.overwatch=true
   log(g,who,'On overwatch · fires once at the next exposed opponent.','event')
  }else{
   check(b.mode==='suppress'&&Number.isInteger(b.index)&&f?.hp&&p.ammo>=2&&w.rate>0,'Suppression requires a live target and two rounds from a rapid-fire weapon.')
   check(!f.suppressed,'That opponent is already suppressed.')
   const spent=spendAmmo(p,2)
   f.suppressed=true;f.cover=false;afterStrike(g,who,w)
   log(g,who,'Suppresses '+f.name+' · +1 difficulty next attack · '+spent,'event')
   if(p.managed)sync(p)
  }
 }
 advance(g)
}
export function saveBodies(g,e,beaten){
 if(!g.duo||e.manual||!g.world)return
 for(const f of beaten){
  if(!f.role||f.sourcePage)continue
  const stock={...f.pack}
  const weapon=f.dropped?.weapon||f.weapon
  if(info(weapon).damage&&weapon!=='Unarmed')stock[weapon]=1
  const n=f.dropped?.rounds??f.rounds
  if(f.ammoType&&n>0)stock[f.ammoType]=n
  if(f.role==='Machine')stock.Circuitry=1
  if(!Object.keys(stock).length)continue
  ;(g.duo.bodies??=[]).push({id:g.log.length+'-'+foes(e).indexOf(f),place:sector(g),name:f.name,round:g.duo.round,stock})
 }
}
export function localBodies(g){
 return (g.duo?.bodies||[]).filter(x=>x.place===sector(g)).slice(-30).reverse()
}
export function bodyFor(g,text){
 const m=text.trim().match(/^(?:i )?(?:search|loot|check|strip) (?:the )?(?:dead |fallen )?([a-z0-9 '’-]+?)(?:['’]s (?:body|corpse|remains)| (?:body|corpse|remains))?[.!]?$/i)
 if(!m)return
 const name=m[1].toLowerCase(),all=localBodies(g)
 const matches=all.filter(x=>/^(?:corpse|body|remains)$/.test(name)||x.name.toLowerCase()===name||x.name.toLowerCase().replace(/ \d+$/,'')===name)
 check(matches.length<=1,'Choose a specific body from Combat → Search the fallen.')
 return matches[0]
}
export function searchBody(g,who,id){
 check(!g.enemy&&!g.pending&&!g.duo.job&&!Object.keys(g.duo.plans).length&&!Object.keys(g.offers).length&&g.players[who].hp&&!g.players[who].dying?.stable,'Finish the current turn first.')
 const body=localBodies(g).find(x=>x.id===id)
 check(body&&!body.searched,'That body was already searched or is out of reach.')
 const lines=Object.entries(body.stock).map(([k,n])=>n+' × '+k)
 for(const [item,n] of Object.entries(body.stock))add(g.loot,item,n)
 body.searched=who;body.stock={}
 log(g,who,'Searched '+body.name+' · '+lines.join(', ')+' → shared loot.','event')
}
export function closeRound(g){
 const e=g.enemy
 const entries=g.log.slice(e.field.from??0).filter(r=>['roll','event'].includes(r.kind)&&/takes \d+ damage|suppresses|surrendered|HP left|cover|hit|overwatch|rushes|flanks|phase II|stunned/i.test(r.text))
 e.field.from=g.log.length
 const picks=entries.slice(-3).map(r=>r.text.slice(0,160))
 e.field.report={round:e.round-1,lines:picks}
 if(picks.length)log(g,'Combat','Round '+(e.round-1)+' · '+picks.at(-1),'brief')
}
