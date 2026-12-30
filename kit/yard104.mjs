// Dead Air only. Build quotes without initializing a world or touching saved turns.
import {seats,check,log,num,str} from './game.mjs'
import {calendar} from './ui4/valley.mjs'
import {district} from './settlers.mjs'
import {advanceClock} from './world.mjs'
import {canMove,spend} from './inventory.mjs'
import {sync,add} from './characters.mjs'
import {bargain} from './workshop.mjs'

const plans={
 shed:{name:'Salvage shed',cost:{Wood:2,Steel:1},effect:'Adds 2 common scrap and 1 wood to shared loot at midnight.'},
 press:{name:'Ammo press',cost:{Steel:3,Circuitry:1},power:1,effect:'Adds 2 rounds or cells to each ammunition craft at home.'},
 still:{name:'Solvent still',cost:{Glass:2,Steel:1,Adhesive:1},power:1,effect:'Produces 2 flamer fuel and 1 adhesive in shared loot at midnight.'},
 shop:{name:'Trade counter',cost:{Wood:2,Cloth:1,Steel:1},power:1,effect:'Brings Dot and her daily purchase order to Switchyard.'}
}
const rooms={
 cabin:{name:'Restore quarters',cost:{Wood:2,Cloth:1},effect:'Your own room and a locker for 40 units.'},
 bunk:{name:'Fit recovery cot',cost:{Cloth:2,Steel:1},effect:'Regain 1 spent Luck on an eight-hour rest here, up to your normal maximum.'},
 storage:{name:'Extend locker',cost:{Steel:2,Wood:1},effect:'Raise locker capacity from 40 to 120 units.'}
}
const merchants={
 camp:{name:'Nita Sparks',trade:'Field medicine',goods:{Bloodleaf:[4,4],'Soot flower':[4,4],Cloth:[5,4],Glass:[3,4]},specials:[['Rad-X',2,42],['Stimpak',2,50],['RadAway',1,84]],orders:[['Healing salve',2,30],['Cooked stew',2,32],['Adhesive',2,20]]},
 well:{name:'Cal Rook',trade:'Machinery',goods:{Steel:[6,4],Circuitry:[3,6],'Flamer fuel':[10,2],'Fusion core':[1,16]},specials:[['Rare scrap',2,9],['Uncommon scrap',5,5],['Glass',4,4]],orders:[['Robot repair kit',1,48],['.38 rounds',8,18],['Fusion cell',4,22]]},
 home:{name:'Dot Mercer',trade:'Depot exchange',goods:{Wood:[6,4],Cloth:[4,4],Fertilizer:[3,4],'Common scrap':[8,3]},specials:[['Fusion core',1,15],['10mm rounds',12,2],['Uncommon scrap',3,5]],orders:[['10mm rounds',6,16],['Purified water',2,38],['Flamer fuel',6,18]]}
}
const fresh=()=>({plots:[null,null,null,null],rooms:{},shops:{},journal:[]})
const count=stock=>Object.values(stock).reduce((a,b)=>a+b,0)
function grid(w,y){
 const town=district(w).towns.find(t=>t.id==='home')
 let left=town.power
 const plots=y.plots.map((id,i)=>{
  const plan=plans[id],power=plan?.power||0,on=!!plan&&left>=power
  if(on)left-=power
  return {slot:i,id,...plan,on}
 })
 return {plots,power:town.power,used:town.power-left,online:plots.filter(t=>t.on).map(t=>t.id),works:town.works}
}
export function poweredLots(g){
 if(g.table?.adventure||!g.world.yard||g.world.place!=='home')return []
 return grid(g.world,g.world.yard).online
}
export function produceYard(g){
 const w=g.world
 if(!w.yard||g.table?.adventure)return
 const {online}=grid(w,w.yard),goods={}
 if(online.includes('shed'))Object.assign(goods,{'Common scrap':2,Wood:1})
 if(online.includes('still'))Object.assign(goods,{'Flamer fuel':2,Adhesive:1})
 if(!count(goods))return
 for(const [id,n] of Object.entries(goods))add(g.loot,id,n)
 receipt(g,'Switchyard','Shared loot · '+list(goods))
}
function receipt(g,who,text){
 const w=g.world,y=w.yard
 y.journal.unshift({day:calendar(w).day,who,text})
 y.journal.length=Math.min(10,y.journal.length)
 log(g,who,text,'event')
}
export function roomBonus(g,p){
 if(g.table?.adventure||g.world.place!=='home')return 0
 const k=seats.find(s=>g.players[s]===p)
 return g.world.yard?.rooms[k]?.bunk?1:0
}
const list=stock=>Object.entries(stock).map(([k,n])=>n+' × '+k).join(' · ')
const available=(p,id)=>!p.arms?.includes(id)&&!p.modules?.includes(id)&&!p.worn.includes(id)&&p.weapon!==id&&!p.damaged?.includes(id)&&!p.mods?.[id]?.length&&!p.copies?.[id]&&!p.wear?.[id]
function market(w,y,place,day,online){
 const t=w.towns[place],m=merchants[place]
 if(!m||(place==='home'?!online.includes('shop'):t.population<=2))return
 const rep=w.factions[t.faction].rep
 const [featured,n,base]=m.specials[(day-1)%m.specials.length]
 const record=y.shops[place]?.day===day?y.shops[place]:{day,sold:{}} // Stock renews without a write on preview.
 const [item,qty,pay]=m.orders[(day-1)%m.orders.length]
 const bonus=t.shortage?.includes(item)?5:0
 const goods=Object.entries({...m.goods,[featured]:[n,base]}).map(([id,[stock,cost]])=>({
  id,stock:stock-(record.sold[id]||0),price:Math.max(1,Math.round(cost*(1-.04*rep))),featured:id===featured
 }))
 return {name:m.name,trade:m.trade,rep,goods,order:{item,qty,bonus,reward:pay+rep+bonus,by:record.by}}
}
export function yardBrief(g){
 const w=g.world
 if(g.table?.adventure||!w.yard&&!merchants[w.place])return
 const y=w.yard||fresh(),layout=grid(w,y),m=market(w,y,w.place,calendar(w).day,layout.online)
 return {online:layout.plots.filter(x=>x.on).map(x=>x.name),rooms:Object.entries(y.rooms).map(([seat,r])=>({seat,name:r.name,cot:!!r.bunk})),merchant:m&&{name:m.name,trade:m.trade,order:m.order},recent:y.journal.slice(0,3)}
}
function menu(g,k,execute=false){
 if(g.table?.adventure)return
 const w=g.world,y=w.yard||fresh(),p=g.players[k],place=w.place,day=g.marketDay||calendar(w).day
 const layout=grid(w,y),home=place==='home',r=y.rooms[k],shop=market(w,y,place,day,layout.online)
 const blocked=!!(g.enemy||g.pending||g.duo.job||g.duo.queue?.length||Object.keys(g.duo.plans).length||Object.keys(g.offers).length||!p.hp||p.dying)
 const out={...layout,day,place,home,blocked,shop,blueprints:home?undefined:Object.entries(plans).filter(([id])=>!y.plots.includes(id)).map(([,plan])=>plan),options:[],journal:y.journal,rooms:seats.map(seat=>{
  const c=y.rooms[seat]
  return {seat,name:c?.name,bunk:!!c?.bunk,storage:!!c?.storage,...(seat===k&&c?{used:count(c.stock),capacity:c.storage?120:40}:{})}
 })}
 function row(box,id,title,detail,reason,run,extra={}){
  const q={box,id,title,detail,reason:reason||'',disabled:blocked||!!reason,...extra}
  if(execute)q.run=b=>{const text=run(b);w.yard=y;return text}
  out.options.push(q)
 }
 function build(box,id,plan,fn){
  const missing=Object.entries(plan.cost).filter(([item,n])=>(g.loot[item]||0)<n).map(([item,n])=>(n-(g.loot[item]||0))+' × '+item)
  row(box,id,plan.name,plan.effect+' Costs '+list(plan.cost)+' from shared loot and 2 hours for the party.',missing.length?'Need '+missing.join(', '):'',()=>{
   spend(g.loot,plan.cost)
   advanceClock(g,7200)
   fn()
   return plan.name+' · '+box+' · 2h · shared loot −'+list(plan.cost)
  },{cost:plan.cost,power:plan.power||0})
 }
 if(home){
  for(const lot of layout.plots){
   const slot=lot.slot,box='Plot '+(slot+1)
   if(!lot.id){
    for(const [id,plan] of Object.entries(plans)){
     if(!y.plots.includes(id)){
      const after=y.plots.slice();after[slot]=id
      const projected=grid(w,{plots:after})
      const off=projected.plots.filter(x=>x.id&&!x.on).map(x=>x.name)
      const extra=off.length?' Offline after construction: '+off.join(', ')+'.':''
      build(box,'build/'+slot+'/'+id,{...plan,effect:plan.effect+extra},()=>{y.plots[slot]=id})
     }
    }
   }else if(slot>0&&lot.power){
    row(box,'priority/'+slot,'Give first priority','Swap with plot 1. Power flows in plot order. No materials or time needed.','',()=>{
     const old=y.plots[0];y.plots[0]=lot.id;y.plots[slot]=old
     return 'First priority · '+lot.name
    })
   }
  }
  if(!r)build(k,'room/cabin',rooms.cabin,()=>{y.rooms[k]={name:k+'’s quarters',stock:{}}})
  else{
   for(const key of ['bunk','storage'])if(!r[key])build(k,'room/'+key,rooms[key],()=>{r[key]=true})
   row(k,'rename','Rename room','Choose a name for your quarters. Both players can see it.','',b=>{
    const name=str(b.name,24)
    check(!/[\x00-\x1f<>]/.test(name),'Use a simple room name.')
    r.name=name
    return 'Named quarters “'+name+'”'
   })
   const left=(r.storage?120:40)-count(r.stock)
   for(const [dir,src,dst] of [['store',p.stock,r.stock],['take',r.stock,p.stock]]){
    for(const [id,n] of Object.entries(src)){
     if(!n||dir==='store'&&!available(p,id))continue
     const limit=dir==='take'?n:Math.min(left,n)
     row(k,dir+'/'+id,id,(dir==='store'?'Pack to locker':'Locker to pack')+' · '+n+' available',limit<1?'Locker full':'',b=>{
      const qty=num(b.qty,limit,1)
      if(dir==='store')canMove(p,id,qty)
      add(src,id,-qty);add(dst,id,qty)
      return (dir==='store'?'Stored ':'Retrieved ')+qty+' × '+id+' · '+k+' locker'
     },{dir,limit,n})
    }
   }
  }
 }
 if(shop){
  const book=()=>y.shops[place]?.day===day?y.shops[place]:(y.shops[place]={day,sold:{}})
  for(const {id,stock,price,featured} of shop.goods){
   const limit=Math.min(stock,Math.floor((p.stock.Caps||0)/price))
   row('Market','buy/'+id,id,shop.name+' · '+price+' caps each · '+stock+' available. Restocks at midnight.',!stock?'Sold out':!limit?'Short on caps':'',b=>{
    const qty=num(b.qty,limit,1),cost=bargain(g,k,b,price*qty,true)
    add(p.stock,'Caps',-cost);add(p.stock,id,qty)
    const s=book().sold;s[id]=(s[id]||0)+qty
    return shop.name+' · bought '+qty+' × '+id+' · −'+cost+' caps'
   },{price,limit,stock,featured})
  }
  const {item,qty,reward,by}=shop.order
  const stolen=g.trail?.incidents.some(x=>!x.settled&&x.item===item&&x.faction===w.towns[place].faction)
  row('Market','order/'+item,'Deliver '+qty+' × '+item+' · +'+reward+' caps','Supply '+shop.name+' from your pack. One order per town per day, shared between both players.',by?'Filled by '+by:stolen?'Clear the bounty first':!available(p,item)||(p.stock[item]||0)<qty?'Need '+qty+' × '+item:'',()=>{
   canMove(p,item,qty);add(p.stock,item,-qty);add(p.stock,'Caps',reward);book().by=k
   return shop.name+' · supplied '+qty+' × '+item+' · +'+reward+' caps'
  })
 }
 return out
}
export const yardView=(g,k)=>menu(g,k)
export function yardAction(g,k,b){
 check(!g.table?.adventure&&seats.includes(k)&&b.tableId===g.table.id&&b.roundId===g.duo.id&&b.day===calendar(g.world).day&&b.place===g.world.place,'Reopen Towns to refresh this quote.')
 const q=menu(g,k,true).options.find(q=>q.id===b.id)
 check(q&&!q.disabled,'Unavailable. Check the turn, materials and location.')
 const text=q.run(b)
 sync(g.players[k]);receipt(g,k,text)
}
