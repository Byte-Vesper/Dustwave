import {startAdventure} from './adventures.mjs'
import {starterPair} from './starter131.mjs'
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {check,fresh,str,seats,log} from './game.mjs'
import {actionCap} from './ui4/items.mjs'
import {loadCampaign} from './campaign.mjs'
const load=f=>JSON.parse(readFileSync(f,'utf8'))
import {atomic} from './atomic136.mjs'
export {atomic}
function info(g){return {id:g.table.id,name:g.table.name,round:g.duo.round,entries:g.log.length,party:seats.map(s=>g.players[s].name),time:g.table.updated||0}}
export function initTable(g){
 g.table??={id:'original',name:'Dead Air',updated:0}
 g.slots??={Seat1:[],Seat2:[]}
 return g
}
export function locked(g){return !!(g.paths||g.duo.job||g.pending||g.enemy||Object.keys(g.duo.plans).length||Object.keys(g.offers).length)}
export function roster(g,seat,b){
 check(!locked(g),'Finish the turn and close trades first.')
 const p=g.players[seat],list=g.slots[seat]
 check(p.name===b.confirm,'Your active character changed.')
 if(b.type==='stashCharacter'){
  check(list.length<12,'All twelve slots are occupied.')
  list.push({id:randomUUID(),player:structuredClone(p),label:str(b.label,32)})
  log(g,seat,'Saved a character slot.','event')
 }else{
  const slot=list.find(s=>s.id===b.slot)
  check(slot,'Character slot not found.')
  const loaded=slot.player
  slot.player=p
  g.players[seat]=loaded
  g.ap=Math.min(g.ap,actionCap(g))
  log(g,seat,loaded.name+' took over from '+p.name+'.','event')
 }
}
// 6.2.1 could serialize NaN as null on a reinforcement attack. Only
// recover a free failed shot from its exact preceding automatic checkpoint.
export function recoverPool(raw,root){
 const last=raw.log?.at(-1),t=raw.table
 if(raw.ap!==null||!raw.enemy||!seats.includes(last?.who)||last.kind!=='roll'||!last.text.includes('/NaN')||last.details?.dice?.length!==2||!Number.isSafeInteger(t?.serial)||!/^(original|[a-f0-9-]{36})$/.test(t.id))return raw
 const file=join(root,'restore',t.id,'auto-'+String((t.serial-1)%24).padStart(2,'0')+'.json')
 if(!existsSync(file))return raw
 let prev
 try{prev=load(file).game}catch{return raw}
 if(prev?.table?.id===t.id&&prev.table.serial===t.serial-1&&prev.enemy?.turn===last.who&&prev.gm===raw.gm&&Number.isSafeInteger(prev.ap)&&prev.ap>=0&&prev.ap<=actionCap(raw)&&JSON.stringify(prev.log)===JSON.stringify(raw.log.slice(0,-1)))raw.ap=prev.ap
 return raw
}
export function vault(root){
 const live=join(root,'campaign.json'),archives=join(root,'tables'),backups=join(root,'restore')
 for(const path of [archives,backups])mkdirSync(path,{recursive:true})
 const get=()=>initTable(loadCampaign(existsSync(live)?recoverPool(load(live),root):fresh()))
 const valid=id=>/^(original|[a-f0-9-]{36})$/.test(id)
 function saved(g){
  const list=[info(g)]
  for(const key of readdirSync(archives)){
   if(!key.endsWith('.json')||!valid(key.slice(0,-5))||key===g.table.id+'.json')continue
   list.push(info(load(join(archives,key))))
  }
  return list
 }
 function points(g){
  const folder=join(backups,g.table.id)
  if(!existsSync(folder))return []
  const list=[]
  for(const key of readdirSync(folder)){
   if(!/^(auto-[0-9]{2}|pin-[a-f0-9-]{36})\.json$/.test(key))continue
   try{
    const {id,label,time,game}=load(join(folder,key))
    if(game.table.id===g.table.id)list.push({...info(game),id,label,time,key})
   }catch{}
  }
  return list.sort((a,b)=>b.time-a.time)
 }
 function checkpoint(g,label='Automatic',pin=false){
  const folder=join(backups,g.table.id)
  mkdirSync(folder,{recursive:true})
  const id=randomUUID()
  const key=pin?'pin-'+id:'auto-'+String((g.table.serial||0)%24).padStart(2,'0')
  atomic(join(folder,key+'.json'),{id,time:Date.now(),label,game:g})
 }
 function commit(prior,next,label='Automatic'){
  initTable(next)
  checkpoint(prior,label)
  next.table.serial=(next.table.id===prior.table.id?prior.table.serial||0:next.table.serial||0)+1
  next.table.updated=Date.now()
  atomic(live,next)
 }
 function change(g,b){
  let next
  if(b.type==='restorePoint'){
   const p=points(g).find(s=>s.id===b.id)
   check(p,'That restore point has rotated out. Refresh and try again.')
   next=load(join(backups,g.table.id,p.key)).game
   check(next.table.id===g.table.id,'Mismatched campaign.')
   checkpoint(g,'Before restore',true)
  }else{
   if(b.type==='newTable'){
    if(b.adventure==='starter')check(!locked(g),'Finish the current turn and close trades first.')
    const name=str(b.name,45)
    check(!saved(g).some(t=>t.name.toLowerCase()===name.toLowerCase()),'Choose a unique campaign name.')
    next=initTable(loadCampaign(fresh()))
    next.table={id:randomUUID(),name,updated:0}
    if(b.adventure){
     if(b.party==='current'){
      next.players=structuredClone(g.players)
      for(const p of Object.values(next.players))if(!p.frame?.wearing)delete p.frame
     }
     if(b.adventure==='starter'&&b.party==='fresh')starterPair(next,seats.map(k=>g.players[k].gender),b.builds)
     startAdventure(next,b.adventure)
    }
    else if(b.premise){
     next.table.premise=str(b.premise,650)
     next.log=[];next.mode='ai';next.duo.options={}
     log(next,'Table',next.table.premise)
    }
   }else{
    check(saved(g).some(t=>t.id===b.id)&&g.table.id!==b.id,'Choose another saved campaign.')
    next=load(join(archives,b.id+'.json'))
   }
   atomic(join(archives,g.table.id+'.json'),g)
  }
  next.duo.id=randomUUID()
  return initTable(loadCampaign(next))
 }
 // Approved seats can see campaign names and resume points, never backup labels or contents.
 function campaigns(g){
  return saved(g).map(({id,name,round,party})=>({id,name,round,party}))
 }
 function play(g,b,adventures){
  check(b.tableId===g.table.id,'Campaign changed. Reopen Campaigns.')
  check(!locked(g),'Finish the current turn, roll or fight and close trades before switching.')
  if(b.mode==='resume'){
   check(typeof b.id==='string'&&valid(b.id),'Choose a saved campaign.')
   return change(g,{type:'switchTable',id:b.id})
  }
  check(b.mode==='start'&&adventures.some(a=>a.id===b.adventure)&&['current','fresh'].includes(b.party),'Choose an installed adventure and starting characters.')
  return change(g,{type:'newTable',adventure:b.adventure,name:b.name,party:b.party,builds:b.builds})
 }
 return {get,commit,change,checkpoint,campaigns,play,list:g=>({tables:saved(g),points:points(g).map(({key,...point})=>point)})}
}
