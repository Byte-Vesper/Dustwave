import {randomUUID} from 'node:crypto'
import {check,log,num,str} from './game.mjs'
import {add,sync} from './characters.mjs'
import {canMove} from './inventory.mjs'
import {info} from './ui4/items.mjs'
import {places} from './ui4/valley.mjs'
import {sector} from './chronicle.mjs'
import {survey} from './survey.mjs'
import {district,manageRegion} from './settlers.mjs'
import {perks} from './perks.mjs'

const editions={relay:'Magazine · Signal Service Quarterly',camp:'Bobblehead · Field Medic',well:'Magazine · Practical Pumping',home:'Bobblehead · Yardmaster',salt:'Magazine · The Dry Mile'}
function shelf(g){
 const list=new Map((g.duo.shelf||[]).map(x=>[x.name,x]))
 for(const id of [...Object.keys(g.loot),...Object.values(g.players).flatMap(p=>Object.keys(p.stock)),...(g.world.finds||[]).map(f=>editions[f.place])]){
  if(id&&/bobble[ -]?head|magazine|grognak|unstoppables|tesla science|wasteland survival guide/i.test(id)&&!list.has(id))list.set(id,{name:id,round:g.duo.round})
 }
 return [...list.values()].slice(-100)
}
export function catalogFinds(g){
 const items=shelf(g)
 if(items.length)g.duo.shelf=items
}
export function instruments(g,who){
 const w=g.world,d=g.duo,area=sector(g),v=g.table?.adventure?null:district(w)
 return {shelf:shelf(g),valley:v,personal:d.lockers?.[who]||{},storage:!g.table?.adventure&&w.towns[w.place]?d.stores?.[w.place]||{}:null,
  pins:(d.pins||[]).filter(x=>x.area===area||x.regional),target:d.focus?.area===area?d.focus.node:null,
  broadcasts:(d.broadcasts||[]).slice(-12).reverse()}
}
export function archiveTransmission(g,response){
 if(g.pending||g.enemy||!g.duo)return
 const line=typeof response.radio==='string'?response.radio.trim().slice(0,280):''
 const event=g.duo.decisions?.at(-1)
 const text=line||(event?.round===g.duo.round?event.text:'')
 if(!text||g.duo.broadcasts?.some(x=>x.text===text))return
 g.duo.broadcasts=[...(g.duo.broadcasts||[]),{round:g.duo.round,text}].slice(-32)
}
export function wristAction(g,who,b){
 const {world:w,duo:d}=g,p=g.players[who],area=sector(g),id=b.item,op=b.op
 check(!g.enemy&&!g.pending&&!d.job&&!Object.keys(d.plans).length&&!Object.keys(g.offers).length,'Finish the turn and any trade first.')
 if(b.type==='region')return manageRegion(g,who,b)
 if(op==='profile'){
  check(typeof b.bio==='string'&&b.bio.length<=600,'Biography must fit 600 characters.')
  p.biography=b.bio.trim();p.portrait=num(b.portrait,7);return
 }
 if(op==='plan'){
  check(typeof id==='string'&&perks.some(x=>x.name===id),'Choose a perk from the handbook.')
  const list=p.plan??=[]
  if(list.includes(id))p.plan=list.filter(x=>x!==id)
  else{check(list.length<6,'Plan up to six perks.');list.push(id)}
  return
 }
 if(op==='favorite'){
  const list=p.favorites??=[]
  if(list.includes(id))p.favorites=list.filter(x=>x!==id)
  else{check(list.length<8&&Object.hasOwn(p.stock,id)&&p.stock[id]>0,'Favorite up to eight items you own.');list.push(id)}
  return
 }
 if(op==='locker'){
  const personal=b.box==='personal',qty=num(b.qty,999,1)
  check(personal||b.box==='settlement'&&w.towns[w.place]&&w.place===b.place&&!g.table?.adventure,'Visit the settlement locker.')
  const box=personal?((d.lockers??={})[who]??={}):((d.stores??={})[w.place]??={})
  const [from,to]=b.take===true?[box,p.stock]:[p.stock,box]
  check(typeof id==='string'&&Object.hasOwn(from,id)&&from[id]>=qty,'Check the available quantity.')
  if(from===p.stock)canMove(p,id,qty)
  add(from,id,-qty);add(to,id,qty);sync(p)
  log(g,who,(personal?'Personal locker':places[w.place].name)+' · '+(b.take?'withdrew ':'stored ')+qty+' × '+id,'event')
  return
 }
 if(op==='copy'){
  check(typeof id==='string'&&info(id).damage&&!info(id).thrown&&p.stock[id]>1&&!p.arms?.includes(id),'Choose another weapon copy.')
  const index=num(b.index,p.stock[id]-1),copies=(p.copies??={})[id]??={active:0,spares:{}}
  check(index!==copies.active,'Already selected.')
  const spare=copies.spares[index]||{}
  copies.spares[copies.active]={mods:p.mods[id]||[],broken:!!p.damaged?.includes(id),wear:p.wear?.[id]||0}
  delete copies.spares[index];copies.active=index
  p.mods[id]=spare.mods||[];(p.wear??={})[id]=spare.wear||0
  p.damaged=(p.damaged||[]).filter(x=>x!==id)
  if(spare.broken)p.damaged.push(id)
  sync(p);log(g,who,'Selected '+id+' #'+(index+1)+' for fitting and use.','event');return
 }
 if(op==='waypoint'){
  check(!g.table?.adventure&&(!b.place||w.discovered.includes(b.place)),'Choose a discovered landmark.')
  w.waypoint=b.place||null;log(g,who,b.place?'Waypoint · '+places[b.place].name:'Cleared route.','event');return
 }
 if(op==='unpin'){
  check(d.pins?.some(x=>x.id===b.id&&x.who===who),'Only the marker owner can remove this.')
  d.pins=d.pins.filter(x=>x.id!==b.id);return
 }
 if(['pin','focus'].includes(op)){
  const regional=b.regional===true
  check(regional?!g.table?.adventure&&w.discovered.includes(b.place):b.area===area&&survey(g).nodes.some(x=>x.id===b.node),'Select a visible landmark first.')
  if(op==='focus'){check(!regional);d.focus={area,node:b.node,who};return}
  check((d.pins?.filter(x=>x.who===who).length||0)<30,'Remove an old marker first.')
  ;(d.pins??=[]).push({id:randomUUID(),who,area,regional,place:regional?b.place:w.place,node:regional?null:b.node,label:str(b.label,48)})
  return
 }
 throw Error('Unknown field command.')
}
