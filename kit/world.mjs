import {busClock} from './bus130.mjs'
import {valleyClock} from './valley124.mjs'
import {tickDial} from './living120.mjs'
import {tickFrontier,peace} from './frontier84.mjs'
import {tickRegion,dispatches,opinion} from './settlers.mjs'
import {roadPath} from './ui5/routes.mjs'
import {repercussions} from './legacy.mjs'
import {winterTime} from './winter-rules.mjs'
import {isRobot} from './ui4/creation.mjs'
import {equipAlly} from './continuity.mjs'
import {elapsedNeeds,sleepCare,beginScene,finishScene,faceHazard} from './conditions.mjs'
import {searchArea} from './salvage.mjs'
import {bargain} from './workshop.mjs'
import {duration,tickHealth,restCare} from './survival.mjs'
import {rotate,lifeAction,reportConditions,crossing,finishRoad} from './valley-life.mjs'
import {randomInt} from 'node:crypto'
import {places,projects,calendar,price,danger,controlOf} from './ui4/valley.mjs'
import {check,log,combat,seats,num} from './game.mjs'
import {add,sync,grantXP} from './characters.mjs'
import {radiation,spend,canMove} from './inventory.mjs'
import {exposure} from './exposure1101.mjs'
import {vitals,info} from './ui4/items.mjs'
import {derived} from './ui4/creation.mjs'
export const commands=['readFind','caravanBuy','caravanSell','roadChoice','travel','route','rest','scavenge','build','buy','sell','recruit','dismiss','supply','wait','adjust']
const clamp=(n,l=0,h=5)=>Math.max(l,Math.min(h,n))
const town=(pop,faction,goods)=>({population:pop,faction,stock:{Caps:120,...goods}})
export function establish(g){
 g.world??={hour:8,weather:'Clear',place:'relay',discovered:['relay','camp','home'],searched:{},upgrades:[],companion:null,
 towns:{camp:town(14,'Lanterns',{'Purified water':6,Stimpak:3,RadAway:3,Cloth:8,'10mm rounds':24,Mutfruit:5}),well:town(8,'Pump Union',{Steel:8,Adhesive:4,Circuitry:4,'Robot repair kit':3,'Dirty water':6,'.38 rounds':20}),home:town(2,'Residents',{Caps:0})},
 factions:{Lanterns:{rep:0,objective:'Run medicine to Iron Well',progress:0},'Pump Union':{rep:0,objective:'Repair the filtration line',progress:0},Cutters:{rep:0,objective:'Intercept the next supply truck',progress:0},Residents:{rep:0,objective:'Keep the yard supplied',progress:0}},
 people:{Nell:{place:'camp',role:'Radio operator · finds extra cloth on searches',visits:0},Moss:{place:'well',role:'Scout · reduces travel danger',visits:0},Rusk:{place:'salt',role:'Cutter outrider · rival',visits:0}},
 radio:[],events:[],quests:{'Dead Air':'Investigate the voices at Relay Nine.'}}
 const w=g.world
 if(!g.table?.adventure)rotate(w)
 if(!w.radio.length)broadcast(w,'107.9 FM','Static breaks over the valley. A distress call repeats from Relay Nine.')
}
function broadcast(w,source,text){
 w.radio.unshift({hour:w.hour,source,text});w.radio.length=Math.min(w.radio.length,25)
}
function event(g,text){
 const w=g.world
 w.events.unshift({hour:w.hour,text});w.events.length=Math.min(w.events.length,30)
 broadcast(w,'Valley wire',text);log(g,'Radio',text,'event')
}
import {produceYard,roomBonus} from './yard104.mjs'
function midnight(g,roll){
 produceYard(g)
 const w=g.world,{home,camp,well}=w.towns,previous={camp:camp.condition,well:well.condition}
 for(const [id,t] of Object.entries(w.towns)){
  if(id==='home')continue
  add(t.stock,'Caps',8+t.population)
  const product=id==='camp'?'Mutfruit':'Purified water'
  add(t.stock,product,2+Math.floor(t.population/8))
  if(roll(2))add(t.stock,id==='camp'?'Stimpak':'Steel')
  const need=id==='camp'?'Purified water':'Mutfruit'
  if(t.stock[need]){add(t.stock,need,-1);t.population=clamp(t.population+roll(2),2,35)}
  else t.population=Math.max(2,t.population-1)
 }
 for(const [key,f] of Object.entries(w.factions)){
  f.progress+=1+roll(2)
  if(f.progress<5)continue
  f.progress-=5
  if(key==='Lanterns'){add(well.stock,'Stimpak');event(g,w.people.Nell.dead?'A Lantern convoy delivers medicine to Iron Well.':'Nell’s convoy delivers medicine to Iron Well.')}
  if(key==='Pump Union'){add(camp.stock,'Purified water',4);event(g,'Iron Well sends four bottles to Lantern Camp.')}
  if(key==='Cutters'){
   const blocked=peace(w,'Lanterns','Cutters')||w.upgrades.includes('Watch post')||f.rep>=3
   if(!blocked)camp.population=Math.max(2,camp.population-1)
   const raider=w.people.Rusk.dead?'A Cutter patrol':'Rusk'
   event(g,blocked?'The supply run gets past the Cutters unharmed.':raider+' intercepts a supply truck. Lantern Camp loses a resident.')
  }
  if(key==='Residents'&&home.population>2){add(g.loot,'Common scrap',home.population);event(g,'Residents leave salvaged parts in shared loot.')}
 }
 reportConditions(g,previous,event)
 if(w.upgrades.includes('Rain collector'))add(g.loot,'Purified water',2)
 if(w.upgrades.includes('Garden'))add(g.loot,'Mutfruit',2)
 if(w.upgrades.includes('Bunkhouse')&&home.population<8&&w.factions.Residents.rep>=1){home.population++;event(g,'A new resident arrives at Switchyard.')}
}
export function elapse(g,hours,rest=false,roll=randomInt){advanceClock(g,Math.round(hours*3600),rest,roll)}
export function advanceClock(g,seconds,rest=false,roll=randomInt,newTrauma=[],road=false,watch){
 const w=g.world
 if(!Number.isSafeInteger(seconds)||seconds<1)return
 // Path time runs per player. On reunion only the valley calendar needs to catch up.
 if(!g.paths){
  winterTime(g,seconds,rest)
  tickHealth(g,seconds,rest,newTrauma)
  elapsedNeeds(g,seconds,rest,watch)
 }
 // Charge only a storm that players could see before this action began.
 let warned=w.weather==='Rad storm'
 const total=(w.seconds||0)+seconds
 w.seconds=total%3600
 for(let n=0;n<Math.floor(total/3600);n++){
  w.hour++
  if(warned&&!rest&&!g.paths&&!g.table?.adventure){
   for(const k of g.soloSeat?[g.soloSeat]:Object.keys(g.players)){
    const p=g.players[k],x=exposure(g,k,road)
    if(x.shelter)continue
    radiation(p,p.origin==='Ghoul'?3:Math.max(0,1-x.dr))
    if(p.rads>x.rads)log(g,'Rad storm',p.name+' · +1 RAD outdoors · Max HP '+x.max+' → '+vitals(p).maxHP,'event')
   }
  }
  if(g.soloSeat)continue
  repercussions(g)
  if(!g.table?.adventure){
  if(w.hour%24===0)midnight(g,roll)
  tickRegion(g)
  if(w.hour%12===0){rotate(w);broadcast(w,'Caravan watch','Kit Bell is trading at '+places[w.trader.place].name+' for the next twelve hours.')}
  if(w.hour%6===0){
   const prior=w.weather
   w.weather=['Clear','Clear','Overcast','Rain','Dust storm','Rad storm'][roll(6)]
   if(w.weather!==prior)warned=false
   if(w.weather!==prior)broadcast(w,'Weather desk',w.weather+' over the valley at '+calendar(w).time+'.')
  }
  tickFrontier(g)
  tickDial(g)
  busClock(g)
  valleyClock(g)
  }

 }
}
function encounter(g,who,roll,risk){
 const w=g.world,id=w.place
 if(roll(100)>=(risk??danger(w,id)))return
 if(roll(3)===0){
  add(g.loot,places[id].find,2);event(g,'A passing courier leaves two '+places[id].find+' in shared loot.');return
 }
 const owner=controlOf(w,id)
 if(w.factions[owner]?.rep<=-3){
  event(g,owner+' patrol recognizes you on hostile ground.')
  combat(g,[{name:owner+' patrol',hp:6,defense:1,dr:1,damage:3,initiative:11}],who)
  return
 }
 const rival=!w.people.Rusk.dead&&(owner==='Cutters'||id==='well'&&!w.control?.well)
 if(rival){
  const r=w.people.Rusk;r.visits++;r.place=id
  if(w.factions.Cutters.rep>=3){event(g,'Rusk recognizes you and waves you through.');return}
  event(g,r.visits>1?'Rusk is back. This time he knows your route.':'Rusk blocks the road and signals his crew.')
 }
 const foe={name:rival?'Cutter patrol':id==='camp'?'Stray hound':'Relay sentry',hp:5,defense:1,dr:1,damage:3,initiative:11}
 combat(g,rival?[foe,{...foe,name:'Cutter lookout',hp:3,initiative:14}]:[foe],who)
}
export function worldAction(g,who,b,admin,roll=randomInt,drive=null){
 const w=g.world,p=g.players[who],id=w.place,here=places[id],town=w.towns[id],item=b.item
 const {day}=calendar(w)
 if(['readFind','caravanBuy','caravanSell','roadChoice'].includes(b.type))return lifeAction(g,who,b,event)
 if(b.type==='route'){
  const path=roadPath(w,b.to)
  check(path.length&&b.from===id&&!w.road&&!Object.keys(g.offers).length&&p.hp,'Choose a discovered route after finishing any encounter or trade.')
  const startedInStorm=w.weather==='Rad storm'
  for(const to of path){
   worldAction(g,who,{type:'travel',to},false,roll)
   if(g.enemy||w.road||!p.hp||!startedInStorm&&w.weather==='Rad storm'&&to!==b.to)break
  }
  return
 }
 if(b.type==='travel'){
  check(Object.hasOwn(here.links,b.to)&&w.discovered.includes(b.to),'Choose a known road.')
  delete g.duo.situation;delete g.duo.lastTest
  advanceClock(g,drive?.seconds??here.links[b.to]*3600,false,roll,[],true);w.place=b.to
  finishScene(g);beginScene(g)
  for(const key of Object.keys(places[b.to].links))if(!w.discovered.includes(key))w.discovered.push(key)
  for(const [name,npc] of Object.entries(w.people))if(name===w.companion)npc.place=w.place
  if(w.waypoint===w.place)delete w.waypoint
  log(g,who,'The party arrives at '+places[w.place].name+'. '+places[w.place].description,'event')
  encounter(g,who,roll,drive?.risk)
  crossing(g,roll)
 }else if(b.type==='rest'||b.type==='wait'){
  const rest=b.type==='rest'
  if(rest)check(town||g.table?.adventure,'Rest at a settlement.')
  if(rest)check(!seats.some(s=>g.players[s].bleeding||!g.players[s].hp&&!g.players[s].dying?.stable),'Stabilize the party and stop bleeding first.')
  elapse(g,rest?8:1,rest,roll)
  if(rest)for(const member of Object.values(g.players)){
   const bonus=roomBonus(g,member)
   if(bonus&&member.hp>0){
    const gain=Math.max(0,Math.min(bonus,vitals(member).luck-member.luck))
    if(gain){member.luck+=gain;log(g,'Switchyard',member.name+' · recovery cot +'+gain+' Luck','event')}
   }
   if(isRobot(member)||member.origin==='Generation 3 Synth')continue
   if(member.radPoints)member.radPoints--
   const clinic=id==='home'&&w.upgrades.includes('Infirmary')
   member.hp=Math.min(vitals(member).maxHP,member.hp+2+(clinic?4:0))
   if(clinic)member.injuries=member.injuries.split(', ').slice(1).join(', ')
   sleepCare(g,member,n=>roll(n)+1);restCare(member)
  }
  log(g,who,rest?'The party rests for eight hours.':'The party waits an hour.','event')
 }else if(b.type==='scavenge'){
  faceHazard(g,who,n=>roll(n)+1)
  if(!p.hp)return
  const minutes=searchArea(g,who,b,n=>roll(n)+1)
  advanceClock(g,minutes*60,false,roll)
  finishScene(g)
  encounter(g,who,roll)
 }else if(b.type==='build'){
  check(id==='home'&&Object.hasOwn(projects,item)&&!w.upgrades.includes(item),'Unavailable project.')
  spend(g.loot,projects[item].cost);w.upgrades.push(item);elapse(g,2,false,roll)
  w.factions.Residents.rep=clamp(w.factions.Residents.rep+1)
  event(g,'Switchyard built a '+item+'. '+projects[item].benefit);grantXP(g,20,item)
 }else if(['buy','sell'].includes(b.type)){
  const buy=b.type==='buy',qty=num(b.qty,99,1)
  check(town&&town.population>2&&id!=='home'&&item!=='Caps'&&info(item).value>0,'No merchant here for that.')
  if(!buy)check(!g.trail?.incidents.some(x=>!x.settled&&x.item===item&&x.faction===town.faction),'This trader recognizes stolen goods. Clear the bounty first.')
  const cost=bargain(g,who,b,price(town,item,w.factions[town.faction].rep,buy)*qty,buy)
  if(!buy)canMove(p,item,qty)
  const seller=buy?town.stock:p.stock,buyer=buy?p.stock:town.stock
  check(seller[item]>=qty&&buyer.Caps>=cost,'Check stock and available caps.')
  add(seller,item,-qty);add(buyer,item,qty);add(buyer,'Caps',-cost);add(seller,'Caps',cost);sync(p)
  log(g,who,(buy?'Bought ':'Sold ')+qty+' × '+item+' for '+cost+' caps.','event')
 }else if(b.type==='supply'){
  check(town,'No settlement here.')
  opinion(g,who,1,'Brought food and water to '+here.name)
  const f=w.factions[town.faction];check(f.rep<5||town.population<=2,'Already allied.')
  spend(p.stock,{'Purified water':1,Mutfruit:1});add(town.stock,'Purified water');add(town.stock,'Mutfruit')
  f.rep=clamp(f.rep+1,-5,5);f.progress++
  if(id!=='home'&&town.population<=2){town.population=3;rotate(w);event(g,here.name+' reopens its market after the delivery from '+p.name+'.')}
  else event(g,here.name+' thanks '+p.name+' for food and water. Reputation +1.')
 }else if(b.type==='recruit'){
  check(!w.companion&&['Nell','Moss'].includes(b.name)&&!w.people[b.name].dead&&!w.people[b.name].departure&&w.people[b.name].place===id,'That companion is unavailable.')
  const npc=w.people[b.name];w.companion=b.name;npc.visits++;equipAlly(g,b.name)
  event(g,b.name+(npc.visits>1?' rejoins':' joins')+' the travelling party.')
 }else if(b.type==='dismiss'){
  check(w.companion);event(g,w.companion+' stays behind at '+here.name+'.');w.companion=null
 }else if(b.type==='adjust'){
  check(admin&&['rads','hunger','thirst','fatigue','luck'].includes(b.key)&&seats.includes(b.seat),'Host only.')
  const t=g.players[b.seat];t[b.key]=num(b.value,b.key==='rads'?99:b.key==='luck'?15:5);sync(t)
  log(g,'Host',t.name+' · '+b.key+' set to '+b.value+'.','event')
 }
}
export function worldTurn(g,response,newTrauma=[]){
 const w=g.world
 if(!g.pending&&!g.enemy)advanceClock(g,duration(g,response),false,undefined,newTrauma)
 if(!g.pending&&!g.enemy&&w.road?.place===w.place&&typeof response.roadResolved==='string'&&response.roadResolved.length>=16&&response.roadResolved.length<=220&&response.story.includes(response.roadResolved)){
  finishRoad(g,response.roadResolved);event(g,response.roadResolved)
 }
 if(typeof response.radio==='string'&&response.radio.trim())broadcast(w,'107.9 FM',response.radio.trim().slice(0,280))
 const change=response.reputation
 if(!g.pending&&!g.enemy&&typeof change?.faction==='string'&&Object.hasOwn(w.factions,change.faction)&&[-1,1].includes(change.delta)){
  const f=w.factions[change.faction];f.rep=clamp(f.rep+change.delta,-5,5)
  const evidence=response.story?.split(/(?<=[.!?])\s+/).find(x=>x.toLowerCase().includes(change.faction.toLowerCase()))
  w.standing=[...(w.standing||[]),{name:change.faction,rep:f.rep,round:g.duo.round,quote:evidence?.slice(0,220)||'Standing updated after this encounter.'}].slice(-60)
  broadcast(w,'Valley wire',change.faction+' reputation '+(change.delta>0?'rose':'fell')+' to '+f.rep+'.')
 }
 if(typeof response.discover==='string'&&Object.hasOwn(places,response.discover)&&!w.discovered.includes(response.discover)){
  w.discovered.push(response.discover);broadcast(w,'Cartography',places[response.discover].name+' marked on the map.')
 }
}
export function worldContext(w){
 return {district:dispatches(w),waypoint:places[w.waypoint]?.name,location:places[w.place].name,territory:controlOf(w,w.place),calendar:calendar(w),weather:w.weather,nearby:places[w.place].links,known:w.discovered,factions:w.factions,companion:w.companion,people:w.people,upgrades:w.upgrades,populations:Object.fromEntries(Object.entries(w.towns).map(([k,t])=>[k,t.population])),radio:w.radio.slice(0,3),consequences:w.events.slice(0,5)}
}
