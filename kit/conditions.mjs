import {isRobot,selfPowered} from './ui4/creation.mjs'
import {log,resolve,seats} from './game.mjs'
import {account} from './referee.mjs'
import {vitals,info,resistance} from './ui4/items.mjs'
import {randomInt} from 'node:crypto'

const hours={hunger:[1,4,8,16,24],thirst:[1,2,4,8],sleep:[8,8,8,4]}
const timers={hunger:'foodClock',thirst:'waterClock',sleep:'sleepClock'}
const labels={hunger:['Full','Sated','Peckish','Hungry','Starving'],thirst:['Quenched','Hydrated','Thirsty','Dehydrated'],sleep:['Rested','Tired','Weary','Exhausted']}
const source=p=>p.hunger>=4||p.thirst>=3||p.sleep>=2||p.illness&&!p.illness.incubation
function step(g,p,k){
 p[k]=Math.min((p[k]||0)+1,hours[k].length-1)
 p[timers[k]]=0
 if(k==='sleep'&&p.sleep>0&&p.wellRested){delete p.wellRested;p.hp=Math.min(p.hp,vitals(p).maxHP)}
 const fatigue=p[k]>=(k==='sleep'?2:hours[k].length-1)
 if(fatigue)p.fatigue=(p.fatigue||0)+1
 if(fatigue||p[k]===hours[k].length-2)log(g,'Survival',p.name+' · '+labels[k][p[k]]+(fatigue?' · Fatigue '+p.fatigue:''),'event')
}
const paused=g=>g.table?.adventure?.id==='starter'||g.table?.rules135?.survival==='paused'
function interval(g,k,level){
 const extreme=k==='thirst'&&g.world.weather==='Heatwave'||k==='hunger'&&g.world.weather==='Freezing'
 return (extreme?1800:3600)*hours[k][level]*(g.table?.rules135?.survival==='relaxed'?2:1)
}
export function outlook(g,p){
 if(selfPowered(p)||paused(g))return []
 return Object.keys(hours).map(k=>{
  const max=hours[k].length-1,level=Math.min(max,p[k]||0),danger=k==='sleep'?2:max
  const seconds=interval(g,k,level)-(p[timers[k]]||0)
  let due=seconds
  for(let i=level+1;i<danger;i++)due+=interval(g,k,i)
  return {k,level,now:labels[k][level],next:labels[k][Math.min(max,level+1)],minutes:Math.max(0,Math.ceil(seconds/60)),fatigueIn:Math.max(0,Math.ceil(due/60)),critical:level>=danger}
 })
}
export function elapsedNeeds(g,n,rest,watch){
 // The Starter Rules teach healing without the Core survival clock.
 if(paused(g))return
 for(const p of g.soloSeat?[g.players[g.soloSeat]]:Object.values(g.players)){
  if(selfPowered(p))continue
  for(const k of Object.keys(hours)){
   if(rest&&k==='sleep'&&p!==g.players[watch])continue
   let elapsed=n+(p[timers[k]]||0)
   for(;;){
    const limit=interval(g,k,Math.min(hours[k].length-1,p[k]||0))
    if(!Number.isFinite(limit)||elapsed<limit)break
    elapsed-=limit;step(g,p,k)
   }
   p[timers[k]]=elapsed
  }
 }
}
export function beginScene(g){
 for(const p of g.soloSeat?[g.players[g.soloSeat]]:Object.values(g.players)){
  if(!p.hp||p.fatigue<2||isRobot(p)&&!p.cold?.locked&&!p.cold?.ordinary)continue
  const n=Math.min(p.hp,Math.floor(p.fatigue/2))
  p.hp-=n;if(!p.hp)p.dying={rounds:0,stable:false}
  log(g,'Survival',p.name+' · Fatigue −'+n+' HP at scene start','event')
 }
}
import {drain} from './motor102.mjs'
export function finishScene(g,strenuous=false){
 drain(g)
 for(const p of g.soloSeat?[g.players[g.soloSeat]]:Object.values(g.players)){
  if(selfPowered(p)){
   if(!strenuous&&p.fatigue>((p.cold?.locked||0)+(p.cold?.ordinary||0)))p.fatigue--
   continue
  }
  if(strenuous){if(!paused(g)){step(g,p,'thirst');step(g,p,'sleep')}}
  else if(!source(p)&&p.fatigue>((p.cold?.locked||0)+(p.cold?.ordinary||0))){p.fatigue--;log(g,'Survival',p.name+' · Fatigue eased to '+p.fatigue,'event')}
 }
}
export function sleepCare(g,p,roll){
 const wasTiredOnly=!p.illness&&p.thirst<3&&p.hunger<4
 p.sleep=0;p.sleepClock=0;p.wellRested=g.world.place==='home'&&!g.table?.adventure
 if(wasTiredOnly)p.fatigue=(p.cold?.locked||0)+(p.cold?.ordinary||0)
 p.hp=vitals(p).maxHP
 const wounds=p.injuries?p.injuries.split(', '):[]
 if(!wounds.length&&!p.treated?.length)return
 const r=resolve(p,'Survival','E',1,0,roll)
 r.comp=r.dice.filter(x=>x>=Math.max(16,20-wounds.length)).length
 account(g,p.name,r)
 if(r.ok){
  if(p.treated?.length)p.treated.shift()
  else wounds.shift()
  p.injuries=wounds.join(', ')
 }
 log(g,p.name,'Recovery · '+(r.ok?'One injury healed':'Wound remains'),'roll',{dice:r.dice,label:'END + Survival D1'})
}
export function damageWound(g,p,part,roll=n=>randomInt(1,n+1)){
 const i=p.treated?.indexOf(part)??-1
 if(i>=0&&roll(6)>4){
  p.treated.splice(i,1)
  p.injuries=[p.injuries,part].filter(Boolean).join(', ')
  if(part==='torso'&&!isRobot(p))p.bleeding=true
  log(g,'Health',p.name+' · reopened '+part+' wound','event')
 }
}
const area=g=>g.table?.adventure?g.table.adventure.id+':'+(g.table.adventure.side||(g.table.adventure.hub?'hub-':'')+g.table.adventure.index):g.world.place
export function hazards(g){return g.world.hazards?.[area(g)]||[]}
export function observeHazards(g,reply){
 if(g.enemy||g.pending||g.duo.job?.results?.some(x=>!x.success))return
 for(const d of (Array.isArray(reply.damaged)?reply.damaged:[]).slice(0,2)){
  const p=Object.hasOwn(g.players,d?.player)?g.players[d.player]:null,id=d?.item,q=String(d?.quote||'').trim()
  if(!p||typeof id!=='string'||id==='Unarmed'||!p.stock[id]||!['Weapons','Armor'].includes(info(id).group)||p.damaged?.includes(id))continue
  if(q.length<12||q.length>220||!reply.story.includes(q)||!q.includes(id)||!q.includes(p.name)&&!q.includes(d.player)||/\b(might|if|could|not|no|maybe|never|would|almost|fixed|unjammed|repaired|avoids)\b|\?|n['’]t/i.test(q))continue
  const tail=q.slice(q.indexOf(id)+id.length)
  if(!/^(?:\s+(?:suddenly|is|has|was|now|gets|badly|just))*\s+(?:jams|breaks|broken|jammed|damaged|shattered)\b/i.test(tail))continue
  ;(p.damaged??=[]).push(id)
  log(g,d.player,id+' · damaged. Repair it at a '+info(id).group+' station.','event')
 }
 for(const h of (Array.isArray(reply.hazards)?reply.hazards:[]).slice(0,3)){
  const q=String(h?.quote||'').trim(),name=String(h?.name||'').trim()
  if(q.length<12||q.length>220||!reply.story.includes(q)||name.length<3||name.length>50||!q.includes(name)||/\b(might|if|could|not|maybe|never|would)\b|\?/i.test(q))continue
  const type=/radiation|radioactive|irradiated/i.test(q)?'Radiation':/burning|fire|flame/i.test(q)?'Fire':/trap|tripwire|mine\b/i.test(q)?'Trap':null
  const list=(g.world.hazards??={})[area(g)]??=[]
  const prior=list.find(x=>x.name.toLowerCase()===name.toLowerCase())
  if(/\b(disarm\w*|extinguished|neutralized|contained|cleared|shut off|sealed|disabled|put out)\b/i.test(q)){
   if(prior)prior.cleared=true
  }else if(type==='Radiation'&&!g.table?.adventure&&/\b(?:rad(?:iation)?[ -]?storm|storm radiation)\b/i.test(q)){
   continue
  }else if(type&&!prior&&list.length<20){
   list.push({name,type,quote:q,round:g.duo.round})
   log(g,'Hazard',name+' · '+type+' · active until cleared','event')
  }
 }
}
export function faceHazard(g,who,roll=n=>randomInt(1,n+1)){
 const p=g.players[who]
 for(const h of hazards(g).filter(x=>!x.cleared)){
  if(!p.hp)break
  const r=resolve(p,'Survival','P',1,0,roll)
  account(g,who,r)
  if(!r.ok){
   if(h.type==='Radiation'){
    if(p.origin==='Child of Atom')p.radPoints=Math.min(5,(p.radPoints||0)+1)
    if(!resistance(p,'torso','rad')){p.rads++;p.hp=Math.min(p.hp,vitals(p).maxHP)}
   }else if(h.type!=='Radiation')p.hp=Math.max(0,p.hp-1)
   if(!p.hp)p.dying={rounds:0,stable:false}
  }
  log(g,who,h.name+' · '+(r.ok?'Avoided':'Exposed · '+p.hp+' HP · '+p.rads+' RAD'),'roll',{dice:r.dice,label:'PER + Survival D1'})
 }
}
