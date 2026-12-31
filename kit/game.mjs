import {killKey} from './winter90.mjs'
import {react,chooseTarget,damageCover,saveBodies,closeRound} from './skirmish.mjs'
import {firingMods,locationCost,shotDistance} from './ui5/field-rules.mjs'
import {recordBattle} from './aftermath.mjs'
import {damageWound,beginScene,finishScene} from './conditions.mjs'
import {account,useMinor} from './referee.mjs'
import {advanceClock} from './world.mjs'
import {terrain,afterStrike,prepareStrike,opponent,endRound,companionTarget} from './tactics.mjs'
import {trauma} from './survival.mjs'
import {printed} from './encounters.mjs'
import {genderOf} from './ui5/identity.mjs'
import {stormTurn,endCold,resetOriginScene} from './winter-rules.mjs'
import {poolCosts,stormAim} from './ui5/frost.mjs'
import {aidRoll,combine} from './ui5/team.mjs'
import {randomInt} from 'node:crypto'
import {add,grantXP,sync} from './characters.mjs'
import {winterAttack} from './winter90.mjs'
import {actionCap,gun,info,vitals,xpAt,parts,locations,resistance,foes,attackProfile,difficulty,testTarget} from './ui4/items.mjs'
import {perkRank} from './ui4/creation.mjs'
export const stats='SPECIAL'.split('')
import {noteTactic} from './counter124.mjs'
export const skills={Athletics:'S',Barter:'C','Big Guns':'E','Energy Weapons':'P',Explosives:'P',Lockpick:'P',Medicine:'I','Melee Weapons':'S',Pilot:'P',Repair:'I',Science:'I','Small Guns':'A',Sneak:'A',Speech:'C',Survival:'E',Throwing:'A',Unarmed:'S'}
export const seats=['Seat1','Seat2']
export function check(ok,message='Invalid action'){if(!ok)throw Error(message)}
export function str(s,n=80){check(typeof s==='string'&&s.trim()&&s.length<=n,'Check the text length.');return s.trim()}
export function num(x,max,min=0){check(Number.isInteger(x)&&x>=min&&x<=max,'Expected '+min+' to '+max);return x}
const die=n=>randomInt(1,n+1)
export const max=p=>vitals(p).maxHP
export function sheet(p,prior={}){
 const out={gender:genderOf(p.gender??prior.gender),name:str(p.name,30),level:num(p.level,99,1),gear:str(p.gear,1600),weapon:str(p.weapon,40),damage:num(p.damage,20,1),ammo:num(p.ammo,9999),dr:num(p.dr,50),injuries:String(p.injuries||'').slice(0,200)}
 for(const a of stats)out[a]=num(p[a],15,1)
 out.hp=num(p.hp,max({...prior,...out}))
 out.ranks=Object.fromEntries(Object.keys(skills).map(k=>[k,num(p.ranks[k],6)]))
 check(Array.isArray(p.tags)&&p.tags.every(k=>Object.hasOwn(skills,k)))
 out.tags=[...new Set(p.tags)]
 if(prior.stock){
  if(prior.origin!=='Custom'){
   check(out.level===prior.level,'Level changes use the advancement panel.')
   if(prior.origin==='Super Mutant')check(Object.values(out.ranks).every(r=>r<=4),'Mutant skill cap is 4.')
  }
  if(prior.managed){
   const w=gun(prior)
   check(out.weapon===prior.weapon&&out.damage===prior.damage,'Equip or modify a weapon in Items.')
   if(w.ammo&&!w.thrown&&out.ammo!==prior.ammo){if(out.ammo)prior.stock[w.ammo]=out.ammo;else delete prior.stock[w.ammo]}
   else out.ammo=prior.ammo
  }
  if(out.level!==prior.level){prior.xp=xpAt(out.level);prior.advances=0}
 }
 return {...prior,...out}
}
function player(name,b){
 const special=b?[5,7,5,6,7,6,4]:[6,6,6,5,5,7,5]
 const tags=b?['Repair','Medicine','Speech']:['Small Guns','Sneak','Survival']
 const ranks=Object.fromEntries(Object.keys(skills).map(k=>[k,tags.includes(k)?3:1]))
 return sheet({name,...Object.fromEntries(stats.map((a,i)=>[a,special[i]])),level:1,hp:special[2]+special[6],ranks,tags,gear:b?'Tool kit\n2 stimpaks\n32 caps':'Canteen\n1 stimpak\n25 caps',weapon:b?'Pipe pistol':'10mm pistol',damage:b?3:4,ammo:b?24:16,dr:1})
}
export function log(g,who,text,kind='story',details){g.log.push({id:g.log.length+1,who,text,kind,details})}
const scenes={
 road:{text:'“If you can hear this, shut down Relay Nine. It’s calling them straight to us.”\n\nA second voice reads out your names. This one comes from a telephone dangling by its cord at the service gate. The gate is locked. Beyond the fence, something heavy drags a furrow through the dust.',options:[['Pick the gate','Lockpick',1,'tower','guard'],['Answer the phone',null,0,'phone'],['Slip through the wash','Sneak',1,'tower','guard']]},
 phone:{text:'Nell: Don’t hang up. I’m Nell, with the caravan below you.\n\nA second Nell says it half a second later. The first waits for the echo to finish.\n\nNell: That relay copies everything it hears. I can buzz you in. Give me one good reason to believe you’re real.',options:[['Talk Nell through it','Speech',1,'tower','guard'],['Trace the signal','Science',1,'tower','guard'],['Force the gate',null,0,'guard']]},
 guard:{text:'A security crawler unfolds from the sand. “VOICEPRINT ACCEPTED,” it says in your own voice. Its turret spins up. A yellow maintenance switch blinks under its chin.',options:[['Disable the crawler','Repair',2,'tower','fight'],['Open fire',null,0,'fight']]},
 fight:{text:'The crawler locks onto you. Use Attack on your turn. The relay is just behind it.'},
 tower:{text:'The tape at Relay Nine is mostly splices. A strip marked “Rescue beacon” rolls over the head. Three different voices finish the same sentence.\n\nScavengers following those calls are closing in on the caravan. A red lever cuts the power. The transmitter has enough reach to warn the whole valley.',options:[['Cut the power',null,0,'quiet'],['Broadcast a warning','Repair',2,'signal','echo']]},
 quiet:{text:'The reels coast to a stop. A loose end of tape slaps the cabinet twice, then hangs still. Down in the valley, a lantern blinks twice in reply. The caravan is safe.\n\nEnd of the short adventure. You can keep playing with Qwen.'},
 signal:{text:'One settlement answers, then two more. The last call comes all the way from the salt flats. By dawn the caravan has room for two more passengers and a job for anyone willing to find the other transmitters.\n\nEnd of the short adventure. You can keep playing with Qwen.'},
 echo:{text:'The amplifier burns out mid-sentence. The caravan slips away in the dark. Hours later, a distant tower starts broadcasting your unfinished warning.\n\nEnd of the short adventure. You can keep playing with Qwen.'}
}
export const choices=g=>g.pending||g.enemy||g.mode==='ai'||g.world&&g.world.place!=='relay'?[]:(scenes[g.scene]?.options||[]).map(o=>o[0])
// Offers use the same scene options as a direct guided choice. The server
// supplies both skills and both destinations regardless of the request body.
const supports={
 Lockpick:['Repair','Hold the latch clear'],Sneak:['Survival','Find cover in the wash'],
 Speech:['Science','Filter out the echo'],Science:['Repair','Ground the receiver'],
 Repair:['Science','Check the circuit']
}
const risks={
 'Pick the gate':'Open the gate quietly. A miss wakes the crawler.',
 'Answer the phone':'Hear the caller out before crossing.',
 'Slip through the wash':'Bypass the gate. A miss wakes the crawler.',
 'Talk Nell through it':'Win Nell’s trust. A miss wakes the crawler.',
 'Trace the signal':'Find a way past the gate. A miss wakes the crawler.',
 'Force the gate':'Face the security crawler.',
 'Disable the crawler':'Reach the tower. A miss starts combat.',
 'Open fire':'Start combat immediately.',
 'Cut the power':'Silence the relay without broadcasting a warning.',
 'Broadcast a warning':'Warn the valley. A miss burns out the amplifier.'
}
function nellHelps(g,label){
 const call=g.duo?.relay145
 return label==='Broadcast a warning'&&g.mode==='guide'&&!g.table?.adventure&&!g.world?.people?.Nell?.dead&&
  call?.kind==='trusted'&&!g.duo.amendments?.some(a=>a.entry===call.entry&&a.target==='Story')
}
export function guidedMoves(g){
 const labels=choices(g)
 if(!labels.length)return []
 return scenes[g.scene].options.map(([label,skill,diff])=>{
  const [help,task]=supports[skill]||[]
  const support=nellHelps(g,label)
  return {label,risk:(support?'Nell holds the channel open. ':'')+risks[label],skill,diff:support?1:diff,...(skill?{attr:skills[skill],help,task,helpAttr:skills[help]}:{})}
 })
}
export function fresh(){
 const g={players:{Seat1:player('Seat1',false),Seat2:player('Seat2',true)},ap:0,gm:2,scene:'road',mode:'guide',log:[],memory:'',pending:null,enemy:null}
 log(g,'Guide',scenes.road.text); return g
}
function scene(g,k,who){
 g.scene=k;log(g,'Guide',scenes[k].text)
 if(g.world&&['quiet','signal','echo'].includes(k)){
  grantXP(g,50,'Dead Air')
  g.world.quests['Dead Air']=({quiet:'Power cut',signal:'Warning sent',echo:'Amplifier lost'})[k]
  const text=({quiet:'Relay Nine has fallen silent. Lantern Camp reports a safe passage.',signal:'Three outposts received your warning. Nell is looking for the crew.',echo:'A second tower repeats a fragment of the lost warning.'})[k]
  g.world.radio.unshift({hour:g.world.hour,source:'107.9 FM',text})
  if(k!=='echo')g.world.factions.Lanterns.rep=Math.min(5,g.world.factions.Lanterns.rep+1)
 }
 if(k==='fight')combat(g,{name:'Security crawler',hp:7,defense:1,dr:1,damage:3},who)
}
export function combat(g,opposition,who,story='',npcOpening=false){
 if(g.world)beginScene(g)
 const list=Array.isArray(opposition)?opposition:[opposition]
 check(list.length>=1&&list.length<=5,'An encounter needs one to five opponents.')
 const team=list.map(e=>({...(e.kit==='Melee'?{kit:e.kit,weapon:typeof e.weapon==='string'?e.weapon.slice(0,32):'Melee'}:{}),...(e[printed]?{...e,sourcePage:e.page}:{}),name:str(e.name,40),hp:num(e.hp,e[printed]?200:100,1),maxHP:e.hp,defense:num(e.defense,3,1),dr:num(e.dr,e[printed]?15:10),damage:num(e.damage,e[printed]?15:10,1),initiative:num(e.initiative??10,40),kind:e.kind==='energy'?'energy':'physical'}))
 const order=[...(g.soloSeat?[g.soloSeat]:seats),...team.keys()],score=id=>Number.isInteger(id)?team[id].initiative:vitals(g.players[id]).initiative
 order.sort((a,b)=>score(b)-score(a))
 // The instigator takes the opening turn, then initiative resumes from the top.
 const first=seats.includes(who)&&g.players[who].hp&&!g.players[who].dying?.stable?who:null
 g.enemy={...team[0],others:team.slice(1),round:1,order,index:npcOpening?-2:-1,turn:first,opener:first}
 terrain(g,story)
 if(g.table?.adventure?.id==='winter'&&team.some(f=>f.profileId==='mariner'&&f.sourcePage===87)){
  g.gm+=2;log(g,'Table','Mutated Mariners · +2 GM AP for the group · Winter p. 87','event')
 }
 if(first)stormTurn(g,first)
 if(!first||!g.players[first].hp)advance(g)
}
export function migrateFight(g){
 const e=g.enemy
 if(e&&!e.order){
  const order=[e.turn,e.other,0]
  Object.assign(e,{others:[],maxHP:e.hp,initiative:10,round:1,order,index:0,kind:'physical'})
 }
 if(e)terrain(g)
}
import {solved} from './ui5/puzzle.mjs'
export function resolve(p,skill,attr,diff,extra,roll=die,rerolls=0){
 const target=testTarget(p,attr,skill),crit=p.tags.includes(skill)?Math.max(1,p.ranks[skill]):1
 const dice=Array.from({length:2+extra},()=>roll(20))
 const previous=[],indices=[]
 for(const i of dice.map((v,i)=>i).filter(i=>dice[i]>target).sort((a,b)=>dice[b]-dice[a]).slice(0,rerolls)){
  indices.push(i);previous.push(dice[i]);dice[i]=roll(20)
 }
 const hits=dice.reduce((n,d)=>n+(d<=crit?2:d<=target?1:0),0)
 return {dice,target,hits,...(previous.length?{previous,indices}:{}),comp:dice.filter(d=>d===20||d===19&&p.traits?.includes('Heavy Handed')&&['Unarmed','Melee Weapons'].includes(skill)).length,ok:hits>=diff,gain:Math.max(0,hits-diff)}
}
export function damage(count,dr,roll=die,called=''){
 const loc=called?0:roll(20),part=called||['head','torso','left arm','right arm','left leg','right leg'][[2,8,11,14,17,20].findIndex(i=>loc<=i)]
 const dice=Array.from({length:count},()=>roll(6)),effects=dice.filter(d=>d>4).length
 const raw=dice.reduce((s,d)=>s+[0,1,2,0,0,1,1][d],0)
 return {part,dice,effects,raw,total:Math.max(0,raw-dr)}
}
import {shellDamage,drain} from './motor102.mjs'
export function hit(g,who,target,count,w={},called='',options={}){
 const roll=options.roll||die
 const d=damage(count,0,roll,called),player=!!target.ranks
 if(options.half!=null){d.raw=options.half;d.dice=[];d.effects=0}
 if(options.fortune&&g.players[who]?.luck>0&&d.dice.some(x=>x===3||x===4)){
  let left=3;g.players[who].luck--
  d.dice=d.dice.map(x=>(x===3||x===4)&&left-->0?roll(6):x)
  d.raw=d.dice.reduce((s,x)=>s+[0,1,2,0,0,1,1][x],0);d.effects=d.dice.filter(x=>x>4).length
  log(g,who,'Miss Fortune · −1 Luck · rerolled '+Math.min(3,3-left)+' blank damage dice','event')
 }
 if(player)d.part=parts(target)[['head','torso','left arm','right arm','left leg','right leg'].indexOf(d.part)]
 const radiationDR=target.rad??(/ghoul|super mutant|protectron|sentry bot|assaultron|robot|synth|mister handy/i.test(target.name)?100:0)
 const armor=w.kind==='rad'?radiationDR:w.kind==='energy'?(target.energy??target.dr):target.dr
 const npcDR=target.bareHead&&d.part==='head'?0:armor-(target.lightTorso&&d.part==='torso'?1:0)
 const behind=player?g.enemy?.field?.positions[seats.find(s=>g.players[s]===target)]?.cover:target.cover
 const shield=behind&&!w.bypass&&!['head','optics','left arm','right arm','arm 1','arm 2'].includes(d.part)&&!options.ongoing
 const cover=shield?damage(g.enemy?.field?.coverDice||1,0,roll,'torso'):null
 if(cover&&d.raw>0)damageCover(g,1)
 const effective=w.dual&&!player?Math.min(npcDR,target.dr):npcDR
 const dr=Math.max(0,(player?resistance(target,d.part,w.kind):effective)+(cover?.raw||0)-(w.pierce||0)*d.effects)
 if(w.vicious)d.raw+=d.effects

 d.total=Math.max(0,d.raw-dr)
 const plate=player&&['physical','energy','rad'].includes(w.kind||'physical')&&shellDamage(target,d.part,d.total)
 if(plate){
  log(g,who,target.name+' · '+d.part+' armor −'+plate.loss+' HP · '+plate.hp+' left'+(plate.broken?' · broken':'')+' · wearer unharmed','roll',{dice:d.dice,label:'Damage · '+d.raw+' rolled − '+dr+' DR · '+d.effects+' effects'+(cover?' · Cover '+cover.raw:'')})
  d.armor=plate.loss;d.total=0
 }
 target.hp=Math.max(0,target.hp-d.total)
 if(player&&d.total>0)damageWound(g,target,d.part,roll)
 if(d.effects&&w.stun&&target.hp){target.stunned=true;log(g,'Combat',target.name+' · stunned for next turn','event')}
 if(d.effects&&w.persistent&&target.hp){target.ongoing={turns:d.effects,kind:w.kind,count,who};log(g,'Combat',target.name+' · persistent damage for '+d.effects+' turns','event')}
 const threshold=5+(player?perkRank(target,'Adamantium Skeleton'):0)
 const injured=d.total>=threshold||!target.hp
 if(injured&&!player&&target.hp){
  target.wounds??=[]
  if(!target.wounds.includes(d.part))target.wounds.push(d.part)
  if(d.part==='right arm'&&target.weapon&&target.weapon!=='Unarmed'){
   log(g,'Combat',target.name+' drops the '+target.weapon+' after a right arm injury.','event')
   target.dropped={weapon:target.weapon,rounds:target.rounds};target.weapon='Unarmed';target.kit='Melee';target.damage=2;target.rounds=0;target.kind='physical'
  }
 }
 if(injured&&player)trauma(target,d.part)
 if(injured&&player&&d.total>=threshold&&!target.hp)target.injuries=[target.injuries,d.part].filter(Boolean).join(', ')
 if(injured&&player&&d.part==='head'&&target.hp)target.stunned=true
 if(injured&&player)target.injuries=[target.injuries,d.part].filter(Boolean).join(', ').slice(-200)
 if(!plate)log(g,who,target.name+' takes '+d.total+' damage to the '+d.part+(injured?' · Injury':'')+' · '+target.hp+' HP left','roll',{dice:d.dice,label:'Damage · '+d.raw+' rolled − '+dr+' DR · '+d.effects+' effects'+(cover?' · Cover '+cover.dice.join(',')+' → '+cover.raw+' DR':'')})
 if(!player&&w.radioactive&&d.effects){
  const dose=Math.max(0,d.effects-radiationDR)
  target.hp=Math.max(0,target.hp-dose)
  log(g,who,target.name+' · '+dose+' additional radiation damage · '+target.hp+' HP left','event')
 }
 if(w.spread)for(let i=0;i<d.effects&&target.hp;i++)hit(g,who,target,0,{kind:w.kind},'',{roll,half:Math.floor(d.raw/2)})
 return d
}
function ongoing(g,t){
 const o=t.ongoing
 if(!o||!t.hp)return
 if(--o.turns<=0)delete t.ongoing
 hit(g,o.who,t,o.count,{kind:o.kind},'',{ongoing:true})
}
// All shots, including misses and one-use thrown weapons, debit the equipped stack.
function wearWeapon(p){
 const id=p.weapon
 if(!p.managed||id==='Unarmed'||!p.stock[id]||!info(id).damage||info(id).thrown||p.arms?.includes(id))return
 const wear=p.wear??={}
 wear[id]=Math.min(100,(wear[id]||0)+1)
 if(wear[id]===100&&!p.damaged?.includes(id))(p.damaged??=[]).push(id)
}
export function spendAmmo(p,n){
 const w=attackProfile(p)
 check(!w.melee&&Number.isSafeInteger(n)&&n>0&&p.ammo>=n,'Not enough ammo. Equip another weapon in Items.')
 wearWeapon(p)
 if(p.managed)add(p.stock,w.ammo,-n)
 p.ammo-=n
 return n+' × '+(w.ammo||'ammo')+' spent · '+p.ammo+' left'
}
export function recordCost(g,who,shots,harm,part){
 const p=g.players[who],changes=[]
 num(shots,9999);num(harm,250)
 check(shots||harm,'Enter shots fired or HP lost.')
 if(harm)check(p.hp&&parts(p).includes(part),'Choose a hit location for a conscious character.')
 if(shots)changes.push(spendAmmo(p,shots))
 const plate=harm&&shellDamage(p,part,harm)
 if(plate)changes.push(part+' armor −'+plate.loss+' HP'+(plate.broken?' · broken':''))
 if(harm&&!plate){
  const lost=Math.min(harm,p.hp)
  p.hp-=lost
  damageWound(g,p,part)
  const injured=harm>=5||!p.hp
  if(injured)trauma(p,part)
  if(injured&&harm>=5&&!p.hp)p.injuries=[p.injuries,part].filter(Boolean).join(', ')
  if(injured)p.injuries=[p.injuries,part].filter(Boolean).join(', ').slice(-200)
  changes.push('−'+lost+' HP · '+part+(injured?' injury':'')+' · '+p.hp+' HP left')
 }
 sync(p)
 log(g,who,'Recorded · '+changes.join(' / '),'event')
}
export function advance(g){
 const e=g.enemy,team=foes(e)
 if(e.turn){ongoing(g,g.players[e.turn])}
 if(team.every(t=>!t.hp)){
  if(g.world&&!e.field?.justFinished)advanceClock(g,6)
  const beaten=team.filter(t=>!t.departed)
  log(g,'Table',beaten.length?beaten.map(t=>t.name).join(', ')+' defeated.':'Opposition withdrew.','event')
  saveBodies(g,e,beaten)
  recordBattle(g,e,beaten.length?'victory':'opposition withdrew')
  g.enemy=null
  if(g.world){endCold(g);finishScene(g,true);resetOriginScene(g)}
  if(g.loot&&beaten.length){
   if(team.every(t=>t.sourcePage)){
    const xp=beaten.reduce((n,t)=>n+t.xp,0)
    grantXP(g,xp,'Adventure encounter')
    const a=g.table.adventure
    a.defeated??={}
    for(const t of beaten){
     const key=killKey(a,t.profileId)
     a.defeated[key]=(a.defeated[key]||0)+1
    }
    ;(a.receipts??=[]).push({index:a.index,label:'Combat',details:xp+' XP each',source:(a.id==='frequency'?'Quickstart ':a.id==='winter'?'Winter of Atom ':'Core ')+[...new Set(team.map(t=>t.page))].join(', ')})
   }else{
   grantXP(g,beaten.reduce((n,t)=>n+5*Math.ceil(t.maxHP/3),0),'Combat')
   add(g.loot,'Caps',beaten.length*5);add(g.loot,'Common scrap',beaten.length*2)
   log(g,'Table','Recovered '+beaten.length*5+' caps and '+beaten.length*2+' common scrap. See Items → Trade.','event')
   }
  }
  if(g.scene==='fight')scene(g,'tower')
  return
 }
 if(e.interrupt?.early===e.turn&&e.interrupt.resume){
  e.turn=e.interrupt.resume;e.interrupt.resume=null;e.second=false
  return
 }
 const ready=s=>(!g.soloSeat||s===g.soloSeat)&&g.players[s].hp&&!g.players[s].dying?.stable
 e.turn=null
 while(seats.some(ready)){
  if(++e.index>=e.order.length){
   e.index=0;e.round++
   closeRound(g);endRound(g)
   if(foes(e).every(t=>!t.hp)){e.field.justFinished=true;return advance(g)}
   if(!seats.some(ready))break
  }
  const id=e.index===-1?0:e.order[e.index]
  if(e.interrupt?.early===id){delete e.interrupt;continue}
  if(!Number.isInteger(id)){
   if(!ready(id)){
    const t=g.players[id]
    if(t.dying&&!t.hp&&!t.dying.stable){
     const wounds=t.injuries?t.injuries.split(', ').length:1
     const test=resolve(t,'Survival','E',wounds,0)
     test.comp=test.dice.filter(x=>x>=19).length;account(g,id,test)
     if(!test.ok)t.dying.critical=true
     log(g,id,'Survival D'+wounds+' · '+(test.ok?'Holding on':'Critical · needs aid'),'roll',{dice:test.dice,label:'Death save · no permanent death'})
    }
    continue
   }
   if(g.players[id].stunned){delete g.players[id].stunned;log(g,id,'Stunned · lost normal turn','event');ongoing(g,g.players[id]);continue}
   stormTurn(g,id)
   if(!g.players[id].hp)continue
   delete e.field.positions[id].prone
   e.turn=id;e.second=false;Object.assign(e.field.positions[id],{minor:false,minors:0,moved:false,quick:false})
   return
  }
  const foe=foes(e)[id]
  if(!foe.hp)continue
  react(g,foe)
  if(!foe.hp){if(foes(e).every(t=>!t.hp))return advance(g);continue}
  const alive=seats.filter(ready),seat=chooseTarget(g,foe,alive),t=g.players[seat]
  if(foe.stunned){delete foe.stunned;log(g,foe.name,'Stunned · lost normal turn','event');ongoing(g,foe);if(team.every(t=>!t.hp))return advance(g);continue}
  if(companionTarget(g,foe)){ongoing(g,foe);if(foes(e).every(t=>!t.hp))return advance(g);continue}
  const alternate=winterAttack(foe,shotDistance(e.field.positions[seat],foe))
  if(!opponent(g,foe,seat)){
   ongoing(g,foe)
   if(foes(e).every(t=>!t.hp))return advance(g)
   continue
  }
  const push=e.gmPush&&g.gm>0&&alive.length===2&&alive.every(s=>g.players[s].hp>Math.ceil(vitals(g.players[s]).maxHP/3))
  if(push){
   g.gm--;delete e.gmPush
   log(g,'GM',foe.name+' spends 1 GM AP for an extra attack die.','event')
  }
  const strike=alternate?{...foe,...alternate}:foe
  const r=resolve({A:(strike.target??10)-3,ranks:{Guns:3},tags:[]},'Guns','A',vitals(t).defense+Number(!!foe.suppressed)+stormAim(g,shotDistance(e.field.positions[seat],foe))+Number(shotDistance(e.field.positions[seat],foe)>=2&&foe.kit!=='Melee'),push?1:0)
  delete foe.suppressed
  g.gm+=r.gain
  if(r.comp){const ap=Math.min(r.comp,actionCap(g)-g.ap);g.ap+=ap;log(g,'Table','NPC complication · +'+ap+' party AP','event')}
  log(g,foe.name,(alternate?alternate.weapon+' · ':'')+'Attacks '+t.name+' · '+(r.ok?'Hit':'Miss')+' · +'+r.gain+' GM AP','roll',{dice:r.dice,label:'Target '+(strike.target??10)+' · '+r.comp+' complications'})
  if(r.ok){
   hit(g,foe.name,t,strike.damage,{...strike,bypass:foe.crossfire===seat})
   if(strike.fatigueHit){t.fatigue=(t.fatigue||0)+1;log(g,'Table',seat+' · Starving bite · +1 fatigue','event')}
  }
  delete foe.crossfire
  ongoing(g,foe);if(foes(e).every(t=>!t.hp))return advance(g)
 }
 log(g,'Table',g.soloSeat?'Down · radio for help or use aid.':'Both players are down. Resolve recovery in Stats or use aid.','event')
 recordBattle(g,e,'party down');drain(g)
 g.enemy=null;if(g.scene==='fight')g.scene='guard'
}
export function act(g,who,b){
 const p=g.players[who],e=g.enemy
 if(b.type==='say')return log(g,who,str(b.text,2000),'chat')
 if(b.type==='edit'){
  const next=sheet(b.player,p)
  check(!e||next.hp===p.hp&&next.ammo===p.ammo,'Use Combat for HP and ammunition during a fight.')
  if(next.hp)delete next.dying
  g.players[who]=next
  return log(g,who,'Updated character sheet.'+(p.hp!==next.hp?' HP '+p.hp+' → '+next.hp+'.':'')+(p.ammo!==next.ammo?' Ammo '+p.ammo+' → '+next.ammo+'.':''),'event')
 }
 if(b.type==='pool'){const k=b.pool;check(k==='ap'||k==='gm');g[k]=num(g[k]+num(b.delta,1,-1),k==='ap'?actionCap(g):999);return log(g,who,(k==='ap'?'Party':'GM')+' AP is now '+g[k]+'.','event')}
 if(b.type==='cancel'){check(who==='Seat1');g.pending=null;g.enemy=null;if(g.scene==='fight')g.scene='guard';return log(g,'Table','Current check or combat ended by host.','event')}
 if(b.type==='choose'){
 check(choices(g).includes(b.choice),'That scene has changed.')
 const [label,skill,base,yes,no]=scenes[g.scene].options.find(o=>o[0]===b.choice)
 const support=nellHelps(g,label),diff=support?1:base
 log(g,who,label,'chat')
 if(skill)g.pending={who,skill,attr:skills[skill],diff,yes,no,source:'Dustwave house rule',reason:'Guided scene · '+label+(support?' · Nell helps (D2 → D1)':''),...(support?{stakes:'Nell holds the channel open. Warn the valley or lose the amplifier.'}:{})}
 else scene(g,yes,who)
 return
 }
 if(b.type==='pass'){check(e&&(e.turn===who||who==='Seat1'));log(g,e.turn,'Passes this turn.','event');return advance(g)}
 check(b.type==='roll')
 const q=g.pending,attack=!!e
 check(!q||q.who===who,'Waiting for the other player.')
 check(!e||e.turn===who,'Wait for your turn.')
 const w=e?attackProfile(p):null,foe=e?foes(e)[num(b.target??0,e.others.length)]:null
 if(e)check(foe?.hp,'That target is already down.')
 const called=b.called??''
 check(called===''||attack&&locations.includes(called),'Choose a valid hit location.')
 const skill=e?w.skill:q?.skill??b.skill,attr=e?w.attr:q?.attr??b.attr,diff=e?prepareStrike(g,who,w,foe)+Number(!!e.second)+locationCost(p,w,called):q?.diff??num(b.diff,5)
 check(Number.isSafeInteger(diff)&&diff>=0,'Invalid test difficulty. Reload the table before rolling.')
 const burst=e?num(b.burst??0,w.rate):0
 const channel=num(b.channel??0,attack&&w?.melee&&p.origin==='Child of Atom'?p.radPoints||0:0)
 check(Object.hasOwn(skills,skill)&&stats.includes(attr))
 const extra=num(b.extra,3),cost=poolCosts(p,skill)[extra]
 const fast=p.traits?.includes('Fast Shot'),repeat=b.repeat===true,aim=b.aim===true
 check(!aim||attack&&!fast&&!e.second,'You cannot aim on this attack.')
 const repeatCost=fast&&!w?.melee?1:2
 if(repeat)check(e&&!e.second&&g.ap>=repeatCost,'Not enough AP or already on your second action.')
 if(attack)check(!p.damaged?.includes(p.weapon),'Weapon needs repair. Switch weapons first.')
 if(aim)useMinor(g,who,'Aim')
 if(repeat)check(g.ap>=repeatCost,'Reserve enough AP for both actions.')
 const luck=b.lucky===true
 if(luck)check(p.luck>0,'No Luck left.')
 check(cost<=g.ap-(repeat?repeatCost:0)||b.borrow===true,'Insufficient AP. Enable GM funding or use fewer dice.')
 const rules=attack?firingMods(p,w,foe,e.field.positions[who]):[]
 if(attack&&called==='torso'&&!locationCost(p,w,called))rules.push('Center Mass · no penalty')
 if(rules.length)log(g,who,rules.join(' / '),'event')
 let spent=''
 if(attack){
  check(p.hp,'Recover before attacking.')
  if(!w.melee)spent=spendAmmo(p,1+burst)
  else wearWeapon(p)
  noteTactic(g,foe,w,aim,burst,called)
  afterStrike(g,who,w)
  if(e.called)delete e.called[who]
 }
 if(luck)p.luck--
 if(repeat)g.ap-=repeatCost
 g.gm+=Math.max(0,cost-g.ap);g.ap=Math.max(0,g.ap-cost)
 const pocket=!luck&&q?.pocket&&attr==='A'&&skill==='Sneak'?Math.min(q.pocket,perkRank(p,'Pickpocket')):0
 const smooth=q?.opposed&&['Barter','Speech'].includes(skill)&&!!perkRank(p,'Smooth Talker')
 const infiltrate=skill==='Lockpick'&&perkRank(p,'Infiltrator')&&q&&!/disarm|disable|trap/i.test(q.stakes||'')
 const puzzle=q&&g.duo&&solved(q,g.duo.id,b.solution)
 let r=resolve(p,skill,luck?'L':attr,diff,extra,die,aim?1+(w.aim||0):Number(!!infiltrate)+Number(!!puzzle)+Number(!!smooth)+Number(pocket>=2))
 if(puzzle)log(g,who,'Puzzle solved · one free reroll available on this check.','event')
 if(smooth&&r.previous?.length)log(g,who,'Smooth Talker · Core 72 · rerolled one opposed miss.','event')
 if(infiltrate&&r.previous?.length)log(g,who,'Infiltrator · rerolled one miss.','event')
 if(b.reroll===true&&p.luck>0){
  const used=new Set(r.indices||[]),i=r.dice.findIndex((v,k)=>v>r.target&&!used.has(k))
  if(i>=0){
   const old=r.dice[i],faces=[...r.dice];faces[i]=die(20);p.luck--
   let k=0
   r={...resolve(p,skill,luck?'L':attr,diff,extra,()=>faces[k++]),previous:r.previous}
   log(g,who,'Miss Fortune · −1 Luck · '+old+' → '+faces[i],'event')
  }
 }
 if(pocket&&r.comp){r.comp--;log(g,who,'Pickpocket · first complication ignored.','event')}
 if(q?.assist){
  const a=q.assist
  r=combine(r,aidRoll(g.players[a.who],a,die(20)),diff)
  const h=r.assist
  log(g,a.who,'Assisted '+who+' · '+a.skill+' · '+(h.leadHits?'+'+h.counted+' successes':'No bonus · lead rolled no successes')+(h.complications?' · Complication':''),'roll',{dice:[h.face],label:a.attr+' + '+a.skill+' · Target '+h.target+' · Assistance'})
 }
 const gain=account(g,who,r,attack&&!w.melee)
 if(q?.opposed&&!r.ok){const earned=diff-r.hits;g.gm+=earned;log(g,q.opposed.opponent,'Opposed test · +'+earned+' GM AP','event')}
 if(!r.ok&&p.traits?.includes('Educated')&&!p.tags.includes(skill))g.gm++
 log(g,who,(attack?p.weapon+' → '+foe.name+(called?' · Called shot · '+called:''):skill)+' · '+(r.ok?'Success':'Failure')+' · '+r.hits+'/'+diff+' successes'+(gain?' · +'+gain+' AP':'')+(r.comp?' · '+r.comp+' complication(s)':'')+(spent?' · '+spent:''),'roll',{dice:r.dice,label:(luck?'Luck':attr)+' + '+skill+' · Target '+r.target+' · Difficulty '+diff+(r.previous?.length?' · '+(pocket>=2?'Pickpocket':infiltrate?'Infiltrator':'Aim')+' replaced '+r.previous.join(', '):'')})
 if(e){
  if(r.ok){
   const strike=hit(g,who,foe,w.damage+burst,w,called,{fortune:b.damageLuck===true})
   if(w.blast){
    for(const other of foes(e))if(other!==foe&&other.hp&&other.lane===foe.lane)hit(g,who,other,0,{...w,spread:false},'',{half:Math.floor(strike.raw/2)})
    damageCover(g,2)
   }
   if(w.breaking&&strike.effects&&foe.dr>0){foe.dr=Math.max(0,foe.dr-strike.effects);log(g,who,foe.name+' · physical DR reduced to '+foe.dr,'event')}
   if(channel){
    p.radPoints-=channel
    log(g,who,'Rad Sponge · spent '+channel+' · '+(2*channel)+' CD radioactive energy','event')
    hit(g,who,foe,channel*2,{kind:'energy',radioactive:true},strike.part)
   }
  }
  if(p.managed)sync(p)
  if(repeat&&foes(e).some(t=>t.hp)){
   e.second=true
   log(g,who,'Spent '+repeatCost+' AP for another attack at +1 difficulty.','event')
  }else{
   if(repeat)g.ap=Math.min(actionCap(g),g.ap+repeatCost)
   advance(g)
  }
 }
 if(q){g.pending=null;if(q.yes)scene(g,r.ok?q.yes:q.no,who);return {player:who,skill,attr:luck?'L':attr,difficulty:diff,success:r.ok,hits:r.hits,complications:r.comp,...(g.table?.adventure?.id==='starter'?{gain}:{}),source:q.source,reason:q.reason,modifier:q.modifier,stakes:q.stakes,...(r.assist?{assist:r.assist}:{})}}
}
export function gmReply(g,response,who){
 const text=str(response.story,5000)
 if(response.check){
 const {skill,difficulty,player,attr}=response.check
 check(Object.hasOwn(skills,skill),'Unknown skill from Qwen. Retry the GM turn.')
 g.pending={who:seats.includes(player)?player:who,skill,source:'Qwen judgment',reason:'The GM requested this test for the current situation.',attr:stats.includes(attr)?attr:skills[skill],diff:num(difficulty,5)}
 }else if(response.enemy)combat(g,response.enemy,who,text)
 if(typeof response.memory==='string'&&response.memory.trim())g.memory=response.memory.slice(0,2800)
 g.mode='ai';log(g,'Qwen',text)
}
