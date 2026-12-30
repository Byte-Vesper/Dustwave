import {peace} from './frontier84.mjs'
// Dead Air only. Advance from the campaign clock. Reads never seed a save.
import {places} from './ui4/valley.mjs'
import {add,sync} from './characters.mjs'
import {check,log} from './game.mjs'
import {spend} from './inventory.mjs'
const clamp=(n,a=0,b=5)=>Math.max(a,Math.min(n,b))
const jobs=['Grower','Pump tech','Guard','Mechanic','Courier']
const builds={
 'Generator':{Steel:2,Circuitry:1},'Filter bank':{Steel:1,Adhesive:1},'Hydroponics':{Wood:2,Cloth:1},'Palisade':{Wood:2,Steel:1}
}
const locals=[
 ['June Finch','camp','Grower','Milo Pike','Stock the clinic before winter','Stimpak'],
 ['Milo Pike','well','Pump tech','June Finch','Get the pump lights working again','Circuitry'],
 ['Sal Reed','home','Mechanic','June Finch','Put a roof over the depot platform','Steel'],
 ['Edie Vale','camp','Guard','Sal Reed','Patch the radio tent','Cloth'],
 ['Sol Ames','well','Courier','Edie Vale','Carry clean water to the flats','Purified water']
]
const ring=['camp','home','well'],target=k=>ring[(ring.indexOf(k)+1)%3]
function initial(){
 return {crew:locals.map(([name,base,job,friend,goal,item])=>({name,base,job,friend,goal,item,bond:0,history:[]})),works:{camp:[],home:[],well:[]},alerts:[],routes:[],wire:[],opinions:[],bulletins:[],rumors:{},outposts:{},completed:[]}
}
const fit=(n,w)=>!n.hurtUntil||n.hurtUntil<=w.hour
function duty(w,n){
 const hour=w.hour%24
 if(!fit(n,w))return [n.base,'Recovering']
 if(hour<6||hour>=20)return [n.base,'Off duty']
 if(n.job==='Courier'&&hour>=9&&hour<16)return [target(n.base),'Delivering freight']
 return [n.base,hour>=17?'Visiting neighbors':n.job]
}
function report(w,v,id){
 const t=w.towns[id],staff=job=>v.crew.filter(n=>n.base===id&&n.job===job&&fit(n,w)&&n.hired).length
 const has=name=>Number(v.works[id].includes(name))
 const power=Number(id!=='home')+staff('Mechanic')+has('Generator')*2
 const defense=staff('Guard')*2+has('Palisade')*2+Number(id==='home'&&w.upgrades.includes('Watch post'))*3
 const water=staff('Pump tech')+(power?has('Filter bank')*3:0)
 const food=staff('Grower')+(power?has('Hydroponics')*3:0)
 return {id,population:t.population,power,defense,water,food,bottles:t.stock['Purified water']||0,crops:t.stock.Mutfruit||0,works:v.works[id],need:Math.ceil(t.population/10),route:target(id),couriers:staff('Courier')}
}
export function district(w){
 if(!w?.towns?.camp)return
 const v=w.valley||initial()
 const crew=v.crew.map(n=>{const [place,activity]=duty(w,n);return {...n,place,activity}})
 return {...v,crew,routes:v.routes.map(({lost,...r})=>r),towns:ring.map(id=>report(w,v,id)),jobs,builds}
}
export function dispatches(w){
 const s=district(w)
 if(!s)return
 return {towns:s.towns.map(({id,power,defense,bottles,crops})=>({id,power,defense,bottles,crops})),local:s.crew.filter(n=>n.place===w.place).map(n=>[n.name,n.activity,n.goal,n.promise,n.done,n.history.at(-1)]),orders:s.alerts,opinions:s.opinions.slice(-3),news:s.wire.slice(0,3),outposts:s.outposts}
}
function wire(w,v,where,text){
 const row={hour:w.hour,where,text}
 v.wire=[row,...v.wire].slice(0,24)
 v.rumors[where]=row
 w.radio=[{hour:w.hour,source:'Mara · 107.9',text},...w.radio].slice(0,25)
}
export function opinion(g,who,delta,text,entry){
 const w=g.world,name=w.companion
 if(g.table?.adventure||!name||!w.people[name]||w.people[name].dead)return
 const v=w.valley??=initial(),person=w.people[name]
 person.affinity??={}
 person.affinity[who]=clamp((person.affinity[who]||0)+delta,-5,5)
 v.opinions=[...v.opinions,{name,who,delta,text,hour:w.hour,...(entry?{entry}:{})}].slice(-32)
}
function memory(n,v,who,hour,delta,text){
 n.history=[...n.history,{who,hour,delta,text}].slice(-12)
 const friend=v.crew.find(x=>x.name===n.friend)
 n.bond=clamp(n.bond+delta,-5,5)
 if(friend)friend.bond=clamp(friend.bond+delta,-5,5)
}
export function tickRegion(g){
 if(g.table?.adventure||!g.world.towns?.camp)return
 const w=g.world,v=w.valley??=initial(),hour=w.hour
 for(const n of v.crew)if(n.promise&&hour>=n.promise.until){
  const who=n.promise.who
  memory(n,v,who,hour,-1,'Missed the promised delivery.')
  opinion(g,who,-1,'Broke a promise to '+n.name)
  wire(w,v,n.base,n.name+' is still waiting for '+who+'’s delivery.')
  delete n.promise
 }
 for(const a of v.alerts.filter(a=>hour>=a.until)){
  const t=w.towns[a.id],n=v.crew.find(x=>x.base===a.id&&fit(x,w))
  if(n)n.hurtUntil=hour+36
  t.population=Math.max(2,t.population-1)
  wire(w,v,a.id,places[a.id].name+' lost a resident to '+a.kind+'.'+(n?' '+n.name+' is recovering.':''))
 }
 v.alerts=v.alerts.filter(a=>hour<a.until)
 for(const r of v.routes.filter(r=>r.due<=hour)){
  const scout=w.people.Moss,from=w.towns[r.from].faction,to=w.towns[r.to].faction
  if(r.lost&&(peace(w,from,'Cutters')||peace(w,to,'Cutters')||peace(w,from,to)))r.lost=false
  if(r.lost&&w.companion==='Moss'&&scout.unlocked==='Trail signs'&&scout.kit?.hp>0&&scout.savedDay!==Math.floor(hour/24)){
   scout.savedDay=Math.floor(hour/24);r.lost=false
   wire(w,v,r.from,'Moss guided the missing caravan safely to '+places[r.to].name+'.')
  }
  if(r.lost){
   wire(w,v,r.from,'A caravan went missing on the road to '+places[r.to].name+'.')
   if(!v.alerts.some(x=>x.id===r.to))v.alerts.push({id:r.to,kind:'a missing caravan',item:'Purified water',until:hour+36})
  }else{
   add(w.towns[r.to].stock,r.item)
   if(v.rumors[r.from])v.rumors[r.to]=v.rumors[r.from]
   v.completed=[...v.completed,{...r,hour}].slice(-8)
  }
 }
 v.routes=v.routes.filter(r=>r.due>hour)
 if(hour%24)return
 const day=hour/24
 for(const id of ring){
  const t=w.towns[id],r=report(w,v,id),label=places[id].name
  for(const [item,amount] of [['Mutfruit',r.food],['Purified water',r.water]]){
   if(amount)add(t.stock,item,amount)
   // Legacy midnight already accounts for one imported ration.
   const consume=Math.max(0,r.need-Number(id==='camp'&&item==='Purified water'||id==='well'&&item==='Mutfruit'))
   const used=Math.min(t.stock[item]||0,consume)
   if(used)add(t.stock,item,-used)
  }
  t.shortage=['Mutfruit','Purified water'].filter(k=>!(t.stock[k]>=r.need))
  if(!t.shortage.length&&r.power&&r.defense&&t.population<(id==='home'?8:35)&&day%2===0)t.population++
  const item=id==='camp'?'Mutfruit':id==='well'?'Purified water':(t.stock.Mutfruit||0)>(t.stock['Purified water']||0)?'Mutfruit':'Purified water'
  if(t.stock[item]>r.need&&(id!=='home'||r.couriers)){
   add(t.stock,item,-1)
   v.routes.push({from:id,to:r.route,item,due:hour+(r.couriers?4:8),lost:!r.defense&&!r.couriers&&(day+ring.indexOf(id))%5===0&&w.factions.Cutters.rep<3})
  }
  if((day+ring.indexOf(id))%3===1&&!v.alerts.some(a=>a.id===id)){
   const illness=day%2===0
   if(!illness&&peace(w,t.faction,'Cutters'))continue
   if(!illness&&r.defense>=2){wire(w,v,id,label+' repelled a Cutter raid.');continue}
   if(illness&&r.water>=3){wire(w,v,id,label+' contained an outbreak with fresh water.');continue}
   const kind=illness?'an outbreak':'a Cutter raid',item=illness?'Stimpak':'Steel'
   v.alerts.push({id,kind,item,until:hour+36})
   wire(w,v,id,label+' reports '+kind+'. Bring '+item+' within 36 hours.')
  }
 }
 for(const [id,site,name] of [['camp','relay','Beacon Row'],['well','salt','Salt Exchange']]){
  const r=report(w,v,id),old=v.outposts[site]
  const active=r.population>=5&&r.power&&r.defense>=2&&!w.towns[id].shortage.length
  if(active&&!old?.active||old?.active&&(r.population<=3||!r.defense||w.towns[id].shortage.length)){
   const open=!!active
   v.outposts[site]={name,active:open,id}
   wire(w,v,id,name+(open?' opened a trading post at ':' was abandoned at ')+places[site].name+'.')
   if(open&&!w.discovered.includes(site))w.discovered.push(site)
  }
  if(v.outposts[site]?.active)add(w.towns[id].stock,'Caps',10)
 }
}
export function manageRegion(g,who,b){
 const w=g.world,id=w.place,p=g.players[who],t=w.towns[id]
 check(!g.table?.adventure&&t&&id===b.place&&p.hp,'Visit the settlement first.')
 const v=w.valley??=initial(),n=v.crew.find(x=>x.name===b.name)
 let text
 if(b.op==='build'){
  check(Object.hasOwn(builds,b.name)&&!v.works[id].includes(b.name),'Choose an unfinished project.')
  spend(g.loot,builds[b.name]);v.works[id].push(b.name);text='Built '+b.name
 }else if(b.op==='relief'){
  const a=v.alerts.find(a=>a.id===id&&a.until===b.until)
  check(a&&a.until>w.hour,'That request has ended.')
  spend(p.stock,{[a.item]:1});v.alerts=v.alerts.filter(x=>x!==a)
  const f=w.factions[t.faction];f.rep=clamp(f.rep+1,-5,5)
  text='Resolved '+a.kind+' at '+places[id].name+' with '+a.item
  opinion(g,who,1,text)
 }else{
  check(n&&duty(w,n)[0]===id&&fit(n,w),'Find this resident on duty.')
  if(b.op==='hire'){
   check(!n.hired&&n.base===id,'Recruit at their home settlement.')
   spend(p.stock,{Caps:10});n.hired=true;text='Hired '+n.name+' as '+n.job
  }else if(b.op==='assign'){
   check(n.hired&&jobs.includes(b.job)&&n.job!==b.job,'Choose a different job for a hired worker.')
   n.job=b.job;text=n.name+' now works as '+n.job
  }else if(b.op==='pledge'){
   check(!n.done&&!n.promise,'That request is no longer open.')
   n.promise={who,until:w.hour+48};text='Promised '+n.name+' one '+n.item+' within 48 hours'
   memory(n,v,who,w.hour,0,text)
  }else{
   check(b.op==='deliver'&&n.promise?.who===who&&w.hour<n.promise.until&&!n.done,'Check the delivery deadline and player.')
   spend(p.stock,{[n.item]:1});add(w.towns[n.base].stock,n.item)
   n.done=true;delete n.promise;add(p.stock,'Caps',12)
   text='Kept a promise to '+n.name+' · delivered '+n.item+' · earned 12 caps'
   memory(n,v,who,w.hour,1,text);opinion(g,who,1,text)
  }
 }
 sync(p);wire(w,v,id,who+' · '+text);log(g,who,text,'event')
}
