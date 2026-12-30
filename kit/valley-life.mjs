import {bargain} from './workshop.mjs'
import {check,log,num} from './game.mjs'
import {add,sync} from './characters.mjs'
import {canMove} from './inventory.mjs'
import {info} from './ui4/items.mjs'
import {calendar,places,price} from './ui4/valley.mjs'

// Original Dead Air ephemera. Only reveal a record when a player reads it.
const relics={
 relay:['Maintenance terminal','EMPLOYEE RECOGNITION • Our backup battery has worked 4,036 consecutive shifts without a break. Please explain why you cannot. A pencil sketch under the screen marks a service crawlway beneath the aerial.'],
 camp:['Clinic holotape','“We count the empty beds in the morning. At night we count the names on the waiting list.” Someone has recorded the numbers on the other side of a cheery cola jingle. The two lists share a name.'],
 well:['Pump ledger','The last inspector stamped SAFE FOR HUMAN CONSUMPTION before the pump was installed. The same signature appears on every replacement filter, three generations later.'],
 home:['Lost property log','One red lunchbox. One shoe. One compensation claim for a second shoe. The station clerk kept filing reports for six months after the last tram. A date is circled on the route map.'],
 salt:['Courier holotape','“Cover your tracks on the way out. A shadow on this salt can be seen for miles.” A second voice, much closer to the microphone, quietly finishes the route instructions.']
}
const crossings={
 relay:['A climbing crew has one good spool. The relay and the clinic both need it.', ['Power the clinic','camp','The clinic gets power. The relay crew goes without.'],['Keep the signal alive','home','The depot gets the signal. Clinic staff work by lantern.']],
 camp:['A caravan has room for either the clinic’s cold box or a family’s seed potatoes.', ['Load the medicine','camp','The cold box reaches the clinic. The seeds stay behind.'],['Save the seed crop','well','Iron Well gets planting stock. The clinic rations its medicine.']],
 home:['A track crew can clear one line before dark. The other will stay blocked until morning.', ['Clear the supply line','camp','The convoy gets through. The workers take the long walk.'],['Bring the workers home','home','The night crew sleeps at home. Supplies spend a night on the road.']],
 well:['A generator mechanic has one shift left. The vaccine fridge and the pump motor both need her.', ['Fix the fridge','camp','The vaccines stay cold. The pump runs by hand.'],['Fix the motor','well','The pump is back online. The clinic packs ice around its vaccines.']],
 salt:['A wounded courier holds a manifest that proves who has been stealing water. Both sides offer an escort.', ['Trust the pump union','well','The union gets the ledger. The depot loses its bargaining chip.'],['Send it to the depot','home','The depot gets the evidence. The union must wait.']]
}
const clamp=x=>Math.max(-5,Math.min(5,x))
const condition=t=>t.population<=2?'Evacuated market':t.population<=5?'Struggling':t.population>=17?'Thriving':'Holding on'
export function rotate(w){
 if(!w.towns||!w.factions.Lanterns)return
 const step=Math.floor(w.hour/12)
 if(w.trader?.step!==step){
  const sets=[{'Fusion cell':8,Stimpak:2,Steel:4},{'10mm rounds':12,RadAway:2,'Purified water':4},{'Shotgun shells':6,Mentats:1,Circuitry:3},{'.38 rounds':10,Mutfruit:4,Adhesive:2}]
  const place=['relay','camp','home','well','salt'][step%5]
  w.trader={name:'Kit Bell',place,step,leaves:(step+1)*12,stock:{Caps:85,...sets[step%4]}}
 }
 for(const [key,t] of Object.entries(w.towns))t.condition=key==='home'?'Shared shelter':condition(t)
}
export function lifeView(g){
 if(g.table?.adventure)return null
 const w=g.world,id=w.place
 const find=w.finds?.find(f=>f.place===id)
 return {artifact:find||{title:relics[id]?.[0]},trader:w.trader,road:w.road?.place===id?w.road:null}
}
export function crossing(g,roll){
 const w=g.world,id=w.place
 if(w.road&&w.road.place!==id){w.deferred??={};w.deferred[w.road.place]=w.road;delete w.road}
 if(!g.enemy&&w.deferred?.[id]){w.road=w.deferred[id];delete w.deferred[id];return}
 if(g.enemy||w.road||w.crossed?.includes(id)||roll(100)>=40)return
 const [prompt,a,b]=crossings[id]
 w.road={place:id,prompt,options:[a[0],b[0]]}
 log(g,'On the road',prompt+' See Map, or describe another solution in Game.','event')
}
export function lifeAction(g,who,b,news){
 const w=g.world,id=w.place,p=g.players[who]
 if(b.type==='readFind'){
  w.finds??=[]
  check(!w.finds.some(x=>x.place===id),'Already recovered. See Map.')
  const [title,body]=relics[id]
  w.finds.push({title,body,place:id,hour:w.hour})
  log(g,title,body,'event')
 }else if(b.type==='roadChoice'){
  check(w.road?.place===id&&b.place===id,'This encounter is no longer here.')
  const pick=num(b.pick,1),[,preferred,result]=crossings[id][1+pick],other=crossings[id][2-pick][1]
  const a=w.towns[preferred],z=w.towns[other],ally=w.factions[a.faction],rival=w.factions[z.faction]
  ally.rep=clamp(ally.rep+1);rival.rep=clamp(rival.rep-1)
  ally.progress=Math.min(5,ally.progress+1)
  const note=p.name+' · '+result+' '+a.faction+' favor rises. '+z.faction+' favor falls.'
  news(g,note)
  finishRoad(g,note)
 }else{
  const m=w.trader,qty=num(b.qty,99,1),buy=b.type==='caravanBuy',item=b.item
  check(m?.place===id&&m.step===b.step&&typeof item==='string'&&item!=='Caps'&&info(item).value>0,'The caravan or goods changed.')
  const cost=bargain(g,who,b,price(m,item,0,buy)*qty,buy)
  if(!buy)canMove(p,item,qty)
  const seller=buy?m.stock:p.stock,buyer=buy?p.stock:m.stock
  check(seller[item]>=qty&&buyer.Caps>=cost,'Check stock and available caps.')
  add(seller,item,-qty);add(buyer,item,qty);add(buyer,'Caps',-cost);add(seller,'Caps',cost);sync(p)
  log(g,who,(buy?'Bought ':'Sold ')+qty+' × '+item+' for '+cost+' caps at Kit Bell’s caravan.','event')
 }
}
export function finishRoad(g,note){
 const w=g.world
 if(!w.road||w.road.place!==w.place)return
 w.crossed=[...(w.crossed||[]),w.place]
 delete w.road
 g.duo.decisions=[...(g.duo.decisions||[]),{round:g.duo.round,text:note,location:places[w.place].name}].slice(-15)
}
export function reportConditions(g,previous,news){
 const w=g.world
 rotate(w)
 for(const key of ['camp','well']){
  const t=w.towns[key]
  if(t.condition!==previous[key])news(g,places[key].name+' · '+t.condition+'. '+(t.population<=2?'The market is shut. Bring water and mutfruit to bring people back.':t.population+' residents.'))
 }
}

