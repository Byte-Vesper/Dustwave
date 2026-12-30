import {perkRank} from './ui4/creation.mjs'
import {check,log,resolve,num} from './game.mjs'
import {account,oppose} from './referee.mjs'
import {info,recipes} from './ui4/items.mjs'
import {add,sync} from './characters.mjs'
import {spend} from './inventory.mjs'
import {poweredLots} from './yard104.mjs'
import {benches,craftSpec,repairCost,rarity,recipeBook} from './ui4/workshop.mjs'
import {advanceClock} from './world.mjs'
import {randomInt} from 'node:crypto'
const die=n=>randomInt(1,n+1)
export function work(g,who,b,roll=die){
 const book=recipeBook(g,recipes)
 const id=b.item,p=g.players[who],repair=b.type==='repair',group=info(id).group
 check(!g.enemy&&!g.pending&&!Object.keys(g.duo.plans).length&&!Object.keys(g.offers).length&&!g.duo.job&&!g.duo.queue?.length&&p.hp&&!p.dying,'Finish the turn or trade before using the bench.')
 check(repair?p.stock[id]&&(p.damaged?.includes(id)||p.wear?.[id])&&['Weapons','Armor'].includes(group):Object.hasOwn(book,id),'Check the recipe or damaged equipment.')
 const spare=repair&&b.spare===true
 if(spare)check(!p.copies?.[id]&&p.stock[id]>=2,'A matching spare is required.')
 const spec=repair?{station:group,skill:'Repair',diff:Math.max(0,rarity(id)-Number(spare)),minutes:30}:craftSpec(g,p,id,poweredLots(g))
 const needs=repair?spare?{[id]:1}:repairCost(id):book[id]
 check(benches(g).includes(spec.station),'Requires the '+spec.station+' station. Visit Switchyard for every station.')
 for(const [k,n] of Object.entries(needs))check(p.stock[k]>=n,'Missing '+k+'.')
 const r=spec.diff||b.rollZero?resolve(p,spec.skill,'I',spec.diff,0,roll):{dice:[],ok:true,hits:0,gain:0,comp:0}
 if(repair)r.comp+=r.dice.filter(v=>v<20&&v>=20-(p.mods?.[id]?.length||0)).length
 const gain=account(g,who,{...r,comp:0})
 const fast=r.ok&&b.fast===true&&g.ap>=2
 if(fast)g.ap-=2
 if(r.ok||['Cooking','Chemistry'].includes(spec.station))spend(p.stock,needs)
 if(r.ok){
  if(repair){p.damaged=(p.damaged||[]).filter(x=>x!==id);if(p.wear)delete p.wear[id]}
  else add(p.stock,id,spec.qty)
 }
 const minutes=spec.minutes*((fast?.5:1)+r.comp*.5)
 log(g,who,(r.ok?repair?'Repaired ':'Crafted ':'Failed · ')+id+(r.ok&&spec.qty>1?' × '+spec.qty+(spec.boosted?' · ammo press':''):'')+' · '+spec.skill+' D'+spec.diff+' · '+minutes+' min · +'+gain+' AP'+(fast?' · −2 AP':'')+(r.comp?' · complication delay ×'+r.comp:'')+(!r.ok&&['Cooking','Chemistry'].includes(spec.station)?' · ingredients consumed':''),'roll',{dice:r.dice,label:'INT + '+spec.skill+' · '+r.hits+' successes'})
 sync(p);advanceClock(g,minutes*60)
}
export function bargain(g,who,b,base,buy,roll=die){
 if(!b.haggle)return base
 const p=g.players[who]
 check(p.hp&&Number.isInteger(base)&&base>0,'Cannot bargain.')
 const vs=oppose(g,who,'Barter',roll,'Merchant')
 const r=resolve(p,'Barter','C',vs.hits,0,roll,perkRank(p,'Smooth Talker')?1:0)
 if(r.previous?.length)log(g,who,'Smooth Talker · Core 72 · rerolled one opposed miss.','event')
 const gain=account(g,who,r)
 if(!r.ok)g.gm+=vs.hits-r.hits
 let pct=r.ok?10:0
 if(r.ok&&b.improve&&g.ap>=2){g.ap-=2;pct=20}
 log(g,who,'Haggle · '+r.hits+' vs '+vs.hits+' · '+(pct?pct+'% better':'Original price')+' · +'+gain+' AP'+(pct===20?' · −2 AP':''),'roll',{dice:r.dice,label:'CHA + Barter · Target '+r.target})
 return Math.max(1,Math.floor(base*(100+(buy?-pct:pct))/100))
}
