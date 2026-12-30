import {derived,perkRank,powered} from './creation.mjs'
export const locations=['head','torso','left arm','right arm','left leg','right leg']
export const robotParts=['optics','body','arm 1','arm 2','arm 3','thruster']
export const parts=p=>p.origin==='Mister Handy'?robotParts:locations
export const catalog={}
export const ammoNames=['10mm rounds','.38 rounds','.308 rounds','.44 rounds','Fusion cell','Flamer fuel','2mm EC','.45 rounds','5.56mm rounds','5mm rounds','.50 rounds','Syringer ammo','Gamma rounds','Shotgun shells','Railway spike','Plasma cartridge','Missile','Fusion core','Flare','Mini-nuke','Cryo cell','Bleed-Out']
function item(name,group,weight,value,props={}){catalog[name]={name,group,weight,value,...props}}
for(const name of ammoNames)item(name,'Ammo',0,1)
item('Caps','Currency',0,1)
function weapon(name,damage,ammo,rate,weight,value,extra={}){
 const skill=ammo?'Small Guns':'Melee Weapons'
 item(name,'Weapons',weight,value,{damage,ammo,skill,rate,range:0,kind:'physical',...extra})
}
weapon('10mm pistol',4,'10mm rounds',2,4,50)
weapon('10mm auto pistol',3,'10mm rounds',4,4,65,{burst:true})
weapon('.44 pistol',6,'.44 rounds',1,4,99,{vicious:true})
// Core pp. 95, 101, 106, 120. Standard versions, without optional attachments.
for(const [name,cd,ammo,rate,weight,caps,props] of [
 ['Assault rifle',5,'5.56mm rounds',2,13,144,{range:1,burst:true}],
 ['Combat rifle',5,'.45 rounds',2,11,117,{range:1}],
 ['Gauss rifle',10,'2mm EC',1,16,228,{range:2,pierce:1}],
 ['Submachine gun',3,'.45 rounds',3,12,109,{burst:true}],
 ['Double-barrel shotgun',5,'Shotgun shells',0,9,39,{spread:true,vicious:true}],
 ['Pipe revolver',4,'.45 rounds',1,4,25,{}],
 ['Institute laser',3,'Fusion cell',3,4,50,{skill:'Energy Weapons',kind:'energy',burst:true}],
 ['Laser musket',5,'Fusion cell',0,13,57,{skill:'Energy Weapons',kind:'energy',range:1,pierce:1}],
 ['Plasma gun',6,'Plasma cartridge',1,4,123,{skill:'Energy Weapons',kind:'energy',dual:true}],
 ['Minigun',3,'5mm rounds',5,27,382,{skill:'Big Guns',range:1,spread:true,burst:true}],
 ['Heavy incinerator',5,'Flamer fuel',3,20,350,{skill:'Big Guns',range:1,persistent:true,spread:true,burst:true,kind:'energy'}]
])weapon(name,cd,ammo,rate,weight,caps,props)
for(const [name,cd,cost,props] of [['Frag grenade',6,50,{}],['Pulse grenade',6,100,{kind:'energy',stun:true}],['Plasma grenade',9,135,{kind:'energy'}],['Nuka grenade',9,100,{kind:'energy',vicious:true,radioactive:true,breaking:true}]]){
 weapon(name,cd,name,0,1,cost,{skill:'Explosives',range:1,thrown:true,blast:true,...props})
}
weapon('Pipe pistol',3,'.38 rounds',2,2,30)
weapon('Pipe rifle',3,'.38 rounds',2,4,36,{range:1})
weapon('Pipe bolt-action',5,'.308 rounds',0,3,30,{pierce:1})
weapon('Hunting rifle',6,'.308 rounds',0,10,55,{range:1,pierce:1})
weapon('Combat shotgun',5,'Shotgun shells',2,10,87,{spread:true})
for(const id of ['Laser pistol','Laser emitter'])weapon(id,4,'Fusion cell',2,4,69,{skill:'Energy Weapons',kind:'energy',pierce:1})
weapon('Flamer',3,'Flamer fuel',4,16,137,{skill:'Big Guns',kind:'energy',burst:true})
for(const [name,cd,w,c] of [['Machete',3,2,25],['Combat knife',3,1,25],['Switchblade',2,1,20],['Buzz-saw',3,0,0],['Board',4,3,20],['Baseball bat',4,3,25],['Pool cue',3,1,10],['Rolling pin',3,1,10],['Baton',3,2,15],['Tire iron',3,2,25],['Lead pipe',3,3,15],['Pipe wrench',3,3,30],['Knuckles',3,.5,10],['Pincer',2,0,0],['Unarmed',2,0,0]]){
 weapon(name,cd,null,0,w,c,{pierce:['Machete','Buzz-saw','Combat knife','Switchblade'].includes(name)?1:0,skill:['Knuckles','Pincer','Unarmed'].includes(name)?'Unarmed':'Melee Weapons'})
}
for(const [id,n] of [['Molotov cocktail',4],['Baseball grenade',5],['Throwing knife',3],['Tomahawk',4]])weapon(id,n,id,0,1,15,{skill:n>3&&id!=='Tomahawk'?'Explosives':'Throwing',thrown:true,kind:id==='Molotov cocktail'?'energy':'physical'})
weapon('Stun baton',3,null,0,3,50,{skill:'Melee Weapons',stun:true})
weapon('Cryojet',3,'Cryo cell',4,6,156,{skill:'Energy Weapons',kind:'energy',stun:true,persistent:true})
weapon('Claws',3,null,0,0,0,{skill:'Unarmed'})
weapon('Shock Hands',4,null,0,0,0,{skill:'Unarmed',kind:'energy'})
weapon('Gamma gun',3,'Gamma rounds',1,3,156,{skill:'Energy Weapons',kind:'rad',range:1,pierce:1,stun:true})
weapon('Railway rifle',10,'Railway spike',0,14,290,{range:1,breaking:true})
weapon('Flare gun',3,'Flare',0,2,50,{range:1})
weapon('Syringer',3,'Bleed-Out',0,6,132,{persistent:true,range:1})
for(const [name,dice] of [['Walking cane',3],['Axe',4],['Sledgehammer',5],['Aluminum baseball bat',5]])weapon(name,dice,null,0,3,25)
for(const name of ['Nuka-Cola','Nuka-Cherry'])item(name,'Aid',1,20,{water:2,heal:2})
catalog.Flamer.persistent=true
for(const name of ['Baseball grenade','Molotov cocktail'])catalog[name].blast=true
catalog['Molotov cocktail'].persistent=true
catalog.Baton.stun=true
function armor(id,zone,physical,energy,rad,weight,value,layer='armor'){
 item(id,'Armor',weight,value,{zone,physical,energy,rad,layer})
}
for(const [id,a,b,c,w] of [['Tough clothing',1,1,0,3],['Vault jumpsuit',0,1,2,1],['Brotherhood fatigues',2,2,2,4],['Field scribe armor',1,2,2,4],['Drifter outfit',1,2,0,10],['Harness',0,0,0,1],['Casual clothing',0,0,0,2],['Formal clothing',0,0,0,2],['Lab coat',0,0,0,2]])armor(id,'body',a,b,c,w,20,'clothes')
armor('Brotherhood hood','head',0,1,0,.5,12)
armor('Scribe hat','head',0,1,0,.5,12)
armor('Security helmet','head',2,0,0,2,20)
armor('Security armor','body',2,0,2,8,16)
armor('Standard plating','all',2,0,0,0,0)
armor('Gas mask','head',0,0,3,3,10)
armor('Factory armor','all',3,2,0,0,0)
armor('Gutsy plating','all',2,2,0,0,0)
for(const material of ['Raider','Leather','Metal']){
 for(const part of locations)armor(material+' '+part,part,material==='Metal'?2:1,material==='Leather'?2:1,0,part==='torso'?5:2,part==='torso'?25:10)
}
for(const [id,w,c,props] of [
 ['Stimpak',.1,48,{heal:4}],['Super stimpak',.1,90,{heal:8}],['Robot repair kit',1,48,{repair:4}],
 ['RadAway',.1,80,{cleanse:4}],['Rad-X',.1,40,{shield:2}],['Purified water',.5,20,{water:2,heal:2}],
 ['Dirty water',.5,5,{water:1,risk:1}],['Iguana on a stick',.5,8,{food:1,heal:2}],['Mutfruit',.5,8,{food:1}],
 ['Cooked stew',1,15,{food:2,heal:3}],['Healing salve',.5,15,{heal:2}],['Buffout',.1,25,{buff:'S'}],['Mentats',.1,25,{buff:'I'}],['Calmex',.1,35,{buff:'P'}],['Jet',.1,25,{buff:'A'}]
])item(id,'Aid',w,c,props)
export const foods=['Tarberry','Perfectly preserved pie','Melon (clean)','Carrot (clean)','Institute food packet','Preserved Sugar Bombs','Mutfruit (clean)','Preserved snack cakes','Sweet roll','Razorgrain','Iguana bits','Cram','Squirrel bits','Mac and cheese','Sugar Bombs','Potted meat','Pork and beans','InstaMash','Dandy Boy apples','Canned dog food','Snack cakes','Gum drops','Mutfruit','Potato crisps','Salisbury steak','Deviled eggs','Brain fungus','Corn','Gourd','Melon','Silt bean','Tato','Preserved InstaMash','Preserved Salisbury steak','Food paste','Noodle cup','Corn (clean)','Preserved mac and cheese','Tarberry']
for(const name of foods)if(!catalog[name])item(name,'Aid',.5,7,{food:1,risk:/clean|preserved|Institute/i.test(name)?0:1})
for(const name of ['Common scrap','Uncommon scrap','Rare scrap','Adhesive','Cloth','Steel','Circuitry','Wood','Glass','Fertilizer','Bloodleaf','Soot flower'])item(name,'Materials',.2,3)
for(const name of ['Bobby pin','First aid kit','Multi-tool','Canteen','Holotags','Wrist computer','Pack brahmin','Formal hat','Job notice','Tool kit','Field radio'])item(name,'Gear',.5,8)
export const legends={
 'Last Call pistol':{...catalog['10mm pistol'],name:'Last Call pistol',lastCall:true,legend:'Last Call · +1 CD while below half HP.'},
 'Ditchlight rifle':{...catalog['Pipe rifle'],name:'Ditchlight rifle',ditchlight:true,legend:'Ditchlight · concealed shots bypass cover.'},
 'Signal Six pistol':{...catalog['10mm pistol'],name:'Signal Six pistol',aim:1,legend:'Steady hand · Aim rerolls an additional miss.'},
 'Railspur rifle':{...catalog['Pipe rifle'],name:'Railspur rifle',pierce:2,legend:'Bore through · Piercing 2 on damage effects.'},
 'Switchback blade':{...catalog['Combat knife'],name:'Switchback blade',vicious:true,legend:'Ragged edge · +1 damage per effect.'}
}
export const info=id=>Object.hasOwn(legends,id)?legends[id]:Object.hasOwn(catalog,id)?catalog[id]:{name:id,group:'Gear',weight:.2,value:1}
export const mods={
 'Hardened receiver':{damage:1,perk:'Gun Nut',rank:1,needs:{Steel:2,Adhesive:1},type:'Small Guns'},
 'Long barrel':{range:1,needs:{Steel:2,'Common scrap':2},type:'Small Guns'},
 'Reflex sight':{aim:1,needs:{Glass:1,Circuitry:1,Adhesive:1},type:'Small Guns'},
 'Improved capacitor':{damage:1,perk:'Science!',rank:1,needs:{Circuitry:2,Adhesive:1},type:'Energy Weapons'},
 'Serrated edge':{pierce:1,perk:'Blacksmith',rank:1,needs:{Steel:2,'Common scrap':1},type:'Melee Weapons'},
 'Reinforced lining':{dr:1,perk:'Armorer',rank:1,needs:{Cloth:2,Steel:1,Adhesive:1},type:'Armor'}
}
export const recipes={
 'Healing salve':{Bloodleaf:1,'Soot flower':1,'Purified water':1},'Cooked stew':{Mutfruit:1,'Purified water':1},
 'Purified water':{'Dirty water':2,Cloth:1},'Robot repair kit':{Steel:2,Circuitry:1,Adhesive:1},
 'Molotov cocktail':{Glass:1,Cloth:1,'Flamer fuel':2},'Leather torso':{Cloth:3,Adhesive:1,'Common scrap':2},
 'Bobby pin':{Steel:1},'10mm rounds':{Steel:1,'Common scrap':2},Steel:{'Common scrap':3},Circuitry:{'Uncommon scrap':2}
}
export function gun(p,id=p.weapon){
 const w={...info(id)}
 for(const mod of p.mods?.[id]||[])for(const key of ['damage','pierce','aim','range'])w[key]=(w[key]||0)+(mods[mod]?.[key]||0)
 return w
}
// Core pp. 94, 137–138. Physical, energy, radiation, HP and installed weight.
const sets={
 Raider:[[6,4,7,7,14],[8,6,9,10,22],[4,3,7,7,16],[4,3,7,7,17]],
 'T-45':[[6,4,7,7,12],[8,7,9,14,20],[4,3,7,7,15],[4,3,7,7,15]],
 'T-51':[[6,5,7,9,12],[8,7,9,18,20],[5,4,7,9,15],[5,4,7,9,15]],
 'T-60':[[7,6,7,10,12],[9,8,9,21,20],[6,5,7,10,15],[6,5,7,10,15]],
 'X-01':[[8,7,7,12,12],[10,8,9,24,20],[7,6,7,12,15],[7,6,7,12,15]]
}
export const models=Object.keys(sets)
export const coreCapacity=p=>10+(p.ranks.Science||0)+3*perkRank(p,'Nuclear Physicist')
export function plateSpec(model,part){
 const [physical,energy,rad,max,lb]=sets[model][part==='head'?0:part==='torso'?1:part.endsWith('arm')?2:3]
 return {physical,energy,rad,max,lb}
}
export const intact=(p,part)=>p.frame?.wearing&&p.frame.pieces[part]?.hp>0&&!p.frame.pieces[part].broken?p.frame.pieces[part]:null
export const sealed=p=>powered(p)&&locations.every(part=>intact(p,part))
export const frameMass=p=>p.frame?.wearing&&!powered(p)?150+locations.reduce((n,k)=>n+(p.frame.pieces[k]?plateSpec(p.frame.pieces[k].model,k).lb:0),0):0
export const powerSuit=p=>!!p.frame?.wearing||!!p.powerArmor||!!p.worn?.some(id=>/power armou?r|^(?:T-?(?:45|51|60)|X-?01)\b/i.test(id))
const strengthBonus=s=>s>=11?3:s>=9?2:s>=7?1:0
export const rush=p=>!powered(p)&&!!perkRank(p,'Adrenalin Rush')&&p.hp>0&&p.hp<vitals(p).maxHP
export function resistance(p,part,kind='physical'){
 const shell=intact(p,part)
 if(shell&&['physical','energy','rad'].includes(kind))return plateSpec(shell.model,part)[kind]
 if(kind==='poison'&&sealed(p))return 100
 if((kind==='rad'||kind==='poison')&&['Ghoul','Super Mutant','Mister Handy','Protectron','Generation 3 Synth'].includes(p.origin)&&!(kind==='poison'&&p.origin==='Ghoul'))return 100
 let n=kind==='physical'?p.dr+perkRank(p,'Toughness'):kind==='energy'?perkRank(p,'Refractor'):kind==='rad'?Number(p.origin==='Child of Atom')+perkRank(p,'Rad Resistance')+(boosted(p,'rad')?2:0):2*perkRank(p,'Snakeater')
 if(kind==='physical'&&perkRank(p,'Barbarian')&&!powerSuit(p))n+=strengthBonus(p.S)
 for(const id of p.worn||[]){
  const i=info(id)
  if(p.damaged?.includes(id))continue
  if(id==='Factory armor'&&!/arm|torso|body/.test(part))continue
  if(i.zone==='all'||i.zone===part||i.zone==='body'&&part!=='head')n+=(i[kind]||0)+(kind==='physical'&&p.mods?.[id]?.includes('Reinforced lining')?1:0)
 }
 return n
}
export function weight(p){return frameMass(p)+Math.round(Object.entries(p.stock||{}).reduce((n,[id,count])=>n+info(id).weight*count,0)*10)/10}
export function vitals(p){
 const v=derived(p),excess=Math.max(0,weight(p)-v.carry)
 const penalty=excess?1+Math.floor(excess/50):0
 return {...v,initiative:v.initiative-penalty,penalty,maxHP:Math.max(0,v.maxHP+(p.wellRested?2:0)-(p.rads||0))}
}
export function xpAt(level){return level*(level-1)*50}
export function actionCap(g){return 6+Number(Object.values(g.players).some(p=>perkRank(p,'Inspirational')))}

export function conditionLines(p){
 const lines=[]
 if(!p.hp||p.dying?.stable)lines.push(p.dying?.stable?'Stabilized · unconscious':p.dying?.critical?'Critical · needs immediate aid':'Down · needs stabilization')
 if(p.frame?.wearing)lines.push('Power armor · '+(powered(p)?p.frame.charge+' charges · STR 11 · '+(sealed(p)?'sealed':'seal breached'):'offline · full frame weight'))
 if(p.bleeding)lines.push('Bleeding · −1 HP per minute')
 if(p.hunger>=2)lines.push(['Full','Sated','Peckish','Hungry','Starving'][Math.min(4,p.hunger)])
 if(p.thirst>=2)lines.push(p.thirst>=3?'Dehydrated':'Thirsty')
 if(p.sleep)lines.push(['Rested','Tired','Weary','Exhausted'][p.sleep])
 if(p.treated?.length)lines.push('Patched · '+p.treated.join(', '))
 if(p.damaged?.length)lines.push('Needs repair · '+p.damaged.join(', '))
 if(p.fatigue)lines.push('Fatigue · −'+p.fatigue+' AP earned · −'+Math.floor(p.fatigue/2)+' HP at scene start')
 if(p.stock&&vitals(p).penalty)lines.push('Overloaded · −'+vitals(p).penalty+' initiative and movement tests')
 if(/arm|pincer|optic|eye|thruster|leg|head/i.test(p.injuries||''))lines.push('Injury · −1 on affected tests')
 if(p.illness)lines.push(p.illness.incubation?'Possible infection':p.illness.name+' · −1 physical tests')
 for(const d of p.dependence||[])lines.push(d.name+(p.effects?.some(e=>e.name===d.name)?' dependence':' withdrawal · −1 '+d.stat))
 for(const e of p.effects||[])lines.push(e.name+' active')
 return lines
}
export function conditionPenalty(p,a,k){
 const limbs=p.injuries||'',moving=['Sneak','Athletics'].includes(k)
 const hurt=(/arm|pincer/i.test(limbs)&&['Small Guns','Big Guns','Energy Weapons','Melee Weapons','Unarmed','Throwing','Repair','Lockpick'].includes(k))||(/leg|thruster/i.test(limbs)&&moving)||(/head|eye|optic/i.test(limbs)&&['P','I'].includes(a))
 return Number(hurt)+(moving&&p.stock?vitals(p).penalty:0)+Number(!!p.illness&&!p.illness.incubation&&'SEA'.includes(a))+(p.dependence||[]).filter(d=>d.stat===a&&!p.effects?.some(e=>e.name===d.name)).length
}
export const boosted=(p,a)=>p.effects?p.effects.some(x=>x.stat===a):p.buff?.stat===a
export function testTarget(p,a,k){
 const score=a==='S'&&powered(p)?11:a==='S'&&rush(p)?10:p[a]
 return Math.max(1,score+p.ranks[k]+Number(boosted(p,a))-conditionPenalty(p,a,k))
}
export function attackProfile(p){
 const w=p.managed===false?{}:gun(p),skill=w.skill||'Small Guns'
 const melee=['Melee Weapons','Unarmed'].includes(skill)
 const attr=({Unarmed:'S','Melee Weapons':'S','Big Guns':'E','Energy Weapons':'P',Explosives:'P'})[skill]||'A'
 let bonus=melee?vitals(p).melee:0
 if(melee&&rush(p))bonus+=strengthBonus(10)-strengthBonus(p.S)
 if(skill==='Unarmed'){
  const iron=perkRank(p,'Iron Fist')
  if(iron)bonus++
  if(iron>=2)w.vicious=true
 }
 if(perkRank(p,'Big Leagues')&&['Board','Baseball bat','Pool cue'].includes(p.weapon))w.vicious=true
 if(w.skill==='Energy Weapons')bonus+=perkRank(p,'Laser Commander')
 if(['Small Guns','Energy Weapons'].includes(w.skill))bonus+=perkRank(p,w.rate>=3?'Commando':/pistol|emitter/i.test(p.weapon)?'Gunslinger':'Rifleman')
 return {...w,skill,melee,attr,damage:p.damage+bonus,range:w.range||0,rate:w.rate||0}
}
export const foes=e=>[e,...(e.others||[])]
export const difficulty=(enemy,w,range)=>enemy.defense+(w.melee?0:Math.abs(range-w.range))
