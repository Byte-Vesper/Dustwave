// Presentation derived from the current turn and confirmed history. Never stored
// in a job, fed to the rules engine or applied to an already-accounted story.
import {seats} from './game.mjs'
import {identityOf} from './chronicle.mjs'
import {delivery} from './story100.mjs'

const tidy=(x,n=90)=>typeof x==='string'?x.trim().replace(/\s+/g,' ').slice(0,n):''
const key=name=>tidy(name).toLowerCase()
const present=(text,name)=>name&&(' '+text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ').includes(' '+key(name).replace(/[^\p{L}\p{N}]+/gu,' ')+' ')
const absent=/\b(?:dead|deceased|killed|departed|gone|absent|fled|defeated|unconscious|out of reach)\b/i
const active=(g,p)=>seats.filter(k=>
 (!g.soloSeat||g.soloSeat===k)&&p.turn?.actions?.[k]?.trim()&&!/^pass this turn/i.test(p.turn.actions[k]))
const openings={
 pause:['Let the ordinary task finish.','Open with the small thing that has changed.'],
 dialogue:['Let the person addressed answer first.','Start on their answer or a visible refusal.'],
 evidence:['Put the finding or absence first.','Begin where the searcher looked.'],
 payoff:['Let the new evidence carry the connection.','Show the effect before explaining the link.'],
 dilemma:['Show the cost to someone involved.','Begin with the response to the offer.'],
 aftermath:['Begin with what survived.','Let the last sound of the fight die away.'],
 pressure:['Lead with the immediate physical result.','Put the obstacle in motion, within the recorded limits.'],
 result:['Open on the effect of the roll.','Make the first image prove the recorded outcome.'],
 progress:['Lead with what changes in reach of the players.','Start with the consequence rather than the attempt.']
}
function rhythm(g,kind){
 const amended=new Set((g.duo.amendments||[]).map(a=>a.entry))
 const last=(g.log||[]).filter(r=>r.kind==='story'&&!amended.has(r.id)).slice(-3)
 const tags=last.map(r=>{
  const line=r.text.trim()
  if(/^[“"]|^[\w ’'-]{1,28}:/.test(line))return 'speech'
  if(seats.some(k=>[k,g.players[k]?.name].some(n=>n&&key(line).startsWith(key(n)+' '))))return 'actor'
  return 'description'
 })
 const styles=openings[kind]||openings.progress
 const repeated=tags.length>1&&tags.at(-1)===tags.at(-2)
 const avoid=repeated?{speech:'Avoid another opening quote.',actor:'Avoid another name-first opening.',description:'Skip the establishing shot.'}[tags.at(-1)]:''
 return [styles[(g.duo.round||0)%styles.length],avoid].filter(Boolean).join(' ')
}

const reactions={
 Distrustful:'Give the minimum. Ask for proof before taking their word.',
 Wary:'Check for danger before answering. Keep distance.',
 Guarded:'Be exact about the limits of what you will say.',
 Neutral:'Deal with the question on its merits.',
 Friendly:'Drop a formality. Volunteer one relevant detail you actually know.',
 Devoted:'Show concern for their safety before your own convenience.'
}
function reaction(attitude,bond,last=''){
 const strain=/\b(threatened|betrayed|broke|lied|abandoned|forced|stole|hurt|refused|failed)\b/i.test(last)
 const relief=/\b(saved|rescued|protected|kept|helped|treated|repaired|warned|defended)\b/i.test(last)
 const inflection=strain?'Let an old strain interrupt the usual rhythm.':relief?'Let gratitude slip through the usual reserve.':''
 return [reactions[attitude]||reactions.Neutral,inflection,bond==='Dating'?'Allow established intimacy.':bond==='Friends'?'Use familiar shorthand.':''].filter(Boolean).join(' ')
}
// A stable fallback for a new contact. Physical habits are optional direction,
// never evidence, items, actions, emotions stated as fact or a new relationship.
const habits=['counts on fingertips','checks a listener’s face before continuing','measures a pause with a breath',
 'cuts a gesture short','taps a rhythm with one finger','holds very still before replying','tilts an ear toward the speaker']
const manner={nell:'waits a beat for an echo before replying',moss:'checks the way out',rusk:'lets a price hang in the air',
 mara:'straightens up before giving bad news',finch:'counts twice before committing to a figure'}
function signature(g,n,voice){
 const name=identityOf(g,n),id=key(name)
 const stable=Array.from(id).reduce((v,c)=>(v*31+c.codePointAt(0))>>>0,17)
 const profile=g.director?.cast?.find(x=>key(identityOf(g,x.name))===id)
 const say=tidy(voice)||tidy(profile?.voice)||delivery(name)
 return {name,say,habit:Object.hasOwn(manner,id)?manner[id]:habits[stable%habits.length]}
}
export function asideVoice(g,npc,profile,who){
 const {say}=signature(g,npc.name,profile?.voice)
 const rel=profile?.relationship||{}
 return {say,address:reaction(rel.attitude,rel.bond,profile?.memories?.at(-1)),listener:who}
}
export const asideRules='Use performance.say as a cadence and performance.address as your attitude toward this listener. Answer the actual question first, even if all you can say is that you do not know. Let one word choice or hesitation carry the emotion. No verbal tics on repeat. Do not say the directions, quote scores, disclose other people’s conversations or promise a new favor.'

function performers(g,p,actors){
 const brief=p.gmBrief||{},residents=brief.residents||[],local=brief.cast||[]
 const query=actors.map(k=>p.turn.actions[k]).join(' ')
 const cast=new Map()
 const dead=new Set((g.duo.battles||[]).flatMap(b=>(b.foes||[]).filter(x=>x.status==='defeated').map(x=>key(identityOf(g,x.name)))))
 const candidates=[...local,...residents,...(p.speakers||[]),...(g.director?.cast||[])]
 for(const c of candidates){
  if(!c?.name)continue
  const name=identityOf(g,c.name),id=key(name)
  if(!id||cast.has(id)||dead.has(id)||seats.some(k=>key(g.players[k]?.name)===id||key(k)===id))continue
  const match=x=>key(identityOf(g,x.name))===id
  const person=residents.find(match),contact=local.find(match)
  const here=p.tableBrief?.situation?.contacts?.find(match)
  if(absent.test([contact?.observed,here?.state,person?.activity,person?.condition].join(' '))||
    g.world?.people?.[name]?.dead||g.trail?.people?.some(x=>match(x)&&x.status==='dead'))continue
  const addressed=actors.filter(k=>present(p.turn.actions[k],name)||present(p.turn.actions[k],c.name))
  const companion=person?.activity==='In your party'
  if(!addressed.length&&!contact&&!companion&&!here)continue
  const role=signature(g,name,person?.voice)
  const channels=p.space?.contacts?.find(match)?.from
  const listeners=addressed.length?addressed:actors
  const responses={}
  for(const k of listeners){
   if(channels?.[k]?.voice==='Blocked')continue
   const [,attitude,bond,last]=person?.attitudes?.find(a=>a[0]===k)||[]
   responses[k]=reaction(attitude,bond,last)
  }
  if(!Object.keys(responses).length)continue
  const remote=!(contact||here||companion)
  if(remote||brief.apart||listeners.some(k=>channels?.[k]?.sight==='Blocked')||/\b(?:radio|phone|intercom|speaker|comms)\b/i.test(query))delete role.habit
  if(remote)role.reach='Unconfirmed. Mention alone does not establish contact.'
  cast.set(id,{role:{...role,respondTo:responses},rank:addressed.length?2:companion?1:0})
 }
 return [...cast.values()].sort((a,b)=>b.rank-a.rank).slice(0,3).map(r=>r.role)
}

export function stageScene(g,p,{guided=false,focused=false,aftermath=false}={}){
 const actors=active(g,p),apart=!!p.gmBrief?.apart&&actors.length>1
 const t=p.turn,team=!!(t.assist||t.team)
 const rolled=t.reason==='checks'&&t.results?.length
 const kind=aftermath?'aftermath':rolled?'result':p.gmBrief?.beat?.kind||'progress'
 const compact=focused||kind==='pause'||kind==='dialogue'
 const range=guided?[38,92]:compact?[22,72]:apart?[55,115]:[38,105]
 const length=g.table?.rules135?.narration
 if(length==='brief')range[1]=Math.min(range[1],range[0]+23)
 if(length==='vivid')range[0]=Math.max(range[0],range[1]-32)
 const form=apart?'Separate named cuts. No shared perception or information.':
  team?'One effort. Show the helper’s contribution inside the lead’s outcome, with no extra attempt.':
  actors.length>1?'One continuous scene. Interleave the effects where they actually connect. Give each actor a distinct, quotable result.':
  'Stay with the acting character. Leave others free to respond.'
 const stop=aftermath?'Let the aftermath stand. Leave the defeated down.':
  kind==='pause'||kind==='dialogue'||guided?'Stop when the task or conversation lands. Leave choices in options.':
  'Leave an actionable situation. Let the players ask the next question.'
 return {kind,form,opening:rhythm(g,kind),target:range.join('–')+' words',stop,
  cast:performers(g,p,actors)}
}
export const proseRules='Use staging as performance direction only. Keep the scene playable and within staging.target when possible. Each active actor must be identifiable by character name in their own result, anywhere in the sentence. No seat headings, roll recap, numbered player reports, invented player speech or feelings. For pickups, transfers, supplies and damage only, start a separate factual sentence with the responsible character’s name, then the verb and exact amount. Preserve all required literal quotes. Do not turn a linked action into two attempts. When someone speaks, use an attributed line and let the response do the work. Use at most one subtle habit when observable. Vary it or skip it. A cast entry, attitude or mannerism never grants presence, knowledge, gear or consent. Respect hearing and sight. Never quote the stage directions.'
