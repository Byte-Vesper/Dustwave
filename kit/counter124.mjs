// Valley house rule. Track real strikes observed by a surviving opponent.
// One counter per group, consumed on that group's next encounter.
import {log} from './game.mjs'
const labels=[['Cutters',/\bcutters?\b/i],['Raiders',/\braiders?\b/i],['Gunners',/\bgunners?\b/i],['Mercenaries',/\bmercs?\b|\bmercenar(?:y|ies)\b/i]]
const group=f=>!f.sourcePage&&['Soldier','Heavy','Raider'].includes(f.role)&&labels.find(([,r])=>r.test(f.name))?.[0]
const valley=g=>g?.duo&&!g.table?.adventure&&!g.soloSeat&&!g.paths
const habits={burst:'burst fire',aim:'aimed shots',rush:'close combat'}
export function noteTactic(g,foe,w,aim,burst,called){
 if(!valley(g))return
 const name=group(foe),kind=w.melee?'rush':burst?'burst':aim||called?'aim':null
 if(!name||!kind)return
 const f=g.enemy.field
 const data=(f.observed??={})[name]??={}
 data[kind]=(data[kind]||0)+1
}
export function shareTactic(g,e,event){
 if(!valley(g)||!e.field?.observed)return
 for(const [name,hits] of Object.entries(e.field.observed)){
  const survivors=[e,...(e.others||[])].some(f=>group(f)===name&&(f.hp>0||f.departed&&f.remainingHP>0))
  if(!survivors)continue
  const record=g.duo.patrolMemory??={}
  const prev=record[name]
  if(prev?.event===event)continue
  const counts=prev&&!prev.ready&&g.duo.round-prev.round<=24?{...prev.counts}:{}
  for(const [k,n] of Object.entries(hits))counts[k]=(counts[k]||0)+n
  const ready=Object.keys(counts).filter(k=>counts[k]>=2).sort((a,b)=>counts[b]-counts[a])[0]
  record[name]={counts,ready,round:g.duo.round,event}
  if(ready)log(g,'Combat',name+' · a survivor saw repeated '+habits[ready]+'. Expect a response next time.','event')
 }
}
export function counterMove(g,e){
 if(!valley(g)||!g.duo.patrolMemory)return
 const used=new Set()
 for(const f of [e,...(e.others||[])]){
  const name=group(f),row=g.duo.patrolMemory[name]
  if(!name||!row?.ready||used.has(name))continue
  used.add(name)
  delete g.duo.patrolMemory[name]
  if(row.round+24<g.duo.round)continue
  const k=row.ready
  let move
  if(k==='rush'&&f.kit!=='Melee'){
   f.offset=Math.min(3,(f.offset||0)+1)
   move='starts one range band farther back'
  }else if(k==='aim'&&Object.values(e.field.positions).some(p=>p.range>0)){
   f.offset=Math.max(-3,(f.offset||0)-1)
   move='closes one range band before the first shot'
  }else{
   f.cover=true
   move='starts behind cover'
  }
  const text='After seeing '+habits[k]+' in round '+row.round+', '+f.name+' '+move+'.'
  log(g,'Combat',text,'event')
  g.duo.counterReports=[...(g.duo.counterReports||[]),{group:name,round:g.duo.round,from:row.round,text}].slice(-8)
 }
}

