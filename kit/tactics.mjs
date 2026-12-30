import {winterAttack} from './winter90.mjs'
import {shotBase,shotDistance} from './ui5/field-rules.mjs'
import {prepareField,enemyAction,equipFoe,closeRound} from './skirmish.mjs'
import {sentences} from './chronicle.mjs'
import {hazards} from './conditions.mjs'
import {useMinor,account} from './referee.mjs'
import {environmental,takeRads} from './winter-rules.mjs'
import {advance} from './game.mjs'
import {stormAim,isWinter,winterState,covered} from './ui5/frost.mjs'
import {randomInt} from 'node:crypto'
import {check,log,resolve,seats} from './game.mjs'
import {attackProfile,foes,vitals} from './ui4/items.mjs'
import {advanceClock} from './world.mjs'
import {radiation} from './inventory.mjs'
import {equipAlly} from './continuity.mjs'
import {trauma} from './survival.mjs'
const names=['Close','Medium','Long','Extreme']
export function terrain(g,story=''){
 const e=g.enemy
 if(!e||e.field)return
 const range=/\b(?:far ridge|long range|distant rooftop)\b/i.test(story)?2:/\b(?:across the street|medium range|across the yard)\b/i.test(story)?1:0
 const hazard=/\b(?:raging fire|burning floor|wall of flame|floor is on fire)\b/i.test(story)?'Fire':/\b(?:radiation leak|irradiated pool|radioactive spill)\b/i.test(story)?'Radiation':null
 const barricades=isWinter(g)?winterState(g).camp?.features.filter(x=>x==='Defensible site').length||0:0
 const coverDice=barricades?1+barricades:/concrete|steel barricade/i.test(story)?3:/metal|rubble|brick|wreck|rack/i.test(story)?2:1
 e.field={noise:0,reinforced:false,coverDice,hazard:hazard||(g.world&&hazards(g).find(x=>!x.cleared&&x.type!=='Trap')?.type)||null,positions:Object.fromEntries(seats.map(s=>[s,{range,cover:false,hidden:false,minor:false}]))}
 for(const seat of seats){
  const blocked=new RegExp('^'+seat+' (?:has no (?:clear )?line of sight|is completely cut off from (?:the )?(?:enemy|opposition)|cannot see (?:any |the )?(?:enemies|opposition))\\b','i')
  if(sentences(story).some(x=>blocked.test(x)))e.field.positions[seat].screened=true
 }
 for(const t of foes(e)){
  const melee=t.kit==='Melee'||/feral|ghoul|hound|molerat|radroach|glowing one|deathclaw|bloatfly|unarmed|melee/i.test(t.name)
  t.kit=melee?'Melee':t.kind==='energy'?'Energy weapon':'Firearm'
  t.rounds=melee?0:6
  t.cover=!!story&&/\b(?:enemy cover|behind (?:a |the )?(?:barricade|sandbags|wreck))\b/i.test(story)
  t.morale='Holding'
 }
 prepareField(e,story,g);e.field.from=g.log.length
}
export function maneuver(g,who,move,roll){
 const e=g.enemy,p=g.players[who],pos=e?.field?.positions[who]
 check(pos&&who===e.turn&&p.hp&&!e.second&&!pos.moved,'One maneuver before your attack.')
 if(move==='sprint'){
  const w=winterState(g)
  check(isWinter(g)&&w.weather==='Icy surfaces'&&!covered(w)&&pos.range>0&&g.ap>=w.terrain,'Check ice, range and terrain cost.')
  g.ap-=w.terrain
  const r=environmental(g,who,'A','Athletics',w.severity,roll)
  pos.cover=false;pos.hidden=false
  if(r.ok){pos.range=Math.max(0,pos.range-2);delete pos.screened}
  else pos.prone=true
  log(g,who,'Ice sprint · AGI + Athletics D'+w.severity+' · '+(r.ok?'Reached '+names[pos.range]:'Fell prone and stunned until next turn'),'roll',{dice:r.dice,label:'Winter of Atom p. 27'})
  return advance(g)
 }
 check(['close','fall','cover','hide','Left','Center','Right'].includes(move),'Unknown maneuver.')
 check(move!=='cover'||e.field.coverHP!==0,'No intact cover left.')
 useMinor(g,who,'Maneuver');pos.moved=true
 if(['Left','Center','Right'].includes(move)){
  check((pos.flank||'Center')!==move,'Already in this lane.')
  pos.flank=move;pos.cover=false;pos.hidden=false;delete pos.suppressed;delete pos.screened
  log(g,who,'Moves to the '+move.toLowerCase()+' lane · new firing angle.','event')
 }
 if(move==='cover'){pos.cover=true;pos.hidden=false}
 if(move==='hide'){
  const r=resolve(p,'Sneak','A',pos.cover?1:2,0,roll)
  account(g,who,r);pos.hidden=r.ok
  log(g,who,'Sneak · '+(r.ok?'Concealed':'Spotted'),'roll',{dice:r.dice,label:'Target '+r.target})
 }
 if(['close','fall'].includes(move)){
  const to=pos.range+(move==='close'?-1:1)
  check(to>=0&&to<=3,'Already at the edge of the encounter.')
  if(isWinter(g)){
   const w=winterState(g)
   check(p.origin==='Mister Handy'||g.ap>=w.terrain,'Not enough AP for winter terrain.')
   if(w.terrain&&p.origin!=='Mister Handy'){g.ap-=w.terrain;log(g,who,'Winter terrain · −'+w.terrain+' AP','event')}
  }
  if(vitals(p).penalty||/leg|thruster/i.test(p.injuries)){
   const r=resolve(p,'Athletics','A',1,0,roll)
   account(g,who,r)
   log(g,who,'Movement · '+(r.ok?'Success':'Held in place'),'roll',{dice:r.dice,label:'Target '+r.target})
   if(!r.ok){pos.minor=true;return}
  }
  delete pos.screened;delete pos.suppressed;pos.range=to;pos.cover=false;pos.hidden=false
 }
 pos.minor=true
 log(g,who,names[pos.range]+' range'+(pos.cover?' · In cover':'')+(pos.hidden?' · Concealed':''),'event')
}
export function prepareStrike(g,who,w,target){
 const f=g.enemy.field,pos=f.positions[who]
 check(!pos.screened,'No line of sight. Change position first.')
 check(!w.melee||shotDistance(pos,target)===0,'Move closer before a melee attack.')
 return shotBase(g,g.players[who],w,target,pos,stormAim(g,shotDistance(pos,target)))
}
export function afterStrike(g,who,w){
 const f=g.enemy.field,pos=f.positions[who]
 if(!w.melee&&!w.thrown)f.noise++
 pos.hidden=false;delete pos.suppressed
}
export function opponent(g,foe,s,roll=randomInt){
 const e=g.enemy,pos=e.field.positions[s]
 if(pos.screened){log(g,foe.name,'Moves for a clear angle on '+s+'.','event');delete pos.screened;return false}
 if(!foe.boss&&!['Swarm','Machine','Wildlife'].includes(foe.role)&&foe.hp<=foe.maxHP/3&&foe.morale==='Holding'&&!foe.sourcePage&&!/bot|drone|turret|sentry|crawler|protectron/i.test(foe.name)){
  foe.morale='Shaken'
  if(foe.maxHP>=5&&roll(6)<2){
   foe.morale=foe.rounds?'Retreated':'Surrendered';foe.departed=true;foe.remainingHP=foe.hp;foe.hp=0
   log(g,'Combat',foe.name+' · '+foe.morale,'event')
   return false
  }
  foe.cover=e.field.coverHP!==0
 }
 if(enemyAction(g,foe,s,roll))return false
 if(pos.hidden){
  if(roll(20)>=Math.min(18,foe.target||10)){log(g,foe.name,'Loses sight of '+s+'.','event');return false}
  pos.hidden=false;log(g,foe.name,'Spots '+s+'.','event')
 }
 if(winterAttack(foe,shotDistance(pos,foe))?.kit==='Melee')return true
 if(foe.rounds<=0){
  if(shotDistance(pos,foe)>0){foe.offset=(foe.offset||0)-1;log(g,foe.name,'Closes on '+s+' · '+names[shotDistance(pos,foe)],'event');return false}
  if(foe.kit!=='Melee'){foe.kit='Melee';foe.damage=2;foe.kind='physical';foe.pierce=0;foe.vicious=false;log(g,foe.name,'Out of ammo · switches to melee.','event')}
 }else foe.rounds--
 return true
}
export function endRound(g,roll=randomInt){
 const e=g.enemy,f=e.field,w=g.world
 if(!w)return
 advanceClock(g,6)
 for(const s of g.soloSeat?[g.soloSeat]:seats){
  const p=g.players[s],pos=f.positions[s]
  if(!p.hp||!f.hazard||pos.range>0||pos.cover)continue
  if(f.hazard==='Fire')p.hp--
  else if(seats.some(s=>g.players[s].origin==='Child of Atom'))takeRads(g,s,1)
  else radiation(p,1)
  if(!p.hp)trauma(p,'torso')
  log(g,'Hazard',s+' · '+f.hazard+' · '+p.hp+' HP, '+p.rads+' RAD','event')
 }
 const alive=foes(e).filter(x=>x.hp&&!x.departed)
 if(!alive.length)return
 if(w.companion&&w.people[w.companion]){
  const a=equipAlly(g,w.companion)
  if(a.hp&&a.ammo&&a.order!=='reserve'){
   a.ammo--;f.noise++
   const target=alive[0],guard=a.order==='guard',bonus=w.companion==='Moss'&&!guard||w.companion==='Nell'&&guard?2:0
   const hit=roll(20)<Math.max(2,10+bonus-a.wounds*2-(guard?0:target.dr))
   if(hit&&guard)target.suppressed=true
   else if(hit)target.hp=Math.max(0,target.hp-1)
   log(g,w.companion,a.weapon+' · '+(hit?guard?'Covering fire · '+target.name+' +1 difficulty next attack':'Hit · 1 damage':'Miss')+' · '+a.ammo+' rounds left','event')
  }
 }
 if(f.noise>=3&&!f.reinforced&&!e.manual&&!e.sourcePage&&!g.table?.adventure&&e.others.length<4&&alive.some(t=>t.hp)&&/raider|patrol|cutter|guard|outlaw|gang/i.test(e.name)){
  f.reinforced=true
  const id=e.others.push({name:'Lookout',hp:3,maxHP:3,defense:1,dr:0,damage:2,initiative:7,kind:'physical',kit:'Firearm',rounds:4,cover:false,morale:'Holding'})
  equipFoe(e.others.at(-1),id);e.order.push(id)
  log(g,'Combat','Gunfire drew a lookout into the fight.','event')
 }
}
export function companionTarget(g,foe,roll=randomInt){
 const name=g.world?.companion,a=g.world?.people?.[name]?.kit
 if(!a?.hp||!foe.rounds||roll(6)!==0)return false
 foe.rounds--
 const harm=roll(20)<(foe.target||10)?Math.max(1,Math.floor(foe.damage/2)):0
 a.hp=Math.max(0,a.hp-harm)
 if(harm>=2||!a.hp)a.wounds++
 log(g,foe.name,'Targets '+name+' · '+(harm?'−'+harm+' HP':'Miss')+' · '+a.hp+' HP left','event')
 return true
}

