import {randomInt} from 'node:crypto'
import {check,log,seats,num,str,resolve,damage,hit} from './game.mjs'
import {account} from './referee.mjs'
import {aidRoll,combine} from './ui5/team.mjs'
import {add} from './characters.mjs'
import {resistance,vitals} from './ui4/items.mjs'
import {isRobot} from './ui4/creation.mjs'
import {radiation} from './inventory.mjs'
import {advanceClock} from './world.mjs'
import {sleepCare} from './conditions.mjs'
import {restCare} from './survival.mjs'
import {isWinter,conditions,shelters,features,costs,materials,paces,winterState,has,covered,warm,coat,coldTest,weatherPenalty,burden} from './ui5/frost.mjs'
const die=n=>randomInt(1,n+1)
const hour=3600
const state=g=>g.world.winter??=winterState(g)
const cold=p=>p.cold??={}
export function winterTime(g,n,rest){
 if(!isWinter(g))return
 const w=state(g)
 for(const p of Object.values(g.players)){
  const c=cold(p)
  if(!warm(w)){
   c.seconds=(c.seconds||0)+n
   if(!coat(p))c.unclothed=true
   if(w.weather==='Extreme cold')c.extreme=true
   if(w.weather==='Flash freeze'&&!covered(w))c.flash=Math.max(c.flash||0,w.severity)
   if(g.enemy)c.active=true
  }
  if((warm(w)||has(w,'Campfire'))&&c.seconds)c.heat=true
  if(rest&&warm(w)){
   c.recovery=(c.recovery||0)+n
   for(const [k,h] of [['ordinary',6],['locked',24]])if(c[k]&&c.recovery>=h*hour){
    log(g,'Winter',p.name+' · Warm rest cleared '+c[k]+' cold fatigue.','event')
    p.fatigue=Math.max(0,p.fatigue-c[k]);delete c[k]
   }
  }else c.recovery=0
 }
}
export function environmental(g,who,attr,skill,diff,roll){
 const p=g.players[who]
 let r=resolve(p,skill,attr,diff,0,roll)
 if(!r.ok&&p.origin==='Protectron'&&!p.hazardReroll&&p.autoHazard!==false){
  p.hazardReroll=true
  log(g,who,'Protect or Destroy · replaced '+r.dice.join(', '),'event')
  r=resolve(p,skill,attr,diff,0,roll)
 }
 account(g,who,r)
 return r
}
function record(g,who,title,r,diff,detail){
 log(g,who,title+' D'+diff+' · '+r.hits+' successes · '+(r.ok?'Passed':'Failed')+(r.comp?' · '+r.comp+' complication(s)':'')+' · '+detail,'roll',{dice:r.dice,label:'Target '+r.target+' · '+title+' D'+diff})
}
export function endCold(g,roll=die){
 if(!isWinter(g))return
 for(const who of seats){
  const p=g.players[who],c=cold(p),t=coldTest(p)
  if(!p.hp||!t.loss)continue
  const r=environmental(g,who,'E','Survival',t.diff,roll)
  if(!r.ok){
   const key=r.comp?'locked':'ordinary'
   c[key]=(c[key]||0)+t.loss;p.fatigue+=t.loss;c.recovery=0
  }
  record(g,who,'Cold · END + Survival',r,t.diff,Math.ceil(t.seconds/60)+' min outdoors'+(t.why?' · '+t.why:'')+(r.ok?' · No fatigue':' · +'+t.loss+' fatigue · '+(r.comp?24:6)+'h warm rest')+' · Winter p. 28')
  for(const k of ['seconds','unclothed','extreme','heat','hot','active','flash'])delete c[k]
 }
}
export function resetOriginScene(g){
 for(const p of Object.values(g.players)){delete p.hazardReroll;delete p.spongeUsed}
}
export function takeRads(g,who,raw,net=false){
 const original=who
 const other=seats.find(s=>s!==who),ally=g.players[other]
 if(ally.origin==='Child of Atom'&&ally.shieldAlly&&!ally.spongeUsed&&ally.hp&&(!g.enemy||g.enemy.field.positions[who].range===g.enemy.field.positions[other].range)){
  ally.spongeUsed=true;who=other
  log(g,who,'Rad Sponge · intercepted radiation for the party.','event')
 }
 const p=g.players[who],n=net&&who===original?raw:Math.max(0,raw-resistance(p,'torso','rad'))
 radiation(p,n)
 if(!p.hp&&!p.dying)p.dying={rounds:0,stable:false}
 log(g,who,'Radiation · '+raw+(net?' incoming · ':' before DR · ')+p.rads+' RAD'+(p.origin==='Child of Atom'?' · '+p.radPoints+'/5 stored':''),'event')
}
export function stormTurn(g,who,roll=die){
 if(!isWinter(g))return
 const w=state(g),p=g.players[who]
 if(w.weather!=='Rad-izzard'||covered(w)||!p.hp)return
 const r=environmental(g,who,'E','Survival',w.severity,roll)
 if(!r.ok){
  p.fatigue++
  const d=damage(2,0,roll,'torso')
  takeRads(g,who,d.raw+d.effects)
 }
 record(g,who,'Rad-izzard · END + Survival',r,w.severity,r.ok?'Weathered the storm':'+1 fatigue · 2 CD Vicious radiation')
}
export function sceneWeather(g,reply){
 if(!isWinter(g))return
 const w=state(g),e=reply.winter,q=e?.quote
 if(w.camp||typeof q!=='string'||q.length<12||q.length>240||!reply.story.includes(q)||/\b(if|could|might|would|not|no|plan|hope|towards?|outside the)\b|\?/i.test(q))return
 if(shelters.includes(e.place)&&[/(?:step|move|head|walk|back|out) (?:out|into the snow|outside)|outdoors/i,/under cover|take shelter|inside the (?:ruin|building)/i,/warm shelter|heated (?:room|building|shelter)|inside (?:the |a )?warm/i][shelters.indexOf(e.place)].test(q))w.place=e.place
 if(conditions.includes(e.weather)&&q.toLowerCase().includes(e.weather.toLowerCase())&&Number.isInteger(e.severity)&&e.severity>=1&&e.severity<=3){
  w.weather=e.weather;w.severity=e.severity
 }
}
function groupTest(g,who,attr,skill,diff,roll,assist=true,extra=0){
 const other=seats.find(s=>s!==who)
 let r=resolve(g.players[who],skill,attr,diff,extra,roll)
 if(assist&&g.players[other].hp){
  r=combine(r,aidRoll(g.players[other],{skill,attr,who:other},roll(20)),diff)
  r.dice.push(r.assist.face)
 }
 return r
}
function build(g,who,b,roll){
 const w=state(g),tier=num(b.tier,6,1),spend=num(b.spend??0,Math.max(0,tier-1)),extra=num(b.extra??0,3),bonus=num(b.bonus??0,2)
 check(!w.camp,'Pack up before building again.')
 check(['Repair','Survival','Science'].includes(b.skill),'Choose a building skill.')
 const picks=b.features
 check(Array.isArray(picks)&&picks.length===tier+bonus&&picks.every(x=>features.includes(x))&&new Set(picks.filter(x=>x!=='Defensible site')).size===picks.filter(x=>x!=='Defensible site').length&&picks.filter(x=>x==='Defensible site').length<=3,'Pick one different feature per slot. Defenses can repeat up to three times.')
 const price=spend+[0,1,3,6][extra]+3*bonus
 check(g.ap>=price,'Not enough AP to build that camp.')
 const stock=[g.loot,g.players[who].stock]
 for(const [i,id] of materials.entries())check(stock.reduce((n,t)=>n+(t[id]||0),0)>=costs[tier][i],'Need '+costs[tier][i]+' × '+id+' in shared loot or your pack.')
 for(const [i,id] of materials.entries()){
  let n=costs[tier][i]
  for(const t of stock){const use=Math.min(n,t[id]||0);if(use){add(t,id,-use);n-=use}}
 }
 g.ap-=price
 advanceClock(g,hour)
 const diff=tier===1?0:tier-spend
 const r=groupTest(g,who,'I',b.skill,diff,roll,true,extra)
 account(g,who,r)
 const built=r.ok?tier:Math.max(1,tier-2)
 w.camp={tier:built,features:picks.slice(0,built+bonus)}
 if(has(w,'Campfire'))for(const p of Object.values(g.players))cold(p).heat=true
 const visitors=has(w,'Concealed site')?Math.min(roll(20),roll(20)):roll(20)
 g.table.adventure.visitor=visitors
 record(g,who,'Camp · INT + '+b.skill,r,diff,'Tier '+built+' · '+w.camp.features.join(', ')+' · 1h · Winter p. 37')
}
function travel(g,who,b,roll){
 const w=state(g)
 check(!w.camp,'Pack up camp first.')
 const name=str(b.destination,60),h=num(b.hours,24,1),pace=paces.indexOf(b.pace),plan=num(b.plan??0,3),base=num(b.difficulty,5)
 check(pace>=0&&plan*2<=g.ap&&plan<=Math.max(0,base+pace-2),'Check travel pace, base difficulty and AP.')
 const hours=h*[2,1,.5][pace]
 w.place='Outdoors'
 const diff=Math.max(0,base+pace-2-plan)+weatherPenalty(g,'E','Survival')
 g.ap-=plan*2
 for(const p of Object.values(g.players))cold(p).active=true
 advanceClock(g,hours*hour)
 const r=groupTest(g,who,'E','Survival',diff,roll,b.assist===true)
 r.comp=r.dice.filter(n=>n>=[21,19,17][pace]).length
 account(g,who,{...r,comp:0})
 g.gm+=2*r.comp
 w.journey={destination:name,hours,arrived:r.ok,pace:b.pace}
 record(g,who,'Navigate · END + Survival',r,diff,b.pace+' · '+hours+'h · '+(r.ok?'Arrived at ':'Lost en route to ')+name+' · +'+(2*r.comp)+' GM AP · Winter p. 31')
 for(const s of seats)stormTurn(g,s,roll)
 endCold(g,roll)
}
export function winterAction(g,who,b,roll=die){
 const p=g.players[who]
 check(p.hp&&!g.duo.job&&!g.enemy&&!g.pending&&!Object.keys(g.duo.plans).length&&!Object.keys(g.offers).length,'Finish this turn and close trades first.')
 if(b.task==='shield'||b.task==='reroll'){
  const shield=b.task==='shield'
  check(p.origin===(shield?'Child of Atom':'Protectron')&&typeof b.enabled==='boolean','Check your origin.')
  p[shield?'shieldAlly':'autoHazard']=b.enabled;return
 }
 check(isWinter(g),'Winter actions require Winter of Atom.')
 const w=state(g)
 switch(b.task){
  case 'weather':
   check(shelters.includes(b.place)&&conditions.includes(b.weather)&&typeof b.layers==='boolean','Choose your current conditions.')
   Object.assign(w,{place:b.place,weather:b.weather,severity:num(b.severity,3,1),terrain:num(b.terrain,3)})
   p.warmLayers=b.layers
   if(warm(w))for(const t of Object.values(g.players))if(cold(t).seconds)t.cold.heat=true
   log(g,who,'Winter · '+w.weather+' '+w.severity+' · '+w.place+' · '+(coat(p)?'Warm layers':'Light clothing')+' · Terrain '+w.terrain+' AP','event')
   break
  case 'travel':travel(g,who,b,roll);break
  case 'build':build(g,who,b,roll);break
  case 'pack':{
   check(w.camp,'No campsite here.')
   advanceClock(g,hour)
   const refund=costs[w.camp.tier].map(n=>Math.ceil(n/2))
   materials.forEach((id,i)=>{if(refund[i])add(g.loot,id,refund[i])})
   delete w.camp;delete g.table.adventure.visitor
   log(g,who,'Packed up · 1h · '+refund.map((n,i)=>n+' '+materials[i]).join(', ')+' returned to shared loot.','event')
   break
  }
  case 'rest':{
   const h=b.hours
   check([6,8,24].includes(h)&&warm(w),'Find or build a warm shelter before resting.')
   check(seats.every(s=>g.players[s].hp&&!g.players[s].bleeding),'Stabilize the party and stop bleeding before resting.')
   for(const t of Object.values(g.players))if(cold(t).seconds)t.cold.heat=true
   endCold(g,roll)
   for(const t of Object.values(g.players))if(!coldTest(t).loss)t.cold={ordinary:t.cold.ordinary||0,locked:t.cold.locked||0,recovery:t.cold.recovery||0}
   advanceClock(g,h*hour,true)
   for(const t of Object.values(g.players)){
    if(isRobot(t))continue
    if(t.radPoints)t.radPoints--
    if(h>=8&&t.origin!=='Generation 3 Synth'){sleepCare(g,t,roll);restCare(t);t.wellRested=has(w,'Comfortable bedding');t.hp=vitals(t).maxHP}
   }
   log(g,who,'Warm shelter · '+h+'h rest · '+(h>=8?'Full sleep':'Short rest')+' · Winter p. 28','event')
   break
  }
  case 'exposure':
   check(Object.values(g.players).some(t=>coldTest(t).loss&&t.hp),'No full hour of exposure yet.')
   endCold(g,roll);break
  case 'hazard':{
   check(['Icicles','Irradiated snow','Snowslide','Poisonous plants'].includes(b.hazard),'Choose a winter hazard.')
   if(b.hazard==='Irradiated snow'){
    const d=damage(2,0,roll,'torso');takeRads(g,who,d.raw+d.effects)
   }else hit(g,b.hazard,p,b.hazard==='Icicles'?3:2,b.hazard==='Icicles'?{pierce:1}:b.hazard==='Snowslide'?{stun:true}:{kind:'poison',persistent:true},'',{roll})
   break
  }
  default:check(false,'Unknown winter action.')
 }
}
export function winterBriefing(g){
 if(!isWinter(g))return
 const w=winterState(g)
 return {...w,warm:warm(w),visitorRoll:g.table.adventure.visitor,visitor:g.table.adventure.visitor&&['Quiet','Traveler looking for someone','Hungry mutant','Visiting trader','Cautious stranger','Fleeing raiders','Passing ghouls','Lost family','Distant bang and silence'][[10,12,13,14,15,16,17,18,20].findIndex(n=>g.table.adventure.visitor<=n)],players:seats.map(s=>({seat:s,clothing:coat(g.players[s]),coldFatigue:burden(g.players[s]),minutes:Math.ceil((g.players[s].cold?.seconds||0)/60)})),rules:'Use Map results as final. Do not repeat navigation, campsite rolls, cold exposure, radiation or travel time. For a clear shared change of weather or shelter include winter:{place,weather,severity,quote} with an exact story sentence. Places: Outdoors, Under cover, Warm shelter. Weather: Cold, Extreme cold, Flash freeze, Snow-covered, Icy surfaces, Blizzard, Rad-izzard. Severity 1 to 3. For long journeys or camping ask players to use Map. Introduce a rolled visitor at most once, if appropriate. Never disclose visitor dice. A protected campsite may deter visitors. Resolve alarm, concealment and cleanliness in the fiction.'}
}
