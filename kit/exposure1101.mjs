import {resistance,vitals} from './ui4/items.mjs'
import {isRobot} from './ui4/creation.mjs'

import {cover} from './space112.mjs'
export {cover}
export function exposure(g,k,road=false){
 const p=g.players[k],w=g.world,storm=!g.table?.adventure&&w.weather==='Rad storm'
 const shelter=cover(g,k,road),dr=resistance(p,'torso','rad')
 const risk=storm&&!shelter&&!dr&&p.origin!=='Ghoul'
 const minutes=Math.ceil((3600-(w.seconds||0))/60)
 const status=!storm?'No rad storm':shelter|| (p.origin==='Ghoul'?'Ghoul regeneration':dr?'Protected by RAD resistance':'+1 RAD in '+minutes+' min')
 const v=vitals(p),rads=p.rads||0
 const advice=[]
 if(risk)advice.push('Take shelter or equip radiation protection before the hour turns.')
 if(rads)advice.push(p.stock?.RadAway?'RadAway is in your pack. Removing RADs raises your HP limit.':'Look for RadAway to raise your HP limit.')
 if(!isRobot(p)){
  if(p.thirst>=2)advice.push(p.stock?.['Purified water']?'Drink the purified water in your pack.':'Find safe water.')
  if(p.hunger>=2)advice.push('Check your pack for food.')
  if(p.sleep||p.fatigue)advice.push('Rest somewhere safe.')
 }
 if(p.fatigue>=2&&(!isRobot(p)||p.cold?.locked||p.cold?.ordinary))advice.push('Fatigue costs '+Math.floor(p.fatigue/2)+' HP at scene start.')
 return {storm,shelter,risk,status,minutes,dr,rads,max:v.maxHP,full:vitals({...p,rads:0}).maxHP,advice,change:g.duo?.capChanges?.[k]?.text||''}
}
export function survivalCue(g,k){
 const x=exposure(g,k)
 return {storm:x.storm?x.status:undefined,rads:x.rads,maxHP:x.max,reminders:x.advice}
}
export const reminderRule='Give each current situation position a confirmed floor, indoor room or outdoor location when known. Use survivalCues for one brief in-world warning or practical choice when exposure or a need is urgent. Avoid repeating unchanged advice. Never spend supplies for players. The clock alone applies storm radiation. Never submit storm harm, RADs or a storm hazard, including indoors. Distinguish local radioactive sources.'
export function recordCaps(old,g){
 if(old.table?.id!==g.table?.id)return
 for(const [k,p] of Object.entries(g.players)){
  const prev=old.players[k]
  if(!prev||prev.name!==p.name||prev.origin!==p.origin){if(g.duo.capChanges)delete g.duo.capChanges[k];continue}
  const a=vitals(prev).maxHP,b=vitals(p).maxHP
  if(a===b)continue
  if(b>a){if(g.duo.capChanges)delete g.duo.capChanges[k];continue}
  const why=[],delta=(p.rads||0)-(prev.rads||0)
  if(delta>0)why.push('+'+delta+' RAD')
  if(prev.wellRested&&!p.wellRested)why.push('Well Rested expired')
  if(!why.length)why.push('Character stats changed')
  ;(g.duo.capChanges??={})[k]={text:'Max HP '+a+' → '+b+' · '+why.join(' · ')}
 }
}
