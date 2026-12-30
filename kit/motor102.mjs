// The same server quotes drive the phone previews and the committed action.
import {randomInt,randomUUID} from 'node:crypto'
import {seats,check,log,resolve,advance} from './game.mjs'
import {locations,plateSpec,models,coreCapacity,info,sealed,testTarget} from './ui4/items.mjs'
import {places,danger} from './ui4/valley.mjs'
import {isRobot} from './ui4/creation.mjs'
import {add,sync} from './characters.mjs'
import {canMove} from './inventory.mjs'
import {account} from './referee.mjs'
import {sector} from './chronicle.mjs'
import {worldAction,advanceClock} from './world.mjs'

const autos={
 scout:{name:'Dustrunner',fuel:'Fusion core',max:14,capacity:90,minutes:20,burn:1,risk:5,cost:65},
 truck:{name:'Freight hauler',fuel:'Flamer fuel',max:24,capacity:360,minutes:30,burn:2,risk:-5,cost:90}
}
const price=[25,40,65,95,145]
const core='Fusion core'
const where=g=>g.table?.adventure?sector(g):g.world.place
const label=id=>places[id]?.name||id
const ready=p=>p?.hp>0&&!p.dying
const patch=p=>2*(p.ranks.Repair||0)
const town=g=>!g.table?.adventure&&!!g.world.towns[g.world.place]
const here=(g,f)=>f&&(f.wearing||f.place===where(g))
const okSuit=p=>!isRobot(p)&&p.origin!=='Super Mutant'
export function shellDamage(p,part,n){
 const piece=p.frame?.wearing&&p.frame.pieces[part]
 if(!piece||piece.hp<=0||piece.broken)return
 const loss=Math.min(piece.hp,n)
 piece.hp-=loss
 if(n>=5||!piece.hp)piece.broken=true
 return {loss,hp:piece.hp,broken:!!piece.broken}
}
export function drain(g){
 for(const [k,p] of Object.entries(g.players)){
  if(g.soloSeat&&g.soloSeat!==k)continue
  const f=p.frame
  if(!f)continue
  const used=f.wearing||f.used
  delete f.used
  if(!used||!f.charge)continue
  f.charge--
  log(g,k,'Power armor · −1 charge · '+(f.charge?f.charge+' remaining':'offline · full weight applies'),'event')
 }
}
export function motorBrief(g){
 const frames=Object.entries(g.players).filter(([,p])=>p.frame).map(([seat,p])=>{
  const f=p.frame
  return {seat,wearing:f.wearing,parked:f.wearing?undefined:label(f.place),model:f.pieces.torso.model,charge:f.charge,sealed:sealed(p),plateHP:Object.fromEntries(locations.map(k=>[k,f.pieces[k].hp])),damaged:locations.filter(k=>f.pieces[k].broken)}
 })
 const cars=g.table?.adventure?[]:Object.entries(g.world?.motor||{}).map(([key,v])=>({name:autos[key].name,parked:label(v.place),fuel:v.fuel,hp:v.hp,lastDriver:v.driver}))
 if(frames.length||cars.length)return {frames,cars,rule:'Only the workshop controls frame operation, repairs, fuel, cargo and driving. Never spend a core or fuel again for those actions. Use powered STR and plate status. Do not invent a drive or relocate a parked vehicle.'}
}
function trip(g,p,a,to){
 const w=g.world,hours=places[w.place].links[to]
 const storm=['Dust storm','Rad storm'].includes(w.weather)
 const rough=to==='salt'||w.place==='salt'
 const diff=Number(storm)+Number(rough)
 const cost=a.burn*hours,minutes=a.minutes*hours
 const risk=Math.min(100,Math.max(0,danger(w,to)+(to==='home'?0:a.risk)))
 const target=testTarget(p,'P','Pilot')
 return {to,cost,minutes,risk,diff,target}
}
const loadWeight=stock=>Math.round(Object.entries(stock).reduce((n,[id,q])=>n+q*Math.max(.1,info(id).weight),0)*10)/10
function menu(g,who,actions=false,roll=randomInt){
 const p=g.players[who],w=g.world,place=where(g),home=!g.table?.adventure&&place==='home'
 const repair=patch(p),current=p.frame,combat=!!g.enemy
 const sheet={place,station:home,settlement:town(g),repair,caps:p.stock.Caps||0,cores:p.stock[core]||0,charges:coreCapacity(p),frames:[],vehicles:[],options:[]}
 const held=g.pending||g.duo.queue?.length||g.duo.job||Object.keys(g.duo.plans).length||Object.keys(g.offers).length||!ready(p)||combat&&(g.enemy.turn!==who||g.enemy.second)
 if(held)sheet.lock='Finish this turn, roll or trade first. Only a conscious player can operate equipment.'
 function option(box,id,title,detail,disabled,run){
  const row={box,id,title,detail,blocked:!!(held||disabled)}
  if(actions)row.run=run
  sheet.options.push(row)
 }
 function pay(box,id,title,cost,detail,run){
  option(box,id,title+' · '+cost+' caps',detail+' Paid from your pack.',sheet.caps<cost,()=>{add(p.stock,'Caps',-cost);run();return title+' · −'+cost+' caps'})
 }
 function service(box,id,name,obj,max){
  const points=Math.min(max-obj.hp,repair)
  if(obj.hp===max&&!obj.broken)return
  const fix=n=>{obj.hp=Math.min(max,obj.hp+n);if(obj.hp>0)delete obj.broken}
  option(box,id,'Repair '+name+' · +'+points+' HP','1 hour for both players. Restores twice your Repair rank and clears a break. No materials.',!repair,()=>{
   fix(points);advanceClock(g,3600);return 'Repaired '+name+' · '+obj.hp+'/'+max+' HP · 1 hour'
  })
  if(town(g))pay(box,id+'/shop','Service '+name,Math.max(3,2*(max-obj.hp)),'Settlement mechanic restores full HP.',()=>fix(max))
 }
 if(!okSuit(p))sheet.excluded='This frame fits human-sized, non-robot characters.'
 else if(!current){
  if(home&&!combat)for(const [i,model] of models.entries()){
   pay('suit','build/'+model,'Restore '+model,price[i],'Rebuild a salvaged frame with six fitted pieces at Switchyard. One frame per character. Includes '+sheet.charges+' charges. Torso DR '+plateSpec(model,'torso').physical+' physical / '+plateSpec(model,'torso').energy+' energy and '+plateSpec(model,'torso').max+' HP.',()=>{
    const charge=coreCapacity(p)
    p.frame={wearing:false,place,charge,capacity:charge,pieces:Object.fromEntries(locations.map(k=>[k,{model,hp:plateSpec(model,k).max}]))}
   })
  }
 }
 if(current&&okSuit(p)&&here(g,current)){
  option('suit','toggle',current.wearing?'Exit frame':'Enter frame',combat?'Uses your major action.':current.wearing?'Leave the frame at '+label(place)+'.':current.charge?'Use STR 11. Normal armor stays underneath.':'No power. The frame and pieces count against carry weight.',false,()=>{
   if(combat)current.used=true
   current.wearing=!current.wearing
   if(current.wearing)delete current.place
   else current.place=place
   return (current.wearing?'Entered ':'Exited ')+current.pieces.torso.model+' frame'
  })
  if(!combat&&!current.charge){
   const fill=()=>{current.charge=current.capacity=coreCapacity(p)}
   option('suit','core','Install fusion core','Use one core from your pack for '+sheet.charges+' charges.',!sheet.cores,()=>{add(p.stock,core,-1);fill();return 'Installed fusion core · '+current.charge+' charges'})
   if(town(g))pay('suit','core/shop','Fit new core',15,'Install a new core with '+sheet.charges+' charges.',fill)
  }
 }
 for(const s of seats){
  const t=g.players[s],f=t.frame
  if(!f)continue
  const at=here(g,f)
  sheet.frames.push({seat:s,at,model:f.pieces.torso.model,wearing:f.wearing,parked:label(f.place),charge:f.charge,max:f.capacity,sealed:sealed(t),parts:locations.map(k=>({part:k,...f.pieces[k],...plateSpec(f.pieces[k].model,k)}))})
  if(at&&!combat)for(const k of locations)service('suit','repair/'+s+'/'+k,s+' · '+k,f.pieces[k],plateSpec(f.pieces[k].model,k).max)
 }
 if(g.table?.adventure||combat)return sheet
 for(const [key,a] of Object.entries(autos)){
  const v=w.motor?.[key],electric=a.fuel===core
  const box='car/'+key
  const car={...a,key,box,owned:!!v}
  sheet.vehicles.push(car)
  if(!v){
   if(home)pay(box,'restore/'+key,'Restore '+a.name,a.cost,'Rebuild a shared two-seat vehicle with '+(electric?'one fusion core':'12 fuel')+' at Switchyard.',()=>{
    const tank=electric?coreCapacity(p):12
    ;(w.motor??={})[key]={place,hp:a.max,tank,fuel:tank,cargo:{}}
   })
   continue
  }
  Object.assign(car,{at:v.place===place,parked:label(v.place),hp:v.hp,left:v.fuel,tank:v.tank,load:loadWeight(v.cargo),driver:v.driver})
  if(!car.at)continue
  service(box,'service/'+key,a.name,v,a.max)
  if(v.fuel<v.tank){
   const n=electric?1:Math.min(v.tank-v.fuel,p.stock[a.fuel]||0)
   const fill=qty=>{if(electric)v.tank=v.fuel=coreCapacity(p);else v.fuel+=qty}
   option(box,'fuel/'+key,'Refuel from pack','Use '+(n||1)+' × '+a.fuel+' from your pack.'+(electric&&v.fuel?' Replacing the installed core discards '+v.fuel+' charges.':''),!n||!p.stock[a.fuel],()=>{add(p.stock,a.fuel,-n);fill(n);return a.name+' · −'+n+' '+a.fuel+' · '+v.fuel+' fuel left'})
   if(town(g))pay(box,'fuel/shop/'+key,electric?'Replace core':'Fill tank',electric?15:v.tank-v.fuel,'Refuel '+a.name+' at the settlement.'+(electric&&v.fuel?' Remaining charge is discarded.':''),()=>fill(v.tank-v.fuel))
  }
  for(const to of Object.keys(places[place].links).filter(k=>w.discovered.includes(k))){
   const q=trip(g,p,a,to)
   const reason=!v.hp?'Repair first. ':v.fuel<q.cost?'Insufficient fuel. ':w.road?'Resolve the roadside encounter first. ':''
   const info=q.diff?'PER + Pilot D'+q.diff+' · target '+q.target+'. Failure adds 30 min and 3 wear. Each complication adds 1 wear.':'Clear road · no Pilot test.'
   option(box,'drive/'+key+'/'+to,label(to)+' · '+q.minutes+' min · '+q.cost+' fuel',reason+'Both players travel in '+a.name+'. '+q.risk+'% encounter risk · 1 wear. '+info,reason,()=>{
    let delay=0,wear=1
    if(q.diff){
     const r=resolve(p,'Pilot','P',q.diff,0,n=>1+roll(n))
     account(g,who,{...r,comp:0})
     if(!r.ok){delay=30;wear+=3}
     wear+=r.comp
     log(g,who,'Pilot · '+(r.ok?'Success':'Rough crossing · +30 min')+' · '+r.comp+' complications','roll',{dice:r.dice,label:'PER + Pilot · Target '+q.target+' · D'+q.diff})
    }
    v.fuel-=q.cost;v.hp=Math.max(0,v.hp-wear);v.driver=who;v.place=to
    log(g,who,a.name+' → '+label(to)+' · '+(q.minutes+delay)+' min · '+v.fuel+' fuel left · '+v.hp+' HP'+(!v.hp?' · disabled on arrival':''),'event')
    worldAction(g,who,{type:'travel',to},false,roll,{seconds:(q.minutes+delay)*60,risk:q.risk})
    g.duo.options={};g.duo.id=randomUUID()
   })
  }
  for(const [dir,stock] of [['load',p.stock],['take',v.cargo]]){
   for(const [id,n] of Object.entries(stock)){
    if(!n||dir==='load'&&(p.arms?.includes(id)||p.modules?.includes(id)||p.worn?.includes(id)||p.weapon===id||p.damaged?.includes(id)||p.mods?.[id]?.length||p.copies?.[id]||p.wear?.[id]))continue
    const data=info(id),unit=Math.max(.1,data.weight)
    const limit=dir==='take'?n:Math.min(n,Math.floor((a.capacity-car.load+.0001)/unit))
    option(box,dir+'/'+key+'/'+id,id,(dir==='take'?'Cargo to pack':'Pack to cargo')+' · '+n+' available',limit<1,qty=>{
     check(Number.isSafeInteger(qty)&&qty>0&&qty<=limit,'Check quantity and cargo room.')
     if(dir==='load')canMove(p,id,qty)
     add(stock,id,-qty);add(dir==='take'?p.stock:v.cargo,id,qty)
     return a.name+' · '+(dir==='take'?'unloaded ':'loaded ')+qty+' × '+id
    })
    Object.assign(sheet.options.at(-1),{dir,limit,n})
   }
  }
 }
 return sheet
}
export const motorView=(g,k)=>menu(g,k)
export function motorAction(g,k,b,roll=randomInt){
 check(seats.includes(k)&&b.roundId===g.duo.id&&b.tableId===g.table.id&&b.place===where(g),'Reopen the workshop.')
 const q=menu(g,k,true,roll).options.find(x=>x.id===b.id)
 check(q&&!q.blocked,'Unavailable now. Check your location, supplies and current turn.')
 const fight=g.enemy,msg=q.run(b.qty)
 sync(g.players[k])
 if(msg)log(g,k,msg,'event')
 if(fight)advance(g)
}
