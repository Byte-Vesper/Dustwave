// Host-only. Return only a current cue and receipts for things that already happened.
import {attackProfile,foes,testTarget,vitals} from './ui4/items.mjs'
import {shotDistance,shotBase} from './ui5/field-rules.mjs'
import {poolCosts,stormAim} from './ui5/frost.mjs'
import {chances,percent} from './ui5/team.mjs'

// These are voluntary conversation starters, never successful skill checks.
// Nothing here overrides a player's own biography or assumes a faction choice.
const voices={
 'Brotherhood of Steel':{
  theme:'Duty and people',
  direction:'Ask how they weigh field duty against the person in front of them. A uniform can reassure or worry someone. Never assume orders, allegiance or a cure.',
  lines:[
   'I introduce myself as Brotherhood and ask the doctor who needs help first.',
   'I tell the doctor I’m a field medic and ask what injuries to expect inside.',
   'I call for a pause so anyone wounded can get clear.',
   'I ask my partner whether to risk the panels or get everyone to cover.',
   'I ask the patient what she wants before anyone decides for her.',
   'I talk through how we can keep the wounded covered on the way out.',
   'I ask what she wants remembered about this place.',
   'I talk about the medics back in Diamond City and ask my partner what keeps them going.',
   'I ask if risking our lives for supplies is worth it to the people we’re helping.',
   'I ask how we would get an injured person back out this way.',
   'I ask whether my Brotherhood gear makes us too easy to spot.',
   'I ask a local which clinic treats people who arrive without caps.',
   'I ask Clements whose safety depends on keeping this quiet.',
   'I ask the caretaker what her duty to the people here requires.',
   'I ask my partner who would be put at risk if we used this technology.',
   'I ask who authorized this visit and whose safety they’re responsible for.',
   'I tell my partner where I draw the line between orders and helping people.'
  ]
 },
 'Vault Dweller':{
  theme:'Trust and control',
  direction:'Let lived vault experience shape an observation about access, privacy or trust. Distinguish this vault from home. Never grant a code, hidden fact or automatic success.',
  lines:[
   'I mention growing up behind a vault door and ask who let this one stand open.',
   'I ask where people leaving the vault would normally report an injury.',
   'I ask my partner how we can keep the route back to the door clear.',
   'I point out the two panels and ask which one my partner wants me to watch.',
   'I tell her I grew up in a vault too and ask what she misses about home.',
   'I ask whether anyone might still be waiting behind a sealed door.',
   'I ask who outside the vault she trusts with her words.',
   'I describe the sound of a vault at night and ask what my partner hears now.',
   'I ask if those chains look like a vault lockdown to my partner too.',
   'I ask where a maintenance crew would put an emergency exit.',
   'I ask my partner whether we should wait out the patrol like a lockdown.',
   'I ask a vendor where people from the vaults usually go for news.',
   'I ask Clements how I can pass on the message without betraying a confidence.',
   'I ask the caretaker how this place verifies visitors compared with my vault.',
   'I ask if the recording has an access log like the terminals back home.',
   'I ask the visitors who gave them access and what they want.',
   'I tell my partner who I would trust with the keys to what comes next.'
  ]
 }
}
const norm=text=>String(text??'').trim().replace(/[.!]+$/,'').toLowerCase()
const eligible=a=>a?.id==='starter'&&!a.done&&!(a.index===2&&a.record?.ambushOver)
export function originIdea(a,p){
 if(!eligible(a)||!Object.hasOwn(voices,p?.origin))return
 return voices[p.origin].lines[a.index]
}
export function isOriginMove(a,p,text){
 const idea=originIdea(a,p)
 return !!idea&&norm(text)===norm(idea)
}
export function roleOption(g,who){
 const a=g.table?.adventure,p=g.players[who],text=originIdea(a,p)
 if(!text||a.moments?.some(x=>x.index===a.index&&x.who===who))return
 return {text,theme:voices[p.origin].theme}
}
export function rememberRoles(g){
 const a=g.table.adventure,j=g.duo.job
 if(!j||!['actions','checks'].includes(j.reason))return
 for(const [who,p] of Object.entries(g.players)){
  const cue=roleOption(g,who)
  if(!cue||j.assist?.who===who||j.team?.who===who||!isOriginMove(a,p,j.actions?.[who]))continue
  ;(a.moments??=[]).push({index:a.index,who,origin:p.origin,round:g.duo.round,text:cue.text})
 }
}
export function originBrief(g){
 const a=g.table.adventure,j=g.duo.job
 return Object.entries(g.players).map(([who,p])=>{
  const voice=Object.hasOwn(voices,p.origin)?voices[p.origin]:null
  const asked=!!j&&j.assist?.who!==who&&j.team?.who!==who&&isOriginMove(a,p,j.actions?.[who])
  const earlier=a.moments?.findLast(x=>x.who===who&&x.origin===p.origin)
  return {who,origin:p.origin,expertise:p.tags,
   lens:voice?.direction||'Use only the recorded origin, background and tagged skills. No assumed loyalties.',
   ...(asked?{spoken:'Respond to this player’s actual question or statement in the scene. Ordinary conversation is free. An NPC can admit ignorance.'}:{}),
   ...(earlier?{previousPlayerWords:earlier.text}:{})}
 })
}

const tip=(title,text)=>({title,text})
const ranges=['Close','Medium','Long','Extreme']
function tactics(g,who,p,other){
 const e=g.enemy,t=g.players[other],pos=e.field?.positions?.[who]
 if(!pos)return
 if(!p.hp||p.dying)return tip('You’re down',other+' can check First aid when able. Watch your condition in Stats.')
 if(e.turn!==who)return tip('Watch initiative',e.turn+' acts now. Check Combatants & initiative for your place in the order. You can plan without spending AP.')
 const used=pos.minors??Number(!!pos.minor)
 const canMinor=used<2&&(!used||g.ap>0),move=canMinor&&!pos.moved&&!e.second
 const charge=used?'A second minor costs 1 AP.':'Your first minor is free.'
 const w=attackProfile(p),alive=foes(e).filter(x=>x.hp>0&&!x.departed)
 if(!e.second&&(t.dying||!t.hp||t.bleeding))return tip('Check '+other+' first','Open First aid to review emergency care before attacking. A major action can end your turn.')
 if(!alive.length)return tip('Check the field','Check remaining threats before spending ammo. Look for the combat report when the fight ends.')
 if(p.damaged?.includes(p.weapon)||!w.melee&&!p.ammo){
  const broken=p.damaged?.includes(p.weapon)
  return tip(broken?'Damaged weapon':'Out of ammo',canMinor?'Open Switch weapon to choose a usable sidearm or Unarmed. '+charge:'Check your other actions. Save a minor to switch weapons on your next turn.')
 }
 if(pos.screened||pos.suppressed&&move)return tip(pos.screened?'Line of sight blocked':'Under suppression',move?'Maneuver → Shift to another lane clears the obstruction and leaves cover. '+charge:'You can’t change lanes again this turn. Check available actions in Combat.')
 if(!e.second&&(p.bleeding||p.hp<=Math.ceil(vitals(p).maxHP/3)))return tip('Low health','Review First aid before risking another hit.'+(canMinor&&p.stock?.Stimpak?' You also have a Stimpak in Items.':''))
 const shots=alive.map(foe=>{
  const distance=shotDistance(pos,foe)
  return {foe,distance,diff:shotBase(g,p,w,foe,pos,stormAim(g,distance))+Number(!!e.second)}
 }).sort((a,b)=>w.melee?a.distance-b.distance:a.diff-b.diff)
 const {foe,distance,diff}=shots[0]
 if(w.melee&&distance)return tip('Out of reach',move&&pos.range>0?'Maneuver → Move closer. A melee strike needs Close range. '+charge:'Melee needs Close range. Plan to close the gap or change weapons when you have a minor.')
 if(e.second)return tip('Second attack',foe.name+' is at '+ranges[distance]+'. A follow-up costs +1 difficulty, already included in the attack preview.')
 if(e.field.hazardLive&&!pos.range&&!pos.cover)return tip('Hazard at Close','Review Isolate hazard before attacking.'+(move&&e.field.coverHP!==0?' Taking cover can also protect you.':''))
 if(move&&!pos.cover&&e.field.coverHP!==0&&!pos.hidden&&e.round===1)
  return tip('Take cover first','Maneuver → Take cover adds protection against gunfire. '+charge+' You can still attack afterward.')
 if(!w.melee&&p.ammo<=2)return tip('Make each shot count',p.ammo+' '+(w.ammo||'rounds')+' left. A miss still uses ammo. Leave extra rounds at zero or plan a weapon switch.')
 const step=distance>w.range&&pos.range>0?'Move closer':distance<w.range&&pos.range<3?'Fall back':''
 if(!w.melee&&move&&step&&!pos.cover&&!pos.hidden)
  return tip('Check your range',foe.name+' is at '+ranges[distance]+'. Your weapon favors '+ranges[w.range]+'. Maneuver → '+step+' can reduce the range penalty. '+charge)
 const info=foe.name+' · '+ranges[distance]+' · D'+diff+' before a called shot. '
 if(!p.traits?.includes('Fast Shot')&&canMinor&&!w.melee&&!w.thrown)
  return tip('Aim before firing',info+'Attack → Aim lets you reroll a miss. '+charge)
 return tip('Choose a target',info+(pos.cover?'Moving gives up cover. ':'')+'Compare the attack preview before spending party AP.')
}
function beforeRoll(g,who,q){
 if(q.who!==who)return tip(q.who+' rolls',q.assist?.who===who?'Your Assist die rolls automatically. Its successes count when the lead scores at least one.':'Wait for the lead. No need to repeat this test on your phone.')
 if(q.offer)return tip('Your choice','A miss can change the story without stopping it. Accepting the cost adds the stated complication and gives the GM 1 AP.')
 if(q.diff===0)return tip('Already enough','D0 needs no successes. Extra dice can still bring complications.')
 const p=g.players[who],h=q.assist,odds=chances(p,q.attr,q.skill,q.diff,h&&g.players[h.who],h)
 const fee=poolCosts(p,q.skill)[1]
 const target=testTarget(p,q.attr,q.skill)
 const base=percent(odds[0])+' on 2d20'+(h?' with '+h.who+' assisting':'')
 if(q.diff>1&&odds[1]>odds[0])return tip('Before rerolls',base+'. A third die raises that to '+percent(odds[1])+(fee?' for '+fee+' AP.':' for free.')+(fee>g.ap?' You would need GM funding.':''))
 return tip('Read the dice','Roll '+target+' or less on each die. '+(p.tags.includes(q.skill)&&p.ranks[q.skill]>1?'Your tagged '+q.skill+' scores two on 1–'+p.ranks[q.skill]+'.':'A 1 scores two successes.')+' A complication can happen even on success.')
}
export function coaching(g,who){
 const a=g.table?.adventure,p=g.players[who]
 if(a?.id!=='starter'||a.done||!p||g.duo.job)return
 const other=who==='Seat1'?'Seat2':'Seat1'
 if(g.enemy)return tactics(g,who,p,other)
 if(g.pending)return beforeRoll(g,who,g.pending)
 if(g.duo.plans[who])return
 const last=a.practice?.findLast(r=>r.round===g.duo.round-1&&(r.player===who||r.helper===who))
 if(last){
  const miss=last.difficulty-last.hits
  if(last.cost)return tip('Success at a cost','The test succeeded despite the shortfall. The cost includes 1 GM AP. Play out the agreed consequence once.')
  if(!last.success){
   const reason=last.helper&&!last.leadHits?'The lead rolled zero successes, so the Assist die couldn’t count.':
    !last.helper&&miss===1?'One more success would have done it. On a shared test, try Assist before buying a die.':
    'Before another hard test, compare the dice pools and your party AP.'
   return tip(last.skill+' · short by '+miss,reason+' Follow the new situation instead of rerolling.')
  }
  if(last.complications)return tip('Success with a complication','The complication stands, and so does your success. Check the log for the cost before adjusting anything.')
  if(last.gain>0)return tip('Banked '+last.gain+' party AP','Surplus successes helped both of you. You can spend the AP on a later check or save it for combat.')
  if(last.hits>last.difficulty&&last.gain===0)return tip('No AP banked','A full party pool or fatigue can absorb surplus successes. Check Party and Stats before the next test.')
  if(last.counted>0&&last.leadHits<last.difficulty)return tip('Teamwork made the difference',last.helper+' helped the lead reach D'+last.difficulty+' on '+last.skill+'. The Assist die cost no AP.')
  if(last.helper&&!last.counted)return tip('Every die counts','The lead cleared D'+last.difficulty+' on their own. The Assist die added no successes this time and cost no AP.')
  return tip('Right on target','You met D'+last.difficulty+' on '+last.skill+'. Only successes beyond the difficulty can add party AP.')
 }
 if(p.advances>0)return tip('Level up available','Open Stats → Level up to improve a skill and choose a perk. Your partner makes their own choices.')
 const b=g.duo.battles?.at(-1)
 if(b&&b.round===g.duo.round-1&&b.place?.startsWith('starter:'))
  return tip('After the fight','Check HP and ammunition before moving on. Use Combat to review any unsearched bodies. A search puts finds into shared loot.')
 if(a.index===0&&g.duo.round===a.entered&&roleOption(g,who))return tip('Play your part','Your origin idea is optional. Edit it or write your own. Only Ready sends it.')
}

export function graduation(g,scenes,quests){
 const a=g.table.adventure
 if(a?.id!=='starter'||!a.done)return
 const checks=a.practice||[],battles=(g.duo.battles||[]).filter(f=>f.place?.startsWith('starter:'))
 const people=Object.entries(g.players).map(([who,p])=>{
  const own=checks.filter(t=>t.player===who),help=checks.filter(t=>t.helper===who)
  return {who,origin:p.origin,level:p.level,led:own.length,passed:own.filter(t=>t.success).length,
   skills:[...new Set(own.map(t=>t.skill))],assists:help.length,counted:help.reduce((n,t)=>n+(t.counted||0),0),
   words:a.moments?.findLast(m=>m.who===who)?.text}
 })
 const chapters=quests.map((name,i)=>{
  const group=scenes.filter(s=>s.act===i+1)
  return {name,count:group.length,topics:group.map(s=>s.topic)}
 })
 return {chapters,people,lessons:scenes.length,ending:a.outcomes?.find(o=>o.index===scenes.length-1)?.evidence,
  checks:checks.length,banked:checks.reduce((n,t)=>n+(t.gain||0),0),costs:checks.filter(t=>t.cost).length,
  fights:battles.length,victories:battles.filter(f=>f.outcome==='victory').length}
}