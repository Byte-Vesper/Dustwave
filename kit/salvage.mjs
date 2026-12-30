import {randomInt} from 'node:crypto'
import {corePage} from './library.mjs'
import {catalog,foods,locations} from './ui4/items.mjs'
import {sites} from './ui4/workshop.mjs'
import {add} from './characters.mjs'
import {check,log,resolve,num} from './game.mjs'
import {account} from './referee.mjs'
import {calendar} from './ui4/valley.mjs'
import {perkRank} from './ui4/creation.mjs'

// Read the owner's indexed Core pp. 200–208. Follow the printed column order,
// so numbers inside an item name are not treated as a new table entry.
const tables={}
function parse(kind,page,label,end,start=2,height=13,max=40){
 let text=corePage(page).split(end)[0].split(' ROLL '+label+' ').at(-1)
 const cells=tables[kind]??={}
 if(!text)return
 const order=Array.from({length:height},(_,i)=>[start+i,start+i+height,start+i+2*height]).flat().filter(n=>n<=max)
 for(const [i,n] of order.entries()){
  if(!text.startsWith(n+' '))return
  text=text.slice(String(n).length+1)
  const at=i===order.length-1?text.length:text.indexOf(' '+order[i+1]+' ')
  if(at<=0)return
  cells[n]=text.slice(0,at).trim()
  text=text.slice(at+1)
 }
}
parse('Armor',201,'ARMOR',' CLOTHING Clothing')
parse('Clothing',201,'CLOTHING',' END')
tables.Food=Object.fromEntries(foods.map((name,i)=>[i+2,name]))
parse('Drinks',203,'BEVERAGE',' The Nuka-Cola table')
parse('Chems',204,'CHEM',' WEAPONS (RANGED)')
parse('Ranged',204,'RANGED WEAPON',' END',2,9,28)
parse('Ranged',205,'RANGED WEAPON',' WEAPONS (MELEE)',29,4,40)
parse('Melee',205,'MELEE WEAPON',' END')
parse('Thrown',206,'THROWN/EXPLOSIVE WEAPON',' END')
parse('Tools',207,'ODDITY/VALUABLE',' END',3,9,29)
parse('Tools',208,'ODDITY/VALUABLE',' JUNK Junk',30,11,60)
const ammo=[['2mm EC',6,3],['2mm EC',6,3],['2mm EC',6,3],['Plasma cartridge',10,5],['Missile',2,1],['Fusion core',1,0],['5mm rounds',12,6,10],['5mm rounds',12,6,10],['.50 rounds',4,2],['.50 rounds',4,2],['Syringer ammo',4,2],['Syringer ammo',4,2],['Gamma rounds',4,2],['Flamer fuel',12,6],['Flamer fuel',12,6],['.45 rounds',9,4],['.45 rounds',9,4],['10mm rounds',8,4],['10mm rounds',8,4],['.38 rounds',10,5],['.38 rounds',10,5],['Flare',2,1],['.308 rounds',6,3],['Shotgun shells',6,3],['Shotgun shells',6,3],['Fusion cell',14,7],['Fusion cell',14,7],['Railway spike',6,3],['Railway spike',6,3],['.44 rounds',4,2],['.44 rounds',4,2],['5.56mm rounds',8,4],['5.56mm rounds',8,4],['Missile',2,1],['Fusion core',1,0],['Plasma cartridge',10,5],['Mini-nuke',1,1],['Mini-nuke',1,1],['Mini-nuke',1,1]]
export const counts=()=>Object.fromEntries(Object.entries(tables).map(([k,v])=>[k,Object.keys(v).length]))
const die=n=>randomInt(1,n+1)
const sum=(n,fn)=>Array.from({length:n},fn).reduce((a,b)=>a+b,0)
export function findLoot(kind,p,roll=die){
 const cd=n=>sum(n,()=>[0,1,2,0,0,1,1][roll(6)])
 const dice=kind==='Tools'?3:2,n=sum(dice,()=>roll(20))
 if(kind==='Ammo'){
  const [item,b,k,m=1]=ammo[n-2],extra=['Mini-nuke','Fusion core'].includes(item)?0:(item==='Missile'?1:3)*perkRank(p,'Scavenger')
  return {item,qty:(b+cd(k+extra))*m,n}
 }
 if(kind==='Junk')return {item:'Common scrap',qty:1+cd(2),n:null}
 let item=kind==='Food'?foods[n-2]:tables[kind]?.[n],qty=1
 check(item&&!item.includes('ROLL ')&&item.length<110,'The local loot index is missing that entry.')
 const units=item.match(/^(\d+)(?:\+(\d+)CD)? (.+)$/)
 if(units){qty=+units[1]+cd(+(units[2]||0));item=units[3].replace(/(Grenade|Mine|Cocktail|Knife|Tomahawk|Bobby Pin)s$/i,'$1').replace('Knives','Knife')}
 const caps=item.match(/(\d+)d20 Caps/)
 if(caps){qty=sum(+caps[1],()=>roll(20));item='Caps'}
 if(kind==='Armor'&&!/Frame|Dog Armor/i.test(item)){
  let hit=roll(20)
  if(hit<=2&&/Raider|Leather/i.test(item))hit=3
  const part=locations[[2,8,11,14,17,20].findIndex(x=>hit<=x)]
  item=item.replace(/^(Raider|Metal|Leather) Armor$/,'$1')+' '+part
 }
 item=item.replace(/ \((?:Long Barrel|Automatic Receiver).*$/,'').replace(/^Pipe Gun$/,'Pipe pistol').replace(/^Auto Pipe Gun$/,'Pipe pistol')
 item=Object.keys(catalog).find(x=>x.toLowerCase()===item.toLowerCase())||item
 return {item,qty,n}
}
export function searchArea(g,who,b,roll=die,recorded=null){
 const p=g.players[who],w=g.world,id=w.place,place=sites[id],day=calendar(w).day
 check(p.hp&&place&&w.searched[id]!==day,'No fresh search available.')
 const diff=Math.min(3,place.degree+(w.exhaustion?.[id]||0))
 const r=recorded?{ok:recorded.success}:diff||b.rollZero?resolve(p,'Survival','P',diff,0,roll):{dice:[],hits:0,comp:0,ok:true,gain:0}
 if(!recorded){
 const ap=account(g,who,r)
 log(g,who,'Search · PER + Survival D'+diff+' · '+(r.ok?'Success':'Nothing found')+' · +'+ap+' AP','roll',{dice:r.dice,label:'Search · '+r.hits+' successes'})
 }
 if(!r.ok)return place.scale
 const time=b.fast===true&&g.ap>=2?2:0
 const extra=Math.min(num(b.extra??0,place.bonus.length),g.ap-time)
 g.ap-=time+extra
 const bonus=place.bonus.slice()
 if(b.prefer&&bonus.includes(b.prefer))bonus.unshift(...bonus.splice(bonus.indexOf(b.prefer),1))
 const pulls=[...place.base,...bonus.slice(0,extra)]
 if(pulls.includes('Food')&&perkRank(p,'Can Do!')){
  pulls.push('Food')
  log(g,who,'Can Do! · Core 61 · extra food, no AP spent.','event')
 }
 const gains=[]
 for(const k of pulls){
  const {item,qty,n}=findLoot(k,p,roll)
  add(g.loot,item,qty);gains.push(qty+' × '+item+(n?' ('+k+' '+n+')':''))
  if(k==='Ranged'&&catalog[item]?.ammo){const type=catalog[item].ammo,entry=ammo.find(x=>x[0]===type);if(entry){add(g.loot,type,entry[1]);gains.push(entry[1]+' × '+type)}}
 }
 if(w.companion==='Nell'&&w.people.Nell.kit?.hp!==0){add(g.loot,'Cloth');gains.push('1 × Cloth')}
 w.searched[id]=day
 ;(w.exhaustion??={})[id]=Math.min(3,(w.exhaustion[id]||0)+1)
 const minutes=place.scale/(time?2:1)
 log(g,who,'Shared loot · '+gains.join(', ')+' · '+minutes+' min · '+(time+extra)+' AP spent','event')
 return minutes
}
