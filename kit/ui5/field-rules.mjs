import {perkRank} from './creation.mjs'

import {powerSuit,rush,vitals} from './items.mjs'
// Shared by the roll preview and the server. Explicitly tagged house adjustments.
export function sightPenalty(p,dim){
 return Number(!!dim&&!perkRank(p,'Night Person')&&!p.worn?.some(x=>/night vision/i.test(x)&&!p.damaged?.includes(x)))
}
export function locationCost(p,w,called){
 return Number(!!called&&called!=='Random'&&!(called==='torso'&&!w.melee&&perkRank(p,'Center Mass')))
}
export function firingMods(p,w,enemy,pos){
 const rules=[]
 const pierce=(label,n)=>{w.pierce=(w.pierce||0)+n;rules.push(label+' · +'+n+' Piercing')}
 const dice=(label,n)=>{w.damage+=n;rules.push(label+' · +'+n+' CD')}
 if(w.melee&&rush(p))rules.push('Adrenalin Rush · STR 10')
 if(w.melee&&pos?.hidden&&!powerSuit(p)&&perkRank(p,'Ninja'))dice('Ninja',2)
 if(!w.vicious&&perkRank(p,'Hunter')&&/\b(?:mole ?rat|yao guai|radstag|radroach|bloatfly|stingwing|bloodbug|mutant hound|brahmin|giant ant|deathclaw)s?\b/i.test(enemy.name)){
  w.vicious=true;rules.push('Hunter · Vicious')
 }
 if(w.lastCall&&p.hp*2<vitals(p).maxHP)dice('Last Call',1)
 if(w.ditchlight&&pos?.hidden&&enemy.cover){w.bypass=true;rules.push('Ditchlight · bypass cover')}
 if(perkRank(p,'Entomologist')&&/radroach|bloatfly|bloodbug|stingwing|giant ant|insect/i.test(enemy.name))pierce('Entomologist',1)
 if(perkRank(p,'Shotgun Surgeon')&&/shotgun/i.test(p.weapon))pierce('Shotgun Surgeon',1)
 if(perkRank(p,'Piercing Strike')&&(w.skill==='Unarmed'||w.melee&&/knife|blade|machete|axe|sword|saw/i.test(p.weapon)))pierce('Piercing Strike',1)
 if(w.skill==='Big Guns'&&perkRank(p,'Size Matters'))dice('Size Matters',perkRank(p,'Size Matters'))
 if(/flamer|molotov|incinerator/i.test(p.weapon)&&perkRank(p,'Pyromaniac'))dice('Pyromaniac',perkRank(p,'Pyromaniac'))
 if(w.blast&&perkRank(p,'Demolition Expert')){w.vicious=true;rules.push('Demolition Expert · Vicious')}
 if(pos?.flank&&pos.flank!==enemy.lane&&enemy.lane!=='Center'){w.bypass=true;rules.push('Crossfire · bypass cover')}
 return rules
}
export function shotDistance(pos,foe){return Math.min(3,Math.max(0,pos.range+(foe.offset||0)))}
export function shotBase(g,p,w,foe,pos,weather){
 const range=shotDistance(pos,foe)
 return Math.max(0,foe.defense+weather+(w.melee?0:Math.abs(range-w.range))+sightPenalty(p,g.enemy.field.dark)+Number(!!pos.suppressed)-Number(!!pos.hidden))
}
export const callout=(p,w,part)=>locationCost(p,w,part)?'Called +1':part==='torso'?'Center Mass · no penalty':'Random'
