// Work only from public, still-valid scenes in this save. Keep prompt planning out
// of the saved job. Only a finished scene can become part of a character's arc.
import {check,seats} from './game.mjs'
import {sector,identityOf} from './chronicle.mjs'
import {validThreads,includesName,corrections} from './historian.mjs'
import {board} from './threads.mjs'

const plans=new WeakMap()
const norm=s=>String(s||'').toLowerCase().replace(/['’]s\b/g,'').replace(/[^\p{L}\d]+/gu,' ').trim()
const stop=new Set(('there their these those another about around after before through while against under would could instead every toward behind inside outside just other again back same into from with that this them they know what over where when while have been look looks makes will than once first last still onto find finds help helps helped said take takes made hand hands holds reaches opens pocket eyes voice turn turns steps comes want asks tries using keep work door gate room light right left time down tell tells says world seat1 seat2').split(' '))
const terms=s=>new Set(norm(s).split(' ').filter(w=>w.length>=4&&!stop.has(w)))
const sentences=s=>String(s||'').split(/(?<=[.!?])\s+|\n+/).map(x=>x.trim()).filter(x=>x.length>=16&&x.length<=265)
const speaker=(g,k,t)=>includesName(t,k)||includesName(t,g.players[k].name)
const safe=t=>!/(?:["“”]|\?|\b(?:perhaps|maybe|might|would|could|will|wants?|plans?|hopes?|tries|almost|never|not|rumou?r|if|unless|seems?|possibly|claims?|denies|refuses? to|fail(?:ed|s)? to)\b|n['’]t\b)/i.test(t)
const closed=x=>x.links.some(l=>l.resolved)
const current=(g,x)=>!x.seat||x.character===g.players[x.seat]?.name
const mine=(g,k,x)=>x.seat===k&&current(g,x)
const located=(g,x)=>!x.place||x.place===sector(g)
const number=(g,round)=>g.notebook?.sessions?.findLast(s=>s.start<=round&&s.end>=round)?.number
const era=(g,x)=>({round:x.round,entry:x.entry,quote:x.quote,session:number(g,x.round)})
function pinned(g,k,x){
 const f=g.duo.focus160?.[k]
 return f?.id===x.id&&f.character===g.players[k]?.name&&mine(g,k,x)&&!closed(x)
}
export function focusMoment(g,who,b){
 const d=g.duo
 check(seats.includes(who)&&!g.paths&&!d.queue?.length&&!d.decision,'Finish this turn first.')
 if(b.id===''){
  if(d.focus160)delete d.focus160[who]
  return
 }
 const x=validThreads(g).find(t=>t.id===b.id)
 check(x&&mine(g,who,x)&&!closed(x),'Choose an open moment from your current character’s story.')
 d.focus160??={}
 d.focus160[who]={id:x.id,character:g.players[who].name}
}
export function characterStory(g,who,threads){
 const all=threads.filter(x=>mine(g,who,x))
 const featured=all.find(x=>pinned(g,who,x))
 const entries=all.map(x=>{
  const links=x.links.filter(l=>l.confirmed160||l.resolved)
  return {...era(g,x),id:x.id,kind:x.kind,focus:x===featured,settled:closed(x),links:links.slice(-3).map(l=>({...era(g,l),resolved:l.resolved}))}
 })
 return entries.sort((a,b)=>Number(b.focus)-Number(a.focus)||(b.links.at(-1)?.round||b.round)-(a.links.at(-1)?.round||a.round)).slice(0,10)
}

const proposals=[
 [/\b(?:use|rig|turn|adapt|repurpose|convert|fashion|improvise|wedge|replace|substitute)\b.{0,85}\b(?:as|into|instead|to|with|against|under|between|for)\b/i,'Repurpose','Show how their chosen tool would meet the obstacle. If it cannot work, expose the exact missing property and a viable adjustment.'],
 [/\b(?:bluff|pose as|impersonate|pretend|fake|disguise|decoy|distract|lure|forge|mimic)\b/i,'Misdirect','Play the listener’s own interest against one observable tell. Give a believable reaction without granting knowledge or deciding belief before a roll.'],
 [/\b(?:offer|barter|trade|deal|negotiate|counteroffer|in exchange|bargain|bribe)\b/i,'Bargain','Answer their actual offer through an established need. If it falls short give one concrete counterterm. A proposal transfers nothing.'],
 [/\b(?:instead of|go around|bypass|sneak past|slip past|avoid|without fighting|another way|flank|alternate route|what if)\b/i,'Bypass','Respect the detour. Test only real obstacles along it. Do not move the same encounter into their way.'],
 [/\b(?:while you|while .{1,32} (?:is|tries|keeps)|as soon as|once .{1,35} (?:has|gets)|on (?:my|their|your) signal|if .{1,60} then)\b/i,'Set up','Establish whether the trigger actually occurred. Leave untriggered actions unspent and the next move in player hands.']
]
function intentions(g,p){
 const t=p.turn
 return seats.flatMap(k=>{
  const intent=(t.sequences?.[k]?.focus??t.actions?.[k])?.trim()
  if(!intent||t.assist?.who===k||/^(pass\b|assist\b|hold position|wait\b|skip\b|roll\b|\/)/i.test(intent))return []
  const rule=proposals.find(([re])=>re.test(intent))
  return [{k,intent,rule}]
 })
}
function wordSet(g,text,subject){
 const set=terms(text)
 for(const n of [...seats,...seats.map(k=>g.players[k].name),subject])for(const w of terms(n))set.delete(w)
 return set
}
const shared=(a,b)=>[...a].filter(k=>b.has(k))
const returnSignal=/\b(?:because|again|still|remember\w*|kept|earlier|old|once|same|since|return\w*|repaid|owing|owed|another|recogniz\w*|recognized|second|previous|last time|back then|thanks to|turns out|reveals?|confirmed|settled|fulfilled|explains?|identified|proved|finally|matches|from before)\b/i
function candidate(g,p,actors,threads,due){
 const round=g.duo.round,prior=g.notebook?.sessions?.at(-1)
 const origin=prior?.closed||p.gmBrief?.opening?(prior?.number||0)+1:prior?.number
 const invoked=actors.map(a=>a.intent).join(' ')
 const text=wordSet(g,invoked),here=wordSet(g,p.scene)
 const bad=corrections(g)
 const recent=(g.duo.beats160||[]).filter(b=>!bad.has(b.entry)&&!bad.has(b.source)&&round-b.round<=4)
 const latest=recent.findLast(r=>r.seat)
 const closedJobs=board(g).quests.filter(q=>!['active','lead'].includes(q.status))
 const choices=[]
 for(const x of threads){
  if(!current(g,x)||closed(x)||!located(g,x)||!safe(x.quote)||!x.quote.trim()||x.round>=round||g.table?.adventure&&!x.place)continue
  if(x.seat&&!actors.some(a=>a.k===x.seat))continue
  if(closedJobs.some(q=>includesName(x.quote,q.name)))continue
  if(x.subject){
   const name=identityOf(g,x.subject)
   if(g.world.people?.[name]?.dead||g.trail?.people?.some(t=>t.name===name&&t.status==='dead')||
    g.duo.battles?.some(b=>b.foes?.some(f=>f.status==='defeated'&&identityOf(g,f.name)===name)))continue
  }
  const words=wordSet(g,x.quote,x.subject)
  if(!words.size)continue
  const hits=shared(words,text),inScene=shared(words,here)
  const named=x.subject&&includesName(invoked,identityOf(g,x.subject))
  const chosen=x.seat&&pinned(g,x.seat,x)
  const session=number(g,x.round),old=session&&origin&&session<origin
  const addressed=hits.length>0||named
  if(round-x.round<2&&!old||recent.some(r=>r.id===x.id&&round-r.round<=2))continue
  if(!addressed&&!inScene.length)continue
  if(!addressed&&inScene.length===1&&!chosen&&!due.some(d=>d.id===x.id))continue
  if(!addressed&&!chosen&&!old&&!due.some(d=>d.id===x.id)&&inScene.length<2)continue
  if(!addressed&&p.gmBrief?.pressure?.remaining!=null)continue
  const priorLink=x.links.filter(l=>l.confirmed160).at(-1)
  if(priorLink&&(!addressed||round-priorLink.round<3))continue
  const value=hits.length*6+(named?6:0)+(chosen?5:0)+(old?3:0)+(x.seat?2:0)+Math.min(3,inScene.length)+
   (due.some(d=>d.id===x.id)?4:0)-(latest?.seat&&x.seat===latest.seat?5:0)
  const use=addressed?'Return':'Hint'
  choices.push({x,value,use,session,priorLink})
 }
 return choices.sort((a,b)=>b.value-a.value||a.x.round-b.x.round)[0]
}

// Both Qwen passes see the same public suggestion. No extra inference or reroll.
export function runTable(g,p,{guided,aftermath,due=[]}={}){
 if(!g.duo.job||guided||aftermath||g.paths||g.enemy||g.pending||p.gmBrief?.apart||p.adventure?.done||
  !['actions','checks'].includes(p.turn?.reason))return
 const actors=intentions(g,p)
 if(!actors.length)return
 const cue={},rolled=p.turn.reason==='checks'
 const adapt=actors.filter(a=>a.rule).map(({k,rule:[,move,play]})=>({actor:k,move,play}))
 if(adapt.length){
  cue.improv=adapt
  cue.limit=rolled?'Honor the recorded outcome first, including failure. No new attempt.':
   'React to the declared method, even off the suggested path. Keep uncertainty open for Dustwave. No free resources, offscreen actions or forced costs.'
 }
 const brief=p.gmBrief
 const busy=brief?.beat?.kind==='aftermath'||brief?.beat?.kind==='pause'||p.orderedActions?.length
 const pick=busy?null:candidate(g,p,actors,validThreads(g),due)
 // The general history search still provides evidence. A thematic match alone
 // shouldn't order a payoff, or defeat the spacing between directed callbacks.
 if(brief?.history)brief.history.hooks=[]
 if(brief?.beat?.hook){
  delete brief.beat.hook
  if(brief.beat.kind==='payoff'&&pick?.use!=='Return'){
   brief.beat.kind='evidence'
   brief.beat.guide='Answer the immediate question. Keep an unexplained detail open until the party has proof.'
  }
 }
 if(pick){
  const {x,use,session,priorLink}=pick
  const last=priorLink?.quote
  const hook={id:x.id,kind:x.kind,round:x.round,quote:x.quote,last}
  cue.memory={...hook,session,character:x.seat?g.players[x.seat].name:undefined,use}
  cue.play=use==='Return'?
   'If relevant, show how this particular earlier choice or trace changes a response or a real option now. No recap, forced reunion, repeated payout or invented memory.':
   'Only if it fits, echo a visible detail of this earlier scene in the present. Leave its meaning open. No reveal or new obligation.'
  cue.play+=' One public detail at most. Keep current facts and NPC knowledge binding. Skip it if it conflicts.'
  // Avoid a second, competing callback from the legacy director.
  if(brief?.history)brief.history.hooks=[hook]
  if(brief?.beat)brief.beat.hook=hook
 }else if(!busy&&!adapt.length&&!rolled&&!g.table?.adventure&&!brief?.pressure&&
  !g.duo.beats160?.some(x=>x.planted&&x.round>=g.duo.round-2)&&
  ['evidence','progress','dialogue'].includes(brief?.beat?.kind)&&!brief.beat.hook&&
  !g.duo.strands?.some(x=>x.kind==='Detail'&&x.round>=g.duo.round-3)){
  cue.foreshadow='If useful, give an object already in play one distinctive visible mark, sound or repair that could matter later. Let it pass without explaining it. No secret, new evidence, item grant or extra mystery.'
 }
 plans.set(g.duo.job,{id:pick?.x.id,use:pick?.use,plant:!!cue.foreshadow,actors,where:sector(g)})
 return Object.keys(cue).length?cue:undefined
}
const marked=/\b(?:scratch(?:ed|es)?|stamp(?:ed)?|notch(?:ed|es)?|pattern|initials|chipped|stain(?:ed)?|engraved|stitched|embossed|painted|gouge|etched|dented|rhythm|whistle|hum(?:s)?|faded|taped|striped|patch(?:ed)?|mark(?:ed|s)?|sealed|serial|label(?:led|ed)?|scarred|inscribed|soldered|tick(?:s|ing)?)\b/i
const personal=/\b(?:keeps?|kept|returns?|returned|give[sn]?|gave|stands? by|vows?|protect(?:s|ed)?|defend(?:s|ed)?|share[sd]?|risks?|risked|chooses?|chose|turns? down|turned down|fix(?:es|ed)|patch(?:es|ed)|comfort(?:s|ed)?|bargain(?:s|ed)?|barter(?:s|ed)?|trad(?:es|ed)|sacrifice[ds]?|builds?|built|giv(?:e|es) up)\b/i
const finish=/\b(?:reveals?|revealed|solved|proved|proves|identified|explains?|explained|turns out|repaid|settled|fulfilled|answered|confirmed|returned)\b/i
function confirm(g,base,lines,entry,round,response){
 const evidence=wordSet(g,base.quote,base.subject)
 const proposed=Array.isArray(response?.callbacks)?response.callbacks.find(r=>r?.id===base.id):null
 for(const line of lines){
  if(norm(line).includes(norm(base.quote))||base.links.some(l=>l.entry!==entry.id&&norm(l.quote)===norm(line)))continue
  const common=shared(evidence,wordSet(g,line,base.subject))
  const named=base.subject&&includesName(line,identityOf(g,base.subject))
  const explicit=typeof proposed?.quote==='string'&&proposed.quote.trim()===line
  if(common.length<2&&!(named&&common.length))continue
  if(!explicit&&!returnSignal.test(line))continue
  if(base.seat&&seats.some(k=>k!==base.seat&&speaker(g,k,line))&&!speaker(g,base.seat,line))continue
  const resolved=!!(explicit&&proposed.resolved===true&&finish.test(line))
  const link=base.links.find(l=>l.entry===entry.id)
  if(link)Object.assign(link,{quote:line,confirmed160:true,resolved:link.resolved||resolved})
  else base.links.push({quote:line,entry:entry.id,round,resolved,confirmed160:true})
  return true
 }
 return false
}
// With a selected beat, validate the final public line here. An older callback
// parser accepts a name alone, which is too weak for a personal payoff.
export function storyRecord(r,job){
 return plans.has(job)?{...r,callbacks:[]}:r
}
export function landScene(g,r,story,job){
 const plan=plans.get(job)
 if(!plan||!story||story.kind!=='story'||g.pending||g.enemy||g.paths)return
 plans.delete(job)
 const d=g.duo,round=job.round,lines=sentences(story.text).filter(safe)
 const rows=d.strands??=[]
 const base=plan.id&&rows.find(x=>x.id===plan.id)
 if(base)base.links=base.links.filter(l=>l.entry!==story.id)
 if(base&&base.entry!==story.id&&!corrections(g).has(base.entry)){
  const confirmed=confirm(g,base,lines,story,round,plan.use==='Hint'?{}:r)
  d.beats160=[...(d.beats160||[]),{id:base.id,source:base.entry,entry:story.id,round,seat:base.seat,confirmed}].slice(-12)
  if(confirmed)for(const seed of g.director?.seeds||[])if(seed.id===base.id&&seed.due<=round)seed.used=true
 }
 const add=(kind,quote,seat)=>{
  if(!quote||rows.slice(-80).some(x=>x.quote===quote))return
  const id=story.id+'.'+rows.filter(x=>x.entry===story.id).length
  rows.push({id,entry:story.id,round,place:plan.where,kind,quote,seat,character:seat?g.players[seat].name:undefined,links:[]})
 }
 for(const a of plan.actors){
  if(rows.some(x=>x.entry===story.id&&x.seat===a.k))continue
  const own=t=>speaker(g,a.k,t)&&!seats.some(k=>a.k!==k&&speaker(g,k,t))
  const words=wordSet(g,a.intent)
  add('Personal',lines.find(t=>own(t)&&personal.test(t)&&shared(words,wordSet(g,t)).length),a.k)
 }
 if(plan.plant){
  d.beats160=[...(d.beats160||[]),{planted:true,entry:story.id,round}].slice(-12)
  const words=wordSet(g,plan.actors.map(a=>a.intent).join(' '))
  const t=lines.find(t=>marked.test(t)&&!personal.test(t)&&shared(words,wordSet(g,t)).length&&wordSet(g,t).size>=2)
  const owners=t&&plan.actors.filter(a=>speaker(g,a.k,t))
  add('Detail',t,owners?.length===1?owners[0].k:undefined)
 }
}
