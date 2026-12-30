// Stop before adjudicating a contested attack. Intent and suggested shots are
// public. Only roll actions spend ammunition, decide hits or inflict wounds.
import {seats} from './game.mjs'
import {bindEncounter} from './encounters.mjs'
export const opening=Symbol('server combat opening')
const hostile=/\b(?:Cutters? brute|raider boss|super mutant|feral ghoul|mole rat|brute|outrider|raider|Cutter|bandit|gunner|guard|sniper|assailant|attacker|soldier|sentry|synth|protectron|robot|drone|turret|ghoul|hound|deathclaw|radroach|radscorpion|mutant|enemy|hostile|creature|beast|scavenger|replica|glowing one|crawler)s?\b/i
const verb=/\b(?:open fire|return fire|fire (?:my |the |a |at |on |into )|shoot|attack|stab|slash|swing (?:at |my |the )|strike|punch|blast|charge at|throw (?:a |my |the )?(?:grenade|knife) at)\b/i
const conditional=/\b(?:if|unless|when|once|until|in case|should|would|could|might|can we|can i|how to|ready to|prepare to|pretend to|threaten to|wait to|plan to|refuse to|do not|don['’]?t|won['’]?t|avoid|without|never|not|stop|tell|ask|warn|convince|discuss|hear|watch (?:him|her|them)|practice|warning shot|test shot|hold (?:my |our |your )?fire|cease fire)\b/i
const object=/^(?:(?:at|on|into|through|off|out|up|a|an|the|that|this|my|his|her|their|rusty|old|broken|jammed|nearby|red|hanging|padlocked|locked|radio|security|service|control|power|metal|wooden) )*(?:lock|padlock|cable|chain|wire|pipe|door|hinge|generator|ceiling|floor|air|wall|ground|light|panel|switch|console|terminal|bottle|target|can|sign|rock|rope|window|signal|flare|warning|camera|line|alarm|system|engine|computer|torch|match|deal|conversation|campfire|firing range|practice|range|bargain|question|pose|idea|corpse|body|dead)\b/i
export function attackIntent(raw,scene=''){
 const s=String(raw||'').trim().replace(/\s+/g,' ')
 if(!s||/^assist\b/i.test(s)||/\?|["“”]/.test(s)||conditional.test(s))return
 const m=verb.exec(s)
 if(!m||/\b(?:an|the|their|his|her|its|incoming|enemy|under|from|of|for|against|any|previous|last|next|possible|another|to avoid) $/i.test(s.slice(0,m.index)))return
 const target=s.slice(m.index).replace(/^(?:open fire|return fire|fire|shoot|attack|stab|slash|swing|strike|punch|blast|charge|throw)\b/i,'').trim()
 const end=target.split(/[.,;!?]|\b(?:while|then|and|before|after|but)\b/i)[0].trim()
 if(object.test(end)||/\b(?:warning shot|over (?:his|her|their) head|into the air|past (?:him|her|them)|off a (?:flare|signal)|fire up|shoot (?:a |the )?look|line of fire|under fire)\b/i.test(s))return
 if(/^fire (?:a |the |my )?(?:flare|signal|warning shot|engine|reactor|generator|furnace|boiler)\b/i.test(s.slice(m.index)))return
 if(!end&&!hostile.test(scene)&&!/^return fire/i.test(s.slice(m.index)))return
 const bare=end.replace(/^(?:my |the |a )?(?:laser |pipe |hunting )?(?:pistol|rifle|shotgun|gun|weapon|knife|machete|fist|sword) (?:at|into|on) /i,'')
 if(object.test(bare))return
 const named=bare.match(hostile)?.[0]
 const label=bare.match(/^(?:(?:at|on|into) )?(?:the )?([A-Z][a-z]{2,20})\b/)?.[1]
 const body=target.match(/\b(?:(left|right)[ -])?(head|skull|face|torso|chest|arm|hand|leg|knee)\b/i)
 const part=body?.[2].toLowerCase()
 const called=part?(/head|skull|face/.test(part)?'head':/chest|torso/.test(part)?'torso':(body[1]?.toLowerCase()||'right')+(/arm|hand/.test(part)?' arm':' leg')):''
 return {name:named||label,called}
}
const title=s=>s.replace(/\b[a-z]/g,x=>x.toUpperCase()).slice(0,40)
function foeFor(name,scene,limits){
 const brute=/\bbrute\b/i.test(name),armed=/\b(?:machete|knife|bat|club|sledgehammer|sword|axe)\b/i.exec(scene)?.[0]
 const melee=/ghoul|hound|deathclaw|rat|radroach|scorpion|creature|beast/i.test(name)||armed&&!/turret|drone|robot|sentry/i.test(name)
 return {name:title(name),hp:Math.min(brute?10:7,limits.totalEnemyHP),defense:1,dr:brute?1:0,initiative:brute?10:11,damage:Math.min(brute?4:3,limits.maxDamageDice),kind:'physical',...(melee?{kit:'Melee',weapon:armed?title(armed):'Melee'}:{})}
}
function stageFight(g,limits,name,scene,who,called,model){
 const fallback=foeFor(name,scene,limits)
 const r={story:(who?who+' opens combat against '+fallback.name:fallback.name+' attacks')+'. Resolve the opening turn, then follow initiative. No shots or hits have been counted.',enemy:fallback,changes:[]}
 if(model?.encounter)r.encounter=model.encounter
 if(model?.enemy)r.enemy=model.enemy
 if(!bindEncounter(g,r,limits)&&model?.enemy){
  const list=[model.enemy].flat()
  const valid=list.length>0&&list.length<=limits.maxFoes&&list.every(t=>typeof t?.name==='string'&&t.name.trim()&&t.name.length<=40&&Number.isInteger(t.hp)&&t.hp>0&&Number.isInteger(t.dr)&&t.dr>=0&&t.dr<=10&&Number.isInteger(t.defense)&&t.defense>0&&t.defense<=3&&Number.isInteger(t.damage)&&t.damage>0)
  if(valid){
   const strength=list.reduce((s,t)=>s+t.hp,0)
   r.enemy=list.map(t=>({...t,initiative:Number.isInteger(t.initiative)&&t.initiative>=0&&t.initiative<=40?t.initiative:10,hp:Math.max(1,Math.floor(t.hp*Math.min(1,limits.totalEnemyHP/strength))),damage:Math.min(limits.maxDamageDice,t.damage)}))
  }else r.enemy=fallback
 }
 r[opening]={who,called,scene}
 return r
}
export function declaredFight(g,turn,limits){
 if(turn?.reason!=='actions'||g.enemy||g.pending)return
 const scene=g.log.findLast(x=>x.kind==='story')?.text||''
 const calls={},actors=[]
 for(const s of seats){
  if(!g.players[s].hp||turn.assist?.who===s)continue
  const intent=attackIntent(turn.actions?.[s],scene)
  if(!intent)continue
  actors.push([s,intent])
  if(intent.called)calls[s]=intent.called
 }
 if(!actors.length)return
 let name=actors.find(([,i])=>i.name)?.[1].name||scene.match(hostile)?.[0]||'Opponent'
 if(/^brute$/i.test(name)&&/\bCutters Brute\b/i.test(scene))name='Cutters Brute'
 return stageFight(g,limits,name,scene,actors[0][0],calls)
}
// Catch a GM draft that plays out a fight instead of returning an encounter.
// Only match an actual exchange, never merely raising a weapon or seeing tracks.
export function narratedFight(g,turn,limits,reply){
 if(!['actions','manual','gm'].includes(turn?.reason)||!reply?.story||g.pending||g.enemy)return
 const scene=g.log.findLast(x=>x.kind==='story')?.text||''
 for(const sentence of reply.story.split(/(?<=[.!?])\s+|\n/)){
  if(conditional.test(sentence.replace(/\bat once\b/ig,''))||/["“”]|\?|\b(?:missed earlier|already|remember|had been|used to|didn['’]t|might|aims|prepares|raises)\b/i.test(sentence))continue
  const contact=sentence.match(hostile)?.[0]||scene.match(hostile)?.[0]
  if(contact&&/\b(?:both (?:guns|weapons) (?:speak|fire|roar|blaze)|(?:Seat1|Seat2)['’]s (?:laser bolt|bullet|shot|\.38|round) (?:hits|misses|chews into|punches through|tears into|slams into)|(?:Seat1|Seat2) (?:dodges|ducks under|evades) (?:the |a |his |her )?(?:blade|machete|blow|swing|shot|attack))\b/i.test(sentence)){
   const actor=seats.find(s=>sentence.startsWith(s+"'s")||sentence.startsWith(s+'’s'))
   return stageFight(g,limits,contact,scene,actor||(/both (?:guns|weapons)/i.test(sentence)?'Seat1':null),{},reply)
  }
  const m=/\b(Seat1|Seat2|[\w'-]+)\s+(?:fires? (?:a \w+ )?(?:at|on|into)|opens? fire on|shoots?|stabs?|slashes? at|swings? (?:[^.!?]{0,35} )?(?:at|toward)|attacks?|punches?|strikes?|lunges? at)\s+([^.!?]{1,100})/i.exec(sentence)
  if(!m||object.test(m[2])||/^(?:shot|bullet|bolt|round|lightning|spark|beam|debris|rock|blade|door|alarm|trap|wire)$/i.test(m[1]))continue
  const who=seats.find(s=>s.toLowerCase()===m[1].toLowerCase())
  if(who?!hostile.test(m[2])&&!/^(him|her|them)\b/i.test(m[2]):!/\b(?:Seat1|Seat2|you|the party|the pair)\b/i.test(m[2]))continue
  const name=(who?m[2].match(hostile)?.[0]:m[1])||scene.match(hostile)?.[0]||'Opponent'
  return stageFight(g,limits,name,scene,who||null,{},reply)
 }
}

