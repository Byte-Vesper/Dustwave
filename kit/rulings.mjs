import {checks as winterChecks,chapterKey} from './winter90.mjs'
import {perkRank} from './ui4/creation.mjs'
import {freeLook} from './interior.mjs'
import {steps,patientCheck,routine,taskQuestion,sceneModifiers} from './actions.mjs'
import {sites} from './ui4/workshop.mjs'
import {calendar} from './ui4/valley.mjs'
import {packIntent,waterRisk} from './ui5/pack.mjs'
import {guide} from './adventures.mjs'
export const supplyIntent=t=>!/\b(?:locker|chest|crate|cabinet|toolbox|footlocker|safe|trunk)\b/i.test(t)&&!packIntent(t)&&!waterRisk(t)&&/\b(?:scavenge|forage|(?:search|look|rummage|sweep|comb|check|inspect|scan)(?: .{1,55})? for (?:useful |more |medical )?(?:parts|supplies|loot|food|water|ammo|medicine))\b/i.test(t||'')
export function supplyRun(g){
 const j=g.duo?.job
 if(g.table?.adventure||j?.reason!=='checks'||!sites[g.world?.place])return
 return j.results?.find(r=>r.skill==='Survival'&&supplyIntent(j.actions?.[r.player]))
}
export const searched=g=>g.world.searched[g.world.place]===calendar(g.world).day
import {skills,stats,seats} from './game.mjs'

// Common risky actions get a ruling even if the narrator would skip straight to success.
// These defaults are house rulings. Published scene tests take precedence.
const rules=[
 [/\b(?:disarm|defuse|disable|bypass|cut)\b.{0,35}\b(?:bomb|mine|trap|charge|tripwire|detonator)s?\b/,'Explosives','P',2,'Disarm it safely or risk setting it off.'],
 [/\b(?:avoid|evade|dodge|leap over|duck under)\b.{0,26}\b(?:trap|beam|debris|tripwire|blade|fire|blast)s?\b/,'Athletics','A',2,'Get clear in time or be caught in its path.'],
 [/\b(?:check|look|search|scan|watch|inspect|test|sweep)\b.{0,38}\b(?:traps?|mines?|tripwires?|ambush|threats?|hazards?|hidden|tracks?|clues?|footprints?)\b/,'Survival','P',1,'Spot the danger or trail before moving on, or miss the warning signs.'],
 [/\b(?:lockpick|pick (?:the |a |that )?(?:locked |rusty )?(?:lock|door|gate|safe|padlock|handcuffs?)|crack (?:the |a )?safe|jimmy|bypass (?:the )?lock)\b/,'Lockpick','P',2,'Open it cleanly or leave it locked and lose time.'],
 [/\b(?:hack|decrypt|reprogram|decode|override|bypass|trace|triangulate)\b.{0,50}\b(?:computer|robot|turret|terminal|code|signal|frequency|transmission|security|password|system|network|controls?|broadcast|data)\b/,'Science','I',2,'Get useful access or risk losing the connection.'],
 [/\b(?:sneak|creep|pickpocket|steal|undetected|unseen|unnoticed|stealthily|hide from|slip past|set (?:up )?(?:an? )?ambush|close.range ambush|lie in wait)\b/,'Sneak','A',1,'Get into position quietly or give away your presence.'],
 [/\b(?:negotiate|haggle|barter|bargain|talk .{0,15}price down|better price|more caps|raise the reward)\b/,'Barter','C',1,'Win a better deal or have the seller hold firm.'],
 [/\b(?:persuade|convince|intimidate|bluff|deceive|lie to|distract|stall|keep talking|talk .{1,35} (?:down|into|out of)|calm .{1,25} down|buy (?:us |some )?time|talk my way|talk our way)\b/,'Speech','C',1,'Get them to listen or lose your opening.'],
 [/\b(?:stabili[sz](?:e|es|ing|ation)|(?:do|give|use|apply|attempt) first aid|diagnose|suture|bandage|perform first aid|perform surgery|patch (?:up |.{1,20} up)|(?:inspect|check|treat|dress|tend|examine|clean)\b.{0,35}\b(?:wounds?|injur\w*|bleeding|burns?|infection|pulse))\b/,'Medicine','I',1,'Identify or control the injury before it worsens.'],
 [/\b(?:repair(?! (?:kit|shop|manual|tools))|rewire|hotwire|jury.rig|reroute|sabotage|fix(?! (?:my hair|a drink|my hat))|splice|short.circuit|disable|disconnect|(?:cut|pull|remove|sever)\b.{0,26}\b(?:wires?|cables?|leads?))\b/,'Repair','I',1,'Make the change safely or risk a malfunction.'],
 [/\b(?:force|pry|kick|bash|break|wrench|shove)\b.{0,30}\b(?:open|down|door|gate|barricade|bars|shut|grate|chains?)\b|\b(?:scale|climb|jump across|leap across)\b.{0,28}\b(?:wall|tower|roof|fence|gap|chasm|cliff|shaft|mast)\b/,'Athletics','S',2,'Get past the obstacle or give up time and position.'],
 [/\b(?:scavenge|forage|hunt for|track down|follow (?:the )?(?:trail|tracks|footprints)|(?:scan|sweep|look around|search|check|inspect|comb|rummage through) (?:.{1,55} )?for (?:useful |more |medical )?(?:equipment|parts|food|water|supplies|loot|ammo|medicine))\b/,'Survival','P',1,'Find a useful lead or spend time searching in vain.'],
 [/\b(?:pilot|land|fly|maneuver)\b.{0,30}\b(?:vertibird|plane|truck|vehicle|aircraft)\b/,'Pilot','P',2,'Keep control or risk a rough landing.']
]
const fixed={}
function intent(raw){
 return String(raw||'').toLowerCase().replace(/[’]/g,"'").split(/[.!?;\n]|\b(?:but|instead)\b/).filter(x=>!/\b(?:do not|don't|doesn't|won't|not going to|avoid trying|decide against|if we|if i|maybe|whether|should we|can you|could you|ask .{0,25} to|tell .{0,25} to|without trying|rather than|refuse to)\b/.test(x)).join(' ').trim()
}
export function quietTheft(raw){
 const t=intent(raw)
 if(/[?!"“”]|\b(?:if|unless|might|would|could|not|never|without|ask|tell|pretend|plan to|refuse|dead|corpse|body|dropped|discarded|own)\b/i.test(raw))return
 const m=t.match(/^(?:i )?(?:(?:quietly|silently|stealthily|carefully) )?(?:(?:approach|creep up on|sneak up on|move behind|slip behind) [^,;]{1,60}?(?: and | then |, ))?(?:take|lift|steal|swipe|pickpocket|pocket) (?:his|her|their|the (?:sleeping )?[a-z]+['’]s) ([a-z0-9 .-]{2,45})$/)
 if(!m||!(/\b(?:quietly|silently|stealthily|sleeping|sneak|creep|steal|swipe|pickpocket|unnoticed)\b/.test(t))||/\b(?:and|or|then|to|with|from)\b/.test(m[1]))return
 return m[1].trim()
}
export function ruling(raw,adventure){
 if(packIntent(raw)||taskQuestion(raw))return
 const t=intent(waterRisk(raw)?String(raw).replace(/\bwhether\b/ig,'if'):raw).replace(/^(?:hold position|wait|stand by|sit still|step back)[, ]+(?:and |then |but )+/,'')
 if(!t||/^(?:pass this turn|wait|stand by|hold position|step back|sit still|yield|let .+ (?:handle|do|figure))\b/.test(t))return
 const published=adventure&&!adventure.done&&!adventure.hub?[...(adventure.id==='winter'?winterChecks[chapterKey(adventure)]||[]:[]),...(fixed[adventure.id+'-'+chapterKey(adventure)]||[])]:null
 const printed=published?.find(([re])=>re.test(t))
 if(!printed&&waterRisk(raw)&&/\b(?:check|test|inspect|analy[sz]e|determine|see|assess|identify|examine|figure out|tell|find out|verify|evaluate)\b/i.test(raw)){
  return {skill:'Science',attr:'I',difficulty:1,source:'Dustwave house rule',reason:'The safety of unfamiliar water is uncertain.',stakes:'Identify contamination before anyone drinks. This test does not consume water.'}
 }
 const taken=!printed&&quietTheft(raw)
 if(taken)return {skill:'Sneak',attr:'A',difficulty:2,source:'Dustwave house rule',reason:'Taking a carried item unnoticed.',stakes:'Take the '+taken+' unnoticed or risk alerting the owner. The pickup must be confirmed.'}
 const match=printed||rules.find(([re])=>re.test(t))
 if(!match)return
 const [pattern,skill,attr,difficulty,stakes,page]=match
 const trigger=t.match(pattern)[0].slice(0,90)
 return {skill,attr,difficulty,stakes,...(page?{page}:{}),source:printed?'Published adventure':'Dustwave house rule',reason:printed?'This scene has a published test.':'The words “'+trigger+'” triggered this check.'}
}
import {busTest} from './bus130.mjs'
import {starterTest,freeStarterMove} from './starter131.mjs'
export function situate(g,who,raw){
 if(freeStarterMove(g.table?.adventure,raw,g.players[who]))return
 const q=starterTest(g,who,raw)||busTest(g,raw)||baseRuling(g,who,raw)
 if(!q)return
 const check=sceneModifiers(g,who,raw,q)
 if(check.skill==='Sneak'&&check.attr==='A'&&q.source!=='Published adventure'&&quietTheft(raw)){
  const rank=perkRank(g.players[who],'Pickpocket')
  if(rank){
   check.pocket=rank
   if(rank>=3)check.difficulty=Math.max(0,check.difficulty-1)
   check.modifier=[check.modifier,'Pickpocket · ignore first complication',rank>=2?'reroll one miss':'',rank>=3?'D−1':''].filter(Boolean).join(' · ')
  }
 }
 return check
}
function baseRuling(g,who,raw){
 const supply=steps(g,who,raw)
 if(supply.length)return patientCheck(g,who,supply)
 if(routine(raw))return
 const a=g.table?.adventure,q=ruling(raw,a)
 if(!q||q.source!=='Published adventure'&&freeLook(g,raw))return
 if(a)return q.source==='Published adventure'?{...q,reason:q.page?'Winter of Atom p. '+q.page:guide(g).source+' · '+guide(g).title}:q
 const t=intent(raw),p=g.players[who],w=g.world
 if(q.skill==='Survival'&&/\b(?:locker|chest|crate|cabinet|toolbox|footlocker|safe|trunk)\b/.test(t))return {...q,stakes:'Discover hidden contents or leave the container unexplored.',reason:'Focused container search. No area-wide salvage roll.'}
 if(q.skill==='Survival'&&supplyIntent(t)&&sites[w.place]){
  q.source='Core p. 196 · Scavenging'
  const site=sites[w.place],prior=w.exhaustion?.[w.place]||0
  q.reason='Searching a location for new loot uses PER + Survival. Dustwave rates this site D'+site.degree+(prior?' with +'+prior+' for earlier searches (maximum D3)':'')+'.'
  if(searched(g))return {...q,difficulty:0,reason:'Dustwave limits each site to one successful search per day.',stakes:'Already scavenged today. No new loot on this search.'}
  q.difficulty=Math.min(3,sites[w.place].degree+(w.exhaustion?.[w.place]||0))
  q.stakes='Search for supplies. Finds go to shared loot on success.'
 }
 const gear=Object.keys(p.stock||{}).filter(k=>p.stock[k]>0&&t.includes(k.toLowerCase()))
 const equipped=gear.find(k=>({Lockpick:/bobby pin|lockpick/i,Repair:/tool kit|multitool|repair kit/i,Medicine:/doctor.s bag|first aid kit/i,Science:/multimeter|science kit/i,Survival:/binocular|flashlight/i}[q.skill])?.test(k))
 const prep=({Sneak:/time .*patrol|wait for .* to pass|cover of (?:darkness|noise)|mask .*footsteps/,Science:/isolate .*circuit|disconnect .*power first|read .*schematic/,Repair:/cut .*power first|shut off .*power|label .*wires first/,Speech:/show .*proof|play .*recording|present .*evidence/,Athletics:/anchor .*rope|tie .*rope/}[q.skill])?.test(t)
 const exposed=/outside|outdoors|across the (?:road|flats|wash)|ridge|rooftop|cliff|open ground/.test(t)
 const storm=exposed&&['Dust storm','Rad storm'].includes(w.weather)&&['Survival','Athletics','Repair','Pilot'].includes(q.skill)
 const delta=Number(storm)-Number(!!(equipped||prep))
 const difficulty=Math.min(5,Math.max(0,q.difficulty+delta))
 const why=[storm&&w.weather+' outdoors +1',equipped?equipped+' −1':prep?'Preparation −1':''].filter(Boolean).join(' · ')
 return {...q,difficulty,...(why?{modifier:why}:{})}
}
export function costFor(q){
 return {Sneak:'You avoid detection now, but leave a trail someone can follow.',Lockpick:'The lock opens, but the mechanism jams open.',Speech:'They agree, but expect a favor in return.',Barter:'They agree to the price, but close the deal to further bargaining.',Repair:'It works for now, but the fix is temporary.',Science:'You get access, but the system logs your intrusion.',Athletics:'You manage it, but the noise gives away your position.',Survival:'You find the lead, but leave evidence of your search.'}[q.skill]
}
export function meaningful(s){
 return typeof s==='string'&&s.trim().length>=8&&/\b(?:risk\w*|miss\w*|lose|lost|costs?|fall\w*|injur\w*|alert\w*|wast\w*|fail\w*|delay\w*|trigger\w*|expos\w*|break\w*|damage\w*|spot\w*|harm\w*|wound\w*|noticed|caught|alarm\w*|jam\w*|lock\w*|detect\w*|time|or|otherwise|unless)\b/i.test(s)&&!/^((a |the )?(risk|failure|test|skill check|roll)[.! ]*)+$/i.test(s.trim())
}
export function testGate(g,turn,proposal=[]){
 if(turn?.reason!=='actions'||!turn.actions)return
 const checks=[]
 for(const player of seats){
  if(turn.team?.who===player||turn.assist?.who===player||packIntent(turn.actions[player]))continue
  const text=turn.sequences?.[player]?.focus??turn.actions[player]
  if(!text)continue
  const t=intent(text).replace(/^(?:hold position|wait|stand by|sit still|step back)[, ]+(?:and |then |but )+/,'')
  if(!t||!g.players[player].hp||/^(?:pass this turn|wait|hold position|sit still|yield|step back)\b/.test(t))continue
  if(/\b(?:attack|shoot|fire (?:my|at|on|the)|stab|strike|hit|punch|blast)\b/.test(t)&&!/\b(?:lock|locket|padlock|switch|warning shot|cable|door|target practice|check|inspect)\b/.test(t))return
  if(freeStarterMove(g.table?.adventure,text,g.players[player]))continue
  let q=situate(g,player,text)
  if(!q&&!routine(text)&&!freeLook(g,text)&&!steps(g,player,text).length&&Array.isArray(proposal)){
   const a=proposal.find(x=>x?.player===player)
   if(a&&Object.hasOwn(skills,a.skill)&&Number.isInteger(a.difficulty)&&a.difficulty>=0&&a.difficulty<=5&&typeof a.stakes==='string'&&a.stakes.trim().length>=8&&meaningful(a.stakes))
    q={source:'Qwen judgment',reason:'The GM proposed this test for the current situation.',skill:a.skill,attr:stats.includes(a.attr)?a.attr:skills[a.skill],difficulty:a.difficulty,stakes:a.stakes.trim().slice(0,160)}
  }
  if(q)checks.push({player,...(q.source==='Qwen judgment'?sceneModifiers(g,player,text,q):q)})
 }
 if(!checks.length)return
 return {gate:true,checks,story:checks.map(c=>c.player+' · '+c.attr+' + '+c.skill+' · Difficulty '+c.difficulty+'\n'+c.stakes).join('\n\n')}
}
export const voice=`Run a grounded Fallout tabletop story in the voice of a GM speaking to two friends. Stay with the last physical scene and the two declared actions. Preserve who is standing where, which doors opened, what was said, and what broke. The latest public scene and actual dice outrank old summaries. Never rewind an action, move someone without their choice or invent a third location. Advance one concrete consequence per turn. Give both people a visible effect or explain the obstacle. Use 55–110 words in two or three short paragraphs. End on one actionable decision, not a recap. Keep options different, immediate and possible.
Use the contrast of optimistic pre-War consumer culture with people improvising to survive. A corroded RobCo service panel, a vendor's warranty, or an NPC arguing over who pays for a fuse can do more than a lore dump. Use at most one such detail when natural. Make factions and technology behave consistently with Fallout. Give NPCs plain dialogue, practical motives, debts and a little dry humor. Avoid repeated body horror, supernatural machinery, mysterious voices, vague ominous slogans, fake choices and new conspiracies. Ground strange things already present in plausible wasteland science. No meta commentary, genre labels or invented player dialogue.
If turn.assist is set, that player helps the other instead of acting separately. Only test the lead. On resolution the reported hits and complications already include the helper. Describe the contribution without inventing another attempt. On a checks turn, turn.actions and turn.results are binding. Resolve each named result immediately. Success achieves the intent. Failure changes the situation and leaves a different path. Complications add a cost without erasing success. Never repeat a roll or demand another test on this turn. Do not describe a failed action as accomplished. On a new action with real uncertainty and a meaningful consequence, request checks before any outcome. Ordinary talk, moving safely, using a carried consumable, waiting and obvious clues are free.`

