// Shared by the creation console and the authoritative server validator.
export const attributes={S:'Strength',P:'Perception',E:'Endurance',C:'Charisma',I:'Intelligence',A:'Agility',L:'Luck'}
export const letters=Object.keys(attributes)
export const traits=['Educated','Fast Shot','Gifted','Heavy Handed','Small Frame']
export const traitHelp={
 Educated:'One extra tag. A failed untagged test gives the GM 1 AP.',
 'Fast Shot':'A second ranged attack costs 1 AP. You cannot aim.',
 Gifted:'Raise two different attributes. Your Luck pool is one smaller.',
 'Heavy Handed':'+1 melee die. Melee complications start at 19.',
 'Small Frame':'Balance and contortion can get a reroll. Carry less gear.'
}
const wasteland=['Mercenary','Raider','Settler','Trader','Wanderer']
export const isRobot=p=>['Mister Handy','Protectron'].includes(p.origin)
export const selfPowered=p=>isRobot(p)||p.origin==='Generation 3 Synth'
export const origins={
 'Survivor':{page:56,description:'Choose two traits, or one trait and an extra perk.',packs:wasteland},
 'Vault Dweller':{page:57,description:'An extra tag skill and resistance to disease. Give your vault a secret.',packs:['Resident','Security']},
 'Brotherhood of Steel':{page:51,description:'Extra tag in Science, Repair or Energy Weapons. You answer to a chain of command.',packs:['Initiate','Scribe']},
 'Ghoul':{page:52,description:'Survival is a bonus tag. Radiation heals you. Some people fear you.',packs:wasteland},
 'Super Mutant':{page:53,description:'Start with +2 STR and END, up to 12. CHA and INT cap at 6, skills at 4. Immune to rads and poison.',packs:['Brute','Skirmisher']},
 'Generation 3 Synth':{book:'Winter of Atom',page:19,description:'More Than Human · Four tags. No need for sleep, food or water. Immune to radiation, poison and disease. Discovery can make social tests harder.',packs:['Synth Infiltrator','Synth Seeker']},
 'Protectron':{book:'Winter of Atom',page:21,description:'Protect or Destroy · Carry 225 lb. Repairs only. Immune to disease, poison and rads. First bonus die free on model tasks. One environmental reroll per scene.',packs:['Protectron','Protectron Fire Brigadier','Protectron Medic','Utility Protectron','Nukatron','Protectron X']},
 'Child of Atom':{book:'Winter of Atom',page:25,description:'Rad Sponge · Two starting perks and +1 radiation DR. Store up to 5 points to power melee strikes. Lose one point when you sleep.',packs:['Missionary','Zealot']},
 'Mister Handy':{page:54,description:'Three arms, hovering movement and enhanced senses. Immune to rads and poison. Repairs replace healing.',packs:['Miss Nanny','Farmhand','Gutsy','Handy','Nurse Handy']}
}
export const arms=['Pincer','Buzz-saw','Flamer','Laser emitter','10mm auto pistol']
const limbs=['Left arm','Right arm','Left leg','Right leg']
const leather=['Leather chest','Leather left arm + left leg','Leather left arm + right leg','Leather right arm + left leg','Leather right arm + right leg']
const brotherGun=['Laser pistol','10mm pistol']
const raider=['Jet','RadAway']
const light=['Switchblade','Pipe wrench','Rolling pin','Knuckles']
export const packChoices={
 'Synth Infiltrator':{side:['Baseball bat','Switchblade'],gun:['Pipe pistol','10mm pistol'],supply1:['Chems','Food','Beverages'],supply2:['Food','Chems','Beverages']},
 'Synth Seeker':{armor:leather,side:['Knuckles','Lead pipe'],gun:['10mm pistol','Flare gun','Hunting rifle'],supply1:['Ammunition','Chems','Food'],supply2:['Chems','Ammunition','Food']},
 'Protectron Fire Brigadier':{module:['Hazard detection mod','Sensor array']},
 'Utility Protectron':{tool:['Sledgehammer','Baton','Railway rifle'],module:['Hazard detection mod','Sensor array']},
 Nukatron:{module:['Behavioral analysis mod','Integral boiler mod'],drinks:['Nuka-Cola','Nuka-Cherry']},
 'Protectron X':{module:['Factory armor','Behavioral analysis mod','Diagnosis mod','Hacking module','Hazard detection mod'],sensor:['Radiation coils','Recon sensors','Sensor array'],tool:['Machete','Aluminum baseball bat','Syringer'],bonus:['Robot repair kit','Oddity']},
 Zealot:{outfit:['Tough clothing','Drifter outfit']},
 Mercenary:{gun:['10mm auto pistol','.44 pistol','Hunting rifle','Pipe bolt-action'],side:['Machete','Baseball bat','Tire iron'],armor:leather},
 Raider:{side:['Lead pipe','Pool cue','Tire iron'],armor:limbs.slice(0,2),chem:raider,aid:['Molotov cocktail','Stimpak']},
 Trader:{armor:leather},Settler:{side:light},Wanderer:{side:light,chem:raider},
 Initiate:{gun:brotherGun},Scribe:{gun:brotherGun},Brute:{armor:limbs,side:['Baseball bat','Machete']},Skirmisher:{armor:limbs},
 'Miss Nanny':{tool:arms},'Nurse Handy':{arm:['Pincer','Buzz-saw'],tool:arms}
}
export const tagChoices={Explosives:['Molotov cocktail','Baseball grenade'],'Melee Weapons':['Machete','Baseball bat'],Throwing:['Throwing knife','Tomahawk']}
export const trinkets=['Pocket watch','Damaged holodisk','Bright bandanna','Silver locket','Medal','Potted plant','Old concert ticket','Wedding ring','Party invitation','Engraved lighter','Loaded dice','ID card','Makeup case','Harmonica','Broken glasses','Junk necklace','Unfinished manuscript','Overdue library book','Addressed postcard','Old necktie']
export const total=obj=>Object.values(obj).reduce((a,b)=>a+b,0)
export const perkRank=(p,name)=>p.perks?.filter(k=>k===name).length||0
export function bounds(origin,letter){
 const mutant=origin==='Super Mutant'
 return mutant&&'SE'.includes(letter)?[6,12]:[4,mutant&&'CI'.includes(letter)?6:10]
}
export function buildSpec(d){
 const mutant=d.origin==='Super Mutant'
 const gifted=d.traits.includes('Gifted')
 const bonus=['Generation 3 Synth','Ghoul','Brotherhood of Steel','Vault Dweller'].includes(d.origin)||d.traits.includes('Educated')
 return {total:40+(mutant?4:0)+(gifted?2:0),tags:bonus?4:3,points:9+d.I,perks:d.origin==='Child of Atom'||d.origin==='Survivor'&&d.traits.length===1?2:1,limit:mutant?4:6}
}
export function kitFields(d){
 const fields={...packChoices[d.pack]}
 for(const tag of d.tags)if(tagChoices[tag])fields[tag]=tagChoices[tag]
 return fields
}
export function eligible(p,perk){
 if(!perk)return false
 const n=perkRank(p,perk.name)
 if(n>=perk.count||p.level<perk.level+perk.step*n)return false
 if(isRobot(p)&&perk.req.includes('not a robot'))return false
 if(perk.name==='Cautious Nature'&&perkRank(p,'Daring Nature')||perk.name==='Daring Nature'&&perkRank(p,'Cautious Nature'))return false
 return Object.entries(perk.needs).every(([k,v])=>p[k]>=v)
}
export const powered=p=>!!p.frame?.wearing&&p.frame.charge>0
export function derived(p){
 const strength=powered(p)?11:p.S
 const robot=p.origin==='Mister Handy',small=p.traits?.includes('Small Frame')
 return {maxHP:p.E+p.L+p.level-1+p.E*perkRank(p,'Life Giver'),initiative:p.P+p.A,defense:p.A>=9?2:1,
  melee:(strength>=11?3:strength>=9?2:strength>=7?1:0)+Number(!!p.traits?.includes('Heavy Handed')),
  carry:p.origin==='Protectron'?225:robot?150:150+strength*(small?5:10)+25*perkRank(p,'Strong Back'),luck:p.L-Number(!!p.traits?.includes('Gifted'))}
}
export function validGroup(d,part,skills,perks){
 const s=buildSpec(d)
 if(part===0){
  if(!Object.hasOwn(origins,d.origin)||!d.name.trim()||d.name.length>30)return 'Choose an origin and a name of 1–30 characters.'
  if(d.origin==='Survivor'?(d.traits.length<1||d.traits.length>2):d.traits.length)return 'Choose one or two Survivor traits.'
  if(d.traits.some(k=>!traits.includes(k))||new Set(d.traits).size!==d.traits.length)return 'Check your traits.'
  if(d.traits.includes('Gifted')&&(d.gifts.length!==2||d.gifts[0]===d.gifts[1]||d.gifts.some(k=>!letters.includes(k))))return 'Pick two different Gifted attributes.'
 }
 if(part===1){
  for(const a of letters){
   const [lo,hi]=bounds(d.origin,a)
   if(!Number.isInteger(d[a])||d[a]<lo+Number(d.traits.includes('Gifted')&&d.gifts.includes(a))||d[a]>hi)return 'Check '+attributes[a]+' against your origin limits.'
  }
  const diff=s.total-letters.reduce((n,k)=>n+d[k],0)
  if(diff)return (diff>0?'Spend ':'Return ')+Math.abs(diff)+' SPECIAL points.'
 }
 if(part===2){
  if(d.tags.length!==s.tags||!d.tags.every(k=>Object.hasOwn(skills,k))||new Set(d.tags).size!==s.tags)return 'Select '+s.tags+' different tags.'
  if(d.origin==='Ghoul'&&!d.tags.includes('Survival'))return 'Ghouls must tag Survival.'
  if(d.origin==='Brotherhood of Steel'&&!d.tags.some(k=>['Repair','Science','Energy Weapons'].includes(k)))return 'Tag Repair, Science or Energy Weapons.'
  for(const k of Object.keys(skills))if(!Number.isInteger(d.ranks[k])||d.ranks[k]<(d.tags.includes(k)?2:0)||d.ranks[k]>3)return 'Check '+k+'. Starting ranks cannot exceed 3.'
  const diff=s.points+2*s.tags-total(d.ranks)
  if(diff)return (diff>0?'Spend ':'Return ')+Math.abs(diff)+' skill points.'
 }
 if(part===3){
  if(d.perks.length!==s.perks)return 'Choose '+s.perks+' starting perk'+(s.perks===2?'s.':'.')
  const p={...d,level:1,perks:[]}
  for(const name of d.perks){
   if(!eligible(p,perks.find(x=>x.name===name)))return 'Check the requirements for '+name+'.'
   p.perks.push(name)
  }
 }
 if(part===4){
  if(!origins[d.origin].packs.includes(d.pack))return 'Choose an equipment pack.'
  for(const [k,opts] of Object.entries(kitFields(d)))if(!opts.includes(d.picks[k]))return 'Choose '+k+' for your pack.'
  if(['Synth Infiltrator','Brute','Skirmisher','Settler','Trader','Wanderer'].includes(d.pack)&&(!d.trinket.trim()||d.trinket.length>60))return 'Enter a trinket of 1–60 characters.'
 }
 return ''
}
export function suggested(origin,skills,style='Scout'){
 const ids=Object.keys(skills)
 const d={origin,name:'',level:1,traits:origin==='Survivor'?['Heavy Handed','Small Frame']:[],gifts:['P','E'],pack:origins[origin].packs[0],trinket:trinkets[0],picks:{},perks:[],background:''}
 const a=style==='Medic'?[4,6,5,6,8,5,6]:style==='Bruiser'?[8,5,7,4,5,6,5]:[5,7,5,5,6,7,5]
 if(origin==='Super Mutant'){a[0]+=2;a[2]+=2;if(a[4]>6){a[0]+=a[4]-6;a[4]=6}}
 letters.forEach((k,i)=>d[k]=a[i])
 d.tags=style==='Medic'?['Medicine','Speech','Science']:style==='Bruiser'?['Melee Weapons','Big Guns','Athletics']:['Small Guns','Sneak','Lockpick']
 if(buildSpec(d).tags===4)d.tags.push(origin==='Ghoul'?'Survival':'Repair')
 d.ranks=Object.fromEntries(ids.map(k=>[k,d.tags.includes(k)?2:0]))
 const priority=[...d.tags,...ids.filter(k=>!d.tags.includes(k))]
 for(let n=0;n<9+d.I;n++)d.ranks[priority[n%priority.length]]++
 for(const [key,opts] of Object.entries(kitFields(d)))d.picks[key]=opts[0]
 return d
}
