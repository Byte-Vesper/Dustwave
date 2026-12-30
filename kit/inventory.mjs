import {reach} from './space112.mjs'
import {isRobot,selfPowered} from './ui4/creation.mjs'
import {work} from './workshop.mjs'
import {dose} from './survival.mjs'
import {pronouns} from './ui5/identity.mjs'
import {randomUUID,randomInt} from 'node:crypto'
import {seats,log,str,num,check} from './game.mjs'
import {add,sync} from './characters.mjs'
import {perkRank} from './ui4/creation.mjs'
import {attackProfile,info,mods,recipes,vitals,gun,parts,resistance} from './ui4/items.mjs'

export function radiation(p,n){
 if(p.origin==='Ghoul'){p.hp=Math.min(vitals(p).maxHP,p.hp+Math.floor(n/3));return}
 if(selfPowered(p)||p.origin==='Super Mutant')return
 if(p.origin==='Child of Atom')p.radPoints=Math.min(5,(p.radPoints||0)+1)
 p.rads+=n
 sync(p)
}
export function adjustArmor(p,id){
 const i=info(id),robot=isRobot(p)
 check(i.group==='Armor'&&(robot===(i.zone==='all')),'That armor does not fit.')
 if(p.origin==='Super Mutant')check(id.startsWith('Raider ')||p.fitted?.includes(id),'Needs mutant fitting.')
 if(p.worn.includes(id))p.worn=p.worn.filter(k=>k!==id)
 else{
  p.worn=p.worn.filter(old=>info(old).layer!==i.layer||!parts(p).some(part=>[id,old].every(k=>{
   const zone=info(k).zone
   return zone===part||zone==='all'||zone==='body'&&part!=='head'
  })))
  p.worn.push(id)
 }
}
export function use(p,id,source=p){
 const i=info(id),robot=isRobot(p)
 check(i.group==='Aid','No automatic use for this item.')
 check(!selfPowered(p)||!(i.food||i.water),'This origin cannot benefit from food or drink.')
 check(robot===!!i.repair,robot?'Robots need a repair kit.':'Only robots use repair kits.')
 if(i.repair||i.heal){
  const benefit=(i.heal||i.repair)+perkRank(p,'Fast Metabolism')
  p.hp=Math.min(vitals(p).maxHP,p.hp+benefit)
 }
 if(i.cleanse)p.rads=Math.max(0,p.rads-i.cleanse)
 if(i.food){p.hunger=Math.max(0,Math.min(4,p.hunger)-i.food);p.foodClock=0}
 if(i.water||id==='Cooked stew'){p.thirst=Math.max(0,Math.min(3,p.thirst)-(i.water||1));p.waterClock=0}
 if(p.cold&&id==='Cooked stew')p.cold.hot=true
 dose(p,id)
 if(i.risk&&randomInt(6)>=4&&!perkRank(p,'Lead Belly'))radiation(p,1)
 add(source.stock,id,-1)
}
export function spend(stock,needs){
 for(const [id,count] of Object.entries(needs))check(stock[id]>=count,'Need '+count+' × '+id+'.')
 for(const [id,count] of Object.entries(needs))add(stock,id,-count)
}
export function canMove(p,id,count){
 const rack=p.copies?.[id],left=p.stock[id]-count
 if(rack)check((rack.active<left||left===0)&&Object.entries(rack.spares).every(([i,x])=>i<left||!x.broken&&!x.wear&&!x.mods.length),'Select copy #1 and remove modifications or repair the spare first.')
 if(info(id).damage&&left===0)check(!p.damaged?.includes(id)&&!p.wear?.[id],'Service this weapon at a bench before transferring it.')
 check(p.stock[id]>=count,'That item is no longer available.')
 check(!p.arms?.includes(id)&&!p.modules?.includes(id),'Built-in robot arms stay attached.')
 check(!p.mods[id]?.length,'Remove modifications before transferring a weapon or armor.')
 check(!(p.worn.includes(id)||p.weapon===id)||p.stock[id]>count,'Unequip the item first.')
}
function transfer(p,to,id,count){
 canMove(p,id,count)
 add(p.stock,id,-count);add(to,id,count)
}
export const inventoryActions=['equip','consume','craft','repair','modify','removeMod','drop','take','offer','accept','decline','award','fit','manage']
export function inventory(g,who,b,admin){
 const p=g.players[who],other=seats.find(s=>s!==who),partner=g.players[other],id=b.item||''
 const count=num(b.qty??1,9999,1)
 let text=''
 if(b.type==='award'){
  check(admin,'Host only.');add(g.loot,str(id,75),count);text='Added '+count+' × '+id+' to shared loot.'
 }else if(b.type==='take'){
  check(Object.hasOwn(g.loot,id)&&g.loot[id]>=count,'The shared stack has changed.')
  add(g.loot,id,-count);add(p.stock,id,count);text='Took '+count+' × '+id+'.'
 }else if(b.type==='manage'){
  check(!p.managed,'Pack is already active.');p.managed=true;p.weapon='Unarmed';text='Switched to tracked equipment.'
 }else if(b.type==='craft'||b.type==='repair'){
  return work(g,who,b)
 }else if(['accept','decline'].includes(b.type)){
  const from=b.from
  check(seats.includes(from)&&g.offers[from]?.id===b.offerId,'Offer expired.')
  const offer=g.offers[from]
  if(b.type==='accept'){
   check(!reach(g,who,other)?.apart,'Meet in the same room to trade.')
   check(from===other,'Only your partner can accept.')
   check((p.stock.Caps||0)>=offer.price,'Not enough caps.')
   transfer(partner,p.stock,offer.item,offer.qty)
   if(offer.price){add(p.stock,'Caps',-offer.price);add(partner.stock,'Caps',offer.price)}
   text='Received '+offer.qty+' × '+offer.item+' for '+offer.price+' caps.'
  }else text='Closed the trade offer.'
  delete g.offers[from]
 }else{
  check((id==='Unarmed'&&b.type==='equip')||Object.hasOwn(p.stock,id),'That item is missing.')
  const i=info(id)
  switch(b.type){
   case 'fit':
    check(p.origin==='Super Mutant'&&i.group==='Armor'&&!p.fitted?.includes(id),'Cannot fit that armor.')
    spend(p.stock,{Steel:1,Cloth:1});(p.fitted??=[]).push(id);text='Fitted '+id+'.';break
   case 'equip':
    if(i.group==='Weapons'){
     if(isRobot(p))check(p.arms.includes(id),'Use one of your arm attachments.')
     p.managed=true;p.weapon=id;text='Equipped '+id+'.'
    }else{adjustArmor(p,id);text=(p.worn.includes(id)?'Equipped ':'Removed ')+id+'.'}
    break
   case 'consume':{
    if(b.assist===true)check(!reach(g,who,other)?.apart,'Move into the same room to give aid.')
    const patient=b.assist===true?partner:p
    if(patient===partner)check(p.hp&&(i.heal||i.repair),'Only help a downed partner with healing supplies.')
    if(g.enemy)check(!i.food&&!i.water,'Eat and drink after combat.')
    const before=patient.hp,limit=vitals(patient).maxHP
    if((i.heal||i.repair)&&(!i.food&&!i.water||b.assist))check(before<limit,'At maximum HP. Check radiation before using aid.')
    use(patient,id,p)
    text='Used '+id+(patient===partner?' on '+partner.name:'')+' · '+(p.stock[id]||0)+' left'+(before!==patient.hp?' · HP '+before+' → '+patient.hp+'/'+limit:'')+'.'
    break
   }
   case 'modify':{
    check(Object.hasOwn(mods,b.mod),'Unknown modification.')
    const m=mods[b.mod]
    check(m.type===(i.skill||i.group)&&!i.thrown,'Incompatible item.')
    check(!m.perk||perkRank(p,m.perk)>=m.rank,'Missing '+m.perk+'.')
    const installed=p.mods[id]??=[]
    check(!installed.includes(b.mod)&&installed.length<3,'Already fitted or no room.')
    spend(p.stock,m.needs);installed.push(b.mod);text='Fitted '+b.mod+' to '+id+'.';break
   }
   case 'removeMod':
    check(p.mods[id]?.includes(b.mod),'No such modification.')
    p.mods[id]=p.mods[id].filter(m=>m!==b.mod);add(p.stock,'Common scrap');text='Salvaged '+b.mod+'.';break
   case 'drop':transfer(p,g.loot,id,count);text='Left '+count+' × '+id+' in shared loot.';break
   case 'offer':
    check(!reach(g,who,other)?.apart,'Meet in the same room to trade.')
    check(!g.offers[who],'Close the previous trade first.');canMove(p,id,count)
    g.offers[who]={id:randomUUID(),item:id,qty:count,price:num(b.price,9999)}
    text='Offered '+count+' × '+id+' to '+other+' for '+b.price+' caps.';break
   default:throw Error('Unknown pack action.')
  }
 }
 sync(p);sync(partner);log(g,who,text,'event')
}
export function playerSummary(p){
 const {name,origin,background,level,xp,S,P,E,C,I,A,L,ranks,tags,traits,perks,hp,weapon,ammo,damage,worn,rads,hunger,thirst,fatigue,injuries,luck,gear}=p
 return {name,gender:p.gender||'Unspecified',pronouns:pronouns(p),origin,model:p.pack,radPoints:p.radPoints,modules:p.modules,background,level,xp,S:p.frame?.wearing&&p.frame.charge?11:S,P,E,C,I,A,L,ranks,tags,traits,perks,hp,weapon,ammo,damage,worn,rads,hunger,thirst,fatigue,injuries,luck,gear:gear.slice(0,500),effects:p.effects,dependence:p.dependence,bleeding:p.bleeding,dying:p.dying,illness:p.illness,ammoType:attackProfile(p).ammo||null,inventory:Object.entries(p.stock),vitals:vitals(p)}
}
