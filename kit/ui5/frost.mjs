// Shared, player-facing Winter of Atom mechanics. Durations are in game seconds.
export const isWinter=g=>(g.adventure||g.table?.adventure)?.id==='winter'
export const conditions=['Cold','Extreme cold','Flash freeze','Snow-covered','Icy surfaces','Blizzard','Rad-izzard']
export const shelters=['Outdoors','Under cover','Warm shelter']
export const features=['Campfire','Shelter','Comfortable bedding','Cooking station','Alarmed site','Cleaned site','Concealed site','Defensible site']
export const costs=[null,[2,0,0],[3,0,0],[4,2,0],[5,3,0],[6,4,2],[7,5,3]]
export const materials=['Common scrap','Uncommon scrap','Rare scrap']
export const paces=['Cautious','Normal','Hurried']
export const winterState=g=>g.world.winter||{weather:'Cold',severity:1,place:'Outdoors',terrain:0}
export const has=(w,f)=>!!w.camp?.features.includes(f)
export const covered=w=>w.place!=='Outdoors'||has(w,'Shelter')
export const warm=w=>w.place==='Warm shelter'||covered(w)&&has(w,'Campfire')
export const coat=p=>p.warmLayers??(p.origin==='Protectron'||!!p.worn?.some(id=>/warm|winter|insulated|parka|fur coat/i.test(id)))
export const burden=p=>(p.cold?.ordinary||0)+(p.cold?.locked||0)
export function coldTest(p){
 const c=p.cold||{},n=c.seconds||0
 const modifiers=[['12h blocks',Math.floor(n/43200)],['No warm layers',Number(!!c.unclothed)],['Extreme cold',Number(!!c.extreme)],['Heat',-Number(!!c.heat)],['Hot meal',-Number(!!c.hot)],['Exertion',-Number(!!c.active)],['Flash freeze',c.flash||0]].filter(([,x])=>x)
 return {seconds:n,diff:Math.max(1,1+modifiers.reduce((v,[,x])=>v+x,0)),loss:Math.min(Math.floor(n/3600),Math.ceil(p.hp/2)),why:modifiers.map(([t,x])=>t+' '+(x>0?'+':'')+x).join(' · ')}
}
export function weatherPenalty(g,attr,skill,text=''){
 if(!isWinter(g))return 0
 const w=winterState(g)
 if(covered(w))return 0
 if(w.weather==='Flash freeze'&&attr==='E')return w.severity
 if(w.weather==='Blizzard'&&attr==='P'&&!/hear|listen|sound|smell|odor/i.test(text))return w.severity
 if(w.weather==='Snow-covered'&&/trap|hazard|tripwire|mine\b|danger|icicle|thin ice/i.test(text))return w.severity
 return 0
}
export const stormAim=(g,range)=>isWinter(g)&&range>=1&&winterState(g).weather==='Blizzard'&&!covered(winterState(g))?winterState(g).severity:0
export const poolCosts=(p,skill)=>p.origin==='Protectron'&&({
 Protectron:['Energy Weapons','Repair'],'Protectron Medic':['Medicine'],'Protectron Fire Brigadier':['Energy Weapons','Survival'],'Utility Protectron':['Repair','Athletics'],Nukatron:['Barter','Speech'],'Protectron X':['Science','Repair']
})[p.pack]?.includes(skill)?[0,0,2,5]:[0,1,3,6]
