import {genderOf} from './ui5/identity.mjs'
import {randomInt} from 'node:crypto'
import {letters,kitFields,validGroup,eligible,derived,bounds,buildSpec,perkRank} from './ui4/creation.mjs'
import {gun,info,mods,recipes,vitals,xpAt,parts,foods,actionCap} from './ui4/items.mjs'
import {perks,perkInfo} from './perks.mjs'
import {skills,stats,seats,log,check,num,str} from './game.mjs'
const roll=n=>randomInt(1,n+1)
export const cd=n=>Array.from({length:n},()=>[1,2,0,0,1,1][roll(6)-1]).reduce((a,b)=>a+b,0)
const sum=(n,d=20)=>Array.from({length:n},()=>roll(d)).reduce((a,b)=>a+b,0)
const safeName=id=>typeof id==='string'&&id.length>0&&id.length<=100&&!Object.hasOwn(Object.prototype,id)&&id!=='prototype'
export function add(stock,id,n=1){
 check(safeName(id)&&Number.isSafeInteger(n)&&n!==0,'Invalid item or quantity.')
 const next=(stock[id]||0)+n
 check(next>=0&&next<=1000000,'Check the quantity of '+id+'.')
 if(next)stock[id]=next
 else delete stock[id]
}
export function sync(p){
 if(p.managed){
  if(!p.stock[p.weapon]&&p.weapon!=='Unarmed')p.weapon='Unarmed'
  const w=gun(p)
  p.ammo=w.ammo?p.stock[w.ammo]||0:0
  p.damage=w.damage||2
 }
 p.hp=Math.min(p.hp,vitals(p).maxHP)
}
export function prepare(p){
 if(p.stock)return p
 Object.assign(p,{origin:'Custom',traits:[],perks:[],background:'',xp:xpAt(p.level),advances:0,rads:0,hunger:0,thirst:0,fatigue:0,luck:p.L,stock:{},mods:{},worn:[],managed:!!info(p.weapon).damage})
 if(safeName(p.weapon))add(p.stock,p.weapon)
 const w=gun(p)
 if(w.ammo&&p.ammo)add(p.stock,w.ammo,p.ammo)
 const remain=[]
 for(const line of p.gear.split(/\r?\n/)){
  const m=line.trim().match(/^(?:(\d+) )?(stimpaks?|caps|canteen|tool kit|purified water|radaway|bobby pins?)$/i)
  const key=m?.[2].toLowerCase().replace(/s$/,'')
  const mapped={stimpak:'Stimpak',cap:'Caps',canteen:'Canteen','tool kit':'Tool kit','purified water':'Purified water',radaway:'RadAway','bobby pin':'Bobby pin'}[key]
  if(mapped&&+(m[1]||1)>0&&+(m[1]||1)<100000)add(p.stock,mapped,+(m[1]||1))
  else remain.push(line)
 }
 p.gear=remain.join('\n').trim()||'—'
 return p
}
export function prepareTable(g){
 for(const p of Object.values(g.players))prepare(p)
 // JSON saves turn NaN into null. Recover damaged pools without granting AP.
 g.ap=Number.isSafeInteger(g.ap)?Math.max(0,Math.min(actionCap(g),g.ap)):0
 g.gm=Number.isSafeInteger(g.gm)?Math.max(0,g.gm):0
 g.loot??={}
 g.offers??={}
 g.retired??={Seat1:[],Seat2:[]}
 return g
}
const randomFood=()=>foods[sum(2)-2]
const drugs=['Super stimpak','Calmex','Day Tripper','Addictol','Stimpak','Stimpak','RadAway','RadAway','Psycho','Psycho','Med-X','Med-X','Daddy-O','Daddy-O','Diluted Rad-X','Diluted Rad-X','Healing salve','Healing salve','Dirty water','Dirty water','Dirty water','Diluted stimpak','Diluted stimpak','Diluted RadAway','Diluted RadAway','Buffout','Buffout','Jet','Jet','Mentats','Mentats','Rad-X','Rad-X','Stimpak','Stimpak','Antibiotics','Overdrive','Fury','X-Cell']
const ammoTable=[[4,'2mm EC',6,3],[5,'Plasma cartridge',10,5],[6,'Missile',2,1],[7,'Fusion core',1,0],[9,'5mm rounds',12,6,10],[11,'.50 rounds',4,2],[13,'Syringer ammo',4,2],[14,'Gamma rounds',4,2],[16,'Flamer fuel',12,6],[18,'.45 rounds',9,4],[20,'10mm rounds',8,4],[22,'.38 rounds',10,5],[23,'Flare',2,1],[24,'.308 rounds',6,3],[26,'Shotgun shells',6,3],[28,'Fusion cell',14,7],[30,'Railway spike',6,3],[32,'.44 rounds',4,2],[34,'5.56mm rounds',8,4],[35,'Missile',2,1],[36,'Fusion core',1,0],[37,'Plasma cartridge',10,5],[40,'Mini-nuke',1,1]]
function ammoLoot(p){
 const a=sum(2),[,id,n,d,m=1]=ammoTable.find(([max])=>a<=max)
 add(p.stock,id,(n+cd(d))*m)
}
function wares(p){ammoLoot(p);add(p.stock,drugs[sum(2)-2]);oddity(p)}
function oddity(p){
 const i=sum(3)
 const odd=['Regeneration field','Regeneration field','cash5','cash5','caps5','caps5','caps5','Stealth field','Recon sensors','Diagnosis mod','Geiger counter','Doctor’s bag','Magazine','cash4','caps4','Container','Hazard detection mod','Field radio','Lockpick set','Holotape player','Large backpack','cash3','caps3','Integral boiler mod','Flares','cash2','caps2','pins2','caps1','cash1','pins4','Small backpack','Torch','Holotape','pins6','Robot repair kit','First aid kit','Lantern','Multi-tool','Hacking module','Lockpick module','Locked container','pins8','Stealth Boy','Deluxe toolkit','Flashlight','Behavioral analysis mod','Radiation coils','Sensor array','Key','Key','Key','pins10','pins10','pins10','Stimpak diffuser','Stimpak diffuser','Tesla coils'][i-3]
 if(/^cash|^caps/.test(odd))add(p.stock,odd.startsWith('cash')?'Pre-war money':'Caps',sum(+odd.at(-1)))
 else if(/^pins/.test(odd)){const n=+odd.slice(4);add(p.stock,'Bobby pin',n+cd(n/2))}
 else if(odd==='Flares')add(p.stock,'Flare',1+cd(2))
 else add(p.stock,odd)
}
function startingPack(p,d){
 const x=d.picks
 const grant=(name,count=1)=>{if(count)add(p.stock,name,count)}
 const equip=(...items)=>{for(const id of items){grant(id);p.worn.push(id)}}
 const weapon=(id,n)=>{p.weapon=id;grant(id);grant(info(id).ammo,n+cd(n/2))}
 const protection=()=>x.armor==='Leather chest'?equip('Leather torso'):equip(...x.armor.slice(8).split(' + ').map(z=>'Leather '+z))
 const funds={Initiate:0,Scribe:0,Brute:5,Skirmisher:5,Resident:10,Security:0,Mercenary:15,Raider:15,Settler:45,Trader:50,Wanderer:30,'Miss Nanny':10,Farmhand:25,Gutsy:10,Handy:10,'Nurse Handy':10}
 grant('Caps',funds[d.pack]??({Protectron:20,'Protectron Fire Brigadier':10,Missionary:10}[d.pack]||0))
 if(['Synth Infiltrator','Brute','Skirmisher','Settler','Trader','Wanderer'].includes(d.pack))grant('Trinket · '+str(d.trinket,60))
 if(p.origin==='Generation 3 Synth'){
  equip('Tough clothing')
  if(d.pack==='Synth Seeker'){protection();grant(x.gun);p.weapon=x.gun;grant(info(x.gun).ammo,3+cd(3))}
  else weapon(x.gun,x.gun==='10mm pistol'?8:10)
  for(const supply of [x.supply1,x.supply2]){
   if(supply==='Ammunition')ammoLoot(p)
   else if(supply==='Chems')grant(drugs[sum(2)-2])
   else if(supply==='Food')grant(randomFood())
   else grant(['Purified water','Dirty water','Nuka-Cola','Nuka-Cherry'][randomInt(4)])
  }
 }else if(p.origin==='Child of Atom'){
  const zeal=d.pack==='Zealot'
  p.radPoints=0;equip(zeal?x.outfit:'Tough clothing');weapon('Gamma gun',4)
  grant(zeal?'Machete':'Walking cane');grant(randomFood())
  if(zeal){equip('Gas mask');grant(randomFood())}else grant('Stimpak')
 }else if(p.origin==='Protectron'){
  const model=d.pack
  equip(model==='Utility Protectron'||model==='Protectron X'&&x.module==='Factory armor'?'Factory armor':'Standard plating')
  p.arms=({Protectron:['Laser emitter','Laser emitter','Claws'],'Protectron Fire Brigadier':['Cryojet','Axe'],'Protectron Medic':['Shock Hands'],Nukatron:['Claws']})[model]||[x.tool,'Claws']
  p.weapon=p.arms[0]
  for(const arm of p.arms)grant(arm)
  if(model==='Protectron'){grant('Fusion cell',14+cd(7));grant('Robot repair kit')}
  if(model==='Protectron Fire Brigadier'){grant('Cryo cell',14+cd(7));grant('Stimpak')}
  if(model==='Protectron Medic'){grant('Stimpak',2);grant('RadAway')}
  if(model==='Utility Protectron'){grant('Robot repair kit');if(x.tool==='Railway rifle')grant('Railway spike',6+cd(3))}
  if(model==='Nukatron'){grant('Perfectly preserved pie');grant(x.drinks,x.drinks==='Nuka-Cola'?4:2)}
  if(model==='Protectron X'){if(x.tool==='Syringer')grant('Bleed-Out',10);if(x.bonus==='Oddity')oddity(p);else grant('Robot repair kit')}
  p.modules=model==='Protectron'?['Recon sensors','Hazard detection mod']:model==='Protectron Medic'?['Diagnosis mod']:['module','sensor'].filter(k=>Object.hasOwn(kitFields(d),k)).map(k=>x[k]).filter(k=>k!=='Factory armor')
  for(const id of p.modules)grant(id)
 }else if(['Initiate','Scribe'].includes(d.pack)){
  const init=d.pack==='Initiate'
  equip(...(init?['Brotherhood fatigues','Brotherhood hood']:['Field scribe armor','Scribe hat']))
  grant('Combat knife');grant('Holotags');weapon(x.gun,init?10:6)
 }else if(['Brute','Skirmisher'].includes(d.pack)){
  equip('Raider torso','Raider '+x.armor.toLowerCase())
  if(d.pack!=='Brute')grant('Board');weapon(d.pack==='Brute'?'Pipe rifle':'Pipe bolt-action',d.pack==='Brute'?6:8)
 }else if(['Resident','Security'].includes(d.pack)){
  const sec=d.pack==='Security'
  equip('Vault jumpsuit');if(sec)equip('Security armor','Security helmet')
  for(const i of ['Canteen','Purified water','Wrist computer',sec?'Baton':'Switchblade'])grant(i)
  grant('Stimpak',sec?1:2);weapon('10mm pistol',sec?8:6)
 }else if(p.origin==='Mister Handy'){
  const [arms,...equipment]={
   'Miss Nanny':[['Pincer','Flamer',x.tool],'Behavioral analysis mod','Hazard detection mod'],
   Farmhand:[['Pincer','Buzz-saw','Laser emitter'],'Fertilizer','Mutfruit','Mutfruit'],
   Gutsy:[['10mm auto pistol','Buzz-saw','Laser emitter'],'Recon sensors'],
   Handy:[['Pincer','Flamer','Buzz-saw'],'Robot repair kit','Integral boiler mod'],
   'Nurse Handy':[[x.arm,'Buzz-saw',x.tool],'Stimpak','Diagnosis mod']
  }[d.pack]
  p.arms=arms
  for(const id of arms){grant(id);if(info(id).ammo)grant(info(id).ammo,20)}
  for(const i of equipment)grant(i)
  equip(d.pack==='Gutsy'?'Gutsy plating':'Standard plating')
  p.weapon=arms.find(i=>info(i).ammo)||arms.find(i=>info(i).damage)
 }else{
  equip(d.pack==='Raider'?'Harness':d.pack==='Wanderer'?'Drifter outfit':'Tough clothing')
  if(d.pack==='Mercenary'){protection();grant('Job notice');weapon(x.gun,10)}
  else weapon('Pipe pistol',d.pack==='Settler'?6:d.pack==='Raider'?10:8)
  if(d.pack==='Raider'){equip('Raider torso','Raider '+x.armor.toLowerCase());grant(x.aid)}
  if(d.pack==='Settler'){grant(randomFood());grant(randomFood())}
  if(d.pack==='Trader'){protection();grant('Pack brahmin');for(let n=0;n<3;n++)wares(p)}
 }
 for(const k of ['side','chem'])if(Object.hasOwn(kitFields(d),k))grant(x[k])
 for(const tag of d.tags){
  switch(tag){
   case 'Athletics':grant('Casual clothing');grant('Buffout');break
   case 'Barter':grant('Caps',sum(2));break
   case 'Big Guns':grant('Flamer fuel',4+cd(2));break
   case 'Energy Weapons':grant('Fusion cell',6+cd(3));break
   case 'Explosives':grant(x[tag],2);break
   case 'Lockpick':grant('Bobby pin',4+cd(2));break
   case 'Medicine':grant('First aid kit');grant('Stimpak');break
   case 'Melee Weapons':grant(x[tag]);break
   case 'Pilot':grant('Common scrap',5);break
   case 'Repair':grant('Multi-tool');break
   case 'Science':grant('Lab coat');grant('Mentats');break
   case 'Small Guns':grant(info(p.weapon).ammo||'10mm rounds',6+cd(3));break
   case 'Sneak':grant('Calmex');break
   case 'Speech':grant('Formal hat');grant('Formal clothing');break
   case 'Survival':grant('Purified water',2);grant('Iguana on a stick');break
   case 'Throwing':grant(x[tag],x[tag]==='Tomahawk'?2+cd(1):4+cd(2));break
   case 'Unarmed':grant('Knuckles');break
  }
 }
}
export function createCharacter(d){
 check(d&&typeof d.origin==='string'&&typeof d.pack==='string'&&Array.isArray(d.traits)&&Array.isArray(d.gifts)&&Array.isArray(d.perks)&&Array.isArray(d.tags)&&d.picks&&d.ranks,'Incomplete character.')
 for(let step=0;step<5;step++){const error=validGroup(d,step,skills,perks);check(!error,error)}
 check(Object.keys(d.ranks).length===Object.keys(skills).length,'Unknown skill.')
 const p={gender:genderOf(d.gender),name:str(d.name,30),origin:d.origin,traits:d.traits,pack:d.pack,perks:d.perks,tags:d.tags,ranks:d.ranks,level:1,xp:0,advances:0,stock:{},worn:[],mods:{},managed:true,background:String(d.background||'').slice(0,450),gear:'—',dr:0,injuries:'',rads:0,hunger:0,thirst:0,fatigue:0}
 for(const k of letters)p[k]=d[k]
 startingPack(p,d)
 p.hp=derived(p).maxHP;p.luck=derived(p).luck;sync(p)
 return p
}
function applyXP(g,p,amount){
  prepare(p);p.xp+=amount
  while(p.level<99&&p.xp>=xpAt(p.level+1)){
   p.level++;p.advances++;if(p.hp>0)p.hp++
   log(g,'Table',p.name+' reached level '+p.level+'. Choose a skill and perk in Stats.','event')
  }
}
export function milestoneLevel(g,target){
 num(target,99,1)
 for(const p of Object.values(g.players))if(p.level<target){
  const xp=xpAt(target)-p.xp
  if(xp>0)applyXP(g,p,xp)
 }
}
export function grantXP(g,amount,reason){
 num(amount,10000,1)
 for(const p of g.soloSeat?[g.players[g.soloSeat]]:Object.values(g.players))applyXP(g,p,amount)
 log(g,'Table','+'+amount+(g.soloSeat?' XP · ':' XP each · ')+str(reason,110),'event')
}
function rankUp(p,b){
 check(p.advances>0,'No unspent levels.')
 const step={...p,level:p.level-p.advances+1}
 check(Object.hasOwn(perkInfo,b.perk)&&eligible(step,perkInfo[b.perk]),'Perk requirements not met.')
 const skill=k=>{check(Object.hasOwn(skills,k)&&p.ranks[k]<buildSpec(p).limit,'That skill is at its limit.');p.ranks[k]++}
 skill(b.skill)
 if(b.perk==='Intense Training'){
  check(stats.includes(b.attr)&&p[b.attr]<bounds(p.origin,b.attr)[1],'Choose an attribute below its cap.');p[b.attr]++
 }else if(b.perk==='Skilled'){skill(b.first);skill(b.second)}
 else if(b.perk==='Tag!'){
  check(Object.hasOwn(skills,b.first)&&!p.tags.includes(b.first),'Choose an untagged skill.')
  p.tags.push(b.first);p.ranks[b.first]=Math.min(buildSpec(p).limit,p.ranks[b.first]+2)
 }
 p.advances--;p.perks.push(b.perk)
}
export function develop(g,who,b,admin){
 const p=g.players[who]
 if(b.type==='create'){
  check(b.confirm===p.name,'Confirm which character you are replacing.')
  check(!Object.keys(g.offers).length,'Close open trades first.')
  const next=createCharacter(b.draft)
  g.retired[who].push(p);g.players[who]=next
  g.ap=Math.min(g.ap,actionCap(g))
  log(g,who,next.name+' joined as a '+next.origin+' · '+next.pack+'.','event')
 }else if(b.type==='restoreCharacter'){
  const prior=g.retired[who].pop()
  check(prior&&b.confirm===p.name&&!Object.keys(g.offers).length,'No available backup or an open trade.')
  g.players[who]=prior;g.ap=Math.min(g.ap,actionCap(g))
  log(g,who,'Restored '+prior.name+' from the previous sheet.','event')
 }else if(b.type==='xp'){
  check(admin,'Host only.');grantXP(g,b.amount,b.reason)
 }else if(b.type==='advance'){
  rankUp(p,b);sync(p);log(g,who,'Advanced '+b.skill+' and picked '+b.perk+'.','event')
 }
}
