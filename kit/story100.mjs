import {validThreads,includesName,corrections} from './historian.mjs'
import {places} from './ui4/valley.mjs'
import {sector} from './chronicle.mjs'
import {lineBrief} from './courtesy100.mjs'

const clean=s=>typeof s==='string'?s.trim().replace(/\s+/g,' '):''
const folded=s=>clean(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const overlap=(a,b)=>{
 const words=new Set(folded(a).split(' ').filter(x=>x.length>=5&&!['their','there','where','about','after','would','seat2','through','behind','again','still'].includes(x)))
 return folded(b).split(' ').some(w=>words.has(w))
}
const onStage=(g,t)=>!t.seat||g.players[t.seat]?.name===t.character
const playable=(g,t)=>onStage(g,t)&&!t.links.some(x=>x.resolved)
const beats={
 aftermath:'Show what fell silent and who needs attention. Leave room for aid or grief. No fresh ambush or replacement threat.',
 pause:'Let the party breathe. Use one small human habit or a practical kindness. Leave the silence alone if they want it.',
 evidence:'Answer the inspection directly. Let a physical detail connect two known facts. Separate the evidence from what it might mean.',
 dialogue:'Open with an answer in the speaker’s own idiom. Give them a practical want and something they cannot afford to concede.',
 dilemma:'Show who benefits and who pays for two viable approaches. Leave a third approach open. Do not decide for the players.',
 payoff:'Close one earned question with tangible proof. Do not immediately replace it with another mystery.',
 pressure:'Show a consequence of a real deadline or witnessed choice. Give a fair warning and a way to intervene.',
 return:'Let a known survivor’s earlier priorities matter through a plausible trace. No unearned arrival or instant knowledge.',
 progress:'Start with the changed situation. Offer a useful opportunity grounded in an object or person already here.'
}
export const wireRules='W-17 is optional. Only report its recorded state. Never route the line, discover another record or vote for a player.'
const session=g=>g.table?.adventure?sector(g):'valley'
function recent(g){
 const fixed=corrections(g)
 return (g.duo.rhythm||[]).filter(x=>x.chapter===session(g)&&!fixed.has(x.entry))
}
function eligible(g){
 return validThreads(g).filter(t=>playable(g,t)&&t.round<g.duo.round&&(!t.place||t.place===sector(g)))
}
// A delayed suggestion stays with the planner. It can never change sheets or establish a fact.
export function waiting(g){
 if(g.table?.adventure||!g.director?.seeds?.length)return []
 const open=eligible(g)
 return (g.director?.seeds||[]).filter(x=>!x.used&&x.chapter===session(g)&&x.due<=g.duo.round&&g.duo.round<=x.due+8&&open.some(t=>t.id===x.id)).slice(0,1).map(x=>({...x,source:open.find(t=>t.id===x.id).quote}))
}
export function schedule(g,plan,brief){
 if(g.table?.adventure)return
 const pending=g.director.seeds||[],round=g.duo.round
 const next=pending.filter(x=>x.due+8>=round).map(x=>brief.usedSeeds?.includes(x.id)?{...x,used:true}:x)
 const x=plan?.later
 if(x&&Number.isInteger(x.delay)&&x.delay>=2&&x.delay<=8&&clean(x.possibility).length>=12&&
  brief.gmBrief.history.hooks.some(t=>t.id===x.id)&&!pending.some(t=>t.id===x.id)&&next.length<4){
  next.push({id:x.id,due:round+x.delay,chapter:session(g),possibility:clean(x.possibility).slice(0,145)})
 }
 if(pending.length||next.length)g.director.seeds=next
}
export const planRules='Use the proposed beat if it serves the actions. A due lead is private inspiration, never evidence. Build on its original public quote or drop it. For one current history.hooks id you may include later:{id,delay:2..8,possibility:"one private consequence if still plausible"}. Never quote that note or assume it happened. Retire settled threads. Keep each NPC’s private goal distinct from their public words.'
export const sceneRules='Use gmBrief.beat as craft guidance only. Resolve actions first. Vary sentence rhythm. Show a recorded town change through a visible detail, or a resident pursuing an existing duty, only when present and relevant. In quiet scenes allow a character to finish speaking. When suitable, play one absurd prewar promise straight against its present use. No generic closing question, recap, forced cliffhanger or invented player dialogue. For a confirmed link use callbacks with an exact new sentence.'
// Keep ephemeral guidance out of the submitted job and its recovery fingerprint.
const planned=new WeakMap()
export function shape(g,payload,brief){
 const turn=payload.turn,text=Object.values(turn.actions||{}).join(' '),prior=recent(g)
 const last=prior.at(-1),round=g.duo.round
 const busy=/\b(?:firefight|gunfire|explosion|bleeding|ambush|attack|screams?)\b/i
 const quiet=/\b(?:rest|camp|sleep|sit|eat|relax|comfort|breathe|mourn)\b/i
 const investigate=/\b(?:examine|investigate|listen|study|inspect|search|read|play back|compare|look at|trace|decode)\b/i
 const talk=/\b(?:ask|say|tell|talk|speak|comfort|thank|question|interview|explain|reply)\b/i
 const choose=/\b(?:bargain|choose|spare|betray|promise|hand over|refuse|sacrifice|decide|side with)\b/i
 const due=g.director?.mode==='quick'||g.table?.adventure?null:waiting(g)[0]
 const pool=eligible(g).filter(t=>round-t.round>=2&&!prior.slice(-3).some(x=>x.hook===t.id))
 const hook=pool.find(t=>overlap(text,t.quote))||pool.find(t=>t.id===due?.id)||pool.find(t=>round-t.round>=5&&t.kind==='Mystery')
 const survivor=brief.history.returning.find(x=>includesName(text,x.name)||x.place===g.world.place&&round-x.round>=4)
 const urgent=brief.pressure?.remaining!=null&&brief.pressure.remaining<=2
 let kind='progress'
 if(turn.reason==='combat'||payload.adventure?.done)kind='aftermath'
 else if(choose.test(text))kind='dilemma'
 else if(talk.test(text))kind='dialogue'
 else if(investigate.test(text))kind=hook&&overlap(text,hook.quote)&&last?.kind!=='payoff'?'payoff':'evidence'
 else if(urgent)kind='pressure'
 else if(quiet.test(text)||prior.slice(-2).filter(x=>x.hot).length===2)kind='pause'
 else if(hook&&last?.kind!=='payoff')kind=hook.kind==='Mystery'?'payoff':'dilemma'
 else if(survivor&&!prior.slice(-4).some(x=>x.kind==='return'))kind='return'
 else if(brief.pressure&&last?.kind!=='pressure')kind='pressure'
 else if(last?.kind==='progress'&&!busy.test(text))kind='pause'
 // Avoid dragging an unrelated mystery into a specific search or negotiation.
 const relevant=hook&&(overlap(text,hook.quote)||hook.id===due?.id||!investigate.test(text)&&!choose.test(text))
 const picked=relevant&&['payoff','dilemma','evidence'].includes(kind)?hook:null
 const line=lineBrief(g)
 const site=g.world.place,town=!g.table?.adventure&&g.world.towns?.[site]
 const lastVisit=town&&prior.findLast(x=>x.place===site)
 const change=town&&lastVisit&&(lastVisit.condition!==town.condition||lastVisit.population!==town.population)
 const local=town?{name:places[site].name,condition:town.condition,population:town.population,controls:town.faction,
  ...(change?{sinceLastSceneHere:[lastVisit.condition,lastVisit.population]}:{}),
  activity:brief.residents?.filter(n=>n.where===places[site].name&&!['Deceased','In your party'].includes(n.activity)).slice(0,2).map(n=>[n.name,n.activity,n.goal])}:undefined
 const beat={kind,local,guide:beats[kind],avoid:prior.slice(-2).map(x=>x.opening),...(kind==='return'?{survivor}:{}),
  ...(picked?{hook:{id:picked.id,quote:picked.quote,last:picked.links.at(-1)?.quote}}:{}),
  ...(line&&(line.visibleHere||/W-?17|courtesy line|pump alarm|clinic line/i.test(text)||line.local)?{line}:{})}
 if(picked&&!brief.history.hooks.some(x=>x.id===picked.id))brief.history.hooks=[{...beat.hook,round:picked.round,kind:picked.kind},...brief.history.hooks].slice(0,3)
 if(g.duo.job)planned.set(g.duo.job,{kind,hook:picked?.id})
 return beat
}
export function rememberBeat(g,story,job){
 const memo=planned.get(job)
 if(!story||g.pending||g.enemy||!memo)return
 planned.delete(job)
 const {kind,hook}=memo
 const place=g.world.place,town=!g.table?.adventure&&g.world.towns?.[place]
 const hot=kind!=='aftermath'&&/\b(gunfire|explosion|grenade|bleeding|ambush|attacks?|screams?|shots?)\b/i.test(story.text)
 const opening=story.text.split(/\s+/).slice(0,7).join(' ').slice(0,64)
 g.duo.rhythm=[...recent(g),{entry:story.id,chapter:session(g),kind,hook,hot,opening,...(town?{place,condition:town.condition,population:town.population}:{})}].slice(-12)
}
export function polish(r){
 if(typeof r?.story!=='string')return r
 const shorter=r.story.replace(/\s+(?:Only time will tell|The (?:choice|decision) is yours|What happens next is up to you|But for how long|To be continued)[.?!…]*\s*$/i,'').replace(/(?:\s+|^)(?:what (?:do you(?: both| two)? do(?: next| now)?|will you do|is your next move)|how do you (?:proceed|respond)|what['’]s your (?:next )?move)\?\s*$/i,'').trim()
 if(shorter.length>=24&&!/[“"]\s*$/.test(shorter))r.story=shorter
 return r
}
export function fictionConflict(g,reply){
 const story=reply?.story
 if(typeof story!=='string')return ''
 const bus=g.duo.bus
 if(bus&&!g.soloSeat&&!g.paths&&!g.table?.adventure&&g.table?.id==='original'){
  if(!bus.end&&/\b(?:the )?(?:last |evacuation |dispatch |school )?bus (?:has |had |finally |already )*(?:departs?|departed|leaves|left|pulls? out|pulled out|rolls? away|rolled away|drives? off|drove off)\b/i.test(story))
   return 'The evacuation bus is still waiting for a jointly confirmed final dispatch. Do not send it anywhere.'
  if(!bus.pact&&/\b(?:signed|ratified|accepted|locked in|chose|sign|signs|ratify|accepts|choose) (?:the )?(?:water contract|road contract|public dispatch contract)\b/i.test(story))
   return 'No contract was approved. Leave this decision to both players.'
  if(bus.end&&/\b(?:the last bus|the evacuation bus) (?:still |is |sits? )*wait(?:ing|s) for (?:a |the |your )?(?:dispatch|decision|route)\b/i.test(story))
   return 'The last dispatch is complete. Keep the recorded outcome final.'
 }
 const x=g.duo.dial
 if(x&&!g.soloSeat){
  const verdict=story.match(/\b(?:the )?(?:punch reel|payroll reel|missing minute reel) (?:has been|was|is now) (filed|destroyed|traded)\b/i)
  if(verdict&&({filed:'file',destroyed:'burn',traded:'pool'})[verdict[1].toLowerCase()]!==x.ending)return 'The reel can only be resolved by agreement in The Missing Minute. Use its actual verdict.'
 }
 const old=recent(g).slice(-3)
 if(old.some(x=>x.opening.length>=30&&folded(story).startsWith(folded(x.opening)+' ')))return 'Start on the actual outcome. Do not reuse an earlier opening.'
 if(/\b(?:W-?17|courtesy line)\b/i.test(story)&&g.table?.id==='original'&&!g.table.adventure){
  const chosen=g.duo.line17?.chosen
  for(const m of story.matchAll(/\b(?:W-?17|courtesy line) (?:is |now |has been |was )*(?:connected|routed|switched|linked) to (?:the )?(clinic|pump)\b/gi))
   if(m[1].toLowerCase()!==chosen)return 'The W-17 circuit has not been routed there. Only the joint Archive decision can set it.'
 }
 return ''
}

const deliveries=[
 'Lead with a number or measurement, then say what it costs someone.',
 'Answer in a short fragment. Offer a practical favor instead of reassurance.',
 'Describe things by touch or smell. Leave the threat implicit.',
 'Use complete, overly polite sentences. Get blunt when bargaining.',
 'Speak in questions until trust is earned. Give directions in landmarks.'
]
export function delivery(name){
 const special={Nell:'Brief radio phrasing. Repeat only what matters for safety.',Moss:'Distances in footsteps. Notice the safest exit before the prize.',Rusk:'Name a price before a greeting. Never waste a threat.',Mara:'Call people by their jobs. Break formality to defend a worker.',Finch:'Correct your own figures mid-sentence, especially when nervous.'}
 return Object.hasOwn(special,name)?special[name]:deliveries[Array.from(String(name)).reduce((s,c)=>(s*31+c.codePointAt(0))>>>0,7)%deliveries.length]
}
export function texture(g,payload,brief){
 const kind=brief.beat.kind,round=g.duo.round
 const seen=g.log.filter(e=>e.kind==='story'&&!g.duo.amendments?.some(a=>a.entry===e.id)).slice(-3).map(e=>e.text).join(' ')
 const stale=['static','flicker','rust','ozone','hum','shadow','crackle','dust','silence','echo'].filter(w=>seen.toLowerCase().split(w).length>2)
 const names=[...new Set([...(g.duo.situation?.contacts||[]),...(brief.residents||[]),...(g.director?.cast||[])].map(p=>p.name).filter(n=>n&&JSON.stringify([payload.turn,payload.scene]).toLowerCase().includes(n.toLowerCase())))].slice(0,3)
 const prop=['A cheerful atomic-age sales promise undercut by a cheap repair.','A vanished worker’s routine visible in wear or a margin note.','An absurd corporate safety instruction contradicted by the machine.'][round%3]
 const action=Object.values(payload.turn?.actions||{}).join(' ')
 const source=/holotape|recording|playback/i.test(action)?'On an established recording use a cut or background sound as evidence.':/terminal|computer/i.test(action)?'On an established terminal contrast a dated entry with physical evidence.':/note|letter|journal/i.test(action)?'Let a crossed-out line on the existing page carry the implication.':prop
 const style={
  aftermath:'Start with what survived. Allow relief or grief. No fresh threat or joke.',
  dialogue:'Answer the question first. One verbal habit per speaker. Skip the scenery.',
  dilemma:'Show who benefits and who pays using an existing relationship. Leave the choice open.',
  pause:'Allow a quiet moment to finish. No ominous interruption.',
  evidence:source,payoff:source,pressure:'Use only an established threat. Keep the action short.'
 }
 return {direction:style[kind]||prop,avoidMotifs:stale,delivery:names.map(n=>[n,delivery(n)])}
}
export const textureRules='Use texture only when consistent with the scene, character profile and actual results. Dry pre-war irony belongs in objects, never forced banter. Avoid stock suspense endings. Allow a clean stop. The Missing Minute is optional. Only the case panel reveals evidence, resolves jobs and commits its verdict. React to its confirmed fallout when relevant. Never duplicate rewards or reputations.'

