import {isRobot,selfPowered} from './ui4/creation.mjs'
// Dustwave two-player survival rules. Time is game time, never wall time.
import {account} from './referee.mjs'
import {randomInt} from 'node:crypto'
import {check,log,resolve,seats} from './game.mjs'
import {vitals,info,conditionLines} from './ui4/items.mjs'
import {perkRank} from './ui4/creation.mjs'
const immune=p=>selfPowered(p)||['Mister Handy','Ghoul','Super Mutant'].includes(p.origin)
// Core pp. 164–165. Each addictive dose adds a die for this session.
const threshold={Buffout:2,Calmex:1,Mentats:3,Jet:2}
export function resetDoses(g){
 for(const p of Object.values(g.players)){delete p.chemDoses;delete p.chemAt}
}
const doses={Buffout:'S',Calmex:'P',Mentats:'I',Jet:'A'}
export function effects(p){
 if(p.effects)return p.effects
 return p.buff?[{name:p.buff.name||p.buff.stat,stat:p.buff.stat,left:p.buff.hours*3600}]:[]
}
function syncBuff(p,list){
 p.effects=list
 const last=list.at(-1)
 if(last)p.buff={name:last.name,stat:last.stat,hours:Math.ceil(last.left/3600)}
 else delete p.buff
}
export function exposure(p,reason,roll=randomInt){
 if(immune(p)||p.illness||roll(20)<Math.min(19,p.E+(p.ranks.Survival||0)))return
 p.illness={name:reason,incubation:7200,left:172800,treated:false}
}
export function dose(p,id,roll=randomInt,now=Date.now()){
 const i=info(id)
 if(i.repair||/stimpak/i.test(id)){delete p.bleeding;delete p.bleedTime}
 if(p.hp)delete p.dying
 if(i.risk&&!perkRank(p,'Lead Belly'))exposure(p,'Gut infection',roll)
 if(!i.buff&&!i.shield)return
 const stat=i.buff||'rad',list=effects(p).filter(x=>x.stat!==stat)
 list.push({name:id,stat,left:14400});syncBuff(p,list)
 if(Object.hasOwn(doses,id)&&!immune(p)){
  const rank=perkRank(p,'Chem Resistant')
  p.chemDoses=1+(now-p.chemAt<14400000?p.chemDoses||0:0)
  p.chemAt=now
  p.dependence??=[]
  const dep=p.dependence.find(x=>x.name===id)
  if(dep){dep.left=86400;return}
  if(rank>=2)return
  let hits=0
  for(let i=0;i<p.chemDoses-rank&&hits<threshold[id];i++)if(roll(6)>=4)hits++
  if(hits>=threshold[id])p.dependence.push({name:id,stat,left:86400})
 }
}
export function trauma(p,part){
 if(!p.hp)p.dying={rounds:0,stable:false}
 if(part==='torso'&&!isRobot(p))p.bleeding=true
}
export function tickHealth(g,n,rest=false,newTrauma=[]){
 for(const s of g.soloSeat?[g.soloSeat]:seats){
  const p=g.players[s],prior=conditionLines(p)
  const active=effects(p)
  if(active.length)syncBuff(p,active.map(e=>({...e,left:e.left-n})).filter(e=>e.left>0))
  if(p.illness){
   const i=p.illness
   i.incubation=Math.max(0,i.incubation-n)
   i.left-=n*(rest?2:1)
   if(i.left<=0)delete p.illness
  }
  if(p.dependence)p.dependence=p.dependence.filter(x=>(x.left-=n)>0)
  if(p.bleeding&&p.hp&&!rest&&!newTrauma.includes(s)){
   const elapsed=(p.bleedTime||0)+n
   p.bleedTime=elapsed%60
   const harm=Math.min(p.hp,Math.floor(elapsed/60))
   if(harm){p.hp-=harm;log(g,'Health',s+' · bleeding −'+harm+' HP · '+p.hp+' left','event');if(!p.hp)trauma(p,'torso')}
  }else if(!p.bleeding)delete p.bleedTime
  if(!p.hp&&p.dying&&!p.dying.stable&&!newTrauma.includes(s)){
   p.dying.rounds+=Math.max(1,Math.floor(n/6))
   if(p.dying.rounds>=3&&!p.dying.critical){p.dying.critical=true;log(g,'Health',s+' is critical. Stabilize or use aid now.','event')}
  }
  const next=conditionLines(p)
  for(const line of next.filter(x=>!prior.includes(x)))log(g,'Health',s+' · '+line,'event')
  for(const line of prior.filter(x=>!next.includes(x)&&/withdrawal|infection|active/i.test(x)))log(g,'Health',s+' · Ended · '+line,'event')
 }
}
export function aid(g,who,to,roll,choice='auto',spend=0){
 const p=g.players[who],t=g.players[to]
 check(seats.includes(to)&&p?.hp&&!p.dying?.stable&&t,'Choose a conscious helper and a patient.')
 check(Number.isSafeInteger(spend)&&spend>=0&&spend<=6,'Check AP selection.')
 const robot=isRobot(t),skill=robot?'Repair':'Medicine',injuries=t.injuries?t.injuries.split(', '):[]
 const stable=t.dying?.stable,limit=vitals(t).maxHP
 const drug=t.dependence?.find(d=>choice==='withdrawal/'+d.name)
 check(choice==='auto'||choice==='heal'||choice==='infection'&&t.illness||drug,'That condition is no longer present. Reopen First aid.')
 const why=!t.hp&&!stable?'stabilize':stable?'wake':drug?'treat dependence':choice==='infection'?'treat infection':choice==='heal'?'heal':t.bleeding?'stop bleeding':t.injuries?'treat injury':t.illness?'treat infection':t.dependence?.length?'treat dependence':t.hp<limit?'heal':null
 check(why&&limit>0,'No treatable condition. Check radiation or injuries.')
 if(why==='wake'){
  check(!g.enemy||g.ap>=1,'Wake in combat costs 1 AP.')
  if(g.enemy)g.ap--
  t.hp=Math.max(1,t.hp);delete t.dying
  log(g,who,'Woke '+to+(g.enemy?' · −1 AP':''),'event');return true
 }
 if(why==='heal')check(t.hp<limit&&t.hp>0,'No HP to restore.')
 const diff=(why==='treat infection'||why==='treat dependence'?2:injuries.length)+Number(who===to)
 const medic=why==='treat injury'&&perkRank(p,'Medic')
 const r=resolve(p,skill,'I',diff,0,roll,medic?1:0)
 if(medic&&r.previous?.length)log(g,who,'Medic · rerolled a missed treatment die.','event')
 const gain=account(g,who,r)
 let used=0
 if(r.ok){
  if(why==='stabilize'){
   used=Math.min(g.ap,spend,limit);g.ap-=used
   t.hp=Math.max(1,used)
   delete t.bleeding;delete t.bleedTime
   if(used)delete t.dying
   else t.dying={rounds:0,stable:true}
  }else if(why==='heal'){
   const base=(p.ranks[skill]||0)+perkRank(p,'Healer')
   const n=Math.min(limit-t.hp,base+(base?perkRank(t,'Fast Metabolism'):0))
   used=Math.min(g.ap,spend,limit-t.hp-n);g.ap-=used;t.hp+=n+used
  }else if(why==='stop bleeding'||why==='treat injury'){
   const index=t.bleeding?Math.max(0,injuries.indexOf('torso')):0
   if(injuries.length)(t.treated??=[]).push(injuries.splice(index,1)[0])
   t.injuries=injuries.join(', ');delete t.bleeding;delete t.bleedTime
  }else if(why==='treat infection')delete t.illness
  else t.dependence.splice(drug?t.dependence.indexOf(drug):0,1)
 }
 log(g,who,skill+' D'+diff+' · '+why+(drug&&why==='treat dependence'?' · '+drug.name:'')+' · '+to+' · '+(r.ok?'Success':'Failure')+' · '+t.hp+' HP · +'+gain+' AP'+(used?' · −'+used+' AP':''),'roll',{dice:r.dice,label:'Target '+r.target+' · '+r.hits+' successes'})
 return r.ok
}
export function duration(g,r){
 const job=g.duo.job
 if(job?.reason==='combat')return 0 // the encounter clock already ran
 const action=Object.values(job?.actions||{}).join(' ')
 const long=/\b(?:journey|travel|hike|sleep|rest|camp overnight|wait (?:for )?(?:\d+|an|one|two|several) hours?)\b/i.test(action)
 const extended=/\b(?:search|scavenge|investigate|repair|explore|treat|loot|hack|examine|inspect|patch|pick the lock|read)\b/i.test(action)
 const cap=long?480:extended?30:5
 if(Number.isInteger(r.minutes)&&r.minutes>=0)return 60*Math.min(cap,r.minutes)
 if(r.hours===0)return 0
 if(long&&Number.isInteger(r.hours)&&r.hours>0)return Math.min(8,r.hours)*3600
 return 60*(long?60:extended?10:job?.reason==='checks'?2:1)
}
export function needs(g){
 return Object.fromEntries(seats.map(s=>[s,conditionLines(g.players[s])]))
}
export function restCare(p){
 delete p.bleeding;delete p.bleedTime
 if(p.hp)delete p.dying
 if(p.illness&&p.illness.left<=3600)delete p.illness
}

