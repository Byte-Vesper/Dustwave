// Bench locations and area ratings are Dustwave campaign data.
export const sites={
 home:{scale:10,degree:0,base:['Junk'],bonus:['Food','Tools','Armor']},
 relay:{scale:10,degree:1,base:['Junk','Ammo'],bonus:['Chems','Ranged','Tools']},
 well:{scale:30,degree:2,base:['Drinks','Junk'],bonus:['Melee','Chems','Clothing']},
 camp:{scale:30,degree:1,base:['Food','Drinks'],bonus:['Chems','Clothing','Tools']},
 salt:{scale:120,degree:3,base:['Ammo','Armor','Junk'],bonus:['Thrown','Ranged','Melee']}
}
export const stations={home:['Cooking','Chemistry','Weapons','Armor','Tools'],camp:['Cooking','Chemistry'],relay:['Tools','Weapons'],well:['Cooking','Armor','Tools'],salt:[]}
export const benches=g=>g.adventure||g.table?.adventure?['Cooking','Tools']:stations[g.world.place]||[]
export const jobs={
 'Healing salve':['Chemistry','Medicine',2],'Cooked stew':['Cooking','Survival',1],'Purified water':['Cooking','Survival',1],'Robot repair kit':['Tools','Repair',2],
 'Molotov cocktail':['Chemistry','Explosives',2],'Leather torso':['Armor','Repair',2],'Bobby pin':['Tools','Repair',1],'10mm rounds':['Weapons','Repair',2],Steel:['Tools','Repair',1],Circuitry:['Tools','Repair',2]
}
export const rarity=id=>/laser|flamer|shotgun|hunting rifle|plating|metal torso/i.test(id)?2:/pipe |knife|board|rolling pin|leather|raider/i.test(id)?0:1
export const repairCost=id=>rarity(id)===0?{'Common scrap':1}:rarity(id)===1?{'Common scrap':2}:{'Common scrap':2,'Uncommon scrap':1}
// House recipes for the valley. Published adventures retain their original list.
const valleyJobs={
 '.38 rounds':['Weapons','Repair',2,8,{Steel:1,'Common scrap':2}],
 'Shotgun shells':['Weapons','Repair',2,4,{Steel:1,'Common scrap':2,Fertilizer:1}],
 'Fusion cell':['Weapons','Science',3,4,{Circuitry:1,'Uncommon scrap':1}],
 'Flamer fuel':['Chemistry','Science',2,6,{Fertilizer:1,'Dirty water':1}],
 Adhesive:['Cooking','Survival',2,2,{Mutfruit:1,'Dirty water':1}],
 Cloth:['Tools','Repair',1,2,{'Common scrap':3}],
 Glass:['Tools','Repair',1,1,{'Common scrap':2}],
 Stimpak:['Chemistry','Medicine',3,1,{'Healing salve':1,Glass:1,'Uncommon scrap':1}],
 'Rad-X':['Chemistry','Science',3,1,{'Soot flower':1,Glass:1,'Purified water':1}]
}
const valleyCosts=Object.fromEntries(Object.entries(valleyJobs).map(([id,job])=>[id,job[4]]))
export const recipeBook=(g,base)=>g.adventure||g.table?.adventure?base:{...base,...valleyCosts}
export function craftSpec(g,p,id,online=g.yard?.online||[]){
 const [station,skill,complexity,base=id==='10mm rounds'?6:1]=valleyJobs[id]||jobs[id]
 const boosted=station==='Weapons'&&g.world.place==='home'&&!g.adventure&&!g.table?.adventure&&online.includes('press')
 return {station,skill,diff:Math.max(0,complexity-(p.ranks[skill]||0)),minutes:station==='Cooking'?20:60,available:benches(g).includes(station),qty:base+(boosted?2:0),boosted}
}
