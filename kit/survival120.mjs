import {randomInt,randomUUID} from 'node:crypto'
import {seats,check,log} from './game.mjs'
import {outlook,sleepCare,hazards} from './conditions.mjs'
import {advanceClock} from './world.mjs'
import {restCare} from './survival.mjs'
import {inventory} from './inventory.mjs'
import {cover,reach} from './space112.mjs'
import {isRobot,selfPowered} from './ui4/creation.mjs'
import {info,vitals} from './ui4/items.mjs'
import {places} from './ui4/valley.mjs'
import {dialAction} from './living120.mjs'

const other=k=>seats.find(s=>s!==k)
function supplies(stock,p){
 return Object.entries(stock).flatMap(([item,count])=>{
  const i=info(item)
  if(count<1||i.group!=='Aid'||!!i.repair!==isRobot(p)||selfPowered(p)&&(i.food||i.water))return []
  const benefit=[i.water||item==='Cooked stew'?'water':'',i.food?'food':'',i.cleanse&&p.rads?'RAD relief':'',(i.repair||i.heal)&&p.hp<vitals(p).maxHP?'HP':''].filter(Boolean)
  return benefit.length?[{item,count,benefit:benefit.join(' + '),risk:!!i.risk}]:[]
 }).sort((a,b)=>Number(a.risk)-Number(b.risk))
}
function fieldLock(g){
 if(g.paths||g.soloSeat)return 'Reunite before using the shared field kit.'
 if(g.enemy||g.pending||g.duo.job||g.duo.queue.length||g.duo.decision||Object.keys(g.duo.plans).length)return 'Finish the current turn first.'
 if(Object.keys(g.offers).length)return 'Finish the trade first.'
 if(seats.some(k=>!g.players[k].hp))return 'Help your downed partner through Combat first.'
 return ''
}
function campLock(g){
 if(g.table?.adventure)return 'Use the adventure’s rest rules.'
 if(seats.some(k=>g.players[k].bleeding)||hazards(g).some(h=>!h.cleared))return 'Treat bleeding and clear local hazards first.'
 if(!seats.every(k=>cover(g,k)))return 'Both players need shelter.'
 return ''
}
function proposal(g){
 const a=g.duo.fieldProposal
 return a&&a.turn===g.duo.id&&a.place===g.world.place&&a.hour===g.world.hour&&a.seconds===(g.world.seconds||0)&&a.entry===g.log.length?a:null
}
export function fieldView(g,who){
 const w=g.world,lock=fieldLock(g),together=!g.soloSeat&&!reach(g,who,other(who))?.apart
 const party=(g.soloSeat?[who]:[who,other(who)]).map(k=>{
  const p=g.players[k],needs=outlook(g,p),fatigue=p.fatigue||0
  const loss=isRobot(p)&&!p.cold?.locked&&!p.cold?.ordinary?0:Math.floor(fatigue/2)
  const warning=needs.filter(x=>x.critical||x.fatigueIn<=60).sort((a,b)=>a.fatigueIn-b.fatigueIn)[0]
  const alert=warning?(warning.critical?warning.now:warning.next+' in '+warning.minutes+'m'):loss?'Fatigue −'+loss+' HP':p.hp<=vitals(p).maxHP/3?'Low HP':''
  return {k,needs,fatigue,loss,alert,hp:p.hp,max:vitals(p).maxHP,items:k===who||together?supplies(g.players[who].stock,p):[]}
 })
 const shelter=cover(g,who)||(!g.table?.adventure&&!g.soloSeat&&Object.entries(places[w.place]?.links||{}).filter(([id])=>w.discovered.includes(id)&&w.towns[id]).sort((a,b)=>a[1]-b[1]).map(([id,h])=>places[id].name+' · '+h+'h on foot')[0])||'No confirmed shelter'
 const pending=proposal(g)
 return {party,shelter,lock,together,campLock:lock||(!together?'Meet in the same room.':campLock(g)),pending:lock?null:pending,
  alert:!lock&&pending?(pending.by===who?'Waiting for '+other(who):pending.by+' requests a decision'):party.filter(p=>p.alert).map(p=>p.k+' · '+p.alert).join(' / ')}
}
function rest(g,mode){
 const full=mode==='both'
 const shifts=full?[null]:[mode,other(mode)]
 for(const watch of shifts){
  advanceClock(g,full?28800:14400,true,randomInt,[],false,watch)
  for(const k of seats){
   const p=g.players[k]
   if(k===watch||selfPowered(p)||!p.hp)continue
   if(full){
    if(p.radPoints)p.radPoints--
    sleepCare(g,p,n=>randomInt(1,n+1));restCare(p)
   }else{
    p.sleep=Math.max(0,(p.sleep||0)-1);p.sleepClock=0
    const floor=(p.cold?.locked||0)+(p.cold?.ordinary||0)
    if(!p.illness&&p.thirst<3&&p.hunger<4&&p.fatigue>floor)p.fatigue--
   }
  }
 }
 log(g,'Field camp',full?'Eight hours under cover. Both slept.':mode+' kept first watch, then '+other(mode)+'. Four hours of sleep each.','event')
}
export function fieldAction(g,who,b){
 check(seats.includes(who)&&b.tableId===g.table.id&&b.roundId===g.duo.id,'Reopen the field kit.')
 const v=fieldView(g,who)
 check(!v.lock,v.lock)
 const a=v.pending
 if(b.op==='dismiss'){
  check(a&&a.id===b.id,'Proposal expired.')
  delete g.duo.fieldProposal
  return log(g,who,'Withdrew the shared proposal.','event')
 }
 if(b.op==='aid'){
  check(b.to===who||b.to===other(who)&&v.together,'Meet in the same room.')
  check(v.party.find(x=>x.k===b.to).items.some(i=>i.item===b.item),'Recheck your pack.')
  return inventory(g,who,{type:b.to===who?'consume':'offer',item:b.item,price:0,qty:1},false)
 }
 check(v.together,'Meet in the same room.')
 if(b.op==='agree'){
  check(a&&a.id===b.id&&a.by!==who,'Your partner must confirm the current proposal.')
  if(a.kind==='camp'){
   check(!v.campLock,v.campLock)
   rest(g,a.choice)
  }else dialAction(g,who,'resolve',a.choice)
  delete g.duo.fieldProposal
  return
 }
 check(!a,'Close the existing proposal first.')
 if(b.op==='camp'){
  check(!v.campLock,v.campLock)
  check([...seats,'both'].includes(b.choice),'Choose who stands watch.')
  check(b.choice!=='both'||g.world.towns[g.world.place],'Outside town someone must stand watch.')
 }else{
  check(b.op!=='resolve')
  dialAction(g,who,b.op,b.choice)
  if(b.op!=='ending')return
 }
 g.duo.fieldProposal={id:randomUUID(),kind:b.op,choice:b.choice,by:who,turn:g.duo.id,place:g.world.place,hour:g.world.hour,seconds:g.world.seconds||0,entry:g.log.length}
}
